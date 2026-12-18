import React, { useState } from 'react';
import { motion } from 'framer-motion';
import { Brain, Cpu, Globe2, LayoutDashboard } from 'lucide-react';

const JOURNEY_STAGES = [
  { stage: 'Stage 01', title: 'The Idea', desc: 'Initial vision for PRIME EVOLVES.' },
  { stage: 'Stage 02', title: 'Concept Development', desc: 'Defining the platform experience.' },
  { stage: 'Stage 03', title: 'Technology Exploration', desc: 'Exploring modern technologies.' },
  { stage: 'Stage 04', title: 'Platform Development', desc: 'Building the digital ecosystem.' },
  { stage: 'Stage 05', title: 'Continuous Evolution', desc: 'Improving the experience.' },
];

const DIFFERENTIATORS = [
  {
    title: 'Modern Interface Experience',
    desc: 'Designed around clarity, responsiveness, and dark-mode ergonomics for focused market study.',
    Icon: LayoutDashboard,
  },
  {
    title: 'Intelligent Analytical Concepts',
    desc: 'Brings together structured visual charts, technical concepts, and AI-assisted explanations.',
    Icon: Brain,
  },
  {
    title: 'Connected Financial Market Ecosystem',
    desc: 'Organizes global market categories, educational pathways, and tools in one cohesive architecture.',
    Icon: Globe2,
  },
  {
    title: 'Technology-Driven Innovation',
    desc: 'Built iteratively using modern web standards and modular software engineering.',
    Icon: Cpu,
  },
];

export const JourneyDifferenceSection: React.FC = () => {
  const [activeStage, setActiveStage] = useState(3);

  return (
    <div className="mx-auto max-w-[1440px] space-y-12 px-4 py-12 sm:px-6 lg:px-8">
      {/* Our Journey (Conceptual stages, no fabricated dates) */}
      <section>
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B44CFF] uppercase">
            CONCEPTUAL DEVELOPMENT STAGES
          </p>
          <h2 className="font-display mt-2 text-2xl font-bold tracking-wider text-white uppercase sm:text-3xl">
            THE JOURNEY OF EVOLUTION
          </h2>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
          {JOURNEY_STAGES.map((item, idx) => {
            const active = idx === activeStage;
            return (
              <button
                key={item.title}
                type="button"
                onClick={() => setActiveStage(idx)}
                aria-pressed={active}
                className={`flex flex-col items-start rounded-2xl border p-4 text-left transition-all duration-200 ${
                  active
                    ? 'border-[#B44CFF] bg-[#8B20FF]/25 shadow-[0_0_22px_rgba(139,32,255,0.45)]'
                    : 'border-white/10 bg-[#0D061B]/80 hover:border-[#9B46FF]/45'
                }`}
              >
                <span className="rounded-full bg-white/10 px-2.5 py-0.5 text-[10px] font-bold text-[#D79EFF] uppercase">
                  {item.stage}
                </span>
                <h3 className="font-display mt-3 text-xs font-bold text-white uppercase">
                  {item.title}
                </h3>
                <p className="mt-1.5 text-xs text-[#C9B8E8]">{item.desc}</p>
              </button>
            );
          })}
        </div>
      </section>

      {/* What Makes PRIME EVOLVES Different? */}
      <section>
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B44CFF] uppercase">
            OUR APPROACH
          </p>
          <h2 className="font-display mt-2 text-2xl font-bold tracking-wider text-white uppercase sm:text-3xl">
            ONE VISION. A NEW DIGITAL EXPERIENCE.
          </h2>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {DIFFERENTIATORS.map(({ title, desc, Icon }, idx) => (
            <motion.article
              key={title}
              initial={{ opacity: 0, y: 16 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.15 }}
              transition={{ duration: 0.4, delay: idx * 0.06 }}
              className="feature-card-surface rounded-2xl p-5"
            >
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#9B46FF]/45 bg-[#8B20FF]/20">
                <Icon className="h-5 w-5 text-[#D79EFF]" />
              </div>
              <h3 className="font-display mt-4 text-sm font-bold text-white uppercase">
                {title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#C9B8E8]">{desc}</p>
            </motion.article>
          ))}
        </div>
      </section>
    </div>
  );
};
