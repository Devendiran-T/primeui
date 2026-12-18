import React from 'react';
import {
  BarChart3,
  BookOpen,
  Brain,
  CandlestickChart,
  Globe2,
  UserCheck,
} from 'lucide-react';
import { PrimeLogo } from '../common/PrimeLogo';

const NODES = [
  { label: 'Markets', Icon: Globe2 },
  { label: 'Analysis', Icon: BarChart3 },
  { label: 'Intelligence', Icon: Brain },
  { label: 'Trading Tools', Icon: CandlestickChart },
  { label: 'Account Management', Icon: UserCheck },
  { label: 'Learning Resources', Icon: BookOpen },
];

export const PlatformEcosystemSection: React.FC = () => {
  return (
    <section className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B44CFF] uppercase">
          CONNECTED ARCHITECTURE
        </p>
        <h2 className="font-display mt-2 text-2xl font-bold tracking-wider text-white uppercase sm:text-3xl">
          The PRIME EVOLVES Ecosystem
        </h2>
      </div>

      <div className="feature-card-surface mt-8 rounded-3xl p-6 sm:p-10">
        <div className="flex flex-col items-center gap-8 lg:flex-row lg:justify-between">
          {/* Left 3 nodes */}
          <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-3 lg:w-1/3 lg:grid-cols-1">
            {NODES.slice(0, 3).map(({ label, Icon }) => (
              <div
                key={label}
                className="flex items-center gap-3 rounded-2xl border border-[#9B46FF]/35 bg-[#0B0518]/85 px-4 py-3"
              >
                <Icon className="h-5 w-5 text-[#D79EFF]" />
                <span className="font-display text-xs font-bold text-white uppercase">
                  {label}
                </span>
              </div>
            ))}
          </div>

          {/* Central Hub */}
          <div className="relative flex flex-col items-center justify-center">
            <div className="flex h-36 w-36 flex-col items-center justify-center rounded-full border border-[#B44CFF]/70 bg-gradient-to-br from-[#2B0F54] to-[#080412] shadow-[0_0_45px_rgba(139,32,255,0.5)]">
              <PrimeLogo size={42} />
              <span className="font-display mt-2 text-[10px] font-bold tracking-[0.18em] text-white uppercase">
                PRIME EVOLVES
              </span>
            </div>
          </div>

          {/* Right 3 nodes */}
          <div className="grid w-full grid-cols-1 gap-3 sm:grid-cols-3 lg:w-1/3 lg:grid-cols-1">
            {NODES.slice(3).map(({ label, Icon }) => (
              <div
                key={label}
                className="flex items-center gap-3 rounded-2xl border border-[#9B46FF]/35 bg-[#0B0518]/85 px-4 py-3"
              >
                <Icon className="h-5 w-5 text-[#D79EFF]" />
                <span className="font-display text-xs font-bold text-white uppercase">
                  {label}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
};
