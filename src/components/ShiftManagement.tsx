import { useMemo, useState } from 'react';
import { Plus, Pencil, Trash2, Download, X, Calendar, MapPin, Clock, Search } from 'lucide-react';
import {
  UpcomingShift,
  VOLUNTEER_CATEGORIES,
  VolunteerCategory,
  VolunteerRecord,
} from '../types/ric';
import { downloadCsvFile } from '../utils/csv';

interface ShiftManagementProps {
  shifts: UpcomingShift[];
  volunteers: VolunteerRecord[];
  canManageShifts: boolean;
  onCreateShift: (shift: Omit<UpcomingShift, 'id' | 'rsvpVolunteerIds'>) => void;
  onUpdateShift: (shiftId: string, shift: Omit<UpcomingShift, 'id' | 'rsvpVolunteerIds'>) => void;
  onDeleteShift: (shiftId: string) => void;
}

const EMPTY_FORM = {
  title: '',
  category: 'Food Distribution' as VolunteerCategory,
  date: '2027-01-16',
  timeRange: '9:00 AM – 11:30 AM',
  location: 'Riverview International Center, West Broad St',
  leadName: '',
  spotsTotal: '10',
  description: '',
};

export function ShiftManagement({
  shifts,
  volunteers,
  canManageShifts,
  onCreateShift,
  onUpdateShift,
  onDeleteShift,
}: ShiftManagementProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [showModal, setShowModal] = useState(false);
  const [editingShiftId, setEditingShiftId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [form, setForm] = useState(EMPTY_FORM);
  const [formError, setFormError] = useState<string | null>(null);

  const leadSuggestions = useMemo(() => {
    return volunteers
      .filter((v) => v.status === 'Active' && v.isProgramLead)
      .map((v) => v.fullName);
  }, [volunteers]);

  const filteredShifts = useMemo(() => {
    const q = search.trim().toLowerCase();
    return shifts
      .filter((s) => {
        if (categoryFilter !== 'ALL' && s.category !== categoryFilter) return false;
        if (q && !`${s.title} ${s.category} ${s.location} ${s.leadName} ${s.description}`.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => a.date.localeCompare(b.date));
  }, [shifts, search, categoryFilter]);

  const totalSpots = shifts.reduce((acc, s) => acc + s.spotsTotal, 0);
  const totalRsvps = shifts.reduce((acc, s) => acc + s.rsvpVolunteerIds.length, 0);
  const openSpots = Math.max(0, totalSpots - totalRsvps);

  function openNew() {
    setEditingShiftId(null);
    setForm({
      ...EMPTY_FORM,
      leadName: leadSuggestions[0] ?? '',
    });
    setFormError(null);
    setShowModal(true);
  }

  function openEdit(shift: UpcomingShift) {
    setEditingShiftId(shift.id);
    setForm({
      title: shift.title,
      category: shift.category,
      date: shift.date,
      timeRange: shift.timeRange,
      location: shift.location,
      leadName: shift.leadName,
      spotsTotal: String(shift.spotsTotal),
      description: shift.description,
    });
    setFormError(null);
    setShowModal(true);
  }

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    setFormError(null);
    const spotsNum = Math.round(Number(form.spotsTotal));
    if (!form.title.trim()) {
      setFormError('Please enter a shift title.');
      return;
    }
    if (!Number.isFinite(spotsNum) || spotsNum < 1 || spotsNum > 500) {
      setFormError('Capacity must be between 1 and 500 spots.');
      return;
    }

    const payload: Omit<UpcomingShift, 'id' | 'rsvpVolunteerIds'> = {
      title: form.title.trim(),
      category: form.category,
      date: form.date,
      timeRange: form.timeRange.trim() || 'TBD',
      location: form.location.trim() || 'Riverview International Center',
      leadName: form.leadName.trim() || 'Coordinator',
      spotsTotal: spotsNum,
      description: form.description.trim() || `${form.category} volunteer shift at RIC Columbus.`,
    };

    if (editingShiftId) {
      onUpdateShift(editingShiftId, payload);
    } else {
      onCreateShift(payload);
    }
    setShowModal(false);
    setEditingShiftId(null);
  }

  function handleExportCsv() {
    downloadCsvFile(
      'ric-upcoming-shifts.csv',
      ['Date', 'Title', 'Category', 'Time', 'Location', 'Program Lead', 'Total Spots', 'RSVPs', 'Open Spots', 'Description'],
      filteredShifts.map((s) => [
        s.date,
        s.title,
        s.category,
        s.timeRange,
        s.location,
        s.leadName,
        s.spotsTotal,
        s.rsvpVolunteerIds.length,
        Math.max(0, s.spotsTotal - s.rsvpVolunteerIds.length),
        s.description,
      ])
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#4E6070] mb-1">
            Public Schedule &amp; Capacity · {canManageShifts ? 'Coordinator / Admin Editing' : 'View Only'}
          </p>
          <h1 className="font-serif text-3xl font-medium text-[#152536]">
            Shift Management
          </h1>
          <p className="text-sm text-[#4E6070] mt-1">
            Shifts published here appear immediately on the public Volunteer Sign-Up Portal and personal volunteer dashboards.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#152536] bg-white border border-[#DCE3E8] hover:bg-[#EFF3F6] rounded-md cursor-pointer whitespace-nowrap"
          >
            <Download className="w-3.5 h-3.5" /> Export CSV
          </button>
          {canManageShifts && (
            <button
              type="button"
              onClick={openNew}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#B84D0D] hover:bg-[#9A3F0A] rounded-md cursor-pointer whitespace-nowrap"
            >
              <Plus className="w-3.5 h-3.5" /> New Shift
            </button>
          )}
        </div>
      </div>

      {/* Summary Strip */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-5">
        <div className="p-5 bg-white border border-[#DCE3E8] rounded-lg">
          <p className="text-xs text-[#4E6070] mb-1">Scheduled Shifts</p>
          <p className="font-mono text-2xl font-medium text-[#152536] tabular-nums">{shifts.length}</p>
        </div>
        <div className="p-5 bg-white border border-[#DCE3E8] rounded-lg">
          <p className="text-xs text-[#4E6070] mb-1">Total Volunteer Spots</p>
          <p className="font-mono text-2xl font-medium text-[#152536] tabular-nums">{totalSpots}</p>
        </div>
        <div className="p-5 bg-white border border-[#DCE3E8] rounded-lg">
          <p className="text-xs text-[#4E6070] mb-1">Confirmed RSVPs</p>
          <p className="font-mono text-2xl font-medium text-[#1B3B5A] tabular-nums">{totalRsvps}</p>
        </div>
        <div className="p-5 bg-white border border-[#DCE3E8] rounded-lg">
          <p className="text-xs text-[#4E6070] mb-1">Open Spots Remaining</p>
          <p className="font-mono text-2xl font-medium text-[#B84D0D] tabular-nums">{openSpots}</p>
        </div>
      </div>

      {/* Search & Filter */}
      <div className="p-4 bg-white border border-[#DCE3E8] rounded-lg flex flex-col sm:flex-row items-stretch sm:items-center gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-[#667887] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search shift title, lead, location, or description..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-[#F7F9FB] border border-[#DCE3E8] rounded-md focus:outline-none focus:border-[#1B3B5A]"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-3 py-2 text-xs bg-[#F7F9FB] border border-[#DCE3E8] rounded-md"
        >
          <option value="ALL">All Categories</option>
          {VOLUNTEER_CATEGORIES.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
      </div>

      {/* Shifts List */}
      {filteredShifts.length === 0 ? (
        <div className="p-10 bg-white border border-[#DCE3E8] rounded-lg text-center space-y-3">
          <p className="font-serif text-lg text-[#152536]">No shifts scheduled yet</p>
          <p className="text-xs text-[#4E6070] max-w-md mx-auto">
            Create an upcoming opportunity so volunteers can RSVP directly from the public Volunteer Sign-Up Portal.
          </p>
          {canManageShifts && (
            <button
              type="button"
              onClick={openNew}
              className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#B84D0D] hover:bg-[#9A3F0A] rounded-md cursor-pointer"
            >
              <Plus className="w-3.5 h-3.5" /> Create First Shift
            </button>
          )}
        </div>
      ) : (
        <div className="bg-white border border-[#DCE3E8] rounded-lg overflow-hidden">
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-[#DCE3E8] bg-[#F7F9FB] text-left text-xs font-medium text-[#4E6070]">
                  <th className="py-3 px-5">Shift &amp; Details</th>
                  <th className="py-3 px-4">Date &amp; Time</th>
                  <th className="py-3 px-4">Location &amp; Lead</th>
                  <th className="py-3 px-4 min-w-[160px]">Capacity</th>
                  {canManageShifts && <th className="py-3 px-5 text-right">Actions</th>}
                </tr>
              </thead>
              <tbody className="divide-y divide-[#DCE3E8]">
                {filteredShifts.map((shift) => {
                  const filled = shift.rsvpVolunteerIds.length;
                  const pct = shift.spotsTotal > 0 ? Math.min(100, Math.round((filled / shift.spotsTotal) * 100)) : 0;
                  const isConfirming = confirmDeleteId === shift.id;

                  return (
                    <tr key={shift.id} className="hover:bg-[#F7F9FB] align-top">
                      <td className="py-4 px-5 max-w-sm">
                        <p className="text-xs text-[#667887] mb-0.5">{shift.category}</p>
                        <p className="font-medium text-[#152536]">{shift.title}</p>
                        <p className="text-xs text-[#4E6070] mt-1 leading-relaxed">{shift.description}</p>
                      </td>
                      <td className="py-4 px-4 text-xs whitespace-nowrap space-y-1">
                        <p className="flex items-center gap-1.5 font-mono tabular-nums text-[#152536]">
                          <Calendar className="w-3.5 h-3.5 text-[#667887]" /> {shift.date}
                        </p>
                        <p className="flex items-center gap-1.5 text-[#4E6070]">
                          <Clock className="w-3.5 h-3.5 text-[#667887]" /> {shift.timeRange}
                        </p>
                      </td>
                      <td className="py-4 px-4 text-xs space-y-1">
                        <p className="flex items-center gap-1.5 text-[#152536]">
                          <MapPin className="w-3.5 h-3.5 text-[#667887] shrink-0" />
                          <span>{shift.location}</span>
                        </p>
                        <p className="text-[#4E6070]">Lead: {shift.leadName}</p>
                      </td>
                      <td className="py-4 px-4">
                        <div className="flex items-center justify-between text-xs mb-1">
                          <span className="font-mono tabular-nums text-[#152536]">
                            {filled} / {shift.spotsTotal}
                          </span>
                          <span className="font-mono tabular-nums text-[#667887]">{pct}%</span>
                        </div>
                        <div className="h-2 bg-[#EFF3F6] rounded-sm overflow-hidden">
                          <div
                            className="h-full"
                            style={{
                              width: `${pct}%`,
                              backgroundColor: pct >= 100 ? '#1B3B5A' : '#E06D1F',
                            }}
                          />
                        </div>
                        <p className="text-xs text-[#667887] mt-1 font-mono tabular-nums">
                          {Math.max(0, shift.spotsTotal - filled)} open
                        </p>
                      </td>
                      {canManageShifts && (
                        <td className="py-4 px-5 text-right whitespace-nowrap">
                          {isConfirming ? (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => {
                                  onDeleteShift(shift.id);
                                  setConfirmDeleteId(null);
                                }}
                                className="px-2.5 py-1 text-xs font-medium text-white bg-[#A62626] rounded cursor-pointer"
                              >
                                Delete
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(null)}
                                className="px-2.5 py-1 text-xs border border-[#DCE3E8] rounded cursor-pointer"
                              >
                                Cancel
                              </button>
                            </div>
                          ) : (
                            <div className="inline-flex items-center gap-1.5">
                              <button
                                type="button"
                                onClick={() => openEdit(shift)}
                                className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs border border-[#DCE3E8] rounded hover:bg-[#EFF3F6] text-[#152536] cursor-pointer"
                              >
                                <Pencil className="w-3 h-3" /> Edit
                              </button>
                              <button
                                type="button"
                                onClick={() => setConfirmDeleteId(shift.id)}
                                className="p-1.5 text-[#667887] hover:text-[#A62626] rounded cursor-pointer"
                                aria-label={`Delete shift ${shift.title}`}
                              >
                                <Trash2 className="w-3.5 h-3.5" />
                              </button>
                            </div>
                          )}
                        </td>
                      )}
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* Add / Edit Shift Modal */}
      {showModal && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#152536]/45 backdrop-blur-[1px]"
          role="dialog"
          aria-modal="true"
          aria-labelledby="shift-modal-title"
        >
          <div className="w-full max-w-lg bg-white border border-[#DCE3E8] rounded-lg overflow-hidden shadow-lg">
            <div className="px-6 py-4 border-b border-[#DCE3E8] flex items-center justify-between">
              <h2 id="shift-modal-title" className="font-serif text-lg font-medium text-[#152536]">
                {editingShiftId ? 'Edit Volunteer Shift' : 'Create Upcoming Shift'}
              </h2>
              <button
                type="button"
                onClick={() => setShowModal(false)}
                className="p-1 text-[#4E6070] hover:text-[#152536] cursor-pointer"
                aria-label="Close shift modal"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <form onSubmit={handleSave} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#152536] mb-1">Shift Title *</label>
                <input
                  required
                  maxLength={140}
                  value={form.title}
                  onChange={(e) => setForm((f) => ({ ...f, title: e.target.value }))}
                  placeholder="e.g., Saturday Food Pantry Distribution"
                  className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md"
                />
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#152536] mb-1">Category *</label>
                  <select
                    value={form.category}
                    onChange={(e) => setForm((f) => ({ ...f, category: e.target.value as VolunteerCategory }))}
                    className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md"
                  >
                    {VOLUNTEER_CATEGORIES.map((c) => (
                      <option key={c} value={c}>{c}</option>
                    ))}
                  </select>
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#152536] mb-1">Total Spots *</label>
                  <input
                    type="number"
                    min="1"
                    max="500"
                    required
                    value={form.spotsTotal}
                    onChange={(e) => setForm((f) => ({ ...f, spotsTotal: e.target.value }))}
                    className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#152536] mb-1">Date *</label>
                  <input
                    type="date"
                    required
                    value={form.date}
                    onChange={(e) => setForm((f) => ({ ...f, date: e.target.value }))}
                    className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md font-mono tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#152536] mb-1">Time Range</label>
                  <input
                    maxLength={80}
                    value={form.timeRange}
                    onChange={(e) => setForm((f) => ({ ...f, timeRange: e.target.value }))}
                    placeholder="9:00 AM – 11:30 AM"
                    className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#152536] mb-1">Location</label>
                  <input
                    maxLength={140}
                    value={form.location}
                    onChange={(e) => setForm((f) => ({ ...f, location: e.target.value }))}
                    placeholder="Room or address"
                    className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#152536] mb-1">Program Lead</label>
                  <input
                    list="ric-lead-suggestions"
                    maxLength={120}
                    value={form.leadName}
                    onChange={(e) => setForm((f) => ({ ...f, leadName: e.target.value }))}
                    placeholder="Lead name"
                    className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md"
                  />
                  <datalist id="ric-lead-suggestions">
                    {leadSuggestions.map((name) => (
                      <option key={name} value={name} />
                    ))}
                  </datalist>
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#152536] mb-1">Description</label>
                <textarea
                  rows={2}
                  maxLength={600}
                  value={form.description}
                  onChange={(e) => setForm((f) => ({ ...f, description: e.target.value }))}
                  placeholder="What volunteers will do and any helpful prep details."
                  className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md"
                />
              </div>

              {formError && (
                <p className="text-xs text-[#A62626] bg-[#FCEAEA] px-3 py-2 rounded border border-[#A62626]/20">
                  {formError}
                </p>
              )}

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowModal(false)}
                  className="px-4 py-2 text-xs font-medium border border-[#DCE3E8] rounded-md cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 text-xs font-medium text-white bg-[#B84D0D] hover:bg-[#9A3F0A] rounded-md cursor-pointer"
                >
                  {editingShiftId ? 'Save Changes' : 'Publish Shift'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
