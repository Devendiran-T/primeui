import React from 'react';
import { Activity, AlertCircle, CheckCircle2, CreditCard, ShieldCheck } from 'lucide-react';
import type { AccountActivityItem, UserProfileData } from '../../types/dashboard';

interface OverviewSectionProps {
  profile: UserProfileData | null;
  activity: AccountActivityItem[];
  isLoading: boolean;
  error: string | null;
}

export const OverviewSection: React.FC<OverviewSectionProps> = ({
  profile,
  activity,
  isLoading,
  error,
}) => {
  if (isLoading) {
    return (
      <div className="space-y-4" aria-busy="true">
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-28 animate-pulse rounded-2xl bg-white/5" />
          ))}
        </div>
      </div>
    );
  }

  const cards = [
    {
      label: 'Account Status',
      value: profile?.accountStatus ?? 'Not Available',
      Icon: ShieldCheck,
    },
    {
      label: 'Account Verification',
      value: profile?.verificationStatus ?? 'Not Available',
      Icon: CheckCircle2,
    },
    {
      label: 'Total Transactions',
      value:
        profile?.totalTransactions !== null && profile?.totalTransactions !== undefined
          ? String(profile.totalTransactions)
          : 'Not Available',
      Icon: CreditCard,
    },
    {
      label: 'Recent Account Activity',
      value: activity.length > 0 ? `${activity.length} events` : 'No Recent Activity',
      Icon: Activity,
    },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="font-display text-xl font-extrabold tracking-wider text-white uppercase sm:text-2xl">
          WELCOME TO YOUR DASHBOARD
        </h2>
        <p className="mt-1 text-xs text-[#C9B8E8] sm:text-sm">
          Review your account status, recent activity, and personal preferences.
        </p>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 rounded-xl border border-amber-400/35 bg-amber-500/10 p-3.5 text-xs text-amber-100">
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-amber-300" />
          <span>
            Account backend is not connected ({error}). Summary fields reflect actual
            available data only.
          </span>
        </div>
      )}

      {/* 4 Summary Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {cards.map(({ label, value, Icon }) => (
          <article key={label} className="feature-card-surface rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-[#A996CC]">{label}</span>
              <Icon className="h-4 w-4 text-[#B44CFF]" />
            </div>
            <p className="font-display mt-3 text-lg font-bold text-white">{value}</p>
          </article>
        ))}
      </div>

      {/* Account Status Details Section */}
      <section className="feature-card-surface rounded-2xl p-5">
        <h3 className="font-display text-xs font-bold tracking-wider text-white uppercase">
          Account Status Details
        </h3>
        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {[
            { label: 'Account ID', value: profile?.id ?? 'Not Available' },
            { label: 'Account Creation Date', value: profile?.createdAt ?? 'Not Available' },
            { label: 'Verification Status', value: profile?.verificationStatus ?? 'Not Available' },
            { label: 'Account Status', value: profile?.accountStatus ?? 'Not Available' },
            { label: 'Last Login', value: profile?.lastLogin ?? 'Not Available' },
          ].map((item) => (
            <div
              key={item.label}
              className="rounded-xl border border-white/10 bg-[#080412]/80 p-3"
            >
              <p className="text-[10px] font-semibold tracking-wider text-[#A996CC] uppercase">
                {item.label}
              </p>
              <p className="mt-1 text-xs font-semibold text-white">{item.value}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
};
