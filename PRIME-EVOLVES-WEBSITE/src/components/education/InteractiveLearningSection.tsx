import React, { useState } from 'react';
import { AlertTriangle } from 'lucide-react';

export const InteractiveLearningSection: React.FC = () => {
  const [candleType, setCandleType] = useState<'bullish' | 'bearish'>('bullish');
  const [binaryDirection, setBinaryDirection] = useState<'CALL' | 'PUT'>('CALL');

  const isBull = candleType === 'bullish';

  return (
    <section className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B44CFF] uppercase">
          INTERACTIVE DIAGRAMS
        </p>
        <h2 className="font-display mt-2 text-2xl font-bold tracking-wider text-white uppercase sm:text-3xl">
          Interactive Learning Experience
        </h2>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* 1. Candlestick Learning */}
        <article className="feature-card-surface flex flex-col justify-between rounded-2xl p-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-white uppercase">
                Candlestick Learning
              </h3>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => setCandleType('bullish')}
                  className={`rounded-lg px-2.5 py-1 text-[10px] font-bold uppercase ${
                    isBull
                      ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/50'
                      : 'bg-white/5 text-[#A996CC]'
                  }`}
                >
                  Bullish
                </button>
                <button
                  type="button"
                  onClick={() => setCandleType('bearish')}
                  className={`rounded-lg px-2.5 py-1 text-[10px] font-bold uppercase ${
                    !isBull
                      ? 'bg-rose-500/25 text-rose-300 border border-rose-400/50'
                      : 'bg-white/5 text-[#A996CC]'
                  }`}
                >
                  Bearish
                </button>
              </div>
            </div>

            <div className="mt-4 flex items-center justify-center rounded-xl border border-white/10 bg-[#080412]/90 p-4">
              <svg viewBox="0 0 220 140" className="h-36 w-full" aria-hidden="true">
                <line
                  x1="110"
                  y1="14"
                  x2="110"
                  y2="126"
                  stroke={isBull ? '#10B981' : '#EF4444'}
                  strokeWidth="3"
                />
                <rect
                  x="88"
                  y="38"
                  width="44"
                  height="64"
                  rx="4"
                  fill={isBull ? '#10B981' : '#EF4444'}
                />
                <text x="140" y="20" fill="#E6DCF8" fontSize="10">High</text>
                <text x="140" y="128" fill="#E6DCF8" fontSize="10">Low</text>
                <text x="140" y="45" fill={isBull ? '#34D399' : '#FB7185'} fontSize="10">
                  {isBull ? 'Close' : 'Open'}
                </text>
                <text x="140" y="102" fill={isBull ? '#34D399' : '#FB7185'} fontSize="10">
                  {isBull ? 'Open' : 'Close'}
                </text>
              </svg>
            </div>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-[#C9B8E8]">
            {isBull
              ? 'Bullish candle: the Close price finished higher than the Open price.'
              : 'Bearish candle: the Close price finished lower than the Open price.'}
          </p>
        </article>

        {/* 2. Market Trend Learning */}
        <article className="feature-card-surface flex flex-col justify-between rounded-2xl p-5">
          <div>
            <h3 className="font-display text-sm font-bold text-white uppercase">
              Market Trend Learning
            </h3>
            <div className="mt-4 space-y-2.5">
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#080412]/90 px-3 py-2">
                <span className="text-xs font-semibold text-emerald-300">Uptrend</span>
                <svg width="90" height="28" viewBox="0 0 90 28" aria-hidden="true">
                  <polyline points="4,24 28,15 44,18 68,8 86,4" fill="none" stroke="#10B981" strokeWidth="2.5" />
                </svg>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#080412]/90 px-3 py-2">
                <span className="text-xs font-semibold text-rose-300">Downtrend</span>
                <svg width="90" height="28" viewBox="0 0 90 28" aria-hidden="true">
                  <polyline points="4,4 28,13 44,10 68,20 86,24" fill="none" stroke="#EF4444" strokeWidth="2.5" />
                </svg>
              </div>
              <div className="flex items-center justify-between rounded-xl border border-white/10 bg-[#080412]/90 px-3 py-2">
                <span className="text-xs font-semibold text-[#D79EFF]">Sideways Market</span>
                <svg width="90" height="28" viewBox="0 0 90 28" aria-hidden="true">
                  <polyline points="4,14 22,7 44,21 66,8 86,15" fill="none" stroke="#B44CFF" strokeWidth="2.5" />
                </svg>
              </div>
            </div>
          </div>

          <p className="mt-3 text-xs leading-relaxed text-[#C9B8E8]">
            Illustrative diagrams showing upward, downward, and range-bound price movement.
          </p>
        </article>

        {/* 3. Binary Options Learning */}
        <article className="feature-card-surface flex flex-col justify-between rounded-2xl p-5">
          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-sm font-bold text-white uppercase">
                Binary Options Learning
              </h3>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => setBinaryDirection('CALL')}
                  className={`rounded-lg px-2.5 py-1 text-[10px] font-bold uppercase ${
                    binaryDirection === 'CALL'
                      ? 'bg-emerald-500/25 text-emerald-300 border border-emerald-400/50'
                      : 'bg-white/5 text-[#A996CC]'
                  }`}
                >
                  CALL
                </button>
                <button
                  type="button"
                  onClick={() => setBinaryDirection('PUT')}
                  className={`rounded-lg px-2.5 py-1 text-[10px] font-bold uppercase ${
                    binaryDirection === 'PUT'
                      ? 'bg-rose-500/25 text-rose-300 border border-rose-400/50'
                      : 'bg-white/5 text-[#A996CC]'
                  }`}
                >
                  PUT
                </button>
              </div>
            </div>

            <div className="mt-4 space-y-2 rounded-xl border border-white/10 bg-[#080412]/90 p-3.5 text-xs">
              <div className="flex justify-between">
                <span className="text-[#A996CC]">Reference Price:</span>
                <span className="font-semibold text-white">Selected Strike Level</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#A996CC]">Condition ({binaryDirection}):</span>
                <span className="font-semibold text-[#D79EFF]">
                  {binaryDirection === 'CALL' ? 'Finish Above Reference' : 'Finish Below Reference'}
                </span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#A996CC]">Expiration:</span>
                <span className="font-semibold text-white">Predetermined Timestamp</span>
              </div>
              <div className="border-t border-white/10 pt-2 text-[11px] text-[#C9B8E8]">
                <strong>Possible Outcomes:</strong> Predetermined payout if the condition is
                met; otherwise, the invested amount is lost.
              </div>
            </div>
          </div>

          <div className="mt-3 flex items-start gap-2 rounded-lg border border-amber-400/35 bg-amber-500/10 p-2.5 text-[11px] text-amber-100">
            <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-300" />
            <span>
              Educational example only: binary options can result in losing the full
              amount invested.
            </span>
          </div>
        </article>
      </div>
    </section>
  );
};
