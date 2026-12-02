import Database from 'better-sqlite3';
import path from 'path';
import type {
  AccountRecord,
  IcpProfile,
  NewAccountInput,
  OutreachStatus,
  ScoreBreakdown,
  WorkspacePayload,
  WorkspaceStats,
} from '../src/types';

const DB_PATH = path.resolve(process.cwd(), 'account_prioritiser.db');
const db = new Database(DB_PATH);
db.pragma('journal_mode = WAL');

db.exec(`
  CREATE TABLE IF NOT EXISTS icp_profiles (
    id INTEGER PRIMARY KEY CHECK (id = 1),
    name TEXT NOT NULL,
    service_offering TEXT NOT NULL,
    target_industries TEXT NOT NULL,
    min_employees INTEGER NOT NULL,
    max_employees INTEGER NOT NULL,
    target_regions TEXT NOT NULL,
    target_keywords TEXT NOT NULL,
    weight_industry INTEGER NOT NULL,
    weight_size INTEGER NOT NULL,
    weight_region INTEGER NOT NULL,
    weight_funding INTEGER NOT NULL,
    weight_hiring INTEGER NOT NULL,
    weight_tech INTEGER NOT NULL,
    weight_timing INTEGER NOT NULL,
    updated_at TEXT NOT NULL
  );

  CREATE TABLE IF NOT EXISTS accounts (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    company_name TEXT NOT NULL,
    domain TEXT NOT NULL,
    industry TEXT NOT NULL,
    region TEXT NOT NULL,
    employees INTEGER NOT NULL,
    annual_revenue_m REAL NOT NULL,
    funding_stage TEXT NOT NULL,
    recent_funding_m REAL NOT NULL,
    hiring_roles_count INTEGER NOT NULL,
    hiring_focus TEXT NOT NULL,
    tech_signals TEXT NOT NULL,
    growth_signal TEXT NOT NULL,
    intent_summary TEXT NOT NULL,
    last_contact_days INTEGER NOT NULL,
    outreach_status TEXT NOT NULL DEFAULT 'To Contact',
    icp_score REAL NOT NULL DEFAULT 0,
    signal_score REAL NOT NULL DEFAULT 0,
    total_score REAL NOT NULL DEFAULT 0,
    score_breakdown TEXT NOT NULL DEFAULT '{}',
    ai_explanation TEXT,
    ai_outreach_angle TEXT,
    ai_generated_at TEXT,
    created_at TEXT NOT NULL
  );
`);

export const DEFAULT_ICP: Omit<IcpProfile, 'id' | 'updatedAt'> = {
  name: 'Mid-Market Cloud & Revenue Operations ICP',
  serviceOffering:
    'B2B revenue analytics, data warehouse automation, and AI-assisted outbound intelligence for scaling operations teams.',
  targetIndustries: ['FinTech', 'Logistics & Supply Chain', 'B2B SaaS', 'Healthcare Tech'],
  minEmployees: 80,
  maxEmployees: 1200,
  targetRegions: ['North America', 'Europe', 'APAC'],
  targetKeywords: ['Snowflake', 'Salesforce', 'HubSpot', 'Kubernetes', 'RevOps', 'Data Platform', 'API', 'ERP'],
  weights: {
    industry: 20,
    size: 15,
    region: 10,
    funding: 18,
    hiring: 15,
    tech: 12,
    timing: 10,
  },
};

