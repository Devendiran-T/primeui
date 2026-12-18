import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, Loader2, Lock, Mail, ShieldCheck } from 'lucide-react';
import { PrimeLogo } from '../../components/common/PrimeLogo';
import { adminApi } from '../../services/adminApi';

export const AdminLoginPage: React.FC = () => {
  const navigate = useNavigate();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!email.trim() || !password) {
      setError('Administrator email and password are required.');
      return;
    }

    setIsLoading(true);
    try {
      await adminApi.login(email.trim(), password);
      navigate('/control-center/dashboard');
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen w-full items-center justify-center bg-[#03020A] px-4 text-white">
      <div className="feature-card-surface w-full max-w-md rounded-3xl p-8">
        <div className="flex flex-col items-center text-center">
          <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#B44CFF]/60 bg-[#8B20FF]/20">
            <PrimeLogo size={34} />
          </div>
          <span className="mt-3 inline-flex items-center gap-1.5 text-[10px] font-bold tracking-[0.22em] text-[#D79EFF] uppercase">
            <ShieldCheck className="h-3.5 w-3.5" />
            <span>RESTRICTED ACCESS</span>
          </span>
          <h1 className="font-display mt-2 text-2xl font-extrabold tracking-wider text-white uppercase">
            Control Center
          </h1>
          <p className="mt-1 text-xs text-[#A996CC]">
            Authorized administrators only.
          </p>
        </div>

        {error && (
          <div
            role="alert"
            className="mt-5 flex items-start gap-2 rounded-xl border border-rose-500/45 bg-rose-500/15 p-3 text-xs text-rose-200"
          >
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="admin-email" className="mb-1 block text-xs text-[#E6DCF8]">
              Administrator Email
            </label>
            <div className="relative">
              <Mail className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#B44CFF]" />
              <input
                id="admin-email"
                type="email"
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] py-2.5 pr-3 pl-9 text-sm text-white focus:border-[#B44CFF] focus:outline-none"
              />
            </div>
          </div>

          <div>
            <label htmlFor="admin-pw" className="mb-1 block text-xs text-[#E6DCF8]">
              Password
            </label>
            <div className="relative">
              <Lock className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-[#B44CFF]" />
              <input
                id="admin-pw"
                type="password"
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                className="w-full rounded-xl border border-[#9B46FF]/40 bg-[#0B0518] py-2.5 pr-3 pl-9 text-sm text-white focus:border-[#B44CFF] focus:outline-none"
              />
            </div>
          </div>

          <button
            type="submit"
            disabled={isLoading}
            className="flex w-full items-center justify-center gap-2 rounded-full bg-gradient-to-r from-[#9D3BFF] to-[#6B18E8] py-3 text-xs font-semibold tracking-wider text-white uppercase disabled:opacity-60"
          >
            {isLoading && <Loader2 className="h-4 w-4 animate-spin" />}
            <span>{isLoading ? 'Authenticating...' : 'Sign In to Control Center'}</span>
          </button>
        </form>
      </div>
    </div>
  );
};
