import React, { useState } from 'react';
import {
  Bot,
  Building2,
  Cpu,
  Globe,
  Monitor,
  PhoneCall,
  Smartphone,
} from 'lucide-react';

const TECH_STAGES = [
  {
    id: 'floors',
    title: 'Traditional Trading Floors',
    desc: 'Open-outcry pits where brokers shouted bids and offers and recorded transactions on paper tickets.',
    Icon: Building2,
  },
  {
    id: 'telephone',
    title: 'Telephone-Based Trading',
    desc: 'Clients called brokerage desks to request quotes and place orders verbally over phone lines.',
    Icon: PhoneCall,
  },
  {
    id: 'computerized',
    title: 'Computerized Trading',
    desc: 'Mainframes and electronic order books replaced manual chalkboards with automated price matching.',
    Icon: Monitor,
  },
  {
    id: 'internet',
    title: 'Internet-Based Trading',
    desc: 'Web platforms brought real-time market quotes and charting directly to personal computers.',
    Icon: Globe,
  },
  {
    id: 'mobile',
    title: 'Mobile Trading Applications',
    desc: 'Smartphones enabled market monitoring and chart analysis from virtually anywhere.',
    Icon: Smartphone,
  },
  {
    id: 'algorithmic',
    title: 'Algorithmic Trading',
    desc: 'Rule-based software systems execute and analyze market data at millisecond speeds.',
    Icon: Cpu,
  },
  {
    id: 'ai',
    title: 'AI-Assisted Market Analysis',
    desc: 'Machine learning models help surface market structure, volatility regimes, and educational insights.',
    Icon: Bot,
  },
];

export const TechEvolutionSection: React.FC = () => {
  const [selected, setSelected] = useState(TECH_STAGES[6].id);
  const current = TECH_STAGES.find((s) => s.id === selected) ?? TECH_STAGES[0];

  return (
    <section className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B44CFF] uppercase">
          INFRASTRUCTURE EVOLUTION
        </p>
        <h2 className="font-display mt-2 text-2xl font-bold tracking-wider text-white uppercase sm:text-3xl">
          Trading Technology Evolution
        </h2>
      </div>

      <div className="mt-8 grid grid-cols-2 gap-2.5 sm:grid-cols-4 lg:grid-cols-7">
        {TECH_STAGES.map(({ id, title, Icon }, idx) => {
          const active = id === selected;
          return (
            <button
              key={id}
              type="button"
              onClick={() => setSelected(id)}
              aria-pressed={active}
              className={`flex flex-col items-center rounded-2xl border p-3.5 text-center transition-all duration-200 ${
                active
                  ? 'border-[#B44CFF] bg-[#8B20FF]/25 shadow-[0_0_20px_rgba(139,32,255,0.4)]'
                  : 'border-white/10 bg-[#0D061B]/80 hover:border-[#9B46FF]/45'
              }`}
            >
              <Icon className="h-5 w-5 text-[#D79EFF]" />
              <span className="mt-2 text-[10px] font-bold text-[#A996CC]">0{idx + 1}</span>
              <span className="mt-1 text-xs font-semibold text-white">{title}</span>
            </button>
          );
        })}
      </div>

      <div className="feature-card-surface mt-4 rounded-2xl p-5 text-center">
        <h3 className="font-display text-base font-bold text-white uppercase">
          {current.title}
        </h3>
        <p className="mx-auto mt-2 max-w-2xl text-sm text-[#C9B8E8]">{current.desc}</p>
      </div>
    </section>
  );
};
