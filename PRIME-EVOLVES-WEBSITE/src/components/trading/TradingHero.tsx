import React from 'react';
import { motion } from 'framer-motion';
import { ArrowDownRight, BookOpen, Compass, Layers, TrendingUp } from 'lucide-react';

export const TradingHero: React.FC = () => {
  const scrollTo = (id: string) => {
    const el = document.getElementById(id);
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section className="relative overflow-hidden py-12 sm:py-16 lg:py-20">
      {/* Subtle animated nebula & grid glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(139,32,255,0.22),transparent_60%)]"
      />

      <div className="relative mx-auto grid max-w-[1440px] grid-cols-1 items-center gap-10 px-4 sm:px-6 lg:grid-cols-12 lg:px-8">
        {/* Left: Editorial Copy & CTAs */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55 }}
          className="lg:col-span-7"
        >
          <span className="inline-flex items-center gap-2 rounded-full border border-[#9B46FF]/45 bg-[#8B20FF]/15 px-3.5 py-1 text-[11px] font-semibold tracking-[0.2em] text-[#D79EFF] uppercase">
            <BookOpen className="h-3.5 w-3.5" />
            <span>PRIME EVOLVES · TRADING ACADEMY</span>
          </span>

          <h1 className="font-display mt-5 text-3xl font-extrabold tracking-wide text-white uppercase sm:text-4xl lg:text-5xl lg:leading-[1.12]">
            <span className="text-prime-silver">UNDERSTANDING THE </span>
            <span className="text-evolves-purple">WORLD OF TRADING</span>
          </h1>

          <p className="mt-4 max-w-2xl text-sm leading-relaxed text-[#C9B8E8] sm:text-base">
            Explore financial markets, discover how trading works, and understand the
            evolution of modern trading.
          </p>

          <div className="mt-7 flex flex-wrap items-center gap-3.5">
            <button
              type="button"
              onClick={() => scrollTo('what-is-trading')}
              className="group inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#9D3BFF] via-[#8B20FF] to-[#6B18E8] px-6 py-3 text-xs font-semibold tracking-wider text-white uppercase shadow-[0_0_26px_rgba(139,32,255,0.7)] transition-all duration-200 hover:scale-[1.03] hover:shadow-[0_0_34px_rgba(180,76,255,0.9)]"
            >
              <span>Explore Trading</span>
              <ArrowDownRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
            </button>

            <button
              type="button"
              onClick={() => scrollTo('binary-options')}
              className="inline-flex items-center gap-2 rounded-full border border-[#9B46FF]/55 bg-[#120726]/80 px-6 py-3 text-xs font-semibold tracking-wider text-[#E6DCF8] uppercase transition-all duration-200 hover:border-[#B44CFF] hover:bg-[#8B20FF]/20 hover:text-white"
            >
              <Compass className="h-4 w-4 text-[#B44CFF]" />
              <span>Discover Binary Options</span>
            </button>
          </div>
        </motion.div>

        {/* Right: Futuristic 3D-Styled Financial Core Visual + Floating Elements */}
        <motion.div
          initial={{ opacity: 0, scale: 0.94 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.65, delay: 0.1 }}
          className="relative flex items-center justify-center lg:col-span-5"
        >
          <div className="relative flex h-72 w-72 items-center justify-center sm:h-80 sm:w-80">
            {/* Orbital rings */}
            <div className="absolute inset-0 animate-[spin_22s_linear_infinite] rounded-full border border-[#9B46FF]/35 shadow-[0_0_40px_rgba(139,32,255,0.22)]" />
            <div className="absolute inset-5 animate-[spin_16s_linear_infinite_reverse] rounded-full border border-dashed border-[#B44CFF]/45" />
            <div className="absolute inset-11 rounded-full border border-white/15 bg-gradient-to-br from-[#2B0F54]/80 via-[#120724]/90 to-[#06020F] shadow-[inset_0_0_35px_rgba(180,76,255,0.35)]" />

            {/* Central 3D-styled emblem */}
            <div className="relative z-10 flex flex-col items-center text-center">
              <div className="flex h-16 w-16 items-center justify-center rounded-2xl border border-[#B44CFF]/60 bg-[#8B20FF]/25 shadow-[0_0_30px_rgba(139,32,255,0.65)]">
                <TrendingUp className="h-8 w-8 text-[#E6DCF8]" />
              </div>
              <span className="font-display mt-3 text-[11px] font-bold tracking-[0.22em] text-[#D79EFF] uppercase">
                GLOBAL MARKETS
              </span>
              <span className="mt-0.5 text-[10px] text-[#A996CC]">
                Supply · Demand · Evolution
              </span>
            </div>

            {/* Floating Market Concept Pills */}
            <motion.div
              animate={{ y: [-5, 5, -5] }}
              transition={{ duration: 4.5, repeat: Infinity, ease: 'easeInOut' }}
              className="feature-card-surface absolute -top-2 -left-4 rounded-xl px-3 py-2 text-[11px]"
            >
              <span className="font-display font-bold text-[#D79EFF]">FX &amp; Equities</span>
              <p className="text-[10px] text-[#A996CC]">Global Liquidity</p>
            </motion.div>

            <motion.div
              animate={{ y: [5, -5, 5] }}
              transition={{ duration: 5, repeat: Infinity, ease: 'easeInOut' }}
              className="feature-card-surface absolute -right-4 bottom-4 flex items-center gap-2 rounded-xl px-3 py-2 text-[11px]"
            >
              <Layers className="h-4 w-4 text-[#B44CFF]" />
              <div>
                <span className="font-display font-bold text-white">CALL / PUT</span>
                <p className="text-[10px] text-[#A996CC]">Binary Contracts</p>
              </div>
            </motion.div>
          </div>
        </motion.div>
      </div>
    </section>
  );
};
