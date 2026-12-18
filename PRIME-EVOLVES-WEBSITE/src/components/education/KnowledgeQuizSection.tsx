import React, { useState } from 'react';
import { CheckCircle2, RotateCcw, XCircle } from 'lucide-react';

interface QuizQuestion {
  topic: string;
  question: string;
  options: [string, string, string, string];
  correctIndex: number;
  explanation: string;
}

const QUESTIONS: QuizQuestion[] = [
  {
    topic: 'Trading Basics',
    question: 'What is the primary goal of financial trading?',
    options: [
      'Guaranteeing fixed monthly income with zero risk',
      'Buying and selling financial assets to benefit from price changes',
      'Eliminating market supply and demand',
      'Holding physical cash without market exposure',
    ],
    correctIndex: 1,
    explanation:
      'Trading involves buying and selling financial assets in an attempt to benefit from price movements, which always carries risk.',
  },
  {
    topic: 'Market Terminology',
    question: 'What does "Spread" refer to in financial markets?',
    options: [
      'The difference between the Ask price and the Bid price',
      'The total number of shares in a company',
      'The maximum daily profit allowed by an exchange',
      'The expiration date of a stock',
    ],
    correctIndex: 0,
    explanation:
      'The spread is the gap between the lowest Ask (sell) price and the highest Bid (buy) price.',
  },
  {
    topic: 'Candlesticks',
    question: 'What does a bullish candlestick indicate?',
    options: [
      'The closing price was lower than the opening price',
      'Trading was halted during that interval',
      'The closing price was higher than the opening price',
      'Volatility dropped to zero',
    ],
    correctIndex: 2,
    explanation:
      'A bullish candle shows that price closed higher than it opened during that timeframe.',
  },
  {
    topic: 'Market Trends',
    question: 'Which pattern characterizes a sideways market?',
    options: [
      'Continuous steep upward breakouts',
      'Prices moving within a relatively limited horizontal range',
      'Continuous steep downward crashes',
      'No price quotes being published',
    ],
    correctIndex: 1,
    explanation:
      'In a sideways market, prices consolidate horizontally between support and resistance levels.',
  },
  {
    topic: 'Binary Options',
    question: 'In binary options, what can happen if the contract condition is NOT met at expiration?',
    options: [
      'The contract automatically renews for free',
      'A fixed bonus payout is still awarded',
      'The entire amount invested in the contract can be lost',
      'The entry price is refunded with interest',
    ],
    correctIndex: 2,
    explanation:
      'Binary options have fixed outcomes and can result in losing the entire amount invested.',
  },
  {
    topic: 'Risk Management',
    question: 'Why is risk management essential in trading?',
    options: [
      'It guarantees every trade will be profitable',
      'It helps limit potential losses and protect capital',
      'It removes volatility from financial markets',
      'It predicts exact future market prices',
    ],
    correctIndex: 1,
    explanation:
      'Risk management focuses on limiting downside exposure and protecting capital—it does not guarantee profits.',
  },
];

export const KnowledgeQuizSection: React.FC = () => {
  const [currentIdx, setCurrentIdx] = useState(0);
  const [selectedOption, setSelectedOption] = useState<number | null>(null);
  const [score, setScore] = useState(0);
  const [finished, setFinished] = useState(false);

  const current = QUESTIONS[currentIdx];
  const hasAnswered = selectedOption !== null;

  const handleSelect = (idx: number) => {
    if (hasAnswered) return;
    setSelectedOption(idx);
    if (idx === current.correctIndex) {
      setScore((s) => s + 1);
    }
  };

  const handleNext = () => {
    if (currentIdx >= QUESTIONS.length - 1) {
      setFinished(true);
    } else {
      setCurrentIdx((i) => i + 1);
      setSelectedOption(null);
    }
  };

  const handleRestart = () => {
    setCurrentIdx(0);
    setSelectedOption(null);
    setScore(0);
    setFinished(false);
  };

  return (
    <section className="mx-auto max-w-[920px] px-4 py-12 sm:px-6 lg:px-8">
      <div className="text-center">
        <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B44CFF] uppercase">
          SELF-CHECK QUIZ
        </p>
        <h2 className="font-display mt-2 text-2xl font-bold tracking-wider text-white uppercase sm:text-3xl">
          TEST YOUR MARKET KNOWLEDGE
        </h2>
      </div>

      <div className="feature-card-surface mt-8 rounded-2xl p-6">
        {finished ? (
          <div className="text-center">
            <p className="text-xs font-semibold tracking-widest text-[#D79EFF] uppercase">
              Quiz Complete
            </p>
            <h3 className="font-display mt-2 text-2xl font-bold text-white">
              Score: {score} / {QUESTIONS.length}
            </h3>
            <p className="mx-auto mt-2 max-w-md text-xs text-[#C9B8E8]">
              This quiz is an educational self-check only. Quiz scores are not proof of
              live trading ability or future market performance.
            </p>
            <button
              type="button"
              onClick={handleRestart}
              className="mt-5 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#9D3BFF] to-[#6B18E8] px-6 py-2.5 text-xs font-semibold text-white uppercase"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Restart Quiz</span>
            </button>
          </div>
        ) : (
          <div>
            <div className="flex items-center justify-between text-xs text-[#A996CC]">
              <span className="font-semibold text-[#D79EFF]">{current.topic}</span>
              <span>
                Question {currentIdx + 1} of {QUESTIONS.length}
              </span>
            </div>

            <h3 className="font-display mt-3 text-base font-bold text-white sm:text-lg">
              {current.question}
            </h3>

            <div className="mt-4 space-y-2.5">
              {current.options.map((opt, idx) => {
                const isSelected = selectedOption === idx;
                const isCorrect = idx === current.correctIndex;
                let style =
                  'border-white/10 bg-[#0B0518]/85 text-[#E6DCF8] hover:border-[#9B46FF]/55';

                if (hasAnswered) {
                  if (isCorrect) {
                    style = 'border-emerald-400/70 bg-emerald-500/20 text-emerald-100';
                  } else if (isSelected) {
                    style = 'border-rose-400/70 bg-rose-500/20 text-rose-100';
                  } else {
                    style = 'border-white/5 bg-[#0B0518]/50 text-[#8E7AB5]';
                  }
                }

                return (
                  <button
                    key={opt}
                    type="button"
                    disabled={hasAnswered}
                    onClick={() => handleSelect(idx)}
                    className={`flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left text-xs font-medium transition-colors sm:text-sm ${style}`}
                  >
                    <span>{opt}</span>
                    {hasAnswered && isCorrect && (
                      <CheckCircle2 className="h-4 w-4 shrink-0 text-emerald-400" />
                    )}
                    {hasAnswered && isSelected && !isCorrect && (
                      <XCircle className="h-4 w-4 shrink-0 text-rose-400" />
                    )}
                  </button>
                );
              })}
            </div>

            {hasAnswered && (
              <div className="mt-4 flex flex-col items-start justify-between gap-3 rounded-xl border border-[#9B46FF]/35 bg-[#080412]/90 p-4 sm:flex-row sm:items-center">
                <p className="text-xs leading-relaxed text-[#E6DCF8]">{current.explanation}</p>
                <button
                  type="button"
                  onClick={handleNext}
                  className="shrink-0 rounded-full bg-gradient-to-r from-[#9D3BFF] to-[#6B18E8] px-5 py-2 text-xs font-semibold text-white uppercase"
                >
                  {currentIdx >= QUESTIONS.length - 1 ? 'See Score' : 'Next Question'}
                </button>
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
};
