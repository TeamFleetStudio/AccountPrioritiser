import { useMemo, useState } from 'react';
import { Search, ArrowUpRight, RefreshCw, Download } from 'lucide-react';
import type { AccountRecord, OutreachStatus, WorkspaceStats } from '../types';

interface Top20ViewProps {
  accounts: AccountRecord[];
  stats: WorkspaceStats;
  onSelectAccount: (account: AccountRecord, rank: number) => void;
  onStatusChange: (id: number, status: OutreachStatus) => Promise<void>;
  onExplainTop20: (force: boolean) => Promise<void>;
  onExplainSingle: (id: number) => Promise<void>;
  onExportCsv: () => void;
  explainingBatch: boolean;
  explainingId: number | null;
}

type StatusFilter = 'ALL' | OutreachStatus;

function getTierText(score: number): { label: string; className: string } {
  if (score >= 75) return { label: 'High Priority', className: 'text-emerald-700' };
  if (score >= 55) return { label: 'Warm', className: 'text-amber-700' };
  return { label: 'Monitor', className: 'text-slate-500' };
}

function getStatusTextClass(status: OutreachStatus): string {
  switch (status) {
    case 'Replied':
      return 'text-emerald-700';
    case 'Contacted':
      return 'text-blue-700';
    case 'Deferred':
      return 'text-slate-500';
    default:
      return 'text-amber-700';
  }
}

