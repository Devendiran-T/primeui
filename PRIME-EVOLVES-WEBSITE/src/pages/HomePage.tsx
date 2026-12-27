import React, { useCallback, useRef, useState } from 'react';
import { useMotionValue } from 'framer-motion';
import { GalaxyBackground } from '../components/landing/GalaxyBackground';
import { MarketTicker } from '../components/landing/MarketTicker';
import { Navbar } from '../components/landing/Navbar';
import { FeatureCards } from '../components/landing/FeatureCards';
import { EarthHorizon } from '../components/landing/EarthHorizon';
import { EarthParallax } from '../components/landing/EarthParallax';
import { CamelWalker } from '../components/landing/CamelWalker';
import { SessionMarkers } from '../components/landing/SessionMarkers';
import { ScrollParticles } from '../components/landing/ScrollParticles';
import { BrokerSection } from '../components/landing/BrokerSection';
import { AboutSection } from '../components/landing/AboutSection';
import { CommunityReviewsSection } from '../components/landing/CommunityReviewsSection';
import { FooterSection } from '../components/landing/FooterSection';

export const HomePage: React.FC = () => {
  const camelStageRef = useRef<HTMLDivElement | null>(null);
  const brokerStageRef = useRef<HTMLDivElement | null>(null);
  const shatterStageRef = useRef<HTMLDivElement | null>(null);
  const brokerProgress = useMotionValue(0);
  const [camelAvailable, setCamelAvailable] = useState(true);
  const handleCamelUnavailable = useCallback(() => setCamelAvailable(false), []);

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-clip bg-[#03020A] text-white">
      {/* Deep Space & Purple Nebula Backdrop */}
      <GalaxyBackground />

      {/* Small lights that fly towards the visitor while scrolling */}
      <ScrollParticles />

      {/* Top Market News Ticker (~48px) */}
      <MarketTicker />

      {/* Main Navigation Bar (~70px) */}
      <Navbar />

      {/* 3D Earth Horizon + Walking Camel sharing EarthParallax scroll frame */}
      <EarthParallax>
        <EarthHorizon shatterStageRef={shatterStageRef} />
        <CamelWalker stageRef={camelStageRef} onUnavailable={handleCamelUnavailable} />
        <SessionMarkers sectionRef={brokerStageRef} cardProgress={brokerProgress} />
      </EarthParallax>

      {/* SECTION 01: Global Markets - Hero Centerpiece + 4 Feature Cards */}
      <main className="pointer-events-none relative z-20 flex min-h-[calc(100svh-82px)] flex-col">
        <FeatureCards />
      </main>

      {/* Clear view of the horizon while the man and his camel play their story on scroll */}
      {camelAvailable && (
        <div
          ref={camelStageRef}
          data-testid="camel-story-stage"
          className="pointer-events-none h-[290svh] w-full shrink-0"
          aria-hidden="true"
        />
      )}

      {/* SECTION 02: Broker Selection + Prime Assistant + Join Our Official Community */}
      <BrokerSection
        stageRef={brokerStageRef}
        cardProgress={brokerProgress}
        shatterStageRef={shatterStageRef}
      />

      {/* SECTION 03: About PRIME EVOLVES */}
      <AboutSection />

      {/* SECTION 04: Community Reviews */}
      <CommunityReviewsSection />

      {/* SECTION 05: Footer */}
      <FooterSection />
    </div>
  );
};
