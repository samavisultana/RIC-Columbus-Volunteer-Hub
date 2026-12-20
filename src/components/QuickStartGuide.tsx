import { Printer } from 'lucide-react';
import { KpiTargets } from '../types/ric';

interface QuickStartGuideProps {
  targets: KpiTargets;
}

export function QuickStartGuide({ targets }: QuickStartGuideProps) {
  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 no-print">
        <div>
          <p className="text-xs text-[#4E6070] mb-1">Staff Onboarding Handout · Print-Ready PDF</p>
          <h1 className="font-serif text-3xl font-medium text-[#152536]">
            1-Page Quick Start Sheet
          </h1>
        </div>
        <button
          type="button"
          onClick={() => window.print()}
          className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#1B3B5A] hover:bg-[#132B42] rounded-md cursor-pointer self-start sm:self-auto whitespace-nowrap"
        >
          <Printer className="w-3.5 h-3.5" /> Print / Save as 1-Page PDF
        </button>
      </div>

      {/* Single-page printable institutional sheet */}
      <article className="print-full bg-white border border-[#DCE3E8] rounded-lg p-6 sm:p-8 lg:p-10 max-w-4xl mx-auto space-y-6 print:p-4 print:space-y-4">
        {/* Sheet Header */}
        <header className="border-b border-[#DCE3E8] pb-4 flex flex-col sm:flex-row sm:items-end justify-between gap-2">
          <div>
            <p className="text-xs font-medium text-[#B84D0D] tracking-wide">
              Riverview International Center Columbus
            </p>
            <h2 className="font-serif text-2xl sm:text-3xl font-medium text-[#152536] mt-0.5">
              Volunteer Hub — Staff &amp; Lead Quick Start Guide
            </h2>
          </div>
          <p className="text-xs text-[#667887] font-mono tabular-nums shrink-0">
            FY {targets.reportingYear} Edition
          </p>
        </header>

        {/* Annual Targets at a Glance */}
        <section>
          <h3 className="text-xs font-semibold text-[#1B3B5A] uppercase tracking-wider mb-2.5">
            1. Our Annual KPI Targets (12-Month Cycle)
          </h3>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-center">
            <div className="p-2.5 bg-[#F7F9FB] border border-[#DCE3E8] rounded">
              <p className="font-mono text-lg font-medium text-[#152536] tabular-nums">
                {targets.totalHours.toLocaleString()} hrs
              </p>
              <p className="text-[11px] text-[#4E6070]">Total volunteer hours</p>
            </div>
            <div className="p-2.5 bg-[#F7F9FB] border border-[#DCE3E8] rounded">
              <p className="font-mono text-lg font-medium text-[#152536] tabular-nums">
                {targets.uniqueVolunteers}
              </p>
              <p className="text-[11px] text-[#4E6070]">Unique volunteers</p>
            </div>
            <div className="p-2.5 bg-[#F7F9FB] border border-[#DCE3E8] rounded">
              <p className="font-mono text-lg font-medium text-[#152536] tabular-nums">
                {targets.retainedTwoYears} / {targets.retainedThreeYears}
              </p>
              <p className="text-[11px] text-[#4E6070]">2-yr / 3-yr retained</p>
            </div>
            <div className="p-2.5 bg-[#F7F9FB] border border-[#DCE3E8] rounded">
              <p className="font-mono text-lg font-medium text-[#152536] tabular-nums">
                {targets.scheduledRegulars} · {targets.programLeads} · {targets.highCommitment120Hrs}
              </p>
              <p className="text-[11px] text-[#4E6070]">Sched. · Leads · 120+ hr</p>
            </div>
          </div>
        </section>

        {/* Role Responsibilities Table */}
        <section>
          <h3 className="text-xs font-semibold text-[#1B3B5A] uppercase tracking-wider mb-2.5">
            2. Roles &amp; Permissions (Click “Account” in the Top Bar to Sign In)
          </h3>
          <div className="border border-[#DCE3E8] rounded overflow-hidden">
            <table className="w-full text-xs">
              <thead>
                <tr className="bg-[#F7F9FB] border-b border-[#DCE3E8] text-left font-medium text-[#4E6070]">
                  <th className="py-2 px-3">Role</th>
                  <th className="py-2 px-3">Primary Access</th>
                  <th className="py-2 px-3">Contact Info (PII)</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE3E8]">
                <tr>
                  <td className="py-2 px-3 font-medium text-[#152536] whitespace-nowrap">Volunteer</td>
                  <td className="py-2 px-3 text-[#4E6070]">RSVP for open shifts, submit personal hours, view personal tenure toward 120 hrs.</td>
                  <td className="py-2 px-3 text-[#667887] whitespace-nowrap">Own profile only</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-medium text-[#152536] whitespace-nowrap">Program Lead</td>
                  <td className="py-2 px-3 text-[#4E6070]">Log &amp; verify attendance within assigned categories, view shifts, check KPI &amp; category reports.</td>
                  <td className="py-2 px-3 text-[#667887] whitespace-nowrap">Masked</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-medium text-[#152536] whitespace-nowrap">Coordinator</td>
                  <td className="py-2 px-3 text-[#4E6070]">Approve sign-ups, full Daily Log CRUD &amp; CSV import/export, manage shifts, grants &amp; surveys.</td>
                  <td className="py-2 px-3 text-[#1B3B5A] font-medium whitespace-nowrap">Full access</td>
                </tr>
                <tr>
                  <td className="py-2 px-3 font-medium text-[#152536] whitespace-nowrap">Admin (Director)</td>
                  <td className="py-2 px-3 text-[#4E6070]">Everything above plus assigning roles, Program Lead categories, KPI targets &amp; JSON backups.</td>
                  <td className="py-2 px-3 text-[#1B3B5A] font-medium whitespace-nowrap">Full access</td>
                </tr>
              </tbody>
            </table>
          </div>
        </section>

        {/* Two-column Operational How-To & Monthly Routine */}
        <section className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-1">
          <div>
            <h3 className="text-xs font-semibold text-[#1B3B5A] uppercase tracking-wider mb-2">
              3. Common Everyday Tasks
            </h3>
            <ul className="space-y-1.5 text-xs text-[#4E6070] leading-relaxed">
              <li><strong className="text-[#152536]">Approve a new volunteer:</strong> Open <em>Volunteers</em> → click <strong>Approve</strong> in the Pending Sign-Up Applications queue.</li>
              <li><strong className="text-[#152536]">Publish or edit a shift:</strong> Open <em>Shifts</em> → click <strong>New Shift</strong> or <strong>Edit</strong>. Updates show instantly on the public portal.</li>
              <li><strong className="text-[#152536]">Log or verify daily hours:</strong> Open <em>Daily Log Sheet</em> → click <strong>Log Entry</strong> or toggle <strong>Verify</strong> on pending rows.</li>
              <li><strong className="text-[#152536]">Import an existing spreadsheet:</strong> In <em>Daily Log Sheet</em>, click <strong>Import CSV</strong> with columns: Date, Volunteer, Category, Hours, Notes.</li>
              <li><strong className="text-[#152536]">Track grant deliverables:</strong> Open <em>KPI &amp; Grants</em> → view linked progress bars, in-kind match (${targets.volunteerHourValueRate.toFixed(2)}/hr), or click <strong>Add Grant</strong>.</li>
              <li><strong className="text-[#152536]">Assign a Program Lead:</strong> Open <em>Volunteers</em> to toggle Lead status, and <em>Access &amp; Targets</em> to set their login role &amp; categories.</li>
            </ul>
          </div>

          <div className="space-y-4">
            <div>
              <h3 className="text-xs font-semibold text-[#1B3B5A] uppercase tracking-wider mb-2">
                4. Monthly Staff Checklist
              </h3>
              <ul className="space-y-1.5 text-xs text-[#4E6070] leading-relaxed">
                <li>☐ Review &amp; approve pending sign-ups in <em>Volunteers</em>.</li>
                <li>☐ Verify all remaining <em>Pending Review</em> attendance entries.</li>
                <li>☐ Check upcoming report dates in <em>KPI &amp; Grants</em>.</li>
                <li>☐ Publish next month’s shifts in <em>Shifts</em>.</li>
                <li>☐ Export <em>Daily Log CSV</em> &amp; <em>Backup JSON</em> to RIC’s shared drive.</li>
              </ul>
            </div>

            <div className="p-3 bg-[#EDF2F7] border border-[#DCE3E8] rounded">
              <p className="text-xs font-medium text-[#152536] mb-1">Grant &amp; Board Reporting</p>
              <p className="text-[11px] text-[#4E6070] leading-relaxed">
                Use <strong>Export CSV</strong> or <strong>Print Summary</strong> on <em>KPI &amp; Grants</em> and <em>Reports</em> to produce funder-ready snapshots across all 22 categories, Y1/Y2/Y3 retention cohorts, and the 120-hour club.
              </p>
            </div>
          </div>
        </section>

        {/* Footer */}
        <footer className="border-t border-[#DCE3E8] pt-3 flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[11px] text-[#667887]">
          <span>Sign in with your verified Google account to sync changes to Cloud Firestore.</span>
          <span>Need access or a role change? Contact your RIC Admin / Director.</span>
        </footer>
      </article>
    </div>
  );
}
