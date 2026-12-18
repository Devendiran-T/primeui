import React, { useState } from 'react';
import { Building2, ShieldCheck, Layers, WalletCards, Search, Users } from 'lucide-react';

interface BrokerCard {
  id: string;
  code: string;
  title: string;
  description: string;
  badge: string;
  icon: React.ElementType;
  link?: string;
}

const BROKER_CARDS: BrokerCard[] = [
  {
    id: 'broker-01',
    code: 'BROKER 01',
    title: 'Broker 01',
    description: 'Approved broker slot placeholder.',
    badge: 'PLACEHOLDER',
    icon: Building2,
  },
  {
    id: 'broker-02',
    code: 'BROKER 02',
    title: 'Broker 02',
    description: 'Approved broker slot placeholder.',
    badge: 'PLACEHOLDER',
    icon: ShieldCheck,
  },
  {
    id: 'broker-03',
    code: 'BROKER 03',
    title: 'Broker 03',
    description: 'Approved broker slot placeholder.',
    badge: 'PLACEHOLDER',
    icon: Layers,
  },
  {
    id: 'broker-04',
    code: 'BROKER 04',
    title: 'Broker 04',
    description: 'Approved broker slot placeholder.',
    badge: 'PLACEHOLDER',
    icon: WalletCards,
  },
];

