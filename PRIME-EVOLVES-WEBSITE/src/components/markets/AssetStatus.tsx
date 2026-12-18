import React from 'react';
import type { AssetAvailabilityStatus } from '../../types/market';

interface AssetStatusProps {
  status: AssetAvailabilityStatus;
  reason?: string;
  compact?: boolean;
}

const STATUS_STYLES: Record<
  AssetAvailabilityStatus,
  { badge: string; dot: string; label: string }
> = {
  AVAILABLE: {
    badge: 'border-emerald-500/40 bg-emerald-500/12 text-emerald-300',
    dot: 'bg-emerald-400 shadow-[0_0_8px_rgba(52,211,153,0.8)]',
    label: 'AVAILABLE',
  },
  UNAVAILABLE: {
    badge: 'border-slate-500/40 bg-slate-500/15 text-slate-300',
    dot: 'bg-slate-400',
    label: 'UNAVAILABLE',
  },
  CONNECTING: {
    badge: 'border-amber-400/45 bg-amber-500/15 text-amber-300',
    dot: 'bg-amber-400 animate-pulse',
    label: 'CONNECTING',
  },
  'MARKET CLOSED': {
    badge: 'border-indigo-400/40 bg-indigo-500/15 text-indigo-200',
    dot: 'bg-indigo-400',
    label: 'MARKET CLOSED',
  },
  'PROVIDER ERROR': {
    badge: 'border-rose-500/45 bg-rose-500/15 text-rose-300',
    dot: 'bg-rose-400 shadow-[0_0_8px_rgba(251,113,133,0.75)]',
    label: 'PROVIDER ERROR',
  },
};

export const AssetStatus: React.FC<AssetStatusProps> = ({
  status,
  reason,
  compact = false,
}) => {
  const style = STATUS_STYLES[status] ?? STATUS_STYLES.UNAVAILABLE;

  return (
    <span
      title={reason || style.label}
      className={`inline-flex items-center gap-1.5 rounded-full border font-semibold tracking-wider uppercase ${
        compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-[10px]'
      } ${style.badge}`}
    >
      <span className={`h-1.5 w-1.5 rounded-full ${style.dot}`} />
      <span>{style.label}</span>
    </span>
  );
};
