import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight } from 'lucide-react';

export const TradingCtaSection: React.FC = () => {
  return (
    <section className="mx-auto max-w-[1440px] px-4 pt-8 pb-16 sm:px-6 lg:px-8">
      <div className="feature-card-surface relative overflow-hidden rounded-3xl p-8 text-center sm:p-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(139,32,255,0.22),transparent_68%)]"
        />
        <div className="relative z-10 mx-auto max-w-2xl">
          <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B44CFF] uppercase">
            PRIME EVOLVES
          </p>
          <h2 className="font-display mt-2 text-2xl font-extrabold tracking-wider text-white uppercase sm:text-3xl">
            KNOWLEDGE IS THE FIRST STEP
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#C9B8E8] sm:text-base">
            Understand the markets, learn the fundamentals, and explore the technology
            shaping modern financial trading.
          </p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#9D3BFF] via-[#8B20FF] to-[#6B18E8] px-7 py-3 text-xs font-semibold tracking-wider text-white uppercase shadow-[0_0_24px_rgba(139,32,255,0.7)] transition-transform hover:scale-105"
          >
            <span>Explore PRIME EVOLVES</span>
            <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </div>

      <footer className="mt-10 border-t border-white/10 pt-6 text-center text-xs text-[#8E7AB5]">
        <p>
          © {new Date().getFullYear()} PRIME EVOLVES. Educational content only — trading
          financial instruments involves risk and does not guarantee returns.
        </p>
      </footer>
    </section>
  );
};
