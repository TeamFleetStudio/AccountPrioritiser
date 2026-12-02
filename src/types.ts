export type OutreachStatus = 'To Contact' | 'Contacted' | 'Replied' | 'Deferred';

export interface ScoringWeights {
  industry: number;
  size: number;
  region: number;
  funding: number;
  hiring: number;
  tech: number;
  timing: number;
}

export interface IcpProfile {
  id: number;
  name: string;
  serviceOffering: string;
  targetIndustries: string[];
  minEmployees: number;
  maxEmployees: number;
  targetRegions: string[];
  targetKeywords: string[];
  weights: ScoringWeights;
  updatedAt: string;
}

export interface ScoreBreakdown {
  industry: number;
  size: number;
  region: number;
  funding: number;
  hiring: number;
  tech: number;
  timing: number;
}

export interface AccountRecord {
  id: number;
  companyName: string;
  domain: string;
  industry: string;
  region: string;
  employees: number;
  annualRevenueM: number;
  fundingStage: string;
  recentFundingM: number;
  hiringRolesCount: number;
  hiringFocus: string;
  techSignals: string;
  growthSignal: string;
  intentSummary: string;
  lastContactDays: number;
  outreachStatus: OutreachStatus;
  icpScore: number;
  signalScore: number;
  totalScore: number;
  scoreBreakdown: ScoreBreakdown;
  aiExplanation: string | null;
  aiOutreachAngle: string | null;
  aiGeneratedAt: string | null;
  createdAt: string;
}

export interface NewAccountInput {
  companyName: string;
  domain: string;
  industry: string;
  region: string;
  employees: number;
  annualRevenueM: number;
  fundingStage: string;
  recentFundingM: number;
  hiringRolesCount: number;
  hiringFocus: string;
  techSignals: string;
  growthSignal: string;
  intentSummary: string;
  lastContactDays: number;
}

export interface WorkspaceStats {
  totalAccounts: number;
  top20AvgScore: number;
  highPriorityCount: number;
  pendingOutreachTop20: number;
  contactedOrRepliedTop20: number;
  explainedTop20Count: number;
}

export interface WorkspacePayload {
  icp: IcpProfile;
  accounts: AccountRecord[];
  stats: WorkspaceStats;
}
