export const VOLUNTEER_CATEGORIES = [
  'Citizenship',
  'College Intern',
  'Community Craft Preparation',
  'Computer Class',
  'Conversation Partner',
  'Driver',
  'Driving practice',
  'Food Distribution',
  'Furniture Delivery',
  'General Help',
  'Grant Writing Assistance',
  'Homework Help',
  'High School Intern',
  'Interpreter/Translator',
  'IT Support',
  'Office Administrator',
  'Other',
  'Professional/Career Assistance',
  'Self Care',
  'Sewing Group',
  'Summer Reading',
  'WFD',
] as const;

export type VolunteerCategory = (typeof VOLUNTEER_CATEGORIES)[number];

export enum UserRole {
  VOLUNTEER = 'volunteer',
  PROGRAM_LEAD = 'program_lead',
  COORDINATOR = 'coordinator',
  ADMIN = 'admin',
}

export const ROLE_LABELS: Record<UserRole, string> = {
  [UserRole.VOLUNTEER]: 'Volunteer',
  [UserRole.PROGRAM_LEAD]: 'Program Lead',
  [UserRole.COORDINATOR]: 'Coordinator',
  [UserRole.ADMIN]: 'Admin',
};

export const ROLE_DESCRIPTIONS: Record<UserRole, string> = {
  [UserRole.VOLUNTEER]: 'Browse shifts, submit sign-ups, log personal hours, and track personal tenure milestones.',
  [UserRole.PROGRAM_LEAD]: 'Manage attendance and view volunteers within assigned program categories.',
  [UserRole.COORDINATOR]: 'Full daily spreadsheet management, CSV import/export, sign-up approvals, and KPI reporting.',
  [UserRole.ADMIN]: 'Complete access including RBAC role assignments, category scope, and annual KPI targets.',
};

export type ScheduleCommitment = 'Drop-in / Flexible' | 'Monthly Scheduled' | 'Weekly Scheduled';

export type VolunteerStatus = 'Active' | 'Pending' | 'Inactive';

export type EntryStatus = 'Verified' | 'Pending Review';

export interface VolunteerRecord {
  id: string;
  fullName: string;
  email: string;
  phone: string;
  status: VolunteerStatus;
  joinDate: string; // YYYY-MM-DD
  activeYears: number[]; // e.g., [2024, 2025, 2026]
  scheduleCommitment: ScheduleCommitment;
  isProgramLead: boolean;
  ledCategories: VolunteerCategory[];
  preferredCategories: VolunteerCategory[];
  languages: string;
  availabilityNotes: string;
  leadershipInterest: boolean;
  motivation: string;
  emergencyContact?: string;
}

export interface AttendanceEntry {
  id: string;
  date: string; // YYYY-MM-DD
  volunteerId: string;
  volunteerName: string;
  category: VolunteerCategory;
  hours: number;
  status: EntryStatus;
  notes: string;
  loggedBy: string;
  shiftLabel?: string;
}

export interface UpcomingShift {
  id: string;
  title: string;
  category: VolunteerCategory;
  date: string; // YYYY-MM-DD
  timeRange: string;
  location: string;
  leadName: string;
  spotsTotal: number;
  rsvpVolunteerIds: string[];
  description: string;
}

export interface OutcomeSurveySummary {
  id: string;
  periodLabel: string; // e.g. "FY 2026 Annual Survey"
  dateCollected: string;
  responsesCount: number;
  belongingPct: number; // % reporting stronger belonging
  culturalAppreciationPct: number; // % reporting deeper appreciation of different cultures
  reducedIsolationPct: number; // % reporting feeling more connected / less isolated
  leadershipSatisfactionPct: number; // % reporting meaningful use of leadership/org gifts
  qualitativeHighlight: string;
}

export type GrantStatus = 'On Track' | 'Needs Attention' | 'Report Due Soon' | 'Submitted';

export interface GrantRecord {
  id: string;
  grantName: string;
  funder: string;
  reportingPeriod: string; // e.g., "Jan 2026 – Dec 2026"
  nextReportDue: string; // YYYY-MM-DD
  awardAmount: number;
  requiredMetricType: 'totalHours' | 'uniqueVolunteers' | 'retainedTwoYears' | 'retainedThreeYears' | 'scheduledRegulars' | 'programLeads' | 'highCommitment120Hrs' | 'categoryHours';
  targetValue: number;
  targetCategory?: VolunteerCategory; // used if requiredMetricType === 'categoryHours'
  status: GrantStatus;
  deliverableSummary: string;
  ownerName: string;
}

export interface KpiTargets {
  uniqueVolunteers: number; // default 150
  totalHours: number; // default 1000
  retainedTwoYears: number; // default 75
  retainedThreeYears: number; // default 30
  scheduledRegulars: number; // default 7
  programLeads: number; // default 5
  highCommitment120Hrs: number; // default 10
  reportingYear: number; // default 2026
  volunteerHourValueRate: number; // USD value per volunteer hour for in-kind grant match
}

export interface StaffAccount {
  id: string;
  name: string;
  email: string;
  title: string;
  role: UserRole;
  linkedVolunteerId?: string;
  managedCategories: VolunteerCategory[];
}

