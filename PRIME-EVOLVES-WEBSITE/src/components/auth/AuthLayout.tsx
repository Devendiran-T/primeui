import React from 'react';
import { motion } from 'framer-motion';
import { ShieldCheck, Sparkles } from 'lucide-react';
import { GalaxyBackground } from '../landing/GalaxyBackground';
import { Navbar } from '../landing/Navbar';
import { PrimeLogo } from '../common/PrimeLogo';

interface AuthLayoutProps {
  children: React.ReactNode;
}

export const AuthLayout: React.FC<AuthLayoutProps> = ({ children }) => {
  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-hidden bg-[#03020A] text-white">
      <GalaxyBackground />
      <Navbar />

      <main className="relative z-10 mx-auto flex w-full max-w-[1440px] flex-1 items-center px-4 py-8 sm:px-6 lg:px-8">
        <div className="grid w-full grid-cols-1 items-stretch gap-8 lg:grid-cols-12">
          {/* Left Section: Brand Visual & 3D-Styled Futuristic Panel */}
          <motion.section
            initial={{ opacity: 0, x: -18 }}
            animate={{ opacity: 1, x: 0 }}
            transition={{ duration: 0.5 }}
            aria-label="PRIME EVOLVES Brand Showcase"
            className="feature-card-surface relative hidden flex-col justify-between overflow-hidden rounded-3xl p-8 lg:col-span-6 lg:flex"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_top_left,rgba(139,32,255,0.28),transparent_60%)]"
            />

            <div className="relative z-10 flex items-center gap-3">
              <PrimeLogo size={38} />
              <span className="font-display text-base font-bold tracking-[0.16em] text-white uppercase">
                PRIME EVOLVES
              </span>
            </div>

            <div className="relative z-10 my-10 flex flex-col items-center text-center">
              <div className="relative flex h-48 w-48 items-center justify-center">
                <div className="absolute inset-0 animate-[spin_24s_linear_infinite] rounded-full border border-[#9B46FF]/40 shadow-[0_0_40px_rgba(139,32,255,0.25)]" />
                <div className="absolute inset-5 animate-[spin_16s_linear_infinite_reverse] rounded-full border border-dashed border-[#B44CFF]/50" />
                <div className="flex h-28 w-28 items-center justify-center rounded-3xl border border-[#B44CFF]/60 bg-gradient-to-br from-[#2B0F54] to-[#080412] shadow-[0_0_35px_rgba(139,32,255,0.5)]">
                  <PrimeLogo size={48} />
                </div>
              </div>

              <span className="mt-6 inline-flex items-center gap-1.5 rounded-full border border-[#9B46FF]/45 bg-[#8B20FF]/15 px-3.5 py-1 text-[10px] font-semibold tracking-[0.2em] text-[#D79EFF] uppercase">
                <Sparkles className="h-3 w-3" />
                <span>INTELLIGENT TRADING ECOSYSTEM</span>
              </span>

              <h2 className="font-display mt-4 text-2xl font-extrabold tracking-wide text-white uppercase">
                TRADE · ANALYSE · EVOLVE
              </h2>
              <p className="mt-2 max-w-md text-xs leading-relaxed text-[#C9B8E8]">
                Access structured financial market tools, analytical visualizations, and
                educational resources in one unified workspace.
              </p>
            </div>

            <div className="relative z-10 flex items-center justify-between border-t border-white/10 pt-4 text-[11px] text-[#A996CC]">
              <span className="inline-flex items-center gap-1.5">
                <ShieldCheck className="h-4 w-4 text-[#B44CFF]" />
                <span>Encrypted Session Architecture</span>
              </span>
              <span>PRIME EVOLVES</span>
            </div>
          </motion.section>

          {/* Right Section: Authentication Form */}
          <motion.section
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.45 }}
            className="flex items-center justify-center lg:col-span-6"
          >
            <div className="feature-card-surface w-full max-w-lg rounded-3xl p-6 sm:p-8">
              {children}
            </div>
          </motion.section>
        </div>
      </main>
    </div>
  );
};
