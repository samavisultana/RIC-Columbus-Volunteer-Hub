import { useState } from 'react';
import { Check, Minus, RotateCcw, Download } from 'lucide-react';
import {
  KpiTargets,
  PERMISSION_LABELS,
  ROLE_LABELS,
  ROLE_PERMISSIONS,
  StaffAccount,
  UserRole,
  VOLUNTEER_CATEGORIES,
  VolunteerCategory,
} from '../types/ric';

interface AdminRBACProps {
  accounts: StaffAccount[];
  targets: KpiTargets;
  canManageRoles: boolean;
  onUpdateAccount: (accountId: string, patch: Partial<StaffAccount>) => void;
  onUpdateTargets: (targets: KpiTargets) => void;
  onExportBackup: () => void;
  onResetDemoData: () => void;
}

export function AdminRBAC({
  accounts,
  targets,
  canManageRoles,
  onUpdateAccount,
  onUpdateTargets,
  onExportBackup,
  onResetDemoData,
}: AdminRBACProps) {
  const [draftTargets, setDraftTargets] = useState<KpiTargets>(targets);
  const [savedNotice, setSavedNotice] = useState(false);
  const [confirmReset, setConfirmReset] = useState(false);

  const roles = [UserRole.VOLUNTEER, UserRole.PROGRAM_LEAD, UserRole.COORDINATOR, UserRole.ADMIN];

  function toggleAccountCategory(acc: StaffAccount, cat: VolunteerCategory) {
    const next = acc.managedCategories.includes(cat)
      ? acc.managedCategories.filter((c) => c !== cat)
      : [...acc.managedCategories, cat];
    onUpdateAccount(acc.id, { managedCategories: next });
  }

  function handleSaveTargets(e: React.FormEvent) {
    e.preventDefault();
    onUpdateTargets(draftTargets);
    setSavedNotice(true);
    setTimeout(() => setSavedNotice(false), 2500);
  }

  return (
    <div className="space-y-8">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4">
        <div>
          <p className="text-xs text-[#4E6070] mb-1">Governance &amp; Configuration</p>
          <h1 className="font-serif text-3xl font-medium text-[#152536]">
            Role-Based Access &amp; KPI Targets
          </h1>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={onExportBackup}
            className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#152536] bg-white border border-[#DCE3E8] hover:bg-[#EFF3F6] rounded-md cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" /> Backup JSON
          </button>
          {canManageRoles && (
            confirmReset ? (
              <div className="inline-flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => {
                    onResetDemoData();
                    setConfirmReset(false);
                  }}
                  className="px-3 py-2 text-xs font-medium text-white bg-[#A62626] rounded-md cursor-pointer"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmReset(false)}
                  className="px-3 py-2 text-xs font-medium border border-[#DCE3E8] rounded-md cursor-pointer"
                >
                  Cancel
                </button>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => setConfirmReset(true)}
                className="inline-flex items-center gap-1.5 px-3 py-2 text-xs font-medium text-[#4E6070] bg-white border border-[#DCE3E8] hover:text-[#A62626] rounded-md cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" /> Reset Data
              </button>
            )
          )}
        </div>
      </div>

      {/* Staff Role Assignments */}
      <section className="bg-white border border-[#DCE3E8] rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-[#DCE3E8]">
          <h2 className="font-serif text-xl font-medium text-[#152536]">
            User Roles &amp; Category Scope
          </h2>
          <p className="text-xs text-[#667887] mt-0.5">
            Assign RBAC roles and define which of the 22 categories Program Leads manage.
          </p>
        </div>

        <div className="divide-y divide-[#DCE3E8]">
          {accounts.map((acc) => (
            <div key={acc.id} className="p-6 space-y-3">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div>
                  <p className="text-sm font-medium text-[#152536]">{acc.name}</p>
                  <p className="text-xs text-[#667887]">
                    {acc.title} · {acc.email}
                  </p>
                </div>
                <select
                  disabled={!canManageRoles}
                  value={acc.role}
                  onChange={(e) => onUpdateAccount(acc.id, { role: e.target.value as UserRole })}
                  className="px-3 py-1.5 text-xs font-medium bg-[#F7F9FB] border border-[#DCE3E8] rounded-md self-start sm:self-auto disabled:opacity-60 cursor-pointer"
                >
                  {roles.map((r) => (
                    <option key={r} value={r}>{ROLE_LABELS[r]}</option>
                  ))}
                </select>
              </div>

              {acc.role === UserRole.PROGRAM_LEAD && (
                <div>
                  <p className="text-xs text-[#4E6070] mb-2">
                    Assigned Program Lead Categories ({acc.managedCategories.length} selected):
                  </p>
                  <div className="flex flex-wrap gap-1.5">
                    {VOLUNTEER_CATEGORIES.map((cat) => {
                      const active = acc.managedCategories.includes(cat);
                      return (
                        <button
                          key={cat}
                          type="button"
                          disabled={!canManageRoles}
                          onClick={() => toggleAccountCategory(acc, cat)}
                          className={`px-2.5 py-1 text-xs rounded border transition-colors cursor-pointer disabled:opacity-60 ${
                            active
                              ? 'bg-[#EDF2F7] border-[#1B3B5A] text-[#1B3B5A] font-medium'
                              : 'bg-[#F7F9FB] border-[#DCE3E8] text-[#667887] hover:text-[#152536]'
                          }`}
                        >
                          {cat}
                        </button>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      {/* Permission Matrix */}
      <section className="bg-white border border-[#DCE3E8] rounded-lg overflow-hidden">
        <div className="px-6 py-4 border-b border-[#DCE3E8]">
          <h2 className="font-serif text-xl font-medium text-[#152536]">Permission Matrix</h2>
          <p className="text-xs text-[#667887] mt-0.5">
            Enforced access rules applied across navigation, contact info privacy, CSV workflows, and grant dashboards.
          </p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-[#DCE3E8] bg-[#F7F9FB] text-left text-xs font-medium text-[#4E6070]">
                <th className="py-3 px-6">Capability</th>
                {roles.map((r) => (
                  <th key={r} className="py-3 px-4 text-center whitespace-nowrap">{ROLE_LABELS[r]}</th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#DCE3E8]">
              {PERMISSION_LABELS.map((perm) => (
                <tr key={perm.key} className="hover:bg-[#F7F9FB]">
                  <td className="py-3 px-6">
                    <p className="font-medium text-[#152536] text-xs">{perm.label}</p>
                    <p className="text-xs text-[#667887]">{perm.description}</p>
                  </td>
                  {roles.map((r) => (
                    <td key={r} className="py-3 px-4 text-center">
                      {ROLE_PERMISSIONS[r][perm.key] ? (
                        <Check className="w-4 h-4 text-[#1B3B5A] mx-auto" aria-label="Allowed" />
                      ) : (
                        <Minus className="w-4 h-4 text-[#C2CDD6] mx-auto" aria-label="Restricted" />
                      )}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      {/* Editable KPI & Grant Match Targets */}
      <section className="bg-white border border-[#DCE3E8] rounded-lg p-6">
        <div className="flex items-baseline justify-between gap-4 mb-5">
          <div>
            <h2 className="font-serif text-xl font-medium text-[#152536]">Annual KPI Targets &amp; Valuation</h2>
            <p className="text-xs text-[#667887] mt-0.5">
              Changes update progress bars across the KPI, Grant, and Outcome dashboards immediately.
            </p>
          </div>
          {savedNotice && <span className="text-xs font-medium text-[#1B3B5A]">Targets saved</span>}
        </div>

        <form onSubmit={handleSaveTargets} className="space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {[
              { key: 'totalHours', label: 'Total Volunteer Hours Target' },
              { key: 'uniqueVolunteers', label: 'Unique Volunteers Target' },
              { key: 'retainedTwoYears', label: '2-Year Retention Target' },
              { key: 'retainedThreeYears', label: '3-Year Retention Target' },
              { key: 'scheduledRegulars', label: 'Weekly/Monthly Regulars' },
              { key: 'programLeads', label: 'Program Leads Target' },
              { key: 'highCommitment120Hrs', label: '120+ Hr/Yr Volunteers' },
              { key: 'volunteerHourValueRate', label: 'In-Kind Rate ($/hr)', step: '0.01' },
            ].map((field) => (
              <div key={field.key}>
                <label className="block text-xs font-medium text-[#152536] mb-1">
                  {field.label}
                </label>
                <input
                  type="number"
                  step={field.step ?? '1'}
                  min="1"
                  disabled={!canManageRoles}
                  value={draftTargets[field.key as keyof KpiTargets]}
                  onChange={(e) =>
                    setDraftTargets((prev) => ({
                      ...prev,
                      [field.key]: Number(e.target.value) || 0,
                    }))
                  }
                  className="w-full px-3 py-2 text-sm bg-[#F7F9FB] border border-[#DCE3E8] rounded-md font-mono tabular-nums disabled:opacity-60"
                />
              </div>
            ))}
          </div>

          {canManageRoles && (
            <div className="flex justify-end">
              <button
                type="submit"
                className="px-5 py-2 text-xs font-medium text-white bg-[#1B3B5A] hover:bg-[#132B42] rounded-md cursor-pointer"
              >
                Save KPI Targets
              </button>
            </div>
          )}
        </form>
      </section>
    </div>
  );
}
