import { useMemo, useState } from 'react';
import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
} from 'recharts';
import { Download, Printer } from 'lucide-react';
import { ComputedKpis } from '../utils/metrics';
import { exportCategoryReportCsv } from '../utils/csv';
import { KpiTargets } from '../types/ric';

interface ReportsAndAnalyticsProps {
  kpis: ComputedKpis;
  targets: KpiTargets;
}

type SortKey = 'hours' | 'uniqueVolunteers' | 'sessions' | 'category';

export function ReportsAndAnalytics({ kpis, targets }: ReportsAndAnalyticsProps) {
  const [groupFilter, setGroupFilter] = useState<string>('All');
  const [sortBy, setSortBy] = useState<SortKey>('hours');
  const [activeSubView, setActiveSubView] = useState<'categories' | 'retention' | 'leadership'>('categories');

  const programAreas = [
    'All',
    'Education & Empowerment',
    'Neighbor Support & Access',
    'Culture & Connection',
    'Operations & Internships',
  ];

  const sortedCategories = useMemo(() => {
    return kpis.categoryStats
      .filter((c) => groupFilter === 'All' || c.group === groupFilter)
      .slice()
      .sort((a, b) => {
        if (sortBy === 'category') return a.category.localeCompare(b.category);
        return b[sortBy] - a[sortBy];
      });
  }, [kpis.categoryStats, groupFilter, sortBy]);

  const chartCategories = useMemo(() => {
    return sortedCategories.slice(0, 12);
  }, [sortedCategories]);

  const top15Volunteers = kpis.volunteerHours.slice(0, 15);
  const programLeadsList = kpis.volunteerHours.filter((v) => v.isProgramLead);

  return (
    <div className="space-y-6 print-full">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#4E6070] mb-1">FY {kpis.reportingYear} · Detailed Analytics</p>
          <h1 className="font-serif text-3xl font-medium text-[#152536]">
            Reporting Dashboards
          </h1>
        </div>
        <div className="flex items-center gap-2 no-print shrink-0">
          <button
            type="button"
            onClick={() => exportCategoryReportCsv(kpis.categoryStats, `ric-category-report-${kpis.reportingYear}.csv`)}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#152536] bg-white border border-[#DCE3E8] hover:bg-[#EFF3F6] rounded-md cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" /> Export Categories CSV
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#152536] bg-white border border-[#DCE3E8] hover:bg-[#EFF3F6] rounded-md cursor-pointer whitespace-nowrap"
          >
            <Printer className="w-3.5 h-3.5" /> Print Report
          </button>
        </div>
      </div>

      {/* Sub-navigation tabs */}
      <div className="inline-flex items-center gap-1 p-1 bg-[#EFF3F6] rounded-md border border-[#DCE3E8] no-print">
        {[
          { id: 'categories', label: 'All 22 Categories' },
          { id: 'retention', label: 'Retention Cohorts' },
          { id: 'leadership', label: 'Leadership & 120-Hr Club' },
        ].map((tab) => (
          <button
            key={tab.id}
            type="button"
            onClick={() => setActiveSubView(tab.id as typeof activeSubView)}
            className={`px-3.5 py-1.5 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
              activeSubView === tab.id
                ? 'bg-white text-[#152536] shadow-xs'
                : 'text-[#4E6070] hover:text-[#152536]'
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeSubView === 'categories' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#DCE3E8] rounded-lg p-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-5">
              <div>
                <h2 className="font-serif text-xl font-medium text-[#152536]">Hours by Volunteer Category</h2>
                <p className="text-xs text-[#667887]">Top 12 shown in chart; all 22 listed in table below.</p>
              </div>
              <select
                value={groupFilter}
                onChange={(e) => setGroupFilter(e.target.value)}
                className="px-3 py-1.5 text-xs bg-[#F7F9FB] border border-[#DCE3E8] rounded-md self-start sm:self-auto"
              >
                {programAreas.map((g) => <option key={g} value={g}>{g === 'All' ? 'All Program Areas' : g}</option>)}
              </select>
            </div>
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={chartCategories} layout="vertical" margin={{ top: 4, right: 20, left: 20, bottom: 4 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#E4EAF0" horizontal={false} />
                  <XAxis type="number" tick={{ fontSize: 11, fill: '#667887' }} axisLine={{ stroke: '#DCE3E8' }} tickLine={false} />
                  <YAxis type="category" dataKey="category" width={165} tick={{ fontSize: 11, fill: '#152536' }} axisLine={false} tickLine={false} />
                  <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#DCE3E8', borderRadius: '6px', fontSize: '12px' }} />
                  <Bar dataKey="hours" name="Total Hours" fill="#1B3B5A" radius={[0, 3, 3, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          <div className="bg-white border border-[#DCE3E8] rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-[#DCE3E8] flex items-center justify-between gap-4">
              <h3 className="font-serif text-lg font-medium text-[#152536]">
                Complete Category Ledger ({sortedCategories.length})
              </h3>
              <div className="flex items-center gap-2 text-xs text-[#4E6070]">
                <span>Sort:</span>
                <select
                  value={sortBy}
                  onChange={(e) => setSortBy(e.target.value as SortKey)}
                  className="px-2 py-1 text-xs bg-[#F7F9FB] border border-[#DCE3E8] rounded"
                >
                  <option value="hours">Total Hours</option>
                  <option value="uniqueVolunteers">Unique Volunteers</option>
                  <option value="sessions">Sessions</option>
                  <option value="category">Alphabetical</option>
                </select>
              </div>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#DCE3E8] bg-[#F7F9FB] text-left text-xs font-medium text-[#4E6070]">
                    <th className="py-2.5 px-6">Category</th>
                    <th className="py-2.5 px-4">Program Area</th>
                    <th className="py-2.5 px-4">Program Lead</th>
                    <th className="py-2.5 px-4 text-right">Sessions</th>
                    <th className="py-2.5 px-4 text-right">Unique Vols</th>
                    <th className="py-2.5 px-4 text-right">Total Hours</th>
                    <th className="py-2.5 px-6 text-right">Share</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE3E8]">
                  {sortedCategories.map((cat) => (
                    <tr key={cat.category} className="hover:bg-[#F7F9FB]">
                      <td className="py-2.5 px-6 font-medium text-[#152536] whitespace-nowrap">{cat.category}</td>
                      <td className="py-2.5 px-4 text-xs text-[#667887] whitespace-nowrap">{cat.group}</td>
                      <td className="py-2.5 px-4 text-xs text-[#4E6070] whitespace-nowrap">{cat.leadName}</td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums">{cat.sessions}</td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums">{cat.uniqueVolunteers}</td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs font-medium tabular-nums">{cat.hours.toFixed(1)}</td>
                      <td className="py-2.5 px-6 text-right font-mono text-xs text-[#4E6070] tabular-nums">{cat.sharePct.toFixed(1)}%</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {activeSubView === 'retention' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
            {kpis.cohortBreakdown.map((cohort) => (
              <div key={cohort.label} className="p-6 bg-white border border-[#DCE3E8] rounded-lg">
                <p className="text-xs text-[#4E6070] mb-1">{cohort.label}</p>
                <p className="font-mono text-3xl font-medium text-[#152536] tabular-nums">{cohort.count}</p>
                <p className="text-xs text-[#667887] mt-2">{cohort.description}</p>
              </div>
            ))}
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-[#DCE3E8] rounded-lg p-6">
              <h2 className="font-serif text-xl font-medium text-[#152536] mb-1">
                Active Retention Milestones
              </h2>
              <p className="text-xs text-[#667887] mb-6">
                Cumulative volunteers serving at least once per year across consecutive cycles.
              </p>
              <div className="space-y-5">
                {[
                  {
                    label: '2+ Consecutive Years (includes 3-yr cohort)',
                    actual: kpis.retainedTwoYears,
                    target: targets.retainedTwoYears,
                  },
                  {
                    label: '3+ Consecutive Years',
                    actual: kpis.retainedThreeYears,
                    target: targets.retainedThreeYears,
                  },
                ].map((row) => {
                  const pct = Math.min(100, Math.round((row.actual / Math.max(1, row.target)) * 100));
                  return (
                    <div key={row.label}>
                      <div className="flex items-baseline justify-between gap-2 text-sm mb-1.5">
                        <span className="text-[#152536]">{row.label}</span>
                        <span className="font-mono text-xs tabular-nums">
                          {row.actual} / {row.target} ({pct}%)
                        </span>
                      </div>
                      <div className="h-3 bg-[#EFF3F6] rounded-sm overflow-hidden">
                        <div className="h-full bg-[#1B3B5A]" style={{ width: `${pct}%` }} />
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            <div className="bg-white border border-[#DCE3E8] rounded-lg p-6">
              <h2 className="font-serif text-xl font-medium text-[#152536] mb-1">
                Monthly Unique Active Volunteers
              </h2>
              <p className="text-xs text-[#667887] mb-4">Distinct volunteers attending sessions each month in {kpis.reportingYear}</p>
              <div className="h-56 w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart data={kpis.monthlySeries} margin={{ top: 4, right: 8, left: -16, bottom: 0 }}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E4EAF0" vertical={false} />
                    <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#4E6070' }} axisLine={{ stroke: '#DCE3E8' }} tickLine={false} />
                    <YAxis tick={{ fontSize: 11, fill: '#667887' }} axisLine={false} tickLine={false} />
                    <Tooltip contentStyle={{ backgroundColor: '#FFFFFF', borderColor: '#DCE3E8', borderRadius: '6px', fontSize: '12px' }} />
                    <Bar dataKey="uniqueVolunteers" name="Unique Volunteers" fill="#E06D1F" radius={[2, 2, 0, 0]} />
                  </BarChart>
                </ResponsiveContainer>
              </div>
            </div>
          </div>
        </div>
      )}

      {activeSubView === 'leadership' && (
        <div className="space-y-6">
          <div className="bg-white border border-[#DCE3E8] rounded-lg p-6">
            <h2 className="font-serif text-xl font-medium text-[#152536] mb-1">
              Active Program Leads ({programLeadsList.length} / {targets.programLeads} target)
            </h2>
            <p className="text-xs text-[#667887] mb-4">
              Stewards guiding recurring operations and mentoring fellow volunteers.
            </p>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
              {programLeadsList.map((lead) => (
                <div key={lead.volunteerId} className="p-4 bg-[#F7F9FB] border border-[#DCE3E8] rounded-md">
                  <p className="text-sm font-medium text-[#152536]">{lead.fullName}</p>
                  <p className="text-xs text-[#4E6070] mt-0.5">{lead.scheduleCommitment}</p>
                  <p className="text-xs text-[#667887] mt-2 leading-relaxed">
                    Leading: {lead.ledCategories.join(', ') || 'General Operations'}
                  </p>
                  <p className="font-mono text-xs tabular-nums text-[#1B3B5A] mt-2">
                    {lead.hours.toFixed(1)} hrs in {kpis.reportingYear} · {lead.activeYearsCount} yr tenure
                  </p>
                </div>
              ))}
            </div>
          </div>

          <div className="bg-white border border-[#DCE3E8] rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-[#DCE3E8]">
              <h2 className="font-serif text-xl font-medium text-[#152536]">
                120-Hour Annual Commitment Tracker ({kpis.highCommitment120Hrs} / {targets.highCommitment120Hrs} target)
              </h2>
              <p className="text-xs text-[#667887] mt-0.5">
                Top 15 volunteers ranked by {kpis.reportingYear} hours relative to the 120-hour milestone.
              </p>
            </div>
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#DCE3E8] bg-[#F7F9FB] text-left text-xs font-medium text-[#4E6070]">
                    <th className="py-2.5 px-6">Volunteer</th>
                    <th className="py-2.5 px-4">Commitment</th>
                    <th className="py-2.5 px-4 text-right">Sessions</th>
                    <th className="py-2.5 px-4 text-right">Hours</th>
                    <th className="py-2.5 px-6 min-w-[200px]">Progress to 120 hrs</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE3E8]">
                  {top15Volunteers.map((v) => {
                    const pct = Math.min(100, Math.round((v.hours / 120) * 100));
                    return (
                      <tr key={v.volunteerId} className="hover:bg-[#F7F9FB]">
                        <td className="py-3 px-6 font-medium text-[#152536] whitespace-nowrap">
                          {v.fullName}
                          {v.isProgramLead && (
                            <span className="text-xs font-normal text-[#1B3B5A]"> · Program Lead</span>
                          )}
                        </td>
                        <td className="py-3 px-4 text-xs text-[#4E6070] whitespace-nowrap">{v.scheduleCommitment}</td>
                        <td className="py-3 px-4 text-right font-mono text-xs tabular-nums">{v.sessions}</td>
                        <td className="py-3 px-4 text-right font-mono text-xs font-medium tabular-nums">{v.hours.toFixed(1)}</td>
                        <td className="py-3 px-6">
                          <div className="flex items-center gap-3">
                            <div className="flex-1 h-2 bg-[#EFF3F6] rounded-sm overflow-hidden">
                              <div
                                className="h-full"
                                style={{ width: `${pct}%`, backgroundColor: v.meets120 ? '#1B3B5A' : '#E06D1F' }}
                              />
                            </div>
                            <span className={`font-mono text-xs tabular-nums w-10 text-right ${v.meets120 ? 'text-[#1B3B5A] font-medium' : 'text-[#667887]'}`}>
                              {pct}%
                            </span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