export const SEED_ACCOUNTS: NewAccountInput[] = [
  {
    companyName: 'Vanguard Freight Systems',
    domain: 'vanguardfreight.io',
    industry: 'Logistics & Supply Chain',
    region: 'North America',
    employees: 420,
    annualRevenueM: 68,
    fundingStage: 'Series B',
    recentFundingM: 34,
    hiringRolesCount: 19,
    hiringFocus: 'Data Engineering, Revenue Operations, Fleet Analytics',
    techSignals: 'Snowflake, Salesforce, AWS, dbt',
    growthSignal: 'Expanded 3 regional distribution hubs in Q3',
    intentSummary: 'VP of RevOps posted job requisitions for pipeline attribution & warehouse sync.',
    lastContactDays: 120,
  },
  {
    companyName: 'ClearLedger Financial',
    domain: 'clearledger.com',
    industry: 'FinTech',
    region: 'North America',
    employees: 310,
    annualRevenueM: 52,
    fundingStage: 'Series B',
    recentFundingM: 28,
    hiringRolesCount: 16,
    hiringFocus: 'Enterprise Account Executives, BI Engineers, Solutions Architects',
    techSignals: 'Salesforce, Snowflake, Looker, Stripe',
    growthSignal: 'Launched automated treasury product for mid-market CFOs',
    intentSummary: 'Evaluating modern data pipelines after closing $28M Series B two months ago.',
    lastContactDays: 95,
  },
  {
    companyName: 'MedBridge Telemetry',
    domain: 'medbridgetelemetry.org',
    industry: 'Healthcare Tech',
    region: 'North America',
    employees: 540,
    annualRevenueM: 84,
    fundingStage: 'Series C',
    recentFundingM: 45,
    hiringRolesCount: 22,
    hiringFocus: 'Cloud Infrastructure, Clinical Data Platform, Commercial Ops',
    techSignals: 'AWS, Kubernetes, Snowflake, HubSpot',
    growthSignal: 'Signed 14 hospital network contracts across the Midwest',
    intentSummary: 'Consolidating fragmented CRM & hospital onboarding telemetry into a single stack.',
    lastContactDays: 74,
  },
  {
    companyName: 'Kestrel Cloud Security',
    domain: 'kestrelsec.ai',
    industry: 'B2B SaaS',
    region: 'Europe',
    employees: 230,
    annualRevenueM: 38,
    fundingStage: 'Series B',
    recentFundingM: 24,
    hiringRolesCount: 14,
    hiringFocus: 'RevOps Manager, SDR Team Lead, Data Analyst',
    techSignals: 'HubSpot, Snowflake, Kubernetes, Okta',
    growthSignal: 'Opened London & Frankfurt commercial offices',
    intentSummary: 'Scaling outbound SDR team from 8 to 22 reps with strong focus on account scoring.',
    lastContactDays: 88,
  },
  {
    companyName: 'NordicPort Logistics',
    domain: 'nordicport.eu',
    industry: 'Logistics & Supply Chain',
    region: 'Europe',
    employees: 680,
    annualRevenueM: 112,
    fundingStage: 'Private Equity',
    recentFundingM: 40,
    hiringRolesCount: 15,
    hiringFocus: 'ERP Modernization, Supply Chain Data Science, Sales Ops',
    techSignals: 'ERP, Salesforce, Azure, Snowflake',
    growthSignal: 'Acquired two regional Baltic cold-chain carriers',
    intentSummary: 'Post-merger integration requires unifying customer CRM and route profitability data.',
    lastContactDays: 63,
  },
  {
    companyName: 'PayPulse Treasury',
    domain: 'paypulse.co',
    industry: 'FinTech',
    region: 'APAC',
    employees: 195,
    annualRevenueM: 29,
    fundingStage: 'Series B',
    recentFundingM: 22,
    hiringRolesCount: 13,
    hiringFocus: 'Head of Growth, Data Platform Engineer, Strategic AE',
    techSignals: 'Salesforce, Snowflake, API Gateway, BigQuery',
    growthSignal: 'Cross-border B2B payment volume grew 145% YoY',
    intentSummary: 'Expanding enterprise sales motion across Singapore and Sydney.',
    lastContactDays: 110,
  },
  {
    companyName: 'HelixCare Analytics',
    domain: 'helixcare.io',
    industry: 'Healthcare Tech',
    region: 'North America',
    employees: 275,
    annualRevenueM: 41,
    fundingStage: 'Series B',
    recentFundingM: 19,
    hiringRolesCount: 12,
    hiringFocus: 'RevOps Analyst, Integration Engineer, Enterprise Sales',
    techSignals: 'Salesforce, dbt, Snowflake, FHIR API',
    growthSignal: 'Released automated prior-authorization module',
    intentSummary: 'Hiring RevOps leadership and migrating legacy reporting to cloud warehouse.',
    lastContactDays: 82,
  },
  {
    companyName: 'StrataFlow Systems',
    domain: 'strataflow.dev',
    industry: 'B2B SaaS',
    region: 'North America',
    employees: 160,
    annualRevenueM: 24,
    fundingStage: 'Series A',
    recentFundingM: 15,
    hiringRolesCount: 11,
    hiringFocus: 'Product-Led Growth, Data Engineering, Outbound BDRs',
    techSignals: 'HubSpot, Snowflake, Kubernetes, Segment',
    growthSignal: '1,200 new workspace signups in last 60 days',
    intentSummary: 'Moving upmarket from self-serve to enterprise outbound with signal-based routing.',
    lastContactDays: 49,
  },
  {
    companyName: 'Atlas Freight Forwarding',
    domain: 'atlasforwarding.com',
    industry: 'Logistics & Supply Chain',
    region: 'North America',
    employees: 890,
    annualRevenueM: 145,
    fundingStage: 'Growth Equity',
    recentFundingM: 55,
    hiringRolesCount: 18,
    hiringFocus: 'Digital Transformation, CRM Admin, Enterprise Account Director',
    techSignals: 'Salesforce, ERP, API, PowerBI',
    growthSignal: 'Modernizing customs brokerage workflow across 12 ports',
    intentSummary: 'New CRO appointed 45 days ago; actively auditing sales productivity stack.',
    lastContactDays: 150,
  },
  {
    companyName: 'Veridian FinOps',
    domain: 'veridianfinops.com',
    industry: 'FinTech',
    region: 'Europe',
    employees: 340,
    annualRevenueM: 57,
    fundingStage: 'Series C',
    recentFundingM: 32,
    hiringRolesCount: 14,
    hiringFocus: 'Commercial Analytics, Partner Ops, Solutions Engineering',
    techSignals: 'Salesforce, Snowflake, dbt, Stripe',
    growthSignal: 'Launched UK & DACH multi-entity billing suite',
    intentSummary: 'Looking to automate account territory scoring across 40+ European AEs.',
    lastContactDays: 67,
  },
  {
    companyName: 'Orbital Inventory AI',
    domain: 'orbitalinventory.com',
    industry: 'Logistics & Supply Chain',
    region: 'APAC',
    employees: 145,
    annualRevenueM: 21,
    fundingStage: 'Series A',
    recentFundingM: 16,
    hiringRolesCount: 10,
    hiringFocus: 'Data Platform, Enterprise Sales, Customer Solutions',
    techSignals: 'Snowflake, HubSpot, Kubernetes, Python',
    growthSignal: 'Partnered with 3 major electronics distributors in Japan',
    intentSummary: 'Building outbound GTM engine for APAC manufacturing accounts.',
    lastContactDays: 91,
  },
  {
    companyName: 'CuraPulse Clinical',
    domain: 'curapulse.health',
    industry: 'Healthcare Tech',
    region: 'Europe',
    employees: 460,
    annualRevenueM: 72,
    fundingStage: 'Series C',
    recentFundingM: 36,
    hiringRolesCount: 13,
    hiringFocus: 'Data Governance, Commercial Operations, Regional Sales',
    techSignals: 'AWS, Salesforce, Snowflake, HL7 API',
    growthSignal: 'Received EU MDR clearance for remote diagnostics platform',
    intentSummary: 'Preparing commercial rollout across 6 European healthcare markets.',
    lastContactDays: 105,
  },
  {
    companyName: 'SignalStack Data',
    domain: 'signalstack.io',
    industry: 'B2B SaaS',
    region: 'North America',
    employees: 290,
    annualRevenueM: 48,
    fundingStage: 'Series B',
    recentFundingM: 26,
    hiringRolesCount: 15,
    hiringFocus: 'RevOps Lead, Machine Learning Engineer, Mid-Market AE',
    techSignals: 'Snowflake, Salesforce, Kubernetes, Airflow',
    growthSignal: 'Named top-10 emerging cloud data observability vendor',
    intentSummary: 'Scaling outbound pipeline after doubling enterprise ACV.',
    lastContactDays: 42,
  },
  {
    companyName: 'Meridian Trade Credit',
    domain: 'meridiantrade.co',
    industry: 'FinTech',
    region: 'North America',
    employees: 125,
    annualRevenueM: 19,
    fundingStage: 'Series A',
    recentFundingM: 14,
    hiringRolesCount: 9,
    hiringFocus: 'Risk Data Engineer, Sales Operations, Growth Marketing',
    techSignals: 'HubSpot, Snowflake, API, Plaid',
    growthSignal: 'Underwrote $420M in B2B invoices in H1',
    intentSummary: 'Seeking cleaner prospect enrichment and ICP scoring for wholesale distribution.',
    lastContactDays: 58,
  },
  {
    companyName: 'Apex Grid Renewables',
    domain: 'apexgrid.energy',
    industry: 'CleanTech',
    region: 'North America',
    employees: 380,
    annualRevenueM: 64,
    fundingStage: 'Series C',
    recentFundingM: 50,
    hiringRolesCount: 20,
    hiringFocus: 'Data Platform, Commercial Strategy, Enterprise Sales',
    techSignals: 'Snowflake, Salesforce, AWS, IoT Telemetry',
    growthSignal: 'Won 4 utility-scale battery storage tenders',
    intentSummary: 'Heavy hiring in commercial analytics and enterprise utility outreach.',
    lastContactDays: 76,
  },
  {
    companyName: 'NexaRoute Delivery',
    domain: 'nexaroute.io',
    industry: 'Logistics & Supply Chain',
    region: 'North America',
    employees: 215,
    annualRevenueM: 33,
    fundingStage: 'Series B',
    recentFundingM: 18,
    hiringRolesCount: 11,
    hiringFocus: 'Sales Operations, Routing Data Scientist, Regional AE',
    techSignals: 'HubSpot, BigQuery, API, Kafka',
    growthSignal: 'Added 28 metro last-mile fulfillment zones',
    intentSummary: 'Replacing manual spreadsheet prospect lists with automated territory ranking.',
    lastContactDays: 84,
  },
  {
    companyName: 'QuorumPay Global',
    domain: 'quorumpay.com',
    industry: 'FinTech',
    region: 'Europe',
    employees: 510,
    annualRevenueM: 88,
    fundingStage: 'Series C',
    recentFundingM: 42,
    hiringRolesCount: 12,
    hiringFocus: 'Enterprise Sales, RevOps Systems, Compliance Ops',
    techSignals: 'Salesforce, Snowflake, Looker, ERP',
    growthSignal: 'Expanded instant settlement rails to 18 currencies',
    intentSummary: 'Consolidating regional CRM instances and prioritizing enterprise CFO accounts.',
    lastContactDays: 39,
  },
  {
    companyName: 'LatticeWorks ERP',
    domain: 'latticeworks.cloud',
    industry: 'B2B SaaS',
    region: 'APAC',
    employees: 340,
    annualRevenueM: 49,
    fundingStage: 'Series B',
    recentFundingM: 21,
    hiringRolesCount: 13,
    hiringFocus: 'Channel Sales Ops, Data Integration, Enterprise AE',
    techSignals: 'ERP, Salesforce, Kubernetes, Snowflake',
    growthSignal: 'Launched AI procurement module for mid-size manufacturers',
    intentSummary: 'Building structured weekly account prioritization for 30+ regional reps.',
    lastContactDays: 71,
  },
  {
    companyName: 'BioGrid Diagnostics',
    domain: 'biogrid.med',
    industry: 'Healthcare Tech',
    region: 'North America',
    employees: 185,
    annualRevenueM: 27,
    fundingStage: 'Series A',
    recentFundingM: 17,
    hiringRolesCount: 10,
    hiringFocus: 'Commercial Ops, Lab Data Engineer, Health System AE',
    techSignals: 'HubSpot, Snowflake, AWS, Python',
    growthSignal: 'Partnered with 3 national reference laboratory chains',
    intentSummary: 'Scaling outreach to regional pathology groups and hospital CFOs.',
    lastContactDays: 98,
  },
  {
    companyName: 'Cobalt Shield Cyber',
    domain: 'cobaltshield.sec',
    industry: 'Cybersecurity',
    region: 'North America',
    employees: 410,
    annualRevenueM: 71,
    fundingStage: 'Series B',
    recentFundingM: 35,
    hiringRolesCount: 17,
    hiringFocus: 'RevOps Architect, Threat Data Platform, Enterprise SDRs',
    techSignals: 'Salesforce, Snowflake, Kubernetes, Splunk',
    growthSignal: 'Doubled Fortune 1000 pipeline in Q3',
    intentSummary: 'Strong hiring in RevOps and data automation despite non-core industry label.',
    lastContactDays: 65,
  },
  {
    companyName: 'HarborLine Cargo',
    domain: 'harborlinecargo.com',
    industry: 'Logistics & Supply Chain',
    region: 'APAC',
    employees: 760,
    annualRevenueM: 124,
    fundingStage: 'Private Equity',
    recentFundingM: 12,
    hiringRolesCount: 9,
    hiringFocus: 'Digital Freight Ops, CRM Analyst, Key Account Manager',
    techSignals: 'ERP, Salesforce, Oracle, API',
    growthSignal: 'Digitizing container booking portal across Singapore & Busan',
    intentSummary: 'Moderate recent funding, solid ICP size & industry fit.',
    lastContactDays: 52,
  },
  {
    companyName: 'FinSight Compliance',
    domain: 'finsightreg.com',
    industry: 'FinTech',
    region: 'North America',
    employees: 110,
    annualRevenueM: 16,
    fundingStage: 'Series A',
    recentFundingM: 11,
    hiringRolesCount: 8,
    hiringFocus: 'Account Executives, Data Pipeline Engineer',
    techSignals: 'HubSpot, PostgreSQL, AWS, API',
    growthSignal: 'Onboarded 24 regional credit unions',
    intentSummary: 'Early-stage GTM team looking to prioritize credit union outreach.',
    lastContactDays: 45,
  },
  {
    companyName: 'SiloBuster Robotics',
    domain: 'silobuster.ai',
    industry: 'Advanced Manufacturing',
    region: 'Europe',
    employees: 290,
    annualRevenueM: 44,
    fundingStage: 'Series B',
    recentFundingM: 25,
    hiringRolesCount: 12,
    hiringFocus: 'Industrial Data Ops, Enterprise Sales, RevOps',
    techSignals: 'ERP, Snowflake, Kubernetes, Azure',
    growthSignal: 'Deploying vision QA systems in 18 automotive plants',
    intentSummary: 'Strong growth and tech stack signals in European industrial sector.',
    lastContactDays: 88,
  },
  {
    companyName: 'PulseChain Billing',
    domain: 'pulsechain.io',
    industry: 'Healthcare Tech',
    region: 'North America',
    employees: 95,
    annualRevenueM: 13,
    fundingStage: 'Series A',
    recentFundingM: 9,
    hiringRolesCount: 7,
    hiringFocus: 'Growth Ops, Full-Stack Data, Outbound SDR',
    techSignals: 'HubSpot, BigQuery, API',
    growthSignal: 'Reduced claims denial rate by 31% for outpatient clinics',
    intentSummary: 'Just passed 90 employees; ramping first dedicated outbound pod.',
    lastContactDays: 34,
  },
  {
    companyName: 'CartCraft Commerce',
    domain: 'cartcraft.shop',
    industry: 'E-Commerce Retail',
    region: 'North America',
    employees: 320,
    annualRevenueM: 58,
    fundingStage: 'Series B',
    recentFundingM: 20,
    hiringRolesCount: 11,
    hiringFocus: 'Data Analytics, Merchant Success Ops, Enterprise Sales',
    techSignals: 'Shopify Plus, Snowflake, HubSpot, dbt',
    growthSignal: 'Processed $1.8B GMV during holiday peak',
    intentSummary: 'Heavy Snowflake & HubSpot usage with steady hiring.',
    lastContactDays: 60,
  },
  {
    companyName: 'Zenith Ledger Tech',
    domain: 'zenithledger.io',
    industry: 'FinTech',
    region: 'LATAM',
    employees: 260,
    annualRevenueM: 31,
    fundingStage: 'Series B',
    recentFundingM: 18,
    hiringRolesCount: 10,
    hiringFocus: 'Data Engineering, Commercial Ops, Country Sales Lead',
    techSignals: 'Salesforce, Snowflake, API, AWS',
    growthSignal: 'Expanded B2B tax compliance engine into Brazil & Mexico',
    intentSummary: 'Strong FinTech fit and data stack, outside primary target regions.',
    lastContactDays: 77,
  },
  {
    companyName: 'CloudWeave Ops',
    domain: 'cloudweave.dev',
    industry: 'B2B SaaS',
    region: 'North America',
    employees: 78,
    annualRevenueM: 11,
    fundingStage: 'Seed',
    recentFundingM: 5.5,
    hiringRolesCount: 5,
    hiringFocus: 'Founding AE, Platform Engineer',
    techSignals: 'Kubernetes, HubSpot, Postgres',
    growthSignal: 'Reached $11M ARR with lean 8-person GTM team',
    intentSummary: 'Slightly below mid-market headcount threshold; fast-growing tech.',
    lastContactDays: 29,
  },
  {
    companyName: 'NorthStar Cold Chain',
    domain: 'northstarcold.com',
    industry: 'Logistics & Supply Chain',
    region: 'North America',
    employees: 1450,
    annualRevenueM: 260,
    fundingStage: 'Established',
    recentFundingM: 0,
    hiringRolesCount: 6,
    hiringFocus: 'Fleet Maintenance, Warehouse Supervisors',
    techSignals: 'Legacy ERP, Excel, On-Prem SQL',
    growthSignal: 'Opened 1 new temperature-controlled facility',
    intentSummary: 'Above target headcount range with low digital signal velocity.',
    lastContactDays: 18,
  },
  {
    companyName: 'Aegis Cyber Defense',
    domain: 'aegisdefense.io',
    industry: 'Cybersecurity',
    region: 'Europe',
    employees: 175,
    annualRevenueM: 28,
    fundingStage: 'Series A',
    recentFundingM: 14,
    hiringRolesCount: 9,
    hiringFocus: 'RevOps Specialist, Threat Analyst, SDR',
    techSignals: 'HubSpot, AWS, API, Elastic',
    growthSignal: 'Launched NIS2 compliance readiness suite',
    intentSummary: 'Active European cyber hiring wave driven by NIS2 mandate.',
    lastContactDays: 61,
  },
  {
    companyName: 'Solstice Solar Grid',
    domain: 'solsticesolar.co',
    industry: 'CleanTech',
    region: 'Europe',
    employees: 210,
    annualRevenueM: 34,
    fundingStage: 'Series B',
    recentFundingM: 22,
    hiringRolesCount: 8,
    hiringFocus: 'Grid Analytics, Commercial Partnerships',
    techSignals: 'Snowflake, Salesforce, Python',
    growthSignal: 'Secured municipal microgrid contracts in Spain',
    intentSummary: 'Solid funding and Snowflake adoption; secondary industry focus.',
    lastContactDays: 44,
  },
  {
    companyName: 'BrightCart Fulfillment',
    domain: 'brightcart.co',
    industry: 'E-Commerce Retail',
    region: 'APAC',
    employees: 140,
    annualRevenueM: 22,
    fundingStage: 'Series A',
    recentFundingM: 10,
    hiringRolesCount: 6,
    hiringFocus: 'Operations Analysts, Merchant Acquisition',
    techSignals: 'HubSpot, BigQuery, Shopify',
    growthSignal: 'Added 120 D2C brands to regional 3PL network',
    intentSummary: 'Moderate signals; recently contacted 12 days ago.',
    lastContactDays: 12,
  },
  {
    companyName: 'Titan Forge Robotics',
    domain: 'titanforge.mfg',
    industry: 'Advanced Manufacturing',
    region: 'North America',
    employees: 620,
    annualRevenueM: 110,
    fundingStage: 'Private Equity',
    recentFundingM: 15,
    hiringRolesCount: 7,
    hiringFocus: 'Plant Automation, ERP Migration Lead',
    techSignals: 'ERP, SAP, PowerBI',
    growthSignal: 'Upgrading 4 Midwest stamping plants',
    intentSummary: 'Good company size; legacy tech signals and slower hiring pace.',
    lastContactDays: 33,
  },
  {
    companyName: 'Kinetix SaaS Metrics',
    domain: 'kinetixmetrics.com',
    industry: 'B2B SaaS',
    region: 'North America',
    employees: 48,
    annualRevenueM: 6,
    fundingStage: 'Seed',
    recentFundingM: 4,
    hiringRolesCount: 4,
    hiringFocus: 'Full-Stack Engineer, Growth Marketer',
    techSignals: 'HubSpot, Stripe, Postgres',
    growthSignal: 'Launched usage-based billing connector',
    intentSummary: 'Too early for enterprise automation; keep on watch list.',
    lastContactDays: 14,
  },
  {
    companyName: 'Pacific Marine Freight',
    domain: 'pacificmarine.sg',
    industry: 'Logistics & Supply Chain',
    region: 'APAC',
    employees: 1800,
    annualRevenueM: 340,
    fundingStage: 'Public',
    recentFundingM: 0,
    hiringRolesCount: 5,
    hiringFocus: 'Port Operations, Compliance',
    techSignals: 'SAP, Legacy EDI',
    growthSignal: 'Steady maritime freight volume',
    intentSummary: 'Large enterprise outside sweet-spot headcount with minimal intent signals.',
    lastContactDays: 9,
  },
  {
    companyName: 'BlueMesa Apparel',
    domain: 'bluemesa.store',
    industry: 'E-Commerce Retail',
    region: 'North America',
    employees: 55,
    annualRevenueM: 9,
    fundingStage: 'Bootstrapped',
    recentFundingM: 0,
    hiringRolesCount: 2,
    hiringFocus: 'Social Media Coordinator',
    techSignals: 'Shopify, Klaviyo',
    growthSignal: 'Seasonal retail promotions',
    intentSummary: 'Low ICP alignment and minimal B2B data/RevOps intent.',
    lastContactDays: 5,
  },
];

