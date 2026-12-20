import { useState } from 'react';
import { KpiTargets, OutcomeSurveySummary } from '../types/ric';
import { ComputedKpis } from '../utils/metrics';
import { Plus, X } from 'lucide-react';

interface OutcomeFrameworkProps {
  kpis: ComputedKpis;
  targets: KpiTargets;
  surveys: OutcomeSurveySummary[];
  canEditSurveys: boolean;
  onAddSurvey: (survey: Omit<OutcomeSurveySummary, 'id'>) => void;
}

export function OutcomeFramework({
  kpis,
  targets,
  surveys,
  canEditSurveys,
  onAddSurvey,
}: OutcomeFrameworkProps) {
  const [showSurveyModal, setShowSurveyModal] = useState(false);
  const [periodLabel, setPeriodLabel] = useState('FY 2026 Mid-Winter Pulse');
  const [responsesCount, setResponsesCount] = useState('42');
  const [belongingPct, setBelongingPct] = useState('92');
  const [culturalPct, setCulturalPct] = useState('95');
  const [isolationPct, setIsolationPct] = useState('86');
  const [leadershipPct, setLeadershipPct] = useState('90');
  const [quote, setQuote] = useState('');

  const latestSurvey = surveys[0];

  function handleSaveSurvey(e: React.FormEvent) {
    e.preventDefault();
    onAddSurvey({
      periodLabel: periodLabel.trim() || 'Volunteer Survey',
      dateCollected: new Date().toISOString().slice(0, 10),
      responsesCount: Math.max(1, Number(responsesCount) || 1),
      belongingPct: Math.min(100, Math.max(0, Number(belongingPct) || 0)),
      culturalAppreciationPct: Math.min(100, Math.max(0, Number(culturalPct) || 0)),
      reducedIsolationPct: Math.min(100, Math.max(0, Number(isolationPct) || 0)),
      leadershipSatisfactionPct: Math.min(100, Math.max(0, Number(leadershipPct) || 0)),
      qualitativeHighlight: quote.trim() || 'Verified volunteer reflection recorded.',
    });
    setQuote('');
    setShowSurveyModal(false);
  }

  const tiers = [
    {
      index: '01',
      title: 'Meaningful Engagement & Cultural Connection',
      goal: 'The RIC provides volunteers who want to help immigrants, refugees, and migrants a place to live this out in meaningful ways. Volunteers receive intrinsic rewards from helping others, belonging to an organization, contributing something of importance and value, and learning appreciation of people from different cultures — addressing loneliness, boredom, and disconnection.',
      metrics: [
        { label: 'Unique individuals attending ≥1 activity', actual: kpis.uniqueVolunteers, target: targets.uniqueVolunteers, unit: 'volunteers' },
        { label: 'Total volunteer hours in 12 months', actual: kpis.totalHours, target: targets.totalHours, unit: 'hours' },
      ],
      tool: 'Daily Volunteers Attendance Spreadsheet (integrated digitally in this portal) paired with the Annual Belonging & Cultural Appreciation Volunteer Survey.',
    },
    {
      index: '02',
      title: 'Sustained Retention & Deepening Investment',
      goal: 'Volunteers experience all Tier 1 intrinsic rewards while becoming more invested in the Riverview community and feeling even greater value in their ongoing relationships and contributions.',
      metrics: [
        { label: 'Serving at least once/year for 2 consecutive years', actual: kpis.retainedTwoYears, target: targets.retainedTwoYears, unit: 'volunteers' },
        { label: 'Serving at least once/year for 3 consecutive years', actual: kpis.retainedThreeYears, target: targets.retainedThreeYears, unit: 'volunteers' },
      ],
      tool: 'Multi-Year Longitudinal Attendance Records comparing active cohort participation across consecutive fiscal years plus annual retention check-ins.',
    },
    {
      index: '03',
      title: 'Leadership, Organization & Long-Term Commitment',
      goal: 'Providing a place for people to use their gifts of leadership, project management, and organization — advancing the mission of the RIC through becoming fully invested with a long-term commitment.',
      metrics: [
        { label: 'Volunteers on a scheduled weekly or monthly basis', actual: kpis.scheduledRegulars, target: targets.scheduledRegulars, unit: 'individuals' },
        { label: 'Individuals actively leading a program', actual: kpis.programLeads, target: targets.programLeads, unit: 'leads' },
        { label: 'Individuals volunteering 120+ hours per year', actual: kpis.highCommitment120Hrs, target: targets.highCommitment120Hrs, unit: 'individuals' },
      ],
      tool: 'Program Leadership Roster, Recurring Shift Commitment Logs, Individual Annual Hour Threshold Report (≥120 hrs), and post-year leadership reflection interviews.',
    },
  ];

  return (
    <div className="space-y-8">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#4E6070] mb-1">Grant-Ready Logic Model · FY {kpis.reportingYear}</p>
          <h1 className="font-serif text-3xl font-medium text-[#152536]">
            Program Outcome Framework
          </h1>
        </div>
        {canEditSurveys && (
          <button
            type="button"
            onClick={() => setShowSurveyModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1B3B5A] hover:bg-[#132B42] rounded-md cursor-pointer self-start sm:self-auto"
          >
            <Plus className="w-3.5 h-3.5" /> Record Survey Result
          </button>
        )}
      </div>

      {/* Framework Definitions Strip */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-6 p-6 bg-white border border-[#DCE3E8] rounded-lg">
        <div>
          <p className="text-xs font-medium text-[#1B3B5A] mb-1.5">Program Outcome Goal</p>
          <p className="text-xs leading-relaxed text-[#4E6070]">
            How the condition, behavior, knowledge, or attitude of the program target will change as a direct result of the program or project.
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-[#1B3B5A] mb-1.5">Performance Measurement</p>
          <p className="text-xs leading-relaxed text-[#4E6070]">
            Measures of what “actually happened” compared directly against the quantitative outcome goals set by Riverview International Center.
          </p>
        </div>
        <div>
          <p className="text-xs font-medium text-[#1B3B5A] mb-1.5">Outcome Measurement</p>
          <p className="text-xs leading-relaxed text-[#4E6070]">
            The specific method, attendance spreadsheet, cohort ledger, or survey tool used to verify outcome achievement for leadership and funders.
          </p>
        </div>
      </div>

      {/* 3-Tier Editorial Matrix */}
      <div className="space-y-6">
        {tiers.map((tier) => (
          <section key={tier.index} className="bg-white border border-[#DCE3E8] rounded-lg overflow-hidden">
            <div className="px-6 py-4 border-b border-[#DCE3E8] bg-[#F7F9FB]">
              <p className="text-xs text-[#667887] font-mono">Tier {tier.index}</p>
              <h2 className="font-serif text-xl font-medium text-[#152536] mt-0.5">{tier.title}</h2>
            </div>

            <div className="grid grid-cols-1 lg:grid-cols-12 divide-y lg:divide-y-0 lg:divide-x divide-[#DCE3E8]">
              <div className="lg:col-span-4 p-6">
                <p className="text-xs font-medium text-[#4E6070] mb-2">Program Outcome Goal</p>
                <p className="text-sm leading-relaxed text-[#152536]">{tier.goal}</p>
              </div>

              <div className="lg:col-span-5 p-6 space-y-5">
                <p className="text-xs font-medium text-[#4E6070]">Performance Measurement (Actual vs. Goal)</p>
                {tier.metrics.map((m) => {
                  const pct = m.target > 0 ? Math.min(100, Math.round((m.actual / m.target) * 100)) : 0;
                  const met = m.actual >= m.target;
                  return (
                    <div key={m.label}>
                      <div className="flex items-baseline justify-between gap-2 mb-1.5">
                        <span className="text-sm text-[#152536]">{m.label}</span>
                        <span className="font-mono text-xs tabular-nums text-[#152536] shrink-0">
                          {m.actual} / {m.target} {m.unit}
                        </span>
                      </div>
                      <div className="h-2.5 bg-[#EFF3F6] rounded-sm overflow-hidden">
                        <div
                          className="h-full"
                          style={{ width: `${pct}%`, backgroundColor: met ? '#1B3B5A' : '#E06D1F' }}
                        />
                      </div>
                      <p className="text-xs text-[#667887] font-mono tabular-nums mt-1">
                        {pct}% of target {met ? '· Achieved' : ''}
                      </p>
                    </div>
                  );
                })}
              </div>

              <div className="lg:col-span-3 p-6">
                <p className="text-xs font-medium text-[#4E6070] mb-2">Outcome Measurement Tool</p>
                <p className="text-sm leading-relaxed text-[#4E6070]">{tier.tool}</p>
              </div>
            </div>
          </section>
        ))}
      </div>

      {/* Survey Verification Log */}
      <section className="bg-white border border-[#DCE3E8] rounded-lg p-6">
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 mb-5">
          <div>
            <h2 className="font-serif text-xl font-medium text-[#152536]">
              Verified Survey Outcome Results
            </h2>
            <p className="text-xs text-[#667887] mt-0.5">
              Qualitative and attitudinal verification documenting reduced isolation, belonging, and cultural appreciation.
            </p>
          </div>
          {latestSurvey && (
            <span className="text-xs text-[#4E6070] font-mono tabular-nums">
              Latest: n = {latestSurvey.responsesCount} responses ({latestSurvey.dateCollected})
            </span>
          )}
        </div>

        <div className="space-y-6">
          {surveys.map((srv) => (
            <div key={srv.id} className="pt-5 first:pt-0 border-t first:border-t-0 border-[#DCE3E8]">
              <div className="flex flex-wrap items-baseline justify-between gap-2 mb-3">
                <p className="text-sm font-medium text-[#152536]">
                  {srv.periodLabel}
                  <span className="text-[#667887] font-normal"> · Collected {srv.dateCollected} · {srv.responsesCount} responses</span>
                </p>
              </div>
              <div className="grid grid-cols-2 lg:grid-cols-4 gap-5 mb-4">
                {[
                  { label: 'Stronger Belonging', val: srv.belongingPct },
                  { label: 'Cultural Appreciation', val: srv.culturalAppreciationPct },
                  { label: 'Reduced Isolation', val: srv.reducedIsolationPct },
                  { label: 'Meaningful Leadership', val: srv.leadershipSatisfactionPct },
                ].map((stat) => (
                  <div key={stat.label}>
                    <div className="flex items-baseline justify-between text-xs mb-1">
                      <span className="text-[#4E6070]">{stat.label}</span>
                      <span className="font-mono font-medium tabular-nums text-[#152536]">{stat.val}%</span>
                    </div>
                    <div className="h-2 bg-[#EFF3F6] rounded-sm overflow-hidden">
                      <div className="h-full bg-[#1B3B5A]" style={{ width: `${stat.val}%` }} />
                    </div>
                  </div>
                ))}
              </div>
              <blockquote className="font-serif italic text-sm text-[#4E6070] max-w-3xl">
                {srv.qualitativeHighlight}
              </blockquote>
            </div>
          ))}
        </div>
      </section>

      {showSurveyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#152536]/45 backdrop-blur-[1px]" role="dialog" aria-modal="true">
          <div className="w-full max-w-lg bg-white border border-[#DCE3E8] rounded-lg overflow-hidden shadow-lg">
            <div className="px-6 py-4 border-b border-[#DCE3E8] flex items-center justify-between">
              <h3 className="font-serif text-lg font-medium text-[#152536]">Record Volunteer Survey Summary</h3>
              <button type="button" onClick={() => setShowSurveyModal(false)} className="p-1 text-[#4E6070] hover:text-[#152536] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveSurvey} className="p-6 space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#152536] mb-1">Survey Period Label</label>
                  <input required value={periodLabel} onChange={(e) => setPeriodLabel(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#152536] mb-1">Total Responses (n)</label>
                  <input type="number" min="1" required value={responsesCount} onChange={(e) => setResponsesCount(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md font-mono tabular-nums" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#152536] mb-1">Stronger Belonging (%)</label>
                  <input type="number" min="0" max="100" value={belongingPct} onChange={(e) => setBelongingPct(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md font-mono tabular-nums" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#152536] mb-1">Cultural Appreciation (%)</label>
                  <input type="number" min="0" max="100" value={culturalPct} onChange={(e) => setCulturalPct(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md font-mono tabular-nums" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#152536] mb-1">Reduced Isolation (%)</label>
                  <input type="number" min="0" max="100" value={isolationPct} onChange={(e) => setIsolationPct(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md font-mono tabular-nums" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#152536] mb-1">Leadership Satisfaction (%)</label>
                  <input type="number" min="0" max="100" value={leadershipPct} onChange={(e) => setLeadershipPct(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md font-mono tabular-nums" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#152536] mb-1">Representative Volunteer Quote</label>
                <textarea rows={2} value={quote} onChange={(e) => setQuote(e.target.value)} placeholder="Direct feedback from a participant..." className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowSurveyModal(false)} className="px-4 py-2 text-xs font-medium border border-[#DCE3E8] rounded-md cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 text-xs font-medium text-white bg-[#1B3B5A] hover:bg-[#132B42] rounded-md cursor-pointer">
                  Save Survey Summary
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
