import React from 'react';
import { useNavigate } from 'react-router-dom';
import { motion, useScroll, useTransform } from 'framer-motion';
import { BarChart3, GraduationCap, Mic, Settings } from 'lucide-react';
import { Reveal } from '../common/Reveal';
import { FeatureCard, type FeatureCardItem } from './FeatureCard';
import { HeroBrand } from './HeroBrand';

const FEATURE_ITEMS: FeatureCardItem[] = [
  {
    id: 'ai-analysis',
    code: '01 - AI ANALYSIS',
    title: 'AI Analysis',
    description: 'Smarter Insights. Better Trades.',
    icon: BarChart3,
    badge: 'OPEN',
    route: '/ai-analysis',
  },
  {
    id: 'voice-assistant',
    code: '02 - VOICE ASSISTANT',
    title: 'Voice Assistant',
    description: 'Trade with Your Voice.',
    icon: Mic,
    route: '/voice-assistant',
  },
  {
    id: 'engines-pairs',
    code: '03 - ENGINES & PAIRS',
    title: 'Engines & Pairs',
    description: 'Multiple Engines. More Opportunities.',
    icon: Settings,
    route: '/engines-pairs',
  },
  {
    id: 'academy',
    code: '04 - ACADEMY',
    title: 'Academy',
    description: 'Learn. Practice. Excel.',
    icon: GraduationCap,
    route: '/academy',
  },
];

export const FeatureCards: React.FC = () => {
  const navigate = useNavigate();
  const { scrollY } = useScroll();
  const heroBrandY = useTransform(scrollY, [0, 420], [0, -44]);
  const heroBrandScale = useTransform(scrollY, [0, 420], [1, 1.06]);
  const heroBrandOpacity = useTransform(scrollY, [0, 420], [1, 0.12]);

  // Individual 3D fan-out & depth recession for each of the 4 hero cards on scroll
  const card0X = useTransform(scrollY, [0, 460], [0, -150]);
  const card0Y = useTransform(scrollY, [0, 460], [0, -40]);
  const card0RotY = useTransform(scrollY, [0, 460], [0, -22]);

  const card1X = useTransform(scrollY, [0, 460], [0, -48]);
  const card1Y = useTransform(scrollY, [0, 460], [0, -92]);
  const card1RotX = useTransform(scrollY, [0, 460], [0, 18]);

  const card2X = useTransform(scrollY, [0, 460], [0, 48]);
  const card2Y = useTransform(scrollY, [0, 460], [0, -92]);
  const card2RotX = useTransform(scrollY, [0, 460], [0, 18]);

  const card3X = useTransform(scrollY, [0, 460], [0, 150]);
  const card3Y = useTransform(scrollY, [0, 460], [0, -40]);
  const card3RotY = useTransform(scrollY, [0, 460], [0, 22]);

  const cardScale = useTransform(scrollY, [0, 460], [1, 0.78]);
  const cardOpacity = useTransform(scrollY, [0, 440], [1, 0.08]);

  const cardScrollStyles = [
    { x: card0X, y: card0Y, rotateY: card0RotY, scale: cardScale, opacity: cardOpacity },
    { x: card1X, y: card1Y, rotateX: card1RotX, scale: cardScale, opacity: cardOpacity },
    { x: card2X, y: card2Y, rotateX: card2RotX, scale: cardScale, opacity: cardOpacity },
    { x: card3X, y: card3Y, rotateY: card3RotY, scale: cardScale, opacity: cardOpacity },
  ];

  const handleSelect = (item: FeatureCardItem) => {
    navigate(item.route);
  };

  return (
    <div className="relative z-20 flex w-full flex-col items-center pt-1 pb-36 sm:pt-3 sm:pb-44 lg:pt-4 lg:pb-[clamp(124px,19.5vh,200px)]">
      <motion.div
        style={{ y: heroBrandY, scale: heroBrandScale, opacity: heroBrandOpacity }}
        className="w-full will-change-transform"
      >
        <HeroBrand />
      </motion.div>

      <section
        aria-label="Core platform capabilities"
        className="pointer-events-none relative z-20 mx-auto w-full max-w-[1360px] px-4 pt-3 pb-2 sm:px-6 lg:px-8"
        style={{ perspective: 1200 }}
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
          {FEATURE_ITEMS.map((item, index) => {
            const directions = ['left', 'up', 'up', 'right'] as const;
            return (
              <motion.div
                key={item.id}
                style={{
                  ...cardScrollStyles[index],
                  transformStyle: 'preserve-3d',
                }}
                className="will-change-transform"
              >
                <Reveal
                  once
                  perspective3d
                  direction={directions[index % directions.length]}
                  delay={0.14 + index * 0.1}
                >
                  <FeatureCard item={item} onSelect={handleSelect} />
                </Reveal>
              </motion.div>
            );
          })}
        </div>
      </section>
    </div>
  );
};
