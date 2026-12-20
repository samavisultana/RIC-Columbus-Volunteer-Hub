import { useEffect, useMemo, useState } from 'react';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  AppState,
  AttendanceEntry,
  GrantRecord,
  GrantStatus,
  KpiTargets,
  OutcomeSurveySummary,
  StaffAccount,
  UpcomingShift,
  UserRole,
  VolunteerRecord,
  hasPermission,
} from './types/ric';
import { createInitialState } from './data/seedData';
import { computeKpis } from './utils/metrics';
import { PublicPortal } from './components/PublicPortal';
import { WorkspaceShell, WorkspaceTab } from './components/WorkspaceShell';
import { DashboardOverview } from './components/DashboardOverview';
import { OutcomeFramework } from './components/OutcomeFramework';
import { DailyLogSpreadsheet } from './components/DailyLogSpreadsheet';
import { VolunteersAndQueue } from './components/VolunteersAndQueue';
import { ReportsAndAnalytics } from './components/ReportsAndAnalytics';
import { AdminRBAC } from './components/AdminRBAC';
import { ShiftManagement } from './components/ShiftManagement';
import { QuickStartGuide } from './components/QuickStartGuide';
import { PersonalVolunteerView } from './components/PersonalVolunteerView';
import { SignInModal } from './components/SignInModal';
import { auth, signInWithGoogle, signOutUser, testConnection } from './lib/firebase';
import {
  createAttendanceEntry,
  createGrantDoc,
  createShiftDoc,
  createSurveyDoc,
  createVolunteerSignUp,
  deleteShiftDoc,
  ensureUserAccountDoc,
  fetchCloudWorkspace,
  removeAttendanceEntry,
  saveTargets,
  seedStarterCloudRecords,
  toggleShiftRsvpDoc,
  updateAccountRoleDoc,
  updateAttendanceStatus,
  updateGrantStatusDoc,
  updateShiftDoc,
  updateVolunteerFields,
} from './lib/firestoreService';

const STORAGE_KEY = 'ric_columbus_volunteer_hub_v1';

function loadPreviewState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialState();
    const parsed = JSON.parse(raw) as AppState;
    if (!parsed || !Array.isArray(parsed.volunteers) || !Array.isArray(parsed.entries) || !Array.isArray(parsed.grants)) {
      return createInitialState();
    }
    return parsed;
  } catch {
    return createInitialState();
  }
}

