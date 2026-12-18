import React from 'react';
import { GalaxyBackground } from '../components/landing/GalaxyBackground';
import { MarketTicker } from '../components/landing/MarketTicker';
import { Navbar } from '../components/landing/Navbar';
import { EducationHero } from '../components/education/EducationHero';
import { LearningCategoriesSection } from '../components/education/LearningCategoriesSection';
import { LearningRoadmapSection } from '../components/education/LearningRoadmapSection';
import { InteractiveLearningSection } from '../components/education/InteractiveLearningSection';
import { FeaturedResourcesSection } from '../components/education/FeaturedResourcesSection';
import { EducationGlossarySection } from '../components/education/EducationGlossarySection';
import { KnowledgeQuizSection } from '../components/education/KnowledgeQuizSection';
import { EducationFaqSection } from '../components/education/EducationFaqSection';
import { EducationCtaSection } from '../components/education/EducationCtaSection';

export const EducationPage: React.FC = () => {
  return (
    <div className="relative flex min-h-screen w-full flex-col overflow-x-hidden bg-[#03020A] text-white">
      <GalaxyBackground />
      <MarketTicker />
      <Navbar />

      <main className="relative z-10 flex-1">
        <EducationHero />
        <LearningCategoriesSection />
        <LearningRoadmapSection />
        <InteractiveLearningSection />
        <FeaturedResourcesSection />
        <EducationGlossarySection />
        <KnowledgeQuizSection />
        <EducationFaqSection />
        <EducationCtaSection />
      </main>
    </div>
  );
};
