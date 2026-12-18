import React from 'react';
import {
  Compass,
  FolderKanban,
  LayoutGrid,
  MonitorSmartphone,
  Sliders,
  UserCheck,
} from 'lucide-react';

const EXPERIENCE_ITEMS = [
  {
    title: 'Intuitive Navigation',
    desc: 'Clear top-level pathways connecting Markets, Trading Education, Platform Architecture, and Academy.',
    Icon: Compass,
  },
  {
    title: 'Responsive Interface',
    desc: 'Adaptive layouts crafted for desktop monitors, tablets, and mobile screens.',
    Icon: MonitorSmartphone,
  },
  {
    title: 'Organized Market Information',
    desc: 'Structured categories and status indicators keep complex market data easy to scan.',
    Icon: FolderKanban,
  },
  {
    title: 'Customizable Workspace',
    desc: 'Flexible chart display modes, drawing tools, and visual preferences.',
    Icon: Sliders,
  },
  {
    title: 'Interactive Analytical Tools',
    desc: 'Hands-on visual exploration through timelines, glossaries, and illustrative diagrams.',
    Icon: LayoutGrid,
  },
  {
    title: 'Clear Account Information',
    desc: 'Designed around transparent status indicators and accessible user controls.',
    Icon: UserCheck,
  },
];

export const PlatformExperienceSection: React.FC = () => {
  return (
    <section className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B44CFF] uppercase">
          USER EXPERIENCE
        </p>
        <h2 className="font-display mt-2 text-2xl font-bold tracking-wider text-white uppercase sm:text-3xl">
          DESIGNED FOR A SEAMLESS EXPERIENCE
        </h2>
      </div>

      {/* Illustrative UI Showcase */}
      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {EXPERIENCE_ITEMS.map(({ title, desc, Icon }) => (
          <article key={title} className="feature-card-surface rounded-2xl p-5">
            <div className="flex items-center justify-between">
              <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#9B46FF]/45 bg-[#8B20FF]/20">
                <Icon className="h-5 w-5 text-[#D79EFF]" />
              </div>
              <div className="flex gap-1" aria-hidden="true">
                <span className="h-2 w-2 rounded-full bg-[#9B46FF]/50" />
                <span className="h-2 w-2 rounded-full bg-[#B44CFF]/80" />
              </div>
            </div>
            <h3 className="font-display mt-4 text-sm font-bold text-white uppercase">
              {title}
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#C9B8E8] sm:text-sm">{desc}</p>
          </article>
        ))}
      </div>
    </section>
  );
};
