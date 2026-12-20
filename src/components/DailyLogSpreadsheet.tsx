import { useMemo, useRef, useState } from 'react';
import {
  Plus,
  Search,
  Download,
  Upload,
  Check,
  Trash2,
  X,
} from 'lucide-react';
import {
  AttendanceEntry,
  EntryStatus,
  VOLUNTEER_CATEGORIES,
  VolunteerCategory,
  VolunteerRecord,
} from '../types/ric';
import { exportAttendanceCsv, parseDailySpreadsheetCsv } from '../utils/csv';

interface DailyLogSpreadsheetProps {
  entries: AttendanceEntry[];
  volunteers: VolunteerRecord[];
  actorName: string;
  canManageAll: boolean;
  canImportExport: boolean;
  managedCategories: VolunteerCategory[];
  onAddEntry: (entry: Omit<AttendanceEntry, 'id'>) => void;
  onImportEntries: (entries: Omit<AttendanceEntry, 'id' | 'volunteerId'>[]) => void;
  onToggleVerify: (entryId: string) => void;
  onDeleteEntry: (entryId: string) => void;
}

export function DailyLogSpreadsheet({
  entries,
  volunteers,
  actorName,
  canManageAll,
  canImportExport,
  managedCategories,
  onAddEntry,
  onImportEntries,
  onToggleVerify,
  onDeleteEntry,
}: DailyLogSpreadsheetProps) {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState<string>('ALL');
  const [statusFilter, setStatusFilter] = useState<string>('ALL');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [sortAsc, setSortAsc] = useState(false);

  const [showAddModal, setShowAddModal] = useState(false);
  const [date, setDate] = useState('2026-12-20');
  const [selectedVolId, setSelectedVolId] = useState(volunteers[0]?.id ?? '');
  const [category, setCategory] = useState<VolunteerCategory>(
    managedCategories[0] ?? 'Conversation Partner'
  );
  const [hours, setHours] = useState('2.5');
  const [status, setStatus] = useState<EntryStatus>('Verified');
  const [notes, setNotes] = useState('');
  const [importFeedback, setImportFeedback] = useState<string | null>(null);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const allowedCategories = useMemo(
    () => (canManageAll ? [...VOLUNTEER_CATEGORIES] : managedCategories),
    [canManageAll, managedCategories]
  );

  const filteredEntries = useMemo(() => {
    const q = search.trim().toLowerCase();
    return entries
      .filter((e) => {
        if (!canManageAll && !allowedCategories.includes(e.category)) return false;
        if (categoryFilter !== 'ALL' && e.category !== categoryFilter) return false;
        if (statusFilter !== 'ALL' && e.status !== statusFilter) return false;
        if (dateFrom && e.date < dateFrom) return false;
        if (dateTo && e.date > dateTo) return false;
        if (q && !`${e.volunteerName} ${e.category} ${e.notes} ${e.loggedBy}`.toLowerCase().includes(q)) {
          return false;
        }
        return true;
      })
      .sort((a, b) => (sortAsc ? a.date.localeCompare(b.date) : b.date.localeCompare(a.date)));
  }, [entries, canManageAll, allowedCategories, categoryFilter, statusFilter, dateFrom, dateTo, search, sortAsc]);

  const totalFilteredHours = useMemo(
    () => filteredEntries.reduce((sum, e) => sum + e.hours, 0),
    [filteredEntries]
  );

  const pendingCount = filteredEntries.filter((e) => e.status === 'Pending Review').length;

  function handleSaveEntry(e: React.FormEvent) {
    e.preventDefault();
    const vol = volunteers.find((v) => v.id === selectedVolId);
    const parsedHrs = parseFloat(hours);
    if (!vol || Number.isNaN(parsedHrs) || parsedHrs <= 0 || parsedHrs > 24) return;

    onAddEntry({
      date,
      volunteerId: vol.id,
      volunteerName: vol.fullName,
      category,
      hours: Math.round(parsedHrs * 4) / 4,
      status: canManageAll ? status : 'Verified',
      notes: notes.trim() || `${category} attendance logged.`,
      loggedBy: actorName,
    });

    setNotes('');
    setHours('2.5');
    setShowAddModal(false);
  }

  function handleFileImport(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const text = String(reader.result ?? '');
      const result = parseDailySpreadsheetCsv(text, actorName);
      if (result.entries.length > 0) {
        onImportEntries(result.entries);
        setImportFeedback(
          `Imported ${result.entries.length} rows${result.skippedRows ? ` (${result.skippedRows} skipped)` : ''}.` +
            (result.warnings.length ? ` Note: ${result.warnings[0]}` : '')
        );
      } else {
        setImportFeedback(result.warnings[0] ?? 'No valid rows found in CSV.');
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#4E6070] mb-1">
            Attendance &amp; Hours Ledger · {canManageAll ? 'All 22 Categories' : `Scoped: ${allowedCategories.join(', ')}`}
          </p>
          <h1 className="font-serif text-3xl font-medium text-[#152536]">
            Daily Volunteers Spreadsheet
          </h1>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          {canImportExport && (
            <>
              <input
                ref={fileInputRef}
                type="file"
                accept=".csv,text/csv"
                onChange={handleFileImport}
                className="hidden"
              />
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#152536] bg-white border border-[#DCE3E8] hover:bg-[#EFF3F6] rounded-md cursor-pointer whitespace-nowrap"
              >
                <Upload className="w-3.5 h-3.5" /> Import CSV
              </button>
              <button
                type="button"
                onClick={() => exportAttendanceCsv(filteredEntries)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#152536] bg-white border border-[#DCE3E8] hover:bg-[#EFF3F6] rounded-md cursor-pointer whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" /> Export CSV
              </button>
            </>
          )}
          <button
            type="button"
            onClick={() => setShowAddModal(true)}
            className="inline-flex items-center gap-1.5 px-4 py-2 text-xs font-medium text-white bg-[#B84D0D] hover:bg-[#9A3F0A] rounded-md cursor-pointer whitespace-nowrap"
          >
            <Plus className="w-3.5 h-3.5" /> Log Entry
          </button>
        </div>
      </div>

      {importFeedback && (
        <div className="px-4 py-2.5 text-xs bg-[#EDF2F7] border border-[#1B3B5A]/25 text-[#1B3B5A] rounded-md flex items-center justify-between gap-4">
          <span>{importFeedback}</span>
          <button type="button" onClick={() => setImportFeedback(null)} className="cursor-pointer">
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Filter Toolbar */}
      <div className="p-4 bg-white border border-[#DCE3E8] rounded-lg grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
        <div className="sm:col-span-2 relative">
          <Search className="w-4 h-4 text-[#667887] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search volunteer, category, or notes..."
            className="w-full pl-9 pr-3 py-2 text-xs bg-[#F7F9FB] border border-[#DCE3E8] rounded-md focus:outline-none focus:border-[#1B3B5A]"
          />
        </div>
        <select
          value={categoryFilter}
          onChange={(e) => setCategoryFilter(e.target.value)}
          className="px-2.5 py-2 text-xs bg-[#F7F9FB] border border-[#DCE3E8] rounded-md"
        >
          <option value="ALL">All Categories</option>
          {allowedCategories.map((c) => (
            <option key={c} value={c}>{c}</option>
          ))}
        </select>
        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="px-2.5 py-2 text-xs bg-[#F7F9FB] border border-[#DCE3E8] rounded-md"
        >
          <option value="ALL">All Statuses</option>
          <option value="Verified">Verified</option>
          <option value="Pending Review">Pending Review</option>
        </select>
        <input
          type="date"
          aria-label="From date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          className="px-2.5 py-2 text-xs bg-[#F7F9FB] border border-[#DCE3E8] rounded-md font-mono tabular-nums"
        />
        <input
          type="date"
          aria-label="To date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          className="px-2.5 py-2 text-xs bg-[#F7F9FB] border border-[#DCE3E8] rounded-md font-mono tabular-nums"
        />
      </div>

      {/* Live Totals Bar */}
      <div className="flex flex-wrap items-center justify-between gap-4 text-xs text-[#4E6070] px-1">
        <p>
          Showing <span className="font-mono font-medium text-[#152536] tabular-nums">{filteredEntries.length}</span> entries ·{' '}
          <span className="font-mono font-medium text-[#152536] tabular-nums">{totalFilteredHours.toFixed(1)}</span> total hours
          {pendingCount > 0 && (
            <>
              {' '}· <span className="text-[#9A6008] font-medium font-mono tabular-nums">{pendingCount} pending review</span>
            </>
          )}
        </p>
        <button
          type="button"
          onClick={() => setSortAsc((prev) => !prev)}
          className="text-xs font-medium text-[#1B3B5A] hover:underline cursor-pointer"
        >
          Date order: {sortAsc ? 'Oldest first' : 'Newest first'}
        </button>
      </div>

      {/* Spreadsheet Grid */}
      <div className="bg-white border border-[#DCE3E8] rounded-lg overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#DCE3E8] bg-[#F7F9FB] text-left text-xs font-medium text-[#4E6070]">
                <th className="py-2.5 px-4 whitespace-nowrap">Date</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Volunteer</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Category</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Hours</th>
                <th className="py-2.5 px-4 whitespace-nowrap">Status</th>
                <th className="py-2.5 px-4">Notes</th>
                <th className="py-2.5 px-4 text-right whitespace-nowrap">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE3E8]">
              {filteredEntries.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-12 text-center text-sm text-[#4E6070]">
                    No attendance entries match these filters. Adjust filters or click “Log Entry” to record volunteer hours.
                  </td>
                </tr>
              ) : (
                filteredEntries.slice(0, 80).map((entry) => (
                  <tr key={entry.id} className="hover:bg-[#F7F9FB]">
                    <td className="py-2.5 px-4 font-mono text-xs tabular-nums text-[#4E6070] whitespace-nowrap">
                      {entry.date}
                    </td>
                    <td className="py-2.5 px-4 font-medium text-[#152536] whitespace-nowrap">
                      {entry.volunteerName}
                    </td>
                    <td className="py-2.5 px-4 text-xs text-[#4E6070] whitespace-nowrap">
                      {entry.category}
                    </td>
                    <td className="py-2.5 px-4 text-right font-mono text-xs tabular-nums text-[#152536] whitespace-nowrap">
                      {entry.hours.toFixed(2)}
                    </td>
                    <td className="py-2.5 px-4 whitespace-nowrap">
                      <span
                        className={`text-xs font-medium ${
                          entry.status === 'Verified' ? 'text-[#1B3B5A]' : 'text-[#9A6008]'
                        }`}
                      >
                        {entry.status}
                      </span>
                    </td>
                    <td className="py-2.5 px-4 text-xs text-[#667887] max-w-xs truncate">
                      {entry.notes}
                    </td>
                    <td className="py-2.5 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => onToggleVerify(entry.id)}
                          title={entry.status === 'Verified' ? 'Mark Pending Review' : 'Verify Entry'}
                          className="inline-flex items-center gap-1 px-2 py-1 text-xs border border-[#DCE3E8] rounded hover:bg-[#EFF3F6] text-[#152536] cursor-pointer"
                        >
                          <Check className="w-3 h-3" />
                          {entry.status === 'Verified' ? 'Verified' : 'Verify'}
                        </button>
                        {canManageAll && (
                          <button
                            type="button"
                            onClick={() => onDeleteEntry(entry.id)}
                            title="Delete Entry"
                            className="p-1 text-[#667887] hover:text-[#A62626] rounded cursor-pointer"
                            aria-label={`Delete entry for ${entry.volunteerName}`}
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        {filteredEntries.length > 80 && (
          <div className="px-4 py-2.5 border-t border-[#DCE3E8] bg-[#F7F9FB] text-xs text-[#667887]">
            Showing most recent 80 of {filteredEntries.length} matching rows. Export CSV to view the full spreadsheet.
          </div>
        )}
      </div>

      {/* Add Entry Modal */}
      {showAddModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#152536]/45 backdrop-blur-[1px]" role="dialog" aria-modal="true">
          <div className="w-full max-w-md bg-white border border-[#DCE3E8] rounded-lg overflow-hidden shadow-lg">
            <div className="px-6 py-4 border-b border-[#DCE3E8] flex items-center justify-between">
              <h3 className="font-serif text-lg font-medium text-[#152536]">Log Volunteer Attendance</h3>
              <button type="button" onClick={() => setShowAddModal(false)} className="p-1 text-[#4E6070] hover:text-[#152536] cursor-pointer">
                <X className="w-4 h-4" />
              </button>
            </div>
            <form onSubmit={handleSaveEntry} className="p-6 space-y-4">
              <div>
                <label className="block text-xs font-medium text-[#152536] mb-1">Volunteer</label>
                <select
                  value={selectedVolId}
                  onChange={(e) => setSelectedVolId(e.target.value)}
                  className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md"
                >
                  {volunteers
                    .filter((v) => v.status === 'Active')
                    .sort((a, b) => a.fullName.localeCompare(b.fullName))
                    .map((v) => (
                      <option key={v.id} value={v.id}>{v.fullName}</option>
                    ))}
                </select>
              </div>
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-medium text-[#152536] mb-1">Date</label>
                  <input type="date" required value={date} onChange={(e) => setDate(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md font-mono tabular-nums" />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#152536] mb-1">Hours</label>
                  <input type="number" step="0.25" min="0.25" max="24" required value={hours} onChange={(e) => setHours(e.target.value)} className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md font-mono tabular-nums" />
                </div>
              </div>
              <div>
                <label className="block text-xs font-medium text-[#152536] mb-1">Category</label>
                <select
                  value={category}
                  onChange={(e) => setCategory(e.target.value as VolunteerCategory)}
                  className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md"
                >
                  {allowedCategories.map((c) => (
                    <option key={c} value={c}>{c}</option>
                  ))}
                </select>
              </div>
              {canManageAll && (
                <div>
                  <label className="block text-xs font-medium text-[#152536] mb-1">Verification Status</label>
                  <select
                    value={status}
                    onChange={(e) => setStatus(e.target.value as EntryStatus)}
                    className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md"
                  >
                    <option value="Verified">Verified</option>
                    <option value="Pending Review">Pending Review</option>
                  </select>
                </div>
              )}
              <div>
                <label className="block text-xs font-medium text-[#152536] mb-1">Notes</label>
                <textarea rows={2} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Session summary or tasks completed" className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md" />
              </div>
              <div className="flex justify-end gap-2 pt-2">
                <button type="button" onClick={() => setShowAddModal(false)} className="px-4 py-2 text-xs font-medium border border-[#DCE3E8] rounded-md cursor-pointer">
                  Cancel
                </button>
                <button type="submit" className="px-4 py-2 text-xs font-medium text-white bg-[#1B3B5A] hover:bg-[#132B42] rounded-md cursor-pointer">
                  Save Entry
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
