import React, { useState, useEffect, useRef } from 'react';
import { ChevronLeft, ChevronRight, Share2 } from 'lucide-react';
import { HeroStory } from '../types';
import { ShareModal } from './ShareModal';
import { playDigitalSound } from '../utils/audioEffects';

interface HeroCarouselProps {
  stories: HeroStory[];
}

function isInfographicStory(story: HeroStory): boolean {
  const category = story.category || '';
  const badge = story.badge || '';
  const title = story.title || '';
  return /อินโฟกราฟิก|infographic/i.test(`${category} ${badge} ${title}`);
}

export const HeroCarousel: React.FC<HeroCarouselProps> = ({ stories }) => {
  const [currentIndex, setCurrentIndex] = useState(0);
  const [isPaused, setIsPaused] = useState(false);
  const [isInViewport, setIsInViewport] = useState(true);
  const [shareStory, setShareStory] = useState<HeroStory | null>(null);
  const heroContainerRef = useRef<HTMLDivElement>(null);

  const touchStartXRef = useRef<number | null>(null);
  const touchEndXRef = useRef<number | null>(null);

  const INTERVAL_MS = 10000;
  const validStories = stories.slice(0, 10);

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
      className="relative w-full select-none bg-[#171A20]"
      onMouseEnter={() => setIsPaused(true)}
      onMouseLeave={() => setIsPaused(false)}
      onTouchStart={handleTouchStart}
      onTouchMove={handleTouchMove}
      onTouchEnd={handleTouchEnd}
    >
      {/* Full-width edge-to-edge frame: compact standard height (tuned on desktop) */}
      <div className="relative w-full h-[48vh] md:h-[58vh] lg:h-[67vh] min-h-[340px] max-h-[640px] lg:max-h-[740px] overflow-hidden">
        {validStories.map((story, idx) => {
          const isActive = idx === currentIndex;
          const isInfographic = isInfographicStory(story);

          return (
            <div
              key={`hero-slide-${story.id}`}
              aria-hidden={!isActive}
              className={`absolute inset-0 transition-opacity duration-300 ease-in-out ${
                isActive
                  ? 'opacity-100 z-10 pointer-events-auto'
                  : 'opacity-0 z-0 pointer-events-none'
              }`}
            >
              <a
                href={story.linkUrl}
                target={story.linkUrl.startsWith('http') ? '_blank' : undefined}
                rel="noopener noreferrer"
                tabIndex={isActive ? 0 : -1}
                className={`block w-full h-full cursor-pointer relative overflow-hidden ${
                  isInfographic ? 'bg-[var(--surface-alt)]' : 'bg-[#171A20]'
                }`}
                title={`คลิกรูปภาพเพื่ออ่านรายละเอียด: ${story.title}`}
              >
                <img
                  src={story.imageUrl}
                  alt={story.title}
                  referrerPolicy="no-referrer"
                  loading="eager"
                  decoding="async"
                  fetchPriority={isActive ? 'high' : 'auto'}
                  className={`w-full h-full ${
                    isInfographic ? 'object-contain object-center p-2 sm:p-4' : 'object-cover object-center'
                  }`}
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.onerror = null;
                    target.src = '/assets/images/sai_digital_network_1791693065277.jpg';
                  }}
                />

                {/* Dark gradient anchored to the bottom edge so text is crisp and image remains uncovered */}
                <div
                  className="absolute inset-x-0 bottom-0 h-[52%] sm:h-[45%] pointer-events-none"
                  style={{
                    background:
                      'linear-gradient(to top, rgba(0, 0, 0, 0.90) 0%, rgba(0, 0, 0, 0.65) 45%, rgba(0, 0, 0, 0.20) 75%, rgba(0, 0, 0, 0) 100%)',
                  }}
                />
              </a>
            </div>
          );
        })}

        {/* Quiet Prev / Next circular icon buttons */}
        {validStories.length > 1 && (
          <>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handlePrev();
              }}
              className="absolute left-3 sm:left-6 top-1/2 -translate-y-1/2 z-30 w-11 h-11 md:w-10 md:h-10 rounded-full bg-black/45 hover:bg-black/70 text-white flex items-center justify-center transition-colors cursor-pointer"
              aria-label="ข่าวก่อนหน้า"
              title="ก่อนหน้า"
            >
              <ChevronLeft className="w-5 h-5 stroke-[1.5]" />
            </button>

            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                handleNext();
              }}
              className="absolute right-3 sm:right-6 top-1/2 -translate-y-1/2 z-30 w-11 h-11 md:w-10 md:h-10 rounded-full bg-black/45 hover:bg-black/70 text-white flex items-center justify-center transition-colors cursor-pointer"
              aria-label="ข่าวถัดไป"
              title="ถัดไป"
            >
              <ChevronRight className="w-5 h-5 stroke-[1.5]" />
            </button>
          </>
        )}

        {/* Quiet Share button (top-right) */}
        <button
          type="button"
          onClick={(e) => {
            e.stopPropagation();
            setShareStory(current);
          }}
          className="absolute top-4 right-4 sm:top-6 sm:right-6 z-30 inline-flex items-center justify-center gap-1.5 min-h-[44px] md:min-h-[36px] px-3 rounded-[4px] bg-black/45 hover:bg-black/70 text-white text-[13px] font-medium transition-colors cursor-pointer"
          title="แชร์ข่าวนี้ไปยัง LINE / Facebook / X"
          aria-label="แชร์ข่าวนี้"
        >
          <Share2 className="w-4 h-4 stroke-[1.5]" />
          <span>แชร์</span>
        </button>

        {/* Bottom-left white caption overlay + bottom-right pagination dots */}
        <div className="absolute inset-x-0 bottom-0 z-20 pointer-events-none">
          <div className="section-shell pb-3 sm:pb-5 pt-4 flex flex-col sm:flex-row sm:items-end justify-between gap-3">
            <div className="max-w-2xl pointer-events-auto">
              <div className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[11px] sm:text-[12px] font-normal text-white/90 mb-1">
                {current.badge && (
                  <span className="px-2 py-0.5 rounded-[4px] bg-black/45 backdrop-blur-sm border border-white/20">
                    {current.badge}
                  </span>
                )}
                {current.category && <span>{current.category}</span>}
              </div>

              <a
                href={current.linkUrl}
                target={current.linkUrl.startsWith('http') ? '_blank' : undefined}
                rel="noopener noreferrer"
                className="block group focus-visible:outline-2 focus-visible:outline-white rounded"
                title={`คลิกเพื่ออ่านรายละเอียด: ${current.title}`}
              >
                <h1 className="text-[17px] leading-[25px] sm:text-[22px] sm:leading-[31px] md:text-[26px] md:leading-[36px] font-medium text-white group-hover:underline underline-offset-4 break-words [text-shadow:0_2px_10px_rgba(0,0,0,0.95)]">
                  {current.title}
                </h1>
              </a>

              {current.date && (
                <p className="mt-1 text-[11px] sm:text-[12px] leading-[18px] text-white/80 [text-shadow:0_1px_6px_rgba(0,0,0,0.9)]">
                  {current.date}
                </p>
              )}
            </div>

            {validStories.length > 1 && (
              <div
                className="flex items-center gap-2 pointer-events-auto shrink-0 pb-1"
                role="tablist"
                aria-label="เลือกข่าวไฮไลต์"
              >
                {validStories.map((s, idx) => {
                  const isActive = idx === currentIndex;
                  return (
                    <button
                      key={s.id}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => {
                        playDigitalSound('click');
                        setCurrentIndex(idx);
                      }}
                      className={`h-2 rounded-full transition-all cursor-pointer ${
                        isActive ? 'w-6 bg-white' : 'w-2 bg-white/45 hover:bg-white/75'
                      }`}
                      aria-label={`ไปยังข่าวที่ ${idx + 1}`}
                      title={s.title}
                    />
                  );
                })}
              </div>
            )}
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
