import React from "react";
import { Brain, Globe2, GraduationCap, MessageSquare } from "lucide-react";
import { motion, type Variants } from "framer-motion";
import { Reveal } from "../common/Reveal";
import { ScrollCard } from "../common/ScrollCard";
import { SectionScrollStage } from "../common/SectionScrollStage";

interface FeatureBlock {
  id: string;
  title: string;
  description: string;
  icon: React.ElementType;
  highlights: string[];
}

const FEATURE_BLOCKS: FeatureBlock[] = [
  {
    id: "ai-analysis",
    title: "AI Market Analysis",
    description: "Understand market conditions through AI-powered insights.",
    icon: Brain,
    highlights: [
      "Major Trend analysis",
      "Minor Trend detection",
      "Sideways Market identification",
      "Volatility assessment",
    ],
  },
  {
    id: "market-categories",
    title: "Multiple Market Categories",
    description:
      "Access diverse market categories within the binary trading platform.",
    icon: Globe2,
    highlights: [
      "Live Forex pairs",
      "OTC markets",
      "Crypto assets",
      "Commodities",
      "Stocks & Indices",
    ],
  },
  {
    id: "education",
    title: "Trading Education",
    description:
      "Learn binary trading through clear, beginner-friendly educational resources.",
    icon: GraduationCap,
    highlights: [
      "Introduction to Binary Trading",
      "Understanding CALL and PUT",
      "Trading Fundamentals",
      "Risk Management strategies",
    ],
  },
  {
    id: "prime-assistant",
    title: "Prime Assistant",
    description:
      "Get AI-powered assistance for trading questions and platform guidance.",
    icon: MessageSquare,
    highlights: [
      "Trading-related questions",
      "Market concept explanations",
      "Binary trading guidance",
      "Platform navigation help",
    ],
  },
];

// Played by the surrounding Reveal: the icon settles first, then the supporting text follows.
const ICON_VARIANTS: Variants = {
  hidden: { opacity: 0, scale: 0.85 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: { duration: 0.45, delay: 0.15, ease: "easeOut" },
  },
};
const TEXT_VARIANTS: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: { duration: 0.45, delay: 0.25, ease: "easeOut" },
  },
};

export const AboutSection: React.FC = () => {
  return (
    <section className="relative z-20 w-full py-8">
      {/* Everything fits on one screen, held above the horizon */}
      <SectionScrollStage
        className="mx-auto max-w-[1280px] px-3 sm:px-6 lg:px-8"
        runwayClassName="min-h-[185vh]"
        stageClassName="top-0 min-h-[100svh] pt-3 pb-3 md:pb-[13svh]"
        pinOnMobile
      >
        {/* Section Header */}
        <div className="mb-3 text-center sm:mb-6">
          <Reveal
            once={false}
            className="mb-1 text-[11px] font-semibold uppercase tracking-[0.2em] text-purple-400 sm:mb-2 sm:text-xs"
          >
            ABOUT PRIME EVOLVES
          </Reveal>
          <Reveal
            once={false}
            scale
            blurReveal
            className="mb-1.5 sm:mb-2.5"
            delay={0.08}
          >
            <h2 className="text-2xl font-bold text-white sm:text-4xl">
              Trade. Analyse. Evolve.
            </h2>
          </Reveal>
          <Reveal once={false} delay={0.16}>
            <p className="mx-auto max-w-4xl text-xs leading-snug text-gray-200 sm:text-base">
              PRIME EVOLVES is a modern binary trading platform designed to
              bring trading tools, market insights, AI-powered assistance and
              educational resources together in one place.
            </p>
          </Reveal>
          <Reveal once={false} className="mt-1.5" delay={0.24}>
            <p className="mx-auto max-w-4xl text-xs leading-snug text-gray-300 sm:text-sm">
              Our platform helps users explore market movements, understand
              trading concepts and access a structured binary trading experience
              through an intuitive interface.
            </p>
          </Reveal>
        </div>

        {/* Feature Blocks Grid - 4 in a row on desktop, 2x2 on smaller screens, with 3D Scroll Convergence */}
        <div className="mx-auto grid max-w-[820px] grid-cols-2 gap-2 sm:gap-4 lg:max-w-none lg:grid-cols-4">
          {FEATURE_BLOCKS.map((feature, index) => {
            const Icon = feature.icon;
            const isLeft = index % 2 === 0;
            const isTop = index < 2;
            return (
              <ScrollCard
                key={feature.id}
                index={index}
                className="h-full"
                fromX={isLeft ? -185 : 185}
                fromY={isTop ? -40 : 80}
                fromRotateY={isLeft ? 26 : -26}
                fromRotateX={isTop ? 16 : -14}
                fromScale={0.66}
              >
                <div
                  className="group relative flex h-full flex-col overflow-hidden rounded-2xl p-2.5 backdrop-blur-sm transition-[scale] duration-300 hover:scale-[1.01] motion-reduce:hover:scale-100 sm:p-4"
                  style={{
                    background:
                      "linear-gradient(135deg, rgba(28, 12, 56, 0.72) 0%, rgba(16, 8, 36, 0.82) 55%, rgba(35, 13, 65, 0.75) 100%)",
                    border: "1px solid rgba(155, 70, 255, 0.4)",
                    boxShadow:
                      "0 8px 32px rgba(0, 0, 0, 0.5), 0 0 20px rgba(139, 32, 255, 0.15)",
                  }}
                >
                  {/* Header: Icon + Title */}
                  <div className="mb-2 flex items-center gap-2 sm:gap-3">
                    <motion.div className="shrink-0" variants={ICON_VARIANTS}>
                      <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl bg-purple-500/20 transition-transform duration-300 sm:h-10 sm:w-10 group-hover:scale-105">
                        <Icon
                          className="h-4 w-4 text-purple-400 sm:h-5 sm:w-5"
                          strokeWidth={1.6}
                        />
                      </div>
                    </motion.div>
                    <h3 className="text-[13px] font-bold leading-tight text-white sm:text-base">
                      {feature.title}
                    </h3>
                  </div>

                  {/* Description */}
                  <p className="mb-2 text-[11px] leading-snug text-gray-300 sm:mb-3 sm:text-[13px]">
                    {feature.description}
                  </p>

                  {/* Highlights */}
                  <motion.ul
                    className="space-y-1 sm:space-y-1.5"
                    variants={TEXT_VARIANTS}
                  >
                    {feature.highlights.map((highlight, idx) => (
                      <li
                        key={idx}
                        className="flex items-start gap-1.5 text-[11px] leading-snug text-gray-300 sm:gap-2 sm:text-[13px]"
                      >
                        <svg
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 text-purple-400"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                        <span>{highlight}</span>
                      </li>
                    ))}
                  </motion.ul>

                  {/* Hover glow effect */}
                  <div
                    className="pointer-events-none absolute inset-0 opacity-0 transition-opacity duration-300 group-hover:opacity-100"
                    style={{
                      background:
                        "radial-gradient(circle at 50% 0%, rgba(139, 32, 255, 0.15) 0%, transparent 60%)",
                    }}
                  />
                </div>
              </ScrollCard>
            );
          })}
        </div>

        {/* Risk Awareness Message */}
        <Reveal once={false} className="mt-3 text-center sm:mt-5">
          <p className="text-[11px] text-gray-200 drop-shadow-[0_1px_4px_rgba(0,0,0,0.85)] sm:text-sm">
            Trading involves risk. Educational resources and tools are provided
            for informational purposes. Always understand the risks before
            trading.
          </p>
        </Reveal>
      </SectionScrollStage>
    </section>
  );
};
