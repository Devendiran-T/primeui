import React, { useState } from 'react';
import { motion } from 'framer-motion';

interface AnalysisConcept {
  id: string;
  title: string;
  summary: string;
  svg: React.ReactNode;
}

const CONCEPTS: AnalysisConcept[] = [
  {
    id: 'major-trend',
    title: 'Major Trend Analysis',
    summary: 'Identifies broad, multi-session directional movement across higher timeframes.',
    svg: (
      <svg viewBox="0 0 300 120" className="h-36 w-full" aria-hidden="true">
        <line x1="12" y1="100" x2="288" y2="100" stroke="rgba(255,255,255,0.1)" />
        <polyline
          points="20,92 80,68 125,76 185,44 225,52 280,18"
          fill="none"
          stroke="#10B981"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <line x1="20" y1="95" x2="280" y2="24" stroke="#B44CFF" strokeWidth="1.5" strokeDasharray="5 4" />
      </svg>
    ),
  },
  {
    id: 'minor-trend',
    title: 'Minor Trend Analysis',
    summary: 'Highlights short-term pullbacks and swings within a larger market structure.',
    svg: (
      <svg viewBox="0 0 300 120" className="h-36 w-full" aria-hidden="true">
        <polyline
          points="20,84 55,54 85,72 125,40 155,60 198,28 232,48 280,20"
          fill="none"
          stroke="#D79EFF"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    id: 'sideways',
    title: 'Sideways Market Detection',
    summary: 'Illustrates range-bound consolidation where price oscillates between support and resistance.',
    svg: (
      <svg viewBox="0 0 300 120" className="h-36 w-full" aria-hidden="true">
        <line x1="16" y1="30" x2="284" y2="30" stroke="#EF4444" strokeWidth="1.5" strokeDasharray="4 4" />
        <line x1="16" y1="90" x2="284" y2="90" stroke="#10B981" strokeWidth="1.5" strokeDasharray="4 4" />
        <polyline
          points="20,60 65,34 110,86 155,35 205,85 250,36 280,62"
          fill="none"
          stroke="#B44CFF"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    id: 'volatility',
    title: 'Volatility Analysis',
    summary: 'Visualizes expansion and contraction in price range amplitude over time.',
    svg: (
      <svg viewBox="0 0 300 120" className="h-36 w-full" aria-hidden="true">
        <polyline
          points="20,60 45,56 70,63 95,22 125,98 155,18 185,95 215,48 250,65 280,58"
          fill="none"
          stroke="#F59E0B"
          strokeWidth="2.5"
          strokeLinecap="round"
        />
      </svg>
    ),
  },
  {
    id: 'structure',
    title: 'Market Structure',
    summary: 'Maps swing highs, swing lows, and key structural break levels.',
    svg: (
      <svg viewBox="0 0 300 120" className="h-36 w-full" aria-hidden="true">
        <polyline
          points="20,90 75,45 120,68 185,26 225,52 280,18"
          fill="none"
          stroke="#10B981"
          strokeWidth="2.5"
        />
        <circle cx="75" cy="45" r="4" fill="#D79EFF" />
        <circle cx="185" cy="26" r="4" fill="#D79EFF" />
        <line x1="75" y1="45" x2="280" y2="45" stroke="rgba(215,158,255,0.45)" strokeDasharray="4 3" />
      </svg>
    ),
  },
  {
    id: 'indicators',
    title: 'Technical Indicators',
    summary: 'Conceptual overlays such as moving averages and oscillators used to study momentum.',
    svg: (
      <svg viewBox="0 0 300 120" className="h-36 w-full" aria-hidden="true">
        <polyline
          points="20,86 70,58 115,66 170,38 220,44 280,22"
          fill="none"
          stroke="#8B20FF"
          strokeWidth="2"
        />
        <path
          d="M 20 82 Q 140 60 280 28"
          fill="none"
          stroke="#10B981"
          strokeWidth="2.5"
          strokeDasharray="6 3"
        />
      </svg>
    ),
  },
];

export const IntelligentAnalysisSection: React.FC = () => {
  const [activeId, setActiveId] = useState(CONCEPTS[0].id);
  const current = CONCEPTS.find((c) => c.id === activeId) ?? CONCEPTS[0];

  return (
    <section
      id="intelligent-analysis"
      className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B44CFF] uppercase">
          ANALYTICAL CONCEPTS
        </p>
        <h2 className="font-display mt-2 text-2xl font-bold tracking-wider text-white uppercase sm:text-3xl">
          INTELLIGENCE MEETS MARKET ANALYSIS
        </h2>
        <p className="mt-2 text-xs text-[#A996CC]">
          Conceptual demonstrations for educational illustration only — not live trading signals.
        </p>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:col-span-5 lg:grid-cols-1">
          {CONCEPTS.map((c) => {
            const active = c.id === activeId;
            return (
              <button
                key={c.id}
                type="button"
                onClick={() => setActiveId(c.id)}
                aria-pressed={active}
                className={`rounded-xl border px-4 py-3 text-left transition-all ${
                  active
                    ? 'border-[#B44CFF] bg-[#8B20FF]/25 text-white shadow-[0_0_18px_rgba(139,32,255,0.4)]'
                    : 'border-white/10 bg-[#0D061B]/80 text-[#C9B8E8] hover:border-[#9B46FF]/45 hover:text-white'
                }`}
              >
                <span className="font-display text-xs font-bold uppercase">{c.title}</span>
              </button>
            );
          })}
        </div>

        <motion.div
          key={current.id}
          initial={{ opacity: 0, y: 8 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.25 }}
          className="feature-card-surface flex flex-col justify-between rounded-2xl p-6 lg:col-span-7"
        >
          <div>
            <span className="rounded-full border border-[#9B46FF]/40 bg-[#8B20FF]/15 px-3 py-0.5 text-[10px] font-semibold tracking-wider text-[#D79EFF] uppercase">
              Conceptual Illustration
            </span>
            <h3 className="font-display mt-3 text-lg font-bold text-white uppercase">
              {current.title}
            </h3>
            <p className="mt-2 text-sm text-[#C9B8E8]">{current.summary}</p>
          </div>

          <div className="mt-6 rounded-xl border border-white/10 bg-[#070312]/90 p-4">
            {current.svg}
          </div>
        </motion.div>
      </div>
    </section>
  );
};
