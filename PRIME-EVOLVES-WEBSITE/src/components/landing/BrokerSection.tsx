import React, { useState } from 'react';
import { Building2, ShieldCheck, Layers, WalletCards, Search, Users } from 'lucide-react';
import type { MotionValue } from 'framer-motion';
import { Reveal } from '../common/Reveal';
import { OrbitGrid } from '../common/OrbitGrid';
import { SectionScrollStage } from '../common/SectionScrollStage';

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

interface BrokerSectionProps {
  /** Receives the stretch of page in which the broker cards are on screen. */
  stageRef?: React.RefObject<HTMLDivElement | null>;
  /** Receives how far the broker cards have come, 0..1. */
  cardProgress?: MotionValue<number>;
  /** Receives the empty stretch in which the Earth breaks apart before the community appears. */
  shatterStageRef?: React.RefObject<HTMLDivElement | null>;
}

export const BrokerSection: React.FC<BrokerSectionProps> = ({
  stageRef,
  cardProgress,
  shatterStageRef,
}) => {
  const [searchQuery, setSearchQuery] = useState('');

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (searchQuery.trim()) {
      alert('Prime Assistant AI backend is not connected yet.\n\nYour question: ' + searchQuery);
      setSearchQuery('');
    }
  };

  const handleCommunityClick = () => {
    // Connect to official community URL when available
    alert('Official PRIME EVOLVES community link will be configured here.');
  };

  return (
    <section
      aria-label="Broker Selection"
      className="relative z-20 w-full pt-10 pb-8 sm:pt-14 sm:pb-12"
    >
      {/* Prime Assistant + Broker Cards on one screen - the cards circle in from the distance, then settle in a 2x2 grid */}
      <OrbitGrid
        runwayRef={stageRef}
        progressValue={cardProgress}
        // Leaves room at the bottom for the session times on the horizon
        className="px-4 pb-[calc(14svh+56px)] pt-3 sm:px-6 lg:px-8"
        gridClassName="mx-auto grid w-full grid-cols-1 justify-items-center gap-3 md:grid-cols-[repeat(2,minmax(340px,360px))] md:justify-center md:gap-5"
        header={
          <>
            {/* Prime Assistant - Scroll-Triggered Entrance */}
            <Reveal once={false} className="mb-4">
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
                    className="w-full rounded-lg border border-purple-500/30 bg-black/40 py-2.5 pl-10 pr-11 text-xs text-white placeholder-gray-400 backdrop-blur-sm transition-all duration-300 focus:border-purple-500 focus:bg-black/50 focus:outline-none focus:ring-1 focus:ring-purple-500/50 sm:text-sm"
                  />
                  <button
                    type="submit"
                    aria-label="Search Prime Assistant"
                    className="absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-md bg-purple-600 p-1.5 text-white transition-all duration-300 hover:bg-purple-500"
                  >
                    <Search className="h-3.5 w-3.5" strokeWidth={2} />
                  </button>
                </div>
              </form>
            </Reveal>

            {/* Broker Selection Header */}
            <Reveal once={false} scale blurReveal delay={0.06} className="mb-5 text-center">
              <div className="mb-1 text-[10px] font-semibold uppercase tracking-[0.2em] text-purple-400">
                BROKER SELECTION
              </div>
              <h2 className="mb-1.5 text-xl font-bold text-white sm:text-2xl">
                Explore Our Trading Brokers
              </h2>
              <p className="mx-auto max-w-2xl text-xs text-gray-300 sm:text-sm">
                Explore the available trading brokers and their platform information in one place.
              </p>
            </Reveal>
          </>
        }
      >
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
              className="group relative flex min-h-[104px] w-full max-w-[360px] flex-col justify-between overflow-hidden rounded-2xl p-3.5 transition-colors duration-300 md:h-[144px] md:p-5"
              style={{
                background:
                  'linear-gradient(135deg, rgba(28, 12, 56, 0.74) 0%, rgba(16, 8, 36, 0.84) 55%, rgba(35, 13, 65, 0.78) 100%)',
                border: '1px solid rgba(155, 70, 255, 0.45)',
                boxShadow: '0 8px 28px rgba(0, 0, 0, 0.52), 0 0 18px rgba(139, 32, 255, 0.16)',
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
              <div className="relative z-10 mt-2 flex items-center gap-4 md:mt-3">
                <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-xl border border-purple-400/25 bg-purple-500/20">
                  <Icon className="h-6 w-6 text-purple-300" strokeWidth={1.6} />
                </div>
                <div className="min-w-0">
                  <h3 className="text-base font-bold tracking-tight text-white">{broker.title}</h3>
                  <p className="mt-0.5 text-xs leading-snug text-gray-300">{broker.description}</p>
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
      </OrbitGrid>

      {/* Clear view while the Earth breaks into flying lights */}
      {shatterStageRef && (
        <div
          ref={shatterStageRef}
          data-testid="earth-shatter-stage"
          className="pointer-events-none h-[100svh] w-full"
          aria-hidden="true"
        />
      )}

      <SectionScrollStage pinned={false} className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        {/* Join Our Official Community on the left, photo on the right */}
        <div className="mx-auto grid max-w-[940px] grid-cols-1 items-stretch gap-5 md:grid-cols-[1.2fr_1fr] md:gap-7">
          <Reveal once={false} direction="left">
            <div
              className="relative flex h-full flex-col justify-center overflow-hidden rounded-2xl p-6 backdrop-blur-sm sm:p-8 lg:p-10"
              style={{
                background:
                  'linear-gradient(135deg, rgba(60, 20, 120, 0.4) 0%, rgba(20, 10, 45, 0.6) 100%)',
                border: '1px solid rgba(155, 70, 255, 0.5)',
                boxShadow: '0 10px 30px rgba(0, 0, 0, 0.5), 0 0 20px rgba(139, 32, 255, 0.2)',
              }}
            >
              {/* Background decorative elements */}
              <div className="pointer-events-none absolute inset-0 overflow-hidden">
                <div className="absolute -right-16 -top-16 h-32 w-32 rounded-full bg-purple-500 opacity-20 blur-3xl" />
                <div className="absolute -bottom-16 -left-16 h-32 w-32 rounded-full bg-purple-700 opacity-20 blur-3xl" />
              </div>

              <div className="relative z-10 text-center md:text-left">
                <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-purple-500/20">
                  <Users className="h-5 w-5 text-purple-300" strokeWidth={1.6} />
                </div>

                <h3 className="mb-3 text-xl font-bold tracking-tight text-white sm:text-2xl lg:text-3xl">
                  Join Our Official Community
                </h3>

                <p className="mx-auto mb-6 max-w-2xl text-sm leading-relaxed text-gray-300 md:mx-0 lg:text-base">
                  Connect with the PRIME EVOLVES community, explore binary trading insights, share
                  market analysis, and grow together with fellow traders.
                </p>

                <button
                  type="button"
                  onClick={handleCommunityClick}
                  className="cta-premium group inline-flex cursor-pointer items-center rounded-lg bg-purple-600 px-6 py-2.5 text-xs font-semibold text-white hover:bg-purple-500 sm:text-sm"
                >
                  Join Community
                  <svg
                    className="ml-2 h-4 w-4 transition-transform duration-300 group-hover:translate-x-1"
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
          </Reveal>

          <Reveal once={false} direction="right">
            <figure
              data-particles-behind
              className="relative mx-auto aspect-[4/5] w-full max-w-[380px] overflow-hidden rounded-2xl md:max-w-none"
              style={{
                border: '1px solid rgba(155, 70, 255, 0.5)',
                boxShadow: '0 10px 30px rgba(0, 0, 0, 0.5), 0 0 28px rgba(139, 32, 255, 0.35)',
              }}
            >
              <img
                src="/assets/community/community-1440.webp"
                srcSet="/assets/community/community-720.webp 720w, /assets/community/community-1440.webp 1440w, /assets/community/community-4k.webp 2880w"
                sizes="(max-width: 767px) 380px, 420px"
                width={1440}
                height={1916}
                alt="Man in a black shirt sitting on a turquoise sports car in front of the Dubai skyline"
                loading="lazy"
                decoding="async"
                className="h-full w-full object-cover object-[50%_60%]"
              />
              {/* Soft violet shade that ties the photo to the page */}
              <div
                className="pointer-events-none absolute inset-0"
                style={{
                  background:
                    'linear-gradient(180deg, rgba(60, 20, 120, 0.12) 0%, transparent 40%, rgba(11, 5, 24, 0.4) 100%)',
                }}
              />
            </figure>
          </Reveal>
        </div>
      </SectionScrollStage>
    </section>
  );
};
