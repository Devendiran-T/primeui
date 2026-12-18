import React, { useCallback, useEffect, useState } from 'react';
import {
  Activity,
  AlertCircle,
  CheckCircle2,
  KeyRound,
  Lock,
  Monitor,
  Shield,
  ShieldCheck,
  Smartphone,
} from 'lucide-react';
import { GalaxyBackground } from '../components/landing/GalaxyBackground';
import { Navbar } from '../components/landing/Navbar';
import {
  securityApi,
  type ActiveSessionItem,
  type SecurityActivityItem,
  type SecurityOverviewData,
  type TwoFactorStatusData,
} from '../services/securityApi';

type SecTab = 'overview' | 'sessions' | 'activity' | 'password' | '2fa';

const TABS: Array<{ id: SecTab; label: string; Icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Security Overview', Icon: Shield },
  { id: 'sessions', label: 'Active Sessions', Icon: Monitor },
  { id: 'activity', label: 'Login Activity', Icon: Activity },
  { id: 'password', label: 'Password & Authentication', Icon: KeyRound },
  { id: '2fa', label: 'Two-Factor Authentication', Icon: Smartphone },
];

export const SecurityPage: React.FC = () => {
  const [tab, setTab] = useState<SecTab>('overview');
  const [overview, setOverview] = useState<SecurityOverviewData | null>(null);
  const [sessions, setSessions] = useState<ActiveSessionItem[]>([]);
  const [activity, setActivity] = useState<SecurityActivityItem[]>([]);
  const [twoFactor, setTwoFactor] = useState<TwoFactorStatusData | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Confirm dialogs
  const [confirmAction, setConfirmAction] = useState<{
    title: string;
    description: string;
    onConfirm: () => Promise<void>;
  } | null>(null);

  // Password form
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // 2FA setup
  const [setupKey, setSetupKey] = useState<string | null>(null);
  const [verifyCode, setVerifyCode] = useState('');
  const [recoveryCodes, setRecoveryCodes] = useState<string[] | null>(null);

  const loadAll = useCallback(async () => {
    try {
      const [ov, sess, act, tf] = await Promise.all([
        securityApi.getOverview(),
        securityApi.getSessions(),
        securityApi.getLoginActivity(),
        securityApi.get2faStatus(),
      ]);
      setOverview(ov);
      setSessions(sess.sessions);
      setActivity(act.activity);
      setTwoFactor(tf);
    } catch {
      // ignore
    }
  }, []);

  useEffect(() => {
    void loadAll();
  }, [loadAll]);

  const handlePasswordSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      const res = await securityApi.changePassword({ newPassword, confirmPassword });
      setNewPassword('');
      setConfirmPassword('');
      setFeedback({ type: 'success', text: res.message });
      await loadAll();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to update password.',
      });
    }
  };

  const handleStart2fa = async () => {
    setFeedback(null);
    const res = await securityApi.setup2fa('totp');
    setSetupKey(res.setupKey);
  };

  const handleVerify2fa = async () => {
    setFeedback(null);
    try {
      const res = await securityApi.verify2faSetup(verifyCode);
      setSetupKey(null);
      setVerifyCode('');
      setRecoveryCodes(res.recoveryCodes ?? null);
      setFeedback({ type: 'success', text: 'Two-factor authentication activated.' });
      await loadAll();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Verification failed.',
      });
    }
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-hidden bg-[#03020A] text-white">
      <GalaxyBackground />
      <Navbar />

      <main className="relative z-10 mx-auto w-full max-w-[1280px] flex-1 space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B44CFF] uppercase">
            PRIME EVOLVES · SECURITY
          </p>
          <h1 className="font-display mt-1 text-2xl font-extrabold tracking-wider text-white uppercase sm:text-3xl">
            Security &amp; Session Management
          </h1>
        </div>

        <div className="flex flex-wrap gap-2">
          {TABS.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setTab(id);
                setFeedback(null);
              }}
              aria-pressed={tab === id}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                tab === id
                  ? 'border-[#B44CFF] bg-[#8B20FF]/25 text-white'
                  : 'border-white/10 bg-[#0D061B] text-[#C9B8E8] hover:border-[#9B46FF]/45'
              }`}
            >
              <Icon className="h-3.5 w-3.5 text-[#D79EFF]" />
              <span>{label}</span>
            </button>
          ))}
        </div>

        {feedback && (
          <div
            role="alert"
            className={`flex items-start gap-2 rounded-xl border p-3.5 text-xs ${
              feedback.type === 'success'
                ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-200'
                : 'border-rose-500/45 bg-rose-500/15 text-rose-200'
            }`}
          >
            {feedback.type === 'success' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            )}
            <span>{feedback.text}</span>
          </div>
        )}

        {tab === 'overview' && overview && (
          <section className="feature-card-surface grid grid-cols-1 gap-4 rounded-2xl p-6 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { label: 'Account Status', value: overview.account_status },
              { label: 'Email Verification', value: overview.email_verified ? 'Verified' : 'Unverified' },
              { label: 'Phone Verification', value: overview.phone_verified ? 'Verified' : 'Unverified' },
              { label: 'Two-Factor Authentication', value: overview.two_factor_enabled ? 'Enabled' : 'Disabled' },
              { label: 'Active Sessions', value: String(overview.active_session_count) },
              { label: 'Last Login', value: overview.last_login_at || 'Not Available' },
            ].map((item) => (
              <div key={item.label} className="rounded-xl border border-white/10 bg-[#080412]/80 p-4">
                <p className="text-[10px] font-semibold text-[#A996CC] uppercase">{item.label}</p>
                <p className="font-display mt-1 text-base font-bold text-white">{item.value}</p>
              </div>
            ))}
          </section>
        )}

        {tab === 'sessions' && (
          <section className="feature-card-surface space-y-4 rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="font-display text-sm font-bold text-white uppercase">
                Active Website Sessions ({sessions.length})
              </h2>
              {sessions.length > 1 && (
                <button
                  type="button"
                  onClick={() =>
                    setConfirmAction({
                      title: 'Log out from all other sessions?',
                      description: 'All active sessions except your current one will be revoked.',
                      onConfirm: async () => {
                        await securityApi.revokeOtherSessions();
                        setFeedback({ type: 'success', text: 'All other sessions revoked.' });
                        await loadAll();
                      },
                    })
                  }
                  className="rounded-full border border-rose-500/45 bg-rose-500/15 px-4 py-1.5 text-xs font-semibold text-rose-200"
                >
                  Log Out Other Sessions
                </button>
              )}
            </div>

            {sessions.length === 0 ? (
              <p className="text-xs text-[#A996CC]">No active server-side session records found.</p>
            ) : (
              <div className="space-y-2.5">
                {sessions.map((s) => (
                  <div
                    key={s.id}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-white/10 bg-[#080412]/80 p-4 text-xs"
                  >
                    <div>
                      <p className="font-bold text-white">
                        {s.device_type} · {s.browser} ({s.os})
                      </p>
                      <p className="text-[#A996CC]">
                        Last active: {new Date(s.last_active_at).toLocaleString()}
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={() =>
                        setConfirmAction({
                          title: 'Revoke this session?',
                          description: 'This device will be signed out immediately.',
                          onConfirm: async () => {
                            await securityApi.revokeSession(s.id);
                            setFeedback({ type: 'success', text: 'Session revoked.' });
                            await loadAll();
                          },
                        })
                      }
                      className="rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-1 text-[11px] font-semibold text-rose-200"
                    >
                      Revoke
                    </button>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {tab === 'activity' && (
          <section className="feature-card-surface space-y-3 rounded-2xl p-6">
            <h2 className="font-display text-sm font-bold text-white uppercase">
              Recent Login &amp; Security Activity
            </h2>
            {activity.length === 0 ? (
              <p className="text-xs text-[#A996CC]">No security activity recorded yet.</p>
            ) : (
              <div className="space-y-2">
                {activity.map((a) => (
                  <div
                    key={a.id}
                    className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/10 bg-[#080412]/80 px-4 py-3 text-xs"
                  >
                    <div>
                      <span className="font-bold text-[#D79EFF]">{a.event_type}</span>
                      <p className="text-[#C9B8E8]">{a.details || a.device_info || '—'}</p>
                    </div>
                    <div className="text-right text-[10px] text-[#A996CC]">
                      <span className="uppercase">{a.result}</span>
                      <p>{new Date(a.created_at).toLocaleString()}</p>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>
        )}

        {tab === 'password' && (
          <section className="feature-card-surface rounded-2xl p-6">
            <form onSubmit={handlePasswordSubmit} className="max-w-md space-y-3">
              <div className="flex items-center gap-2">
                <Lock className="h-4 w-4 text-[#D79EFF]" />
                <h2 className="font-display text-sm font-bold text-white uppercase">
                  Change Password
                </h2>
              </div>
              <input
                type="password"
                value={newPassword}
                onChange={(e) => setNewPassword(e.target.value)}
                placeholder="New password (min 8 characters)"
                className="w-full rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-xs text-white"
              />
              <input
                type="password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Confirm new password"
                className="w-full rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-xs text-white"
              />
              <button
                type="submit"
                className="rounded-full bg-gradient-to-r from-[#9D3BFF] to-[#6B18E8] px-6 py-2 text-xs font-semibold text-white uppercase"
              >
                Update Password
              </button>
            </form>
          </section>
        )}

        {tab === '2fa' && twoFactor && (
          <section className="feature-card-surface space-y-4 rounded-2xl p-6">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div className="flex items-center gap-2">
                <ShieldCheck className="h-5 w-5 text-[#D79EFF]" />
                <h2 className="font-display text-sm font-bold text-white uppercase">
                  Two-Factor Authentication (TOTP)
                </h2>
              </div>
              <span
                className={`rounded-full px-3 py-0.5 text-[10px] font-bold uppercase ${
                  twoFactor.enabled
                    ? 'bg-emerald-500/20 text-emerald-300'
                    : 'bg-slate-500/20 text-slate-300'
                }`}
              >
                {twoFactor.enabled ? 'Enabled' : 'Disabled'}
              </span>
            </div>

            {!twoFactor.enabled ? (
              setupKey ? (
                <div className="space-y-3 rounded-xl border border-[#9B46FF]/35 bg-[#080412]/80 p-4 text-xs">
                  <p className="text-[#C9B8E8]">
                    Add this setup key to your authenticator app, then enter a 6-digit code:
                  </p>
                  <p className="font-display rounded-lg bg-white/5 px-3 py-2 text-sm font-bold tracking-widest text-white">
                    {setupKey}
                  </p>
                  <div className="flex gap-2">
                    <input
                      type="text"
                      value={verifyCode}
                      onChange={(e) => setVerifyCode(e.target.value)}
                      placeholder="6-digit code"
                      className="rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-1.5 text-xs text-white"
                    />
                    <button
                      type="button"
                      onClick={() => void handleVerify2fa()}
                      className="rounded-xl bg-[#8B20FF] px-4 py-1.5 text-xs font-semibold text-white"
                    >
                      Verify &amp; Activate
                    </button>
                  </div>
                </div>
              ) : (
                <button
                  type="button"
                  onClick={() => void handleStart2fa()}
                  className="rounded-full bg-gradient-to-r from-[#9D3BFF] to-[#6B18E8] px-5 py-2 text-xs font-semibold text-white uppercase"
                >
                  Enable 2FA
                </button>
              )
            ) : (
              <div className="flex flex-wrap gap-3">
                <button
                  type="button"
                  onClick={async () => {
                    const res = await securityApi.regenerateRecoveryCodes();
                    setRecoveryCodes(res.recoveryCodes);
                    await loadAll();
                  }}
                  className="rounded-full border border-[#9B46FF]/50 bg-[#8B20FF]/20 px-4 py-2 text-xs font-semibold text-white"
                >
                  Regenerate Recovery Codes ({twoFactor.recovery_codes_remaining} left)
                </button>
                <button
                  type="button"
                  onClick={() =>
                    setConfirmAction({
                      title: 'Disable Two-Factor Authentication?',
                      description: 'Disabling 2FA removes an extra layer of account protection.',
                      onConfirm: async () => {
                        await securityApi.disable2fa();
                        setRecoveryCodes(null);
                        setFeedback({ type: 'success', text: '2FA disabled.' });
                        await loadAll();
                      },
                    })
                  }
                  className="rounded-full border border-rose-500/45 bg-rose-500/15 px-4 py-2 text-xs font-semibold text-rose-200"
                >
                  Disable 2FA
                </button>
              </div>
            )}

            {recoveryCodes && (
              <div className="rounded-xl border border-amber-400/40 bg-amber-500/10 p-4 text-xs">
                <p className="font-bold text-amber-200">
                  Save these single-use recovery codes securely (shown once):
                </p>
                <div className="mt-2 grid grid-cols-2 gap-2 sm:grid-cols-3">
                  {recoveryCodes.map((c) => (
                    <code key={c} className="rounded bg-black/40 px-2 py-1 text-center text-white">
                      {c}
                    </code>
                  ))}
                </div>
              </div>
            )}
          </section>
        )}
      </main>

      {/* Confirmation Dialog */}
      {confirmAction && (
        <div
          role="dialog"
          aria-modal="true"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div className="feature-card-surface w-full max-w-md rounded-2xl p-6 text-center">
            <h2 className="font-display text-base font-bold text-white uppercase">
              {confirmAction.title}
            </h2>
            <p className="mt-2 text-xs text-[#C9B8E8]">{confirmAction.description}</p>
            <div className="mt-5 flex justify-center gap-3">
              <button
                type="button"
                onClick={() => setConfirmAction(null)}
                className="rounded-full border border-white/15 bg-white/5 px-5 py-2 text-xs font-semibold text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={async () => {
                  const fn = confirmAction.onConfirm;
                  setConfirmAction(null);
                  await fn();
                }}
                className="rounded-full bg-rose-600 px-5 py-2 text-xs font-semibold text-white uppercase"
              >
                Confirm
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
