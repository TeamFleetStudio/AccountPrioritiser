import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  ListOrdered,
  Database,
  SlidersHorizontal,
  BarChart3,
  Download,
  Menu,
  X,
  AlertCircle,
} from 'lucide-react';
import type {
  AccountRecord,
  IcpProfile,
  NewAccountInput,
  OutreachStatus,
  WorkspacePayload,
} from './types';
import { exportTop20ToCsv } from './utils/csv';
import Top20View from './components/Top20View';
import AllAccountsView from './components/AllAccountsView';
import IcpConfigView from './components/IcpConfigView';
import AnalyticsView from './components/AnalyticsView';
import AccountDetailDrawer from './components/AccountDetailDrawer';

type ActiveTab = 'top20' | 'accounts' | 'icp' | 'analytics';

const NAV_ITEMS: { id: ActiveTab; label: string; icon: typeof ListOrdered }[] = [
  { id: 'top20', label: 'Weekly Top 20', icon: ListOrdered },
  { id: 'accounts', label: 'All Accounts', icon: Database },
  { id: 'icp', label: 'ICP & Weights', icon: SlidersHorizontal },
  { id: 'analytics', label: 'Signal Analytics', icon: BarChart3 },
];

export default function App() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('top20');
  const [workspace, setWorkspace] = useState<WorkspacePayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [explainingBatch, setExplainingBatch] = useState(false);
  const [explainingId, setExplainingId] = useState<number | null>(null);
  const [selectedAccountId, setSelectedAccountId] = useState<number | null>(null);
  const [selectedRank, setSelectedRank] = useState<number | null>(null);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);

  const loadWorkspace = useCallback(async () => {
    try {
      setError(null);
      const res = await fetch('/api/workspace');
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Failed to load workspace');
      }
      setWorkspace(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    loadWorkspace();
  }, [loadWorkspace]);

  const selectedAccount = useMemo(() => {
    if (!workspace || selectedAccountId === null) return null;
    return workspace.accounts.find((a) => a.id === selectedAccountId) || null;
  }, [workspace, selectedAccountId]);

  const handleSelectAccount = (account: AccountRecord, rank: number) => {
    setSelectedAccountId(account.id);
    setSelectedRank(rank);
  };

  const handleStatusChange = async (id: number, status: OutreachStatus) => {
    try {
      setError(null);
      const res = await fetch(`/api/accounts/${id}/status`, {
        method: 'PATCH',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to update status');
      setWorkspace(data);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleSaveIcp = async (nextIcp: Omit<IcpProfile, 'id' | 'updatedAt'>) => {
    try {
      setError(null);
      const res = await fetch('/api/icp', {
        method: 'PUT',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(nextIcp),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to save ICP configuration');
      setWorkspace(data);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleAddAccount = async (input: NewAccountInput) => {
    try {
      setError(null);
      const res = await fetch('/api/accounts', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(input),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to add company');
      setWorkspace(data);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleImportCsv = async (rows: NewAccountInput[]): Promise<number> => {
    setError(null);
    const res = await fetch('/api/accounts/import', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ accounts: rows }),
    });
    const data = await res.json();
    if (!res.ok) throw new Error(data.error || 'Failed to import CSV');
    setWorkspace(data.workspace);
    return data.importedCount;
  };

  const handleDeleteAccount = async (id: number) => {
    try {
      setError(null);
      const res = await fetch(`/api/accounts/${id}`, { method: 'DELETE' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to delete account');
      if (selectedAccountId === id) {
        setSelectedAccountId(null);
      }
      setWorkspace(data);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleResetDemo = async () => {
    try {
      setError(null);
      const res = await fetch('/api/accounts/reset-demo', { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to reset sample data');
      setSelectedAccountId(null);
      setWorkspace(data);
    } catch (err) {
      setError((err as Error).message);
    }
  };

  const handleExplainTop20 = async (force: boolean) => {
    setExplainingBatch(true);
    setError(null);
    try {
      const res = await fetch('/api/ai/explain-top20', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ force }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate AI explanations');
      setWorkspace(data.workspace);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setExplainingBatch(false);
    }
  };

  const handleExplainSingle = async (id: number) => {
    setExplainingId(id);
    setError(null);
    try {
      const res = await fetch(`/api/ai/explain/${id}`, { method: 'POST' });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Failed to generate AI explanation');
      setWorkspace(data);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setExplainingId(null);
    }
  };

  const availableIndustries = useMemo(() => {
    if (!workspace) return [];
    return Array.from(new Set(workspace.accounts.map((a) => a.industry))).sort();
  }, [workspace]);

  const availableRegions = useMemo(() => {
    if (!workspace) return [];
    return Array.from(new Set(workspace.accounts.map((a) => a.region))).sort();
  }, [workspace]);

  const activeNavLabel = NAV_ITEMS.find((n) => n.id === activeTab)?.label ?? 'Weekly Top 20';

  return (
    <div className="min-h-screen bg-[#F8FAFC] text-slate-900 flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white">
        <div className="border-b border-slate-200 px-6 py-5">
          <div className="font-display text-base font-bold tracking-tight text-slate-900 whitespace-nowrap">
            Account Prioritiser
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Who to Contact This Week
          </p>
        </div>

        <nav className="flex-1 px-3 py-4 space-y-1" aria-label="Workspace navigation">
          {NAV_ITEMS.map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setActiveTab(item.id)}
                className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                  active
                    ? 'bg-slate-900 text-white'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                <Icon className="h-4 w-4 shrink-0" />
                <span>{item.label}</span>
              </button>
            );
          })}
        </nav>

        {workspace && (
          <div className="border-t border-slate-200 px-5 py-4 space-y-2 text-xs">
            <div className="font-medium text-slate-800 truncate">
              {workspace.icp.name}
            </div>
            <div className="text-slate-500 leading-relaxed">
              {workspace.icp.targetIndustries.slice(0, 3).join(' · ')}
              {workspace.icp.targetIndustries.length > 3 &&
                ` +${workspace.icp.targetIndustries.length - 3}`}
            </div>
            <div className="font-mono text-slate-600 tabular-nums">
              {workspace.icp.minEmployees}–{workspace.icp.maxEmployees} employees
            </div>
          </div>
        )}
      </aside>

      {/* Mobile Sidebar Overlay */}
      {mobileNavOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/30"
            onClick={() => setMobileNavOpen(false)}
            aria-hidden="true"
          />
          <aside className="relative z-10 flex w-64 flex-col bg-white border-r border-slate-200">
            <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
              <span className="font-display text-base font-bold text-slate-900">
                Account Prioritiser
              </span>
              <button
                type="button"
                onClick={() => setMobileNavOpen(false)}
                className="rounded p-1 text-slate-500 hover:text-slate-900"
                aria-label="Close navigation"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <nav className="flex-1 px-3 py-4 space-y-1">
              {NAV_ITEMS.map((item) => {
                const Icon = item.icon;
                const active = activeTab === item.id;
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => {
                      setActiveTab(item.id);
                      setMobileNavOpen(false);
                    }}
                    className={`flex w-full items-center gap-3 rounded-lg px-3.5 py-2.5 text-sm font-medium transition-colors whitespace-nowrap shrink-0 ${
                      active
                        ? 'bg-slate-900 text-white'
                        : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                    }`}
                  >
                    <Icon className="h-4 w-4 shrink-0" />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>
          </aside>
        </div>
      )}

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-5 lg:px-8">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileNavOpen(true)}
              className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation menu"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex items-center gap-2 text-sm truncate">
              <span className="text-slate-400 hidden sm:inline">Sales Intelligence</span>
              <span className="text-slate-300 hidden sm:inline">/</span>
              <h1 className="font-display font-semibold text-slate-900 truncate">
                {activeNavLabel}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {workspace && (
              <button
                type="button"
                onClick={() => exportTop20ToCsv(workspace.accounts)}
                className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3.5 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
              >
                <Download className="h-3.5 w-3.5" />
                <span>Export Top 20 CSV</span>
              </button>
            )}
          </div>
        </header>

        {/* Main Viewport */}
        <main className="flex-1 px-5 py-6 lg:px-8">
          <div className="mx-auto max-w-[1280px] space-y-5">
            {error && (
              <div className="flex items-start justify-between gap-3 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-xs text-red-800">
                <div className="flex items-start gap-2.5">
                  <AlertCircle className="h-4 w-4 shrink-0 mt-0.5 text-red-700" />
                  <div>
                    <div className="font-semibold">Action could not be completed</div>
                    <p className="mt-0.5 text-red-700">{error}</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setError(null)}
                  className="font-medium underline shrink-0"
                >
                  Dismiss
                </button>
              </div>
            )}

            {loading || !workspace ? (
              <div className="space-y-5">
                <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
                  {[0, 1, 2, 3].map((i) => (
                    <div
                      key={i}
                      className="h-24 rounded-lg border border-slate-200 bg-white animate-pulse"
                    />
                  ))}
                </div>
                <div className="h-96 rounded-lg border border-slate-200 bg-white animate-pulse" />
              </div>
            ) : (
              <>
                {activeTab === 'top20' && (
                  <Top20View
                    accounts={workspace.accounts}
                    stats={workspace.stats}
                    onSelectAccount={handleSelectAccount}
                    onStatusChange={handleStatusChange}
                    onExplainTop20={handleExplainTop20}
                    onExplainSingle={handleExplainSingle}
                    onExportCsv={() => exportTop20ToCsv(workspace.accounts)}
                    explainingBatch={explainingBatch}
                    explainingId={explainingId}
                  />
                )}

                {activeTab === 'accounts' && (
                  <AllAccountsView
                    accounts={workspace.accounts}
                    onSelectAccount={handleSelectAccount}
                    onAddAccount={handleAddAccount}
                    onImportCsv={handleImportCsv}
                    onDeleteAccount={handleDeleteAccount}
                    onResetDemo={handleResetDemo}
                  />
                )}

                {activeTab === 'icp' && (
                  <IcpConfigView
                    icp={workspace.icp}
                    availableIndustries={availableIndustries}
                    availableRegions={availableRegions}
                    onSaveIcp={handleSaveIcp}
                  />
                )}

                {activeTab === 'analytics' && (
                  <AnalyticsView
                    accounts={workspace.accounts}
                    onSelectAccount={handleSelectAccount}
                  />
                )}
              </>
            )}
          </div>
        </main>
      </div>

      <AccountDetailDrawer
        account={selectedAccount}
        rank={selectedRank}
        onClose={() => setSelectedAccountId(null)}
        onStatusChange={handleStatusChange}
        onExplainSingle={handleExplainSingle}
        explainingId={explainingId}
      />
    </div>
  );
}
