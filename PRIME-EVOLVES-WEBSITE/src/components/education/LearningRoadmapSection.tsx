import React from 'react';
import { motion } from 'framer-motion';

const ROADMAP_LEVELS = [
  {
    level: 'Level 01 – Beginner',
    badge: 'Foundation',
    topics: [
      'Understanding trading.',
      'Financial markets.',
      'Basic terminology.',
      'Candlestick introduction.',
    ],
  },
  {
    level: 'Level 02 – Intermediate',
    badge: 'Analysis',
    topics: [
      'Technical indicators.',
      'Trend analysis.',
      'Support and resistance.',
      'Chart interpretation.',
    ],
  },
  {
    level: 'Level 03 – Advanced',
    badge: 'Mastery',
    topics: [
      'Market structure.',
      'Volatility analysis.',
      'Advanced chart concepts.',
      'Risk management techniques.',
    ],
  },
];

export const LearningRoadmapSection: React.FC = () => {
  return (
    <section
      id="learning-roadmap"
      className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B44CFF] uppercase">
          PROGRESSION
        </p>
        <h2 className="font-display mt-2 text-2xl font-bold tracking-wider text-white uppercase sm:text-3xl">
          YOUR JOURNEY TO MARKET KNOWLEDGE
        </h2>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-5 md:grid-cols-3">
        {ROADMAP_LEVELS.map((item, idx) => (
          <motion.div
            key={item.level}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.2 }}
            transition={{ duration: 0.45, delay: idx * 0.1 }}
            className="feature-card-surface relative rounded-2xl p-6"
          >
            <span className="rounded-full border border-[#9B46FF]/45 bg-[#8B20FF]/20 px-3 py-0.5 text-[10px] font-semibold tracking-wider text-[#D79EFF] uppercase">
              {item.badge}
            </span>
            <h3 className="font-display mt-3 text-base font-bold text-white uppercase">
              {item.level}
            </h3>

            <ul className="mt-4 space-y-2.5">
              {item.topics.map((topic) => (
                <li key={topic} className="flex items-center gap-2.5 text-sm text-[#C9B8E8]">
                  <span className="h-2 w-2 shrink-0 rounded-full bg-[#B44CFF]" />
                  <span>{topic}</span>
                </li>
              ))}
            </ul>
          </motion.div>
        ))}
      </div>
    </section>
  );
};
