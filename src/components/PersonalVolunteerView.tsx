import { useState } from 'react';
import { Calendar, Plus } from 'lucide-react';
import {
  AttendanceEntry,
  StaffAccount,
  UpcomingShift,
  VOLUNTEER_CATEGORIES,
  VolunteerCategory,
  VolunteerRecord,
} from '../types/ric';

interface PersonalVolunteerViewProps {
  account: StaffAccount;
  volunteer?: VolunteerRecord;
  entries: AttendanceEntry[];
  shifts: UpcomingShift[];
  reportingYear: number;
  onLogPersonalHours: (entry: Omit<AttendanceEntry, 'id' | 'status' | 'loggedBy'>) => void;
  onToggleRsvp: (shiftId: string) => void;
}

export function PersonalVolunteerView({
  account,
  volunteer,
  entries,
  shifts,
  reportingYear,
  onLogPersonalHours,
  onToggleRsvp,
}: PersonalVolunteerViewProps) {
  const myId = volunteer?.id ?? account.id;
  const myName = volunteer?.fullName ?? account.name;
  const myEntries = entries.filter((e) => e.volunteerId === myId || e.volunteerName === myName);
  const myHoursYear = myEntries
    .filter((e) => e.date.startsWith(`${reportingYear}-`))
    .reduce((sum, e) => sum + e.hours, 0);

  const [date, setDate] = useState('2026-12-20');
  const [category, setCategory] = useState<VolunteerCategory>(
    volunteer?.preferredCategories[0] ?? 'General Help'
  );
  const [hours, setHours] = useState('2');
  const [notes, setNotes] = useState('');

  const myShifts = shifts.filter((s) => s.rsvpVolunteerIds.includes(myId));
  const yearsCount = volunteer?.activeYears.length ?? 1;
  const hrsPct = Math.min(100, Math.round((myHoursYear / 120) * 100));

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    const parsed = parseFloat(hours);
    if (Number.isNaN(parsed) || parsed <= 0 || parsed > 24) return;
    onLogPersonalHours({
      date,
      volunteerId: myId,
      volunteerName: myName,
      category,
      hours: Math.round(parsed * 4) / 4,
      notes: notes.trim() || `Self-logged ${category} shift`,
    });
    setNotes('');
    setHours('2');
  }

  return (
    <div className="space-y-8">
      <div>
        <p className="text-xs text-[#4E6070] mb-1">Personal Volunteer Record · {reportingYear}</p>
        <h1 className="font-serif text-3xl font-medium text-[#152536]">
          Welcome back, {myName}
        </h1>
        <p className="text-sm text-[#4E6070] mt-1">
          Track your own hours, RSVP for upcoming shifts, and watch your tenure milestones grow. Private staff KPIs and other volunteers’ contact details are restricted to staff roles.
        </p>
      </div>

      {/* Personal Milestone Summary */}
      <div className="grid grid-cols-1 sm:grid-cols-3 gap-6">
        <div className="p-5 bg-white border border-[#DCE3E8] rounded-lg">
          <p className="text-xs text-[#4E6070] mb-1">Your {reportingYear} Hours</p>
          <p className="font-mono text-3xl font-medium text-[#152536] tabular-nums">
            {myHoursYear.toFixed(1)}
          </p>
          <div className="mt-3">
            <div className="flex items-center justify-between text-xs text-[#667887] mb-1">
              <span>120-hr Steward Milestone</span>
              <span className="font-mono tabular-nums">{hrsPct}%</span>
            </div>
            <div className="h-2 bg-[#EFF3F6] rounded-sm overflow-hidden">
              <div className="h-full bg-[#1B3B5A]" style={{ width: `${hrsPct}%` }} />
            </div>
          </div>
        </div>

        <div className="p-5 bg-white border border-[#DCE3E8] rounded-lg">
          <p className="text-xs text-[#4E6070] mb-1">Retention Tenure</p>
          <p className="font-mono text-3xl font-medium text-[#152536] tabular-nums">
            {yearsCount} {yearsCount === 1 ? 'yr' : 'yrs'}
          </p>
          <p className="text-xs text-[#667887] mt-3">
            Active years: {(volunteer?.activeYears ?? [reportingYear]).join(', ')}
          </p>
        </div>

        <div className="p-5 bg-white border border-[#DCE3E8] rounded-lg">
          <p className="text-xs text-[#4E6070] mb-1">Schedule Commitment</p>
          <p className="font-serif text-xl font-medium text-[#152536] mt-1">
            {volunteer?.scheduleCommitment ?? 'Drop-in / Flexible'}
          </p>
          <p className="text-xs text-[#667887] mt-2">
            {myShifts.length} upcoming RSVP{myShifts.length === 1 ? '' : 's'}
          </p>
        </div>
      </div>

      {/* Log Hours + Shifts */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8">
        <div className="lg:col-span-5 bg-white border border-[#DCE3E8] rounded-lg p-6">
          <h2 className="font-serif text-xl font-medium text-[#152536] mb-1">Log Personal Hours</h2>
          <p className="text-xs text-[#4E6070] mb-5">
            Submitted entries enter as Pending Review until verified by a Coordinator or Program Lead.
          </p>
          <form onSubmit={handleAdd} className="space-y-4">
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-[#152536] mb-1">Date</label>
                <input
                  type="date"
                  required
                  value={date}
                  onChange={(e) => setDate(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md font-mono tabular-nums"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-[#152536] mb-1">Hours</label>
                <input
                  type="number"
                  step="0.25"
                  min="0.25"
                  max="24"
                  required
                  value={hours}
                  onChange={(e) => setHours(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md font-mono tabular-nums"
                />
              </div>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#152536] mb-1">Category</label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as VolunteerCategory)}
                className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md"
              >
                {VOLUNTEER_CATEGORIES.map((c) => (
                  <option key={c} value={c}>{c}</option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-medium text-[#152536] mb-1">Notes</label>
              <textarea
                rows={2}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Brief reflection or activity summary"
                className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md"
              />
            </div>
            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 px-4 py-2 text-sm font-medium text-white bg-[#1B3B5A] hover:bg-[#132B42] rounded-md cursor-pointer"
            >
              <Plus className="w-4 h-4" /> Submit Hours
            </button>
          </form>
        </div>

        <div className="lg:col-span-7 bg-white border border-[#DCE3E8] rounded-lg p-6">
          <h2 className="font-serif text-xl font-medium text-[#152536] mb-4">Your Recent Activity Log</h2>
          {myEntries.length === 0 ? (
            <p className="text-sm text-[#4E6070] py-6">No hours logged yet. Submit your first session using the form.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-sm">
                <thead>
                  <tr className="border-b border-[#DCE3E8] text-left text-xs font-medium text-[#4E6070]">
                    <th className="py-2.5 pr-4">Date</th>
                    <th className="py-2.5 pr-4">Category</th>
                    <th className="py-2.5 pr-4 text-right">Hours</th>
                    <th className="py-2.5">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#DCE3E8]">
                  {myEntries.slice(0, 10).map((entry) => (
                    <tr key={entry.id} className="hover:bg-[#F7F9FB]">
                      <td className="py-2.5 pr-4 font-mono text-xs tabular-nums whitespace-nowrap">{entry.date}</td>
                      <td className="py-2.5 pr-4 text-[#152536]">{entry.category}</td>
                      <td className="py-2.5 pr-4 text-right font-mono tabular-nums">{entry.hours.toFixed(1)}</td>
                      <td className={`py-2.5 text-xs ${entry.status === 'Verified' ? 'text-[#1B3B5A]' : 'text-[#9A6008]'}`}>
                        {entry.status}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}

          <div className="mt-8 pt-6 border-t border-[#DCE3E8]">
            <h3 className="font-serif text-lg font-medium text-[#152536] mb-3">Open Shifts</h3>
            <div className="space-y-2.5">
              {shifts.slice(0, 4).map((shift) => {
                const isRsvped = shift.rsvpVolunteerIds.includes(myId);
                return (
                  <div key={shift.id} className="flex items-center justify-between gap-4 py-2 border-b border-[#DCE3E8] last:border-b-0">
                    <div className="min-w-0">
                      <p className="text-sm font-medium text-[#152536] truncate">{shift.title}</p>
                      <p className="text-xs text-[#667887] flex items-center gap-1.5">
                        <Calendar className="w-3 h-3" /> {shift.date} · {shift.timeRange}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() => onToggleRsvp(shift.id)}
                      className={`px-3 py-1.5 text-xs font-medium rounded-md shrink-0 cursor-pointer ${
                        isRsvped
                          ? 'bg-[#EDF2F7] text-[#1B3B5A] border border-[#1B3B5A]/30'
                          : 'border border-[#DCE3E8] hover:bg-[#EFF3F6]'
                      }`}
                    >
                      {isRsvped ? 'Confirmed' : 'RSVP'}
                    </button>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
