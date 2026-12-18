import React, { useState } from 'react';
import { AlertCircle, CheckCircle2, Edit3, Loader2, User } from 'lucide-react';
import type { UserProfileData } from '../../types/dashboard';
import { dashboardApi } from '../../services/dashboardApi';

interface ProfileSectionProps {
  profile: UserProfileData | null;
  onProfileUpdated: (updated: Partial<UserProfileData>) => void;
}

export const ProfileSection: React.FC<ProfileSectionProps> = ({
  profile,
  onProfileUpdated,
}) => {
  const [isEditing, setIsEditing] = useState(false);
  const [fullName, setFullName] = useState(profile?.fullName ?? '');
  const [phone, setPhone] = useState(profile?.phone ?? '');
  const [country, setCountry] = useState(profile?.country ?? '');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [feedback, setFeedback] = useState<{ type: 'success' | 'error'; text: string } | null>(
    null
  );
  const [isSaving, setIsSaving] = useState(false);

  const startEdit = () => {
    setFullName(profile?.fullName ?? '');
    setPhone(profile?.phone ?? '');
    setCountry(profile?.country ?? '');
    setValidationError(null);
    setFeedback(null);
    setIsEditing(true);
  };

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    if (!fullName.trim()) {
      setValidationError('Full Name cannot be empty.');
      return;
    }
    setValidationError(null);
    setIsSaving(true);
    const res = await dashboardApi.updateProfile({
      fullName: fullName.trim(),
      phone: phone.trim(),
      country: country.trim(),
    });
    setIsSaving(false);

    if (res.ok) {
      onProfileUpdated({
        fullName: fullName.trim(),
        phone: phone.trim(),
        country: country.trim(),
      });
      setIsEditing(false);
      setFeedback({ type: 'success', text: res.message });
    } else {
      setFeedback({ type: 'error', text: res.message });
    }
  };

  return (
    <div className="space-y-6">
      <div className="feature-card-surface rounded-2xl p-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-white/10 pb-4">
          <div className="flex items-center gap-4">
            <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#9B46FF]/50 bg-[#8B20FF]/25">
              <User className="h-7 w-7 text-[#D79EFF]" />
            </div>
            <div>
              <h2 className="font-display text-lg font-bold text-white uppercase">
                {profile?.fullName ?? 'Account Profile'}
              </h2>
              <p className="text-xs text-[#A996CC]">
                {profile?.email ?? 'Email not available'}
              </p>
            </div>
          </div>

          {!isEditing && (
            <button
              type="button"
              onClick={startEdit}
              className="inline-flex items-center gap-1.5 rounded-full border border-[#9B46FF]/50 bg-[#8B20FF]/20 px-4 py-2 text-xs font-semibold text-white hover:bg-[#8B20FF]/35"
            >
              <Edit3 className="h-3.5 w-3.5" />
              <span>Edit Profile</span>
            </button>
          )}
        </div>

        {feedback && (
          <div
            role="alert"
            className={`mt-4 flex items-start gap-2 rounded-xl border p-3 text-xs ${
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

        {isEditing ? (
          <form onSubmit={handleSave} className="mt-5 space-y-4">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="prof-name" className="mb-1 block text-xs text-[#E6DCF8]">
                  Full Name
                </label>
                <input
                  id="prof-name"
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-sm text-white focus:border-[#B44CFF] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="prof-phone" className="mb-1 block text-xs text-[#E6DCF8]">
                  Phone Number
                </label>
                <input
                  id="prof-phone"
                  type="text"
                  value={phone}
                  onChange={(e) => setPhone(e.target.value)}
                  className="w-full rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-sm text-white focus:border-[#B44CFF] focus:outline-none"
                />
              </div>
              <div>
                <label htmlFor="prof-country" className="mb-1 block text-xs text-[#E6DCF8]">
                  Country
                </label>
                <input
                  id="prof-country"
                  type="text"
                  value={country}
                  onChange={(e) => setCountry(e.target.value)}
                  className="w-full rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-sm text-white focus:border-[#B44CFF] focus:outline-none"
                />
              </div>
            </div>

            {validationError && <p className="text-xs text-rose-400">{validationError}</p>}

            <div className="flex items-center gap-3">
              <button
                type="submit"
                disabled={isSaving}
                className="inline-flex items-center gap-1.5 rounded-full bg-gradient-to-r from-[#9D3BFF] to-[#6B18E8] px-5 py-2 text-xs font-semibold text-white uppercase disabled:opacity-60"
              >
                {isSaving && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                <span>Save Changes</span>
              </button>
              <button
                type="button"
                onClick={() => setIsEditing(false)}
                className="rounded-full border border-white/15 bg-white/5 px-5 py-2 text-xs font-semibold text-[#C9B8E8] hover:text-white"
              >
                Cancel
              </button>
            </div>
          </form>
        ) : (
          <dl className="mt-5 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {[
              { label: 'Full Name', value: profile?.fullName ?? 'Not Available' },
              { label: 'Email Address', value: profile?.email ?? 'Not Available' },
              { label: 'Phone Number', value: profile?.phone ?? 'Not Available' },
              { label: 'Country', value: profile?.country ?? 'Not Available' },
              { label: 'Registration Date', value: profile?.createdAt ?? 'Not Available' },
            ].map((field) => (
              <div
                key={field.label}
                className="rounded-xl border border-white/10 bg-[#080412]/80 p-3.5"
              >
                <dt className="text-[10px] font-semibold tracking-wider text-[#A996CC] uppercase">
                  {field.label}
                </dt>
                <dd className="mt-1 text-sm font-medium text-white">{field.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
    </div>
  );
};
