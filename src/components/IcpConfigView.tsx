import { useState, type FormEvent } from 'react';
import { Check, Plus, X } from 'lucide-react';
import type { IcpProfile, ScoringWeights } from '../types';

interface IcpConfigViewProps {
  icp: IcpProfile;
  availableIndustries: string[];
  availableRegions: string[];
  onSaveIcp: (nextIcp: Omit<IcpProfile, 'id' | 'updatedAt'>) => Promise<void>;
}

const WEIGHT_FIELDS: { key: keyof ScoringWeights; label: string; description: string }[] = [
  {
    key: 'industry',
    label: 'Industry Alignment',
    description: 'Matches one of your target vertical markets',
  },
  {
    key: 'size',
    label: 'Company Headcount Fit',
    description: 'Falls inside your preferred employee band',
  },
  {
    key: 'region',
    label: 'Target Geography',
    description: 'Located within active sales territories',
  },
  {
    key: 'funding',
    label: 'Funding & Capital Momentum',
    description: 'Recent fundraising stage and fresh capital raised',
  },
  {
    key: 'hiring',
    label: 'Hiring Velocity',
    description: 'Open roles indicating operational scaling & budget',
  },
  {
    key: 'tech',
    label: 'Tech Stack & Intent Keywords',
    description: 'Overlap with complementary tools and buyer triggers',
  },
  {
    key: 'timing',
    label: 'Outreach Timing Window',
    description: 'Prioritizes untouched accounts (>60 days since last touch)',
  },
];

