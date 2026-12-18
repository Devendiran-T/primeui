import React, { useState } from 'react';
import { BarChart2, Bot, Cloud, Cpu, Network, Zap } from 'lucide-react';

const TECH_ITEMS = [
  {
    id: 'ai',
    title: 'Artificial Intelligence',
    desc: 'Designed to assist users with structured market summaries and educational context.',
    Icon: Bot,
  },
  {
    id: 'ml',
    title: 'Machine Learning',
    desc: 'Pattern-recognition concepts that help categorize market regimes and historical behavior.',
    Icon: Cpu,
  },
  {
    id: 'realtime',
    title: 'Real-Time Data Processing',
    desc: 'Event-driven streaming architecture built to handle live market feeds when connected.',
    Icon: Zap,
  },
  {
    id: 'cloud',
    title: 'Cloud-Based Architecture',
    desc: 'Modular web delivery allowing access across modern desktop and mobile browsers.',
    Icon: Cloud,
  },
  {
    id: 'api',
    title: 'API Integration',
    desc: 'Clean REST and WebSocket boundaries separating market providers from frontend views.',
    Icon: Network,
  },
  {
    id: 'viz',
    title: 'Data Visualization',
    desc: 'High-clarity canvas and SVG rendering for responsive charts and analytical diagrams.',
    Icon: BarChart2,
  },
];

export const PlatformTechSection: React.FC = () => {
  const [selectedId, setSelectedId] = useState(TECH_ITEMS[0].id);
  const current = TECH_ITEMS.find((t) => t.id === selectedId) ?? TECH_ITEMS[0];

  return (
    <section className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B44CFF] uppercase">
          CORE ARCHITECTURE
        </p>
        <h2 className="font-display mt-2 text-2xl font-bold tracking-wider text-white uppercase sm:text-3xl">
          BUILT AROUND MODERN TECHNOLOGY
        </h2>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 lg:grid-cols-12">
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:col-span-7">
          {TECH_ITEMS.map(({ id, title, Icon }) => {
            const active = id === selectedId;
            return (
              <button
                key={id}
                type="button"
                onClick={() => setSelectedId(id)}
                aria-pressed={active}
                className={`flex flex-col items-center justify-center rounded-2xl border p-5 text-center transition-all duration-200 ${
                  active
                    ? 'border-[#B44CFF] bg-[#8B20FF]/25 shadow-[0_0_24px_rgba(139,32,255,0.45)]'
                    : 'border-white/10 bg-[#0D061B]/80 hover:border-[#9B46FF]/50'
                }`}
              >
                <Icon className="h-6 w-6 text-[#D79EFF]" />
                <span className="font-display mt-3 text-xs font-bold text-white uppercase">
                  {title}
                </span>
              </button>
            );
          })}
        </div>

        <div className="feature-card-surface flex flex-col items-center justify-center rounded-2xl p-6 text-center lg:col-span-5">
          <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#B44CFF]/50 bg-[#8B20FF]/25 shadow-[0_0_30px_rgba(139,32,255,0.45)]">
            <current.Icon className="h-8 w-8 text-[#E6DCF8]" />
          </div>
          <h3 className="font-display mt-4 text-lg font-bold text-white uppercase">
            {current.title}
          </h3>
          <p className="mt-2 max-w-sm text-sm leading-relaxed text-[#C9B8E8]">
            {current.desc}
          </p>
        </div>
      </div>
    </section>
  );
};
