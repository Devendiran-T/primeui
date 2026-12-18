import React, { useState } from 'react';
import {
  Activity,
  Binary,
  BookOpen,
  ChevronLeft,
  ChevronRight,
  Globe2,
  Layers,
  ShieldCheck,
  X,
} from 'lucide-react';

interface LessonItem {
  title: string;
  summary: string;
  relatedTopic: string;
}

interface LearningCategory {
  id: string;
  number: string;
  title: string;
  description: string;
  Icon: React.ComponentType<{ className?: string }>;
  lessons: LessonItem[];
}

const LEARNING_CATEGORIES: LearningCategory[] = [
  {
    id: 'fundamentals',
    number: '01',
    title: 'Trading Fundamentals',
    description: 'Core concepts of financial exchange, participants, and terminology.',
    Icon: BookOpen,
    lessons: [
      { title: 'Introduction to trading', summary: 'Sample lesson: Trading is the buying and selling of financial assets to benefit from price changes.', relatedTopic: 'How financial markets work' },
      { title: 'How financial markets work', summary: 'Sample lesson: Exchanges and electronic networks match buyers and sellers continuously.', relatedTopic: 'Buyers and sellers' },
      { title: 'Buyers and sellers', summary: 'Sample lesson: Every trade requires a buyer (Bid) and a seller (Ask) agreeing on a price.', relatedTopic: 'Trading terminology' },
      { title: 'Trading terminology', summary: 'Sample lesson: Learn essential terms like Spread, Liquidity, and Volatility.', relatedTopic: 'Trading versus investing' },
      { title: 'Trading versus investing', summary: 'Sample lesson: Trading focuses on shorter-term price swings, whereas investing targets long-term holding.', relatedTopic: 'Introduction to trading' },
    ],
  },
  {
    id: 'market-knowledge',
    number: '02',
    title: 'Market Knowledge',
    description: 'Explore global asset classes and how each market behaves.',
    Icon: Globe2,
    lessons: [
      { title: 'Forex markets', summary: 'Sample lesson: Currency pairs like EUR/USD trade 24/5 across global financial centers.', relatedTopic: 'Stock markets' },
      { title: 'Stock markets', summary: 'Sample lesson: Shares represent fractional ownership in publicly listed companies.', relatedTopic: 'Cryptocurrency markets' },
      { title: 'Cryptocurrency markets', summary: 'Sample lesson: Digital assets trade 24/7 on decentralized networks with higher volatility.', relatedTopic: 'Commodities' },
      { title: 'Commodities', summary: 'Sample lesson: Physical resources like gold, silver, and crude oil respond to global supply.', relatedTopic: 'Indices' },
      { title: 'Indices', summary: 'Sample lesson: Benchmarks like S&P 500 track baskets of leading equities.', relatedTopic: 'OTC markets' },
      { title: 'OTC markets', summary: 'Sample lesson: Over-the-counter instruments are quoted separately from centralized exchanges.', relatedTopic: 'Forex markets' },
    ],
  },
  {
    id: 'binary-options',
    number: '03',
    title: 'Binary Options Education',
    description: 'Understand fixed-outcome contracts, CALL/PUT, and full-loss risk.',
    Icon: Binary,
    lessons: [
      { title: 'What are binary options?', summary: 'Sample lesson: Contracts whose outcome depends on a yes/no price condition at expiration.', relatedTopic: 'CALL and PUT concepts' },
      { title: 'CALL and PUT concepts', summary: 'Sample lesson: CALL expects price above the reference level; PUT expects price below.', relatedTopic: 'Entry price' },
      { title: 'Entry price', summary: 'Sample lesson: The market price at the moment the contract is initiated.', relatedTopic: 'Expiration time' },
      { title: 'Expiration time', summary: 'Sample lesson: The fixed timestamp when the contract settles.', relatedTopic: 'Strike price' },
      { title: 'Strike price', summary: 'Sample lesson: The reference level used to evaluate whether the condition is met.', relatedTopic: 'Payout structure' },
      { title: 'Payout structure', summary: 'Sample lesson: Returns are predetermined before the contract begins.', relatedTopic: 'Potential financial losses' },
      { title: 'Potential financial losses', summary: 'Sample lesson: Binary options can result in losing the entire amount invested.', relatedTopic: 'What are binary options?' },
    ],
  },
  {
    id: 'technical-analysis',
    number: '04',
    title: 'Technical Analysis',
    description: 'Study price charts, patterns, and common technical indicators.',
    Icon: Activity,
    lessons: [
      { title: 'Candlestick patterns', summary: 'Sample lesson: Candlesticks display Open, High, Low, and Close for each interval.', relatedTopic: 'Support and resistance' },
      { title: 'Support and resistance', summary: 'Sample lesson: Key horizontal zones where price has historically paused or reversed.', relatedTopic: 'Trend identification' },
      { title: 'Trend identification', summary: 'Sample lesson: Recognizing higher highs/lows (uptrend) or lower highs/lows (downtrend).', relatedTopic: 'Chart patterns' },
      { title: 'Chart patterns', summary: 'Sample lesson: Visual formations like triangles, flags, and double tops/bottoms.', relatedTopic: 'RSI' },
      { title: 'RSI', summary: 'Sample lesson: Relative Strength Index measures momentum on a 0–100 scale.', relatedTopic: 'MACD' },
      { title: 'MACD', summary: 'Sample lesson: Moving Average Convergence Divergence tracks trend momentum shifts.', relatedTopic: 'Moving averages' },
      { title: 'Moving averages', summary: 'Sample lesson: SMA and EMA smooth price data to highlight underlying direction.', relatedTopic: 'Bollinger Bands' },
      { title: 'Bollinger Bands', summary: 'Sample lesson: Volatility bands plotted above and below a moving average.', relatedTopic: 'Candlestick patterns' },
    ],
  },
  {
    id: 'market-structure',
    number: '05',
    title: 'Market Structure',
    description: 'Learn how trends, liquidity, and volatility shape price behavior.',
    Icon: Layers,
    lessons: [
      { title: 'Major trends', summary: 'Sample lesson: Broad directional movements across higher timeframes.', relatedTopic: 'Minor trends' },
      { title: 'Minor trends', summary: 'Sample lesson: Short-term pullbacks within a dominant trend.', relatedTopic: 'Bullish markets' },
      { title: 'Bullish markets', summary: 'Sample lesson: Sustained upward price progression.', relatedTopic: 'Bearish markets' },
      { title: 'Bearish markets', summary: 'Sample lesson: Sustained downward price progression.', relatedTopic: 'Sideways markets' },
      { title: 'Sideways markets', summary: 'Sample lesson: Range-bound movement between support and resistance.', relatedTopic: 'Liquidity concepts' },
      { title: 'Liquidity concepts', summary: 'Sample lesson: How easily orders fill without large price slippage.', relatedTopic: 'Market volatility' },
      { title: 'Market volatility', summary: 'Sample lesson: Speed and magnitude of price fluctuations.', relatedTopic: 'Major trends' },
    ],
  },
  {
    id: 'risk-management',
    number: '06',
    title: 'Risk Management',
    description: 'Essential principles for capital protection and trading discipline.',
    Icon: ShieldCheck,
    lessons: [
      { title: 'Capital protection', summary: 'Sample lesson: Prioritizing account longevity over chasing large returns.', relatedTopic: 'Position sizing' },
      { title: 'Position sizing', summary: 'Sample lesson: Limiting the percentage of capital risked on any single position.', relatedTopic: 'Risk-to-reward concepts' },
      { title: 'Risk-to-reward concepts', summary: 'Sample lesson: Comparing potential downside against potential upside before entering.', relatedTopic: 'Trading discipline' },
      { title: 'Trading discipline', summary: 'Sample lesson: Following a written plan consistently.', relatedTopic: 'Emotional control' },
      { title: 'Emotional control', summary: 'Sample lesson: Avoiding impulsive decisions driven by fear or overconfidence.', relatedTopic: 'Daily loss limits' },
      { title: 'Daily loss limits', summary: 'Sample lesson: Stopping activity for the day once a predefined loss threshold is reached.', relatedTopic: 'Capital protection' },
    ],
  },
];