function normalizeWeights(w: IcpProfile['weights']) {
  const sum = w.industry + w.size + w.region + w.funding + w.hiring + w.tech + w.timing;
  return sum > 0 ? sum : 100;
}

export function computeAccountScores(
  account: NewAccountInput,
  icp: Omit<IcpProfile, 'id' | 'updatedAt'>
): {
  icpScore: number;
  signalScore: number;
  totalScore: number;
  scoreBreakdown: ScoreBreakdown;
} {
  const totalWeight = normalizeWeights(icp.weights);

  // 1. Industry Fit (0..1)
  const exactIndustry = icp.targetIndustries.some(
    (ind) => ind.toLowerCase() === account.industry.toLowerCase()
  );
  const industryRatio = exactIndustry ? 1.0 : 0.25;

  // 2. Company Size Fit (0..1)
  let sizeRatio = 0.2;
  if (account.employees >= icp.minEmployees && account.employees <= icp.maxEmployees) {
    sizeRatio = 1.0;
  } else {
    const dist =
      account.employees < icp.minEmployees
        ? (icp.minEmployees - account.employees) / Math.max(icp.minEmployees, 1)
        : (account.employees - icp.maxEmployees) / Math.max(icp.maxEmployees, 1);
    sizeRatio = Math.max(0.1, 1.0 - Math.min(0.9, dist * 0.9));
  }

  // 3. Region Fit (0..1)
  const regionMatch = icp.targetRegions.some(
    (r) => r.toLowerCase() === account.region.toLowerCase()
  );
  const regionRatio = regionMatch ? 1.0 : 0.25;

  // 4. Funding & Growth Signal (0..1)
  const fundingFromCapital = Math.min(1.0, account.recentFundingM / 30);
  const stageBoost =
    account.fundingStage === 'Series B' || account.fundingStage === 'Series C'
      ? 0.25
      : account.fundingStage === 'Series A' || account.fundingStage === 'Growth Equity'
      ? 0.15
      : 0.05;
  const fundingRatio = Math.min(1.0, fundingFromCapital * 0.8 + stageBoost);

  // 5. Hiring Velocity Signal (0..1)
  const hiringRatio = Math.min(1.0, account.hiringRolesCount / 18);

  // 6. Tech Stack & Keyword Match (0..1)
  const haystack = `${account.techSignals} ${account.hiringFocus} ${account.intentSummary} ${account.growthSignal}`.toLowerCase();
  const matchedKeywords = icp.targetKeywords.filter((kw) =>
    haystack.includes(kw.trim().toLowerCase())
  );
  const techRatio =
    icp.targetKeywords.length > 0
      ? Math.min(1.0, matchedKeywords.length / Math.min(3, icp.targetKeywords.length))
      : 0.5;

  // 7. Timing / Contact Window (0..1) - sweet spot: not contacted recently (> 30 days)
  let timingRatio = 0.25;
  if (account.lastContactDays >= 60) {
    timingRatio = 1.0;
  } else if (account.lastContactDays >= 30) {
    timingRatio = 0.72;
  } else if (account.lastContactDays >= 14) {
    timingRatio = 0.4;
  } else {
    timingRatio = 0.15;
  }

  // Calculate normalized point contributions out of 100
  const breakdown: ScoreBreakdown = {
    industry: Number(((industryRatio * icp.weights.industry * 100) / totalWeight).toFixed(1)),
    size: Number(((sizeRatio * icp.weights.size * 100) / totalWeight).toFixed(1)),
    region: Number(((regionRatio * icp.weights.region * 100) / totalWeight).toFixed(1)),
    funding: Number(((fundingRatio * icp.weights.funding * 100) / totalWeight).toFixed(1)),
    hiring: Number(((hiringRatio * icp.weights.hiring * 100) / totalWeight).toFixed(1)),
    tech: Number(((techRatio * icp.weights.tech * 100) / totalWeight).toFixed(1)),
    timing: Number(((timingRatio * icp.weights.timing * 100) / totalWeight).toFixed(1)),
  };

  const icpWeightTotal = icp.weights.industry + icp.weights.size + icp.weights.region;
  const signalWeightTotal = icp.weights.funding + icp.weights.hiring + icp.weights.tech + icp.weights.timing;

  const icpScore =
    icpWeightTotal > 0
      ? Math.round(
          ((industryRatio * icp.weights.industry +
            sizeRatio * icp.weights.size +
            regionRatio * icp.weights.region) /
            icpWeightTotal) *
            100
        )
      : 0;

  const signalScore =
    signalWeightTotal > 0
      ? Math.round(
          ((fundingRatio * icp.weights.funding +
            hiringRatio * icp.weights.hiring +
            techRatio * icp.weights.tech +
            timingRatio * icp.weights.timing) /
            signalWeightTotal) *
            100
        )
      : 0;

  const totalScore = Math.min(
    100,
    Math.round(
      breakdown.industry +
        breakdown.size +
        breakdown.region +
        breakdown.funding +
        breakdown.hiring +
        breakdown.tech +
        breakdown.timing
    )
  );

  return { icpScore, signalScore, totalScore, scoreBreakdown: breakdown };
}

