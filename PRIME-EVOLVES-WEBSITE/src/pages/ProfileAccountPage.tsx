import React, { useCallback, useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  AlertCircle,
  Camera,
  CheckCircle2,
  Loader2,
  Lock,
  LogOut,
  Mail,
  Phone,
  ShieldCheck,
  Sliders,
  User,
} from 'lucide-react';
import { GalaxyBackground } from '../components/landing/GalaxyBackground';
import { Navbar } from '../components/landing/Navbar';
import { useAuth } from '../context/AuthContext';
import {
  profileApi,
  type ProfileData,
  type ProfilePreferences,
  type ProfileVerification,
} from '../services/profileApi';

type ProfileTab = 'overview' | 'personal' | 'verification' | 'security' | 'preferences';

const TABS: Array<{ id: ProfileTab; label: string; Icon: React.ComponentType<{ className?: string }> }> = [
  { id: 'overview', label: 'Profile Overview', Icon: User },
  { id: 'personal', label: 'Personal Information', Icon: Camera },
  { id: 'verification', label: 'Verification', Icon: ShieldCheck },
  { id: 'security', label: 'Security', Icon: Lock },
  { id: 'preferences', label: 'Preferences', Icon: Sliders },
];

export const ProfileAccountPage: React.FC = () => {
  const navigate = useNavigate();
  const { logout } = useAuth();
  const [activeTab, setActiveTab] = useState<ProfileTab>('overview');
  const [profile, setProfile] = useState<ProfileData | null>(null);
  const [preferences, setPreferences] = useState<ProfilePreferences | null>(null);
  const [verification, setVerification] = useState<ProfileVerification | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );

  // Edit profile form
  const [fullName, setFullName] = useState('');
  const [username, setUsername] = useState('');
  const [phone, setPhone] = useState('');
  const [country, setCountry] = useState('');

  // Phone OTP input
  const [otpPhone, setOtpPhone] = useState('');
  const [otpCode, setOtpCode] = useState('');

  // Password form
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  const loadData = useCallback(async () => {
    setIsLoading(true);
    try {
      const res = await profileApi.getProfile();
      setProfile(res.profile);
      setPreferences(res.preferences);
      setVerification(res.verification);
      setFullName(res.profile.full_name || '');
      setUsername(res.profile.username || '');
      setPhone(res.profile.phone || '');
      setCountry(res.profile.country || '');
      setOtpPhone(res.profile.phone || '');
    } catch (err) {
      const status = (err as Error & { status?: number }).status;
      if (status === 401) {
        navigate('/login', { replace: true });
        return;
      }
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Unable to load profile data.',
      });
    } finally {
      setIsLoading(false);
    }
  }, [navigate]);

  useEffect(() => {
    void loadData();
  }, [loadData]);

  const handleSaveProfile = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      const res = await profileApi.updateProfile({
        full_name: fullName,
        username,
        phone,
        country,
      });
      setProfile(res.profile);
      setFeedback({ type: 'success', text: 'Profile updated successfully.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to update profile.',
      });
    }
  };

  const handleAvatarUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setFeedback({ type: 'error', text: 'Allowed image formats: PNG, JPEG, WEBP.' });
      return;
    }
    if (file.size > 2 * 1024 * 1024) {
      setFeedback({ type: 'error', text: 'Avatar image must not exceed 2MB.' });
      return;
    }
    const reader = new FileReader();
    reader.onload = async () => {
      const raw = String(reader.result || '');
      const base64Content = raw.includes(',') ? raw.split(',')[1] : raw;
      try {
        const res = await profileApi.uploadAvatar({
          fileName: file.name,
          mimeType: file.type,
          base64Content,
        });
        setProfile(res.profile);
        setFeedback({ type: 'success', text: 'Profile image uploaded.' });
      } catch (err) {
        setFeedback({
          type: 'error',
          text: err instanceof Error ? err.message : 'Avatar upload failed.',
        });
      }
    };
    reader.readAsDataURL(file);
  };

  const handleResendEmail = async () => {
    setFeedback(null);
    try {
      const res = await profileApi.resendEmailVerification();
      setFeedback({ type: 'success', text: res.message });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Email verification unavailable.',
      });
    }
  };

  const handleRequestOtp = async () => {
    setFeedback(null);
    try {
      const res = await profileApi.requestPhoneOtp(otpPhone);
      setFeedback({ type: 'success', text: res.message });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Phone OTP unavailable.',
      });
    }
  };

  const handleVerifyOtp = async () => {
    setFeedback(null);
    try {
      const res = await profileApi.verifyPhoneOtp(otpCode);
      setFeedback({ type: 'success', text: res.message });
      await loadData();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'OTP verification failed.',
      });
    }
  };

  const handleSavePrefs = async (next: Partial<ProfilePreferences>) => {
    setFeedback(null);
    try {
      const res = await profileApi.updatePreferences(next);
      setPreferences(res.preferences);
      setFeedback({ type: 'success', text: 'Preferences saved.' });
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Failed to save preferences.',
      });
    }
  };

  const handleChangePassword = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    try {
      const res = await profileApi.changePassword({ newPassword, confirmPassword });
      setNewPassword('');
      setConfirmPassword('');
      setFeedback({ type: 'success', text: res.message });
      await loadData();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err instanceof Error ? err.message : 'Password update failed.',
      });
    }
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-hidden bg-[#03020A] text-white">
      <GalaxyBackground />
      <Navbar />

      <main className="relative z-10 mx-auto w-full max-w-[1320px] flex-1 space-y-6 px-4 py-8 sm:px-6 lg:px-8">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B44CFF] uppercase">
              PRIME EVOLVES · ACCOUNT
            </p>
            <h1 className="font-display mt-1 text-2xl font-extrabold tracking-wider text-white uppercase sm:text-3xl">
              User Profile &amp; Account Verification
            </h1>
          </div>
          <button
            type="button"
            onClick={async () => {
              await logout();
              navigate('/login', { replace: true });
            }}
            className="inline-flex items-center gap-2 rounded-xl border border-white/15 bg-white/5 px-4 py-2 text-xs font-semibold text-[#E6DCF8] transition-colors hover:border-rose-400/50 hover:bg-rose-500/15 hover:text-rose-200"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign Out</span>
          </button>
        </div>

        {/* Navigation Tabs */}
        <div className="flex flex-wrap gap-2">
          {TABS.map(({ id, label, Icon }) => (
            <button
              key={id}
              type="button"
              onClick={() => {
                setActiveTab(id);
                setFeedback(null);
              }}
              aria-pressed={activeTab === id}
              className={`inline-flex items-center gap-2 rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors ${
                activeTab === id
                  ? 'border-[#B44CFF] bg-[#8B20FF]/25 text-white'
                  : 'border-white/10 bg-[#0D061B]/80 text-[#C9B8E8] hover:border-[#9B46FF]/45'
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
            className={`flex items-start gap-2.5 rounded-xl border p-3.5 text-xs ${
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

        {isLoading ? (
          <div className="flex justify-center py-12">
            <Loader2 className="h-7 w-7 animate-spin text-[#B44CFF]" />
          </div>
        ) : (
          <>
            {activeTab === 'overview' && profile && (
              <section className="feature-card-surface grid grid-cols-1 gap-4 rounded-2xl p-6 sm:grid-cols-2 lg:grid-cols-4">
                {[
                  { label: 'Full Name', value: profile.full_name || 'Not Set' },
                  { label: 'Username', value: profile.username || 'Not Set' },
                  { label: 'Email Address', value: profile.email || 'Not Set' },
                  { label: 'Phone Number', value: profile.phone || 'Not Set' },
                  { label: 'Country', value: profile.country || 'Not Set' },
                  { label: 'Account Status', value: profile.account_status },
                  {
                    label: 'Email Verification',
                    value: profile.email_verified ? 'Verified' : 'Unverified',
                  },
                  {
                    label: 'Phone Verification',
                    value: profile.phone_verified ? 'Verified' : 'Unverified',
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl border border-white/10 bg-[#080412]/80 p-3.5"
                  >
                    <p className="text-[10px] font-semibold text-[#A996CC] uppercase">
                      {item.label}
                    </p>
                    <p className="mt-1 text-sm font-semibold text-white">{item.value}</p>
                  </div>
                ))}
              </section>
            )}

            {activeTab === 'personal' && (
              <section className="feature-card-surface space-y-5 rounded-2xl p-6">
                <div className="flex flex-wrap items-center gap-4">
                  <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#9B46FF]/50 bg-[#8B20FF]/20">
                    <User className="h-7 w-7 text-[#D79EFF]" />
                  </div>
                  <label className="cursor-pointer rounded-full border border-[#9B46FF]/50 bg-[#8B20FF]/20 px-4 py-2 text-xs font-semibold text-white hover:bg-[#8B20FF]/35">
                    <span>Upload Profile Image</span>
                    <input
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleAvatarUpload}
                      className="hidden"
                    />
                  </label>
                </div>

                <form onSubmit={handleSaveProfile} className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="pf-name" className="mb-1 block text-xs text-[#E6DCF8]">
                      Full Name
                    </label>
                    <input
                      id="pf-name"
                      type="text"
                      value={fullName}
                      onChange={(e) => setFullName(e.target.value)}
                      className="w-full rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="pf-username" className="mb-1 block text-xs text-[#E6DCF8]">
                      Username
                    </label>
                    <input
                      id="pf-username"
                      type="text"
                      value={username}
                      onChange={(e) => setUsername(e.target.value)}
                      className="w-full rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="pf-phone" className="mb-1 block text-xs text-[#E6DCF8]">
                      Phone Number
                    </label>
                    <input
                      id="pf-phone"
                      type="text"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      placeholder="+14155550123"
                      className="w-full rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-sm text-white"
                    />
                  </div>
                  <div>
                    <label htmlFor="pf-country" className="mb-1 block text-xs text-[#E6DCF8]">
                      Country
                    </label>
                    <input
                      id="pf-country"
                      type="text"
                      value={country}
                      onChange={(e) => setCountry(e.target.value)}
                      className="w-full rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-sm text-white"
                    />
                  </div>

                  <div className="sm:col-span-2">
                    <button
                      type="submit"
                      className="rounded-full bg-gradient-to-r from-[#9D3BFF] to-[#6B18E8] px-6 py-2.5 text-xs font-semibold text-white uppercase"
                    >
                      Save Changes
                    </button>
                  </div>
                </form>
              </section>
            )}

            {activeTab === 'verification' && verification && (
              <section className="space-y-4">
                <div className="feature-card-surface rounded-2xl p-6">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <h2 className="font-display text-sm font-bold text-white uppercase">
                      Account Verification Framework
                    </h2>
                    <span className="rounded-full border border-[#9B46FF]/50 bg-[#8B20FF]/20 px-3 py-1 text-[11px] font-bold text-[#D79EFF] uppercase">
                      {verification.status}
                    </span>
                  </div>
                  <p className="mt-2 text-xs text-[#C9B8E8]">
                    {verification.notes || 'No mandatory identity document collection is currently enabled.'}
                  </p>
                </div>

                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  <div className="feature-card-surface space-y-3 rounded-2xl p-5">
                    <div className="flex items-center gap-2">
                      <Mail className="h-4 w-4 text-[#D79EFF]" />
                      <h3 className="font-display text-xs font-bold text-white uppercase">
                        Email Verification
                      </h3>
                    </div>
                    <p className="text-xs text-[#C9B8E8]">
                      Status:{' '}
                      <strong className="text-white">
                        {verification.email_verified ? 'Verified' : 'Unverified'}
                      </strong>
                    </p>
                    {!verification.email_provider_configured && (
                      <p className="text-[11px] text-amber-300">
                        Email delivery is not configured in this environment.
                      </p>
                    )}
                    <button
                      type="button"
                      onClick={() => void handleResendEmail()}
                      className="rounded-full border border-[#9B46FF]/50 bg-[#8B20FF]/20 px-4 py-1.5 text-xs font-semibold text-white"
                    >
                      Resend Verification Email
                    </button>
                  </div>

                  <div className="feature-card-surface space-y-3 rounded-2xl p-5">
                    <div className="flex items-center gap-2">
                      <Phone className="h-4 w-4 text-[#D79EFF]" />
                      <h3 className="font-display text-xs font-bold text-white uppercase">
                        Phone Verification (OTP)
                      </h3>
                    </div>
                    <p className="text-xs text-[#C9B8E8]">
                      Status:{' '}
                      <strong className="text-white">
                        {verification.phone_verified ? 'Verified' : 'Unverified'}
                      </strong>
                    </p>
                    {!verification.sms_provider_configured && (
                      <p className="text-[11px] text-amber-300">
                        SMS OTP provider is not configured in this environment.
                      </p>
                    )}
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={otpPhone}
                        onChange={(e) => setOtpPhone(e.target.value)}
                        placeholder="+14155550123"
                        className="flex-1 rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-1.5 text-xs text-white"
                      />
                      <button
                        type="button"
                        onClick={() => void handleRequestOtp()}
                        className="rounded-xl bg-[#8B20FF] px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Request OTP
                      </button>
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={otpCode}
                        onChange={(e) => setOtpCode(e.target.value)}
                        placeholder="6-digit OTP"
                        className="flex-1 rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-1.5 text-xs text-white"
                      />
                      <button
                        type="button"
                        onClick={() => void handleVerifyOtp()}
                        className="rounded-xl border border-white/15 bg-white/5 px-3 py-1.5 text-xs font-semibold text-white"
                      >
                        Verify OTP
                      </button>
                    </div>
                  </div>
                </div>
              </section>
            )}

            {activeTab === 'security' && profile && (
              <section className="feature-card-surface space-y-5 rounded-2xl p-6">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                  <div className="rounded-xl border border-white/10 bg-[#080412]/80 p-3.5">
                    <p className="text-[10px] text-[#A996CC] uppercase">Account Status</p>
                    <p className="mt-1 text-sm font-semibold text-white">
                      {profile.account_status}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#080412]/80 p-3.5">
                    <p className="text-[10px] text-[#A996CC] uppercase">Last Login</p>
                    <p className="mt-1 text-sm font-semibold text-white">
                      {profile.last_login_at || 'Not Available'}
                    </p>
                  </div>
                  <div className="rounded-xl border border-white/10 bg-[#080412]/80 p-3.5">
                    <p className="text-[10px] text-[#A996CC] uppercase">Password Last Updated</p>
                    <p className="mt-1 text-sm font-semibold text-white">
                      {profile.password_updated_at
                        ? new Date(profile.password_updated_at).toLocaleString()
                        : 'Not Recorded'}
                    </p>
                  </div>
                </div>

                <form onSubmit={handleChangePassword} className="max-w-md space-y-3 border-t border-white/10 pt-4">
                  <h3 className="font-display text-xs font-bold text-white uppercase">
                    Change Password
                  </h3>
                  <input
                    type="password"
                    value={newPassword}
                    onChange={(e) => setNewPassword(e.target.value)}
                    placeholder="New password (min 8 chars)"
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
                    className="rounded-full bg-gradient-to-r from-[#9D3BFF] to-[#6B18E8] px-5 py-2 text-xs font-semibold text-white uppercase"
                  >
                    Update Password
                  </button>
                </form>
              </section>
            )}

            {activeTab === 'preferences' && preferences && (
              <section className="feature-card-surface space-y-4 rounded-2xl p-6">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label htmlFor="pref-lang" className="mb-1 block text-xs text-[#E6DCF8]">
                      Preferred Language
                    </label>
                    <select
                      id="pref-lang"
                      value={preferences.language}
                      onChange={(e) => void handleSavePrefs({ language: e.target.value })}
                      className="w-full rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-xs text-white"
                    >
                      <option value="English">English</option>
                    </select>
                  </div>
                  <div>
                    <label htmlFor="pref-tz" className="mb-1 block text-xs text-[#E6DCF8]">
                      Time Zone
                    </label>
                    <select
                      id="pref-tz"
                      value={preferences.timezone}
                      onChange={(e) => void handleSavePrefs({ timezone: e.target.value })}
                      className="w-full rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-xs text-white"
                    >
                      <option value="UTC">UTC</option>
                      <option value="America/New_York">America/New_York</option>
                      <option value="Europe/London">Europe/London</option>
                      <option value="Asia/Kolkata">Asia/Kolkata</option>
                      <option value="Asia/Tokyo">Asia/Tokyo</option>
                    </select>
                  </div>
                </div>

                <div className="space-y-2.5 pt-2">
                  {(
                    [
                      ['email_notifications', 'Email Notification Preferences'],
                      ['platform_notifications', 'Platform Notification Preferences'],
                      ['security_notifications', 'Security Notification Preferences'],
                    ] as const
                  ).map(([key, label]) => (
                    <label
                      key={key}
                      className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-[#080412]/80 px-4 py-3 text-xs text-[#E6DCF8]"
                    >
                      <span>{label}</span>
                      <input
                        type="checkbox"
                        checked={preferences[key]}
                        onChange={(e) => void handleSavePrefs({ [key]: e.target.checked })}
                        className="h-4 w-4 accent-[#8B20FF]"
                      />
                    </label>
                  ))}
                </div>
              </section>
            )}
          </>
        )}
      </main>
    </div>
  );
};
