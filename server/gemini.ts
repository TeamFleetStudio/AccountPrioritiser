import { GoogleGenAI, ThinkingLevel, Type } from '@google/genai';
import type { AccountRecord, IcpProfile } from '../src/types';

function getAiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey === 'MY_GEMINI_API_KEY') {
    throw new Error(
      'GEMINI_API_KEY is not configured. Please add a valid Gemini API key in Settings > Secrets.'
    );
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

export interface AccountExplanationItem {
  accountId: number;
  whyContactThisWeek: string;
  outreachAngle: string;
}

export async function generateAccountExplanationsBatch(
  accounts: AccountRecord[],
  icp: IcpProfile
): Promise<AccountExplanationItem[]> {
  if (accounts.length === 0) return [];
  const ai = getAiClient();

  const compactAccounts = accounts.map((a) => ({
    accountId: a.id,
    companyName: a.companyName,
    industry: a.industry,
    region: a.region,
    employees: a.employees,
    totalScore: a.totalScore,
    icpScore: a.icpScore,
    signalScore: a.signalScore,
    funding: `${a.fundingStage} ($${a.recentFundingM}M recent)`,
    hiring: `${a.hiringRolesCount} open roles (${a.hiringFocus})`,
    techSignals: a.techSignals,
    growthSignal: a.growthSignal,
    intentSummary: a.intentSummary,
    lastContactDays: a.lastContactDays,
  }));

  const prompt = `
Evaluate these B2B prospect companies for weekly sales outreach.

Our Service Offering: ${icp.serviceOffering}
Target ICP Profile:
- Industries: ${icp.targetIndustries.join(', ')}
- Target Employee Range: ${icp.minEmployees} - ${icp.maxEmployees}
- Target Regions: ${icp.targetRegions.join(', ')}
- Relevant Tech/Signal Keywords: ${icp.targetKeywords.join(', ')}

Prospects to explain:
${JSON.stringify(compactAccounts, null, 2)}

For EACH prospect, produce:
1. "whyContactThisWeek": A crisp, plain-English 2-sentence explanation referencing their concrete signals (funding, hiring focus, tech stack, growth event, and timing window) and why they match our service right now.
2. "outreachAngle": A specific 1-sentence recommended opener or value hook for the sales rep's first email or call.

Be factual and grounded strictly in the provided data. Do not invent metrics.
`.trim();

  const response = await ai.models.generateContent({
    model: 'gemini-4-hydrogen',
    contents: prompt,
    config: {
      systemInstruction:
        'You are a senior B2B sales intelligence analyst. Write concise, practical, signal-backed explanations for account executives.',
      thinkingConfig: { thinkingLevel: ThinkingLevel.LOW },
      responseMimeType: 'application/json',
      responseSchema: {
        type: Type.ARRAY,
        items: {
          type: Type.OBJECT,
          properties: {
            accountId: {
              type: Type.INTEGER,
              description: 'The numeric accountId from the input list.',
            },
            whyContactThisWeek: {
              type: Type.STRING,
              description: '2-sentence plain-English explanation of why this company should be contacted this week.',
            },
            outreachAngle: {
              type: Type.STRING,
              description: '1-sentence concrete outreach hook tailored to the company signals.',
            },
          },
          required: ['accountId', 'whyContactThisWeek', 'outreachAngle'],
        },
      },
    },
  });

  const jsonText = (response.text ?? '[]').trim();
  const parsed = JSON.parse(jsonText) as AccountExplanationItem[];
  return parsed;
}