export default function IcpConfigView({
  icp,
  availableIndustries,
  availableRegions,
  onSaveIcp,
}: IcpConfigViewProps) {
  const [name, setName] = useState(icp.name);
  const [serviceOffering, setServiceOffering] = useState(icp.serviceOffering);
  const [targetIndustries, setTargetIndustries] = useState<string[]>(icp.targetIndustries);
  const [targetRegions, setTargetRegions] = useState<string[]>(icp.targetRegions);
  const [minEmployees, setMinEmployees] = useState(icp.minEmployees);
  const [maxEmployees, setMaxEmployees] = useState(icp.maxEmployees);
  const [targetKeywords, setTargetKeywords] = useState<string[]>(icp.targetKeywords);
  const [newKeyword, setNewKeyword] = useState('');
  const [weights, setWeights] = useState<ScoringWeights>(icp.weights);
  const [saving, setSaving] = useState(false);
  const [savedNotice, setSavedNotice] = useState(false);

  const allIndustries = Array.from(new Set([...availableIndustries, ...targetIndustries])).sort();
  const allRegions = Array.from(new Set([...availableRegions, ...targetRegions])).sort();

  const totalWeight =
    weights.industry +
    weights.size +
    weights.region +
    weights.funding +
    weights.hiring +
    weights.tech +
    weights.timing;

  const toggleItem = (list: string[], setList: (next: string[]) => void, item: string) => {
    if (list.includes(item)) {
      setList(list.filter((i) => i !== item));
    } else {
      setList([...list, item]);
    }
  };

  const handleAddKeyword = () => {
    const clean = newKeyword.trim();
    if (!clean || targetKeywords.includes(clean)) return;
    setTargetKeywords([...targetKeywords, clean]);
    setNewKeyword('');
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setSavedNotice(false);
    try {
      await onSaveIcp({
        name,
        serviceOffering,
        targetIndustries,
        minEmployees,
        maxEmployees,
        targetRegions,
        targetKeywords,
        weights,
      });
      setSavedNotice(true);
      setTimeout(() => setSavedNotice(false), 3500);
    } finally {
      setSaving(false);
    }
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-slate-900">
            Ideal Customer Profile & Scoring Model
          </h2>
          <p className="text-xs text-slate-500">
            Changes immediately re-score all accounts in SQLite and update your Top 20 Weekly Contact List.
          </p>
        </div>
        <div className="flex items-center gap-3">
          {savedNotice && (
            <span className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
              <Check className="h-3.5 w-3.5" />
              <span>All accounts re-ranked</span>
            </span>
          )}
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 rounded-lg bg-blue-700 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-blue-800 disabled:opacity-60 whitespace-nowrap shrink-0"
          >
            {saving ? 'Re-scoring Pipeline...' : 'Save ICP & Re-Rank Top 20'}
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Left Column: ICP Criteria */}
        <div className="lg:col-span-7 space-y-5 rounded-lg border border-slate-200 bg-white p-6">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              ICP Profile Name
            </label>
            <input
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Our Service Offering (Used by Gemini AI for Outreach Angles)
            </label>
            <textarea
              rows={3}
              value={serviceOffering}
              onChange={(e) => setServiceOffering(e.target.value)}
              className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm text-slate-900 focus:border-blue-600 focus:outline-none"
            />
          </div>

          <div>
            <div className="text-xs font-medium text-slate-700 mb-2">Target Industries</div>
            <div className="flex flex-wrap gap-2">
              {allIndustries.map((ind) => {
                const selected = targetIndustries.includes(ind);
                return (
                  <button
                    key={ind}
                    type="button"
                    onClick={() => toggleItem(targetIndustries, setTargetIndustries, ind)}
                    className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      selected
                        ? 'border-blue-700 bg-blue-50 text-blue-800'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {ind}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Minimum Employees
              </label>
              <input
                type="number"
                min={1}
                value={minEmployees}
                onChange={(e) => setMinEmployees(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums focus:border-blue-600 focus:outline-none"
              />
            </div>
            <div>
              <label className="block text-xs font-medium text-slate-700 mb-1">
                Maximum Employees
              </label>
              <input
                type="number"
                min={1}
                value={maxEmployees}
                onChange={(e) => setMaxEmployees(Number(e.target.value))}
                className="w-full rounded-lg border border-slate-200 px-3 py-2 text-sm font-mono tabular-nums focus:border-blue-600 focus:outline-none"
              />
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-700 mb-2">Target Regions</div>
            <div className="flex flex-wrap gap-2">
              {allRegions.map((reg) => {
                const selected = targetRegions.includes(reg);
                return (
                  <button
                    key={reg}
                    type="button"
                    onClick={() => toggleItem(targetRegions, setTargetRegions, reg)}
                    className={`rounded-md border px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                      selected
                        ? 'border-blue-700 bg-blue-50 text-blue-800'
                        : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
                    }`}
                  >
                    {reg}
                  </button>
                );
              })}
            </div>
          </div>

          <div>
            <div className="text-xs font-medium text-slate-700 mb-2">
              Target Tech & Signal Keywords
            </div>
            <div className="flex gap-2 mb-2.5">
              <input
                type="text"
                value={newKeyword}
                onChange={(e) => setNewKeyword(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') {
                    e.preventDefault();
                    handleAddKeyword();
                  }
                }}
                placeholder="Add keyword (e.g. Databricks, NetSuite)..."
                className="flex-1 rounded-lg border border-slate-200 px-3 py-1.5 text-xs focus:border-blue-600 focus:outline-none"
              />
              <button
                type="button"
                onClick={handleAddKeyword}
                className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-100"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add</span>
              </button>
            </div>
            <div className="flex flex-wrap gap-2">
              {targetKeywords.map((kw) => (
                <button
                  key={kw}
                  type="button"
                  onClick={() => setTargetKeywords(targetKeywords.filter((k) => k !== kw))}
                  className="inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs text-slate-700 hover:border-red-200 hover:bg-red-50 hover:text-red-700"
                >
                  <span>{kw}</span>
                  <X className="h-3 w-3" />
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Right Column: Weight Sliders */}
        <div className="lg:col-span-5 rounded-lg border border-slate-200 bg-white p-6 space-y-5">
          <div className="flex items-center justify-between border-b border-slate-200 pb-3">
            <div>
              <h3 className="text-sm font-semibold text-slate-900">Signal & ICP Weights</h3>
              <p className="text-xs text-slate-500">Automatically normalized to 100 points</p>
            </div>
            <div className="font-mono text-xs font-semibold text-slate-700 tabular-nums">
              Raw Sum: {totalWeight}
            </div>
          </div>

          <div className="space-y-4">
            {WEIGHT_FIELDS.map((field) => {
              const rawVal = weights[field.key];
              const pct = totalWeight > 0 ? Math.round((rawVal / totalWeight) * 100) : 0;
              return (
                <div key={field.key} className="space-y-1.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-slate-800">{field.label}</span>
                    <span className="font-mono font-semibold text-blue-700 tabular-nums">
                      {pct}% ({rawVal} pts)
                    </span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={40}
                    value={rawVal}
                    onChange={(e) =>
                      setWeights({ ...weights, [field.key]: Number(e.target.value) })
                    }
                    className="w-full accent-blue-700 cursor-pointer"
                  />
                  <p className="text-[11px] text-slate-500">{field.description}</p>
                </div>
              );
            })}
          </div>
        </div>
      </div>
    </form>
  );
}