function rowToIcp(row: Record<string, unknown>): IcpProfile {
  return {
    id: Number(row.id),
    name: String(row.name),
    serviceOffering: String(row.service_offering),
    targetIndustries: JSON.parse(String(row.target_industries)),
    minEmployees: Number(row.min_employees),
    maxEmployees: Number(row.max_employees),
    targetRegions: JSON.parse(String(row.target_regions)),
    targetKeywords: JSON.parse(String(row.target_keywords)),
    weights: {
      industry: Number(row.weight_industry),
      size: Number(row.weight_size),
      region: Number(row.weight_region),
      funding: Number(row.weight_funding),
      hiring: Number(row.weight_hiring),
      tech: Number(row.weight_tech),
      timing: Number(row.weight_timing),
    },
    updatedAt: String(row.updated_at),
  };
}

function rowToAccount(row: Record<string, unknown>): AccountRecord {
  return {
    id: Number(row.id),
    companyName: String(row.company_name),
    domain: String(row.domain),
    industry: String(row.industry),
    region: String(row.region),
    employees: Number(row.employees),
    annualRevenueM: Number(row.annual_revenue_m),
    fundingStage: String(row.funding_stage),
    recentFundingM: Number(row.recent_funding_m),
    hiringRolesCount: Number(row.hiring_roles_count),
    hiringFocus: String(row.hiring_focus),
    techSignals: String(row.tech_signals),
    growthSignal: String(row.growth_signal),
    intentSummary: String(row.intent_summary),
    lastContactDays: Number(row.last_contact_days),
    outreachStatus: row.outreach_status as OutreachStatus,
    icpScore: Number(row.icp_score),
    signalScore: Number(row.signal_score),
    totalScore: Number(row.total_score),
    scoreBreakdown: JSON.parse(String(row.score_breakdown || '{}')),
    aiExplanation: row.ai_explanation ? String(row.ai_explanation) : null,
    aiOutreachAngle: row.ai_outreach_angle ? String(row.ai_outreach_angle) : null,
    aiGeneratedAt: row.ai_generated_at ? String(row.ai_generated_at) : null,
    createdAt: String(row.created_at),
  };
}