export const LearningCategoriesSection: React.FC = () => {
  const [activeCategory, setActiveCategory] = useState<LearningCategory | null>(null);
  const [lessonIndex, setLessonIndex] = useState(0);

  const openCategory = (cat: LearningCategory) => {
    setActiveCategory(cat);
    setLessonIndex(0);
  };

  const currentLesson = activeCategory ? activeCategory.lessons[lessonIndex] : null;
  const progressPercent = activeCategory
    ? Math.round(((lessonIndex + 1) / activeCategory.lessons.length) * 100)
    : 0;

  return (
    <section
      id="learning-paths"
      className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8"
    >
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B44CFF] uppercase">
          STRUCTURED CURRICULUM
        </p>
        <h2 className="font-display mt-2 text-2xl font-bold tracking-wider text-white uppercase sm:text-3xl">
          EXPLORE YOUR LEARNING PATH
        </h2>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {LEARNING_CATEGORIES.map((cat) => {
          const { Icon } = cat;
          return (
            <article
              key={cat.id}
              className="feature-card-surface flex flex-col justify-between rounded-2xl p-5"
            >
              <div>
                <div className="flex items-center justify-between">
                  <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#9B46FF]/45 bg-[#8B20FF]/20">
                    <Icon className="h-5 w-5 text-[#D79EFF]" />
                  </div>
                  <span className="rounded-full border border-white/10 bg-white/5 px-2.5 py-0.5 text-[10px] font-semibold text-[#C9B8E8]">
                    {cat.lessons.length} Lessons
                  </span>
                </div>

                <h3 className="font-display mt-4 text-sm font-bold tracking-wide text-white uppercase">
                  {cat.number}. {cat.title}
                </h3>
                <p className="mt-2 text-xs leading-relaxed text-[#C9B8E8]">{cat.description}</p>
              </div>

              <button
                type="button"
                onClick={() => openCategory(cat)}
                className="mt-4 inline-flex items-center gap-1.5 text-xs font-semibold text-[#D79EFF] transition-colors hover:text-white"
              >
                <span>Explore Lessons</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </article>
          );
        })}
      </div>

      {/* Interactive Lesson Reader Drawer/Modal (Section 9) */}
      {activeCategory && currentLesson && (
        <div
          role="dialog"
          aria-modal="true"
          aria-label={`${activeCategory.title} Lesson Viewer`}
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4 backdrop-blur-sm"
        >
          <div className="feature-card-surface w-full max-w-2xl rounded-2xl p-6">
            <div className="flex items-start justify-between gap-3 border-b border-white/10 pb-3">
              <div>
                <span className="text-[10px] font-semibold tracking-widest text-[#B44CFF] uppercase">
                  {activeCategory.number}. {activeCategory.title} · Sample Lesson Content
                </span>
                <h3 className="font-display mt-1 text-lg font-bold text-white uppercase">
                  {currentLesson.title}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setActiveCategory(null)}
                aria-label="Close lesson viewer"
                className="rounded-lg p-1.5 text-[#C9B8E8] hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            {/* Reading Progress Bar */}
            <div className="mt-3">
              <div className="flex justify-between text-[11px] text-[#A996CC]">
                <span>
                  Lesson {lessonIndex + 1} of {activeCategory.lessons.length}
                </span>
                <span>{progressPercent}%</span>
              </div>
              <div className="mt-1 h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div
                  className="h-full rounded-full bg-gradient-to-r from-[#9D3BFF] to-[#B44CFF] transition-all duration-300"
                  style={{ width: `${progressPercent}%` }}
                />
              </div>
            </div>

            <div className="mt-5 rounded-xl border border-white/10 bg-[#080412]/90 p-4">
              <p className="text-sm leading-relaxed text-[#E6DCF8]">{currentLesson.summary}</p>
              <p className="mt-3 text-xs text-[#A996CC]">
                Related Topic: <strong className="text-[#D79EFF]">{currentLesson.relatedTopic}</strong>
              </p>
            </div>

            {/* Topic Navigation + Prev/Next */}
            <div className="mt-5 flex items-center justify-between gap-3">
              <button
                type="button"
                disabled={lessonIndex === 0}
                onClick={() => setLessonIndex((i) => Math.max(0, i - 1))}
                className="inline-flex items-center gap-1 rounded-full border border-white/15 bg-white/5 px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-35"
              >
                <ChevronLeft className="h-3.5 w-3.5" />
                <span>Previous</span>
              </button>

              <button
                type="button"
                disabled={lessonIndex >= activeCategory.lessons.length - 1}
                onClick={() =>
                  setLessonIndex((i) => Math.min(activeCategory.lessons.length - 1, i + 1))
                }
                className="inline-flex items-center gap-1 rounded-full bg-gradient-to-r from-[#9D3BFF] to-[#6B18E8] px-4 py-1.5 text-xs font-semibold text-white disabled:opacity-35"
              >
                <span>Next Lesson</span>
                <ChevronRight className="h-3.5 w-3.5" />
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
