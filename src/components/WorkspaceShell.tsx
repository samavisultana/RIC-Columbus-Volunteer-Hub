import { useState } from 'react';
import {
  LayoutDashboard,
  Target,
  Table2,
  Users,
  BarChart3,
  ShieldCheck,
  CalendarRange,
  BookOpen,
  ExternalLink,
  Menu,
  X,
  UserCircle2,
  ChevronRight,
} from 'lucide-react';
import { ROLE_LABELS, StaffAccount, UserRole, hasPermission } from '../types/ric';

export type WorkspaceTab = 'overview' | 'outcomes' | 'log' | 'volunteers' | 'shifts' | 'reports' | 'admin' | 'quickstart' | 'personal';

interface WorkspaceShellProps {
  account: StaffAccount;
  activeTab: WorkspaceTab;
  isCloudSignedIn: boolean;
  cloudNeedsSeed?: boolean;
  seedingBusy?: boolean;
  pendingSignUps: number;
  pendingEntries: number;
  onSelectTab: (tab: WorkspaceTab) => void;
  onOpenRoleSwitcher: () => void;
  onGoToPublicPortal: () => void;
  onSeedStarterData?: () => void;
  children: React.ReactNode;
}

export function WorkspaceShell({
  account,
  activeTab,
  isCloudSignedIn,
  cloudNeedsSeed,
  seedingBusy,
  pendingSignUps,
  pendingEntries,
  onSelectTab,
  onOpenRoleSwitcher,
  onGoToPublicPortal,
  onSeedStarterData,
  children,
}: WorkspaceShellProps) {
  const [mobileOpen, setMobileOpen] = useState(false);

  const isVolunteerOnly = account.role === UserRole.VOLUNTEER;
  const canViewDashboards = hasPermission(account.role, 'viewAllDashboards');
  const isProgramLead = account.role === UserRole.PROGRAM_LEAD;
  const canManageRoles = hasPermission(account.role, 'manageRoles');

  const navItems: {
    id: WorkspaceTab;
    label: string;
    icon: React.ComponentType<{ className?: string }>;
    visible: boolean;
    count?: number;
  }[] = [
    { id: 'personal', label: 'My Service', icon: UserCircle2, visible: isVolunteerOnly },
    { id: 'overview', label: 'KPI & Grants', icon: LayoutDashboard, visible: canViewDashboards || isProgramLead },
    { id: 'outcomes', label: 'Outcome Model', icon: Target, visible: canViewDashboards || isProgramLead },
    { id: 'log', label: 'Daily Log Sheet', icon: Table2, visible: !isVolunteerOnly, count: pendingEntries },
    { id: 'shifts', label: 'Shifts', icon: CalendarRange, visible: !isVolunteerOnly },
    { id: 'volunteers', label: 'Volunteers', icon: Users, visible: !isVolunteerOnly, count: canViewDashboards ? pendingSignUps : undefined },
    { id: 'reports', label: 'Reports', icon: BarChart3, visible: canViewDashboards || isProgramLead },
    { id: 'admin', label: 'Access & Targets', icon: ShieldCheck, visible: canManageRoles },
    { id: 'quickstart', label: 'Quick Start Sheet', icon: BookOpen, visible: true },
  ];

  const activeLabel = navItems.find((n) => n.id === activeTab)?.label ?? 'Workspace';

  const sidebarContent = (
    <div className="h-full flex flex-col bg-white border-r border-[#DCE3E8]">
      <div className="h-16 px-5 border-b border-[#DCE3E8] flex items-center justify-between">
        <button
          type="button"
          onClick={onGoToPublicPortal}
          className="font-serif text-base font-semibold tracking-tight text-[#152536] text-left cursor-pointer whitespace-nowrap"
        >
          RIC Columbus
        </button>
        <button
          type="button"
          onClick={() => setMobileOpen(false)}
          className="lg:hidden p-1 text-[#4E6070]"
          aria-label="Close navigation menu"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <nav className="flex-1 p-3 space-y-1 overflow-y-auto">
        {navItems
          .filter((item) => item.visible)
          .map((item) => {
            const Icon = item.icon;
            const active = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  onSelectTab(item.id);
                  setMobileOpen(false);
                }}
                className={`w-full flex items-center justify-between gap-2 px-3 py-2.5 text-sm rounded-md transition-colors cursor-pointer whitespace-nowrap ${
                  active
                    ? 'bg-[#EDF2F7] text-[#1B3B5A] font-medium'
                    : 'text-[#4E6070] hover:bg-[#F7F9FB] hover:text-[#152536]'
                }`}
              >
                <span className="flex items-center gap-2.5">
                  <Icon className="w-4 h-4 shrink-0" />
                  <span>{item.label}</span>
                </span>
                {item.count !== undefined && item.count > 0 && (
                  <span className="font-mono text-xs tabular-nums text-[#9A6008]">
                    {item.count}
                  </span>
                )}
              </button>
            );
          })}
      </nav>

      <div className="p-4 border-t border-[#DCE3E8] space-y-3">
        <button
          type="button"
          onClick={onGoToPublicPortal}
          className="w-full flex items-center justify-between px-3 py-2 text-xs font-medium text-[#4E6070] border border-[#DCE3E8] rounded-md hover:bg-[#F7F9FB] hover:text-[#152536] cursor-pointer"
        >
          <span>Public Sign-Up Site</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </button>

        <button
          type="button"
          onClick={onOpenRoleSwitcher}
          className="w-full text-left px-3 py-2 rounded-md bg-[#F7F9FB] hover:bg-[#EFF3F6] transition-colors cursor-pointer"
        >
          <p className="text-xs font-medium text-[#152536] truncate">{account.name}</p>
          <p className="text-xs text-[#667887] truncate">{ROLE_LABELS[account.role]} · Switch role</p>
        </button>
      </div>
    </div>
  );

  return (
    <div className="min-h-screen bg-[#F7F9FB] text-[#152536] flex">
      {/* Desktop Sidebar */}
      <aside className="hidden lg:block w-60 shrink-0 sticky top-0 h-screen no-print">
        {sidebarContent}
      </aside>

      {/* Mobile Drawer */}
      {mobileOpen && (
        <div className="fixed inset-0 z-40 lg:hidden flex no-print">
          <div className="fixed inset-0 bg-[#152536]/40" onClick={() => setMobileOpen(false)} />
          <aside className="relative z-50 w-64 max-w-[80vw] h-full">
            {sidebarContent}
          </aside>
        </div>
      )}

      {/* Main Column */}
      <div className="flex-1 min-w-0 flex flex-col">
        <header className="sticky top-0 z-20 h-16 bg-[#F7F9FB]/95 backdrop-blur-sm border-b border-[#DCE3E8] px-4 sm:px-8 flex items-center justify-between gap-4 no-print">
          <div className="flex items-center gap-3 min-w-0">
            <button
              type="button"
              onClick={() => setMobileOpen(true)}
              className="lg:hidden p-1.5 text-[#4E6070] hover:text-[#152536] border border-[#DCE3E8] rounded-md bg-white cursor-pointer"
              aria-label="Open navigation menu"
            >
              <Menu className="w-4 h-4" />
            </button>
            <div className="flex items-center gap-1.5 text-xs text-[#4E6070] min-w-0">
              <span className="hidden sm:inline whitespace-nowrap">Riverview International Center</span>
              <ChevronRight className="w-3.5 h-3.5 hidden sm:inline shrink-0 text-[#667887]" />
              <span className="font-medium text-[#152536] truncate">{activeLabel}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            {isCloudSignedIn && cloudNeedsSeed && canManageRoles && onSeedStarterData && (
              <button
                type="button"
                disabled={seedingBusy}
                onClick={onSeedStarterData}
                className="px-3 py-1.5 text-xs font-medium text-[#1B3B5A] bg-[#EDF2F7] border border-[#1B3B5A]/30 hover:bg-[#DEE7F0] rounded-md whitespace-nowrap cursor-pointer disabled:opacity-60"
              >
                {seedingBusy ? 'Loading...' : 'Load Starter Data'}
              </button>
            )}
            <button
              type="button"
              onClick={onOpenRoleSwitcher}
              className="px-3 py-1.5 text-xs font-medium text-[#152536] bg-white border border-[#DCE3E8] hover:bg-[#EFF3F6] rounded-md whitespace-nowrap cursor-pointer"
            >
              {isCloudSignedIn ? `${ROLE_LABELS[account.role]} · Account` : `Preview: ${ROLE_LABELS[account.role]} · Sign In`}
            </button>
          </div>
        </header>

        <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-8 py-8">
          {children}
        </main>

        <footer className="px-4 sm:px-8 py-4 border-t border-[#DCE3E8] text-xs text-[#667887] flex flex-col sm:flex-row sm:items-center justify-between gap-2 no-print">
          <span>Riverview International Center Columbus · Volunteer KPI &amp; Grant Hub</span>
          <span>
            {isCloudSignedIn
              ? 'Synced to Cloud Firestore'
              : 'Preview mode — Sign in with Google to save changes to Cloud Firestore'}
          </span>
        </footer>
      </div>
    </div>
  );
}
