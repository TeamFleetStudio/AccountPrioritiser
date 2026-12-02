import { X, RefreshCw, ExternalLink, Building2, Users, Globe, TrendingUp, Briefcase, Cpu, Clock } from 'lucide-react';
import type { AccountRecord, OutreachStatus } from '../types';

interface AccountDetailDrawerProps {
  account: AccountRecord | null;
  rank: number | null;
  onClose: () => void;
  onStatusChange: (id: number, status: OutreachStatus) => Promise<void>;
  onExplainSingle: (id: number) => Promise<void>;
  explainingId: number | null;
}

const STATUS_OPTIONS: OutreachStatus[] = ['To Contact', 'Contacted', 'Replied', 'Deferred'];

function getScoreTierLabel(score: number): { label: string; colorClass: string } {
  if (score >= 75) return { label: 'High Priority', colorClass: 'text-emerald-700' };
  if (score >= 55) return { label: 'Warm Fit', colorClass: 'text-amber-700' };
  return { label: 'Monitor', colorClass: 'text-slate-600' };
}

export default function AccountDetailDrawer({
  account,
  rank,
  onClose,
  onStatusChange,
  onExplainSingle,
  explainingId,
}: AccountDetailDrawerProps) {
  if (!account) return null;

  const tier = getScoreTierLabel(account.totalScore);
  const isExplaining = explainingId === account.id;

  const breakdownRows = [
    { label: 'Industry Alignment', value: account.scoreBreakdown.industry ?? 0 },
    { label: 'Company Headcount Fit', value: account.scoreBreakdown.size ?? 0 },
    { label: 'Target Region Match', value: account.scoreBreakdown.region ?? 0 },
    { label: 'Funding & Capital Momentum', value: account.scoreBreakdown.funding ?? 0 },
    { label: 'Hiring Velocity Signal', value: account.scoreBreakdown.hiring ?? 0 },
    { label: 'Tech Stack & Keywords', value: account.scoreBreakdown.tech ?? 0 },
    { label: 'Outreach Timing Window', value: account.scoreBreakdown.timing ?? 0 },
  ];

  const maxMetric = Math.max(25, ...breakdownRows.map((r) => r.value));

  return (
    <div className="fixed inset-0 z-50 flex justify-end bg-slate-900/25 backdrop-blur-[1px]">
      <div className="absolute inset-0" onClick={onClose} aria-hidden="true" />
      <aside
        className="relative z-10 flex h-full w-full max-w-xl flex-col border-l border-slate-200 bg-white shadow-xl"
        aria-label={`Details for ${account.companyName}`}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4 border-b border-slate-200 px-6 py-5">
          <div className="min-w-0">
            <div className="flex items-center gap-2 text-xs text-slate-500">
              {rank !== null && (
                <span className="font-mono font-semibold text-slate-900 tabular-nums">
                  Rank #{String(rank).padStart(2, '0')}
                </span>
              )}
              {rank !== null && <span aria-hidden="true">·</span>}
              <span className={`font-medium ${tier.colorClass}`}>{tier.label}</span>
              <span aria-hidden="true">·</span>
              <span>{account.industry}</span>
            </div>
            <h2 className="mt-1 truncate text-xl font-semibold text-slate-900">
              {account.companyName}
            </h2>
            <a
              href={`https://${account.domain}`}
              target="_blank"
              rel="noreferrer"
              className="mt-0.5 inline-flex items-center gap-1 text-xs text-blue-700 hover:underline"
            >
              <span>{account.domain}</span>
              <ExternalLink className="h-3 w-3" />
            </a>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg border border-slate-200 p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
            aria-label="Close detail panel"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto px-6 py-5 space-y-6">
          {/* Score Strip */}
          <div className="grid grid-cols-3 divide-x divide-slate-200 border border-slate-200 rounded-lg bg-slate-50/70">
            <div className="px-4 py-3">
              <div className="text-xs text-slate-500">Total Priority</div>
              <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {account.totalScore}
                <span className="text-xs font-normal text-slate-400">/100</span>
              </div>
            </div>
            <div className="px-4 py-3">
              <div className="text-xs text-slate-500">ICP Fit</div>
              <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {account.icpScore}
                <span className="text-xs font-normal text-slate-400">%</span>
              </div>
            </div>
            <div className="px-4 py-3">
              <div className="text-xs text-slate-500">Signal Strength</div>
              <div className="mt-1 font-mono text-2xl font-semibold text-slate-900 tabular-nums">
                {account.signalScore}
                <span className="text-xs font-normal text-slate-400">%</span>
              </div>
            </div>
          </div>

          {/* Outreach Status Selector */}
          <div>
            <div className="text-xs font-medium text-slate-700 mb-2">Weekly Outreach Status</div>
            <div className="grid grid-cols-4 gap-1.5 rounded-lg bg-slate-100 p-1">
              {STATUS_OPTIONS.map((status) => {
                const active = account.outreachStatus === status;
                return (
                  <button
                    key={status}
                    type="button"
                    onClick={() => onStatusChange(account.id, status)}
                    className={`rounded-md px-2.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors ${
                      active
                        ? 'bg-white text-slate-900 shadow-sm'
                        : 'text-slate-600 hover:text-slate-900'
                    }`}
                  >
                    {status}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Gemini AI Explanation */}
          <div className="border-t border-slate-200 pt-5">
            <div className="flex items-center justify-between gap-3 mb-3">
              <h3 className="text-sm font-semibold text-slate-900">
                Why Contact This Week
              </h3>
              <button
                type="button"
                disabled={isExplaining}
                onClick={() => onExplainSingle(account.id)}
                className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 disabled:opacity-50 whitespace-nowrap shrink-0"
              >
                <RefreshCw className={`h-3.5 w-3.5 ${isExplaining ? 'animate-spin' : ''}`} />
                <span>{account.aiExplanation ? 'Refresh AI Brief' : 'Generate AI Brief'}</span>
              </button>
            </div>

            {account.aiExplanation ? (
              <div className="space-y-3 rounded-lg border border-slate-200 bg-slate-50/60 p-4">
                <p className="text-sm leading-relaxed text-slate-800">
                  {account.aiExplanation}
                </p>
                {account.aiOutreachAngle && (
                  <div className="border-t border-slate-200 pt-3">
                    <div className="text-xs font-medium text-slate-500 mb-1">
                      Recommended Outreach Hook
                    </div>
                    <p className="text-sm leading-relaxed text-slate-900">
                      {account.aiOutreachAngle}
                    </p>
                  </div>
                )}
              </div>
            ) : (
              <div className="rounded-lg border border-dashed border-slate-300 bg-slate-50/40 p-4 text-sm text-slate-600">
                No Gemini AI explanation generated yet for this account. Click{' '}
                <span className="font-medium text-slate-900">Generate AI Brief</span> above to
                synthesize a tailored recommendation from their business signals.
              </div>
            )}
          </div>

          {/* Deterministic Score Breakdown */}
          <div className="border-t border-slate-200 pt-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">
              Weighted Score Breakdown
            </h3>
            <div className="space-y-2.5">
              {breakdownRows.map((item) => (
                <div key={item.label} className="grid grid-cols-[175px_1fr_48px] items-center gap-3 text-xs">
                  <span className="text-slate-600 truncate">{item.label}</span>
                  <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-blue-700 transition-all duration-200"
                      style={{ width: `${Math.min(100, (item.value / maxMetric) * 100)}%` }}
                    />
                  </div>
                  <span className="text-right font-mono font-medium text-slate-900 tabular-nums">
                    +{item.value.toFixed(1)}
                  </span>
                </div>
              ))}
            </div>
          </div>

          {/* Account Signals & Firmographics */}
          <div className="border-t border-slate-200 pt-5">
            <h3 className="text-sm font-semibold text-slate-900 mb-3">
              Firmographics & Business Signals
            </h3>
            <dl className="divide-y divide-slate-100 border border-slate-200 rounded-lg text-sm">
              <div className="grid grid-cols-[150px_1fr] gap-3 px-4 py-2.5">
                <dt className="flex items-center gap-2 text-xs text-slate-500">
                  <Users className="h-3.5 w-3.5" />
                  <span>Scale</span>
                </dt>
                <dd className="text-slate-900 font-mono text-xs tabular-nums">
                  {account.employees.toLocaleString()} employees · ${account.annualRevenueM}M est. revenue
                </dd>
              </div>
              <div className="grid grid-cols-[150px_1fr] gap-3 px-4 py-2.5">
                <dt className="flex items-center gap-2 text-xs text-slate-500">
                  <Globe className="h-3.5 w-3.5" />
                  <span>Region</span>
                </dt>
                <dd className="text-slate-900 text-xs">{account.region}</dd>
              </div>
              <div className="grid grid-cols-[150px_1fr] gap-3 px-4 py-2.5">
                <dt className="flex items-center gap-2 text-xs text-slate-500">
                  <Building2 className="h-3.5 w-3.5" />
                  <span>Funding</span>
                </dt>
                <dd className="text-slate-900 text-xs tabular-nums">
                  {account.fundingStage} · ${account.recentFundingM}M recent capital
                </dd>
              </div>
              <div className="grid grid-cols-[150px_1fr] gap-3 px-4 py-2.5">
                <dt className="flex items-center gap-2 text-xs text-slate-500">
                  <Briefcase className="h-3.5 w-3.5" />
                  <span>Hiring ({account.hiringRolesCount} open)</span>
                </dt>
                <dd className="text-slate-900 text-xs">{account.hiringFocus}</dd>
              </div>
              <div className="grid grid-cols-[150px_1fr] gap-3 px-4 py-2.5">
                <dt className="flex items-center gap-2 text-xs text-slate-500">
                  <Cpu className="h-3.5 w-3.5" />
                  <span>Tech Signals</span>
                </dt>
                <dd className="text-slate-900 text-xs">{account.techSignals}</dd>
              </div>
              <div className="grid grid-cols-[150px_1fr] gap-3 px-4 py-2.5">
                <dt className="flex items-center gap-2 text-xs text-slate-500">
                  <TrendingUp className="h-3.5 w-3.5" />
                  <span>Growth Trigger</span>
                </dt>
                <dd className="text-slate-900 text-xs">{account.growthSignal}</dd>
              </div>
              <div className="grid grid-cols-[150px_1fr] gap-3 px-4 py-2.5">
                <dt className="flex items-center gap-2 text-xs text-slate-500">
                  <Clock className="h-3.5 w-3.5" />
                  <span>Recency Window</span>
                </dt>
                <dd className="text-slate-900 text-xs tabular-nums">
                  {account.lastContactDays} days since last touchpoint
                </dd>
              </div>
            </dl>
            <div className="mt-3 rounded-lg border border-slate-200 bg-slate-50 px-4 py-3 text-xs leading-relaxed text-slate-700">
              <span className="font-medium text-slate-900">Captured Intent Signal: </span>
              {account.intentSummary}
            </div>
          </div>
        </div>
      </aside>
    </div>
  );
}
