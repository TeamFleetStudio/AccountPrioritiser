import type { AccountRecord, NewAccountInput } from '../types';

function escapeCsvCell(value: string | number | null | undefined): string {
  const str = value === null || value === undefined ? '' : String(value);
  if (str.includes('"') || str.includes(',') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function exportTop20ToCsv(accounts: AccountRecord[]): void {
  const top20 = accounts.slice(0, 20);
  const headers = [
    'Weekly Rank',
    'Company Name',
    'Domain',
    'Industry',
    'Region',
    'Employees',
    'Annual Revenue ($M)',
    'Total Priority Score',
    'ICP Fit Score',
    'Signal Score',
    'Outreach Status',
    'Funding Stage',
    'Recent Funding ($M)',
    'Open Roles',
    'Hiring Focus',
    'Tech Signals',
    'Growth Signal',
    'Last Contact (Days)',
    'Why Contact This Week (AI)',
    'Recommended Outreach Angle (AI)',
  ];

  const rows = top20.map((acc, idx) => [
    idx + 1,
    acc.companyName,
    acc.domain,
    acc.industry,
    acc.region,
    acc.employees,
    acc.annualRevenueM,
    acc.totalScore,
    acc.icpScore,
    acc.signalScore,
    acc.outreachStatus,
    acc.fundingStage,
    acc.recentFundingM,
    acc.hiringRolesCount,
    acc.hiringFocus,
    acc.techSignals,
    acc.growthSignal,
    acc.lastContactDays,
    acc.aiExplanation || acc.intentSummary,
    acc.aiOutreachAngle || '',
  ]);

  const csvContent = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((r) => r.map(escapeCsvCell).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = `top-20-weekly-accounts-${new Date().toISOString().slice(0, 10)}.csv`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function downloadSampleCsvTemplate(): void {
  const headers = [
    'company_name',
    'domain',
    'industry',
    'region',
    'employees',
    'annual_revenue_m',
    'funding_stage',
    'recent_funding_m',
    'hiring_roles_count',
    'hiring_focus',
    'tech_signals',
    'growth_signal',
    'intent_summary',
    'last_contact_days',
  ];

  const sampleRows = [
    [
      'Vertex Cloud Logistics',
      'vertexlogistics.io',
      'Logistics & Supply Chain',
      'North America',
      350,
      54,
      'Series B',
      29,
      15,
      'Data Platform, RevOps, Supply Chain Analytics',
      'Snowflake, Salesforce, AWS, dbt',
      'Expanded 4 regional hubs in Q4',
      'Hiring RevOps lead to unify fleet & CRM telemetry',
      90,
    ],
    [
      'PrismPay Treasury',
      'prismpay.co',
      'FinTech',
      'Europe',
      240,
      36,
      'Series B',
      22,
      12,
      'Enterprise AE, Data Engineer, Solutions Architect',
      'HubSpot, Snowflake, Kubernetes, Stripe',
      'Launched multi-currency B2B settlement API',
      'Scaling outbound sales across DACH & UK',
      75,
    ],
  ];

  const csvContent = [
    headers.join(','),
    ...sampleRows.map((r) => r.map(escapeCsvCell).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = 'sample-prospects-import.csv';
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

function splitCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (ch === '"') {
      if (inQuotes && line[i + 1] === '"') {
        current += '"';
        i++;
      } else {
        inQuotes = !inQuotes;
      }
    } else if (ch === ',' && !inQuotes) {
      result.push(current.trim());
      current = '';
    } else {
      current += ch;
    }
  }
  result.push(current.trim());
  return result;
}

export function parseAccountsCsv(csvText: string): NewAccountInput[] {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter((l) => l.length > 0);

  if (lines.length < 2) return [];

  const rawHeaders = splitCsvLine(lines[0]).map((h) =>
    h.toLowerCase().replace(/[^a-z0-9]/g, '_')
  );

  const getIndex = (candidates: string[]): number => {
    for (const cand of candidates) {
      const idx = rawHeaders.findIndex((h) => h === cand || h.includes(cand));
      if (idx !== -1) return idx;
    }
    return -1;
  };

  const idxName = getIndex(['company_name', 'company', 'account_name', 'name']);
  const idxDomain = getIndex(['domain', 'website', 'url']);
  const idxIndustry = getIndex(['industry', 'sector', 'vertical']);
  const idxRegion = getIndex(['region', 'geography', 'country', 'location']);
  const idxEmployees = getIndex(['employees', 'headcount', 'size']);
  const idxRevenue = getIndex(['annual_revenue_m', 'revenue', 'arr']);
  const idxStage = getIndex(['funding_stage', 'stage']);
  const idxFunding = getIndex(['recent_funding_m', 'funding']);
  const idxHiringCount = getIndex(['hiring_roles_count', 'open_roles', 'hiring_count']);
  const idxHiringFocus = getIndex(['hiring_focus', 'roles']);
  const idxTech = getIndex(['tech_signals', 'tech_stack', 'technologies']);
  const idxGrowth = getIndex(['growth_signal', 'growth']);
  const idxIntent = getIndex(['intent_summary', 'intent', 'notes']);
  const idxLastContact = getIndex(['last_contact_days', 'days_since_contact']);

  if (idxName === -1) {
    throw new Error('CSV must include a "company_name" or "company" column.');
  }

  const accounts: NewAccountInput[] = [];
  for (let i = 1; i < lines.length; i++) {
    const cols = splitCsvLine(lines[i]);
    const name = cols[idxName]?.trim();
    if (!name) continue;

    const toNum = (idx: number, fallback: number) => {
      if (idx === -1) return fallback;
      const n = Number(String(cols[idx] || '').replace(/[^0-9.-]/g, ''));
      return Number.isFinite(n) ? n : fallback;
    };

    const toStr = (idx: number, fallback: string) => {
      if (idx === -1) return fallback;
      return cols[idx]?.trim() || fallback;
    };

    accounts.push({
      companyName: name,
      domain: toStr(idxDomain, `${name.toLowerCase().replace(/[^a-z0-9]/g, '')}.com`),
      industry: toStr(idxIndustry, 'B2B SaaS'),
      region: toStr(idxRegion, 'North America'),
      employees: toNum(idxEmployees, 150),
      annualRevenueM: toNum(idxRevenue, 20),
      fundingStage: toStr(idxStage, 'Series A'),
      recentFundingM: toNum(idxFunding, 10),
      hiringRolesCount: toNum(idxHiringCount, 5),
      hiringFocus: toStr(idxHiringFocus, 'Sales & Operations'),
      techSignals: toStr(idxTech, 'Cloud CRM'),
      growthSignal: toStr(idxGrowth, 'Active hiring & expansion'),
      intentSummary: toStr(idxIntent, 'Imported via CSV pipeline upload'),
      lastContactDays: toNum(idxLastContact, 60),
    });
  }

  return accounts;
}
