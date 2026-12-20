import { useMemo, useState } from 'react';
import { Search, Download, Check, X, Lock } from 'lucide-react';
import {
  ScheduleCommitment,
  VolunteerCategory,
  VolunteerRecord,
  maskEmail,
  maskPhone,
} from '../types/ric';
import { exportVolunteersCsv } from '../utils/csv';

interface VolunteersAndQueueProps {
  volunteers: VolunteerRecord[];
  volunteerHoursMap: Map<string, number>;
  canViewPii: boolean;
  canApproveSignUps: boolean;
  canEditDirectory: boolean;
  managedCategories?: VolunteerCategory[];
  onApproveSignUp: (id: string) => void;
  onDeclineSignUp: (id: string) => void;
  onUpdateVolunteer: (id: string, patch: Partial<VolunteerRecord>) => void;
}

export function VolunteersAndQueue({
  volunteers,
  volunteerHoursMap,
  canViewPii,
  canApproveSignUps,
  canEditDirectory,
  managedCategories,
  onApproveSignUp,
  onDeclineSignUp,
  onUpdateVolunteer,
}: VolunteersAndQueueProps) {
  const [search, setSearch] = useState('');
  const [filterMode, setFilterMode] = useState<'all' | 'leads' | 'scheduled' | '3yr'>('all');

  const pendingSignUps = volunteers.filter((v) => v.status === 'Pending');
  const activeVolunteers = useMemo(() => {
    const q = search.trim().toLowerCase();
    return volunteers
      .filter((v) => {
        if (v.status !== 'Active') return false;
        if (managedCategories && managedCategories.length > 0 && !canViewPii) {
          const overlaps = v.preferredCategories.some((c) => managedCategories.includes(c));
          if (!overlaps) return false;
        }
        if (filterMode === 'leads' && !v.isProgramLead) return false;
        if (filterMode === 'scheduled' && v.scheduleCommitment === 'Drop-in / Flexible') return false;
        if (filterMode === '3yr' && v.activeYears.length < 3) return false;
        if (q) {
          const haystack = `${v.fullName} ${v.preferredCategories.join(' ')} ${v.languages} ${v.scheduleCommitment}`.toLowerCase();
          if (!haystack.includes(q)) return false;
        }
        return true;
      })
      .sort((a, b) => (volunteerHoursMap.get(b.id) ?? 0) - (volunteerHoursMap.get(a.id) ?? 0));
  }, [volunteers, search, filterMode, volunteerHoursMap, managedCategories, canViewPii]);

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#4E6070] mb-1">
            Community Directory · {canViewPii ? 'Full Contact Access' : 'Masked PII (Role-Restricted)'}
          </p>
          <h1 className="font-serif text-3xl font-medium text-[#152536]">
            Volunteers &amp; Sign-Up Queue
          </h1>
        </div>
        <button
          type="button"
          onClick={() => exportVolunteersCsv(activeVolunteers, canViewPii)}
          className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#152536] bg-white border border-[#DCE3E8] hover:bg-[#EFF3F6] rounded-md cursor-pointer self-start md:self-auto"
        >
          <Download className="w-3.5 h-3.5" /> Export Roster CSV
        </button>
      </div>

      {/* Pending Sign-Ups Queue */}
      {canApproveSignUps && (
        <section className="bg-white border border-[#DCE3E8] rounded-lg overflow-hidden">
          <div className="px-6 py-4 border-b border-[#DCE3E8] flex items-center justify-between">
            <div>
              <h2 className="font-serif text-xl font-medium text-[#152536]">
                Pending Sign-Up Applications ({pendingSignUps.length})
              </h2>
              <p className="text-xs text-[#667887] mt-0.5">
                New applications submitted via the public Volunteer Sign-Up Portal.
              </p>
            </div>
          </div>

          {pendingSignUps.length === 0 ? (
            <p className="p-6 text-sm text-[#4E6070]">
              All volunteer sign-ups have been reviewed. New submissions from the public portal will appear here immediately.
            </p>
          ) : (
            <div className="divide-y divide-[#DCE3E8]">
              {pendingSignUps.map((app) => (
                <div key={app.id} className="p-6 flex flex-col lg:flex-row lg:items-start justify-between gap-4">
                  <div className="space-y-1.5 max-w-2xl">
                    <p className="text-sm font-medium text-[#152536]">
                      {app.fullName}
                      <span className="text-[#667887] font-normal"> · Applied {app.joinDate} · {app.scheduleCommitment}</span>
                      {app.leadershipInterest && (
                        <span className="text-[#1B3B5A] font-medium"> · Leadership Interest</span>
                      )}
                    </p>
                    <p className="text-xs text-[#4E6070]">
                      {canViewPii ? `${app.email} · ${app.phone}` : `${maskEmail(app.email)} · ${maskPhone(app.phone)}`} · Languages: {app.languages}
                    </p>
                    <p className="text-xs text-[#4E6070]">
                      Categories: {app.preferredCategories.join(', ')}
                    </p>
                    <p className="text-xs text-[#667887]">Availability: {app.availabilityNotes}</p>
                    {app.motivation && (
                      <p className="text-xs italic text-[#4E6070] pt-1">“{app.motivation}”</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => onApproveSignUp(app.id)}
                      className="inline-flex items-center gap-1 px-3.5 py-2 text-xs font-medium text-white bg-[#1B3B5A] hover:bg-[#132B42] rounded-md cursor-pointer"
                    >
                      <Check className="w-3.5 h-3.5" /> Approve
                    </button>
                    <button
                      type="button"
                      onClick={() => onDeclineSignUp(app.id)}
                      className="inline-flex items-center gap-1 px-3 py-2 text-xs font-medium text-[#4E6070] border border-[#DCE3E8] hover:text-[#A62626] hover:border-[#A62626]/40 rounded-md cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" /> Archive
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </section>
      )}

      {/* Privacy Notice for Non-PII Roles */}
      {!canViewPii && (
        <div className="px-4 py-3 bg-[#EFF3F6] border border-[#DCE3E8] rounded-md flex items-center gap-2.5 text-xs text-[#4E6070]">
          <Lock className="w-3.5 h-3.5 text-[#1B3B5A] shrink-0" />
          <span>
            Email addresses and phone numbers are masked under your current role. Full contact details are visible only to Coordinators and Admins.
          </span>
        </div>
      )}

      {/* Active Roster */}
      <section className="space-y-4">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="relative flex-1 max-w-md">
            <Search className="w-4 h-4 text-[#667887] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search volunteers, categories, or languages..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-white border border-[#DCE3E8] rounded-md focus:outline-none focus:border-[#1B3B5A]"
            />
          </div>
          <div className="inline-flex items-center gap-1 p-1 bg-[#EFF3F6] border border-[#DCE3E8] rounded-md self-start sm:self-auto">
            {[
              { id: 'all', label: 'All' },
              { id: 'leads', label: 'Program Leads' },
              { id: 'scheduled', label: 'Scheduled' },
              { id: '3yr', label: '3+ Years' },
            ].map((btn) => (
              <button
                key={btn.id}
                type="button"
                onClick={() => setFilterMode(btn.id as typeof filterMode)}
                className={`px-3 py-1 text-xs font-medium rounded cursor-pointer whitespace-nowrap ${
                  filterMode === btn.id ? 'bg-white text-[#152536] shadow-xs' : 'text-[#4E6070]'
                }`}
              >
                {btn.label}
              </button>
            ))}
          </div>
        </div>

        <div className="bg-white border border-[#DCE3E8] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#DCE3E8] bg-[#F7F9FB] text-left text-xs font-medium text-[#4E6070]">
                  <th className="py-2.5 px-5">Volunteer</th>
                  <th className="py-2.5 px-4">Contact</th>
                  <th className="py-2.5 px-4">Categories</th>
                  <th className="py-2.5 px-4 text-right">Tenure</th>
                  <th className="py-2.5 px-4 text-right">2026 Hrs</th>
                  <th className="py-2.5 px-4">Schedule</th>
                  <th className="py-2.5 px-5">Lead</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE3E8]">
                {activeVolunteers.slice(0, 60).map((vol) => {
                  const hrs = volunteerHoursMap.get(vol.id) ?? 0;
                  return (
                    <tr key={vol.id} className="hover:bg-[#F7F9FB]">
                      <td className="py-2.5 px-5 whitespace-nowrap">
                        <p className="font-medium text-[#152536]">{vol.fullName}</p>
                        <p className="text-xs text-[#667887]">{vol.languages}</p>
                      </td>
                      <td className="py-2.5 px-4 text-xs text-[#4E6070] whitespace-nowrap">
                        <p>{canViewPii ? vol.email : maskEmail(vol.email)}</p>
                        <p className="text-[#667887] font-mono tabular-nums">{canViewPii ? vol.phone : maskPhone(vol.phone)}</p>
                      </td>
                      <td className="py-2.5 px-4 text-xs text-[#4E6070] max-w-[200px] truncate">
                        {vol.preferredCategories.join(', ')}
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums whitespace-nowrap">
                        {vol.activeYears.length} yr
                      </td>
                      <td className="py-2.5 px-4 text-right font-mono text-xs font-medium tabular-nums whitespace-nowrap">
                        {hrs.toFixed(1)}
                      </td>
                      <td className="py-2.5 px-4 whitespace-nowrap">
                        {canEditDirectory ? (
                          <select
                            aria-label={`Schedule commitment for ${vol.fullName}`}
                            value={vol.scheduleCommitment}
                            onChange={(e) =>
                              onUpdateVolunteer(vol.id, {
                                scheduleCommitment: e.target.value as ScheduleCommitment,
                              })
                            }
                            className="text-xs bg-transparent border border-[#DCE3E8] rounded px-2 py-1 cursor-pointer"
                          >
                            <option value="Drop-in / Flexible">Drop-in / Flexible</option>
                            <option value="Monthly Scheduled">Monthly Scheduled</option>
                            <option value="Weekly Scheduled">Weekly Scheduled</option>
                          </select>
                        ) : (
                          <span className="text-xs text-[#4E6070]">{vol.scheduleCommitment}</span>
                        )}
                      </td>
                      <td className="py-2.5 px-5 whitespace-nowrap">
                        {canEditDirectory ? (
                          <button
                            type="button"
                            onClick={() =>
                              onUpdateVolunteer(vol.id, {
                                isProgramLead: !vol.isProgramLead,
                                ledCategories: !vol.isProgramLead ? vol.preferredCategories.slice(0, 1) : [],
                              })
                            }
                            className={`text-xs font-medium cursor-pointer ${
                              vol.isProgramLead ? 'text-[#1B3B5A]' : 'text-[#667887] hover:text-[#152536]'
                            }`}
                          >
                            {vol.isProgramLead ? 'Program Lead' : 'Assign Lead'}
                          </button>
                        ) : (
                          <span className={`text-xs ${vol.isProgramLead ? 'text-[#1B3B5A] font-medium' : 'text-[#667887]'}`}>
                            {vol.isProgramLead ? 'Yes' : '—'}
                          </span>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
          {activeVolunteers.length > 60 && (
            <div className="px-5 py-2.5 bg-[#F7F9FB] border-t border-[#DCE3E8] text-xs text-[#667887]">
              Showing top 60 of {activeVolunteers.length} volunteers sorted by hours. Use search or Export Roster CSV for all records.
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