export function initAndSeedDatabase(): void {
  const existingIcp = db.prepare('SELECT id FROM icp_profiles WHERE id = 1').get();
  const now = new Date().toISOString();

  if (!existingIcp) {
    db.prepare(`
      INSERT INTO icp_profiles (
        id, name, service_offering, target_industries, min_employees, max_employees,
        target_regions, target_keywords, weight_industry, weight_size, weight_region,
        weight_funding, weight_hiring, weight_tech, weight_timing, updated_at
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `).run(
      1,
      DEFAULT_ICP.name,
      DEFAULT_ICP.serviceOffering,
      JSON.stringify(DEFAULT_ICP.targetIndustries),
      DEFAULT_ICP.minEmployees,
      DEFAULT_ICP.maxEmployees,
      JSON.stringify(DEFAULT_ICP.targetRegions),
      JSON.stringify(DEFAULT_ICP.targetKeywords),
      DEFAULT_ICP.weights.industry,
      DEFAULT_ICP.weights.size,
      DEFAULT_ICP.weights.region,
      DEFAULT_ICP.weights.funding,
      DEFAULT_ICP.weights.hiring,
      DEFAULT_ICP.weights.tech,
      DEFAULT_ICP.weights.timing,
      now
    );
  }

  const countRow = db.prepare('SELECT COUNT(*) as cnt FROM accounts').get() as { cnt: number };
  if (countRow.cnt === 0) {
    seedAccountsInternal();
  }
}

