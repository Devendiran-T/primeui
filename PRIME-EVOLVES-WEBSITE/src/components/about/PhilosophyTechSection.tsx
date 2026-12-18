import React from 'react';
import {
  BarChart3,
  Bot,
  Brain,
  Code2,
  Cpu,
  Eye,
  Layout,
  LineChart,
  RefreshCw,
  Users,
} from 'lucide-react';
import { PrimeLogo } from '../common/PrimeLogo';

const PRINCIPLES = [
  { num: '01', title: 'Technology First', desc: 'Build around modern digital technologies.', Icon: Cpu },
  { num: '02', title: 'User Focused', desc: 'Prioritize clarity and usability.', Icon: Users },
  { num: '03', title: 'Intelligent Thinking', desc: 'Explore AI-assisted analytical experiences.', Icon: Brain },
  { num: '04', title: 'Continuous Innovation', desc: 'Improve and evolve continuously.', Icon: RefreshCw },
  { num: '05', title: 'Transparency', desc: 'Communicate platform capabilities and limitations clearly.', Icon: Eye },
];

const TECH_AREAS = [
  { label: 'Artificial Intelligence', Icon: Bot },
  { label: 'Machine Learning', Icon: Brain },
  { label: 'Financial Data Visualization', Icon: LineChart },
  { label: 'Market Analytics', Icon: BarChart3 },
  { label: 'Modern Web Technologies', Icon: Code2 },
  { label: 'Interactive User Experiences', Icon: Layout },
];

export const PhilosophyTechSection: React.FC = () => {
  return (
    <div className="mx-auto max-w-[1440px] space-y-12 px-4 py-12 sm:px-6 lg:px-8">
      {/* Our Core Philosophy */}
      <section>
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B44CFF] uppercase">
            CORE PHILOSOPHY
          </p>
          <h2 className="font-display mt-2 text-2xl font-bold tracking-wider text-white uppercase sm:text-3xl">
            THE PRINCIPLES BEHIND OUR EVOLUTION
          </h2>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {PRINCIPLES.map(({ num, title, desc, Icon }) => (
            <article key={title} className="feature-card-surface rounded-2xl p-5">
              <div className="flex items-center justify-between">
                <Icon className="h-5 w-5 text-[#D79EFF]" />
                <span className="font-display text-xs font-bold text-[#9B46FF]">{num}</span>
              </div>
              <h3 className="font-display mt-4 text-xs font-bold text-white uppercase">
                {title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#C9B8E8]">{desc}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Technology and Innovation Ecosystem */}
      <section>
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B44CFF] uppercase">
            TECHNOLOGY &amp; INNOVATION
          </p>
          <h2 className="font-display mt-2 text-2xl font-bold tracking-wider text-white uppercase sm:text-3xl">
            WHERE TECHNOLOGY MEETS INTELLIGENCE
          </h2>
        </div>

        <div className="feature-card-surface mt-8 rounded-3xl p-6 sm:p-10">
          <div className="flex flex-col items-center gap-8 lg:flex-row lg:justify-between">
            <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-3 lg:w-1/3 lg:grid-cols-1">
              {TECH_AREAS.slice(0, 3).map(({ label, Icon }) => (
                <div
                  key={label}
                  className="flex items-center gap-3 rounded-2xl border border-[#9B46FF]/35 bg-[#0B0518]/85 px-4 py-3"
                >
                  <Icon className="h-5 w-5 shrink-0 text-[#D79EFF]" />
                  <span className="font-display text-xs font-bold text-white uppercase">
                    {label}
                  </span>
                </div>
              ))}
            </div>

            <div className="flex flex-col items-center justify-center">
              <div className="flex h-36 w-36 flex-col items-center justify-center rounded-full border border-[#B44CFF]/70 bg-gradient-to-br from-[#2B0F54] to-[#080412] shadow-[0_0_45px_rgba(139,32,255,0.5)]">
                <PrimeLogo size={42} />
                <span className="font-display mt-2 text-[10px] font-bold tracking-[0.18em] text-white uppercase">
                  PRIME EVOLVES
                </span>
              </div>
            </div>

            <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-3 lg:w-1/3 lg:grid-cols-1">
              {TECH_AREAS.slice(3).map(({ label, Icon }) => (
                <div
                  key={label}
                  className="flex items-center gap-3 rounded-2xl border border-[#9B46FF]/35 bg-[#0B0518]/85 px-4 py-3"
                >
                  <Icon className="h-5 w-5 shrink-0 text-[#D79EFF]" />
                  <span className="font-display text-xs font-bold text-white uppercase">
                    {label}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      </section>
    </div>
  );
};
