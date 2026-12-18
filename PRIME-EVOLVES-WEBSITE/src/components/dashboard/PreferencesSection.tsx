import React from 'react';
import { Bell, Globe, Layout, Monitor } from 'lucide-react';
import type { UserPreferences } from '../../types/dashboard';

interface PreferencesSectionProps {
  preferences: UserPreferences;
  onChangePreferences: (next: UserPreferences) => void;
}

export const PreferencesSection: React.FC<PreferencesSectionProps> = ({
  preferences,
  onChangePreferences,
}) => {
  return (
    <div className="feature-card-surface space-y-6 rounded-2xl p-6">
      <div>
        <h2 className="font-display text-lg font-bold tracking-wider text-white uppercase">
          Preferences
        </h2>
        <p className="mt-1 text-xs text-[#C9B8E8]">
          Customize appearance, language, notification channels, and layout density.
        </p>
      </div>

      {/* Appearance */}
      <div className="space-y-2.5">
        <div className="flex items-center gap-2 text-xs font-semibold text-white uppercase">
          <Monitor className="h-4 w-4 text-[#B44CFF]" />
          <span>Appearance</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {(['dark', 'light', 'system'] as const).map((mode) => {
            const active = preferences.appearance === mode;
            const label =
              mode === 'dark'
                ? 'Dark Mode'
                : mode === 'light'
                  ? 'Light Mode'
                  : 'System Default';
            return (
              <button
                key={mode}
                type="button"
                aria-pressed={active}
                onClick={() => onChangePreferences({ ...preferences, appearance: mode })}
                className={`rounded-xl border px-4 py-2 text-xs font-semibold transition-colors ${
                  active
                    ? 'border-[#B44CFF] bg-[#8B20FF]/25 text-white'
                    : 'border-white/10 bg-white/5 text-[#C9B8E8] hover:border-[#9B46FF]/45'
                }`}
              >
                {label}
              </button>
            );
          })}
        </div>
      </div>

      {/* Language (Only supported languages) */}
      <div className="space-y-2.5 border-t border-white/10 pt-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-white uppercase">
          <Globe className="h-4 w-4 text-[#B44CFF]" />
          <span>Language</span>
        </div>
        <select
          value={preferences.language}
          onChange={() => onChangePreferences({ ...preferences, language: 'English' })}
          aria-label="Language"
          className="rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] px-3 py-2 text-xs text-white focus:border-[#B44CFF] focus:outline-none"
        >
          <option value="English">English</option>
        </select>
      </div>

      {/* Notifications */}
      <div className="space-y-3 border-t border-white/10 pt-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-white uppercase">
          <Bell className="h-4 w-4 text-[#B44CFF]" />
          <span>Notifications</span>
        </div>

        <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-[#080412]/80 px-4 py-3 text-xs text-[#E6DCF8]">
          <span>Email Notifications</span>
          <input
            type="checkbox"
            checked={preferences.emailNotifications}
            onChange={(e) =>
              onChangePreferences({ ...preferences, emailNotifications: e.target.checked })
            }
            className="h-4 w-4 accent-[#8B20FF]"
          />
        </label>

        <label className="flex cursor-pointer items-center justify-between rounded-xl border border-white/10 bg-[#080412]/80 px-4 py-3 text-xs text-[#E6DCF8]">
          <span>Platform Notifications</span>
          <input
            type="checkbox"
            checked={preferences.platformNotifications}
            onChange={(e) =>
              onChangePreferences({
                ...preferences,
                platformNotifications: e.target.checked,
              })
            }
            className="h-4 w-4 accent-[#8B20FF]"
          />
        </label>
      </div>

      {/* Interface Density */}
      <div className="space-y-2.5 border-t border-white/10 pt-4">
        <div className="flex items-center gap-2 text-xs font-semibold text-white uppercase">
          <Layout className="h-4 w-4 text-[#B44CFF]" />
          <span>Interface Layout</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {(['comfortable', 'compact'] as const).map((density) => {
            const active = preferences.density === density;
            return (
              <button
                key={density}
                type="button"
                aria-pressed={active}
                onClick={() => onChangePreferences({ ...preferences, density })}
                className={`rounded-xl border px-4 py-2 text-xs font-semibold capitalize transition-colors ${
                  active
                    ? 'border-[#B44CFF] bg-[#8B20FF]/25 text-white'
                    : 'border-white/10 bg-white/5 text-[#C9B8E8] hover:border-[#9B46FF]/45'
                }`}
              >
                {density}
              </button>
            );
          })}
        </div>
      </div>
    </div>
  );
};
