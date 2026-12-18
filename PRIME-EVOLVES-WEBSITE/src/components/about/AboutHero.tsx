import React from 'react';
import { Link } from 'react-router-dom';
import { motion } from 'framer-motion';
import { ArrowDownRight, Compass, Sparkles } from 'lucide-react';
import { PrimeLogo } from '../common/PrimeLogo';

export const AboutHero: React.FC = () => {
  const scrollToVision = () => {
    const el = document.getElementById('our-vision');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  };

  return (
    <section className="relative overflow-hidden py-14 sm:py-20 lg:py-24">
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_at_center,rgba(139,32,255,0.24),transparent_65%)]"
      />

      <div className="relative mx-auto flex max-w-[1440px] flex-col items-center px-4 text-center sm:px-6 lg:px-8">
        <motion.div
          initial={{ opacity: 0, scale: 0.9 }}
          animate={{ opacity: 1, scale: 1 }}
          transition={{ duration: 0.6 }}
          className="relative mb-6 flex h-28 w-28 items-center justify-center rounded-3xl border border-[#B44CFF]/60 bg-gradient-to-br from-[#2B0F54]/80 to-[#080412]/90 shadow-[0_0_50px_rgba(139,32,255,0.55)]"
        >
          <PrimeLogo size={58} className="animate-float-logo" />
        </motion.div>

        <motion.span
          initial={{ opacity: 0, y: 10 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.45, delay: 0.1 }}
          className="inline-flex items-center gap-2 rounded-full border border-[#9B46FF]/45 bg-[#8B20FF]/15 px-4 py-1 text-[11px] font-semibold tracking-[0.22em] text-[#D79EFF] uppercase"
        >
          <Sparkles className="h-3.5 w-3.5" />
          <span>OUR IDENTITY · PRIME EVOLVES</span>
        </motion.span>

        <motion.h1
          initial={{ opacity: 0, y: 18 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.15 }}
          className="font-display mt-5 max-w-4xl text-3xl font-extrabold tracking-wide text-white uppercase sm:text-5xl lg:text-6xl lg:leading-[1.1]"
        >
          <span className="text-prime-silver">BEYOND TRADING. </span>
          <span className="text-evolves-purple">INTO THE FUTURE.</span>
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.22 }}
          className="mt-5 max-w-2xl text-sm leading-relaxed text-[#C9B8E8] sm:text-base"
        >
          PRIME EVOLVES represents a vision of bringing technology, intelligence and
          financial market innovation together.
        </motion.p>

        <motion.div
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.55, delay: 0.28 }}
          className="mt-8 flex flex-wrap items-center justify-center gap-4"
        >
          <button
            type="button"
            onClick={scrollToVision}
            className="group inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#9D3BFF] via-[#8B20FF] to-[#6B18E8] px-6 py-3 text-xs font-semibold tracking-wider text-white uppercase shadow-[0_0_26px_rgba(139,32,255,0.7)] transition-all duration-200 hover:scale-[1.03]"
          >
            <span>Discover Our Vision</span>
            <ArrowDownRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5 group-hover:translate-y-0.5" />
          </button>

          <Link
            to="/platform"
            className="inline-flex items-center gap-2 rounded-full border border-[#9B46FF]/55 bg-[#120726]/80 px-6 py-3 text-xs font-semibold tracking-wider text-[#E6DCF8] uppercase transition-all duration-200 hover:border-[#B44CFF] hover:bg-[#8B20FF]/20 hover:text-white"
          >
            <Compass className="h-4 w-4 text-[#B44CFF]" />
            <span>Explore Platform</span>
          </Link>
        </motion.div>
      </div>
    </section>
  );
};
