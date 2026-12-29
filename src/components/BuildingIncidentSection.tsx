import React, { useState, useRef, useEffect } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronUp,
  Maximize2,
  Calendar,
  Clock,
  Share2,
  X,
  ExternalLink,
  FileText,
  Activity,
  HeartHandshake,
  Scale,
  Lightbulb,
  Building2,
  Handshake,
  Target,
  Users,
  Shield,
  AlertTriangle,
} from 'lucide-react';
import { IncidentMilestone } from '../types';
import { playDigitalSound } from '../utils/audioEffects';
import { ShareModal } from './ShareModal';

interface BuildingIncidentSectionProps {
  timeline: IncidentMilestone[];
  onAskAiAboutIncident: () => void;
}

export const BuildingIncidentSection: React.FC<BuildingIncidentSectionProps> = ({
  timeline,
}) => {
  const [activeIndex, setActiveIndex] = useState(() => Math.max(0, timeline.length - 1));
  const [isCardModalOpen, setIsCardModalOpen] = useState(false);
  const [showImageLightbox, setShowImageLightbox] = useState(false);
  const [shareMilestone, setShareMilestone] = useState<IncidentMilestone | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const hasUserInteractedRef = useRef(false);
  const [canScrollLeft, setCanScrollLeft] = useState(false);
  const [canScrollRight, setCanScrollRight] = useState(false);
  const [expandedMobileMilestones, setExpandedMobileMilestones] = useState<Record<string, boolean>>({});

  const toggleMobileMilestone = (id: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    playDigitalSound('click');
    setExpandedMobileMilestones((prev) => ({
      ...prev,
      [id]: !prev[id],
    }));
  };

  const handleToggleAllMobileMilestones = () => {
    playDigitalSound('click');
    const allExpanded = timeline.length > 0 && timeline.every((item) => expandedMobileMilestones[item.id]);
    if (allExpanded) {
      setExpandedMobileMilestones({});
    } else {
      const next: Record<string, boolean> = {};
      timeline.forEach((item) => {
        next[item.id] = true;
      });
      setExpandedMobileMilestones(next);
    }
  };

  const updateScrollEdges = () => {
    const container = scrollContainerRef.current;
    if (!container) return;
    setCanScrollLeft(container.scrollLeft > 12);
    setCanScrollRight(container.scrollLeft + container.clientWidth < container.scrollWidth - 12);
  };

  const computeTrackingDays = () => {
    // นับตั้งแต่วันที่ 28 มี.ค. 2568 (2025-03-28) ตามเวลาไทย (UTC+7)
    const startUtcMidnight = Date.UTC(2025, 2, 28);
    const nowBangkokMs = Date.now() + 7 * 60 * 60 * 1000;
    const nowBkk = new Date(nowBangkokMs);
    const todayBkkMidnight = Date.UTC(
      nowBkk.getUTCFullYear(),
      nowBkk.getUTCMonth(),
      nowBkk.getUTCDate()
    );
    const diffDays = Math.floor((todayBkkMidnight - startUtcMidnight) / (1000 * 60 * 60 * 24));
    return Math.max(601, diffDays);
  };

  const [trackingDaysCount, setTrackingDaysCount] = useState<number>(computeTrackingDays);

  useEffect(() => {
    const intervalId = window.setInterval(() => {
      setTrackingDaysCount(computeTrackingDays());
    }, 60 * 60 * 1000);
    return () => window.clearInterval(intervalId);
  }, []);

  // Fallback safe item
  const currentItem: IncidentMilestone =
    timeline[activeIndex] ||
    timeline[0] || {
      id: 'default-tl',
      date: 'ปัจจุบัน (ตุลาคม 2569)',
      time: 'ล่าสุด',
      phase: 'รายงานสถานการณ์ฉุกเฉิน',
      title: 'ข้อมูลกำลังปรับปรุงตามรอบรายงาน วสท.',
      description: 'วิศวกรผู้เชี่ยวชาญเข้าตรวจสอบพื้นที่ต่อเนื่อง',
      status: 'ดำเนินการ',
      imageUrl: '/src/assets/images/sai_building_inspection_1791689807795.jpg',
      technicalDetails: 'ระบบเซนเซอร์วัดการขยับตัว 0.00 มม.',
      colorAccent: 'orange',
    };

  // On initial load (and before user interaction), keep Timeline focused & scrolled horizontally to the latest block
  useEffect(() => {
    if (timeline.length === 0) return;

    if (!hasUserInteractedRef.current) {
      const latestIndex = timeline.length - 1;
      setActiveIndex(latestIndex);

      const scrollToLatestBlock = () => {
        const container = scrollContainerRef.current;
        if (!container || hasUserInteractedRef.current) return;
        if (container.scrollWidth > container.clientWidth) {
          container.scrollLeft = container.scrollWidth - container.clientWidth;
        }
        updateScrollEdges();
      };

      scrollToLatestBlock();
      const rafId = window.requestAnimationFrame(scrollToLatestBlock);
      const timerId = window.setTimeout(scrollToLatestBlock, 120);
      return () => {
        window.cancelAnimationFrame(rafId);
        window.clearTimeout(timerId);
      };
    }
    updateScrollEdges();
  }, [timeline.length]);

  useEffect(() => {
    const onResize = () => updateScrollEdges();
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  // Horizontally center the active timeline node inside the track ONLY after user interaction
  useEffect(() => {
    if (!hasUserInteractedRef.current) return;
    const container = scrollContainerRef.current;
    if (!container) return;
    const activeElement = container.querySelector(
      `[data-node-index="${activeIndex}"]`
    ) as HTMLElement | null;
    if (activeElement) {
      const containerRect = container.getBoundingClientRect();
      const elemRect = activeElement.getBoundingClientRect();
      const targetLeft =
        container.scrollLeft +
        (elemRect.left - containerRect.left) -
        container.clientWidth / 2 +
        elemRect.width / 2;
      container.scrollTo({
        left: Math.max(0, targetLeft),
        behavior: 'smooth',
      });
    }
  }, [activeIndex]);

  const handlePrev = () => {
    hasUserInteractedRef.current = true;
    playDigitalSound('click');
    setActiveIndex((prev) => (prev > 0 ? prev - 1 : timeline.length - 1));
  };

  const handleNext = () => {
    hasUserInteractedRef.current = true;
    playDigitalSound('click');
    setActiveIndex((prev) => (prev < timeline.length - 1 ? prev + 1 : 0));
  };

  const handleSelectNode = (idx: number, openModal: boolean = true) => {
    hasUserInteractedRef.current = true;
    playDigitalSound('radar');
    setActiveIndex(idx);
    if (openModal) {
      setIsCardModalOpen(true);
    }
  };

  const handleScrollTimelineTrack = (direction: 'left' | 'right') => {
    hasUserInteractedRef.current = true;
    playDigitalSound('click');
    const container = scrollContainerRef.current;
    if (!container) return;
    const step = Math.max(360, Math.round(container.clientWidth * 0.65));
    container.scrollBy({
      left: direction === 'left' ? -step : step,
      behavior: 'smooth',
    });
  };

  const handleJumpToEdge = (edge: 'start' | 'latest') => {
    hasUserInteractedRef.current = true;
    playDigitalSound('radar');
    const container = scrollContainerRef.current;
    if (edge === 'start') {
      setActiveIndex(0);
      container?.scrollTo({ left: 0, behavior: 'smooth' });
    } else {
      const latestIdx = Math.max(0, timeline.length - 1);
      setActiveIndex(latestIdx);
      if (container) {
        container.scrollTo({
          left: Math.max(0, container.scrollWidth - container.clientWidth),
          behavior: 'smooth',
        });
      }
    }
  };

  const getStatusDotColor = (status: string) => {
    if (status.includes('เรียบร้อย') || status.includes('แล้ว') || status.includes('ปลอดภัย')) {
      return 'bg-[#12B76A]';
    }
    if (status.includes('วิเคราะห์') || status.includes('ตรวจสอบ') || status.includes('ดำเนินการ')) {
      return 'bg-[#F59E0B]';
    }
    return 'bg-[#DC2626]';
  };

  const getBlockYearLabel = (item: IncidentMilestone, idx: number) => {
    if (item.shortTitle && /^\d{4}/.test(item.shortTitle)) {
      return item.shortTitle.split(' ')[0];
    }
    const yearMatch = item.date.match(/25\d{2}|20\d{2}/);
    if (yearMatch) {
      return yearMatch[0];
    }
    return `PHASE 0${idx + 1}`;
  };

  const formatChevronDateParts = (item: IncidentMilestone, idx: number) => {
    const cleanDate = (item.date || '').replace(/^ณ\s+/, '').trim();
    const matchWithYear = cleanDate.match(/^(.*?)\s+(25\d{2}|20\d{2})$/);
    if (matchWithYear) {
      const dayMonthRaw = matchWithYear[1].replace(/[()]/g, '').trim();
      return {
        dayMonth: dayMonthRaw || cleanDate,
        year: matchWithYear[2],
      };
    }
    const yearOnly = getBlockYearLabel(item, idx);
    return {
      dayMonth: cleanDate || yearOnly,
      year: '',
    };
  };

  const getBlockColorTheme = (accent?: string, idx: number = 0) => {
    const palette = ['orange', 'amber', 'rose', 'teal', 'cyan', 'emerald', 'purple'];
    const key = accent && palette.includes(accent) ? accent : palette[idx % palette.length];
    switch (key) {
      case 'amber':
        return {
          bg: 'bg-[#B7791F]',
          text: 'text-[#975A16] dark:text-[#F6C86E]',
          border: 'border-[#E6CFA3] dark:border-[#6B4F1D]',
          lineColor: '#B7791F',
        };
      case 'teal':
        return {
          bg: 'bg-[#1D7A74]',
          text: 'text-[#155E5A] dark:text-[#6EE7DF]',
          border: 'border-[#A7DAD7] dark:border-[#1E4F4C]',
          lineColor: '#1D7A74',
        };
      case 'cyan':
        return {
          bg: 'bg-[#1E6A9E]',
          text: 'text-[#1A527A] dark:text-[#7CC4F5]',
          border: 'border-[#B2D4EC] dark:border-[#1E4766]',
          lineColor: '#1E6A9E',
        };
      case 'emerald':
        return {
          bg: 'bg-[#1E7A56]',
          text: 'text-[#165E42] dark:text-[#6EE7B7]',
          border: 'border-[#A9DBC6] dark:border-[#1C4D3A]',
          lineColor: '#1E7A56',
        };
      case 'rose':
        return {
          bg: 'bg-[#B83232]',
          text: 'text-[#922424] dark:text-[#FCA5A5]',
          border: 'border-[#EBC0C0] dark:border-[#5C2626]',
          lineColor: '#B83232',
        };
      case 'purple':
        return {
          bg: 'bg-[#4C4B94]',
          text: 'text-[#3D3C7A] dark:text-[#C4C3F5]',
          border: 'border-[#C6C5E6] dark:border-[#3A396B]',
          lineColor: '#4C4B94',
        };
      default:
        return {
          bg: 'bg-[#C05621]',
          text: 'text-[#9C4221] dark:text-[#FDBA8C]',
          border: 'border-[#ECC6B0] dark:border-[#5E3119]',
          lineColor: '#C05621',
        };
    }
  };

  const renderMilestoneIcon = (iconName?: string, className: string = 'w-4 h-4') => {
    switch (iconName) {
      case 'lightbulb':
        return <Lightbulb className={className} />;
      case 'building':
        return <Building2 className={className} />;
      case 'handshake':
        return <Handshake className={className} />;
      case 'target':
        return <Target className={className} />;
      case 'users':
        return <Users className={className} />;
      case 'shield':
        return <Shield className={className} />;
      case 'alert':
        return <AlertTriangle className={className} />;
      default:
        return <Activity className={className} />;
    }
  };

  return (
    <section
      id="incident-timeline"
      className="relative w-full py-14 md:py-24 scroll-mt-14 bg-[var(--surface-alt)] border-t-[4px] border-t-[#C5A059] dark:border-t-[#D4B46A] border-b border-[var(--border-default)] shadow-[inset_0_1px_0_rgba(245,228,184,0.8),inset_0_6px_18px_-10px_rgba(184,144,62,0.35)] text-[var(--text-body)] overflow-hidden"
    >
      {/* Lightweight background city skyline overlay */}
      <div
        className="absolute inset-0 pointer-events-none opacity-22 dark:opacity-15 bg-repeat-x bg-bottom"
        style={{
          backgroundImage: 'url("/assets/images/timeline_bg_city.png")',
          backgroundSize: 'auto 220px',
        }}
      />
      <div className="relative z-10 w-full max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-12">
        {/* Section Heading */}
        <div className="mb-10 md:mb-12">
          <div className="inline-flex items-center gap-2 px-3 py-1 rounded-[4px] bg-white dark:bg-[#171A20] border border-[#D4B46A] shadow-[0_2px_8px_rgba(15,23,42,0.08)] mb-4">
            <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626] shrink-0 shadow-[0_0_6px_rgba(220,38,38,0.45)]" aria-hidden="true" />
            <span className="text-[14px] font-medium text-[#1F242D] dark:text-[#F1F5F9] [text-shadow:0_1px_2px_rgba(15,23,42,0.08)]">
              ติดตามสถานการณ์อย่างเป็นทางการ
            </span>
          </div>
          <h2 className="text-[26px] leading-[38px] md:text-[32px] md:leading-[44px] lg:text-[clamp(26px,2.6vw,38px)] lg:leading-[1.38] lg:whitespace-nowrap font-semibold text-[#0F172A] dark:text-white [text-shadow:0_2px_4px_rgba(15,23,42,0.22),0_6px_16px_rgba(15,23,42,0.12)] dark:[text-shadow:0_2px_8px_rgba(0,0,0,0.8),0_6px_18px_rgba(0,0,0,0.5)]">
            ศูนย์ข้อมูลสถานการณ์ เหตุการณ์อาคาร สตง. ทรุดตัวจากแผ่นดินไหว
          </h2>
          <div className="mt-4 h-[3px] w-24 rounded-full bg-gradient-to-r from-[#B8903E] via-[#D4B46A] to-transparent" aria-hidden="true" />
        </div>

        {/* 4 Key Statistics — restrained, color-coded Dashboard KPI cards (2 columns on mobile, 50% compact size) */}
        <div className="grid grid-cols-2 sm:grid-cols-2 lg:grid-cols-4 gap-2.5 sm:gap-4 md:gap-5 mb-8 sm:mb-12 md:mb-16">
          {/* Stat 1 — Blue (Duration) */}
          <div className="relative flex flex-col justify-between rounded-[6px] sm:rounded-[8px] border border-[#DCE5F9] dark:border-[#24324D] bg-[#F4F7FE] dark:bg-[#101726] p-2.5 sm:p-5 shadow-[0_2px_8px_rgba(15,23,42,0.05)] sm:shadow-[0_4px_14px_rgba(15,23,42,0.06)] hover:shadow-[0_8px_22px_rgba(15,23,42,0.10)] transition-shadow duration-200 overflow-hidden">
            <span className="absolute top-0 left-0 right-0 h-[2px] sm:h-[3px] bg-[#3E6AE1]" aria-hidden="true" />
            <div>
              <div className="flex items-center justify-between gap-1.5 sm:gap-2 mb-1.5 sm:mb-3">
                <span className="text-[11px] sm:text-[14px] font-medium text-[#2E467A] dark:text-[#BFD1FA] truncate">
                  ระยะเวลาติดตาม
                </span>
                <span className="w-5 h-5 sm:w-8 sm:h-8 rounded-[4px] sm:rounded-[6px] bg-[#E5ECFC] dark:bg-[#1C2A47] text-[#3E6AE1] dark:text-[#7DA2F5] flex items-center justify-center shrink-0">
                  <Clock className="w-3 h-3 sm:w-4 sm:h-4" strokeWidth={1.75} />
                </span>
              </div>
              <div className="flex items-baseline gap-1 sm:gap-2 flex-wrap">
                <span className="text-[20px] sm:text-[36px] md:text-[42px] leading-none font-medium text-[#1E3A8A] dark:text-[#93B4FA] tabular-nums">
                  {trackingDaysCount.toLocaleString('en-US')}
                </span>
                <span className="text-[10px] sm:text-[15px] font-medium text-[#475569] dark:text-[#94A3B8]">วัน</span>
              </div>
            </div>
            <p className="text-[10px] leading-[14px] sm:text-[13px] sm:leading-[20px] text-[#52607A] dark:text-[#9AA8C2] mt-1.5 pt-1.5 sm:mt-3 sm:pt-3 border-t border-[#DCE5F9] dark:border-[#24324D] line-clamp-2">
              นับตั้งแต่เหตุ 28 มี.ค. 2568 (คำนวณอัตโนมัติทุกวัน)
            </p>
          </div>

          {/* Stat 2 — Emerald (Compensation & Relief) */}
          <div className="relative flex flex-col justify-between rounded-[6px] sm:rounded-[8px] border border-[#D4EAE0] dark:border-[#1E3A30] bg-[#F2FAF6] dark:bg-[#0D1D18] p-2.5 sm:p-5 shadow-[0_2px_8px_rgba(15,23,42,0.05)] sm:shadow-[0_4px_14px_rgba(15,23,42,0.06)] hover:shadow-[0_8px_22px_rgba(15,23,42,0.10)] transition-shadow duration-200 overflow-hidden">
            <span className="absolute top-0 left-0 right-0 h-[2px] sm:h-[3px] bg-[#0F9D6E]" aria-hidden="true" />
            <div>
              <div className="flex items-center justify-between gap-1.5 sm:gap-2 mb-1.5 sm:mb-3">
                <span className="text-[11px] sm:text-[14px] font-medium text-[#1E5C46] dark:text-[#A7E6CE] truncate">
                  เงินเยียวยาและช่วยเหลือ
                </span>
                <span className="w-5 h-5 sm:w-8 sm:h-8 rounded-[4px] sm:rounded-[6px] bg-[#DDF2E8] dark:bg-[#163329] text-[#0F9D6E] dark:text-[#5CD3A8] flex items-center justify-center shrink-0">
                  <HeartHandshake className="w-3 h-3 sm:w-4 sm:h-4" strokeWidth={1.75} />
                </span>
              </div>
              <div className="flex items-baseline gap-1 sm:gap-2 flex-wrap">
                <span className="text-[20px] sm:text-[36px] md:text-[42px] leading-none font-medium text-[#0B7351] dark:text-[#6EE7B7] tabular-nums">
                  242.66
                </span>
                <span className="text-[10px] sm:text-[15px] font-medium text-[#475569] dark:text-[#94A3B8]">ล้านบาท</span>
              </div>
            </div>
            <p className="text-[10px] leading-[14px] sm:text-[13px] sm:leading-[20px] text-[#4C665B] dark:text-[#93B5A6] mt-1.5 pt-1.5 sm:mt-3 sm:pt-3 border-t border-[#D4EAE0] dark:border-[#1E3A30] line-clamp-2">
              ยอดรวมเบื้องต้น ณ 15 ต.ค. 2569
            </p>
          </div>

          {/* Stat 3 — Amber (Defendants) */}
          <div className="relative flex flex-col justify-between rounded-[6px] sm:rounded-[8px] border border-[#EDE0C4] dark:border-[#3D311B] bg-[#FCF8F0] dark:bg-[#1E180F] p-2.5 sm:p-5 shadow-[0_2px_8px_rgba(15,23,42,0.05)] sm:shadow-[0_4px_14px_rgba(15,23,42,0.06)] hover:shadow-[0_8px_22px_rgba(15,23,42,0.10)] transition-shadow duration-200 overflow-hidden">
            <span className="absolute top-0 left-0 right-0 h-[2px] sm:h-[3px] bg-[#C9820C]" aria-hidden="true" />
            <div>
              <div className="flex items-center justify-between gap-1.5 sm:gap-2 mb-1.5 sm:mb-3">
                <span className="text-[11px] sm:text-[14px] font-medium text-[#7A5110] dark:text-[#F5D693] truncate">
                  ผู้ถูกฟ้องคดีอาญา
                </span>
                <span className="w-5 h-5 sm:w-8 sm:h-8 rounded-[4px] sm:rounded-[6px] bg-[#F5E9CE] dark:bg-[#332714] text-[#B87308] dark:text-[#F5BC52] flex items-center justify-center shrink-0">
                  <Scale className="w-3 h-3 sm:w-4 sm:h-4" strokeWidth={1.75} />
                </span>
              </div>
              <div className="flex items-baseline gap-1 sm:gap-2 flex-wrap">
                <span className="text-[20px] sm:text-[36px] md:text-[42px] leading-none font-medium text-[#9A5D06] dark:text-[#FCD34D] tabular-nums">
                  23
                </span>
                <span className="text-[10px] sm:text-[15px] font-medium text-[#475569] dark:text-[#94A3B8]">ราย</span>
              </div>
            </div>
            <p className="text-[10px] leading-[14px] sm:text-[13px] sm:leading-[20px] text-[#6E5C3E] dark:text-[#B8A789] mt-1.5 pt-1.5 sm:mt-3 sm:pt-3 border-t border-[#EDE0C4] dark:border-[#3D311B] line-clamp-2">
              ศาลอาญารับฟ้องแล้ว อยู่ระหว่างสืบพยาน
            </p>
          </div>

          {/* Stat 4 — Slate Rose (Tracked Cases) */}
          <div className="relative flex flex-col justify-between rounded-[6px] sm:rounded-[8px] border border-[#EED8D8] dark:border-[#3F2326] bg-[#FCF4F4] dark:bg-[#201314] p-2.5 sm:p-5 shadow-[0_2px_8px_rgba(15,23,42,0.05)] sm:shadow-[0_4px_14px_rgba(15,23,42,0.06)] hover:shadow-[0_8px_22px_rgba(15,23,42,0.10)] transition-shadow duration-200 overflow-hidden">
            <span className="absolute top-0 left-0 right-0 h-[2px] sm:h-[3px] bg-[#C23B3B]" aria-hidden="true" />
            <div>
              <div className="flex items-center justify-between gap-1.5 sm:gap-2 mb-1.5 sm:mb-3">
                <span className="text-[11px] sm:text-[14px] font-medium text-[#7A2A2A] dark:text-[#F5B8B8] truncate">
                  คดีที่ติดตาม
                </span>
                <span className="w-5 h-5 sm:w-8 sm:h-8 rounded-[4px] sm:rounded-[6px] bg-[#F5DFDF] dark:bg-[#351B1E] text-[#B83232] dark:text-[#F07C7C] flex items-center justify-center shrink-0">
                  <FileText className="w-3 h-3 sm:w-4 sm:h-4" strokeWidth={1.75} />
                </span>
              </div>
              <div className="flex items-baseline gap-1 sm:gap-2 flex-wrap">
                <span className="text-[20px] sm:text-[36px] md:text-[42px] leading-none font-medium text-[#9B2222] dark:text-[#FCA5A5] tabular-nums">
                  3
                </span>
                <span className="text-[10px] sm:text-[15px] font-medium text-[#475569] dark:text-[#94A3B8]">คดี</span>
              </div>
            </div>
            <p className="text-[10px] leading-[14px] sm:text-[13px] sm:leading-[20px] text-[#6E4B4B] dark:text-[#C29B9B] mt-1.5 pt-1.5 sm:mt-3 sm:pt-3 border-t border-[#EED8D8] dark:border-[#3F2326] line-clamp-2">
              อาญา / นอมินี (ศาลชั้นต้นพิพากษาแล้ว) / ป.ป.ช. (ไต่สวน)
            </p>
          </div>
        </div>

        {/* Timeline Sub-header & Navigation Controls */}
        <div className="space-y-4 mb-6">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-4">
            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-3">
                <h3 className="text-[20px] leading-[30px] md:text-[24px] md:leading-[34px] font-medium text-[var(--text-heading)]">
                  Timeline เหตุการณ์อาคาร สตง. แห่งใหม่ ทรุดตัวจากเหตุแผ่นดินไหว
                </h3>
                <span className="text-[13px] font-medium text-[var(--text-secondary)] tabular-nums">
                  {timeline.length} MILESTONES
                </span>
              </div>
              <p className="hidden sm:block text-[14px] leading-[22px] text-[var(--text-secondary)]">
                แสดงเหตุการณ์ล่าสุดอยู่ด้านขวาสุด — กรุณาเลื่อนแถบ Timeline ไปทางซ้าย (หรือกดปุ่ม &ldquo;เลื่อนดูย้อนหลัง&rdquo;) เพื่อดูเหตุการณ์ในช่วงวันเดือนปีอื่นครบทั้ง {timeline.length} ช่วง · คลิกที่บล็อกวันที่เพื่อเปิดอ่านฉบับเต็ม
              </p>
            </div>

            {/* Desktop Quick Scroll Navigation Buttons */}
            <div className="hidden sm:flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => handleJumpToEdge('start')}
                className="btn-secondary !px-3.5 !h-[40px] !text-[14px]"
                title="เลื่อนไปยังจุดเริ่มต้นเหตุการณ์"
              >
                « ช่วงเริ่มต้น
              </button>
              <button
                type="button"
                onClick={() => handleScrollTimelineTrack('left')}
                disabled={!canScrollLeft}
                className="btn-secondary !px-3.5 !h-[40px] !text-[14px] disabled:opacity-40 disabled:cursor-not-allowed"
                title="เลื่อนดูช่วงเหตุการณ์ก่อนหน้า"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>เลื่อนดูย้อนหลัง</span>
              </button>
              <button
                type="button"
                onClick={() => handleScrollTimelineTrack('right')}
                disabled={!canScrollRight}
                className="btn-secondary !px-3.5 !h-[40px] !text-[14px] disabled:opacity-40 disabled:cursor-not-allowed"
                title="เลื่อนไปช่วงถัดไป"
              >
                <span>ถัดไป</span>
                <ChevronRight className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => handleJumpToEdge('latest')}
                className="btn-secondary !px-3.5 !h-[40px] !text-[14px]"
                title="เลื่อนกลับมาที่ช่วงเหตุการณ์ล่าสุด"
              >
                ล่าสุด »
              </button>
            </div>
          </div>
        </div>

        {/* Horizontal Connected Chevron Block Timeline (Desktop & Tablet) */}
        <div className="hidden sm:block relative">
          {canScrollLeft && (
            <button
              type="button"
              onClick={() => handleScrollTimelineTrack('left')}
              className="absolute left-0 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-[var(--surface-bg)] border border-[var(--border-default)] shadow-[0_4px_14px_rgba(15,23,42,0.14)] text-[var(--text-heading)] hover:bg-[var(--surface-alt)] flex items-center justify-center transition-colors cursor-pointer"
              title="เลื่อนซ้ายเพื่อดูเหตุการณ์ช่วงก่อนหน้า"
              aria-label="เลื่อนซ้ายเพื่อดูเหตุการณ์ช่วงก่อนหน้า"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>
          )}

          {canScrollRight && (
            <button
              type="button"
              onClick={() => handleScrollTimelineTrack('right')}
              className="absolute right-0 top-1/2 -translate-y-1/2 z-30 w-10 h-10 rounded-full bg-[var(--surface-bg)] border border-[var(--border-default)] shadow-[0_4px_14px_rgba(15,23,42,0.14)] text-[var(--text-heading)] hover:bg-[var(--surface-alt)] flex items-center justify-center transition-colors cursor-pointer"
              title="เลื่อนขวาเพื่อดูเหตุการณ์ถัดไป"
              aria-label="เลื่อนขวาเพื่อดูเหตุการณ์ถัดไป"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          )}

          <div
            ref={scrollContainerRef}
            onScroll={updateScrollEdges}
            onPointerDown={() => {
              hasUserInteractedRef.current = true;
            }}
            onWheel={(e) => {
              if (Math.abs(e.deltaX) > Math.abs(e.deltaY)) {
                hasUserInteractedRef.current = true;
              }
            }}
            onTouchStart={() => {
              hasUserInteractedRef.current = true;
            }}
            className="overflow-x-auto overflow-y-hidden overscroll-y-auto touch-auto py-4 px-6"
          >
            <div
              className="relative flex items-center justify-start min-w-max py-12"
              style={{ minHeight: '500px' }}
            >
              {/* START TAG */}
              <div className="flex items-center shrink-0 mr-2 z-10">
                <div className="px-3 py-1.5 rounded-l-[8px] border-y border-l border-[var(--border-default)] bg-[var(--surface-bg)] text-[13px] font-medium tracking-wider text-[var(--text-heading)] shadow-[0_2px_6px_rgba(15,23,42,0.06)]">
                  START
                </div>
                <div className="w-5 h-[2px] bg-[var(--border-default)]" aria-hidden="true" />
              </div>

              {/* Interlocking Chevron Ribbon Blocks */}
              <div className="flex items-center shrink-0 -space-x-2">
                {timeline.map((item, idx) => {
                  const isActive = idx === activeIndex;
                  const blockTheme = getBlockColorTheme(item.colorAccent, idx);
                  const dateParts = formatChevronDateParts(item, idx);
                  const yearLabel = getBlockYearLabel(item, idx);
                  const isTopBranch = idx % 2 !== 0;
                  const isFirst = idx === 0;
                  const isLast = idx === timeline.length - 1;

                  let chevronClass = 'timeline-chevron-middle';
                  if (timeline.length === 1) {
                    chevronClass = 'timeline-chevron-single rounded-[8px]';
                  } else if (isFirst) {
                    chevronClass = 'timeline-chevron-first rounded-l-[8px]';
                  } else if (isLast) {
                    chevronClass = 'timeline-chevron-last rounded-r-[8px]';
                  }

                  return (
                    <div
                      key={item.id}
                      data-node-index={idx}
                      className="relative flex flex-col items-center justify-center shrink-0 z-10 select-none group"
                      style={{ width: '215px' }}
                    >
                      {/* TOP BRANCH */}
                      {isTopBranch ? (
                        <div
                          onClick={() => handleSelectNode(idx, true)}
                          className={`absolute bottom-[calc(50%+36px)] flex flex-col items-center text-center cursor-pointer transition-transform duration-200 group-hover:-translate-y-1.5 ${
                            isActive ? 'scale-[1.03]' : 'opacity-95 hover:opacity-100'
                          }`}
                          style={{ width: '196px' }}
                          title={`คลิกเปิดการ์ด: ${item.title}`}
                        >
                          {/* Circular Icon Hub */}
                          <div
                            className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-200 mb-2 border shadow-[0_3px_10px_rgba(15,23,42,0.08)] ${
                              isActive
                                ? `${blockTheme.bg} text-white border-white ring-2 ring-[var(--accent-blue)]/40`
                                : 'bg-[var(--surface-bg)] text-[var(--text-heading)] border-[var(--border-default)] group-hover:border-[var(--text-secondary)]'
                            }`}
                          >
                            {renderMilestoneIcon(item.icon, 'w-[18px] h-[18px]')}
                          </div>

                          {/* Date Badge */}
                          <div
                            className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-[6px] border bg-[var(--surface-bg)] shadow-[0_2px_6px_rgba(15,23,42,0.05)] mb-1.5 ${blockTheme.border}`}
                          >
                            <Calendar className={`w-3.5 h-3.5 shrink-0 ${blockTheme.text}`} />
                            <span className={`text-[13px] font-medium leading-none tabular-nums ${blockTheme.text}`}>
                              {item.date}
                            </span>
                          </div>

                          {/* Title */}
                          <h4 className="text-[14px] leading-[22px] font-medium text-[var(--text-heading)] line-clamp-2 px-1">
                            {item.title}
                          </h4>

                          {/* Description */}
                          <p className="text-[13px] leading-[19px] text-[var(--text-secondary)] line-clamp-2 mt-1 px-1">
                            {item.description}
                          </p>

                          {/* Click Hint */}
                          <span className="text-[13px] font-medium text-[var(--accent-blue)] mt-1">
                            แตะเปิดการ์ด ↗
                          </span>

                          {/* Connector Line */}
                          <div
                            className="w-[2px] h-6 mt-2 transition-colors"
                            style={{
                              backgroundColor: isActive ? blockTheme.lineColor : 'var(--border-default)',
                            }}
                          />
                        </div>
                      ) : null}

                      {/* CENTER INTERLOCKING CHEVRON BLOCK */}
                      <button
                        type="button"
                        onClick={() => handleSelectNode(idx, true)}
                        className={`relative w-full h-16 ${chevronClass} ${blockTheme.bg} flex flex-col items-center justify-center px-5 transition-all duration-200 cursor-pointer active:scale-[0.98] hover:brightness-105 ${
                          isActive ? 'z-30 scale-[1.04] brightness-105' : 'z-10'
                        }`}
                        style={{
                          filter: isActive
                            ? 'drop-shadow(0 8px 16px rgba(15, 23, 42, 0.24))'
                            : 'drop-shadow(0 4px 8px rgba(15, 23, 42, 0.14))',
                        }}
                        title={`คลิกเปิดการ์ดข้อมูล ${item.date || yearLabel}: ${item.title}`}
                      >
                        <span className="max-w-full truncate text-[15px] font-medium text-white leading-tight">
                          {dateParts.dayMonth}
                        </span>
                        {dateParts.year && (
                          <span className="mt-0.5 px-2 py-0.5 rounded-full bg-black/20 text-[13px] font-medium text-white/95 tabular-nums leading-none">
                            {dateParts.year}
                          </span>
                        )}
                        <div className="absolute top-0 left-0 right-0 h-[1px] bg-white/35 pointer-events-none" />
                        {isActive && (
                          <div className="absolute bottom-1 left-1/2 -translate-x-1/2 w-1.5 h-1.5 rounded-full bg-white" />
                        )}
                      </button>

                      {/* BOTTOM BRANCH */}
                      {!isTopBranch ? (
                        <div
                          onClick={() => handleSelectNode(idx, true)}
                          className={`absolute top-[calc(50%+36px)] flex flex-col items-center text-center cursor-pointer transition-transform duration-200 group-hover:translate-y-1.5 ${
                            isActive ? 'scale-[1.03]' : 'opacity-95 hover:opacity-100'
                          }`}
                          style={{ width: '196px' }}
                          title={`คลิกเปิดการ์ด: ${item.title}`}
                        >
                          {/* Connector Line */}
                          <div
                            className="w-[2px] h-6 mb-2 transition-colors"
                            style={{
                              backgroundColor: isActive ? blockTheme.lineColor : 'var(--border-default)',
                            }}
                          />

                          {/* Circular Icon Hub */}
                          <div
                            className={`w-10 h-10 rounded-full flex items-center justify-center transition-all duration-200 mb-2 border shadow-[0_3px_10px_rgba(15,23,42,0.08)] ${
                              isActive
                                ? `${blockTheme.bg} text-white border-white ring-2 ring-[var(--accent-blue)]/40`
                                : 'bg-[var(--surface-bg)] text-[var(--text-heading)] border-[var(--border-default)] group-hover:border-[var(--text-secondary)]'
                            }`}
                          >
                            {renderMilestoneIcon(item.icon, 'w-[18px] h-[18px]')}
                          </div>

                          {/* Date Badge */}
                          <div
                            className={`inline-flex items-center justify-center gap-1.5 px-2.5 py-1 rounded-[6px] border bg-[var(--surface-bg)] shadow-[0_2px_6px_rgba(15,23,42,0.05)] mb-1.5 ${blockTheme.border}`}
                          >
                            <Calendar className={`w-3.5 h-3.5 shrink-0 ${blockTheme.text}`} />
                            <span className={`text-[13px] font-medium leading-none tabular-nums ${blockTheme.text}`}>
                              {item.date}
                            </span>
                          </div>

                          {/* Title */}
                          <h4 className="text-[14px] leading-[22px] font-medium text-[var(--text-heading)] line-clamp-2 px-1">
                            {item.title}
                          </h4>

                          {/* Description */}
                          <p className="text-[13px] leading-[19px] text-[var(--text-secondary)] line-clamp-2 mt-1 px-1">
                            {item.description}
                          </p>

                          {/* Click Hint */}
                          <span className="text-[13px] font-medium text-[var(--accent-blue)] mt-1">
                            แตะเปิดการ์ด ↗
                          </span>
                        </div>
                      ) : null}
                    </div>
                  );
                })}
              </div>

              {/* ONGOING TAG */}
              <div className="flex items-center shrink-0 ml-2 z-10">
                <div className="w-5 h-[2px] bg-[var(--border-default)]" aria-hidden="true" />
                <div className="px-3 py-1.5 rounded-r-[8px] border-y border-r border-[var(--border-default)] bg-[var(--surface-bg)] text-[13px] font-medium tracking-wider text-[var(--text-heading)] shadow-[0_2px_6px_rgba(15,23,42,0.06)] flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-[#12B76A]" aria-hidden="true" />
                  <span>ONGOING</span>
                </div>
              </div>
            </div>
          </div>

          <div className="mt-2 flex items-center justify-center gap-2 text-[14px] text-[var(--text-secondary)]">
            <ChevronLeft className="w-4 h-4 shrink-0" />
            <span>
              ใช้แถบเลื่อนด้านบน หรือกดปุ่ม <strong className="font-medium text-[var(--text-heading)]">ดูย้อนหลัง / ถัดไป</strong> เพื่อดู Timeline ในช่วงอื่นทั้งหมด
            </span>
            <ChevronRight className="w-4 h-4 shrink-0" />
          </div>
        </div>

        {/* Vertical Connected Block Timeline (Mobile) */}
        <div className="block sm:hidden">
          <div className="mb-3.5 px-3 py-2 rounded-[8px] border border-[var(--border-default)] bg-[var(--surface-bg)] shadow-[0_2px_8px_rgba(15,23,42,0.05)] text-[12px] flex items-center justify-between gap-2">
            <span className="font-medium text-[var(--text-heading)] truncate">
              Timeline {timeline.length} ช่วง (กดลูกศรเพื่อขยายอ่าน)
            </span>
            <button
              type="button"
              onClick={handleToggleAllMobileMilestones}
              className="text-[var(--accent-blue)] font-medium shrink-0 px-2.5 py-1 rounded-[4px] bg-[var(--surface-hover)] hover:bg-[var(--surface-active)] transition-colors cursor-pointer"
            >
              {timeline.length > 0 && timeline.every((item) => expandedMobileMilestones[item.id]) ? 'ย่อทั้งหมด' : 'ขยายทั้งหมด'}
            </button>
          </div>

          <div className="relative pl-1 pr-1">
            {/* Vertical continuous bar */}
            <div
              className="absolute left-[20px] top-4 bottom-4 w-[2px] bg-[var(--border-default)]"
              aria-hidden="true"
            />

            {/* START */}
            <div className="flex items-center gap-2.5 mb-3.5 pl-1 relative z-10">
              <span className="px-2 py-0.5 rounded-[4px] border border-[var(--border-default)] bg-[var(--surface-bg)] shadow-[0_2px_6px_rgba(15,23,42,0.05)] text-[12px] font-medium tracking-wider text-[var(--text-heading)]">
                START
              </span>
              <span className="text-[12px] text-[var(--text-secondary)]">จุดเริ่มต้นเหตุการณ์</span>
            </div>

            <div className="space-y-2.5 relative z-10">
              {timeline.map((item, idx) => {
                const isActive = idx === activeIndex;
                const isExpanded = !!expandedMobileMilestones[item.id];
                const blockTheme = getBlockColorTheme(item.colorAccent, idx);
                const yearLabel = getBlockYearLabel(item, idx);
                return (
                  <div
                    key={`mobile-milestone-${item.id}`}
                    className="relative w-full text-left pl-11 pr-0.5 group"
                  >
                    {/* Circular Icon Node */}
                    <button
                      type="button"
                      onClick={() => handleSelectNode(idx, true)}
                      className={`absolute left-[16px] top-3.5 -translate-x-1/2 w-8 h-8 rounded-full flex items-center justify-center border transition-all z-20 cursor-pointer ${
                        isActive
                          ? `${blockTheme.bg} text-white border-white shadow-[0_4px_10px_rgba(15,23,42,0.18)]`
                          : 'bg-[var(--surface-bg)] text-[var(--text-heading)] border-[var(--border-default)] shadow-[0_2px_6px_rgba(15,23,42,0.06)]'
                      }`}
                      aria-label={`เปิดรายงานฉบับเต็มช่วงที่ ${idx + 1}`}
                    >
                      {renderMilestoneIcon(item.icon, 'w-3.5 h-3.5')}
                    </button>

                    {/* Milestone Block Card */}
                    <div
                      className={`rounded-[8px] border transition-all ${
                        isActive
                          ? 'bg-[var(--surface-bg)] border-[var(--accent-blue)] shadow-[0_6px_18px_rgba(62,106,225,0.14)]'
                          : 'bg-[var(--surface-bg)] border-[var(--border-default)] shadow-[0_2px_8px_rgba(15,23,42,0.05)]'
                      }`}
                    >
                      {/* Compact Header: Date + Status + Dropdown Button + Bold Title ONLY */}
                      <div
                        onClick={() => toggleMobileMilestone(item.id)}
                        role="button"
                        tabIndex={0}
                        onKeyDown={(e) => {
                          if (e.key === 'Enter' || e.key === ' ') {
                            e.preventDefault();
                            toggleMobileMilestone(item.id);
                          }
                        }}
                        className="p-3 cursor-pointer select-none hover:bg-[var(--surface-hover)] transition-colors rounded-[8px]"
                      >
                        <div className="flex items-center justify-between gap-1.5 flex-wrap mb-1.5">
                          <span
                            className={`inline-flex items-center gap-1.5 px-2 py-0.5 rounded-[4px] text-[11px] font-medium text-white ${blockTheme.bg}`}
                          >
                            <Calendar className="w-3 h-3 shrink-0" />
                            <span>{item.date || yearLabel}</span>
                          </span>
                          <div className="flex items-center gap-2">
                            <span className="inline-flex items-center gap-1 text-[11px] text-[var(--text-secondary)]">
                              <span className={`w-1.5 h-1.5 rounded-full ${getStatusDotColor(item.status)}`} />
                              <span>{item.status}</span>
                            </span>
                            <span
                              className="w-6 h-6 rounded flex items-center justify-center bg-[var(--surface-hover)] text-[var(--text-secondary)] group-hover:text-[var(--text-heading)] transition-colors shrink-0"
                              aria-label={isExpanded ? 'ย่อรายละเอียด' : 'ขยายรายละเอียด'}
                            >
                              {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                            </span>
                          </div>
                        </div>

                        {/* Bold title text only */}
                        <h4 className="text-[14px] leading-[21px] font-bold text-[var(--text-heading)]">
                          {item.title}
                        </h4>
                      </div>

                      {/* Dropdown Expanded Details */}
                      {isExpanded && (
                        <div className="px-3 pb-3 pt-0 border-t border-[var(--border-default)] mt-0.5">
                          <p className="text-[13px] leading-[20px] text-[var(--text-secondary)] mt-2.5">
                            {item.description}
                          </p>

                          <div className="mt-2.5 pt-2 border-t border-[var(--border-default)] flex items-center justify-between text-[12px]">
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                handleSelectNode(idx, true);
                              }}
                              className="font-medium text-[var(--accent-blue)] inline-flex items-center gap-1.5 py-1 px-1.5 rounded hover:bg-[var(--surface-hover)] cursor-pointer"
                            >
                              <Maximize2 className="w-3.5 h-3.5" />
                              <span>แตะเพื่อเปิดการ์ดรายงานฉบับเต็ม</span>
                            </button>
                            <span className="text-[var(--text-secondary)] tabular-nums text-[11px]">
                              ช่วง {idx + 1}/{timeline.length} ↗
                            </span>
                          </div>
                        </div>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>

            {/* ONGOING */}
            <div className="mt-4 flex items-center gap-2.5 pl-1 relative z-10">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] border border-[var(--border-default)] bg-[var(--surface-bg)] shadow-[0_2px_6px_rgba(15,23,42,0.05)] text-[13px] font-medium tracking-wider text-[var(--text-heading)]">
                <span className="w-2 h-2 rounded-full bg-[#12B76A]" />
                <span>ONGOING</span>
              </span>
              <span className="text-[13px] text-[var(--text-secondary)]">สถานะปัจจุบัน ติดตามต่อเนื่อง</span>
            </div>
          </div>
        </div>
      </div>

      {/* Full Milestone Detail Modal (Solid Opaque Surface) */}
      {isCardModalOpen && currentItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 dialog-backdrop"
          onClick={() => setIsCardModalOpen(false)}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="relative w-full max-w-4xl max-h-[92vh] overflow-y-auto rounded-[12px] dialog-surface p-5 sm:p-8 text-left"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Header */}
            <div className="flex items-start justify-between gap-4 pb-4 mb-6 border-b border-[var(--border-default)]">
              <div className="flex items-center gap-x-4 gap-y-2 flex-wrap text-[14px] text-[var(--text-secondary)]">
                <span className="font-medium text-[var(--text-heading)]">
                  ช่วง {getBlockYearLabel(currentItem, activeIndex)} · {currentItem.phase}
                </span>
                <span className="inline-flex items-center gap-1.5">
                  <Calendar className="w-4 h-4" />
                  <span>{currentItem.date}</span>
                </span>
                {currentItem.time && (
                  <span className="inline-flex items-center gap-1.5">
                    <Clock className="w-4 h-4" />
                    <span>{currentItem.time}</span>
                  </span>
                )}
                <span className="inline-flex items-center gap-1.5">
                  <span className={`w-2 h-2 rounded-full ${getStatusDotColor(currentItem.status)}`} />
                  <span>สถานะ: {currentItem.status}</span>
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                <button
                  type="button"
                  onClick={() => {
                    playDigitalSound('radar');
                    setShareMilestone(currentItem);
                  }}
                  className="btn-secondary !h-[40px] !px-3.5"
                  title="แชร์โหนดนี้"
                >
                  <Share2 className="w-4 h-4" />
                  <span className="hidden sm:inline">แชร์</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsCardModalOpen(false)}
                  className="w-10 h-10 rounded-full flex items-center justify-center text-[var(--text-heading)] hover:bg-[var(--surface-alt)] transition-colors cursor-pointer"
                  title="ปิดหน้าต่าง"
                  aria-label="ปิดหน้าต่าง"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Body */}
            <div className="space-y-6">
              <div>
                <h3 className="text-[22px] sm:text-[28px] leading-[32px] sm:leading-[38px] font-medium text-[var(--text-heading)] mb-3">
                  {currentItem.title}
                </h3>
                <p className="text-[16px] leading-[27px] text-[var(--text-body)]">
                  {currentItem.description}
                </p>
              </div>

              {/* Media */}
              <div className="rounded-[8px] overflow-hidden border border-[var(--border-default)] bg-[var(--surface-alt)]">
                {currentItem.mediaType === 'video' && currentItem.videoUrl ? (
                  <div className="relative aspect-video w-full bg-black">
                    <iframe
                      src={currentItem.videoUrl.replace('watch?v=', 'embed/')}
                      title={currentItem.title}
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="w-full h-full border-0"
                    />
                  </div>
                ) : (
                  <div className="relative h-64 sm:h-96 w-full">
                    <img
                      src={currentItem.imageUrl}
                      alt={currentItem.title}
                      className="w-full h-full object-cover"
                      onError={(e) => {
                        const target = e.target as HTMLImageElement;
                        target.onerror = null;
                        target.src = '/assets/images/sai_building_inspection_1791689807795.jpg';
                      }}
                    />
                    <button
                      type="button"
                      onClick={() => setShowImageLightbox(true)}
                      className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 h-10 px-3.5 rounded-[4px] bg-black/75 hover:bg-black/90 text-white text-[14px] font-medium transition-colors cursor-pointer"
                    >
                      <Maximize2 className="w-4 h-4" />
                      <span>ขยายรูปภาพขนาดเต็ม</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Official Statement */}
              {currentItem.fullStatement && (
                <div className="pt-5 border-t border-[var(--border-default)] space-y-2">
                  <div className="flex items-center gap-2 text-[15px] font-medium text-[var(--text-heading)]">
                    <FileText className="w-4 h-4 text-[var(--text-secondary)]" />
                    <span>แถลงการณ์และข้อเท็จจริงฉบับสมบูรณ์ (Official Statement):</span>
                  </div>
                  <div className="text-[16px] leading-[27px] whitespace-pre-line text-[var(--text-body)]">
                    {currentItem.fullStatement}
                  </div>
                </div>
              )}

              {/* Engineering Verification */}
              <div className="p-4 sm:p-5 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] space-y-2">
                <div className="flex items-center gap-2 text-[15px] font-medium text-[var(--text-heading)]">
                  <Activity className="w-4 h-4 text-[var(--text-secondary)]" />
                  <span>ข้อมูลทางวิศวกรรมและการตรวจวัด (Engineering Verification):</span>
                </div>
                <p className="text-[15px] leading-[25px] text-[var(--text-body)]">
                  {currentItem.technicalDetails}
                </p>
              </div>

              {/* Reference Citations */}
              {currentItem.referenceTitle && (
                <div className="pt-4 border-t border-[var(--border-default)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[14px]">
                  <div className="flex items-center gap-2 text-[var(--text-body)]">
                    <ExternalLink className="w-4 h-4 shrink-0 text-[var(--text-secondary)]" />
                    <div>
                      <span className="font-medium text-[var(--text-heading)] block sm:inline mr-2">
                        เอกสารอ้างอิงทางการ:
                      </span>
                      <span>{currentItem.referenceTitle}</span>
                    </div>
                  </div>
                  {currentItem.referenceUrl && (
                    <a
                      href={currentItem.referenceUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="btn-secondary shrink-0"
                    >
                      เปิดดูเอกสารฉบับจริง ↗
                    </a>
                  )}
                </div>
              )}
            </div>

            {/* Footer Stepper */}
            <div className="mt-8 pt-4 border-t border-[var(--border-default)] flex items-center justify-between gap-3 flex-wrap">
              <button
                type="button"
                onClick={handlePrev}
                className="btn-secondary"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>โหนดก่อนหน้า</span>
              </button>

              <div className="text-[14px] font-medium text-[var(--text-secondary)] tabular-nums">
                โหนด {activeIndex + 1} จากทั้งหมด {timeline.length}
              </div>

              <button
                type="button"
                onClick={handleNext}
                className="btn-primary"
              >
                <span>โหนดถัดไป</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lightbox Modal for Full Image Zoom */}
      {showImageLightbox && currentItem && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90"
          onClick={() => setShowImageLightbox(false)}
        >
          <div className="relative max-w-5xl max-h-[90vh]" onClick={(e) => e.stopPropagation()}>
            <button
              type="button"
              onClick={() => setShowImageLightbox(false)}
              className="absolute -top-12 right-0 w-10 h-10 rounded-full flex items-center justify-center text-white bg-black/60 hover:bg-black/90 cursor-pointer"
              aria-label="ปิดภาพขยาย"
            >
              <X className="w-5 h-5" />
            </button>
            <img
              src={currentItem.imageUrl}
              alt={currentItem.title}
              className="max-h-[82vh] w-auto rounded-[8px] border border-white/20"
            />
            <div className="mt-3 text-center text-[14px] text-white/80">
              {currentItem.date} · {currentItem.title}
            </div>
          </div>
        </div>
      )}

      {/* Share Modal Dialog */}
      {shareMilestone && (
        <ShareModal
          isOpen={!!shareMilestone}
          onClose={() => setShareMilestone(null)}
          item={{
            id: shareMilestone.id,
            title: `[สถานการณ์อาคาร สตง.] ${shareMilestone.title} (${shareMilestone.date})`,
            category: 'สถานการณ์ฉุกเฉินและวิศวกรรมโครงสร้าง สตง.',
            linkUrl: `${typeof window !== 'undefined' ? window.location.origin : ''}/#incident-timeline`,
          }}
        />
      )}
    </section>
  );
};
