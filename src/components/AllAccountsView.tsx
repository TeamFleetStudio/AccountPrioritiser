import { useMemo, useRef, useState, type ChangeEvent, type FormEvent } from 'react';
import { Search, Upload, Plus, Trash2, RotateCcw, FileSpreadsheet, X } from 'lucide-react';
import type { AccountRecord, NewAccountInput } from '../types';
import { downloadSampleCsvTemplate, parseAccountsCsv } from '../utils/csv';

interface AllAccountsViewProps {
  accounts: AccountRecord[];
  onSelectAccount: (account: AccountRecord, rank: number) => void;
  onAddAccount: (input: NewAccountInput) => Promise<void>;
  onImportCsv: (rows: NewAccountInput[]) => Promise<number>;
  onDeleteAccount: (id: number) => Promise<void>;
  onResetDemo: () => Promise<void>;
}

const INITIAL_FORM: NewAccountInput = {
  companyName: '',
  domain: '',
  industry: 'B2B SaaS',
  region: 'North America',
  employees: 220,
  annualRevenueM: 32,
  fundingStage: 'Series B',
  recentFundingM: 20,
  hiringRolesCount: 12,
  hiringFocus: 'Revenue Operations, Data Engineering',
  techSignals: 'Snowflake, Salesforce, AWS',
  growthSignal: 'Expanding commercial GTM team',
  intentSummary: 'Evaluating automated account scoring and warehouse sync.',
  lastContactDays: 75,
};

