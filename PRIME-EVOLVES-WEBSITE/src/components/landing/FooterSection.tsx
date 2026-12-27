import React from 'react';
import { Link } from 'react-router-dom';
import { PrimeLogo } from '../common/PrimeLogo';
import { Reveal } from '../common/Reveal';

interface FooterLinkItem {
  label: string;
  to: string;
}

interface SocialLinkItem {
  id: string;
  label: string;
  href: string;
}

const CURRENT_YEAR = new Date().getFullYear();

// Add official PRIME EVOLVES URLs here when configured.
const CONFIGURED_SOCIAL_LINKS: SocialLinkItem[] = [];

// Add configured legal routes here when Privacy Policy / Terms pages exist.
const CONFIGURED_LEGAL_LINKS: FooterLinkItem[] = [];

const FOOTER_COLUMNS: Array<{ title: string; links: FooterLinkItem[] }> = [
  {
    title: 'TRADING TOOLS',
    links: [
      { label: 'Binary Trading Guide', to: '/trading' },
      { label: 'CALL & PUT Guide', to: '/trading' },
      { label: 'Risk Management', to: '/education' },
      { label: 'Market Categories', to: '/engines-pairs' },
      { label: 'Broker Selection', to: '/platform' },
    ],
  },
  {
    title: 'LEARN',
    links: [
      { label: 'Introduction to Binary Trading', to: '/trading' },
      { label: 'How Binary Options Work', to: '/trading' },
      { label: 'Trading Fundamentals', to: '/education' },
      { label: 'Trading Education', to: '/education' },
      { label: 'Frequently Asked Questions', to: '/contact' },
    ],
  },
  {
    title: 'COMPANY',
    links: [
      { label: 'About PRIME EVOLVES', to: '/about' },
      { label: 'Community Reviews', to: '/#community-reviews' },
      { label: 'Contact Us', to: '/contact' },
    ],
  },
  {
    title: 'COMMUNITY',
    links: [
      { label: 'Join Our Community', to: '/#community-reviews' },
      { label: 'Support & Help Center', to: '/contact' },
    ],
  },
];

export const FooterSection: React.FC = () => {
  const handleLinkClick = (to: string) => {
    if (to === '/#community-reviews') {
      const el = document.getElementById('community-reviews');
      if (el) {
        const reduceMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches;
        el.scrollIntoView({ behavior: reduceMotion ? 'auto' : 'smooth' });
      }
    }
  };

  return (
    <footer
      aria-label="Site Footer"
      className="relative z-20 w-full border-t border-[#9B46FF]/30 bg-[#05020D]/92 pt-12 pb-8 text-white"
    >
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        {/* Top Area: Brand + 4 Navigation Columns */}
        <div className="grid grid-cols-1 gap-10 lg:grid-cols-12 lg:gap-8">
          {/* Brand Area */}
          <Reveal once={false} direction="left" className="lg:col-span-4">
            <Link
              to="/"
              className="inline-flex items-center gap-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#B44CFF]"
            >
              <PrimeLogo size={36} />
              <div>
                <span className="font-display block text-base font-bold tracking-[0.16em] text-white uppercase">
                  PRIME EVOLVES
                </span>
                <span className="block text-[10px] font-medium tracking-[0.24em] text-purple-300 uppercase">
                  TRADE. ANALYSE. EVOLVE.
                </span>
              </div>
            </Link>

            <p className="mt-4 max-w-sm text-xs leading-relaxed text-gray-300 sm:text-sm">
              Explore binary trading, market insights, AI-powered assistance and educational
              resources with PRIME EVOLVES.
            </p>

            {CONFIGURED_SOCIAL_LINKS.length > 0 && (
              <div className="mt-5 flex flex-wrap items-center gap-2.5">
                {CONFIGURED_SOCIAL_LINKS.map((social) => (
                  <a
                    key={social.id}
                    href={social.href}
                    target="_blank"
                    rel="noopener noreferrer"
                    aria-label={social.label}
                    className="rounded-lg border border-purple-500/35 bg-purple-950/50 px-3 py-1.5 text-xs font-medium text-purple-200 transition-colors hover:border-purple-400 hover:text-white"
                  >
                    {social.label}
                  </a>
                ))}
              </div>
            )}
          </Reveal>

          {/* Four Navigation Columns */}
          <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 md:grid-cols-4 lg:col-span-8">
            {FOOTER_COLUMNS.map((column, colIdx) => (
              <Reveal key={column.title} once={false} delay={0.05 * colIdx}>
                <h3 className="mb-3.5 text-[11px] font-semibold uppercase tracking-[0.18em] text-purple-300">
                  {column.title}
                </h3>
                <ul className="space-y-2.5">
                  {column.links.map((item) => (
                    <li key={item.label}>
                      <Link
                        to={item.to}
                        onClick={() => handleLinkClick(item.to)}
                        className="inline-block py-0.5 text-xs text-gray-300 transition-colors hover:text-white sm:text-[13px]"
                      >
                        {item.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </Reveal>
            ))}
          </div>
        </div>

        {/* Subtle Divider & Bottom Copyright Bar */}
        <div className="mt-10 flex flex-col items-center justify-between gap-3 border-t border-white/10 pt-6 text-center sm:flex-row sm:text-left">
          <p className="text-xs text-gray-300">
            © {CURRENT_YEAR} PRIME EVOLVES. All Rights Reserved.
          </p>

          {CONFIGURED_LEGAL_LINKS.length > 0 && (
            <div className="flex flex-wrap items-center gap-5">
              {CONFIGURED_LEGAL_LINKS.map((legal) => (
                <Link
                  key={legal.label}
                  to={legal.to}
                  className="text-xs text-gray-300 transition-colors hover:text-white"
                >
                  {legal.label}
                </Link>
              ))}
            </div>
          )}
        </div>
      </div>
    </footer>
  );
};
