import React from 'react';
import { GalaxyBackground } from '../components/landing/GalaxyBackground';
import { MarketTicker } from '../components/landing/MarketTicker';
import { Navbar } from '../components/landing/Navbar';
import { TradingHero } from '../components/trading/TradingHero';
import { WhatIsTradingSection } from '../components/trading/WhatIsTradingSection';
import { TradingHistoryTimeline } from '../components/trading/TradingHistoryTimeline';
import { TradingTypesSection } from '../components/trading/TradingTypesSection';
import { BinaryOptionsSection } from '../components/trading/BinaryOptionsSection';
import { TradingGlossarySection } from '../components/trading/TradingGlossarySection';
import { MarketMovementsSection } from '../components/trading/MarketMovementsSection';
import { BenefitsRisksSection } from '../components/trading/BenefitsRisksSection';
import { TechEvolutionSection } from '../components/trading/TechEvolutionSection';
import { TradingFaqSection } from '../components/trading/TradingFaqSection';
import { TradingCtaSection } from '../components/trading/TradingCtaSection';

export const TradingPage: React.FC = () => {
  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-hidden bg-[#03020A] text-white">
      <GalaxyBackground />
      <MarketTicker />
      <Navbar />

      <main className="relative z-10 flex-1">
        <TradingHero />
        <WhatIsTradingSection />
        <TradingHistoryTimeline />
        <TradingTypesSection />
        <BinaryOptionsSection />
        <TradingGlossarySection />
        <MarketMovementsSection />
        <BenefitsRisksSection />
        <TechEvolutionSection />
        <TradingFaqSection />
        <TradingCtaSection />
      </main>
    </div>
  );
};
