import React from 'react';
import { GalaxyBackground } from '../components/landing/GalaxyBackground';
import { MarketTicker } from '../components/landing/MarketTicker';
import { Navbar } from '../components/landing/Navbar';
import { PlatformHero } from '../components/platform/PlatformHero';
import { PlatformOverviewSection } from '../components/platform/PlatformOverviewSection';
import { MarketConnectivitySection } from '../components/platform/MarketConnectivitySection';
import { IntelligentAnalysisSection } from '../components/platform/IntelligentAnalysisSection';
import { PlatformTechSection } from '../components/platform/PlatformTechSection';
import { PlatformExperienceSection } from '../components/platform/PlatformExperienceSection';
import { SecurityReliabilitySection } from '../components/platform/SecurityReliabilitySection';
import { PlatformEcosystemSection } from '../components/platform/PlatformEcosystemSection';
import { PlatformFaqSection } from '../components/platform/PlatformFaqSection';
import { PlatformCtaSection } from '../components/platform/PlatformCtaSection';

export const PlatformPage: React.FC = () => {
  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-hidden bg-[#03020A] text-white">
      <GalaxyBackground />
      <MarketTicker />
      <Navbar />

      <main className="relative z-10 flex-1">
        <PlatformHero />
        <PlatformOverviewSection />
        <MarketConnectivitySection />
        <IntelligentAnalysisSection />
        <PlatformTechSection />
        <PlatformExperienceSection />
        <SecurityReliabilitySection />
        <PlatformEcosystemSection />
        <PlatformFaqSection />
        <PlatformCtaSection />
      </main>
    </div>
  );
};
