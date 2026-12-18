import React from 'react';
import { CheckCircle2, ShieldAlert } from 'lucide-react';

const BENEFITS = [
  'Access to different financial markets across global asset classes.',
  'Opportunities to study price movements, supply, and demand.',
  'Flexible market participation across varying schedules and timeframes.',
  'Development of financial knowledge and analytical discipline.',
];

const RISKS = [
  'Financial loss—trading does not guarantee income or positive returns.',
  'Market volatility can trigger sudden, unexpected price swings.',
  'Unpredictable price movements around news or macroeconomic events.',
  'Leverage-related risks in applicable margin products can amplify losses.',
  'Binary options can involve losing the entire amount invested.',
  'Scams and unregulated platforms pose serious counterparty risks.',
];

export const BenefitsRisksSection: React.FC = () => {
  return (
    <section className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8">
      <div className="mx-auto max-w-2xl text-center">
        <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B44CFF] uppercase">
          BALANCED PERSPECTIVE
        </p>
        <h2 className="font-display mt-2 text-2xl font-bold tracking-wider text-white uppercase sm:text-3xl">
          Benefits and Risks of Trading
        </h2>
      </div>

      <div className="mt-8 grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="feature-card-surface rounded-2xl border-emerald-500/35 p-6">
          <div className="flex items-center gap-2.5">
            <CheckCircle2 className="h-5 w-5 text-emerald-400" />
            <h3 className="font-display text-base font-bold text-emerald-300 uppercase">
              Potential Benefits
            </h3>
          </div>
          <ul className="mt-4 space-y-3">
            {BENEFITS.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm text-[#E6DCF8]">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="feature-card-surface rounded-2xl border-rose-500/35 p-6">
          <div className="flex items-center gap-2.5">
            <ShieldAlert className="h-5 w-5 text-rose-400" />
            <h3 className="font-display text-base font-bold text-rose-300 uppercase">
              Key Risks
            </h3>
          </div>
          <ul className="mt-4 space-y-3">
            {RISKS.map((item) => (
              <li key={item} className="flex items-start gap-2.5 text-sm text-[#E6DCF8]">
                <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-rose-400" />
                <span>{item}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
};