export const BrokerSection: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      alert(
        'Prime Assistant AI backend is not connected yet.\n\nYour question: ' + searchQuery
      );
      setSearchQuery('');
    }
  };

  const handleCommunityClick = () => {
    // Connect to official community URL when available
    alert('Official PRIME EVOLVES community link will be configured here.');
  };

  return (
    <section className="relative z-20 w-full py-4 sm:py-6">
      <div className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        {/* Prime Assistant - TOP OF SECTION - NO SCROLL ANIMATION */}
        <div className="mb-4">
          <div className="mb-2 text-center text-[10px] font-semibold uppercase tracking-[0.2em] text-purple-400">
            PRIME ASSISTANT
          </div>
          <form className="mx-auto max-w-3xl" onSubmit={handleSearchSubmit}>
            <div className="relative">
              <div className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2">
                <Search className="h-3.5 w-3.5 text-purple-400" strokeWidth={2} />
              </div>
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Ask Prime Assistant about brokers, markets or trading..."
                className="w-full rounded-lg border border-purple-500/30 bg-black/40 py-2 pl-10 pr-10 text-xs text-white placeholder-gray-400 backdrop-blur-sm transition-all duration-300 focus:border-purple-500 focus:bg-black/50 focus:outline-none focus:ring-1 focus:ring-purple-500/50"
              />
              <button
                type="submit"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 rounded-md bg-purple-600 p-1.5 text-white transition-all duration-300 hover:bg-purple-500"
              >
                <Search className="h-3.5 w-3.5" strokeWidth={2} />
              </button>
            </div>
          </form>
        </div>

        {/* Broker Selection Header - NO SCROLL ANIMATION */}
        <div className="mb-6 text-center">
          <div className="mb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-purple-400">
            BROKER SELECTION
          </div>
          <h2 className="mb-1.5 text-xl font-bold text-white sm:text-2xl">
            Explore Our Trading Brokers
          </h2>
          <p className="mx-auto max-w-2xl text-xs text-gray-300 sm:text-sm">
            Explore the available trading brokers and their platform information in one place.
          </p>
        </div>

        {/* Broker Cards Grid - Spacious 2x2 Composition (340-360px x 135-150px) - NO SCROLL ANIMATIONS */}
        <div className="mx-auto mb-8 grid w-full grid-cols-1 justify-items-center gap-5 md:grid-cols-[repeat(2,minmax(340px,360px))] md:justify-center md:gap-7">
          {BROKER_CARDS.map((broker) => {
            const Icon = broker.icon;
            return (
              <div
                key={broker.id}
                onClick={() => {
                  if (broker.link) {
                    window.location.href = broker.link;
                  }
                }}
                className="group relative flex min-h-[142px] w-full max-w-[360px] flex-col justify-between overflow-hidden rounded-2xl p-5 transition-colors duration-300 md:h-[144px]"
                style={{
                  background:
                    'linear-gradient(135deg, rgba(28, 12, 56, 0.74) 0%, rgba(16, 8, 36, 0.84) 55%, rgba(35, 13, 65, 0.78) 100%)',
                  border: '1px solid rgba(155, 70, 255, 0.45)',
                  boxShadow:
                    '0 8px 28px rgba(0, 0, 0, 0.52), 0 0 18px rgba(139, 32, 255, 0.16)',
                }}
              >
                {/* Top Row: Broker Number (top-left) & Placeholder Badge (top-right) */}
                <div className="relative z-10 flex items-center justify-between gap-3">
                  <span className="text-[11px] font-semibold uppercase tracking-[0.16em] text-purple-300">
                    {broker.code}
                  </span>
                  <span className="rounded-full border border-purple-400/25 bg-purple-500/20 px-2.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider text-purple-200">
                    {broker.badge}
                  </span>
                </div>

                {/* Main Content: Broker Icon + Name + Short Description */}
                <div className="relative z-10 mt-3 flex items-center gap-4">
                  <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-purple-400/25 bg-purple-500/20">
                    <Icon className="h-6 w-6 text-purple-300" strokeWidth={1.6} />
                  </div>
                  <div className="min-w-0">
                    <h3 className="text-base font-bold tracking-tight text-white">
                      {broker.title}
                    </h3>
                    <p className="mt-0.5 text-xs leading-snug text-gray-300">
                      {broker.description}
                    </p>
                  </div>
                </div>

                {/* Subtle hover glow */}
                <div
                  className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                  style={{
                    background:
                      'radial-gradient(circle at 50% 0%, rgba(139, 32, 255, 0.18) 0%, transparent 65%)',
                  }}
                />
              </div>
            );
          })}
        </div>

        {/* Join Our Official Community - NO SCROLL ANIMATION */}
        <div
          className="relative overflow-hidden rounded-lg p-4 backdrop-blur-sm sm:p-5"
          style={{
            background:
              'linear-gradient(135deg, rgba(60, 20, 120, 0.4) 0%, rgba(20, 10, 45, 0.6) 100%)',
            border: '1px solid rgba(155, 70, 255, 0.5)',
            boxShadow:
              '0 10px 30px rgba(0, 0, 0, 0.5), 0 0 20px rgba(139, 32, 255, 0.2)',
          }}
        >
          {/* Background decorative elements */}
          <div className="pointer-events-none absolute inset-0 overflow-hidden">
            <div className="absolute -right-16 -top-16 h-32 w-32 rounded-full bg-purple-500 opacity-20 blur-3xl" />
            <div className="absolute -bottom-16 -left-16 h-32 w-32 rounded-full bg-purple-700 opacity-20 blur-3xl" />
          </div>

          <div className="relative z-10 text-center">
            {/* Icon */}
            <div className="mb-2 inline-flex h-10 w-10 items-center justify-center rounded-lg bg-purple-500/20">
              <Users className="h-5 w-5 text-purple-400" strokeWidth={1.5} />
            </div>

            {/* Small heading */}
            <div className="mb-1 text-[9px] font-semibold uppercase tracking-[0.2em] text-purple-400">
              JOIN OUR OFFICIAL COMMUNITY
            </div>

            {/* Main heading */}
            <h3 className="mb-2 text-lg font-bold text-white sm:text-xl">
              Connect. Share. Grow Together.
            </h3>

            {/* Description */}
            <p className="mx-auto mb-3 max-w-2xl text-[10px] leading-tight text-gray-300">
              Connect with the PRIME EVOLVES community, share binary trading insights, discuss
              market movements, and learn together.
            </p>

            {/* Button */}
            <button
              onClick={handleCommunityClick}
              className="group inline-flex items-center rounded-lg bg-purple-600 px-5 py-2 text-xs font-semibold text-white transition-all duration-300 hover:bg-purple-500 hover:shadow-xl hover:shadow-purple-500/50"
            >
              JOIN COMMUNITY
              <svg
                className="ml-1.5 h-3.5 w-3.5 transition-transform duration-300 group-hover:translate-x-1"
                fill="none"
                viewBox="0 0 24 24"
                stroke="currentColor"
              >
                <path
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeWidth={2}
                  d="M17 8l4 4m0 0l-4 4m4-4H3"
                />
              </svg>
            </button>
          </div>
        </div>
      </div>
    </section>
  );
};
