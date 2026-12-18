import React from 'react';
import { Check, Circle } from 'lucide-react';
import { getPasswordStrength, type PasswordStrengthLevel } from '../../utils/authValidation';

interface PasswordStrengthIndicatorProps {
  password: string;
}

const LEVEL_STYLES: Record<
  PasswordStrengthLevel,
  { bar: string; text: string; width: string }
> = {
  Weak: { bar: 'bg-rose-500', text: 'text-rose-400', width: 'w-1/4' },
  Fair: { bar: 'bg-amber-400', text: 'text-amber-300', width: 'w-2/4' },
  Good: { bar: 'bg-sky-400', text: 'text-sky-300', width: 'w-3/4' },
  Strong: { bar: 'bg-emerald-400', text: 'text-emerald-300', width: 'w-full' },
};

export const PasswordStrengthIndicator: React.FC<PasswordStrengthIndicatorProps> = ({
  password,
}) => {
  const { level, requirements } = getPasswordStrength(password);
  const style = LEVEL_STYLES[level];

  const checks = [
    { label: 'At least 8 characters', met: requirements.minLength },
    { label: 'Uppercase letter (A–Z)', met: requirements.hasUppercase },
    { label: 'Lowercase letter (a–z)', met: requirements.hasLowercase },
    { label: 'Number (0–9)', met: requirements.hasNumber },
    { label: 'Special character (!@#$...)', met: requirements.hasSpecial },
  ];

  return (
    <div className="space-y-2 rounded-xl border border-white/10 bg-[#080412]/80 p-3">
      <div className="flex items-center justify-between text-[11px]">
        <span className="text-[#A996CC]">Password Strength</span>
        <span data-testid="password-strength-label" className={`font-bold ${style.text}`}>
          {level}
        </span>
      </div>

      <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
        <div
          className={`h-full rounded-full transition-all duration-300 ${style.bar} ${
            password.length === 0 ? 'w-0' : style.width
          }`}
        />
      </div>

      <ul className="grid grid-cols-1 gap-1 pt-1 sm:grid-cols-2">
        {checks.map((item) => (
          <li
            key={item.label}
            className={`flex items-center gap-1.5 text-[10px] ${
              item.met ? 'text-emerald-300' : 'text-[#8E7AB5]'
            }`}
          >
            {item.met ? (
              <Check className="h-3 w-3 shrink-0 text-emerald-400" />
            ) : (
              <Circle className="h-2.5 w-2.5 shrink-0" />
            )}
            <span>{item.label}</span>
          </li>
        ))}
      </ul>
    </div>
  );
};
