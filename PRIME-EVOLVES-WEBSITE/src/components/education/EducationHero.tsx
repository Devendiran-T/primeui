import React from 'react';
import { motion } from 'framer-motion';
import { ArrowDownRight, BookOpen, Compass, GraduationCap, LineChart } from 'lucide-react';

export const EducationHero: React.FC = () => {
  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section className="relative overflow-hidden py-12 sm:py-16 lg:py-20">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(139,32,255,0.22),transparent_60%)]"
      />

      <div className="relative mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55 }}
          className="lg:col-span-7"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-[#9B46FF]/45 bg-[#8B20FF]/15 px-3.5 py-1 text-[11px] font-semibold tracking-[0.2em] text-[#D79EFF] uppercase">
            <GraduationCap className="h-3.5 w-3.5" />
            <span>PRIME EVOLVES · EDUCATION HUB</span>
          </span>

          <h1 className="font-display mt-5 text-3xl font-extrabold tracking-wide text-white uppercase sm:text-4xl lg:text-5xl lg:leading-[1.12]">
            <span className="text-prime-silver">MASTER THE ART OF </span>
            <span className="text-evolves-purple">UNDERSTANDING MARKETS</span>
          </h1>

          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#C9B8E8] sm:text-base">
            From your first trading concept to advanced market analysis, explore
            knowledge that helps you understand the financial world.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              onClick={() => scrollTo('learning-paths')}
              className="group inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#9D3BFF] via-[#8B20FF] to-[#6B18E8] px-6 py-3 text-xs font-semibold tracking-wider text-white uppercase shadow-[0_0_26px_rgba(139,32,255,0.7)] transition-all duration-200 hover:scale-[1.03] hover:shadow-[0_0_34px_rgba(180,76,255,0.9)]"
            >
              <span>Start Learning</span>
              <ArrowDownRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
            </button>

            <button
              type="button"
              onClick={() => scrollTo('learning-roadmap')}
              className="inline-flex items-center gap-2 rounded-full border border-[#9B46FF]/55 bg-[#120726]/80 px-6 py-3 text-xs font-semibold tracking-wider text-[#E6DCF8] uppercase transition-all duration-200 hover:border-[#B44CFF] hover:bg-[#8B20FF]/20 hover:text-white"
            >
              <Compass className="h-4 w-4 text-[#B44CFF]" />
              <span>Explore Courses</span>
            </button>
          </div>
        </motion.div>

        {/* Right: 3D-Styled Digital Learning Environment */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.65, delay: 0.1 }}
          className="relative flex items-center justify-center lg:col-span-5"
        >
          <div className="relative flex h-72 w-72 items-center justify-center sm:h-80 sm:w-80">
            <div className="absolute inset-0 animate-[spin_24s_linear_infinite] rounded-full border border-[#9B46FF]/35 shadow-[0_0_40px_rgba(139,32,255,0.22)]" />
            <div className="absolute inset-6 animate-[spin_16s_linear_infinite_reverse] rounded-full border border-dashed border-[#B44CFF]/45" />

            <div className="feature-card-surface relative z-10 flex h-44 w-44 flex-col items-center justify-center rounded-3xl p-4 text-center shadow-[0_0_45px_rgba(139,32,255,0.45)]">
              <div className="flex h-14 w-14 items-center justify-center rounded-2xl border border-[#B44CFF]/60 bg-[#8B20FF]/25">
                <BookOpen className="h-7 w-7 text-[#E6DCF8]" />
              </div>
              <span className="font-display mt-3 text-xs font-bold tracking-[0.2em] text-white uppercase">
                ACADEMY
              </span>
              <span className="mt-1 text-[10px] text-[#C9B8E8]">
                6 Learning Paths
              </span>
            </div>

            <motion.div
              animate={{ y: [-5, 5, -5] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
              className="feature-card-surface absolute -top-2 -left-4 flex items-center gap-2 rounded-xl px-3 py-2 text-[11px]"
            >
              <LineChart className="h-4 w-4 text-[#B44CFF]" />
              <div>
                <span className="font-display font-bold text-white">Candlesticks</span>
                <p className="text-[10px] text-[#A996CC]">Visual Lessons</p>
              </div>
            </motion.div>

            <motion.div
              animate={{ y: [5, -5, 5] }}
              transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
              className="feature-card-surface absolute -right-4 bottom-4 rounded-xl px-3 py-2 text-[11px]"
            >
              <span className="font-display font-bold text-[#D79EFF]">Knowledge Quiz</span>
              <p className="text-[10px] text-[#A996CC]">Self-Check</p>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
