import {
  AppState,
  GrantRecord,
  VOLUNTEER_CATEGORIES,
  VolunteerCategory,
  getCategoryGroup,
} from '../types/ric';

export interface CategoryStat {
  category: VolunteerCategory;
  group: string;
  hours: number;
  sessions: number;
  uniqueVolunteers: number;
  sharePct: number;
  leadName: string;
}

export interface MonthlyPoint {
  month: string;
  monthIndex: number;
  hours: number;
  cumulativeHours: number;
  targetPace: number;
  uniqueVolunteers: number;
}

export interface VolunteerHourSummary {
  volunteerId: string;
  fullName: string;
  hours: number;
  sessions: number;
  activeYearsCount: number;
  scheduleCommitment: string;
  isProgramLead: boolean;
  ledCategories: VolunteerCategory[];
  preferredCategories: VolunteerCategory[];
  meets120: boolean;
}

export interface GrantComputed {
  grant: GrantRecord;
  actualValue: number;
  progressPct: number;
  met: boolean;
  daysUntilDue: number;
  gap: number;
}

export interface ComputedKpis {
  reportingYear: number;
  totalHours: number;
  verifiedHours: number;
  pendingHours: number;
  pendingEntriesCount: number;
  uniqueVolunteers: number;
  retainedTwoYears: number;
  retainedThreeYears: number;
  scheduledRegulars: number;
  programLeads: number;
  highCommitment120Hrs: number;
  pendingSignUpsCount: number;
  inKindMatchValue: number;
  monthlySeries: MonthlyPoint[];
  categoryStats: CategoryStat[];
  volunteerHours: VolunteerHourSummary[];
  cohortBreakdown: { label: string; count: number; description: string }[];
  grantProgress: GrantComputed[];
  totalGrantFunding: number;
}

const MONTH_NAMES = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];

