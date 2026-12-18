import React from 'react';
import { motion } from 'framer-motion';
import { Brain, Compass, Globe2, Lightbulb, Sparkles } from 'lucide-react';

const MISSION_CARDS = [
  {
    title: 'Innovation',
    desc: 'Explore modern technologies and new ways to understand financial markets.',
    Icon: Lightbulb,
  },
  {
    title: 'Intelligence',
    desc: 'Bring analytical tools and intelligent technologies into one digital ecosystem.',
    Icon: Brain,
  },
  {
    title: 'Accessibility',
    desc: 'Create an intuitive experience for users exploring financial markets.',
    Icon: Compass,
  },
  {
    title: 'Evolution',
    desc: 'Continuously improve the platform through thoughtful design and technology.',
    Icon: Sparkles,
  },
];

export const VisionMissionSection: React.FC = () => {
  return (
    <div id="our-vision" className="mx-auto max-w-[1440px] space-y-12 px-4 py-12 sm:px-6 lg:px-8">
      {/* Our Vision */}
      <section className="grid grid-cols-1 items-center gap-8 lg:grid-cols-12">
        <div className="flex items-center justify-center lg:col-span-5">
          <div className="relative flex h-64 w-64 items-center justify-center">
            <div className="absolute inset-0 animate-[spin_28s_linear_infinite] rounded-full border border-[#9B46FF]/40 shadow-[0_0_45px_rgba(139,32,255,0.28)]" />
            <div className="absolute inset-5 animate-[spin_18s_linear_infinite_reverse] rounded-full border border-dashed border-[#B44CFF]/50" />
            <div className="flex h-36 w-36 flex-col items-center justify-center rounded-full border border-[#B44CFF]/60 bg-gradient-to-br from-[#2B0F54] to-[#080412]">
              <Globe2 className="h-10 w-10 text-[#D79EFF]" />
              <span className="font-display mt-2 text-[10px] font-bold tracking-[0.18em] text-white uppercase">
                GLOBAL VISION
              </span>
            </div>
            {/* Animated global light points */}
            <span className="absolute top-6 left-10 h-2.5 w-2.5 animate-ping rounded-full bg-[#B44CFF]" />
            <span className="absolute right-8 bottom-10 h-2 w-2 animate-pulse rounded-full bg-[#D79EFF]" />
          </div>
        </div>

        <motion.div
          initial={{ opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5 }}
          className="lg:col-span-7"
        >
          <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B44CFF] uppercase">
            OUR VISION
          </p>
          <h2 className="font-display mt-2 text-2xl font-bold tracking-wider text-white uppercase sm:text-3xl">
            REIMAGINING THE FUTURE OF FINANCIAL TECHNOLOGY
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-[#C9B8E8] sm:text-base">
            Our vision is to explore how intelligent technology and modern digital
            experiences can make financial market information more accessible,
            understandable and interactive.
          </p>
        </motion.div>
      </section>

      {/* Our Mission */}
      <section>
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B44CFF] uppercase">
            OUR MISSION
          </p>
          <h2 className="font-display mt-2 text-2xl font-bold tracking-wider text-white uppercase sm:text-3xl">
            BUILT WITH PURPOSE. DESIGNED FOR PROGRESS.
          </h2>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {MISSION_CARDS.map(({ title, desc, Icon }) => (
            <article key={title} className="feature-card-surface rounded-2xl p-5">
              <div className="flex h-11 w-11 items-center justify-center rounded-xl border border-[#9B46FF]/45 bg-[#8B20FF]/20">
                <Icon className="h-5 w-5 text-[#D79EFF]" />
              </div>
              <h3 className="font-display mt-4 text-sm font-bold text-white uppercase">
                {title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#C9B8E8] sm:text-sm">{desc}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
};
