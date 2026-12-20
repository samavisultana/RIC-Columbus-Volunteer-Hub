import { useState } from 'react';
import {
  ResponsiveContainer,
  ComposedChart,
  Bar,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Plus, Download, Printer, ArrowRight, X } from 'lucide-react';
import {
  GrantRecord,
  GrantStatus,
  KpiTargets,
  VOLUNTEER_CATEGORIES,
  VolunteerCategory,
} from '../types/ric';
import { ComputedKpis } from '../utils/metrics';
import { downloadCsvFile } from '../utils/csv';

interface DashboardOverviewProps {
  kpis: ComputedKpis;
  targets: KpiTargets;
  canManageGrants: boolean;
  isProgramLeadOnly: boolean;
  managedCategories: VolunteerCategory[];
  onNavigateTab: (tab: string) => void;
  onAddGrant: (grant: Omit<GrantRecord, 'id'>) => void;
  onUpdateGrantStatus: (grantId: string, status: GrantStatus) => void;
}

function getPaceStatus(actual: number, target: number): { label: string; colorClass: string; barColor: string } {
  const pct = target > 0 ? (actual / target) * 100 : 0;
  if (pct >= 100) return { label: 'Goal Met', colorClass: 'text-[#1B3B5A]', barColor: '#1B3B5A' };
  if (pct >= 75) return { label: 'On Pace', colorClass: 'text-[#1B3B5A]', barColor: '#E06D1F' };
  if (pct >= 50) return { label: 'Building', colorClass: 'text-[#9A6008]', barColor: '#D97706' };
  return { label: 'Needs Push', colorClass: 'text-[#A62626]', barColor: '#A62626' };
}

function KpiProgressCard({
  tierLabel,
  title,
  actual,
  target,
  unit,
  subtext,
}: {
  tierLabel: string;
  title: string;
  actual: number;
  target: number;
  unit?: string;
  subtext: string;
}) {
  const pct = target > 0 ? Math.min(100, Math.round((actual / target) * 1000) / 10) : 0;
  const rawPct = target > 0 ? Math.round((actual / target) * 100) : 0;
  const status = getPaceStatus(actual, target);
  const gap = Math.max(0, Math.round((target - actual) * 10) / 10);

  return (
    <div className="p-5 bg-white border border-[#DCE3E8] rounded-lg flex flex-col justify-between">
      <div>
        <div className="flex items-center justify-between gap-2 mb-2">
          <span className="text-xs text-[#667887]">{tierLabel}</span>
          <span className={`text-xs font-medium ${status.colorClass}`}>{status.label}</span>
        </div>
        <h3 className="text-sm font-medium text-[#152536] mb-3">{title}</h3>
        <div className="flex items-baseline gap-2">
          <span className="font-mono text-2xl lg:text-3xl font-medium text-[#152536] tabular-nums">
            {actual.toLocaleString()}
          </span>
          <span className="font-mono text-xs text-[#667887] tabular-nums">
            / {target.toLocaleString()} {unit ?? ''}
          </span>
        </div>
      </div>

      <div className="mt-4">
        <div className="flex items-center justify-between text-xs mb-1.5">
          <span className="text-[#4E6070] font-mono tabular-nums">{rawPct}% achieved</span>
          <span className="text-[#667887] font-mono tabular-nums">
            {gap > 0 ? `${gap.toLocaleString()} remaining` : 'Target reached'}
          </span>
        </div>
        <div className="h-2.5 w-full bg-[#EFF3F6] rounded-sm overflow-hidden">
          <div
            className="h-full transition-all duration-300"
            style={{ width: `${pct}%`, backgroundColor: status.barColor }}
          />
        </div>
        <p className="text-xs text-[#667887] mt-2.5 leading-relaxed">{subtext}</p>
      </div>
    </div>
  );
}

const METRIC_LABELS: Record<GrantRecord['requiredMetricType'], string> = {
  totalHours: 'Total Volunteer Hours',
  uniqueVolunteers: 'Unique Volunteers',
  retainedTwoYears: '2-Year Retained Volunteers',
  retainedThreeYears: '3-Year Retained Volunteers',
  scheduledRegulars: 'Scheduled Weekly/Monthly',
  programLeads: 'Program Leads',
  highCommitment120Hrs: '120+ Hr Annual Volunteers',
  categoryHours: 'Category Hours',
};