export default function AllAccountsView({
  accounts,
  onSelectAccount,
  onAddAccount,
  onImportCsv,
  onDeleteAccount,
  onResetDemo,
}: AllAccountsViewProps) {
  const [search, setSearch] = useState('');
  const [industryFilter, setIndustryFilter] = useState('ALL');
  const [regionFilter, setRegionFilter] = useState('ALL');
  const [showAddModal, setShowAddModal] = useState(false);
  const [form, setForm] = useState<NewAccountInput>(INITIAL_FORM);
  const [submitting, setSubmitting] = useState(false);
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const [importError, setImportError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const industries = useMemo(
    () => Array.from(new Set(accounts.map((a) => a.industry))).sort(),
    [accounts]
  );
  const regions = useMemo(
    () => Array.from(new Set(accounts.map((a) => a.region))).sort(),
    [accounts]
  );

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return accounts
      .map((acc, idx) => ({ account: acc, rank: idx + 1 }))
      .filter(({ account }) => {
        if (industryFilter !== 'ALL' && account.industry !== industryFilter) return false;
        if (regionFilter !== 'ALL' && account.region !== regionFilter) return false;
        if (!q) return true;
        return (
          account.companyName.toLowerCase().includes(q) ||
          account.domain.toLowerCase().includes(q) ||
          account.techSignals.toLowerCase().includes(q)
        );
      });
  }, [accounts, search, industryFilter, regionFilter]);

  const handleFileChange = async (e: ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImportError(null);
    setImportNotice(null);

    try {
      const text = await file.text();
      const parsed = parseAccountsCsv(text);
      if (parsed.length === 0) {
        setImportError('No valid account rows found in the uploaded CSV.');
        return;
      }
      const count = await onImportCsv(parsed);
      setImportNotice(`Imported ${count} prospect accounts and re-scored the Weekly Top 20.`);
    } catch (err) {
      setImportError((err as Error).message);
    } finally {
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleAddSubmit = async (e: FormEvent) => {
    e.preventDefault();
    if (!form.companyName.trim()) return;
    setSubmitting(true);
    try {
      await onAddAccount(form);
      setForm(INITIAL_FORM);
      setShowAddModal(false);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-2.5">
          <div className="relative w-full sm:w-64">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search all prospects..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <select
            aria-label="Filter by industry"
            value={industryFilter}
            onChange={(e) => setIndustryFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
          >
            <option value="ALL">All Industries</option>
            {industries.map((ind) => (
              <option key={ind} value={ind}>
                {ind}
              </option>
            ))}
          </select>

          <select
            aria-label="Filter by region"
            value={regionFilter}
            onChange={(e) => setRegionFilter(e.target.value)}
            className="rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:border-blue-600 focus:outline-none"
          >
            <option value="ALL">All Regions</option>
            {regions.map((reg) => (
              <option key={reg} value={reg}>
                {reg}
              </option>
            ))}
          </select>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <input
            ref={fileInputRef}
            type="file"
            accept=".csv,text/csv"
            onChange={handleFileChange}
            className="hidden"
          />

          <button
            type="button"
            onClick={downloadSampleCsvTemplate}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <FileSpreadsheet className="h-3.5 w-3.5" />
            <span>Sample CSV</span>
          </button>

          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <Upload className="h-3.5 w-3.5" />
            <span>Upload CSV</span>
          </button>

          <button
            type="button"
            onClick={onResetDemo}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
          >
            <RotateCcw className="h-3.5 w-3.5" />
            <span>Reset Sample Data</span>
          </button>

          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-800 whitespace-nowrap shrink-0"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>Add Company</span>
          </button>
        </div>
      </div>

      {importNotice && (
        <div className="flex items-center justify-between rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-2.5 text-xs text-emerald-800">
          <span>{importNotice}</span>
          <button type="button" onClick={() => setImportNotice(null)} className="font-medium underline">
            Dismiss
          </button>
        </div>
      )}

      {importError && (
        <div className="flex items-center justify-between rounded-lg border border-red-200 bg-red-50 px-4 py-2.5 text-xs text-red-800">
          <span>{importError}</span>
          <button type="button" onClick={() => setImportError(null)} className="font-medium underline">
            Dismiss
          </button>
        </div>
      )}

      {/* Full Database Table */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 bg-slate-50/70 px-5 py-3 text-xs text-slate-500">
          <span>
            Showing <strong className="font-mono text-slate-900 tabular-nums">{filtered.length}</strong> of{' '}
            <strong className="font-mono text-slate-900 tabular-nums">{accounts.length}</strong> stored accounts
          </span>
          <span>Top 20 cutoff automatically feeds the Weekly Contact Queue</span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full border-collapse text-left">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50/40 text-xs font-medium text-slate-500">
                <th className="py-3 pl-5 pr-3 w-14">Rank</th>
                <th className="py-3 px-3">Company</th>
                <th className="py-3 px-3">Industry & Region</th>
                <th className="py-3 px-3 text-right">Employees</th>
                <th className="py-3 px-3 text-right">Funding</th>
                <th className="py-3 px-3 text-right">Open Roles</th>
                <th className="py-3 px-3 text-right">ICP</th>
                <th className="py-3 px-3 text-right">Signals</th>
                <th className="py-3 px-3 text-right">Score</th>
                <th className="py-3 pl-3 pr-5 text-right w-16">Remove</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200 text-xs">
              {filtered.map(({ account, rank }) => (
                <tr
                  key={account.id}
                  onClick={() => onSelectAccount(account, rank)}
                  className="cursor-pointer transition-colors hover:bg-slate-50"
                >
                  <td className="py-3 pl-5 pr-3 font-mono font-medium text-slate-500 tabular-nums">
                    #{String(rank).padStart(2, '0')}
                    {rank <= 20 && (
                      <div className="text-[10px] font-sans font-medium text-blue-700">Top 20</div>
                    )}
                  </td>
                  <td className="py-3 px-3">
                    <div className="font-semibold text-slate-900 text-sm">{account.companyName}</div>
                    <div className="text-slate-500">{account.domain}</div>
                  </td>
                  <td className="py-3 px-3 text-slate-600">
                    {account.industry} · {account.region}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-slate-700 tabular-nums">
                    {account.employees.toLocaleString()}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-slate-700 tabular-nums">
                    {account.fundingStage} · ${account.recentFundingM}M
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-slate-700 tabular-nums">
                    {account.hiringRolesCount}
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-slate-700 tabular-nums">
                    {account.icpScore}%
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-slate-700 tabular-nums">
                    {account.signalScore}%
                  </td>
                  <td className="py-3 px-3 text-right font-mono text-sm font-semibold text-slate-900 tabular-nums">
                    {account.totalScore}
                  </td>
                  <td
                    className="py-3 pl-3 pr-5 text-right"
                    onClick={(e) => e.stopPropagation()}
                  >
                    <button
                      type="button"
                      onClick={() => onDeleteAccount(account.id)}
                      className="rounded p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-700"
                      aria-label={`Delete ${account.companyName}`}
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Add Account Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/35 p-4">
          <div className="w-full max-w-2xl rounded-lg border border-slate-200 bg-white shadow-xl">
            <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
              <h2 className="text-base font-semibold text-slate-900">Add Prospect Company</h2>
              <button
                type="button"
                onClick={() => setShowAddModal(false)}
                className="rounded p-1 text-slate-400 hover:text-slate-900"
                aria-label="Close modal"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
            <form onSubmit={handleAddSubmit} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Company Name
                  </label>
                  <input
                    required
                    type="text"
                    value={form.companyName}
                    onChange={(e) => setForm({ ...form, companyName: e.target.value })}
                    placeholder="e.g. Horizon Freight AI"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Domain</label>
                  <input
                    required
                    type="text"
                    value={form.domain}
                    onChange={(e) => setForm({ ...form, domain: e.target.value })}
                    placeholder="e.g. horizonfreight.io"
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Industry</label>
                  <input
                    required
                    type="text"
                    value={form.industry}
                    onChange={(e) => setForm({ ...form, industry: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Region</label>
                  <input
                    required
                    type="text"
                    value={form.region}
                    onChange={(e) => setForm({ ...form, region: e.target.value })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">Employees</label>
                  <input
                    type="number"
                    min={1}
                    value={form.employees}
                    onChange={(e) => setForm({ ...form, employees: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Recent Funding ($M)
                  </label>
                  <input
                    type="number"
                    min={0}
                    step="0.5"
                    value={form.recentFundingM}
                    onChange={(e) => setForm({ ...form, recentFundingM: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Open Roles Count
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.hiringRolesCount}
                    onChange={(e) => setForm({ ...form, hiringRolesCount: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:border-blue-600 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-slate-700 mb-1">
                    Days Since Last Contact
                  </label>
                  <input
                    type="number"
                    min={0}
                    value={form.lastContactDays}
                    onChange={(e) => setForm({ ...form, lastContactDays: Number(e.target.value) })}
                    className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono focus:border-blue-600 focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Tech Signals (comma-separated)
                </label>
                <input
                  type="text"
                  value={form.techSignals}
                  onChange={(e) => setForm({ ...form, techSignals: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-slate-700 mb-1">
                  Growth & Intent Summary
                </label>
                <textarea
                  rows={2}
                  value={form.intentSummary}
                  onChange={(e) => setForm({ ...form, intentSummary: e.target.value })}
                  className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm focus:border-blue-600 focus:outline-none"
                />
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="rounded-lg border border-slate-200 px-4 py-2 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={submitting}
                  className="rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white hover:bg-blue-800 disabled:opacity-60"
                >
                  {submitting ? 'Saving & Scoring...' : 'Save & Score Account'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