export interface AppState {
  volunteers: VolunteerRecord[];
  entries: AttendanceEntry[];
  shifts: UpcomingShift[];
  surveys: OutcomeSurveySummary[];
  grants: GrantRecord[];
  targets: KpiTargets;
  accounts: StaffAccount[];
  currentAccountId: string;
}

export type PermissionKey =
  | 'viewPublicPortal'
  | 'logOwnHours'
  | 'logProgramHours'
  | 'manageAllEntries'
  | 'importExportCsv'
  | 'viewVolunteerPII'
  | 'approveSignUps'
  | 'viewAllDashboards'
  | 'editOutcomeSurveys'
  | 'editKpiTargets'
  | 'manageRoles';

export const PERMISSION_LABELS: { key: PermissionKey; label: string; description: string }[] = [
  { key: 'viewPublicPortal', label: 'Public Sign-Up & Shift RSVP', description: 'Browse programs and reserve open shifts' },
  { key: 'logOwnHours', label: 'Log Personal Hours', description: 'Submit attendance entries for own service' },
  { key: 'logProgramHours', label: 'Log Assigned Program Hours', description: 'Record and verify hours for led categories' },
  { key: 'manageAllEntries', label: 'Full Daily Spreadsheet CRUD', description: 'Add, edit, verify, or remove any attendance log' },
  { key: 'importExportCsv', label: 'Spreadsheet CSV Import/Export', description: 'Import existing sheets and export reports' },
  { key: 'viewVolunteerPII', label: 'View Volunteer Contact Info', description: 'See full email addresses, phone numbers, and notes' },
  { key: 'approveSignUps', label: 'Review & Approve Sign-Ups', description: 'Admit pending applicants and assign categories' },
  { key: 'viewAllDashboards', label: 'Executive KPI & Cohort Reports', description: 'Access full 12-month, retention, and leadership dashboards' },
  { key: 'editOutcomeSurveys', label: 'Update Outcome Survey Results', description: 'Record verified annual survey metrics and quotes' },
  { key: 'editKpiTargets', label: 'Configure KPI Goal Targets', description: 'Adjust annual targets and reporting period' },
  { key: 'manageRoles', label: 'Manage RBAC Roles & Access', description: 'Assign roles and program category permissions' },
];

export const ROLE_PERMISSIONS: Record<UserRole, Record<PermissionKey, boolean>> = {
  [UserRole.VOLUNTEER]: {
    viewPublicPortal: true,
    logOwnHours: true,
    logProgramHours: false,
    manageAllEntries: false,
    importExportCsv: false,
    viewVolunteerPII: false,
    approveSignUps: false,
    viewAllDashboards: false,
    editOutcomeSurveys: false,
    editKpiTargets: false,
    manageRoles: false,
  },
  [UserRole.PROGRAM_LEAD]: {
    viewPublicPortal: true,
    logOwnHours: true,
    logProgramHours: true,
    manageAllEntries: false,
    importExportCsv: true,
    viewVolunteerPII: false,
    approveSignUps: false,
    viewAllDashboards: false,
    editOutcomeSurveys: false,
    editKpiTargets: false,
    manageRoles: false,
  },
  [UserRole.COORDINATOR]: {
    viewPublicPortal: true,
    logOwnHours: true,
    logProgramHours: true,
    manageAllEntries: true,
    importExportCsv: true,
    viewVolunteerPII: true,
    approveSignUps: true,
    viewAllDashboards: true,
    editOutcomeSurveys: true,
    editKpiTargets: false,
    manageRoles: false,
  },
  [UserRole.ADMIN]: {
    viewPublicPortal: true,
    logOwnHours: true,
    logProgramHours: true,
    manageAllEntries: true,
    importExportCsv: true,
    viewVolunteerPII: true,
    approveSignUps: true,
    viewAllDashboards: true,
    editOutcomeSurveys: true,
    editKpiTargets: true,
    manageRoles: true,
  },
};

export function hasPermission(role: UserRole, key: PermissionKey): boolean {
  return ROLE_PERMISSIONS[role][key];
}

export function maskEmail(email: string): string {
  const parts = email.split('@');
  if (parts.length !== 2) return 'Hidden';
  const [user, domain] = parts;
  return `${user.slice(0, 1)}***@${domain}`;
}

export function maskPhone(phone: string): string {
  if (!phone) return 'Hidden';
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 4) return 'Hidden';
  return `(***) ***-${digits.slice(-4)}`;
}

export function getCategoryGroup(category: VolunteerCategory): string {
  switch (category) {
    case 'Citizenship':
    case 'Computer Class':
    case 'Conversation Partner':
    case 'Homework Help':
    case 'Summer Reading':
    case 'WFD':
    case 'Professional/Career Assistance':
      return 'Education & Empowerment';
    case 'Food Distribution':
    case 'Furniture Delivery':
    case 'Driver':
    case 'Driving practice':
    case 'Self Care':
      return 'Neighbor Support & Access';
    case 'Community Craft Preparation':
    case 'Sewing Group':
    case 'Interpreter/Translator':
      return 'Culture & Connection';
    case 'College Intern':
    case 'High School Intern':
    case 'Grant Writing Assistance':
    case 'IT Support':
    case 'Office Administrator':
    case 'General Help':
    case 'Other':
      return 'Operations & Internships';
  }
}
