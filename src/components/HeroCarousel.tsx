import React, { useState, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, Calendar, Radio, Share2 } from 'lucide-react';
import { HeroStory } from '../types';
import { ShareModal } from './ShareModal';
import { playDigitalSound } from '../utils/audioEffects';
import { useSiteTheme } from '../contexts/ThemeContext';

interface HeroCarouselProps {
  stories: HeroStory[];
}

export const HeroCarousel: React.FC<HeroCarouselProps> = ({ stories }) => {
  const { isClean } = useSiteTheme();
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isInViewport, setIsInViewport] = useState(true);
  const [shareStory, setShareStory] = useState<HeroStory | null>(null);
  const heroContainerRef = useRef<HTMLDivElement>(null);

  const touchStartXRef = useRef<number | null>(null);
  const touchEndXRef = useRef<number | null>(null);

  // Auto-play interval duration in ms (10 วินาทีตามที่ผู้ใช้กำหนด)
  const INTERVAL_MS = 10000;
  const validStories = stories.slice(0, 10); // Maximum 10 stories as specified

  useEffect(() => {
    const el = heroContainerRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsInViewport(entry.isIntersecting),
      { threshold: 0.05 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (validStories.length <= 1 || isPaused || !isInViewport) return;

    const timer = setInterval(() => {
      setCurrentIndex((curr) => (curr + 1) % validStories.length);
    }, INTERVAL_MS);

    return () => clearInterval(timer);
  }, [isPaused, isInViewport, validStories.length, currentIndex]);

  useEffect(() => {
    if (validStories.length > 0 && currentIndex >= validStories.length) {
      setCurrentIndex(0);
    }
  }, [validStories.length, currentIndex]);

  if (!validStories || validStories.length === 0) return null;

  const current = validStories[currentIndex] || validStories[0];

  const handlePrev = () => {
    playDigitalSound('click');
    setCurrentIndex((prev) => (prev > 0 ? prev - 1 : validStories.length - 1));
  };

  const handleNext = () => {
    playDigitalSound('click');
    setCurrentIndex((prev) => (prev < validStories.length - 1 ? prev + 1 : 0));
  };

  const handleTouchStart = (e: React.TouchEvent) => {
    touchStartXRef.current = e.targetTouches[0].clientX;
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    touchEndXRef.current = e.targetTouches[0].clientX;
  };

  const handleTouchEnd = () => {
    if (!touchStartXRef.current || !touchEndXRef.current) return;
    const distance = touchStartXRef.current - touchEndXRef.current;
    if (distance > 50) {
      handleNext();
    } else if (distance < -50) {
      handlePrev();
    }
    touchStartXRef.current = null;
    touchEndXRef.current = null;
  };

  return (
    <div
      ref={heroContainerRef}
      className="relative w-full select-none"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Outer Container */}
      <div
        className={`relative rounded-none overflow-hidden border-y-2 border-x-0 transition-colors ${
          isClean
            ? 'bg-gradient-to-b from-white via-[#fcf8ee] to-[#f7efdb] border-[#d4af37]/65 shadow-[0_10px_34px_rgba(161,118,22,0.10)]'
            : 'bg-gradient-to-b from-[#0a1e4d]/98 via-[#061539]/98 to-[#030d26] border-amber-400/40 shadow-[0_12px_40px_rgba(0,0,0,0.7),0_0_30px_rgba(245,158,11,0.2)]'
        }`}
      >
        {/* Top Accent Line */}
        <div
          className={`absolute top-0 left-0 right-0 h-[2.5px] z-20 ${
            isClean
              ? 'bg-gradient-to-r from-[#a67c00] via-[#f1d57e] to-[#a67c00]'
              : 'bg-gradient-to-r from-transparent via-amber-400 to-transparent'
          }`}
        />

        {/* Main Carousel Display: Full-width 16:9 Image with Clean Text Area Below */}
        <div className="flex flex-col w-full">
          {/* Full-width 16:9 Image Stage */}
          <div className="relative w-full aspect-video overflow-hidden group">
            {/* Dissolve Cross-Fade Layers for All Stories */}
            {validStories.map((story, idx) => {
              const isActive = idx === currentIndex;
              return (
                <div
                  key={`hero-slide-${story.id}`}
                  className={`absolute inset-0 transition-opacity duration-1000 ease-in-out ${
                    isActive
                      ? 'opacity-100 z-10 pointer-events-auto'
                      : 'opacity-0 z-0 pointer-events-none'
                  }`}
                >
                  <a
                    href={story.linkUrl}
                    target={story.linkUrl.startsWith('http') ? '_blank' : undefined}
                    rel="noopener noreferrer"
                    className="block w-full h-full cursor-pointer relative overflow-hidden"
                    title={`คลิกรูปภาพเพื่ออ่านรายละเอียด: ${story.title}`}
                  >
                    <img
                      src={story.imageUrl}
                      alt={story.title}
                      referrerPolicy="no-referrer"
                      loading="eager"
                      decoding="async"
                      fetchPriority={isActive ? 'high' : 'auto'}
                      className={`w-full h-full object-cover object-center transform-gpu ${
                        isActive ? 'animate-hero-zoom-5pct' : 'scale-100'
                      }`}
                      style={{
                        animationPlayState: isPaused || !isInViewport ? 'paused' : 'running',
                      }}
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.onerror = null;
                        target.src = '/assets/images/sai_digital_network_1791693065277.jpg';
                      }}
                    />

                    {/* Minimal Bottom Edge Scrim for Clean Visual Depth */}
                    <div
                      className={`absolute inset-x-0 bottom-0 h-20 pointer-events-none ${
                        isClean
                          ? 'bg-gradient-to-t from-slate-900/20 to-transparent'
                          : 'bg-gradient-to-t from-[#030d26]/65 to-transparent'
                      }`}
                    />
                  </a>
                </div>
              );
            })}

            {/* Left / Right Navigation Buttons */}
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handlePrev();
              }}
              className="absolute left-2.5 sm:left-4 top-1/2 -translate-y-1/2 z-30 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/60 hover:bg-amber-500/40 border border-amber-400/60 text-amber-300 hover:text-white flex items-center justify-center backdrop-blur-md shadow-lg shadow-black/60 transition-transform active:scale-90 cursor-pointer"
              aria-label="ข่าวก่อนหน้า"
              title="ก่อนหน้า"
            >
              <ChevronLeft className="w-5 h-5 stroke-[2.5]" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleNext();
              }}
              className="absolute right-2.5 sm:right-4 top-1/2 -translate-y-1/2 z-30 w-9 h-9 sm:w-10 sm:h-10 rounded-full bg-black/60 hover:bg-amber-500/40 border border-amber-400/60 text-amber-300 hover:text-white flex items-center justify-center backdrop-blur-md shadow-lg shadow-black/60 transition-transform active:scale-90 cursor-pointer"
              aria-label="ข่าวถัดไป"
              title="ถัดไป"
            >
              <ChevronRight className="w-5 h-5 stroke-[2.5]" />
            </button>

            {/* Badge Overlay (Top Left) */}
            <div className="absolute top-2.5 left-2.5 sm:top-3.5 sm:left-4 flex items-center gap-1.5 z-30 pointer-events-none">
              <span className="px-2.5 py-0.5 rounded-md bg-gradient-to-r from-amber-400 to-yellow-400 text-slate-950 text-[10px] sm:text-xs font-bold tracking-wide shadow-md shadow-amber-500/30 flex items-center gap-1 font-mono">
                <Radio className="w-2.5 h-2.5 sm:w-3 sm:h-3 animate-pulse text-slate-950" />
                <span>{current.badge || 'ข่าวเด่น สตง.'}</span>
              </span>
              <span className="px-2 py-0.5 rounded bg-[#020b1e]/85 border border-amber-400/40 text-amber-300 text-[10px] sm:text-xs font-medium hidden sm:inline">
                {current.category}
              </span>
            </div>

            {/* Share Action Button Floating on Top-Right of Image */}
            <div className="absolute top-2.5 right-2.5 sm:top-3.5 sm:right-4 flex items-center gap-1.5 z-30">
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  setShareStory(current);
                }}
                className="inline-flex items-center justify-center gap-1 px-2.5 sm:px-3 py-1 rounded-xl bg-[#040e2b]/80 hover:bg-amber-500/25 text-amber-200 hover:text-white border border-amber-400/40 text-[10px] sm:text-xs font-semibold transition-all active:scale-95 whitespace-nowrap shadow-md backdrop-blur-md cursor-pointer"
                title="แชร์ข่าวนี้ไปยัง LINE / Facebook / X"
              >
                <Share2 className="w-3 h-3 text-amber-400" />
                <span>แชร์</span>
              </button>
            </div>
          </div>

          {/* Clean Text & Action Bar Directly Below the 16:9 Image */}
          <div
            className={`px-4 sm:px-6 lg:px-10 xl:px-12 py-4 sm:py-5 border-t transition-colors ${
              isClean
                ? 'bg-gradient-to-b from-white via-[#fcf9f2] to-[#f6eedb] border-[#d4af37]/50'
                : 'bg-gradient-to-b from-[#071840] via-[#051231] to-[#030b21] border-amber-400/25'
            }`}
          >
            <div className="max-w-[1920px] mx-auto flex flex-col md:flex-row md:items-center justify-between gap-3 md:gap-6">
              {/* Story Headline */}
              <div className="relative flex-1 min-w-0">
                {validStories.map((story, idx) => {
                  const isActive = idx === currentIndex;
                  return (
                    <div
                      key={`headline-${story.id}`}
                      className={`transition-opacity duration-700 ease-in-out ${
                        isActive
                          ? 'opacity-100 relative'
                          : 'opacity-0 absolute inset-0 pointer-events-none'
                      }`}
                    >
                      <a
                        href={story.linkUrl}
                        target={story.linkUrl.startsWith('http') ? '_blank' : undefined}
                        rel="noopener noreferrer"
                        className="block group/title focus:outline-none"
                        title={`คลิกเพื่ออ่านรายละเอียด: ${story.title}`}
                      >
                        <h2
                          className={`text-base sm:text-lg md:text-xl lg:text-2xl font-extrabold leading-snug transition-colors line-clamp-2 break-words ${
                            isClean
                              ? 'text-slate-900 group-hover/title:text-[#8a5d00]'
                              : 'text-white group-hover/title:text-amber-300'
                          }`}
                        >
                          {story.title}
                        </h2>
                      </a>
                      <div
                        className={`mt-1.5 flex flex-wrap items-center gap-3 text-xs font-medium ${
                          isClean ? 'text-slate-600' : 'text-slate-300'
                        }`}
                      >
                        <span className="inline-flex items-center gap-1">
                          <Calendar className={`w-3.5 h-3.5 ${isClean ? 'text-[#8a5d00]' : 'text-amber-400'}`} />
                          <span>{story.date}</span>
                        </span>
                        <span className={isClean ? 'text-[#8a5d00] font-semibold' : 'text-amber-300/90 font-semibold'}>
                          {story.category}
                        </span>
                      </div>
                    </div>
                  );
                })}
              </div>

              {/* Right Controls: Step Selectors */}
              <div className="flex items-center justify-end gap-3 shrink-0">
                <div className="flex items-center gap-1.5 overflow-x-auto py-0.5 max-w-full">
                  {validStories.map((s, idx) => {
                    const isActive = idx === currentIndex;
                    return (
                      <button
                        key={s.id}
                        onClick={() => {
                          playDigitalSound('click');
                          setCurrentIndex(idx);
                        }}
                        className={`h-1.5 rounded-full transition-all shrink-0 cursor-pointer ${
                          isActive
                            ? isClean
                              ? 'w-7 bg-gradient-to-r from-[#b8860b] to-[#d4af37] shadow-sm'
                              : 'w-7 bg-gradient-to-r from-amber-400 to-yellow-400 shadow-[0_0_8px_rgba(245,158,11,0.7)]'
                            : isClean
                            ? 'w-2 bg-[#d8c79e] hover:bg-[#b8860b]'
                            : 'w-2 bg-slate-600/80 hover:bg-amber-400/60'
                        }`}
                        aria-label={`ไปยังข่าวที่ ${idx + 1}`}
                        title={s.title}
                      />
                    );
                  })}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Share Modal Dialog */}
      <ShareModal
        isOpen={!!shareStory}
        onClose={() => setShareStory(null)}
        item={shareStory}
      />
    </div>
  );
};