export default function App() {
  const [previewState, setPreviewState] = useState<AppState>(loadPreviewState);

  // Firebase Auth & Cloud State
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [cloudAccount, setCloudAccount] = useState<StaffAccount | null>(null);
  const [cloudState, setCloudState] = useState<AppState | null>(null);
  const [cloudLoading, setCloudLoading] = useState(false);
  const [authBusy, setAuthBusy] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);
  const [seedingBusy, setSeedingBusy] = useState(false);

  const [viewMode, setViewMode] = useState<'workspace' | 'public'>('workspace');
  const [activeTab, setActiveTab] = useState<WorkspaceTab>('overview');
  const [showRoleModal, setShowRoleModal] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  const isCloudSignedIn = Boolean(firebaseUser && cloudAccount && cloudState);
  const state = isCloudSignedIn && cloudState ? cloudState : previewState;

  function notify(msg: string) {
    setToast(msg);
    window.setTimeout(() => {
      setToast((current) => (current === msg ? null : current));
    }, 3400);
  }

  // Persist preview mode locally when signed out
  useEffect(() => {
    if (isCloudSignedIn) return;
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(previewState));
    } catch {
      // Ignore quota issues
    }
  }, [previewState, isCloudSignedIn]);

  // Startup connection check & auth listener
  useEffect(() => {
    testConnection();
    const unsub = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (!user) {
        setCloudAccount(null);
        setCloudState(null);
        setAuthReady(true);
        return;
      }

      if (!user.emailVerified) {
        setAuthError('Your Google account email must be verified to access Cloud Firestore.');
        setAuthReady(true);
        return;
      }

      setCloudLoading(true);
      setAuthError(null);
      try {
        const acct = await ensureUserAccountDoc(
          user.uid,
          user.email ?? '',
          user.displayName ?? user.email?.split('@')[0] ?? 'RIC Member'
        );
        const snap = await fetchCloudWorkspace(acct);
        setCloudAccount(acct);
        setCloudState({
          volunteers: snap.volunteers,
          entries: snap.entries,
          shifts: snap.shifts,
          surveys: snap.surveys,
          grants: snap.grants,
          targets: snap.targets ?? {
            uniqueVolunteers: 150,
            totalHours: 1000,
            retainedTwoYears: 75,
            retainedThreeYears: 30,
            scheduledRegulars: 7,
            programLeads: 5,
            highCommitment120Hrs: 10,
            reportingYear: 2026,
            volunteerHourValueRate: 33.49,
          },
          accounts: snap.accounts.length > 0 ? snap.accounts : [acct],
          currentAccountId: acct.id,
        });
        if (acct.role === UserRole.VOLUNTEER) {
          setActiveTab('personal');
        } else {
          setActiveTab('overview');
        }
      } catch (err) {
        setAuthError(err instanceof Error ? err.message : 'Could not load cloud data.');
      } finally {
        setCloudLoading(false);
        setAuthReady(true);
      }
    });

    return () => unsub();
  }, []);

  async function refreshCloud(acct: StaffAccount) {
    const snap = await fetchCloudWorkspace(acct);
    setCloudState((prev) => ({
      volunteers: snap.volunteers,
      entries: snap.entries,
      shifts: snap.shifts,
      surveys: snap.surveys,
      grants: snap.grants,
      targets: snap.targets ?? prev?.targets ?? {
        uniqueVolunteers: 150,
        totalHours: 1000,
        retainedTwoYears: 75,
        retainedThreeYears: 30,
        scheduledRegulars: 7,
        programLeads: 5,
        highCommitment120Hrs: 10,
        reportingYear: 2026,
        volunteerHourValueRate: 33.49,
      },
      accounts: snap.accounts.length > 0 ? snap.accounts : [acct],
      currentAccountId: acct.id,
    }));
  }

  async function handleGoogleSignIn() {
    setAuthBusy(true);
    setAuthError(null);
    try {
      await signInWithGoogle();
      setShowRoleModal(false);
      notify('Signed in with Google. Syncing Cloud Firestore...');
    } catch (err) {
      setAuthError(err instanceof Error ? err.message : 'Google sign-in was cancelled or failed.');
    } finally {
      setAuthBusy(false);
    }
  }

  async function handleGoogleSignOut() {
    try {
      await signOutUser();
      setCloudAccount(null);
      setCloudState(null);
      setActiveTab('overview');
      notify('Signed out. Viewing local preview mode.');
    } catch {
      notify('Could not sign out.');
    }
  }

  async function handleSeedStarterData() {
    if (!firebaseUser || !cloudAccount) return;
    setSeedingBusy(true);
    try {
      await seedStarterCloudRecords(firebaseUser.uid, cloudAccount.name);
      await refreshCloud(cloudAccount);
      notify('Starter volunteer, shift, grant, survey, and KPI target records saved to Firestore.');
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Unable to load starter data.');
    } finally {
      setSeedingBusy(false);
    }
  }

  const currentAccount = useMemo(
    () =>
      isCloudSignedIn && cloudAccount
        ? cloudAccount
        : state.accounts.find((a) => a.id === state.currentAccountId) ?? state.accounts[0],
    [isCloudSignedIn, cloudAccount, state.accounts, state.currentAccountId]
  );

  const kpis = useMemo(() => computeKpis(state), [state]);

  const volunteerHoursMap = useMemo(() => {
    const map = new Map<string, number>();
    kpis.volunteerHours.forEach((v) => map.set(v.volunteerId, v.hours));
    return map;
  }, [kpis.volunteerHours]);

  const linkedVolunteer = useMemo(
    () => state.volunteers.find((v) => v.id === currentAccount.linkedVolunteerId),
    [state.volunteers, currentAccount.linkedVolunteerId]
  );

  const cloudNeedsSeed = Boolean(
    isCloudSignedIn &&
      cloudState &&
      cloudState.volunteers.length === 0 &&
      cloudState.entries.length === 0 &&
      cloudState.grants.length === 0
  );

  function handleSelectPreviewAccount(accountId: string) {
    if (isCloudSignedIn) return;
    const target = previewState.accounts.find((a) => a.id === accountId);
    if (!target) return;
    setPreviewState((prev) => ({ ...prev, currentAccountId: accountId }));
    if (target.role === UserRole.VOLUNTEER) {
      setActiveTab('personal');
    } else if (activeTab === 'personal') {
      setActiveTab('overview');
    } else if (activeTab === 'admin' && !hasPermission(target.role, 'manageRoles')) {
      setActiveTab('overview');
    }
    notify(`Switched preview role to ${target.name} (${target.title}).`);
  }

  async function handleSubmitSignUp(
    payload: Omit<VolunteerRecord, 'id' | 'status' | 'joinDate' | 'activeYears' | 'isProgramLead' | 'ledCategories'>
  ) {
    if (isCloudSignedIn && firebaseUser && cloudAccount) {
      const created = await createVolunteerSignUp(firebaseUser.uid, payload, state.targets.reportingYear);
      setCloudState((prev) => (prev ? { ...prev, volunteers: [created, ...prev.volunteers] } : prev));
      notify(`Sign-up saved to Firestore for ${payload.fullName}.`);
      return;
    }

    const newVol: VolunteerRecord = {
      ...payload,
      id: `vol-${Date.now()}`,
      status: 'Pending',
      joinDate: new Date().toISOString().slice(0, 10),
      activeYears: [state.targets.reportingYear],
      isProgramLead: false,
      ledCategories: [],
    };
    setPreviewState((prev) => ({ ...prev, volunteers: [newVol, ...prev.volunteers] }));
    notify(`Sign-up queued in preview mode for ${payload.fullName}.`);
  }

  async function handleToggleRsvp(shiftId: string) {
    const volId = linkedVolunteer?.id ?? currentAccount.id;
    const shift = state.shifts.find((s) => s.id === shiftId);
    if (!shift) return;
    const already = shift.rsvpVolunteerIds.includes(volId);

    if (isCloudSignedIn && firebaseUser) {
      await toggleShiftRsvpDoc(shiftId, firebaseUser.uid, currentAccount.name, already);
      setCloudState((prev) =>
        prev
          ? {
              ...prev,
              shifts: prev.shifts.map((s) =>
                s.id !== shiftId
                  ? s
                  : {
                      ...s,
                      rsvpVolunteerIds: already
                        ? s.rsvpVolunteerIds.filter((id) => id !== firebaseUser.uid)
                        : [...s.rsvpVolunteerIds, firebaseUser.uid],
                    }
              ),
            }
          : prev
      );
      notify('Shift RSVP saved to Firestore.');
      return;
    }

    setPreviewState((prev) => ({
      ...prev,
      shifts: prev.shifts.map((s) =>
        s.id !== shiftId
          ? s
          : {
              ...s,
              rsvpVolunteerIds: already
                ? s.rsvpVolunteerIds.filter((id) => id !== volId)
                : [...s.rsvpVolunteerIds, volId],
            }
      ),
    }));
    notify('Shift RSVP updated.');
  }

  async function handleAddEntry(entry: Omit<AttendanceEntry, 'id'>) {
    if (isCloudSignedIn && firebaseUser) {
      const created = await createAttendanceEntry(firebaseUser.uid, entry);
      setCloudState((prev) => (prev ? { ...prev, entries: [created, ...prev.entries] } : prev));
      notify(`Saved ${entry.hours.toFixed(1)} hrs for ${entry.volunteerName} to Firestore.`);
      return;
    }

    const newEntry: AttendanceEntry = { ...entry, id: `ent-${Date.now()}` };
    setPreviewState((prev) => ({ ...prev, entries: [newEntry, ...prev.entries] }));
    notify(`Logged ${entry.hours.toFixed(1)} hrs for ${entry.volunteerName}.`);
  }

  function handleLogPersonalHours(entry: Omit<AttendanceEntry, 'id' | 'status' | 'loggedBy'>) {
    void handleAddEntry({
      ...entry,
      status: 'Pending Review',
      loggedBy: currentAccount.name,
    });
  }

  async function handleImportEntries(rawEntries: Omit<AttendanceEntry, 'id' | 'volunteerId'>[]) {
    if (isCloudSignedIn && firebaseUser && cloudAccount) {
      const capped = rawEntries.slice(0, 50);
      for (const r of capped) {
        const match = state.volunteers.find((v) => v.fullName.toLowerCase() === r.volunteerName.toLowerCase());
        await createAttendanceEntry(firebaseUser.uid, {
          ...r,
          volunteerId: match?.id ?? `imp-${Date.now()}`,
        });
      }
      await refreshCloud(cloudAccount);
      notify(`Imported ${capped.length} rows to Firestore.`);
      return;
    }

    setPreviewState((prev) => {
      const nextVols = [...prev.volunteers];
      const nameMap = new Map(nextVols.map((v) => [v.fullName.toLowerCase(), v.id]));
      const created: AttendanceEntry[] = rawEntries.map((r, idx) => {
        let volId = nameMap.get(r.volunteerName.toLowerCase());
        if (!volId) {
          volId = `vol-imp-${Date.now()}-${idx}`;
          nameMap.set(r.volunteerName.toLowerCase(), volId);
          nextVols.push({
            id: volId,
            fullName: r.volunteerName,
            email: 'imported@example.org',
            phone: '',
            status: 'Active',
            joinDate: r.date,
            activeYears: [parseInt(r.date.slice(0, 4), 10) || prev.targets.reportingYear],
            scheduleCommitment: 'Drop-in / Flexible',
            isProgramLead: false,
            ledCategories: [],
            preferredCategories: [r.category],
            languages: 'English',
            availabilityNotes: 'Added via CSV import',
            leadershipInterest: false,
            motivation: '',
          });
        }
        return { ...r, id: `ent-imp-${Date.now()}-${idx}`, volunteerId: volId };
      });
      return { ...prev, volunteers: nextVols, entries: [...created, ...prev.entries] };
    });
    notify(`Imported ${rawEntries.length} attendance rows into the daily spreadsheet.`);
  }

  async function handleToggleVerify(entryId: string) {
    const target = state.entries.find((e) => e.id === entryId);
    if (!target) return;
    const nextStatus = target.status === 'Verified' ? 'Pending Review' : 'Verified';

    if (isCloudSignedIn) {
      await updateAttendanceStatus(entryId, nextStatus);
      setCloudState((prev) =>
        prev
          ? { ...prev, entries: prev.entries.map((e) => (e.id === entryId ? { ...e, status: nextStatus } : e)) }
          : prev
      );
      return;
    }

    setPreviewState((prev) => ({
      ...prev,
      entries: prev.entries.map((e) => (e.id === entryId ? { ...e, status: nextStatus } : e)),
    }));
  }

  async function handleDeleteEntry(entryId: string) {
    if (isCloudSignedIn) {
      await removeAttendanceEntry(entryId);
      setCloudState((prev) => (prev ? { ...prev, entries: prev.entries.filter((e) => e.id !== entryId) } : prev));
      notify('Attendance entry deleted from Firestore.');
      return;
    }

    setPreviewState((prev) => ({ ...prev, entries: prev.entries.filter((e) => e.id !== entryId) }));
    notify('Attendance entry removed.');
  }

  async function handleApproveSignUp(volId: string) {
    if (isCloudSignedIn) {
      await updateVolunteerFields(volId, { status: 'Active' });
      setCloudState((prev) =>
        prev
          ? { ...prev, volunteers: prev.volunteers.map((v) => (v.id === volId ? { ...v, status: 'Active' } : v)) }
          : prev
      );
      notify('Volunteer approved in Firestore.');
      return;
    }

    setPreviewState((prev) => ({
      ...prev,
      volunteers: prev.volunteers.map((v) => (v.id === volId ? { ...v, status: 'Active' } : v)),
    }));
    notify('Volunteer approved and moved to the active roster.');
  }

  async function handleDeclineSignUp(volId: string) {
    if (isCloudSignedIn) {
      await updateVolunteerFields(volId, { status: 'Inactive' });
      setCloudState((prev) =>
        prev
          ? { ...prev, volunteers: prev.volunteers.map((v) => (v.id === volId ? { ...v, status: 'Inactive' } : v)) }
          : prev
      );
      notify('Application archived in Firestore.');
      return;
    }

    setPreviewState((prev) => ({
      ...prev,
      volunteers: prev.volunteers.map((v) => (v.id === volId ? { ...v, status: 'Inactive' } : v)),
    }));
    notify('Application archived.');
  }

  async function handleUpdateVolunteer(volId: string, patch: Partial<VolunteerRecord>) {
    if (isCloudSignedIn) {
      await updateVolunteerFields(volId, patch);
      setCloudState((prev) =>
        prev
          ? { ...prev, volunteers: prev.volunteers.map((v) => (v.id === volId ? { ...v, ...patch } : v)) }
          : prev
      );
      notify('Volunteer profile saved to Firestore.');
      return;
    }

    setPreviewState((prev) => ({
      ...prev,
      volunteers: prev.volunteers.map((v) => (v.id === volId ? { ...v, ...patch } : v)),
    }));
    notify('Volunteer profile updated.');
  }

  async function handleAddSurvey(survey: Omit<OutcomeSurveySummary, 'id'>) {
    if (isCloudSignedIn) {
      const created = await createSurveyDoc(survey);
      setCloudState((prev) => (prev ? { ...prev, surveys: [created, ...prev.surveys] } : prev));
      notify('Outcome survey summary saved to Firestore.');
      return;
    }

    const newSurvey: OutcomeSurveySummary = { ...survey, id: `srv-${Date.now()}` };
    setPreviewState((prev) => ({ ...prev, surveys: [newSurvey, ...prev.surveys] }));
    notify('Outcome survey summary saved.');
  }

  async function handleAddGrant(grant: Omit<GrantRecord, 'id'>) {
    if (isCloudSignedIn) {
      const created = await createGrantDoc(grant);
      setCloudState((prev) => (prev ? { ...prev, grants: [created, ...prev.grants] } : prev));
      notify(`Grant "${grant.grantName}" saved to Firestore.`);
      return;
    }

    const newGrant: GrantRecord = { ...grant, id: `gr-${Date.now()}` };
    setPreviewState((prev) => ({ ...prev, grants: [newGrant, ...prev.grants] }));
    notify(`Added grant tracking record: ${grant.grantName}.`);
  }

  async function handleUpdateGrantStatus(grantId: string, status: GrantStatus) {
    if (isCloudSignedIn) {
      await updateGrantStatusDoc(grantId, status);
      setCloudState((prev) =>
        prev ? { ...prev, grants: prev.grants.map((g) => (g.id === grantId ? { ...g, status } : g)) } : prev
      );
      notify(`Grant status updated to ${status}.`);
      return;
    }

    setPreviewState((prev) => ({
      ...prev,
      grants: prev.grants.map((g) => (g.id === grantId ? { ...g, status } : g)),
    }));
    notify(`Grant status updated to ${status}.`);
  }

  async function handleUpdateAccount(accountId: string, patch: Partial<StaffAccount>) {
    if (isCloudSignedIn) {
      await updateAccountRoleDoc(accountId, patch);
      setCloudState((prev) =>
        prev
          ? { ...prev, accounts: prev.accounts.map((a) => (a.id === accountId ? { ...a, ...patch } : a)) }
          : prev
      );
      notify('Role permissions saved to Firestore.');
      return;
    }

    setPreviewState((prev) => ({
      ...prev,
      accounts: prev.accounts.map((a) => (a.id === accountId ? { ...a, ...patch } : a)),
    }));
    notify('Access permissions updated.');
  }

  async function handleUpdateTargets(targets: KpiTargets) {
    if (isCloudSignedIn) {
      await saveTargets(targets);
      setCloudState((prev) => (prev ? { ...prev, targets } : prev));
      notify('Annual KPI targets saved to Firestore.');
      return;
    }

    setPreviewState((prev) => ({ ...prev, targets }));
    notify('Annual KPI targets updated across all dashboards.');
  }

  function handleExportBackup() {
    const blob = new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `ric-columbus-backup-${state.targets.reportingYear}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    notify('Data backup downloaded.');
  }

  function handleResetDemoData() {
    if (isCloudSignedIn) {
      notify('Reset is disabled in Cloud Firestore mode to protect live records.');
      return;
    }
    const fresh = createInitialState();
    setPreviewState(fresh);
    setActiveTab('overview');
    notify('Sample preview dataset restored.');
  }

  const canManageAll = hasPermission(currentAccount.role, 'manageAllEntries');
  const canImportExport = hasPermission(currentAccount.role, 'importExportCsv');
  const canViewPii = hasPermission(currentAccount.role, 'viewVolunteerPII');
  const canApproveSignUps = hasPermission(currentAccount.role, 'approveSignUps');
  const canEditSurveys = hasPermission(currentAccount.role, 'editOutcomeSurveys');
  const canManageRoles = hasPermission(currentAccount.role, 'manageRoles');
  const canManageGrants = currentAccount.role === UserRole.ADMIN || currentAccount.role === UserRole.COORDINATOR;
  const isProgramLeadOnly = currentAccount.role === UserRole.PROGRAM_LEAD;

  if (!authReady || cloudLoading) {
    return (
      <div className="min-h-screen bg-[#F7F9FB] flex items-center justify-center p-6">
        <p className="text-sm text-[#4E6070]">Loading Riverview International Center Volunteer Hub...</p>
      </div>
    );
  }

  return (
    <>
      {viewMode === 'public' ? (
        <PublicPortal
          shifts={state.shifts}
          currentVolunteerId={linkedVolunteer?.id ?? currentAccount.id}
          onEnterWorkspace={() => {
            setViewMode('workspace');
            if (currentAccount.role === UserRole.VOLUNTEER) {
              setActiveTab('personal');
            }
          }}
          onSubmitSignUp={handleSubmitSignUp}
          onToggleRsvp={handleToggleRsvp}
        />
      ) : (
        <WorkspaceShell
          account={currentAccount}
          activeTab={activeTab}
          isCloudSignedIn={isCloudSignedIn}
          cloudNeedsSeed={cloudNeedsSeed}
          seedingBusy={seedingBusy}
          pendingSignUps={kpis.pendingSignUpsCount}
          pendingEntries={kpis.pendingEntriesCount}
          onSelectTab={setActiveTab}
          onOpenRoleSwitcher={() => setShowRoleModal(true)}
          onGoToPublicPortal={() => setViewMode('public')}
          onSeedStarterData={handleSeedStarterData}
        >
          {activeTab === 'personal' && (
            <PersonalVolunteerView
              account={currentAccount}
              volunteer={linkedVolunteer}
              entries={state.entries}
              shifts={state.shifts}
              reportingYear={state.targets.reportingYear}
              onLogPersonalHours={handleLogPersonalHours}
              onToggleRsvp={handleToggleRsvp}
            />
          )}

          {activeTab === 'overview' && (
            <DashboardOverview
              kpis={kpis}
              targets={state.targets}
              canManageGrants={canManageGrants}
              isProgramLeadOnly={isProgramLeadOnly}
              managedCategories={currentAccount.managedCategories}
              onNavigateTab={(tab) => setActiveTab(tab as WorkspaceTab)}
              onAddGrant={handleAddGrant}
              onUpdateGrantStatus={handleUpdateGrantStatus}
            />
          )}

          {activeTab === 'outcomes' && (
            <OutcomeFramework
              kpis={kpis}
              targets={state.targets}
              surveys={state.surveys}
              canEditSurveys={canEditSurveys}
              onAddSurvey={handleAddSurvey}
            />
          )}

          {activeTab === 'log' && (
            <DailyLogSpreadsheet
              entries={state.entries}
              volunteers={state.volunteers}
              actorName={currentAccount.name}
              canManageAll={canManageAll}
              canImportExport={canImportExport}
              managedCategories={currentAccount.managedCategories}
              onAddEntry={handleAddEntry}
              onImportEntries={handleImportEntries}
              onToggleVerify={handleToggleVerify}
              onDeleteEntry={handleDeleteEntry}
            />
          )}

          {activeTab === 'volunteers' && (
            <VolunteersAndQueue
              volunteers={state.volunteers}
              volunteerHoursMap={volunteerHoursMap}
              canViewPii={canViewPii}
              canApproveSignUps={canApproveSignUps}
              canEditDirectory={canManageGrants}
              managedCategories={isProgramLeadOnly ? currentAccount.managedCategories : undefined}
              onApproveSignUp={handleApproveSignUp}
              onDeclineSignUp={handleDeclineSignUp}
              onUpdateVolunteer={handleUpdateVolunteer}
            />
          )}

          {activeTab === 'shifts' && (
            <ShiftManagement
              shifts={state.shifts}
              volunteers={state.volunteers}
              canManageShifts={canManageGrants}
              onCreateShift={async (payload: Omit<UpcomingShift, 'id' | 'rsvpVolunteerIds'>) => {
                if (isCloudSignedIn) {
                  const created = await createShiftDoc(payload);
                  setCloudState((prev) => (prev ? { ...prev, shifts: [...prev.shifts, created] } : prev));
                  notify(`Shift "${payload.title}" published to Firestore.`);
                  return;
                }
                const created: UpcomingShift = {
                  ...payload,
                  id: `shift-${Date.now()}`,
                  rsvpVolunteerIds: [],
                };
                setPreviewState((prev) => ({ ...prev, shifts: [...prev.shifts, created] }));
                notify(`Shift "${payload.title}" published to public portal.`);
              }}
              onUpdateShift={async (shiftId: string, payload: Omit<UpcomingShift, 'id' | 'rsvpVolunteerIds'>) => {
                if (isCloudSignedIn) {
                  await updateShiftDoc(shiftId, payload);
                  setCloudState((prev) =>
                    prev
                      ? {
                          ...prev,
                          shifts: prev.shifts.map((s) =>
                            s.id === shiftId ? { ...s, ...payload } : s
                          ),
                        }
                      : prev
                  );
                  notify(`Shift "${payload.title}" updated in Firestore.`);
                  return;
                }
                setPreviewState((prev) => ({
                  ...prev,
                  shifts: prev.shifts.map((s) => (s.id === shiftId ? { ...s, ...payload } : s)),
                }));
                notify(`Shift "${payload.title}" updated.`);
              }}
              onDeleteShift={async (shiftId: string) => {
                if (isCloudSignedIn) {
                  await deleteShiftDoc(shiftId);
                  setCloudState((prev) =>
                    prev ? { ...prev, shifts: prev.shifts.filter((s) => s.id !== shiftId) } : prev
                  );
                  notify('Shift deleted from Firestore.');
                  return;
                }
                setPreviewState((prev) => ({
                  ...prev,
                  shifts: prev.shifts.filter((s) => s.id !== shiftId),
                }));
                notify('Shift removed.');
              }}
            />
          )}

          {activeTab === 'reports' && (
            <ReportsAndAnalytics kpis={kpis} targets={state.targets} />
          )}

          {activeTab === 'admin' && canManageRoles && (
            <AdminRBAC
              accounts={state.accounts}
              targets={state.targets}
              canManageRoles={canManageRoles}
              onUpdateAccount={handleUpdateAccount}
              onUpdateTargets={handleUpdateTargets}
              onExportBackup={handleExportBackup}
              onResetDemoData={handleResetDemoData}
            />
          )}

          {activeTab === 'quickstart' && (
            <QuickStartGuide targets={state.targets} />
          )}
        </WorkspaceShell>
      )}

      <SignInModal
        open={showRoleModal}
        isCloudSignedIn={isCloudSignedIn}
        cloudUserEmail={firebaseUser?.email}
        cloudAccount={cloudAccount}
        authBusy={authBusy}
        authError={authError}
        accounts={previewState.accounts}
        currentAccountId={previewState.currentAccountId}
        onGoogleSignIn={handleGoogleSignIn}
        onGoogleSignOut={handleGoogleSignOut}
        onSelectPreviewAccount={handleSelectPreviewAccount}
        onClose={() => setShowRoleModal(false)}
      />

      {toast && (
        <div
          role="status"
          className="fixed bottom-5 right-5 z-50 px-4 py-2.5 bg-[#152536] text-white text-xs font-medium rounded-md shadow-lg max-w-sm no-print"
        >
          {toast}
        </div>
      )}
    </>
  );
}
