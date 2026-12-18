import React from 'react';
import { motion } from 'framer-motion';
import { PrimeLogo } from '../common/PrimeLogo';

export const WhoWeAreSection: React.FC = () => {
  return (
    <section className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8">
      <div className="feature-card-surface grid grid-cols-1 items-center gap-8 rounded-3xl p-6 sm:p-10 lg:grid-cols-12">
        <motion.div
          initial={{ opacity: 0, x: -16 }}
          whileInView={{ opacity: 1, x: 0 }}
          viewport={{ once: true, amount: 0.2 }}
          transition={{ duration: 0.5 }}
          className="lg:col-span-7"
        >
          <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B44CFF] uppercase">
            WHO WE ARE
          </p>
          <h2 className="font-display mt-2 text-2xl font-bold tracking-wider text-white uppercase sm:text-3xl">
            INTRODUCING PRIME EVOLVES
          </h2>
          <p className="mt-4 text-sm leading-relaxed text-[#E6DCF8] sm:text-base">
            PRIME EVOLVES is a technology-driven trading platform initiative focused on
            creating a modern digital experience around financial markets, analytical tools
            and intelligent technologies.
          </p>
        </motion.div>

        {/* Abstract Technology & Brand Identity Visual */}
        <div className="flex items-center justify-center lg:col-span-5">
          <div className="relative flex h-56 w-56 items-center justify-center">
            <div className="absolute inset-0 animate-[spin_22s_linear_infinite] rounded-full border border-[#9B46FF]/35" />
            <div className="absolute inset-5 animate-[spin_14s_linear_infinite_reverse] rounded-full border border-dashed border-[#B44CFF]/45" />
            <div className="flex h-32 w-32 flex-col items-center justify-center rounded-2xl border border-[#B44CFF]/50 bg-[#0B0518]/90 shadow-[0_0_35px_rgba(139,32,255,0.4)]">
              <PrimeLogo size={42} />
              <span className="font-display mt-2 text-[10px] font-bold tracking-[0.18em] text-[#D79EFF] uppercase">
                INITIATIVE
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