function seedAccountsInternal(): void {
  const icp = getIcpProfile();
  const now = new Date().toISOString();
  const insert = db.prepare(`
    INSERT INTO accounts (
      company_name, domain, industry, region, employees, annual_revenue_m,
      funding_stage, recent_funding_m, hiring_roles_count, hiring_focus,
      tech_signals, growth_signal, intent_summary, last_contact_days,
      outreach_status, icp_score, signal_score, total_score, score_breakdown,
      created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const insertMany = db.transaction((items: NewAccountInput[]) => {
    for (const item of items) {
      const scores = computeAccountScores(item, icp);
      insert.run(
        item.companyName,
        item.domain,
        item.industry,
        item.region,
        item.employees,
        item.annualRevenueM,
        item.fundingStage,
        item.recentFundingM,
        item.hiringRolesCount,
        item.hiringFocus,
        item.techSignals,
        item.growthSignal,
        item.intentSummary,
        item.lastContactDays,
        'To Contact',
        scores.icpScore,
        scores.signalScore,
        scores.totalScore,
        JSON.stringify(scores.scoreBreakdown),
        now
      );
    }
  });

  insertMany(SEED_ACCOUNTS);
}

export function getIcpProfile(): IcpProfile {
  const row = db.prepare('SELECT * FROM icp_profiles WHERE id = 1').get() as Record<string, unknown>;
  return rowToIcp(row);
}

export function getAllAccounts(): AccountRecord[] {
  const rows = db
    .prepare('SELECT * FROM accounts ORDER BY total_score DESC, signal_score DESC, company_name ASC')
    .all() as Record<string, unknown>[];
  return rows.map(rowToAccount);
}

export function getAccountById(id: number): AccountRecord | null {
  const row = db.prepare('SELECT * FROM accounts WHERE id = ?').get(id) as Record<string, unknown> | undefined;
  return row ? rowToAccount(row) : null;
}

export function computeWorkspaceStats(accounts: AccountRecord[]): WorkspaceStats {
  const top20 = accounts.slice(0, 20);
  const top20AvgScore =
    top20.length > 0
      ? Math.round(top20.reduce((sum, a) => sum + a.totalScore, 0) / top20.length)
      : 0;
  const highPriorityCount = accounts.filter((a) => a.totalScore >= 75).length;
  const pendingOutreachTop20 = top20.filter((a) => a.outreachStatus === 'To Contact').length;
  const contactedOrRepliedTop20 = top20.filter(
    (a) => a.outreachStatus === 'Contacted' || a.outreachStatus === 'Replied'
  ).length;
  const explainedTop20Count = top20.filter((a) => Boolean(a.aiExplanation)).length;

  return {
    totalAccounts: accounts.length,
    top20AvgScore,
    highPriorityCount,
    pendingOutreachTop20,
    contactedOrRepliedTop20,
    explainedTop20Count,
  };
}

export function getWorkspacePayload(): WorkspacePayload {
  const icp = getIcpProfile();
  const accounts = getAllAccounts();
  return {
    icp,
    accounts,
    stats: computeWorkspaceStats(accounts),
  };
}

export function updateIcpAndRescore(
  nextIcp: Omit<IcpProfile, 'id' | 'updatedAt'>
): WorkspacePayload {
  const now = new Date().toISOString();
  db.prepare(`
    UPDATE icp_profiles SET
      name = ?,
      service_offering = ?,
      target_industries = ?,
      min_employees = ?,
      max_employees = ?,
      target_regions = ?,
      target_keywords = ?,
      weight_industry = ?,
      weight_size = ?,
      weight_region = ?,
      weight_funding = ?,
      weight_hiring = ?,
      weight_tech = ?,
      weight_timing = ?,
      updated_at = ?
    WHERE id = 1
  `).run(
    nextIcp.name,
    nextIcp.serviceOffering,
    JSON.stringify(nextIcp.targetIndustries),
    nextIcp.minEmployees,
    nextIcp.maxEmployees,
    JSON.stringify(nextIcp.targetRegions),
    JSON.stringify(nextIcp.targetKeywords),
    nextIcp.weights.industry,
    nextIcp.weights.size,
    nextIcp.weights.region,
    nextIcp.weights.funding,
    nextIcp.weights.hiring,
    nextIcp.weights.tech,
    nextIcp.weights.timing,
    now
  );

  const accounts = getAllAccounts();
  const updateStmt = db.prepare(`
    UPDATE accounts SET
      icp_score = ?,
      signal_score = ?,
      total_score = ?,
      score_breakdown = ?
    WHERE id = ?
  `);

  const rescoreAll = db.transaction(() => {
    for (const acc of accounts) {
      const scores = computeAccountScores(acc, nextIcp);
      updateStmt.run(
        scores.icpScore,
        scores.signalScore,
        scores.totalScore,
        JSON.stringify(scores.scoreBreakdown),
        acc.id
      );
    }
  });
  rescoreAll();

  return getWorkspacePayload();
}

export function createAccount(input: NewAccountInput): AccountRecord {
  const icp = getIcpProfile();
  const scores = computeAccountScores(input, icp);
  const now = new Date().toISOString();
  const info = db.prepare(`
    INSERT INTO accounts (
      company_name, domain, industry, region, employees, annual_revenue_m,
      funding_stage, recent_funding_m, hiring_roles_count, hiring_focus,
      tech_signals, growth_signal, intent_summary, last_contact_days,
      outreach_status, icp_score, signal_score, total_score, score_breakdown,
      created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `).run(
    input.companyName,
    input.domain,
    input.industry,
    input.region,
    input.employees,
    input.annualRevenueM,
    input.fundingStage,
    input.recentFundingM,
    input.hiringRolesCount,
    input.hiringFocus,
    input.techSignals,
    input.growthSignal,
    input.intentSummary,
    input.lastContactDays,
    'To Contact',
    scores.icpScore,
    scores.signalScore,
    scores.totalScore,
    JSON.stringify(scores.scoreBreakdown),
    now
  );

  return getAccountById(Number(info.lastInsertRowid))!;
}

export function bulkImportAccounts(items: NewAccountInput[]): number {
  const icp = getIcpProfile();
  const now = new Date().toISOString();
  const insert = db.prepare(`
    INSERT INTO accounts (
      company_name, domain, industry, region, employees, annual_revenue_m,
      funding_stage, recent_funding_m, hiring_roles_count, hiring_focus,
      tech_signals, growth_signal, intent_summary, last_contact_days,
      outreach_status, icp_score, signal_score, total_score, score_breakdown,
      created_at
    ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
  `);

  const runBatch = db.transaction((rows: NewAccountInput[]) => {
    let count = 0;
    for (const item of rows) {
      if (!item.companyName.trim()) continue;
      const scores = computeAccountScores(item, icp);
      insert.run(
        item.companyName.trim(),
        item.domain.trim() || 'unknown.com',
        item.industry.trim() || 'B2B SaaS',
        item.region.trim() || 'North America',
        Number.isFinite(item.employees) ? item.employees : 100,
        Number.isFinite(item.annualRevenueM) ? item.annualRevenueM : 15,
        item.fundingStage.trim() || 'Series A',
        Number.isFinite(item.recentFundingM) ? item.recentFundingM : 0,
        Number.isFinite(item.hiringRolesCount) ? item.hiringRolesCount : 0,
        item.hiringFocus.trim() || 'General',
        item.techSignals.trim() || 'None listed',
        item.growthSignal.trim() || 'No recent signal recorded',
        item.intentSummary.trim() || 'Imported prospect record',
        Number.isFinite(item.lastContactDays) ? item.lastContactDays : 60,
        'To Contact',
        scores.icpScore,
        scores.signalScore,
        scores.totalScore,
        JSON.stringify(scores.scoreBreakdown),
        now
      );
      count++;
    }
    return count;
  });

  return runBatch(items);
}

export function updateAccountStatus(id: number, status: OutreachStatus): AccountRecord | null {
  db.prepare('UPDATE accounts SET outreach_status = ? WHERE id = ?').run(status, id);
  return getAccountById(id);
}

export function saveAccountAiExplanation(
  id: number,
  explanation: string,
  outreachAngle: string
): void {
  const now = new Date().toISOString();
  db.prepare(`
    UPDATE accounts
    SET ai_explanation = ?, ai_outreach_angle = ?, ai_generated_at = ?
    WHERE id = ?
  `).run(explanation, outreachAngle, now, id);
}

export function deleteAccount(id: number): boolean {
  const res = db.prepare('DELETE FROM accounts WHERE id = ?').run(id);
  return res.changes > 0;
}

export function resetDemoDataset(): WorkspacePayload {
  db.prepare('DELETE FROM accounts').run();
  seedAccountsInternal();
  return getWorkspacePayload();
}
