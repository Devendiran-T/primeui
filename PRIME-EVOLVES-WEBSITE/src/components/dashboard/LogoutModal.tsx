import React from 'react';
import { LogOut } from 'lucide-react';

interface LogoutModalProps {
  open: boolean;
  onCancel: () => void;
  onConfirm: () => void;
}

export const LogoutModal: React.FC<LogoutModalProps> = ({ open, onCancel, onConfirm }) => {
  if (!open) return null;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-label="Logout Confirmation"
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
    >
      <div className="feature-card-surface w-full max-w-md rounded-2xl p-6 text-center">
        <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl border border-rose-500/40 bg-rose-500/15">
          <LogOut className="h-6 w-6 text-rose-400" />
        </div>

        <h2 className="font-display mt-4 text-base font-extrabold tracking-wider text-white uppercase">
          ARE YOU SURE YOU WANT TO LOG OUT?
        </h2>
        <p className="mt-2 text-xs text-[#C9B8E8]">
          You will be signed out of your current PRIME EVOLVES session.
        </p>

        <div className="mt-6 flex items-center justify-center gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="rounded-full border border-white/15 bg-white/5 px-6 py-2 text-xs font-semibold text-[#E6DCF8] hover:text-white"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={onConfirm}
            className="rounded-full bg-rose-600 px-6 py-2 text-xs font-semibold text-white uppercase hover:bg-rose-500"
          >
            Logout
          </button>
        </div>
      </div>
    </div>
  );
};
