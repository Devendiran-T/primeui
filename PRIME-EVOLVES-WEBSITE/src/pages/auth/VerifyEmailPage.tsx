import React, { useState } from 'react';
import { Link, useLocation, useSearchParams } from 'react-router-dom';
import { AlertCircle, ArrowLeft, CheckCircle2, Loader2, MailCheck, RefreshCw } from 'lucide-react';
import { AuthLayout } from '../../components/auth/AuthLayout';
import { authApi } from '../../services/authApi';

export const VerifyEmailPage: React.FC = () => {
  const location = useLocation();
  const [searchParams] = useSearchParams();
  const stateEmail = (location.state as { email?: string } | null)?.email;
  const email = stateEmail || searchParams.get('email') || 'your registered email address';
  const initialStatus = searchParams.get('status');

  const [isResending, setIsResending] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
  } | null>(
    initialStatus === 'verified'
      ? { type: 'success', text: 'Your email address has been verified. You may now sign in.' }
      : initialStatus === 'failed'
        ? { type: 'error', text: 'Email verification failed or the link has expired.' }
        : null
  );

  const handleResend = async () => {
    setIsResending(true);
    setStatusMessage(null);
    const res = await authApi.resendVerification({ email });
    setIsResending(false);
    setStatusMessage({
      type: res.ok ? 'success' : 'error',
      text: res.message,
    });
  };

  return (
    <AuthLayout>
      <div className="space-y-6 text-center">
        <div className="mx-auto flex h-16 w-16 items-center justify-center rounded-2xl border border-[#9B46FF]/50 bg-[#8B20FF]/20">
          <MailCheck className="h-8 w-8 text-[#D79EFF]" />
        </div>

        <div>
          <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B44CFF] uppercase">
            ACCOUNT ACTIVATION
          </p>
          <h1 className="font-display mt-1.5 text-2xl font-extrabold tracking-wider text-white uppercase sm:text-3xl">
            VERIFY YOUR EMAIL
          </h1>
          <p className="mt-2 text-xs leading-relaxed text-[#C9B8E8] sm:text-sm">
            Please check your inbox and follow the verification link to activate your
            account.
          </p>
          <p className="mt-2 rounded-xl border border-white/10 bg-[#0B0518]/80 px-3 py-2 text-xs font-semibold text-white">
            {email}
          </p>
        </div>

        {statusMessage && (
          <div
            role="alert"
            className={`flex items-start gap-2.5 rounded-xl border p-3 text-left text-xs ${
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

        <button
          type="button"
          onClick={handleResend}
          disabled={isResending}
          className="inline-flex w-full items-center justify-center gap-2 rounded-full border border-[#9B46FF]/55 bg-[#8B20FF]/20 py-3 text-xs font-semibold tracking-wider text-white uppercase transition-colors hover:bg-[#8B20FF]/35 disabled:opacity-60"
        >
          {isResending ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <RefreshCw className="h-4 w-4" />
          )}
          <span>{isResending ? 'Resending...' : 'Resend Verification Email'}</span>
        </button>

        <div className="border-t border-white/10 pt-4">
          <Link
            to="/login"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#D79EFF] hover:text-white"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Return to Login</span>
          </Link>
        </div>
      </div>
    </AuthLayout>
  );
};