export default function Top20View({
  accounts,
  stats,
  onSelectAccount,
  onStatusChange,
  onExplainTop20,
  onExplainSingle,
  onExportCsv,
  explainingBatch,
  explainingId,
}: Top20ViewProps) {
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<StatusFilter>('ALL');

  const top20 = useMemo(() => accounts.slice(0, 20), [accounts]);

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return top20
      .map((acc, index) => ({ account: acc, rank: index + 1 }))
      .filter(({ account }) => {
        if (statusFilter !== 'ALL' && account.outreachStatus !== statusFilter) {
          return false;
        }
        if (!q) return true;
        return (
          account.companyName.toLowerCase().includes(q) ||
          account.industry.toLowerCase().includes(q) ||
          account.region.toLowerCase().includes(q) ||
          account.techSignals.toLowerCase().includes(q) ||
          account.intentSummary.toLowerCase().includes(q)
        );
      });
  }, [top20, search, statusFilter]);

  const missingAiCount = top20.filter((a) => !a.aiExplanation).length;

  return (
    <div className="space-y-6">
      {/* KPI Summary Row */}
      <div className="grid grid-cols-2 lg:grid-cols-4 divide-y lg:divide-y-0 lg:divide-x divide-slate-200 rounded-lg border border-slate-200 bg-white">
        <div className="px-5 py-4">
          <div className="text-xs font-medium text-slate-500">Top 20 Average Score</div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {stats.top20AvgScore}
            </span>
            <span className="text-xs text-slate-500">/ 100 composite</span>
          </div>
        </div>
        <div className="px-5 py-4">
          <div className="text-xs font-medium text-slate-500">High-Priority Accounts</div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-emerald-700 tabular-nums">
              {stats.highPriorityCount}
            </span>
            <span className="text-xs text-slate-500">score ≥ 75 across {stats.totalAccounts} total</span>
          </div>
        </div>
        <div className="px-5 py-4">
          <div className="text-xs font-medium text-slate-500">Weekly Outreach Queue</div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {stats.pendingOutreachTop20}
            </span>
            <span className="text-xs text-slate-500">
              pending · {stats.contactedOrRepliedTop20} contacted
            </span>
          </div>
        </div>
        <div className="px-5 py-4">
          <div className="text-xs font-medium text-slate-500">Gemini AI Briefs Ready</div>
          <div className="mt-1.5 flex items-baseline gap-2">
            <span className="font-mono text-2xl font-semibold text-slate-900 tabular-nums">
              {stats.explainedTop20Count}
              <span className="text-sm font-normal text-slate-400">/20</span>
            </span>
            <span className="text-xs text-slate-500">outreach explanations</span>
          </div>
        </div>
      </div>

      {/* Action & Filter Toolbar */}
      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div className="relative w-full sm:w-72">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Filter Top 20 by company, tech, signal..."
              className="w-full rounded-lg border border-slate-200 bg-white py-2 pl-9 pr-3 text-sm text-slate-900 placeholder:text-slate-400 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            {(['ALL', 'To Contact', 'Contacted', 'Replied'] as StatusFilter[]).map((tab) => {
              const active = statusFilter === tab;
              return (
                <button
                  key={tab}
                  type="button"
                  onClick={() => setStatusFilter(tab)}
                  className={`rounded-md px-3 py-1.5 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                    active
                      ? 'bg-white text-slate-900 shadow-sm'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  {tab === 'ALL' ? 'All Top 20' : tab}
                </button>
              );
            })}
          </div>
        </div>

        <div className="flex items-center gap-2.5">
          <button
            type="button"
            onClick={onExportCsv}
            disabled={top20.length === 0}
            className="inline-flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Download Top 20 CSV</span>
          </button>

          <button
            type="button"
            onClick={() => onExplainTop20(missingAiCount === 0)}
            disabled={explainingBatch || top20.length === 0}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            <RefreshCw className={`h-3.5 w-3.5 ${explainingBatch ? 'animate-spin' : ''}`} />
            <span>
              {explainingBatch
                ? 'Generating AI Explanations...'
                : missingAiCount > 0
                ? `Explain ${missingAiCount} Top Accounts with Gemini`
                : 'Refresh All 20 AI Explanations'}
            </span>
          </button>
        </div>
      </div>

      {/* Top 20 Ranked Table */}
      <div className="overflow-hidden rounded-lg border border-slate-200 bg-white">
        {filtered.length === 0 ? (
          <div className="px-6 py-14 text-center">
            <p className="text-sm font-medium text-slate-900">
              No ranked accounts match your current filter.
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Clear your search query or switch back to All Top 20.
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-medium text-slate-500">
                  <th className="py-3 pl-5 pr-3 w-14">Rank</th>
                  <th className="py-3 px-3 min-w-[230px]">Company & Profile</th>
                  <th className="py-3 px-3 text-right w-20">ICP Fit</th>
                  <th className="py-3 px-3 text-right w-20">Signals</th>
                  <th className="py-3 px-3 text-right w-28">Priority Score</th>
                  <th className="py-3 px-3 min-w-[280px]">Why Contact This Week</th>
                  <th className="py-3 px-3 w-36">Outreach Status</th>
                  <th className="py-3 pl-3 pr-5 text-right w-20">Brief</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 text-sm">
                {filtered.map(({ account, rank }) => {
                  const tier = getTierText(account.totalScore);
                  const isExplainingRow = explainingId === account.id;
                  return (
                    <tr
                      key={account.id}
                      onClick={() => onSelectAccount(account, rank)}
                      className="cursor-pointer transition-colors hover:bg-slate-50/90"
                    >
                      <td className="py-3.5 pl-5 pr-3 align-top font-mono text-xs font-semibold text-slate-500 tabular-nums">
                        #{String(rank).padStart(2, '0')}
                      </td>

                      <td className="py-3.5 px-3 align-top">
                        <div className="font-semibold text-slate-900">{account.companyName}</div>
                        <div className="mt-0.5 flex flex-wrap items-center gap-1.5 text-xs text-slate-500">
                          <span>{account.industry}</span>
                          <span aria-hidden="true">·</span>
                          <span>{account.region}</span>
                          <span aria-hidden="true">·</span>
                          <span className="font-mono tabular-nums">
                            {account.employees.toLocaleString()} emp
                          </span>
                        </div>
                        <div className="mt-1 text-xs text-slate-500 truncate max-w-[280px]">
                          {account.fundingStage} (${account.recentFundingM}M) · {account.hiringRolesCount} open roles
                        </div>
                      </td>

                      <td className="py-3.5 px-3 align-top text-right font-mono text-xs font-medium text-slate-700 tabular-nums">
                        {account.icpScore}%
                      </td>

                      <td className="py-3.5 px-3 align-top text-right font-mono text-xs font-medium text-slate-700 tabular-nums">
                        {account.signalScore}%
                      </td>

                      <td className="py-3.5 px-3 align-top text-right">
                        <div className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
                          {account.totalScore}
                        </div>
                        <div className={`text-[11px] font-medium ${tier.className}`}>
                          {tier.label}
                        </div>
                      </td>

                      <td className="py-3.5 px-3 align-top">
                        {account.aiExplanation ? (
                          <div className="space-y-1">
                            <p className="text-xs leading-relaxed text-slate-700 line-clamp-2">
                              {account.aiExplanation}
                            </p>
                            {account.aiOutreachAngle && (
                              <p className="text-[11px] text-blue-700 line-clamp-1">
                                Angle: {account.aiOutreachAngle}
                              </p>
                            )}
                          </div>
                        ) : (
                          <div className="space-y-1.5">
                            <p className="text-xs leading-relaxed text-slate-600 line-clamp-2">
                              {account.growthSignal}. {account.intentSummary}
                            </p>
                            <button
                              type="button"
                              disabled={isExplainingRow}
                              onClick={(e) => {
                                e.stopPropagation();
                                onExplainSingle(account.id);
                              }}
                              className="inline-flex items-center gap-1 text-[11px] font-medium text-blue-700 hover:underline disabled:opacity-50"
                            >
                              {isExplainingRow ? 'Generating Gemini brief...' : 'Generate Gemini explanation'}
                            </button>
                          </div>
                        )}
                      </td>

                      <td
                        className="py-3.5 px-3 align-top"
                        onClick={(e) => e.stopPropagation()}
                      >
                        <select
                          aria-label={`Outreach status for ${account.companyName}`}
                          value={account.outreachStatus}
                          onChange={(e) =>
                            onStatusChange(account.id, e.target.value as OutreachStatus)
                          }
                          className={`w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 text-xs font-medium focus:border-blue-600 focus:outline-none ${getStatusTextClass(
                            account.outreachStatus
                          )}`}
                        >
                          <option value="To Contact">To Contact</option>
                          <option value="Contacted">Contacted</option>
                          <option value="Replied">Replied</option>
                          <option value="Deferred">Deferred</option>
                        </select>
                      </td>

                      <td className="py-3.5 pl-3 pr-5 align-top text-right">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onSelectAccount(account, rank);
                          }}
                          className="inline-flex items-center gap-1 rounded-md border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0"
                        >
                          <span>Inspect</span>
                          <ArrowUpRight className="h-3 w-3" />
                        </button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
