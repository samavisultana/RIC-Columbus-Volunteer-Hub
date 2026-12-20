import { AttendanceEntry, VOLUNTEER_CATEGORIES, VolunteerCategory, VolunteerRecord } from '../types/ric';

function escapeCsvCell(value: string | number | boolean): string {
  const str = String(value ?? '');
  if (str.includes(',') || str.includes('"') || str.includes('\n')) {
    return `"${str.replace(/"/g, '""')}"`;
  }
  return str;
}

export function downloadCsvFile(filename: string, headers: string[], rows: (string | number | boolean)[][]): void {
  const csvContent = [
    headers.map(escapeCsvCell).join(','),
    ...rows.map((row) => row.map(escapeCsvCell).join(',')),
  ].join('\n');

  const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.setAttribute('download', filename);
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportAttendanceCsv(entries: AttendanceEntry[], filename = 'ric-daily-volunteers-log.csv'): void {
  downloadCsvFile(
    filename,
    ['Date', 'Volunteer Name', 'Category', 'Hours', 'Status', 'Logged By', 'Notes'],
    entries.map((e) => [e.date, e.volunteerName, e.category, e.hours.toFixed(2), e.status, e.loggedBy, e.notes])
  );
}

export function exportCategoryReportCsv(
  rows: { category: string; group: string; hours: number; sessions: number; uniqueVolunteers: number; sharePct: number; leadName: string }[],
  filename = 'ric-category-kpi-report.csv'
): void {
  downloadCsvFile(
    filename,
    ['Category', 'Program Area', 'Total Hours', 'Sessions', 'Unique Volunteers', 'Share of Hours (%)', 'Program Lead'],
    rows.map((r) => [r.category, r.group, r.hours.toFixed(2), r.sessions, r.uniqueVolunteers, r.sharePct.toFixed(1), r.leadName])
  );
}

export function exportVolunteersCsv(volunteers: VolunteerRecord[], includePii: boolean, filename = 'ric-volunteer-roster.csv'): void {
  const headers = includePii
    ? ['Name', 'Status', 'Email', 'Phone', 'Join Date', 'Active Years', 'Commitment', 'Program Lead', 'Preferred Categories', 'Languages']
    : ['Name', 'Status', 'Join Date', 'Active Years', 'Commitment', 'Program Lead', 'Preferred Categories', 'Languages'];

  const rows = volunteers.map((v) =>
    includePii
      ? [
          v.fullName,
          v.status,
          v.email,
          v.phone,
          v.joinDate,
          v.activeYears.join('; '),
          v.scheduleCommitment,
          v.isProgramLead ? `Yes (${v.ledCategories.join(', ')})` : 'No',
          v.preferredCategories.join('; '),
          v.languages,
        ]
      : [
          v.fullName,
          v.status,
          v.joinDate,
          v.activeYears.join('; '),
          v.scheduleCommitment,
          v.isProgramLead ? `Yes (${v.ledCategories.join(', ')})` : 'No',
          v.preferredCategories.join('; '),
          v.languages,
        ]
  );

  downloadCsvFile(filename, headers, rows);
}

function parseCsvLine(line: string): string[] {
  const result: string[] = [];
  let current = '';
  let inQuotes = false;

  for (let i = 0; i < line.length; i++) {
    const ch = line[i];
    if (inQuotes) {
      if (ch === '"' && line[i + 1] === '"') {
        current += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        current += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        result.push(current.trim());
        current = '';
      } else {
        current += ch;
      }
    }
  }
  result.push(current.trim());
  return result;
}

export interface ParsedCsvImport {
  entries: Omit<AttendanceEntry, 'id' | 'volunteerId'>[];
  skippedRows: number;
  warnings: string[];
}

const CATEGORY_MAP = new Map<string, VolunteerCategory>(
  VOLUNTEER_CATEGORIES.map((c) => [c.toLowerCase(), c])
);

export function parseDailySpreadsheetCsv(csvText: string, importedBy: string): ParsedCsvImport {
  const lines = csvText
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);

  if (lines.length < 2) {
    return { entries: [], skippedRows: 0, warnings: ['CSV must include a header row and at least one data row.'] };
  }

  const headers = parseCsvLine(lines[0]).map((h) => h.toLowerCase());
  const dateIdx = headers.findIndex((h) => h.includes('date'));
  const nameIdx = headers.findIndex((h) => h.includes('name') || h.includes('volunteer'));
  const catIdx = headers.findIndex((h) => h.includes('cat') || h.includes('program') || h.includes('activity'));
  const hrsIdx = headers.findIndex((h) => h.includes('hour') || h.includes('hrs'));
  const notesIdx = headers.findIndex((h) => h.includes('note') || h.includes('comment'));

  if (dateIdx === -1 || nameIdx === -1 || catIdx === -1 || hrsIdx === -1) {
    return {
      entries: [],
      skippedRows: lines.length - 1,
      warnings: ['Expected columns containing: Date, Volunteer/Name, Category, and Hours.'],
    };
  }

  const entries: Omit<AttendanceEntry, 'id' | 'volunteerId'>[] = [];
  const warnings: string[] = [];
  let skippedRows = 0;

  for (let i = 1; i < lines.length; i++) {
    const cols = parseCsvLine(lines[i]);
    const rawDate = cols[dateIdx] ?? '';
    const rawName = cols[nameIdx] ?? '';
    const rawCat = cols[catIdx] ?? '';
    const rawHrs = parseFloat(cols[hrsIdx] ?? '');

    if (!rawName || Number.isNaN(rawHrs) || rawHrs <= 0 || rawHrs > 24) {
      skippedRows++;
      warnings.push(`Row ${i + 1}: missing name or invalid hours ("${cols[hrsIdx] ?? ''}").`);
      continue;
    }

    let normalizedDate = new Date().toISOString().slice(0, 10);
    if (/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) {
      normalizedDate = rawDate;
    } else if (/^\d{1,2}\/\d{1,2}\/\d{4}$/.test(rawDate)) {
      const [m, d, y] = rawDate.split('/');
      normalizedDate = `${y}-${m.padStart(2, '0')}-${d.padStart(2, '0')}`;
    }

    const matchedCategory = CATEGORY_MAP.get(rawCat.toLowerCase()) ?? 'Other';
    if (matchedCategory === 'Other' && rawCat.toLowerCase() !== 'other' && rawCat) {
      warnings.push(`Row ${i + 1}: unrecognized category "${rawCat}" mapped to Other.`);
    }

    entries.push({
      date: normalizedDate,
      volunteerName: rawName,
      category: matchedCategory,
      hours: Math.round(rawHrs * 4) / 4,
      status: 'Pending Review',
      notes: notesIdx !== -1 ? (cols[notesIdx] ?? '') : 'Imported from daily spreadsheet',
      loggedBy: importedBy,
    });
  }

  return { entries, skippedRows, warnings: warnings.slice(0, 5) };
}
