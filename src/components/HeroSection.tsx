import React from 'react';
import { HeroStory, MarqueeTickerSettings } from '../types';
import { HeroCarousel } from './HeroCarousel';
import { MarqueeTicker } from './MarqueeTicker';

interface HeroSectionProps {
  stories: HeroStory[];
  marqueeTicker?: MarqueeTickerSettings;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  stories,
  marqueeTicker,
}) => {
  return (
    <section
      id="home"
      className="relative w-full bg-[var(--surface-bg)]"
    >
      <MarqueeTicker settings={marqueeTicker} />
      <HeroCarousel stories={stories} />
    </section>
  );
};