export function computeKpis(state: AppState): ComputedKpis {
  const year = state.targets.reportingYear;
  const yearPrefix = `${year}-`;
  const yearEntries = state.entries.filter((e) => e.date.startsWith(yearPrefix));

  let totalHours = 0;
  let verifiedHours = 0;
  let pendingHours = 0;
  let pendingEntriesCount = 0;

  const uniqueVolSet = new Set<string>();
  const volHoursMap = new Map<string, number>();
  const volSessionsMap = new Map<string, number>();

  const monthlyHours = new Array(12).fill(0);
  const monthlyUniqueSets = Array.from({ length: 12 }, () => new Set<string>());

  const catHours = new Map<VolunteerCategory, number>();
  const catSessions = new Map<VolunteerCategory, number>();
  const catUnique = new Map<VolunteerCategory, Set<string>>();

  VOLUNTEER_CATEGORIES.forEach((cat) => {
    catHours.set(cat, 0);
    catSessions.set(cat, 0);
    catUnique.set(cat, new Set());
  });

  for (const entry of yearEntries) {
    totalHours += entry.hours;
    if (entry.status === 'Verified') {
      verifiedHours += entry.hours;
    } else {
      pendingHours += entry.hours;
      pendingEntriesCount++;
    }

    const vKey = entry.volunteerId || entry.volunteerName;
    uniqueVolSet.add(vKey);
    volHoursMap.set(vKey, (volHoursMap.get(vKey) ?? 0) + entry.hours);
    volSessionsMap.set(vKey, (volSessionsMap.get(vKey) ?? 0) + 1);

    const mIdx = parseInt(entry.date.slice(5, 7), 10) - 1;
    if (mIdx >= 0 && mIdx < 12) {
      monthlyHours[mIdx] += entry.hours;
      monthlyUniqueSets[mIdx].add(vKey);
    }

    catHours.set(entry.category, (catHours.get(entry.category) ?? 0) + entry.hours);
    catSessions.set(entry.category, (catSessions.get(entry.category) ?? 0) + 1);
    catUnique.get(entry.category)?.add(vKey);
  }

  // Build cumulative monthly series against linear 12-month goal
  let running = 0;
  const monthlySeries: MonthlyPoint[] = MONTH_NAMES.map((m, idx) => {
    running += monthlyHours[idx];
    return {
      month: m,
      monthIndex: idx + 1,
      hours: Math.round(monthlyHours[idx] * 10) / 10,
      cumulativeHours: Math.round(running * 10) / 10,
      targetPace: Math.round(((state.targets.totalHours / 12) * (idx + 1)) * 10) / 10,
      uniqueVolunteers: monthlyUniqueSets[idx].size,
    };
  });

  // Retention, leadership, scheduled regulars from active volunteer records
  const activeVolunteers = state.volunteers.filter((v) => v.status === 'Active');
  const pendingSignUpsCount = state.volunteers.filter((v) => v.status === 'Pending').length;

  let retainedTwoYears = 0;
  let retainedThreeYears = 0;
  let firstYearOnly = 0;
  let scheduledRegulars = 0;
  let programLeads = 0;
  let highCommitment120Hrs = 0;

  const categoryLeadMap = new Map<VolunteerCategory, string>();

  const volunteerHours: VolunteerHourSummary[] = activeVolunteers.map((v) => {
    const yrs = new Set(v.activeYears);
    const hasYear = yrs.has(year);
    const hasPrev1 = yrs.has(year - 1);
    const hasPrev2 = yrs.has(year - 2);

    if (hasYear && hasPrev1 && hasPrev2) {
      retainedThreeYears++;
      retainedTwoYears++;
    } else if (hasYear && hasPrev1) {
      retainedTwoYears++;
    } else if (hasYear || yrs.size === 1) {
      firstYearOnly++;
    }

    if (v.scheduleCommitment === 'Weekly Scheduled' || v.scheduleCommitment === 'Monthly Scheduled') {
      scheduledRegulars++;
    }

    if (v.isProgramLead) {
      programLeads++;
      v.ledCategories.forEach((cat) => {
        if (!categoryLeadMap.has(cat)) categoryLeadMap.set(cat, v.fullName);
      });
    }

    const hrs = Math.round((volHoursMap.get(v.id) ?? 0) * 10) / 10;
    const meets120 = hrs >= 120;
    if (meets120) highCommitment120Hrs++;

    return {
      volunteerId: v.id,
      fullName: v.fullName,
      hours: hrs,
      sessions: volSessionsMap.get(v.id) ?? 0,
      activeYearsCount: v.activeYears.length,
      scheduleCommitment: v.scheduleCommitment,
      isProgramLead: v.isProgramLead,
      ledCategories: v.ledCategories,
      preferredCategories: v.preferredCategories,
      meets120,
    };
  });

  volunteerHours.sort((a, b) => b.hours - a.hours);

  const safeTotal = totalHours > 0 ? totalHours : 1;
  const categoryStats: CategoryStat[] = VOLUNTEER_CATEGORIES.map((cat) => {
    const hrs = Math.round((catHours.get(cat) ?? 0) * 10) / 10;
    return {
      category: cat,
      group: getCategoryGroup(cat),
      hours: hrs,
      sessions: catSessions.get(cat) ?? 0,
      uniqueVolunteers: catUnique.get(cat)?.size ?? 0,
      sharePct: Math.round((hrs / safeTotal) * 1000) / 10,
      leadName: categoryLeadMap.get(cat) ?? 'Unassigned',
    };
  }).sort((a, b) => b.hours - a.hours);

  const roundedTotal = Math.round(totalHours * 10) / 10;
  const inKindMatchValue = Math.round(roundedTotal * state.targets.volunteerHourValueRate);

  const cohortBreakdown = [
    {
      label: `First Year (${year})`,
      count: firstYearOnly,
      description: 'New volunteers engaged this reporting cycle',
    },
    {
      label: '2 Consecutive Years',
      count: retainedTwoYears - retainedThreeYears,
      description: `Active in ${year - 1} and ${year}`,
    },
    {
      label: '3+ Consecutive Years',
      count: retainedThreeYears,
      description: `Active in ${year - 2}, ${year - 1}, and ${year}`,
    },
  ];

  // Compute live grant deliverable progress
  const todayMs = new Date('2026-12-20').getTime();
  const metricLookup: Record<string, number> = {
    totalHours: roundedTotal,
    uniqueVolunteers: uniqueVolSet.size,
    retainedTwoYears,
    retainedThreeYears,
    scheduledRegulars,
    programLeads,
    highCommitment120Hrs,
  };

  const grantProgress: GrantComputed[] = state.grants.map((grant) => {
    const actualValue =
      grant.requiredMetricType === 'categoryHours' && grant.targetCategory
        ? Math.round((catHours.get(grant.targetCategory) ?? 0) * 10) / 10
        : metricLookup[grant.requiredMetricType] ?? 0;

    const pct = grant.targetValue > 0 ? Math.round((actualValue / grant.targetValue) * 1000) / 10 : 0;
    const dueMs = new Date(grant.nextReportDue).getTime();
    const daysUntilDue = Math.ceil((dueMs - todayMs) / (1000 * 60 * 60 * 24));
    const gap = Math.max(0, Math.round((grant.targetValue - actualValue) * 10) / 10);

    return {
      grant,
      actualValue,
      progressPct: pct,
      met: actualValue >= grant.targetValue,
      daysUntilDue,
      gap,
    };
  });

  const totalGrantFunding = state.grants.reduce((acc, g) => acc + g.awardAmount, 0);

  return {
    reportingYear: year,
    totalHours: roundedTotal,
    verifiedHours: Math.round(verifiedHours * 10) / 10,
    pendingHours: Math.round(pendingHours * 10) / 10,
    pendingEntriesCount,
    uniqueVolunteers: uniqueVolSet.size,
    retainedTwoYears,
    retainedThreeYears,
    scheduledRegulars,
    programLeads,
    highCommitment120Hrs,
    pendingSignUpsCount,
    inKindMatchValue,
    monthlySeries,
    categoryStats,
    volunteerHours,
    cohortBreakdown,
    grantProgress,
    totalGrantFunding,
  };
}
