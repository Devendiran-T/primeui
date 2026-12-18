import React from 'react';
import { motion } from 'framer-motion';
import {
  ArrowLeftRight,
  Building,
  Scale,
  TrendingUp,
  Users,
  Wallet,
} from 'lucide-react';

const CONCEPTS = [
  {
    title: 'Buyers & Sellers',
    description:
      'Every transaction requires two sides: a buyer who expects value or utility, and a seller willing to transfer the asset at an agreed price.',
    Icon: ArrowLeftRight,
  },
  {
    title: 'Financial Markets',
    description:
      'Organized venues—electronic networks or exchanges—where currencies, shares, commodities, and contracts are priced and exchanged.',
    Icon: Building,
  },
  {
    title: 'Price Movements',
    description:
      'Asset prices fluctuate continuously as new economic data, news, and participant orders enter the market.',
    Icon: TrendingUp,
  },
  {
    title: 'Supply & Demand',
    description:
      'When demand exceeds supply, prices tend to rise. When supply exceeds demand, prices tend to fall until equilibrium is reached.',
    Icon: Scale,
  },
  {
    title: 'Profit & Loss',
    description:
      'Profit occurs when an asset is sold for more than its purchase price (or a contract settles favorably); loss occurs when prices move unfavorably.',
    Icon: Wallet,
  },
  {
    title: 'Market Participants',
    description:
      'Markets bring together individual retail traders, banks, corporations, institutional funds, and market makers.',
    Icon: Users,
  },
];

export const WhatIsTradingSection: React.FC = () => {
  return (
    <section
      id="what-is-trading"
      className="mx-auto max-w-[1440px] px-4 py-12 sm:px-6 lg:px-8"
    >
      <motion.div
        initial={{ opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.2 }}
        transition={{ duration: 0.45 }}
        className="mx-auto max-w-3xl text-center"
      >
        <p className="text-[11px] font-semibold tracking-[0.22em] text-[#B44CFF] uppercase">
          FUNDAMENTALS
        </p>
        <h2 className="font-display mt-2 text-2xl font-bold tracking-wider text-white uppercase sm:text-3xl">
          What Is Trading?
        </h2>
        <p className="mt-3 text-sm leading-relaxed text-[#C9B8E8] sm:text-base">
          Trading is the process of buying and selling financial assets in an attempt to
          benefit from changes in their market prices.
        </p>
      </motion.div>

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {CONCEPTS.map(({ title, description, Icon }, idx) => (
          <motion.article
            key={title}
            initial={{ opacity: 0, y: 16 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true, amount: 0.15 }}
            transition={{ duration: 0.4, delay: idx * 0.05 }}
            className="feature-card-surface rounded-2xl p-5"
          >
            <div className="flex h-10 w-10 items-center justify-center rounded-xl border border-[#9B46FF]/45 bg-[#8B20FF]/20">
              <Icon className="h-5 w-5 text-[#D79EFF]" />
            </div>
            <h3 className="font-display mt-4 text-sm font-bold tracking-wide text-white uppercase">
              {title}
            </h3>
            <p className="mt-2 text-xs leading-relaxed text-[#C9B8E8] sm:text-sm">
              {description}
            </p>
          </motion.article>
        ))}
      </div>
    </section>
  );
};
