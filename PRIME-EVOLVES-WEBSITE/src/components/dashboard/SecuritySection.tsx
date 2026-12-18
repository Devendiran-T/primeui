import React from 'react';
import { Link } from 'react-router-dom';
import { KeyRound, LogOut, MailCheck, Monitor } from 'lucide-react';
import type { UserProfileData } from '../../types/dashboard';

interface SecuritySectionProps {
  profile: UserProfileData | null;
  onOpenLogout: () => void;
}

export const SecuritySection: React.FC<SecuritySectionProps> = ({
  profile,
  onOpenLogout,
}) => {
  return (
    <div className="space-y-4">
      <div className="feature-card-surface rounded-2xl p-6">
        <h2 className="font-display text-lg font-bold tracking-wider text-white uppercase">
          ACCOUNT SECURITY
        </h2>
        <p className="mt-1 text-xs text-[#C9B8E8]">
          Review your account verification, password management, and session options.
        </p>

        <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          <div className="rounded-xl border border-white/10 bg-[#080412]/80 p-4">
            <div className="flex items-center gap-2.5">
              <MailCheck className="h-5 w-5 text-[#D79EFF]" />
              <h3 className="font-display text-xs font-bold text-white uppercase">
                Email Verification Status
              </h3>
            </div>
            <p className="mt-2 text-xs text-[#C9B8E8]">
              {profile?.emailVerified === true
                ? 'Verified'
                : profile?.emailVerified === false
                  ? 'Pending Verification'
                  : 'Not Available'}
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#080412]/80 p-4">
            <div className="flex items-center gap-2.5">
              <KeyRound className="h-5 w-5 text-[#D79EFF]" />
              <h3 className="font-display text-xs font-bold text-white uppercase">
                Password Management
              </h3>
            </div>
            <p className="mt-2 text-xs text-[#C9B8E8]">
              Update your account password through the password reset flow.
            </p>
            <Link
              to="/reset-password"
              className="mt-3 inline-block rounded-full border border-[#9B46FF]/50 bg-[#8B20FF]/20 px-4 py-1.5 text-[11px] font-semibold text-white hover:bg-[#8B20FF]/35"
            >
              Change Password
            </Link>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#080412]/80 p-4">
            <div className="flex items-center gap-2.5">
              <Monitor className="h-5 w-5 text-[#D79EFF]" />
              <h3 className="font-display text-xs font-bold text-white uppercase">
                Active Session Information
              </h3>
            </div>
            <p className="mt-2 text-xs text-[#C9B8E8]">
              Current browser session active. Last login:{' '}
              <strong className="text-white">{profile?.lastLogin ?? 'Not Available'}</strong>
            </p>
          </div>

          <div className="rounded-xl border border-white/10 bg-[#080412]/80 p-4">
            <div className="flex items-center gap-2.5">
              <LogOut className="h-5 w-5 text-rose-400" />
              <h3 className="font-display text-xs font-bold text-white uppercase">
                Session Control
              </h3>
            </div>
            <p className="mt-2 text-xs text-[#C9B8E8]">
              Sign out of your current PRIME EVOLVES session.
            </p>
            <button
              type="button"
              onClick={onOpenLogout}
              className="mt-3 rounded-full border border-rose-500/45 bg-rose-500/15 px-4 py-1.5 text-[11px] font-semibold text-rose-200 hover:bg-rose-500/25"
            >
              Sign Out
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
