import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, Loader2, Lock, Mail, User } from 'lucide-react';
import { AuthLayout } from '../../components/auth/AuthLayout';
import { PasswordStrengthIndicator } from '../../components/auth/PasswordStrengthIndicator';
import { evaluatePasswordRequirements, isValidEmail } from '../../utils/authValidation';
import { authApi } from '../../services/authApi';

interface RegisterErrors {
  firstName?: string;
  lastName?: string;
  email?: string;
  password?: string;
  confirmPassword?: string;
  terms?: string;
  privacy?: string;
}

export const RegisterPage: React.FC = () => {
  const navigate = useNavigate();
  const [firstName, setFirstName] = useState('');
  const [lastName, setLastName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [acceptTerms, setAcceptTerms] = useState(false);
  const [acceptPrivacy, setAcceptPrivacy] = useState(false);
  const [errors, setErrors] = useState<RegisterErrors>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const validate = () => {
    const next: RegisterErrors = {};
    if (!firstName.trim()) next.firstName = 'First name is required.';
    if (!lastName.trim()) next.lastName = 'Last name is required.';
    if (!email.trim()) next.email = 'Email address is required.';
    else if (!isValidEmail(email)) next.email = 'Please enter a valid email address.';

    const reqs = evaluatePasswordRequirements(password);
    if (!password) next.password = 'Password is required.';
    else if (!Object.values(reqs).every(Boolean)) {
      next.password = 'Password must meet all requirements below.';
    }

    if (!confirmPassword) next.confirmPassword = 'Confirm your password.';
    else if (confirmPassword !== password) next.confirmPassword = 'Passwords do not match.';

    if (!acceptTerms) next.terms = 'You must accept the Terms and Conditions.';
    if (!acceptPrivacy) next.privacy = 'You must accept the Privacy Policy.';

    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    if (!validate()) return;

    setIsLoading(true);
    const res = await authApi.register({
      firstName: firstName.trim(),
      lastName: lastName.trim(),
      email: email.trim(),
      password,
    });
    setIsLoading(false);

    if (!res.ok) {
      setServerError(res.message);
      return;
    }

    navigate('/verify-email', { state: { email: email.trim() } });
  };

  return (
    <AuthLayout>
      <div className="space-y-5">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B44CFF] uppercase">
            ONBOARDING
          </p>
          <h1 className="font-display mt-1.5 text-2xl font-extrabold tracking-wider text-white uppercase sm:text-3xl">
            CREATE YOUR ACCOUNT
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[#C9B8E8] sm:text-sm">
            Join PRIME EVOLVES and explore a new perspective on financial markets.
          </p>
        </div>

        {serverError && (
          <div
            role="alert"
            className="flex items-start gap-2.5 rounded-xl border border-rose-500/45 bg-rose-500/15 p-3 text-xs text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <span>{serverError}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-3.5">
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            <div>
              <label htmlFor="reg-first" className="mb-1 block text-xs font-medium text-[#E6DCF8]">
                First Name
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#B44CFF]" />
                <input
                  id="reg-first"
                  type="text"
                  value={firstName}
                  onChange={(e) => setFirstName(e.target.value)}
                  placeholder="First name"
                  className="w-full rounded-xl border border-[#9B46FF]/40 bg-[#0B0518]/90 py-2.5 pr-3 pl-9 text-sm text-white placeholder-[#7D6B9E] focus:border-[#B44CFF] focus:outline-none focus:ring-2 focus:ring-[#8B20FF]/40"
                />
              </div>
              {errors.firstName && (
                <p className="mt-1 text-[11px] text-rose-400">{errors.firstName}</p>
              )}
            </div>

            <div>
              <label htmlFor="reg-last" className="mb-1 block text-xs font-medium text-[#E6DCF8]">
                Last Name
              </label>
              <div className="relative">
                <User className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#B44CFF]" />
                <input
                  id="reg-last"
                  type="text"
                  value={lastName}
                  onChange={(e) => setLastName(e.target.value)}
                  placeholder="Last name"
                  className="w-full rounded-xl border border-[#9B46FF]/40 bg-[#0B0518]/90 py-2.5 pr-3 pl-9 text-sm text-white placeholder-[#7D6B9E] focus:border-[#B44CFF] focus:outline-none focus:ring-2 focus:ring-[#8B20FF]/40"
                />
              </div>
              {errors.lastName && (
                <p className="mt-1 text-[11px] text-rose-400">{errors.lastName}</p>
              )}
            </div>
          </div>

          <div>
            <label htmlFor="reg-email" className="mb-1 block text-xs font-medium text-[#E6DCF8]">
              Email Address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#B44CFF]" />
              <input
                id="reg-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full rounded-xl border border-[#9B46FF]/40 bg-[#0B0518]/90 py-2.5 pr-4 pl-10 text-sm text-white placeholder-[#7D6B9E] focus:border-[#B44CFF] focus:outline-none focus:ring-2 focus:ring-[#8B20FF]/40"
              />
            </div>
            {errors.email && <p className="mt-1 text-[11px] text-rose-400">{errors.email}</p>}
          </div>

          <div>
            <label htmlFor="reg-password" className="mb-1 block text-xs font-medium text-[#E6DCF8]">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#B44CFF]" />
              <input
                id="reg-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Create a strong password"
                className="w-full rounded-xl border border-[#9B46FF]/40 bg-[#0B0518]/90 py-2.5 pr-10 pl-10 text-sm text-white placeholder-[#7D6B9E] focus:border-[#B44CFF] focus:outline-none focus:ring-2 focus:ring-[#8B20FF]/40"
              />
              <button
                type="button"
                onClick={() => setShowPassword((s) => !s)}
                aria-label={showPassword ? 'Hide password' : 'Show password'}
                className="absolute top-1/2 right-3 -translate-y-1/2 rounded p-1 text-[#C9B8E8] hover:text-white"
              >
                {showPassword ? <EyeOff className="h-4 w-4" /> : <Eye className="h-4 w-4" />}
              </button>
            </div>
            {errors.password && (
              <p className="mt-1 text-[11px] text-rose-400">{errors.password}</p>
            )}
          </div>

          <PasswordStrengthIndicator password={password} />

          <div>
            <label htmlFor="reg-confirm" className="mb-1 block text-xs font-medium text-[#E6DCF8]">
              Confirm Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#B44CFF]" />
              <input
                id="reg-confirm"
                type={showPassword ? 'text' : 'password'}
                autoComplete="new-password"
                value={confirmPassword}
                onChange={(e) => setConfirmPassword(e.target.value)}
                placeholder="Re-enter your password"
                className="w-full rounded-xl border border-[#9B46FF]/40 bg-[#0B0518]/90 py-2.5 pr-4 pl-10 text-sm text-white placeholder-[#7D6B9E] focus:border-[#B44CFF] focus:outline-none focus:ring-2 focus:ring-[#8B20FF]/40"
              />
            </div>
            {errors.confirmPassword && (
              <p className="mt-1 text-[11px] text-rose-400">{errors.confirmPassword}</p>
            )}
          </div>

          <div className="space-y-2 pt-1 text-xs text-[#C9B8E8]">
            <label className="flex cursor-pointer items-start gap-2">
              <input
                type="checkbox"
                checked={acceptTerms}
                onChange={(e) => setAcceptTerms(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-[#9B46FF]/50 bg-[#0B0518] accent-[#8B20FF]"
              />
              <span>Accept Terms and Conditions</span>
            </label>
            {errors.terms && <p className="text-[11px] text-rose-400">{errors.terms}</p>}

            <label className="flex cursor-pointer items-start gap-2">
              <input
                type="checkbox"
                checked={acceptPrivacy}
                onChange={(e) => setAcceptPrivacy(e.target.checked)}
                className="mt-0.5 h-4 w-4 rounded border-[#9B46FF]/50 bg-[#0B0518] accent-[#8B20FF]"
              />
              <span>Accept Privacy Policy</span>
            </label>
            {errors.privacy && <p className="text-[11px] text-rose-400">{errors.privacy}</p>}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#9D3BFF] via-[#8B20FF] to-[#6B18E8] py-3 text-xs font-semibold tracking-wider text-white uppercase shadow-[0_0_24px_rgba(139,32,255,0.65)] transition-all hover:scale-[1.01] disabled:opacity-60"
          >
            {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{isLoading ? 'Creating Account...' : 'Create Account'}</span>
          </button>
        </form>

        <p className="border-t border-white/10 pt-4 text-center text-xs text-[#C9B8E8]">
          Already have an account?{' '}
          <Link to="/login" className="font-semibold text-[#D79EFF] hover:text-white">
            Sign In.
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
};
