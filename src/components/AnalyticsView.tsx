import { useMemo, useState } from 'react';
import type { AccountRecord } from '../types';

interface AnalyticsViewProps {
  accounts: AccountRecord[];
  onSelectAccount: (account: AccountRecord, rank: number) => void;
}

export default function AnalyticsView({ accounts, onSelectAccount }: AnalyticsViewProps) {
  const [hovered, setHovered] = useState<{ account: AccountRecord; rank: number } | null>(null);

  const top20 = useMemo(() => accounts.slice(0, 20), [accounts]);

  const industryStats = useMemo(() => {
    const map = new Map<string, { count: number; top20Count: number; avgScore: number; sum: number }>();
    accounts.forEach((acc, idx) => {
      const entry = map.get(acc.industry) || { count: 0, top20Count: 0, avgScore: 0, sum: 0 };
      entry.count += 1;
      if (idx < 20) entry.top20Count += 1;
      entry.sum += acc.totalScore;
      entry.avgScore = Math.round(entry.sum / entry.count);
      map.set(acc.industry, entry);
    });
    return Array.from(map.entries())
      .map(([industry, data]) => ({ industry, ...data }))
      .sort((a, b) => b.top20Count - a.top20Count || b.avgScore - a.avgScore);
  }, [accounts]);

  const statusBreakdown = useMemo(() => {
    const statuses: Record<string, number> = {
      'To Contact': 0,
      Contacted: 0,
      Replied: 0,
      Deferred: 0,
    };
    top20.forEach((a) => {
      statuses[a.outreachStatus] = (statuses[a.outreachStatus] || 0) + 1;
    });
    return Object.entries(statuses);
  }, [top20]);

  // SVG Scatter Dimensions
  const width = 620;
  const height = 340;
  const pad = { top: 24, right: 24, bottom: 44, left: 48 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;

  const toX = (icp: number) => pad.left + (Math.min(100, Math.max(0, icp)) / 100) * plotW;
  const toY = (sig: number) => pad.top + plotH - (Math.min(100, Math.max(0, sig)) / 100) * plotH;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
        {/* Scatter Plot: ICP Fit vs Business Signal Strength */}
        <div className="xl:col-span-7 rounded-lg border border-slate-200 bg-white p-6">
          <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
            <div>
              <h2 className="text-base font-semibold text-slate-900">
                ICP Fit vs. Business Signal Matrix
              </h2>
              <p className="text-xs text-slate-500">
                Top-right quadrant highlights accounts with strong ICP alignment and active buying signals. Click any point to inspect.
              </p>
            </div>
            <div className="flex items-center gap-4 text-xs text-slate-600 shrink-0">
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-blue-700" />
                Top 20
              </span>
              <span className="inline-flex items-center gap-1.5">
                <span className="inline-block h-2.5 w-2.5 rounded-full bg-slate-300" />
                Watchlist
              </span>
            </div>
          </div>

          <div className="relative">
            <svg
              viewBox={`0 0 ${width} ${height}`}
              className="w-full h-auto overflow-visible select-none"
              role="img"
              aria-label="Scatter plot of ICP Fit versus Signal Score"
            >
              {/* Quadrant shading for High ICP + High Signal */}
              <rect
                x={toX(60)}
                y={pad.top}
                width={toX(100) - toX(60)}
                height={toY(60) - pad.top}
                fill="#EFF6FF"
              />
              <text
                x={toX(98)}
                y={pad.top + 16}
                textAnchor="end"
                className="fill-blue-700 text-[10px] font-medium"
              >
                Immediate Outreach Zone
              </text>

              {/* Gridlines */}
              {[0, 25, 50, 75, 100].map((tick) => (
                <g key={tick}>
                  <line
                    x1={pad.left}
                    y1={toY(tick)}
                    x2={width - pad.right}
                    y2={toY(tick)}
                    stroke="#E2E8F0"
                    strokeDasharray={tick === 0 ? undefined : '3 3'}
                  />
                  <text
                    x={pad.left - 8}
                    y={toY(tick) + 3}
                    textAnchor="end"
                    className="fill-slate-400 text-[10px] font-mono"
                  >
                    {tick}
                  </text>

                  <line
                    x1={toX(tick)}
                    y1={pad.top}
                    x2={toX(tick)}
                    y2={height - pad.bottom}
                    stroke="#E2E8F0"
                    strokeDasharray={tick === 0 ? undefined : '3 3'}
                  />
                  <text
                    x={toX(tick)}
                    y={height - pad.bottom + 16}
                    textAnchor="middle"
                    className="fill-slate-400 text-[10px] font-mono"
                  >
                    {tick}
                  </text>
                </g>
              ))}

              {/* Axis Labels */}
              <text
                x={pad.left + plotW / 2}
                y={height - 6}
                textAnchor="middle"
                className="fill-slate-600 text-[11px] font-medium"
              >
                ICP Fit Score (%)
              </text>
              <text
                x={14}
                y={pad.top + plotH / 2}
                textAnchor="middle"
                transform={`rotate(-90 14 ${pad.top + plotH / 2})`}
                className="fill-slate-600 text-[11px] font-medium"
              >
                Signal Strength (%)
              </text>

              {/* Data Points */}
              {accounts.map((acc, idx) => {
                const rank = idx + 1;
                const isTop20 = rank <= 20;
                const isActive = hovered?.account.id === acc.id;
                return (
                  <circle
                    key={acc.id}
                    cx={toX(acc.icpScore)}
                    cy={toY(acc.signalScore)}
                    r={isActive ? 7.5 : isTop20 ? 5.5 : 4}
                    fill={isTop20 ? '#1D4ED8' : '#CBD5E1'}
                    stroke={isActive ? '#0F172A' : '#FFFFFF'}
                    strokeWidth={isActive ? 2 : 1.5}
                    className="cursor-pointer transition-all duration-150"
                    onMouseEnter={() => setHovered({ account: acc, rank })}
                    onMouseLeave={() => setHovered(null)}
                    onClick={() => onSelectAccount(acc, rank)}
                  />
                );
              })}
            </svg>

            {/* Fixed-height Hover Readout Bar */}
            <div className="mt-3 flex min-h-[38px] items-center justify-between rounded-md border border-slate-200 bg-slate-50 px-3.5 py-2 text-xs">
              {hovered ? (
                <>
                  <div className="font-medium text-slate-900">
                    <span className="font-mono text-slate-500 mr-2">
                      #{String(hovered.rank).padStart(2, '0')}
                    </span>
                    {hovered.account.companyName}
                    <span className="ml-2 text-slate-500 font-normal">
                      {hovered.account.industry}
                    </span>
                  </div>
                  <div className="font-mono text-slate-700 tabular-nums">
                    Total {hovered.account.totalScore} · ICP {hovered.account.icpScore}% · Signals{' '}
                    {hovered.account.signalScore}%
                  </div>
                </>
              ) : (
                <span className="text-slate-500">
                  Hover over any company dot to inspect its ICP vs. Signal positioning.
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Right Column: Industry Coverage & Weekly Queue Status */}
        <div className="xl:col-span-5 space-y-6">
          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <h2 className="text-base font-semibold text-slate-900 mb-1">
              Top 20 Industry Distribution
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Concentration of priority outreach accounts by industry vertical
            </p>
            <div className="space-y-3">
              {industryStats.map((row) => (
                <div key={row.industry} className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800">{row.industry}</span>
                    <span className="font-mono text-slate-600 tabular-nums">
                      {row.top20Count} in Top 20 · avg {row.avgScore}
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
                    <div
                      className="h-full rounded-full bg-slate-800"
                      style={{
                        width: `${Math.min(100, (row.top20Count / Math.max(1, top20.length)) * 100 * 2.5)}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-white p-6">
            <h2 className="text-base font-semibold text-slate-900 mb-1">
              Weekly Outreach Execution
            </h2>
            <p className="text-xs text-slate-500 mb-4">
              Current sales status across the Top 20 ranked accounts
            </p>
            <div className="grid grid-cols-2 gap-3">
              {statusBreakdown.map(([status, count]) => (
                <div
                  key={status}
                  className="rounded-md border border-slate-200 bg-slate-50/70 px-4 py-3"
                >
                  <div className="text-xs text-slate-500">{status}</div>
                  <div className="mt-1 font-mono text-xl font-semibold text-slate-900 tabular-nums">
                    {count}
                  </div>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Top 20 Score Composition Chart */}
      <div className="rounded-lg border border-slate-200 bg-white p-6">
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-2 mb-4">
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Top 20 Score Composition (ICP Fit vs. Business Signals)
            </h2>
            <p className="text-xs text-slate-500">
              Point contribution from firmographic ICP match versus active intent & growth signals
            </p>
          </div>
          <div className="flex items-center gap-4 text-xs text-slate-600">
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-slate-800" />
              ICP Fit Points
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="inline-block h-2.5 w-2.5 rounded-sm bg-blue-600" />
              Signal Points
            </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-2.5">
          {top20.map((acc, idx) => {
            const icpPts =
              (acc.scoreBreakdown.industry || 0) +
              (acc.scoreBreakdown.size || 0) +
              (acc.scoreBreakdown.region || 0);
            const sigPts =
              (acc.scoreBreakdown.funding || 0) +
              (acc.scoreBreakdown.hiring || 0) +
              (acc.scoreBreakdown.tech || 0) +
              (acc.scoreBreakdown.timing || 0);
            return (
              <button
                key={acc.id}
                type="button"
                onClick={() => onSelectAccount(acc, idx + 1)}
                className="grid grid-cols-[28px_150px_1fr_36px] items-center gap-2.5 text-left rounded px-1.5 py-1 hover:bg-slate-50 transition-colors"
              >
                <span className="font-mono text-xs text-slate-400 tabular-nums">
                  #{String(idx + 1).padStart(2, '0')}
                </span>
                <span className="truncate text-xs font-medium text-slate-800">
                  {acc.companyName}
                </span>
                <div className="flex h-2.5 w-full overflow-hidden rounded-full bg-slate-100">
                  <div
                    className="h-full bg-slate-800"
                    style={{ width: `${Math.min(100, icpPts)}%` }}
                    title={`ICP Fit: ${icpPts.toFixed(1)} pts`}
                  />
                  <div
                    className="h-full bg-blue-600"
                    style={{ width: `${Math.min(100 - icpPts, sigPts)}%` }}
                    title={`Signals: ${sigPts.toFixed(1)} pts`}
                  />
                </div>
                <span className="text-right font-mono text-xs font-semibold text-slate-900 tabular-nums">
                  {acc.totalScore}
                </span>
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
}
