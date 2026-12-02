import 'dotenv/config';
import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import {
  bulkImportAccounts,
  createAccount,
  deleteAccount,
  getAccountById,
  getAllAccounts,
  getIcpProfile,
  getWorkspacePayload,
  initAndSeedDatabase,
  resetDemoDataset,
  saveAccountAiExplanation,
  updateAccountStatus,
  updateIcpAndRescore,
} from './server/db.ts';
import { generateAccountExplanationsBatch } from './server/gemini.ts';
import type { NewAccountInput, OutreachStatus } from './src/types.ts';

initAndSeedDatabase();

const app = express();
app.use(express.json({ limit: '4mb' }));

// Health & full workspace state
app.get('/api/workspace', (_req, res) => {
  try {
    res.json(getWorkspacePayload());
  } catch (err) {
    res.status(500).json({ error: (err as Error).message });
  }
});

// Update ICP & Weights and re-rank all accounts
app.put('/api/icp', (req, res) => {
  try {
    const body = req.body;
    if (!body || !body.weights) {
      return res.status(400).json({ error: 'Invalid ICP payload' });
    }
    const payload = updateIcpAndRescore(body);
    return res.json(payload);
  } catch (err) {
    return res.status(500).json({ error: (err as Error).message });
  }
});

// Add single account
app.post('/api/accounts', (req, res) => {
  try {
    const input = req.body as NewAccountInput;
    if (!input?.companyName?.trim()) {
      return res.status(400).json({ error: 'Company name is required' });
    }
    createAccount(input);
    return res.status(201).json(getWorkspacePayload());
  } catch (err) {
    return res.status(500).json({ error: (err as Error).message });
  }
});

// Bulk CSV import
app.post('/api/accounts/import', (req, res) => {
  try {
    const rows = req.body?.accounts as NewAccountInput[];
    if (!Array.isArray(rows) || rows.length === 0) {
      return res.status(400).json({ error: 'No account rows provided' });
    }
    const importedCount = bulkImportAccounts(rows);
    return res.status(201).json({
      importedCount,
      workspace: getWorkspacePayload(),
    });
  } catch (err) {
    return res.status(500).json({ error: (err as Error).message });
  }
});

// Update outreach status
app.patch('/api/accounts/:id/status', (req, res) => {
  try {
    const id = Number(req.params.id);
    const status = req.body?.status as OutreachStatus;
    const valid: OutreachStatus[] = ['To Contact', 'Contacted', 'Replied', 'Deferred'];
    if (!valid.includes(status)) {
      return res.status(400).json({ error: 'Invalid outreach status' });
    }
    const updated = updateAccountStatus(id, status);
    if (!updated) {
      return res.status(404).json({ error: 'Account not found' });
    }
    return res.json(getWorkspacePayload());
  } catch (err) {
    return res.status(500).json({ error: (err as Error).message });
  }
});

// Delete account
app.delete('/api/accounts/:id', (req, res) => {
  try {
    const id = Number(req.params.id);
    const deleted = deleteAccount(id);
    if (!deleted) {
      return res.status(404).json({ error: 'Account not found' });
    }
    return res.json(getWorkspacePayload());
  } catch (err) {
    return res.status(500).json({ error: (err as Error).message });
  }
});

// Reset demo dataset
app.post('/api/accounts/reset-demo', (_req, res) => {
  try {
    return res.json(resetDemoDataset());
  } catch (err) {
    return res.status(500).json({ error: (err as Error).message });
  }
});

// Generate Gemini AI explanations for Top 20 accounts
app.post('/api/ai/explain-top20', async (req, res) => {
  try {
    const force = Boolean(req.body?.force);
    const icp = getIcpProfile();
    const top20 = getAllAccounts().slice(0, 20);
    const targets = force ? top20 : top20.filter((a) => !a.aiExplanation);

    if (targets.length === 0) {
      return res.json({ generatedCount: 0, workspace: getWorkspacePayload() });
    }

    // Process in chunks of 10 for reliable structured output latency
    let generatedCount = 0;
    for (let i = 0; i < targets.length; i += 10) {
      const chunk = targets.slice(i, i + 10);
      const explanations = await generateAccountExplanationsBatch(chunk, icp);
      for (const item of explanations) {
        if (item.accountId && item.whyContactThisWeek) {
          saveAccountAiExplanation(
            item.accountId,
            item.whyContactThisWeek,
            item.outreachAngle || ''
          );
          generatedCount++;
        }
      }
    }

    return res.json({
      generatedCount,
      workspace: getWorkspacePayload(),
    });
  } catch (err) {
    const message = (err as Error).message || 'Failed to generate AI explanations';
    const status = message.includes('GEMINI_API_KEY') ? 400 : 500;
    return res.status(status).json({ error: message });
  }
});

// Generate Gemini AI explanation for a single account
app.post('/api/ai/explain/:id', async (req, res) => {
  try {
    const id = Number(req.params.id);
    const account = getAccountById(id);
    if (!account) {
      return res.status(404).json({ error: 'Account not found' });
    }
    const icp = getIcpProfile();
    const results = await generateAccountExplanationsBatch([account], icp);
    const match = results[0];
    if (match) {
      saveAccountAiExplanation(id, match.whyContactThisWeek, match.outreachAngle || '');
    }
    return res.json(getWorkspacePayload());
  } catch (err) {
    const message = (err as Error).message || 'Failed to generate AI explanation';
    const status = message.includes('GEMINI_API_KEY') ? 400 : 500;
    return res.status(status).json({ error: message });
  }
});

async function startServer() {
  const PORT = 3000;

  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Account Prioritiser server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});
