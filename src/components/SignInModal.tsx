import { X, Check, Shield, LogOut } from 'lucide-react';
import { ROLE_DESCRIPTIONS, ROLE_LABELS, StaffAccount } from '../types/ric';

interface SignInModalProps {
  open: boolean;
  isCloudSignedIn: boolean;
  cloudUserEmail?: string | null;
  cloudAccount?: StaffAccount | null;
  authBusy: boolean;
  authError: string | null;
  accounts: StaffAccount[];
  currentAccountId: string;
  onGoogleSignIn: () => void;
  onGoogleSignOut: () => void;
  onSelectPreviewAccount: (accountId: string) => void;
  onClose: () => void;
}

export function SignInModal({
  open,
  isCloudSignedIn,
  cloudUserEmail,
  cloudAccount,
  authBusy,
  authError,
  accounts,
  currentAccountId,
  onGoogleSignIn,
  onGoogleSignOut,
  onSelectPreviewAccount,
  onClose,
}: SignInModalProps) {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#152536]/45 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="signin-title"
    >
      <div className="w-full max-w-lg bg-white border border-[#DCE3E8] rounded-lg overflow-hidden shadow-lg">
        <div className="px-6 py-4 border-b border-[#DCE3E8] flex items-center justify-between">
          <div className="flex items-center gap-2.5">
            <Shield className="w-4 h-4 text-[#1B3B5A]" />
            <h2 id="signin-title" className="font-serif text-lg font-medium text-[#152536]">
              {isCloudSignedIn ? 'Account & Cloud Access' : 'Sign In & Role Access'}
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 text-[#4E6070] hover:text-[#152536] rounded-md hover:bg-[#EFF3F6] cursor-pointer"
            aria-label="Close sign-in dialog"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-6 space-y-5 max-h-[75vh] overflow-y-auto">
          {/* Cloud Auth Block */}
          <div className="p-4 rounded-lg border border-[#DCE3E8] bg-[#F7F9FB] space-y-3">
            <div className="flex items-center justify-between gap-3">
              <div>
                <p className="text-sm font-medium text-[#152536]">
                  {isCloudSignedIn ? 'Connected to Cloud Firestore' : 'Google Account Sign-In'}
                </p>
                <p className="text-xs text-[#4E6070] mt-0.5">
                  {isCloudSignedIn
                    ? `${cloudUserEmail ?? ''}${cloudAccount ? ` · ${ROLE_LABELS[cloudAccount.role]}` : ''}`
                    : 'Sign in with Google to save volunteer records, daily hours, grants, and RBAC roles to Firestore.'}
                </p>
              </div>
              {isCloudSignedIn && (
                <button
                  type="button"
                  onClick={() => {
                    onGoogleSignOut();
                    onClose();
                  }}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-[#4E6070] bg-white border border-[#DCE3E8] hover:text-[#A62626] rounded-md cursor-pointer shrink-0"
                >
                  <LogOut className="w-3.5 h-3.5" /> Sign Out
                </button>
              )}
            </div>

            {!isCloudSignedIn && (
              <button
                type="button"
                disabled={authBusy}
                onClick={onGoogleSignIn}
                className="w-full py-2.5 px-4 text-sm font-medium text-white bg-[#1B3B5A] hover:bg-[#132B42] rounded-md transition-colors disabled:opacity-60 cursor-pointer"
              >
                {authBusy ? 'Signing in...' : 'Sign in with Google'}
              </button>
            )}

            {authError && (
              <p className="text-xs text-[#A62626] bg-[#FCEAEA] px-3 py-2 rounded border border-[#A62626]/20">
                {authError}
              </p>
            )}
          </div>

          {/* Local Role Preview Switcher (only shown when not cloud signed in) */}
          {!isCloudSignedIn && (
            <div className="space-y-3">
              <div className="pt-2 border-t border-[#DCE3E8]">
                <p className="text-xs font-medium text-[#152536] mb-1">
                  Preview Permissions Locally
                </p>
                <p className="text-xs text-[#667887] leading-relaxed">
                  Explore how Volunteer, Program Lead, Coordinator, and Admin roles behave in sample preview mode before signing in.
                </p>
              </div>

              {accounts.map((acc) => {
                const isCurrent = acc.id === currentAccountId;
                return (
                  <button
                    key={acc.id}
                    type="button"
                    onClick={() => {
                      onSelectPreviewAccount(acc.id);
                      onClose();
                    }}
                    className={`w-full text-left p-3.5 rounded-lg border transition-colors cursor-pointer ${
                      isCurrent
                        ? 'bg-[#EDF2F7] border-[#1B3B5A]'
                        : 'bg-[#F7F9FB] border-[#DCE3E8] hover:border-[#1B3B5A]/50'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <p className="text-sm font-medium text-[#152536]">
                          {acc.name}
                          <span className="text-[#667887] font-normal"> · {ROLE_LABELS[acc.role]}</span>
                        </p>
                        <p className="text-xs text-[#4E6070] mt-0.5">{acc.title}</p>
                      </div>
                      {isCurrent && (
                        <span className="inline-flex items-center gap-1 text-xs font-medium text-[#1B3B5A] shrink-0">
                          <Check className="w-3.5 h-3.5" /> Active
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-[#667887] mt-1.5 leading-relaxed">
                      {ROLE_DESCRIPTIONS[acc.role]}
                    </p>
                  </button>
                );
              })}
            </div>
          )}
        </div>

        <div className="px-6 py-3 bg-[#F7F9FB] border-t border-[#DCE3E8] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-1.5 text-xs font-medium text-[#152536] border border-[#DCE3E8] bg-white hover:bg-[#EFF3F6] rounded-md cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
}
