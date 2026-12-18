import React from 'react';
import { AlertTriangle, CheckCircle2, Loader2, Radio, WifiOff } from 'lucide-react';
import type { MarketProviderInfo } from '../../types/market';

interface MarketProviderStatusProps {
  providers: MarketProviderInfo[];
  wsConnected: boolean;
}

export const MarketProviderStatus: React.FC<MarketProviderStatusProps> = ({
  providers,
  wsConnected,
}) => {
  return (
    <div className="feature-card-surface rounded-2xl p-4">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <h3 className="font-display text-xs font-bold tracking-wider text-white uppercase">
            Market Data Providers
          </h3>
          <p className="text-[11px] text-[#A996CC]">
            Dedicated category feeds · Live Forex &amp; OTC strictly isolated
          </p>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-semibold uppercase ${
            wsConnected
              ? 'border-emerald-500/40 bg-emerald-500/15 text-emerald-300'
              : 'border-amber-500/40 bg-amber-500/15 text-amber-300'
          }`}
        >
          <Radio className="h-3 w-3" />
          <span>{wsConnected ? 'WS Live' : 'WS Reconnecting'}</span>
        </span>
      </div>

      <div className="grid grid-cols-1 gap-2 sm:grid-cols-2 lg:grid-cols-3">
        {providers.map((provider) => {
          const isConnected = provider.status === 'CONNECTED' && provider.is_authorized;
          const isConnecting = provider.status === 'CONNECTING';
          const isError = provider.status === 'ERROR';

          return (
            <div
              key={provider.id}
              className="flex items-start justify-between gap-2 rounded-xl border border-white/10 bg-[#0B0518]/80 px-3 py-2"
            >
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="truncate text-xs font-semibold text-white">
                    {provider.name}
                  </span>
                  {provider.category === 'OTC' && (
                    <span className="rounded bg-amber-500/20 px-1 py-0.5 text-[9px] font-bold text-amber-300">
                      OTC
                    </span>
                  )}
                </div>
                <p className="text-[10px] text-[#8E7AB5]">{provider.category}</p>
                {provider.last_error && (
                  <p className="mt-0.5 truncate text-[10px] text-rose-300" title={provider.last_error}>
                    {provider.last_error}
                  </p>
                )}
              </div>

              <div className="flex shrink-0 flex-col items-end gap-0.5">
                {isConnected ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-emerald-300">
                    <CheckCircle2 className="h-3.5 w-3.5" />
                    CONNECTED
                  </span>
                ) : isConnecting ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-amber-300">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    CONNECTING
                  </span>
                ) : isError ? (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-rose-300">
                    <AlertTriangle className="h-3.5 w-3.5" />
                    ERROR
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-slate-300">
                    <WifiOff className="h-3.5 w-3.5" />
                    UNAVAILABLE
                  </span>
                )}

                {provider.latency_ms !== null && isConnected && (
                  <span className="text-[10px] text-[#A996CC]">{provider.latency_ms} ms</span>
                )}
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
};
