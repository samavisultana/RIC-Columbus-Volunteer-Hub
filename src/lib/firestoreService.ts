import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import {
  AttendanceEntry,
  GrantRecord,
  GrantStatus,
  KpiTargets,
  OutcomeSurveySummary,
  StaffAccount,
  UpcomingShift,
  UserRole,
  VOLUNTEER_CATEGORIES,
  VolunteerCategory,
  VolunteerRecord,
} from '../types/ric';
import { BOOTSTRAP_ADMIN_EMAIL, OperationType, db, handleFirestoreError } from './firebase';

const SAFE_ID_RE = /^[a-zA-Z0-9_-]+$/;
const DATE_RE = /^\d{4}-\d{2}-\d{2}$/;

function sanitizeId(raw: string): string {
  const cleaned = raw.replace(/[^a-zA-Z0-9_-]/g, '').slice(0, 128);
  return cleaned || `id-${Date.now()}`;
}

function clampStr(val: string | undefined, max: number): string {
  return String(val ?? '').trim().slice(0, max);
}

function normalizeDate(val: string | undefined): string {
  if (val && DATE_RE.test(val)) return val;
  return new Date().toISOString().slice(0, 10);
}

export async function ensureUserAccountDoc(
  uid: string,
  email: string,
  displayName: string
): Promise<StaffAccount> {
  const safeUid = sanitizeId(uid);
  const path = `users/${safeUid}`;
  try {
    const snap = await getDoc(doc(db, 'users', safeUid));
    if (snap.exists()) {
      const d = snap.data();
      return {
        id: safeUid,
        name: String(d.name ?? displayName),
        email: String(d.email ?? email),
        title: String(d.title ?? 'Member'),
        role: (d.role as UserRole) ?? UserRole.VOLUNTEER,
        managedCategories: Array.isArray(d.managedCategories) ? d.managedCategories : [],
        linkedVolunteerId: d.linkedVolunteerId || undefined,
      };
    }

    const isBootstrap = email.toLowerCase() === BOOTSTRAP_ADMIN_EMAIL.toLowerCase();
    const role = isBootstrap ? UserRole.ADMIN : UserRole.VOLUNTEER;
    const account: StaffAccount = {
      id: safeUid,
      name: clampStr(displayName || email.split('@')[0] || 'RIC Member', 120),
      email: clampStr(email, 160),
      title: isBootstrap ? 'Executive Director (Admin)' : 'Community Volunteer',
      role,
      managedCategories: isBootstrap ? [...VOLUNTEER_CATEGORIES] : [],
    };

    await setDoc(doc(db, 'users', safeUid), {
      uid: safeUid,
      name: account.name,
      email: account.email,
      title: account.title,
      role: account.role,
      managedCategories: account.managedCategories.slice(0, 22),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    return account;
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export interface CloudSnapshot {
  volunteers: VolunteerRecord[];
  entries: AttendanceEntry[];
  shifts: UpcomingShift[];
  grants: GrantRecord[];
  surveys: OutcomeSurveySummary[];
  targets: KpiTargets | null;
  accounts: StaffAccount[];
}

export async function fetchPublicShifts(currentUid?: string): Promise<UpcomingShift[]> {
  const path = 'shifts';
  try {
    const q = query(
      collection(db, path),
      where('spotsTotal', '>=', 0),
      limit(25)
    );
    const snap = await getDocs(q);
    const list: UpcomingShift[] = [];
    for (const d of snap.docs) {
      const data = d.data();
      let rsvpVolunteerIds: string[] = [];
      if (currentUid) {
        try {
          const rsvpSnap = await getDoc(doc(db, 'shifts', d.id, 'rsvps', currentUid));
          if (rsvpSnap.exists()) {
            rsvpVolunteerIds = [currentUid];
          }
        } catch {
          // Ignore RSVP read if unverified
        }
      }
      list.push({
        id: d.id,
        title: String(data.title ?? ''),
        category: data.category as VolunteerCategory,
        date: String(data.date ?? ''),
        timeRange: String(data.timeRange ?? ''),
        location: String(data.location ?? ''),
        leadName: String(data.leadName ?? ''),
        spotsTotal: Number(data.spotsTotal ?? 10),
        rsvpVolunteerIds,
        description: String(data.description ?? ''),
      });
    }
    return list.sort((a, b) => a.date.localeCompare(b.date));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function fetchCloudWorkspace(account: StaffAccount): Promise<CloudSnapshot> {
  const uid = account.id;
  const isAdmin = account.role === UserRole.ADMIN;
  const isCoord = account.role === UserRole.COORDINATOR;
  const isLead = account.role === UserRole.PROGRAM_LEAD;
  const isStaff = isAdmin || isCoord || isLead;
  const canReadPii = isAdmin || isCoord;

  const [shifts, targets] = await Promise.all([
    fetchPublicShifts(uid),
    fetchTargets(),
  ]);

  let volunteers: VolunteerRecord[] = [];
  let entries: AttendanceEntry[] = [];
  let grants: GrantRecord[] = [];
  let surveys: OutcomeSurveySummary[] = [];
  let accounts: StaffAccount[] = [account];

  // Volunteers (+ private PII strictly for Coordinator/Admin)
  try {
    const volQ = isStaff
      ? query(collection(db, 'volunteers'), limit(200))
      : query(collection(db, 'volunteers'), where('ownerUid', '==', uid), limit(20));
    const volSnap = await getDocs(volQ);

    const piiMap = new Map<string, { email: string; phone: string; emergencyContact?: string }>();
    if (canReadPii) {
      try {
        const piiSnap = await getDocs(query(collection(db, 'volunteers_private'), limit(200)));
        piiSnap.docs.forEach((pd) => {
          const d = pd.data();
          piiMap.set(pd.id, {
            email: String(d.email ?? ''),
            phone: String(d.phone ?? ''),
            emergencyContact: d.emergencyContact ? String(d.emergencyContact) : undefined,
          });
        });
      } catch (error) {
        handleFirestoreError(error, OperationType.LIST, 'volunteers_private');
      }
    }

    volunteers = volSnap.docs.map((vd) => {
      const d = vd.data();
      const pii = piiMap.get(vd.id);
      return {
        id: vd.id,
        fullName: String(d.fullName ?? ''),
        email: pii?.email ?? 'protected@riccolumbus.org',
        phone: pii?.phone ?? '',
        emergencyContact: pii?.emergencyContact,
        status: d.status ?? 'Active',
        joinDate: String(d.joinDate ?? ''),
        activeYears: Array.isArray(d.activeYears) ? d.activeYears.map(Number) : [2026],
        scheduleCommitment: d.scheduleCommitment ?? 'Drop-in / Flexible',
        isProgramLead: Boolean(d.isProgramLead),
        ledCategories: Array.isArray(d.ledCategories) ? d.ledCategories : [],
        preferredCategories: Array.isArray(d.preferredCategories) ? d.preferredCategories : [],
        languages: String(d.languages ?? 'English'),
        availabilityNotes: String(d.availabilityNotes ?? ''),
        leadershipInterest: Boolean(d.leadershipInterest),
        motivation: String(d.motivation ?? ''),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'volunteers');
  }

  // Attendance entries
  try {
    const entQ = isStaff
      ? query(collection(db, 'attendance_entries'), limit(400))
      : query(collection(db, 'attendance_entries'), where('ownerUid', '==', uid), limit(100));
    const entSnap = await getDocs(entQ);
    entries = entSnap.docs
      .map((ed) => {
        const d = ed.data();
        return {
          id: ed.id,
          date: String(d.date ?? ''),
          volunteerId: String(d.volunteerId ?? ''),
          volunteerName: String(d.volunteerName ?? ''),
          category: d.category as VolunteerCategory,
          hours: Number(d.hours ?? 0),
          status: d.status ?? 'Pending Review',
          notes: String(d.notes ?? ''),
          loggedBy: String(d.loggedBy ?? ''),
        };
      })
      .sort((a, b) => b.date.localeCompare(a.date));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'attendance_entries');
  }

  if (isStaff) {
    try {
      const grantSnap = await getDocs(query(collection(db, 'grants'), limit(50)));
      grants = grantSnap.docs.map((gd) => {
        const d = gd.data();
        return {
          id: gd.id,
          grantName: String(d.grantName ?? ''),
          funder: String(d.funder ?? ''),
          reportingPeriod: String(d.reportingPeriod ?? ''),
          nextReportDue: String(d.nextReportDue ?? ''),
          awardAmount: Number(d.awardAmount ?? 0),
          requiredMetricType: d.requiredMetricType,
          targetValue: Number(d.targetValue ?? 1),
          targetCategory: d.targetCategory || undefined,
          status: (d.status as GrantStatus) ?? 'On Track',
          deliverableSummary: String(d.deliverableSummary ?? ''),
          ownerName: String(d.ownerName ?? ''),
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'grants');
    }

    try {
      const srvSnap = await getDocs(query(collection(db, 'surveys'), limit(25)));
      surveys = srvSnap.docs
        .map((sd) => {
          const d = sd.data();
          return {
            id: sd.id,
            periodLabel: String(d.periodLabel ?? ''),
            dateCollected: String(d.dateCollected ?? ''),
            responsesCount: Number(d.responsesCount ?? 0),
            belongingPct: Number(d.belongingPct ?? 0),
            culturalAppreciationPct: Number(d.culturalAppreciationPct ?? 0),
            reducedIsolationPct: Number(d.reducedIsolationPct ?? 0),
            leadershipSatisfactionPct: Number(d.leadershipSatisfactionPct ?? 0),
            qualitativeHighlight: String(d.qualitativeHighlight ?? ''),
          };
        })
        .sort((a, b) => b.dateCollected.localeCompare(a.dateCollected));
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'surveys');
    }
  }

  if (canReadPii) {
    try {
      const accSnap = await getDocs(query(collection(db, 'users'), limit(100)));
      accounts = accSnap.docs.map((ad) => {
        const d = ad.data();
        return {
          id: ad.id,
          name: String(d.name ?? ''),
          email: String(d.email ?? ''),
          title: String(d.title ?? ''),
          role: (d.role as UserRole) ?? UserRole.VOLUNTEER,
          managedCategories: Array.isArray(d.managedCategories) ? d.managedCategories : [],
          linkedVolunteerId: d.linkedVolunteerId || undefined,
        };
      });
    } catch (error) {
      handleFirestoreError(error, OperationType.LIST, 'users');
    }
  }

  return { volunteers, entries, shifts, grants, surveys, targets, accounts };
}

export async function fetchTargets(): Promise<KpiTargets | null> {
  const path = 'settings/kpi_targets';
  try {
    const snap = await getDoc(doc(db, 'settings', 'kpi_targets'));
    if (!snap.exists()) return null;
    const d = snap.data();
    return {
      uniqueVolunteers: Number(d.uniqueVolunteers ?? 150),
      totalHours: Number(d.totalHours ?? 1000),
      retainedTwoYears: Number(d.retainedTwoYears ?? 75),
      retainedThreeYears: Number(d.retainedThreeYears ?? 30),
      scheduledRegulars: Number(d.scheduledRegulars ?? 7),
      programLeads: Number(d.programLeads ?? 5),
      highCommitment120Hrs: Number(d.highCommitment120Hrs ?? 10),
      reportingYear: Number(d.reportingYear ?? 2026),
      volunteerHourValueRate: Number(d.volunteerHourValueRate ?? 33.49),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveTargets(targets: KpiTargets): Promise<void> {
  const path = 'settings/kpi_targets';
  try {
    await setDoc(doc(db, 'settings', 'kpi_targets'), {
      uniqueVolunteers: Math.max(1, Math.min(100000, Number(targets.uniqueVolunteers))),
      totalHours: Math.max(1, Math.min(1000000, Number(targets.totalHours))),
      retainedTwoYears: Math.max(1, Math.min(100000, Number(targets.retainedTwoYears))),
      retainedThreeYears: Math.max(1, Math.min(100000, Number(targets.retainedThreeYears))),
      scheduledRegulars: Math.max(1, Math.min(10000, Number(targets.scheduledRegulars))),
      programLeads: Math.max(1, Math.min(1000, Number(targets.programLeads))),
      highCommitment120Hrs: Math.max(1, Math.min(10000, Number(targets.highCommitment120Hrs))),
      reportingYear: Math.max(2020, Math.min(2100, Number(targets.reportingYear))),
      volunteerHourValueRate: Math.max(1, Math.min(500, Number(targets.volunteerHourValueRate))),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createVolunteerSignUp(
  ownerUid: string,
  payload: Omit<VolunteerRecord, 'id' | 'status' | 'joinDate' | 'activeYears' | 'isProgramLead' | 'ledCategories'>,
  reportingYear: number
): Promise<VolunteerRecord> {
  const id = sanitizeId(`vol-${Date.now()}`);
  const safeOwner = sanitizeId(ownerUid);
  const joinDate = new Date().toISOString().slice(0, 10);
  const batch = writeBatch(db);

  batch.set(doc(db, 'volunteers', id), {
    fullName: clampStr(payload.fullName, 120),
    status: 'Pending',
    joinDate,
    activeYears: [reportingYear],
    scheduleCommitment: payload.scheduleCommitment,
    isProgramLead: false,
    ledCategories: [],
    preferredCategories: payload.preferredCategories.slice(0, 22),
    languages: clampStr(payload.languages, 200),
    availabilityNotes: clampStr(payload.availabilityNotes, 300),
    leadershipInterest: Boolean(payload.leadershipInterest),
    motivation: clampStr(payload.motivation, 1000),
    ownerUid: safeOwner,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(doc(db, 'volunteers_private', id), {
    email: clampStr(payload.email, 160),
    phone: clampStr(payload.phone, 40),
    emergencyContact: clampStr(payload.emergencyContact, 200),
    ownerUid: safeOwner,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
    return {
      ...payload,
      id,
      status: 'Pending',
      joinDate,
      activeYears: [reportingYear],
      isProgramLead: false,
      ledCategories: [],
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, `volunteers/${id}`);
  }
}

export async function updateVolunteerFields(
  volunteerId: string,
  patch: Partial<VolunteerRecord>
): Promise<void> {
  const id = sanitizeId(volunteerId);
  const path = `volunteers/${id}`;
  const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.status !== undefined) clean.status = patch.status;
  if (patch.scheduleCommitment !== undefined) clean.scheduleCommitment = patch.scheduleCommitment;
  if (patch.isProgramLead !== undefined) clean.isProgramLead = patch.isProgramLead;
  if (patch.ledCategories !== undefined) clean.ledCategories = patch.ledCategories.slice(0, 22);
  if (patch.preferredCategories !== undefined) clean.preferredCategories = patch.preferredCategories.slice(0, 22);
  if (patch.availabilityNotes !== undefined) clean.availabilityNotes = clampStr(patch.availabilityNotes, 300);
  if (patch.languages !== undefined) clean.languages = clampStr(patch.languages, 200);
  if (patch.motivation !== undefined) clean.motivation = clampStr(patch.motivation, 1000);

  try {
    await updateDoc(doc(db, 'volunteers', id), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createAttendanceEntry(
  ownerUid: string,
  entry: Omit<AttendanceEntry, 'id'>
): Promise<AttendanceEntry> {
  const id = sanitizeId(`ent-${Date.now()}-${Math.floor(Math.random() * 1000)}`);
  const safeOwner = sanitizeId(ownerUid);
  const safeVolId = SAFE_ID_RE.test(entry.volunteerId) ? entry.volunteerId : sanitizeId(entry.volunteerId);
  const path = `attendance_entries/${id}`;

  const docData = {
    date: normalizeDate(entry.date),
    volunteerId: safeVolId,
    volunteerName: clampStr(entry.volunteerName, 120),
    category: clampStr(entry.category, 80),
    hours: Math.min(24, Math.max(0.25, Number(entry.hours))),
    status: entry.status,
    notes: clampStr(entry.notes, 500),
    loggedBy: clampStr(entry.loggedBy, 120),
    ownerUid: safeOwner,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'attendance_entries', id), docData);
    return { ...entry, id, volunteerId: safeVolId, date: docData.date, hours: docData.hours };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateAttendanceStatus(
  entryId: string,
  status: AttendanceEntry['status']
): Promise<void> {
  const id = sanitizeId(entryId);
  const path = `attendance_entries/${id}`;
  try {
    await updateDoc(doc(db, 'attendance_entries', id), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function removeAttendanceEntry(entryId: string): Promise<void> {
  const id = sanitizeId(entryId);
  const path = `attendance_entries/${id}`;
  try {
    await deleteDoc(doc(db, 'attendance_entries', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function createGrantDoc(grant: Omit<GrantRecord, 'id'>): Promise<GrantRecord> {
  const id = sanitizeId(`gr-${Date.now()}`);
  const path = `grants/${id}`;
  const docData: Record<string, unknown> = {
    grantName: clampStr(grant.grantName, 160),
    funder: clampStr(grant.funder, 140),
    reportingPeriod: clampStr(grant.reportingPeriod, 80),
    nextReportDue: normalizeDate(grant.nextReportDue),
    awardAmount: Math.max(0, Math.min(100000000, Number(grant.awardAmount))),
    requiredMetricType: grant.requiredMetricType,
    targetValue: Math.max(1, Math.min(1000000, Number(grant.targetValue))),
    status: grant.status,
    deliverableSummary: clampStr(grant.deliverableSummary, 600),
    ownerName: clampStr(grant.ownerName, 120),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };
  if (grant.targetCategory) {
    docData.targetCategory = clampStr(grant.targetCategory, 80);
  }

  try {
    await setDoc(doc(db, 'grants', id), docData);
    return { ...grant, id };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateGrantStatusDoc(grantId: string, status: GrantStatus): Promise<void> {
  const id = sanitizeId(grantId);
  const path = `grants/${id}`;
  try {
    await updateDoc(doc(db, 'grants', id), {
      status,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function createSurveyDoc(survey: Omit<OutcomeSurveySummary, 'id'>): Promise<OutcomeSurveySummary> {
  const id = sanitizeId(`srv-${Date.now()}`);
  const path = `surveys/${id}`;
  try {
    await setDoc(doc(db, 'surveys', id), {
      periodLabel: clampStr(survey.periodLabel, 120),
      dateCollected: normalizeDate(survey.dateCollected),
      responsesCount: Math.max(1, Math.min(100000, Number(survey.responsesCount))),
      belongingPct: Math.max(0, Math.min(100, Number(survey.belongingPct))),
      culturalAppreciationPct: Math.max(0, Math.min(100, Number(survey.culturalAppreciationPct))),
      reducedIsolationPct: Math.max(0, Math.min(100, Number(survey.reducedIsolationPct))),
      leadershipSatisfactionPct: Math.max(0, Math.min(100, Number(survey.leadershipSatisfactionPct))),
      qualitativeHighlight: clampStr(survey.qualitativeHighlight, 600),
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return { ...survey, id };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateAccountRoleDoc(
  accountId: string,
  patch: Partial<StaffAccount>
): Promise<void> {
  const id = sanitizeId(accountId);
  const path = `users/${id}`;
  const clean: Record<string, unknown> = { updatedAt: serverTimestamp() };
  if (patch.role !== undefined) clean.role = patch.role;
  if (patch.managedCategories !== undefined) clean.managedCategories = patch.managedCategories.slice(0, 22);
  if (patch.title !== undefined) clean.title = clampStr(patch.title, 120);
  if (patch.name !== undefined) clean.name = clampStr(patch.name, 120);

  try {
    await updateDoc(doc(db, 'users', id), clean);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function toggleShiftRsvpDoc(
  shiftId: string,
  uid: string,
  volunteerName: string,
  currentlyRsvped: boolean
): Promise<void> {
  const sId = sanitizeId(shiftId);
  const uId = sanitizeId(uid);
  const path = `shifts/${sId}/rsvps/${uId}`;
  try {
    if (currentlyRsvped) {
      await deleteDoc(doc(db, 'shifts', sId, 'rsvps', uId));
    } else {
      await setDoc(doc(db, 'shifts', sId, 'rsvps', uId), {
        userId: uId,
        volunteerName: clampStr(volunteerName, 120),
        createdAt: serverTimestamp(),
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

export async function createShiftDoc(
  shift: Omit<UpcomingShift, 'id' | 'rsvpVolunteerIds'>
): Promise<UpcomingShift> {
  const id = sanitizeId(`shift-${Date.now()}`);
  const path = `shifts/${id}`;
  const docData = {
    title: clampStr(shift.title, 140),
    category: clampStr(shift.category, 80),
    date: normalizeDate(shift.date),
    timeRange: clampStr(shift.timeRange, 80),
    location: clampStr(shift.location, 140),
    leadName: clampStr(shift.leadName, 120),
    spotsTotal: Math.min(500, Math.max(1, Math.round(Number(shift.spotsTotal) || 1))),
    description: clampStr(shift.description, 600),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  };

  try {
    await setDoc(doc(db, 'shifts', id), docData);
    return {
      id,
      title: docData.title,
      category: docData.category as VolunteerCategory,
      date: docData.date,
      timeRange: docData.timeRange,
      location: docData.location,
      leadName: docData.leadName,
      spotsTotal: docData.spotsTotal,
      description: docData.description,
      rsvpVolunteerIds: [],
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function updateShiftDoc(
  shiftId: string,
  shift: Omit<UpcomingShift, 'id' | 'rsvpVolunteerIds'>
): Promise<void> {
  const id = sanitizeId(shiftId);
  const path = `shifts/${id}`;
  const docData = {
    title: clampStr(shift.title, 140),
    category: clampStr(shift.category, 80),
    date: normalizeDate(shift.date),
    timeRange: clampStr(shift.timeRange, 80),
    location: clampStr(shift.location, 140),
    leadName: clampStr(shift.leadName, 120),
    spotsTotal: Math.min(500, Math.max(1, Math.round(Number(shift.spotsTotal) || 1))),
    description: clampStr(shift.description, 600),
    updatedAt: serverTimestamp(),
  };

  try {
    await updateDoc(doc(db, 'shifts', id), docData);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteShiftDoc(shiftId: string): Promise<void> {
  const id = sanitizeId(shiftId);
  const path = `shifts/${id}`;
  try {
    await deleteDoc(doc(db, 'shifts', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

/**
 * Compact one-time starter seed (strictly <= 10 docs total) triggered explicitly by an Admin.
 */
export async function seedStarterCloudRecords(ownerUid: string, ownerName: string): Promise<void> {
  const safeOwner = sanitizeId(ownerUid);
  const batch = writeBatch(db);

  // 1. KPI targets sentinel doc
  batch.set(doc(db, 'settings', 'kpi_targets'), {
    uniqueVolunteers: 150,
    totalHours: 1000,
    retainedTwoYears: 75,
    retainedThreeYears: 30,
    scheduledRegulars: 7,
    programLeads: 5,
    highCommitment120Hrs: 10,
    reportingYear: 2026,
    volunteerHourValueRate: 33.49,
    updatedAt: serverTimestamp(),
  });

  // 2. Two starter volunteer records (operational + isolated private PII)
  batch.set(doc(db, 'volunteers', 'seed-vol-1'), {
    fullName: 'Amina Hassan',
    status: 'Active',
    joinDate: '2024-03-10',
    activeYears: [2024, 2025, 2026],
    scheduleCommitment: 'Weekly Scheduled',
    isProgramLead: true,
    ledCategories: ['Conversation Partner', 'Citizenship'],
    preferredCategories: ['Conversation Partner', 'Citizenship'],
    languages: 'English, Somali, Arabic',
    availabilityNotes: 'Weekly Tuesday & Thursday evenings',
    leadershipInterest: true,
    motivation: 'Supporting newcomers through welcoming conversation groups.',
    ownerUid: safeOwner,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'volunteers_private', 'seed-vol-1'), {
    email: 'amina.hassan@example.org',
    phone: '(614) 555-0142',
    emergencyContact: 'RIC Office',
    ownerUid: safeOwner,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  // 3. Starter shift
  batch.set(doc(db, 'shifts', 'seed-shift-1'), {
    title: 'Saturday Morning Food Pantry Distribution',
    category: 'Food Distribution',
    date: '2026-12-26',
    timeRange: '8:30 AM – 11:30 AM',
    location: 'Main Pantry Hall, West Broad St',
    leadName: 'Amina Hassan',
    spotsTotal: 12,
    description: 'Sort fresh produce and welcome families with warm hospitality.',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  // 4. Starter grant records (3 core grants covering hours, unique volunteers, retention)
  batch.set(doc(db, 'grants', 'seed-grant-1'), {
    grantName: 'Community Service Hours & Match Award',
    funder: 'Ohio Civic Engagement Initiative',
    reportingPeriod: 'Jan 2026 – Dec 2026',
    nextReportDue: '2027-01-15',
    awardAmount: 30000,
    requiredMetricType: 'totalHours',
    targetValue: 1000,
    status: 'On Track',
    deliverableSummary: 'Document 1,000 verified annual volunteer hours across all 22 categories.',
    ownerName: clampStr(ownerName, 120),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'grants', 'seed-grant-2'), {
    grantName: 'New Neighbor Integration Grant',
    funder: 'The Columbus Foundation',
    reportingPeriod: 'Jan 2026 – Dec 2026',
    nextReportDue: '2027-01-31',
    awardAmount: 45000,
    requiredMetricType: 'uniqueVolunteers',
    targetValue: 150,
    status: 'Needs Attention',
    deliverableSummary: 'Engage 150 unique volunteers in at least one meaningful RIC activity.',
    ownerName: clampStr(ownerName, 120),
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  // 5. Starter survey summary + 2 starter attendance entries (total = 9 docs <= 10!)
  batch.set(doc(db, 'surveys', 'seed-survey-1'), {
    periodLabel: 'FY 2026 Annual Volunteer Survey',
    dateCollected: '2026-11-30',
    responsesCount: 68,
    belongingPct: 91,
    culturalAppreciationPct: 94,
    reducedIsolationPct: 84,
    leadershipSatisfactionPct: 88,
    qualitativeHighlight: '“Volunteering at Riverview gave me genuine community and lasting friendships across cultures.”',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'attendance_entries', 'seed-ent-1'), {
    date: '2026-12-10',
    volunteerId: 'seed-vol-1',
    volunteerName: 'Amina Hassan',
    category: 'Conversation Partner',
    hours: 4,
    status: 'Verified',
    notes: 'Evening English conversation circle.',
    loggedBy: clampStr(ownerName, 120),
    ownerUid: safeOwner,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });
  batch.set(doc(db, 'attendance_entries', 'seed-ent-2'), {
    date: '2026-12-12',
    volunteerId: 'seed-vol-1',
    volunteerName: 'Amina Hassan',
    category: 'Citizenship',
    hours: 3,
    status: 'Verified',
    notes: 'Mock naturalization interview coaching.',
    loggedBy: clampStr(ownerName, 120),
    ownerUid: safeOwner,
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, 'starter_seed_batch');
  }
}
