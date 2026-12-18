import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { AlertCircle, Eye, EyeOff, Loader2, Lock, Mail } from 'lucide-react';
import { AuthLayout } from '../../components/auth/AuthLayout';
import { isValidEmail } from '../../utils/authValidation';
import { authApi } from '../../services/authApi';
import { useAuth } from '../../context/AuthContext';

export const LoginPage: React.FC = () => {
  const navigate = useNavigate();
  const { setUser, refreshAuth } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [rememberMe, setRememberMe] = useState(false);
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const validate = () => {
    const next: { email?: string; password?: string } = {};
    if (!email.trim()) next.email = 'Email address is required.';
    else if (!isValidEmail(email)) next.email = 'Please enter a valid email address.';
    if (!password) next.password = 'Password is required.';
    setErrors(next);
    return Object.keys(next).length === 0;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setServerError(null);
    if (!validate()) return;

    setIsLoading(true);
    const res = await authApi.login({ email: email.trim(), password, rememberMe });
    setIsLoading(false);

    if (!res.ok) {
      setServerError(res.message);
      return;
    }

    if (res.user) {
      setUser(res.user);
    } else {
      await refreshAuth();
    }
    navigate('/profile', { replace: true });
  };

  return (
    <AuthLayout>
      <div className="space-y-6">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B44CFF] uppercase">
            CLIENT ACCESS
          </p>
          <h1 className="font-display mt-1.5 text-2xl font-extrabold tracking-wider text-white uppercase sm:text-3xl">
            WELCOME BACK
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[#C9B8E8] sm:text-sm">
            Your journey into intelligent trading continues here.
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

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="login-email" className="mb-1.5 block text-xs font-medium text-[#E6DCF8]">
              Email Address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#B44CFF]" />
              <input
                id="login-email"
                type="email"
                autoComplete="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full rounded-xl border border-[#9B46FF]/40 bg-[#0B0518]/90 py-2.5 pr-4 pl-10 text-sm text-white placeholder-[#7D6B9E] transition-colors focus:border-[#B44CFF] focus:outline-none focus:ring-2 focus:ring-[#8B20FF]/40"
              />
            </div>
            {errors.email && <p className="mt-1 text-[11px] text-rose-400">{errors.email}</p>}
          </div>

          <div>
            <label htmlFor="login-password" className="mb-1.5 block text-xs font-medium text-[#E6DCF8]">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#B44CFF]" />
              <input
                id="login-password"
                type={showPassword ? 'text' : 'password'}
                autoComplete="current-password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="Enter your password"
                className="w-full rounded-xl border border-[#9B46FF]/40 bg-[#0B0518]/90 py-2.5 pr-10 pl-10 text-sm text-white placeholder-[#7D6B9E] transition-colors focus:border-[#B44CFF] focus:outline-none focus:ring-2 focus:ring-[#8B20FF]/40"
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

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <label className="inline-flex cursor-pointer items-center gap-2 text-[#C9B8E8]">
              <input
                type="checkbox"
                checked={rememberMe}
                onChange={(e) => setRememberMe(e.target.checked)}
                className="h-4 w-4 rounded border-[#9B46FF]/50 bg-[#0B0518] accent-[#8B20FF]"
              />
              <span>Remember Me</span>
            </label>

            <Link
              to="/forgot-password"
              className="font-medium text-[#D79EFF] transition-colors hover:text-white"
            >
              Forgot Password?
            </Link>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#9D3BFF] via-[#8B20FF] to-[#6B18E8] py-3 text-xs font-semibold tracking-wider text-white uppercase shadow-[0_0_24px_rgba(139,32,255,0.65)] transition-all hover:scale-[1.01] disabled:opacity-60"
          >
            {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{isLoading ? 'Signing In...' : 'Sign In'}</span>
          </button>
        </form>

        <p className="border-t border-white/10 pt-4 text-center text-xs text-[#C9B8E8]">
          Don&apos;t have an account?{' '}
          <Link to="/register" className="font-semibold text-[#D79EFF] hover:text-white">
            Create Account.
          </Link>
        </p>
      </div>
    </AuthLayout>
  );
};
