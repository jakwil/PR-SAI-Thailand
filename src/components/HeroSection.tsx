import React from 'react';
import { HeroStory, ViralClip, MarqueeTickerSettings } from '../types';
import { HeroCarousel } from './HeroCarousel';
import { ViralClipsSection } from './ViralClipsSection';
import { MarqueeTicker } from './MarqueeTicker';
import { useSiteTheme } from '../contexts/ThemeContext';

interface HeroSectionProps {
  stories: HeroStory[];
  clips?: ViralClip[];
  marqueeTicker?: MarqueeTickerSettings;
  onPlayingChange?: (isPlaying: boolean) => void;
}

export const HeroSection: React.FC<HeroSectionProps> = ({
  stories,
  clips,
  marqueeTicker,
  onPlayingChange,
}) => {
  const { isClean } = useSiteTheme();

  return (
    <section
      id="home"
      className={`relative pt-1 sm:pt-2 pb-6 sm:pb-8 space-y-3 sm:space-y-4 w-full transition-colors duration-300 ${
        isClean
          ? 'bg-gradient-to-b from-[#fffdf9] via-[#fcf8ee] to-[#f8f1df] border-b border-[#d4af37]/35'
          : 'bg-gradient-to-b from-[#030a1d]/80 via-[#040f2b]/65 to-[#020819]/80'
      }`}
    >
      {/* Section 1 Subtle Luxury Art-Deco Filigree Pattern & Ambient Highlight */}
      <div
        className="absolute inset-0 pointer-events-none overflow-hidden -z-0"
        aria-hidden="true"
      >
        <div
          className="absolute inset-0"
          style={{
            backgroundImage: isClean
              ? 'radial-gradient(680px 320px at 22% 12%, rgba(212, 175, 55, 0.085), transparent 72%), radial-gradient(620px 340px at 84% 78%, rgba(255, 255, 255, 0.85), transparent 72%)'
              : 'radial-gradient(680px 340px at 22% 14%, rgba(245, 158, 11, 0.09), transparent 72%), radial-gradient(600px 320px at 82% 80%, rgba(37, 99, 235, 0.11), transparent 72%)',
          }}
        />
        <svg
          className={`absolute inset-0 w-full h-full ${isClean ? 'opacity-[0.075]' : 'opacity-[0.06]'}`}
          xmlns="http://www.w3.org/2000/svg"
          width="100%"
          height="100%"
        >
          <defs>
            <pattern id="royal-hero-scallop" width="84" height="42" patternUnits="userSpaceOnUse">
              <path
                d="M0 42 A42 42 0 0 1 84 42 M-42 21 A42 42 0 0 1 42 21 M42 21 A42 42 0 0 1 126 21"
                fill="none"
                stroke={isClean ? '#b8860b' : '#f59e0b'}
                strokeWidth="0.8"
              />
              <path
                d="M12 42 A30 30 0 0 1 72 42 M-30 21 A30 30 0 0 1 30 21 M54 21 A30 30 0 0 1 114 21"
                fill="none"
                stroke={isClean ? '#d4af37' : '#fbbf24'}
                strokeWidth="0.45"
              />
              <circle cx="42" cy="12" r="1.1" fill={isClean ? '#b8860b' : '#fde68a'} />
              <circle cx="0" cy="33" r="1.1" fill={isClean ? '#b8860b' : '#fde68a'} />
              <circle cx="84" cy="33" r="1.1" fill={isClean ? '#b8860b' : '#fde68a'} />
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill="url(#royal-hero-scallop)" />
        </svg>
      </div>

      {/* กรอบข้อความประกาศวิ่ง (Ticker) ขยายเต็มกรอบ สามารถแก้ไขใน Admin ได้ พร้อมจุดแผ่คลื่นกระพริบ */}
      <div className="relative z-10">
        <MarqueeTicker settings={marqueeTicker} />
      </div>

      {/* 1. Hero Carousel (Highlight ภาพข่าวหมุน) - ด้านข้างไม่มีขอบ ขยายเต็มด้านข้าง มีขอบเฉพาะบนล่าง */}
      <div className="relative z-10 w-full">
        <HeroCarousel stories={stories} />
      </div>

      {/* 2. วิดีโอ คลิปไวรัล ต่อจาก Highlight เลย */}
      {clips && clips.length > 0 && (
        <div className="relative z-10 w-full max-w-[1920px] 2xl:max-w-[2400px] 3xl:max-w-none px-2.5 sm:px-6 lg:px-8 xl:px-12 2xl:px-16 mx-auto">
          <ViralClipsSection clips={clips} onPlayingChange={onPlayingChange} />
        </div>
      )}
    </section>
  );
};


