import React from 'react';
import { GalaxyBackground } from '../components/landing/GalaxyBackground';
import { MarketTicker } from '../components/landing/MarketTicker';
import { Navbar } from '../components/landing/Navbar';
import { AboutHero } from '../components/about/AboutHero';
import { WhoWeAreSection } from '../components/about/WhoWeAreSection';
import { VisionMissionSection } from '../components/about/VisionMissionSection';
import { PhilosophyTechSection } from '../components/about/PhilosophyTechSection';
import { JourneyDifferenceSection } from '../components/about/JourneyDifferenceSection';
import { FutureClosingSection } from '../components/about/FutureClosingSection';

export const AboutPage: React.FC = () => {
  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-hidden bg-[#03020A] text-white">
      <GalaxyBackground />
      <MarketTicker />
      <Navbar />

      <main className="relative z-10 flex-1">
        <AboutHero />
        <WhoWeAreSection />
        <VisionMissionSection />
        <PhilosophyTechSection />
        <JourneyDifferenceSection />
        <FutureClosingSection />
      </main>
    </div>
  );
};
