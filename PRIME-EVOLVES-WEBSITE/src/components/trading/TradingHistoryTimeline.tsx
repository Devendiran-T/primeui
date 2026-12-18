import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Clock } from 'lucide-react';

interface Milestone {
  id: string;
  era: string;
  title: string;
  summary: string;
  detail: string;
}

const MILESTONES: Milestone[] = [
  {
    id: 'ancient',
    era: '~3000 BCE',
    title: 'Ancient Trade',
    summary: 'Exchange of goods and commodities across early civilizations.',
    detail:
      'Before standardized money, merchants in Mesopotamia and the Mediterranean exchanged grain, metals, spices, and livestock using barter and early clay-tablet contracts.',
  },
  {
    id: 'early',
    era: '1602',
    title: 'Early Financial Markets',
    summary: 'Development of organized trading and formal exchanges.',
    detail:
      'The Dutch East India Company issued tradable shares in Amsterdam in 1602, establishing one of the earliest continuous secondary markets for equity and maritime ventures.',
  },
  {
    id: 'stock-exchanges',
    era: '1792–1900s',
    title: 'Stock Exchanges',
    summary: 'Growth of formal securities markets and standardized rules.',
    detail:
      'Following the 1792 Buttonwood Agreement in New York and regional exchanges in London and Tokyo, physical trading floors introduced clearinghouses, tick sizes, and investor disclosures.',
  },
  {
    id: 'electronic',
    era: '1971',
    title: 'Electronic Trading',
    summary: 'Transition from physical trading floors to computer-based systems.',
    detail:
      'NASDAQ launched in 1971 as the world’s first electronic stock market, replacing paper-based quote boards with networked computer terminals.',
  },
  {
    id: 'online',
    era: '1990s',
    title: 'Online Trading',
    summary: 'Internet-based access to financial markets for individuals.',
    detail:
      'Consumer internet adoption allowed retail participants to view market quotes, study charts, and route orders through online brokerage platforms.',
  },
  {
    id: 'modern',
    era: '2010s–Present',
    title: 'Modern Trading',
    summary: 'Mobile platforms, algorithmic systems and AI-assisted analysis.',
    detail:
      'Today’s markets operate on ultra-low-latency networks, mobile terminals, quantitative algorithms, and AI-assisted analytical tools across global asset classes.',
  },
];

export const TradingHistoryTimeline: React.FC = () => {
  const [activeId, setActiveId] = useState<string>('ancient');
  const activeMilestone = MILESTONES.find((m) => m.id === activeId) ?? MILESTONES[0];

  return (
    <section className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B44CFF] uppercase">
          HISTORICAL PERSPECTIVE
        </p>
        <h2 className="font-display mt-2 text-2xl font-bold tracking-wider text-white uppercase sm:text-3xl">
          History of Trading
        </h2>
        <p className="mt-2 text-sm text-[#C9B8E8]">
          Select any milestone to explore how financial exchange evolved over millennia.
        </p>
      </div>

      {/* Interactive Horizontal Timeline */}
      <div className="mt-8 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-6">
        {MILESTONES.map((m, idx) => {
          const isActive = m.id === activeId;
          return (
            <button
              key={m.id}
              type="button"
              onClick={() => setActiveId(m.id)}
              aria-pressed={isActive}
              className={`flex flex-col items-start rounded-2xl border p-3.5 text-left transition-all duration-200 ${
                isActive
                  ? 'border-[#B44CFF] bg-[#8B20FF]/25 shadow-[0_0_24px_rgba(139,32,255,0.45)]'
                  : 'border-white/10 bg-[#0D061B]/80 hover:border-[#9B46FF]/50 hover:bg-[#160A2D]/85'
              }`}
            >
              <span className="inline-flex items-center gap-1 rounded-full bg-white/10 px-2 py-0.5 text-[10px] font-bold text-[#D79EFF]">
                <Clock className="h-3 w-3" />
                {m.era}
              </span>
              <span className="font-display mt-2 text-xs font-bold text-white uppercase">
                {idx + 1}. {m.title}
              </span>
            </button>
          );
        })}
      </div>

      {/* Active Milestone Detail Card */}
      <motion.div
        key={activeMilestone.id}
        initial={{ opacity: 0, y: 8 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.25 }}
        className="feature-card-surface mt-4 rounded-2xl p-6"
      >
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h3 className="font-display text-lg font-bold text-white uppercase">
            {activeMilestone.title}
          </h3>
          <span className="rounded-full border border-[#9B46FF]/50 bg-[#8B20FF]/20 px-3 py-1 text-xs font-semibold text-[#D79EFF]">
            {activeMilestone.era}
          </span>
        </div>
        <p className="mt-2 text-sm font-medium text-[#E6DCF8]">{activeMilestone.summary}</p>
        <p className="mt-2 text-xs leading-relaxed text-[#C9B8E8] sm:text-sm">
          {activeMilestone.detail}
        </p>
      </motion.div>
    </section>
  );
};
