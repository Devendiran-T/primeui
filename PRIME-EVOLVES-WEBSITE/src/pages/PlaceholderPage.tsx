import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';
import { GalaxyBackground } from '../components/landing/GalaxyBackground';
import { MarketTicker } from '../components/landing/MarketTicker';
import { Navbar } from '../components/landing/Navbar';

interface PlaceholderPageProps {
  title: string;
  subtitle: string;
}

export const PlaceholderPage: React.FC<PlaceholderPageProps> = ({ title, subtitle }) => {
  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-hidden bg-[#03020A] text-white">
      <GalaxyBackground />
      <MarketTicker />
      <Navbar />

      <main className="relative z-10 flex flex-1 flex-col items-center justify-center px-4 text-center">
        <div className="feature-card-surface max-w-lg rounded-2xl p-8">
          <p className="text-xs font-semibold tracking-[0.22em] text-[#B44CFF] uppercase">
            PRIME EVOLVES
          </p>
          <h1 className="font-display mt-2 text-2xl font-bold tracking-wider text-white uppercase sm:text-3xl">
            {title}
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-[#C9B8E8]">{subtitle}</p>
          <Link
            to="/"
            className="mt-6 inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-[#9D3BFF] to-[#6B18E8] px-6 py-2.5 text-xs font-semibold tracking-wider text-white uppercase shadow-[0_0_24px_rgba(139,32,255,0.65)] transition-transform hover:scale-105"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back to Homepage</span>
          </Link>
        </div>
      </main>
    </div>
  );
};