export function DashboardOverview({
  kpis,
  targets,
  canManageGrants,
  isProgramLeadOnly,
  managedCategories,
  onNavigateTab,
  onAddGrant,
  onUpdateGrantStatus,
}: DashboardOverviewProps) {
  const [showAddGrant, setShowAddGrant] = useState(false);
  const [grantName, setGrantName] = useState('');
  const [funder, setFunder] = useState('');
  const [period, setPeriod] = useState(`Jan ${targets.reportingYear} – Dec ${targets.reportingYear}`);
  const [nextDue, setNextDue] = useState(`${targets.reportingYear + 1}-02-15`);
  const [awardAmount, setAwardAmount] = useState('15000');
  const [metricType, setMetricType] = useState<GrantRecord['requiredMetricType']>('totalHours');
  const [targetValue, setTargetValue] = useState('1000');
  const [targetCat, setTargetCat] = useState<VolunteerCategory>('Food Distribution');
  const [deliverable, setDeliverable] = useState('');
  const [owner, setOwner] = useState('Elena Vance');

  const topCategories = kpis.categoryStats.slice(0, 6);
  const grantsMetCount = kpis.grantProgress.filter((g) => g.met).length;

  function handleExportGrantReport() {
    downloadCsvFile(
      `ric-kpi-grant-report-${kpis.reportingYear}.csv`,
      ['Grant Name', 'Funder', 'Award ($)', 'Metric', 'Actual', 'Target', '% Complete', 'Next Report Due', 'Status', 'Owner'],
      kpis.grantProgress.map((g) => [
        g.grant.grantName,
        g.grant.funder,
        g.grant.awardAmount,
        g.grant.requiredMetricType === 'categoryHours'
          ? `${g.grant.targetCategory} Hours`
          : METRIC_LABELS[g.grant.requiredMetricType],
        g.actualValue,
        g.grant.targetValue,
        `${g.progressPct}%`,
        g.grant.nextReportDue,
        g.grant.status,
        g.grant.ownerName,
      ])
    );
  }

  function handleCreateGrant(e: React.FormEvent) {
    e.preventDefault();
    if (!grantName.trim() || !funder.trim()) return;
    onAddGrant({
      grantName: grantName.trim(),
      funder: funder.trim(),
      reportingPeriod: period.trim() || `FY ${targets.reportingYear}`,
      nextReportDue: nextDue,
      awardAmount: Math.max(0, Number(awardAmount) || 0),
      requiredMetricType: metricType,
      targetValue: Math.max(1, Number(targetValue) || 1),
      targetCategory: metricType === 'categoryHours' ? targetCat : undefined,
      status: 'On Track',
      deliverableSummary: deliverable.trim() || 'Annual volunteer program deliverable.',
      ownerName: owner.trim() || 'Coordinator',
    });
    setGrantName('');
    setFunder('');
    setDeliverable('');
    setShowAddGrant(false);
  }

  return (
    <div className="space-y-8 print-full">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#4E6070] mb-1">
            FY {kpis.reportingYear} · 12-Month Performance &amp; Grant Compliance
          </p>
          <h1 className="font-serif text-3xl font-medium text-[#152536]">
            KPI &amp; Grant Tracking Dashboard
          </h1>
          {isProgramLeadOnly && (
            <p className="text-xs text-[#9A6008] mt-1">
              Program Lead scope: Showing summary goals; daily editing is scoped to {managedCategories.join(', ')}.
            </p>
          )}
        </div>

        <div className="flex items-center gap-2 no-print shrink-0">
          <button
            type="button"
            onClick={handleExportGrantReport}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#152536] bg-white border border-[#DCE3E8] hover:bg-[#EFF3F6] rounded-md cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#152536] bg-white border border-[#DCE3E8] hover:bg-[#EFF3F6] rounded-md cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" /> Print Summary
          </button>
        </div>
      </div>

      {/* Action Alert Strip for pending queue/verification */}
      {(kpis.pendingEntriesCount > 0 || kpis.pendingSignUpsCount > 0) && (
        <div className="px-5 py-3.5 bg-[#FBF4E4] border border-[#9A6008]/25 rounded-lg flex flex-col sm:flex-row sm:items-center justify-between gap-3 no-print">
          <p className="text-sm text-[#152536]">
            <span className="font-medium text-[#9A6008]">Action needed:</span>{' '}
            <span className="font-mono tabular-nums">{kpis.pendingEntriesCount}</span> attendance entries ({kpis.pendingHours.toFixed(1)} hrs) awaiting verification
            {kpis.pendingSignUpsCount > 0 && (
              <>
                {' '}· <span className="font-mono tabular-nums">{kpis.pendingSignUpsCount}</span> new volunteer sign-ups in review queue
              </>
            )}
          </p>
          <div className="flex items-center gap-4 shrink-0">
            <button
              type="button"
              onClick={() => onNavigateTab('log')}
              className="text-xs font-medium text-[#1B3B5A] hover:underline whitespace-nowrap cursor-pointer"
            >
              Verify Hours
            </button>
            {kpis.pendingSignUpsCount > 0 && (
              <button
                type="button"
                onClick={() => onNavigateTab('volunteers')}
                className="text-xs font-medium text-[#1B3B5A] hover:underline whitespace-nowrap cursor-pointer"
              >
                Review Sign-Ups
              </button>
            )}
          </div>
        </div>
      )}

      {/* Tier 1: Engagement & Attendance 12-Month Goals */}
      <section>
        <div className="flex items-baseline justify-between gap-4 mb-3">
          <h2 className="font-serif text-xl font-medium text-[#152536]">
            01. Engagement &amp; Service Volume (12-Month Goals)
          </h2>
          <span className="text-xs text-[#667887] hidden sm:inline">
            Verified: <span className="font-mono tabular-nums">{kpis.verifiedHours.toFixed(1)}</span> hrs · Pending: <span className="font-mono tabular-nums">{kpis.pendingHours.toFixed(1)}</span> hrs
          </span>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-5">
          <KpiProgressCard
            tierLabel="Tier 1 · Volume"
            title="Total Volunteer Hours"
            actual={kpis.totalHours}
            target={targets.totalHours}
            unit="hrs"
            subtext="Combined attendance across all 22 categories in the daily volunteers log."
          />
          <KpiProgressCard
            tierLabel="Tier 1 · Reach"
            title="Unique Individuals Attending"
            actual={kpis.uniqueVolunteers}
            target={targets.uniqueVolunteers}
            unit="people"
            subtext="Distinct volunteers participating in at least one RIC activity over 12 months."
          />
          <KpiProgressCard
            tierLabel="Tier 2 · Retention"
            title="2-Year Retained Volunteers"
            actual={kpis.retainedTwoYears}
            target={targets.retainedTwoYears}
            unit="people"
            subtext={`Served at least once per year in both ${kpis.reportingYear - 1} and ${kpis.reportingYear}.`}
          />
          <KpiProgressCard
            tierLabel="Tier 2 · Deep Retention"
            title="3-Year Retained Volunteers"
            actual={kpis.retainedThreeYears}
            target={targets.retainedThreeYears}
            unit="people"
            subtext={`Served consecutively across ${kpis.reportingYear - 2}, ${kpis.reportingYear - 1}, and ${kpis.reportingYear}.`}
          />
        </div>
      </section>

      {/* Tier 3: Leadership & Long-Term Commitment Metrics */}
      <section>
        <div className="flex items-baseline justify-between gap-4 mb-3">
          <h2 className="font-serif text-xl font-medium text-[#152536]">
            02. Leadership &amp; Long-Term Commitment
          </h2>
          <button
            type="button"
            onClick={() => onNavigateTab('outcomes')}
            className="text-xs font-medium text-[#1B3B5A] hover:underline inline-flex items-center gap-1 no-print cursor-pointer"
          >
            Outcome Framework <ArrowRight className="w-3 h-3" />
          </button>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          <KpiProgressCard
            tierLabel="Tier 3 · Consistency"
            title="Scheduled Weekly / Monthly"
            actual={kpis.scheduledRegulars}
            target={targets.scheduledRegulars}
            unit="stewards"
            subtext="Volunteers committed to a recurring weekly or monthly schedule."
          />
          <KpiProgressCard
            tierLabel="Tier 3 · Stewardship"
            title="Active Program Leads"
            actual={kpis.programLeads}
            target={targets.programLeads}
            unit="leads"
            subtext="Individuals leading and organizing ongoing RIC programs."
          />
          <KpiProgressCard
            tierLabel="Tier 3 · High Commitment"
            title="120+ Hours / Year Cohort"
            actual={kpis.highCommitment120Hrs}
            target={targets.highCommitment120Hrs}
            unit="people"
            subtext="Dedicated volunteers contributing 120 or more hours this year."
          />
        </div>
      </section>

      {/* Grant Tracking & In-Kind Match Value */}
      <section className="bg-white border border-[#DCE3E8] rounded-lg overflow-hidden">
        <div className="p-6 border-b border-[#DCE3E8] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <p className="text-xs text-[#4E6070] mb-1">Funder Deliverables &amp; Compliance</p>
            <h2 className="font-serif text-xl font-medium text-[#152536]">
              03. Grant Tracking &amp; Reporting Milestones
            </h2>
          </div>

          <div className="flex flex-wrap items-center gap-6">
            <div>
              <p className="text-xs text-[#667887]">Active Grant Funding</p>
              <p className="font-mono text-lg font-medium text-[#152536] tabular-nums">
                ${kpis.totalGrantFunding.toLocaleString()}
              </p>
            </div>
            <div className="h-8 w-px bg-[#DCE3E8] hidden sm:block" />
            <div>
              <p className="text-xs text-[#667887]">
                In-Kind Match (${targets.volunteerHourValueRate.toFixed(2)}/hr)
              </p>
              <p className="font-mono text-lg font-medium text-[#1B3B5A] tabular-nums">
                ${kpis.inKindMatchValue.toLocaleString()}
              </p>
            </div>
            <div className="h-8 w-px bg-[#DCE3E8] hidden sm:block" />
            <div>
              <p className="text-xs text-[#667887]">Targets Met</p>
              <p className="font-mono text-lg font-medium text-[#152536] tabular-nums">
                {grantsMetCount} / {kpis.grantProgress.length}
              </p>
            </div>
            {canManageGrants && (
              <button
                type="button"
                onClick={() => setShowAddGrant(true)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 text-xs font-medium text-white bg-[#B84D0D] hover:bg-[#9A3F0A] rounded-md cursor-pointer no-print whitespace-nowrap"
              >
                <Plus className="w-3.5 h-3.5" /> Add Grant
              </button>
            )}
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#DCE3E8] bg-[#F7F9FB] text-left text-xs font-medium text-[#4E6070]">
                <th className="py-3 px-6">Grant &amp; Funder</th>
                <th className="py-3 px-4 text-right">Award</th>
                <th className="py-3 px-4 min-w-[210px]">Linked KPI Progress</th>
                <th className="py-3 px-4">Next Report Due</th>
                <th className="py-3 px-4">Owner</th>
                <th className="py-3 px-6">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE3E8]">
              {kpis.grantProgress.map(({ grant, actualValue, progressPct, met, daysUntilDue }) => {
                const metricText =
                  grant.requiredMetricType === 'categoryHours'
                    ? `${grant.targetCategory} hrs`
                    : METRIC_LABELS[grant.requiredMetricType];
                const barWidth = Math.min(100, progressPct);
                const statusColor =
                  grant.status === 'On Track' || grant.status === 'Submitted'
                    ? 'text-[#1B3B5A]'
                    : grant.status === 'Report Due Soon'
                    ? 'text-[#9A6008]'
                    : 'text-[#A62626]';

                return (
                  <tr key={grant.id} className="hover:bg-[#F7F9FB] align-top">
                    <td className="py-4 px-6 max-w-xs">
                      <p className="font-medium text-[#152536]">{grant.grantName}</p>
                      <p className="text-xs text-[#667887] mt-0.5">
                        {grant.funder} · {grant.reportingPeriod}
                      </p>
                      <p className="text-xs text-[#4E6070] mt-1.5 leading-relaxed">
                        {grant.deliverableSummary}
                      </p>
                    </td>
                    <td className="py-4 px-4 text-right font-mono text-xs tabular-nums text-[#152536] whitespace-nowrap">
                      ${grant.awardAmount.toLocaleString()}
                    </td>
                    <td className="py-4 px-4">
                      <div className="flex items-center justify-between text-xs mb-1">
                        <span className="text-[#4E6070] truncate pr-2">{metricText}</span>
                        <span className="font-mono tabular-nums text-[#152536] shrink-0">
                          {actualValue} / {grant.targetValue}
                        </span>
                      </div>
                      <div className="h-2 w-full bg-[#EFF3F6] rounded-sm overflow-hidden">
                        <div
                          className="h-full"
                          style={{
                            width: `${barWidth}%`,
                            backgroundColor: met ? '#1B3B5A' : progressPct >= 75 ? '#E06D1F' : '#D97706',
                          }}
                        />
                      </div>
                      <p className="text-xs text-[#667887] font-mono tabular-nums mt-1">
                        {progressPct}% {met ? '· Deliverable met' : `· ${(grant.targetValue - actualValue).toFixed(grant.requiredMetricType === 'totalHours' ? 1 : 0)} to goal`}
                      </p>
                    </td>
                    <td className="py-4 px-4 whitespace-nowrap">
                      <p className="font-mono text-xs tabular-nums text-[#152536]">{grant.nextReportDue}</p>
                      <p className={`text-xs mt-0.5 ${daysUntilDue <= 30 ? 'text-[#9A6008]' : 'text-[#667887]'}`}>
                        {daysUntilDue >= 0 ? `In ${daysUntilDue} days` : `${Math.abs(daysUntilDue)} days past due`}
                      </p>
                    </td>
                    <td className="py-4 px-4 text-xs text-[#4E6070] whitespace-nowrap">{grant.ownerName}</td>
                    <td className="py-4 px-6 whitespace-nowrap">
                      {canManageGrants ? (
                        <select
                          aria-label={`Update status for ${grant.grantName}`}
                          value={grant.status}
                          onChange={(e) => onUpdateGrantStatus(grant.id, e.target.value as GrantStatus)}
                          className={`text-xs font-medium bg-transparent border border-[#DCE3E8] rounded px-2 py-1 cursor-pointer ${statusColor}`}
                        >
                          <option value="On Track">On Track</option>
                          <option value="Needs Attention">Needs Attention</option>
                          <option value="Report Due Soon">Report Due Soon</option>
                          <option value="Submitted">Submitted</option>
                        </select>
                      ) : (
                        <span className={`text-xs font-medium ${statusColor}`}>{grant.status}</span>
                      )}
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </section>

      {/* Chart + Top Categories Split */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <div className="lg:col-span-8 bg-white border border-[#DCE3E8] rounded-lg p-6">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-5">
            <div>
              <h2 className="font-serif text-lg font-medium text-[#152536]">
                Cumulative Hours vs. {targets.totalHours.toLocaleString()}-Hour Goal Pace
              </h2>
              <p className="text-xs text-[#667887]">
                Monthly hours logged (bars), cumulative total (solid line), and straight-line annual pace (dashed)
              </p>
            </div>
          </div>

          <div className="h-72 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <ComposedChart data={kpis.monthlySeries} margin={{ top: 8, right: 12, left: -12, bottom: 0 }}>
                <CartesianGrid strokeDasharray="3 3" stroke="#E4EAF0" vertical={false} />
                <XAxis dataKey="month" tick={{ fontSize: 12, fill: '#4E6070' }} axisLine={{ stroke: '#DCE3E8' }} tickLine={false} />
                <YAxis tick={{ fontSize: 11, fill: '#667887' }} axisLine={false} tickLine={false} />
                <Tooltip
                  contentStyle={{
                    backgroundColor: '#FFFFFF',
                    borderColor: '#DCE3E8',
                    borderRadius: '6px',
                    fontSize: '12px',
                  }}
                />
                <Bar dataKey="hours" name="Monthly Hours" fill="#C7D5E2" radius={[2, 2, 0, 0]} />
                <Line
                  type="monotone"
                  dataKey="cumulativeHours"
                  name="Cumulative Hours"
                  stroke="#1B3B5A"
                  strokeWidth={2.5}
                  dot={{ r: 3, fill: '#1B3B5A' }}
                />
                <Line
                  type="monotone"
                  dataKey="targetPace"
                  name="12-Month Target Pace"
                  stroke="#667887"
                  strokeWidth={1.5}
                  strokeDasharray="4 4"
                  dot={false}
                />
              </ComposedChart>
            </ResponsiveContainer>
          </div>
        </div>

        <div className="lg:col-span-4 bg-white border border-[#DCE3E8] rounded-lg p-6 flex flex-col justify-between">
          <div>
            <div className="flex items-center justify-between mb-4">
              <h2 className="font-serif text-lg font-medium text-[#152536]">Top Categories</h2>
              <button
                type="button"
                onClick={() => onNavigateTab('reports')}
                className="text-xs font-medium text-[#1B3B5A] hover:underline no-print cursor-pointer"
              >
                View all 22
              </button>
            </div>
            <div className="space-y-4">
              {topCategories.map((cat) => {
                const maxHrs = Math.max(1, topCategories[0]?.hours ?? 1);
                const widthPct = Math.round((cat.hours / maxHrs) * 100);
                return (
                  <div key={cat.category}>
                    <div className="flex items-baseline justify-between gap-2 text-xs mb-1">
                      <span className="font-medium text-[#152536] truncate">{cat.category}</span>
                      <span className="font-mono tabular-nums text-[#4E6070] shrink-0">
                        {cat.hours.toFixed(1)} hrs · {cat.sharePct}%
                      </span>
                    </div>
                    <div className="h-2 bg-[#EFF3F6] rounded-sm overflow-hidden">
                      <div className="h-full bg-[#E06D1F]" style={{ width: `${widthPct}%` }} />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
          <p className="text-xs text-[#667887] mt-6 pt-4 border-t border-[#DCE3E8]">
            All 22 categories are tracked in real time from the daily volunteers spreadsheet.
          </p>
        </div>
      </div>

      {/* Add Grant Modal */}
      {showAddGrant && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#152536]/45 backdrop-blur-[1px]" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg bg-white border border-[#DCE3E8] rounded-lg overflow-hidden shadow-lg">
            <div className="px-6 py-4 border-b border-[#DCE3E8] flex items-center justify-between">
              <h3 className="font-serif text-lg font-medium text-[#152536]">Add Grant Deliverable</h3>
              <button type="button" onClick={() => setShowAddGrant(false)} className="p-1 text-[#4E6070] hover:text-[#152536] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleCreateGrant} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#152536] mb-1">Grant Name *</label>
                  <input required value={grantName} onChange={(e) => setGrantName(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#152536] mb-1">Funder *</label>
                  <input required value={funder} onChange={(e) => setFunder(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#152536] mb-1">Award Amount ($)</label>
                  <input type="number" min="0" value={awardAmount} onChange={(e) => setAwardAmount(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md font-mono tabular-nums" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#152536] mb-1">Next Report Due</label>
                  <input type="date" value={nextDue} onChange={(e) => setNextDue(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md font-mono tabular-nums" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#152536] mb-1">Linked Metric</label>
                  <select value={metricType} onChange={(e) => setMetricType(e.target.value as GrantRecord['requiredMetricType'])} className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md">
                    {Object.entries(METRIC_LABELS).map(([k, label]) => (
                      <option key={k} value={k}>{label}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#152536] mb-1">Target Value</label>
                  <input type="number" min="1" value={targetValue} onChange={(e) => setTargetValue(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md font-mono tabular-nums" />
                </div>
              </div>
              {metricType === 'categoryHours' && (
                <div>
                  <label className="block text-xs font-medium text-[#152536] mb-1">Target Category</label>
                  <select value={targetCat} onChange={(e) => setTargetCat(e.target.value as VolunteerCategory)} className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md">
                    {VOLUNTEER_CATEGORIES.map((c) => <option key={c} value={c}>{c}</option>)}
                  </select>
                </div>
              )}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#152536] mb-1">Reporting Period</label>
                  <input value={period} onChange={(e) => setPeriod(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#152536] mb-1">Grant Owner</label>
                  <input value={owner} onChange={(e) => setOwner(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#152536] mb-1">Deliverable Summary</label>
                <textarea rows={2} value={deliverable} onChange={(e) => setDeliverable(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAddGrant(false)} className="px-4 py-2 text-xs font-medium border border-[#DCE3E8] rounded-md cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 text-xs font-medium text-white bg-[#1B3B5A] hover:bg-[#132B42] rounded-md cursor-pointer">
                  Save Grant
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
