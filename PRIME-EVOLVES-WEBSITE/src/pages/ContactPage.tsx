import React from 'react';
import { Link } from 'react-router-dom';
import { Clock, Headphones, LifeBuoy, ShieldCheck, Ticket } from 'lucide-react';
import { GalaxyBackground } from '../components/landing/GalaxyBackground';
import { MarketTicker } from '../components/landing/MarketTicker';
import { Navbar } from '../components/landing/Navbar';
import { ContactForm } from '../components/support/ContactForm';
import { SupportFaqBrowser } from '../components/support/SupportFaqBrowser';

export const ContactPage: React.FC = () => {
  const scrollTo = (id: string) => {
    document.getElementById(id)?.scrollIntoView({ behavior: 'smooth' });
  };

  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-hidden bg-[#03020A] text-white">
      <GalaxyBackground />
      <MarketTicker />
      <Navbar />

      <main className="relative z-10 mx-auto w-full max-w-[1440px] flex-1 space-y-12 px-4 py-10 sm:px-6 lg:px-8">
        {/* Hero Section */}
        <section className="text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-[#9B46FF]/45 bg-[#8B20FF]/15 px-3.5 py-1 text-[11px] font-semibold tracking-[0.2em] text-[#D79EFF] uppercase">
            <LifeBuoy className="h-3.5 w-3.5" />
            <span>PRIME EVOLVES · SUPPORT CENTER</span>
          </span>
          <h1 className="font-display mt-4 text-3xl font-extrabold tracking-wider text-white uppercase sm:text-5xl">
            WE&apos;RE HERE TO HELP
          </h1>
          <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-[#C9B8E8] sm:text-base">
            Have a question, need assistance or want to share feedback? Our support team is
            here to help.
          </p>

          <div className="mt-6 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={() => scrollTo('contact-form')}
              className="rounded-full bg-gradient-to-r from-[#9D3BFF] to-[#6B18E8] px-6 py-2.5 text-xs font-semibold tracking-wider text-white uppercase shadow-[0_0_24px_rgba(139,32,255,0.65)]"
            >
              Contact Support
            </button>
            <button
              type="button"
              onClick={() => scrollTo('support-faqs')}
              className="rounded-full border border-[#9B46FF]/55 bg-[#120726]/80 px-6 py-2.5 text-xs font-semibold tracking-wider text-[#E6DCF8] uppercase hover:text-white"
            >
              Explore FAQs
            </button>
            <Link
              to="/support/tickets"
              className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/5 px-5 py-2.5 text-xs font-semibold text-[#E6DCF8] hover:text-white"
            >
              <Ticket className="h-3.5 w-3.5 text-[#B44CFF]" />
              <span>My Tickets</span>
            </Link>
          </div>
        </section>

        {/* Contact Info + Contact Form */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          <div className="space-y-4 lg:col-span-4">
            <div className="feature-card-surface rounded-2xl p-5">
              <div className="flex items-center gap-2.5">
                <Headphones className="h-5 w-5 text-[#D79EFF]" />
                <h2 className="font-display text-xs font-bold text-white uppercase">
                  Support Availability
                </h2>
              </div>
              <p className="mt-2 text-xs text-[#C9B8E8]">
                Submit inquiries anytime via the Support Ticket system.
              </p>
            </div>

            <div className="feature-card-surface rounded-2xl p-5">
              <div className="flex items-center gap-2.5">
                <Clock className="h-5 w-5 text-[#D79EFF]" />
                <h2 className="font-display text-xs font-bold text-white uppercase">
                  Working Hours
                </h2>
              </div>
              <p className="mt-2 text-xs text-[#C9B8E8]">
                Monday – Friday · 09:00 – 18:00 UTC
              </p>
            </div>

            <div className="feature-card-surface rounded-2xl p-5">
              <div className="flex items-center gap-2.5">
                <ShieldCheck className="h-5 w-5 text-[#D79EFF]" />
                <h2 className="font-display text-xs font-bold text-white uppercase">
                  Admin Portal
                </h2>
              </div>
              <p className="mt-2 text-xs text-[#C9B8E8]">
                Authorized support staff can manage tickets and FAQs in the Admin Support
                Console.
              </p>
              <Link
                to="/admin/support"
                className="mt-3 inline-block text-xs font-semibold text-[#D79EFF] hover:text-white"
              >
                Open Admin Support →
              </Link>
            </div>
          </div>

          <div className="lg:col-span-8">
            <ContactForm />
          </div>
        </section>

        {/* Searchable FAQ System */}
        <SupportFaqBrowser />
      </main>
    </div>
  );
};
