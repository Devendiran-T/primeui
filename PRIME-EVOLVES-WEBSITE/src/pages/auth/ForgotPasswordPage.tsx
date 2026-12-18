import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, Loader2, Mail } from 'lucide-react';
import { AuthLayout } from '../../components/auth/AuthLayout';
import { isValidEmail } from '../../utils/authValidation';
import { authApi } from '../../services/authApi';

export const ForgotPasswordPage: React.FC = () => {
  const [email, setEmail] = useState('');
  const [fieldError, setFieldError] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setStatusMessage(null);

    if (!email.trim()) {
      setFieldError('Email address is required.');
      return;
    }
    if (!isValidEmail(email)) {
      setFieldError('Please enter a valid email address.');
      return;
    }
    setFieldError(null);

    setIsLoading(true);
    const res = await authApi.forgotPassword({ email: email.trim() });
    setIsLoading(false);

    setStatusMessage({
      type: res.ok ? 'success' : 'error',
      text: res.message,
    });
  };

  return (
    <AuthLayout>
      <div className="space-y-6">
        <div>
          <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B44CFF] uppercase">
            PASSWORD RECOVERY
          </p>
          <h1 className="font-display mt-1.5 text-2xl font-extrabold tracking-wider text-white uppercase sm:text-3xl">
            FORGOT YOUR PASSWORD?
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[#C9B8E8] sm:text-sm">
            Enter your registered email address to receive password recovery instructions.
          </p>
        </div>

        {statusMessage && (
          <div
            role="alert"
            className={`flex items-start gap-2.5 rounded-xl border p-3 text-xs ${
              statusMessage.type === 'success'
                ? 'border-emerald-500/45 bg-emerald-500/15 text-emerald-200'
                : 'border-rose-500/45 bg-rose-500/15 text-rose-200'
            }`}
          >
            {statusMessage.type === 'success' ? (
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-emerald-400" />
            ) : (
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            )}
            <span>{statusMessage.text}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-4">
          <div>
            <label htmlFor="forgot-email" className="mb-1.5 block text-xs font-medium text-[#E6DCF8]">
              Email Address
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-[#B44CFF]" />
              <input
                id="forgot-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="name@example.com"
                className="w-full rounded-xl border border-[#9B46FF]/40 bg-[#0B0518]/90 py-2.5 pr-4 pl-10 text-sm text-white placeholder-[#7D6B9E] focus:border-[#B44CFF] focus:outline-none focus:ring-2 focus:ring-[#8B20FF]/40"
              />
            </div>
            {fieldError && <p className="mt-1 text-[11px] text-rose-400">{fieldError}</p>}
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#9D3BFF] via-[#8B20FF] to-[#6B18E8] py-3 text-xs font-semibold tracking-wider text-white uppercase shadow-[0_0_24px_rgba(139,32,255,0.65)] transition-all hover:scale-[1.01] disabled:opacity-60"
          >
            {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{isLoading ? 'Sending...' : 'Send Recovery Link'}</span>
          </button>
        </form>

        <div className="border-t border-white/10 pt-4 text-center">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D79EFF] hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to Login</span>
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
};
