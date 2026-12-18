import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Compass, Layers, Sparkles } from 'lucide-react';

const FUTURE_CONCEPTS = [
  {
    title: 'Smarter Analytical Experiences',
    desc: 'Continuing to explore AI-assisted educational tools that help users interpret market structure.',
    Icon: Sparkles,
  },
  {
    title: 'More Connected Digital Tools',
    desc: 'Expanding seamless interoperability across market discovery, learning modules, and analytical views.',
    Icon: Layers,
  },
  {
    title: 'Continuous Platform Innovation',
    desc: 'Iterative enhancements to responsiveness, clarity, and user-centered design.',
    Icon: Compass,
  },
];

export const FutureClosingSection: React.FC = () => {
  return (
    <div className="mx-auto max-w-[1440px] space-y-12 px-4 pt-6 pb-16 sm:px-6 lg:px-8">
      {/* Our Future Direction */}
      <section>
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B44CFF] uppercase">
            FUTURE ASPIRATIONS
          </p>
          <h2 className="font-display mt-2 text-2xl font-bold tracking-wider text-white uppercase sm:text-3xl">
            EVOLUTION NEVER STOPS
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#C9B8E8]">
            We believe the future of financial technology will continue to evolve through
            intelligent systems, connected experiences and meaningful innovation.
          </p>
        </div>

        <div className="mt-8 grid grid-cols-1 gap-4 md:grid-cols-3">
          {FUTURE_CONCEPTS.map(({ title, desc, Icon }) => (
            <article key={title} className="feature-card-surface rounded-2xl p-5">
              <div className="flex items-center justify-between gap-2">
                <Icon className="h-5 w-5 text-[#D79EFF]" />
                <span className="rounded-full border border-[#9B46FF]/45 bg-[#8B20FF]/15 px-2.5 py-0.5 text-[9px] font-semibold text-[#D79EFF] uppercase">
                  Future Aspiration
                </span>
              </div>
              <h3 className="font-display mt-4 text-sm font-bold text-white uppercase">
                {title}
              </h3>
              <p className="mt-2 text-xs leading-relaxed text-[#C9B8E8]">{desc}</p>
            </article>
          ))}
        </div>
      </section>

      {/* Closing Section */}
      <section className="feature-card-surface relative overflow-hidden rounded-3xl p-8 text-center sm:p-12">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(139,32,255,0.22),transparent_68%)]"
        />
        <div className="relative z-10 mx-auto max-w-2xl">
          <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B44CFF] uppercase">
            PRIME EVOLVES
          </p>
          <h2 className="font-display mt-2 text-2xl font-extrabold tracking-wider text-white uppercase sm:text-3xl">
            THE FUTURE IS NOT STATIC. IT EVOLVES.
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-[#C9B8E8] sm:text-base">
            Discover the vision behind PRIME EVOLVES and explore a new perspective on
            financial technology.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-4">
            <Link
              to="/platform"
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#9D3BFF] via-[#8B20FF] to-[#6B18E8] px-7 py-3 text-xs font-semibold tracking-wider text-white uppercase shadow-[0_0_24px_rgba(139,32,255,0.7)] transition-transform hover:scale-105"
            >
              <span>Explore Platform</span>
              <ArrowRight className="h-4 w-4" />
            </Link>
            <Link
              to="/get-started"
              className="inline-flex items-center gap-2 rounded-full border border-[#9B46FF]/55 bg-[#120726]/80 px-7 py-3 text-xs font-semibold tracking-wider text-[#E6DCF8] uppercase transition-colors hover:border-[#B44CFF] hover:text-white"
            >
              <span>Start Your Journey</span>
            </Link>
          </div>
        </div>
      </section>

      <footer className="mt-10 border-t border-white/10 pt-6 text-center text-xs text-[#8E7AB5]">
        <p>
          © {new Date().getFullYear()} PRIME EVOLVES. Technology &amp; market education
          initiative. Trading financial instruments involves risk.
        </p>
      </footer>
    </div>
  );
};
