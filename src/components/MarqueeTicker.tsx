import React, { useState, useEffect, useRef } from 'react';
import { MarqueeTickerSettings } from '../types';
import { BeaconRippleDot } from './BeaconRippleDot';

interface MarqueeTickerProps {
  settings?: MarqueeTickerSettings;
  className?: string;
}

export const MarqueeTicker: React.FC<MarqueeTickerProps> = ({
  settings,
  className = '',
}) => {
  const [isPaused, setIsPaused] = useState(false);
  const [isInViewport, setIsInViewport] = useState(true);
  const tickerWrapperRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = tickerWrapperRef.current;
    if (!el || typeof IntersectionObserver === 'undefined') return;
    const observer = new IntersectionObserver(
      ([entry]) => setIsInViewport(entry.isIntersecting),
      { threshold: 0 }
    );
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  const isEnabled = settings?.enabled !== false;
  if (!isEnabled) {
    return null;
  }

  const messages = (settings?.messages || []).filter((m) => m.active !== false);
  const activeMessages =
    messages.length > 0
      ? messages
      : [
          {
            id: 'default-1',
            text: 'ศูนย์กลางประชาสัมพันธ์และสื่อสารองค์กร สตง. · SAI THAILAND',
            textColor: '',
            dotColor: '',
            active: true,
          },
        ];

  const direction = settings?.direction || 'right-to-left';
  const speedSeconds = settings?.speedSeconds || 85;
  const pauseOnHover = settings?.pauseOnHover !== false;

  const loopedMessages = [
    ...activeMessages,
    ...activeMessages,
    ...activeMessages,
    ...activeMessages,
  ];

  const isLeftToRight = direction === 'left-to-right';
  const animationClass = isLeftToRight ? 'animate-marquee-track-right' : 'animate-marquee-track-left';

  return (
    <div ref={tickerWrapperRef} className={`w-full ${className}`}>
      <div
        className="relative w-full h-10 bg-[var(--surface-alt)] border-b border-[var(--border-default)] overflow-hidden flex items-center"
        onMouseEnter={() => pauseOnHover && setIsPaused(true)}
        onMouseLeave={() => pauseOnHover && setIsPaused(false)}
        onFocusCapture={() => pauseOnHover && setIsPaused(true)}
        onBlurCapture={() => pauseOnHover && setIsPaused(false)}
      >
        {settings?.prefixLabel && (
          <div className="hidden sm:flex items-center px-4 h-full bg-[var(--surface-alt)] border-r border-[var(--border-default)] text-[13px] font-medium text-[var(--ink-heading)] shrink-0 z-20">
            <span>{settings.prefixLabel}</span>
          </div>
        )}

        <div className="absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-[var(--surface-alt)] to-transparent pointer-events-none z-10" />
        <div className="absolute right-0 top-0 bottom-0 w-8 bg-gradient-to-l from-[var(--surface-alt)] to-transparent pointer-events-none z-10" />

        <div className="w-full overflow-hidden flex items-center">
          <div
            className={`flex items-center whitespace-nowrap gap-10 px-4 transform-gpu ${animationClass} ${
              isPaused || !isInViewport ? 'pause-animation' : ''
            }`}
            style={{
              animationDuration: `${speedSeconds}s`,
            }}
          >
            {loopedMessages.map((item, idx) => {
              const content = (
                <span className="inline-flex items-center gap-2.5 shrink-0 text-[14px] font-normal text-[var(--ink-body)]">
                  <BeaconRippleDot size="sm" />
                  <span>{item.text}</span>
                </span>
              );

              if (item.linkUrl) {
                return (
                  <a
                    key={`ticker-${item.id}-${idx}`}
                    href={item.linkUrl}
                    target={item.linkUrl.startsWith('http') ? '_blank' : undefined}
                    rel="noopener noreferrer"
                    className="hover:text-[var(--ink-heading)] hover:underline underline-offset-4 transition-colors focus-visible:outline-2 focus-visible:outline-[var(--accent-blue)] rounded-sm"
                    title={`คลิกเปิด: ${item.text}`}
                  >
                    {content}
                  </a>
                );
              }

              return <div key={`ticker-${item.id}-${idx}`}>{content}</div>;
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
