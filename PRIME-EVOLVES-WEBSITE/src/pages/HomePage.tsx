import React from 'react';
import { GalaxyBackground } from '../components/landing/GalaxyBackground';
import { MarketTicker } from '../components/landing/MarketTicker';
import { Navbar } from '../components/landing/Navbar';
import { FeatureCards } from '../components/landing/FeatureCards';
import { EarthHorizon } from '../components/landing/EarthHorizon';
import { EarthParallax } from '../components/landing/EarthParallax';
import { CamelWalker } from '../components/landing/CamelWalker';
import { ForegroundSparks } from '../components/landing/ForegroundSparks';
import { BrokerSection } from '../components/landing/BrokerSection';
import { AboutSection } from '../components/landing/AboutSection';
import { CommunityReviewsSection } from '../components/landing/CommunityReviewsSection';
import { FooterSection } from '../components/landing/FooterSection';

export const HomePage: React.FC = () => {
  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-clip bg-[#03020A] text-white">
      {/* Deep Space & Purple Nebula Backdrop */}
      <GalaxyBackground />

      {/* Top Market News Ticker (~48px) */}
      <MarketTicker />

      {/* Main Navigation Bar (~70px) */}
      <Navbar />

      {/* 3D Earth Horizon + Walking Camel sharing EarthParallax scroll frame */}
      <EarthParallax>
        <EarthHorizon />
        <CamelWalker />
      </EarthParallax>

      {/* Electric-Purple Foreground Sparks above Earth, Camel, and Content */}
      <ForegroundSparks />

      {/* SECTION 01: Global Markets - Hero Centerpiece + 4 Feature Cards */}
      <main className="pointer-events-none relative z-20 flex min-h-[calc(100svh-82px)] flex-col">
        <FeatureCards />
      </main>

      {/* SECTION 02: Broker Selection + Prime Assistant + Join Our Official Community */}
      <BrokerSection />

      {/* SECTION 03: About PRIME EVOLVES */}
      <AboutSection />

      {/* SECTION 04: Community Reviews */}
      <CommunityReviewsSection />

      {/* SECTION 05: Footer */}
      <FooterSection />
    </div>
  );
};
