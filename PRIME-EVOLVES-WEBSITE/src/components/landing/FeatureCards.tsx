import React from 'react';
import { useNavigate } from 'react-router-dom';
import { BarChart3, GraduationCap, Mic, Settings } from 'lucide-react';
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

  const handleSelect = (item: FeatureCardItem) => {
    navigate(item.route);
  };

  return (
    <div className="relative z-20 flex w-full flex-col items-center pt-1 pb-40 sm:pt-3 sm:pb-48 lg:pt-4 lg:pb-52">
      <HeroBrand />

      <section
        aria-label="Core platform capabilities"
        className="pointer-events-none relative z-20 mx-auto w-full max-w-[1320px] px-4 pt-3 pb-2 sm:px-6 lg:px-8"
      >
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4 lg:gap-5">
          {FEATURE_ITEMS.map((item) => (
            <FeatureCard key={item.id} item={item} onSelect={handleSelect} />
          ))}
        </div>
      </section>
    </div>
  );
};
