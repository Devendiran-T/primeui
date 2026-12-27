import React, { useEffect, useState } from 'react';
import {
  Building2,
  ShieldCheck,
  Layers,
  WalletCards,
  Search,
  Users,
  Loader2,
  Sparkles,
  AlertCircle,
  X,
} from 'lucide-react';
import { Reveal } from '../common/Reveal';
import { ScrollCard } from '../common/ScrollCard';
import { SectionScrollStage } from '../common/SectionScrollStage';
import {
  assistantApi,
  type AssistantChatMessage,
} from '../../services/assistantApi';

interface BrokerCard {
  id: string;
  code: string;
  title: string;
  description: string;
  badge: string;
  icon: React.ElementType;
  link?: string;
}

const FALLBACK_BROKER_CARDS: BrokerCard[] = [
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

const BROKER_ICONS = [Building2, ShieldCheck, Layers, WalletCards];

const QUICK_PROMPTS = [
  'What is binary trading?',
  'Explain CALL and PUT',
  'Which brokers are enabled?',
];

export const BrokerSection: React.FC = () => {
  const [searchQuery, setSearchQuery] = useState('');
  const [messages, setMessages] = useState<AssistantChatMessage[]>([]);
  const [assistantMode, setAssistantMode] = useState<'live_ai' | 'knowledge_base' | null>(null);
  const [isLoadingReply, setIsLoadingReply] = useState(false);
  const [assistantError, setAssistantError] = useState<string | null>(null);
  const [brokerCards, setBrokerCards] = useState<BrokerCard[]>(FALLBACK_BROKER_CARDS);

  useEffect(() => {
    let active = true;
    assistantApi.getPublicBrokers().then((brokers) => {
      if (!active || brokers.length === 0) return;
      const mapped: BrokerCard[] = brokers.slice(0, 4).map((b, idx) => ({
        id: b.id,
        code: b.code,
        title: b.display_name,
        description: b.supported_markets
          ? `Markets: ${b.supported_markets}`
          : 'Enabled PRIME EVOLVES partner broker.',
        badge: b.status,
        icon: BROKER_ICONS[idx % BROKER_ICONS.length],
      }));
      setBrokerCards(mapped);
    });
    return () => {
      active = false;
    };
  }, []);

  const submitAssistantQuery = async (rawText: string) => {
    const trimmed = rawText.trim();
    if (!trimmed || isLoadingReply) return;

    const nextHistory: AssistantChatMessage[] = [
      ...messages,
      { role: 'user', content: trimmed },
    ];
    setMessages(nextHistory);
    setSearchQuery('');
    setAssistantError(null);
    setIsLoadingReply(true);

    try {
      const res = await assistantApi.chat(trimmed, messages);
      setAssistantMode(res.mode);
      setMessages((prev) => [...prev, { role: 'assistant', content: res.reply }]);
    } catch (err) {
      setAssistantError(
        err instanceof Error ? err.message : 'Unable to reach Prime Assistant.'
      );
    } finally {
      setIsLoadingReply(false);
    }
  };

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    void submitAssistantQuery(searchQuery);
  };

  const handleCommunityClick = () => {
    const reviewsSection = document.getElementById('community-reviews');
    if (reviewsSection) {
      reviewsSection.scrollIntoView({ behavior: 'smooth' });
    } else {
      window.location.href = '/contact';
    }
  };

  return (
    <section
      aria-label="Broker Selection"
      className="relative z-20 w-full pt-10 pb-8 sm:pt-14 sm:pb-12"
    >
      <SectionScrollStage className="mx-auto max-w-[1280px] px-4 sm:px-6 lg:px-8">
        {/* Prime Assistant - Scroll-Triggered Entrance */}
        <Reveal once={false} className="mb-6">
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
                disabled={isLoadingReply}
                aria-label="Search Prime Assistant"
                className="absolute right-1.5 top-1/2 -translate-y-1/2 cursor-pointer rounded-md bg-purple-600 p-1.5 text-white transition-all duration-300 hover:bg-purple-500 disabled:opacity-60"
              >
                {isLoadingReply ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" strokeWidth={2} />
                ) : (
                  <Search className="h-3.5 w-3.5" strokeWidth={2} />
                )}
              </button>
            </div>
          </form>

          {/* Quick educational prompts */}
          <div className="mx-auto mt-2.5 flex max-w-3xl flex-wrap items-center justify-center gap-2">
            {QUICK_PROMPTS.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => void submitAssistantQuery(prompt)}
                className="cursor-pointer rounded-full border border-purple-500/30 bg-purple-950/40 px-3 py-1 text-[11px] text-purple-200 transition-colors hover:border-purple-400/60 hover:bg-purple-900/50"
              >
                {prompt}
              </button>
            ))}
          </div>

          {/* Interactive Message History Panel */}
          {(messages.length > 0 || isLoadingReply || assistantError) && (
            <div className="mx-auto mt-3 max-w-3xl rounded-xl border border-purple-500/35 bg-[#090514]/90 p-4 backdrop-blur-md">
              <div className="mb-2.5 flex items-center justify-between border-b border-white/10 pb-2">
                <div className="flex items-center gap-2 text-xs font-semibold text-purple-200">
                  <Sparkles className="h-3.5 w-3.5 text-purple-400" />
                  <span>Prime Assistant</span>
                  {assistantMode && (
                    <span className="rounded-full border border-purple-400/30 bg-purple-500/15 px-2 py-0.5 text-[10px] font-medium text-purple-200">
                      {assistantMode === 'live_ai' ? 'Live AI' : 'Platform Knowledge Base'}
                    </span>
                  )}
                </div>
                <button
                  type="button"
                  aria-label="Clear assistant chat"
                  onClick={() => {
                    setMessages([]);
                    setAssistantError(null);
                    setAssistantMode(null);
                  }}
                  className="cursor-pointer rounded p-1 text-gray-400 hover:bg-white/10 hover:text-white"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="max-h-56 space-y-2.5 overflow-y-auto pr-1 text-xs sm:text-sm">
                {messages.map((msg, i) => (
                  <div
                    key={`${msg.role}-${i}`}
                    className={`rounded-lg px-3 py-2 whitespace-pre-line ${
                      msg.role === 'user'
                        ? 'ml-8 border border-purple-500/35 bg-purple-600/20 text-white'
                        : 'mr-8 border border-white/10 bg-black/50 text-gray-200'
                    }`}
                  >
                    <span className="mb-0.5 block text-[10px] font-semibold uppercase tracking-wider text-purple-300">
                      {msg.role === 'user' ? 'You' : 'Prime Assistant'}
                    </span>
                    {msg.content}
                  </div>
                ))}

                {isLoadingReply && (
                  <div className="flex items-center gap-2 text-xs text-purple-300">
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                    <span>Prime Assistant is thinking...</span>
                  </div>
                )}

                {assistantError && (
                  <div
                    role="alert"
                    className="flex items-center gap-2 rounded-lg border border-rose-500/40 bg-rose-500/15 px-3 py-2 text-xs text-rose-200"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0 text-rose-400" />
                    <span>{assistantError}</span>
                  </div>
                )}
              </div>
            </div>
          )}
        </Reveal>

        {/* Broker Selection Header - Scroll-Triggered Entrance */}
        <Reveal once={false} scale blurReveal delay={0.06} className="mb-7 text-center">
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

        {/* Broker Cards Grid - 2x2 Layout with 3D Scroll Convergence */}
        <div className="mx-auto mb-10 grid w-full grid-cols-1 justify-items-center gap-5 md:grid-cols-[repeat(2,minmax(340px,360px))] md:justify-center md:gap-7">
          {brokerCards.map((broker, index) => {
            const Icon = broker.icon;
            const isLeft = index % 2 === 0;
            const isTop = index < 2;
            return (
              <ScrollCard
                key={broker.id}
                index={index}
                fromX={isLeft ? -200 : 200}
                fromY={isTop ? -45 : 85}
                fromRotateY={isLeft ? 28 : -28}
                fromRotateX={isTop ? 18 : -14}
                fromScale={0.64}
                className="w-full max-w-[360px]"
              >
                <div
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
              </ScrollCard>
            );
          })}
        </div>

        {/* Join Our Official Community - Scroll-Triggered Entrance */}
        <Reveal once={false} delay={0.1} className="mx-auto max-w-3xl">
          <div
            className="relative overflow-hidden rounded-2xl p-6 backdrop-blur-sm sm:p-8"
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

            <div className="relative z-10 text-center">
              <div className="mb-3 inline-flex h-11 w-11 items-center justify-center rounded-xl bg-purple-500/20">
                <Users className="h-5 w-5 text-purple-300" strokeWidth={1.6} />
              </div>

              <h3 className="mb-2 text-lg font-bold tracking-tight text-white sm:text-xl">
                Join Our Official Community
              </h3>

              <p className="mx-auto mb-5 max-w-2xl text-xs leading-relaxed text-gray-300 sm:text-sm">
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
      </SectionScrollStage>
    </section>
  );
};
