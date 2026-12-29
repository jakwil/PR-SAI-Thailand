import React, { useState, useRef, useMemo, useEffect } from 'react';
import {
  Play,
  Pause,
  Share2,
  Copy,
  Check,
  ExternalLink,
  ChevronLeft,
  ChevronRight,
  X,
  Volume2,
  VolumeX,
  Smartphone,
  Tv,
  Film,
  Calendar,
  Eye,
  Building2,
  Info,
  Search,
  LayoutGrid,
  BarChart3,
  Camera,
  FileText,
  ArrowRight,
  RefreshCw,
} from 'lucide-react';
import { PublishedWork } from '../types';
import { ShareModal } from './ShareModal';
import { playDigitalSound } from '../utils/audioEffects';
import { recordShareEvent } from '../utils/analytics';
import type { PublishedWorksCounts } from '../firebase';

interface PublishedWorksSectionProps {
  works: PublishedWork[];
  isSyncing?: boolean;
  remoteTotal?: number | null;
  remoteCounts?: PublishedWorksCounts | null;
  fullArchiveLoaded?: boolean;
  quotaInterrupted?: boolean;
  onLoadFullArchive?: () => void;
  onRetryLoad?: () => void;
}

interface ResolutionConfig {
  label: string;
  badge: string;
  shelfWidthClass: string;
  aspectClass: string;
  aspectRatio: string;
  Icon: React.ComponentType<{ className?: string }>;
}

const RESOLUTION_STYLES: Record<string, ResolutionConfig> = {
  '9:16': {
    label: '9:16 Vertical Reel',
    badge: '9:16 Reel',
    shelfWidthClass: 'w-[120px] sm:w-[138px]',
    aspectClass: 'aspect-[9/16]',
    aspectRatio: '9/16',
    Icon: Smartphone,
  },
  '16:9': {
    label: '16:9 Widescreen HD',
    badge: '16:9 HD',
    shelfWidthClass: 'w-[196px] sm:w-[238px]',
    aspectClass: 'aspect-video',
    aspectRatio: '16/9',
    Icon: Tv,
  },
  '21:9': {
    label: '21:9 Ultrawide Cinema',
    badge: '21:9 Cinema',
    shelfWidthClass: 'w-[210px] sm:w-[280px]',
    aspectClass: 'aspect-[21/9]',
    aspectRatio: '21/9',
    Icon: Film,
  },
  '1:1': {
    label: '1:1 Square Feed',
    badge: '1:1 Square',
    shelfWidthClass: 'w-[148px] sm:w-[168px]',
    aspectClass: 'aspect-square',
    aspectRatio: '1/1',
    Icon: Tv,
  },
  '4:3': {
    label: '4:3 Classic Studio',
    badge: '4:3 Studio',
    shelfWidthClass: 'w-[182px] sm:w-[203px]',
    aspectClass: 'aspect-[4/3]',
    aspectRatio: '4/3',
    Icon: Tv,
  },
};

type MediaGroupKey = 'video' | 'short' | 'infographic' | 'photo' | 'report';

interface MediaGroupConfig {
  key: MediaGroupKey;
  label: string;
  shortLabel: string;
  description: string;
  Icon: React.ComponentType<{ className?: string }>;
}

const MEDIA_GROUP_CONFIGS: MediaGroupConfig[] = [
  {
    key: 'video',
    label: 'วิดีโอ & สารคดี',
    shortLabel: 'วิดีโอ & สารคดี',
    description: 'คลิปข่าว รายการพิเศษ และสารคดีความละเอียดสูง',
    Icon: Film,
  },
  {
    key: 'short',
    label: 'คลิปสั้นแนวตั้ง (Reels / Shorts)',
    shortLabel: 'คลิปสั้น 9:16',
    description: 'คลิปสั้นกระชับ 1 นาที ดูง่ายผ่านสมาร์ทโฟน',
    Icon: Smartphone,
  },
  {
    key: 'infographic',
    label: 'อินโฟกราฟิก (Infographic)',
    shortLabel: 'อินโฟกราฟิก',
    description: 'แผนภาพสรุปข้อมูลสถิติและสาระสำคัญเข้าใจง่าย',
    Icon: BarChart3,
  },
  {
    key: 'photo',
    label: 'ข่าวภาพนิ่ง (Photo News)',
    shortLabel: 'ข่าวภาพนิ่ง',
    description: 'ภาพชุดกิจกรรม ภารกิจผู้ตรวจการ และเหตุการณ์สำคัญ',
    Icon: Camera,
  },
  {
    key: 'report',
    label: 'รายงาน & เอกสาร',
    shortLabel: 'รายงาน & เอกสาร',
    description: 'เอกสารเผยแพร่ คู่มือ และรายงานผลการตรวจสอบ',
    Icon: FileText,
  },
];

const classifyWorkMediaGroup = (work: PublishedWork): MediaGroupKey => {
  const cat = (work.category || '').toLowerCase();
  const badge = (work.badge || '').toLowerCase();
  const title = (work.title || '').toLowerCase();
  const urlText = `${work.linkUrl || ''} ${work.videoUrl || ''}`.toLowerCase();

  if (
    work.mediaType === 'report' ||
    cat.includes('รายงาน') ||
    cat.includes('เอกสาร') ||
    cat.includes('แถลงการณ์')
  ) {
    return 'report';
  }
  if (work.mediaType === 'infographic' || cat.includes('อินโฟกราฟิก') || badge.includes('infographic')) {
    return 'infographic';
  }
  if (work.mediaType === 'photo' || cat.includes('ภาพนิ่ง') || cat.includes('ภาพข่าว')) {
    return 'photo';
  }
  if (
    work.resolution === '9:16' ||
    badge.includes('9:16') ||
    badge.includes('reel') ||
    badge.includes('short') ||
    badge.includes('tiktok') ||
    badge.includes('คลิปสั้น') ||
    badge.includes('แนวตั้ง') ||
    urlText.includes('youtube.com/shorts/') ||
    urlText.includes('youtu.be/shorts/') ||
    urlText.includes('/reel/') ||
    urlText.includes('/reels/') ||
    urlText.includes('tiktok.com/') ||
    title.includes('คลิปสั้น') ||
    title.includes('แนวตั้ง') ||
    title.includes('(shorts)') ||
    cat.includes('คลิปสั้น') ||
    cat.includes('แนวตั้ง')
  ) {
    return 'short';
  }
  return 'video';
};

const getWorkSortTimestamp = (work: PublishedWork): number => {
  const rawDate = (work.publishDate || '').trim();
  if (rawDate) {
    const isoMatch = rawDate.match(/^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?/);
    if (isoMatch) {
      let year = parseInt(isoMatch[1], 10);
      const month = parseInt(isoMatch[2], 10);
      const day = isoMatch[3] ? parseInt(isoMatch[3], 10) : 1;
      if (month >= 1 && month <= 12) {
        if (year > 2400) year -= 543;
        return Date.UTC(year, month - 1, day);
      }
    }
    const parsed = Date.parse(rawDate);
    if (!Number.isNaN(parsed)) return parsed;
  }
  const updatedMs = work.updatedAt ? Date.parse(work.updatedAt) : NaN;
  if (!Number.isNaN(updatedMs)) return updatedMs;
  const idNum = Number((work.id || '').replace(/\D+/g, ''));
  return Number.isFinite(idNum) ? idNum : 0;
};

const SHELF_INITIAL_COUNT = 24;
const SHELF_LOAD_STEP = 24;
const GRID_INITIAL_COUNT = 36;
const GRID_LOAD_STEP = 36;

export const PublishedWorksSection: React.FC<PublishedWorksSectionProps> = ({
  works,
  isSyncing = false,
  remoteTotal = null,
  remoteCounts = null,
  fullArchiveLoaded = false,
  quotaInterrupted = false,
  onLoadFullArchive,
  onRetryLoad,
}) => {
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [selectedType, setSelectedType] = useState<'all' | MediaGroupKey>('all');
  const [activeModalWork, setActiveModalWork] = useState<PublishedWork | null>(null);
  const [shareItem, setShareItem] = useState<PublishedWork | null>(null);
  const [copiedLink, setCopiedLink] = useState<boolean>(false);
  const [modalVideoPlaying, setModalVideoPlaying] = useState<boolean>(true);
  const [modalMuted, setModalMuted] = useState<boolean>(false);
  const [shelfLimits, setShelfLimits] = useState<Partial<Record<MediaGroupKey, number>>>({});
  const [gridLimit, setGridLimit] = useState<number>(GRID_INITIAL_COUNT);

  const rowRefs = useRef<Record<string, HTMLDivElement | null>>({});

  useEffect(() => {
    setGridLimit(GRID_INITIAL_COUNT);
    setShelfLimits({});
  }, [searchQuery, selectedType]);

  // Trigger on-demand full archive download ONLY when user actually searches (debounced)
  useEffect(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed || fullArchiveLoaded || isSyncing || !onLoadFullArchive) return;
    const timer = window.setTimeout(() => {
      onLoadFullArchive();
    }, 350);
    return () => window.clearTimeout(timer);
  }, [searchQuery, fullArchiveLoaded, isSyncing, onLoadFullArchive]);

  const getDisplayTotalCount = (groupKey?: MediaGroupKey): number => {
    if (searchQuery.trim() || fullArchiveLoaded || !remoteCounts) {
      if (!groupKey) return searchedWorks.length;
      return groupedWorks[groupKey].length;
    }
    if (!groupKey) {
      return Math.max(searchedWorks.length, remoteCounts.total);
    }
    if (groupKey === 'photo') return Math.max(groupedWorks.photo.length, remoteCounts.photo);
    if (groupKey === 'infographic') {
      return Math.max(groupedWorks.infographic.length, remoteCounts.infographic);
    }
    if (groupKey === 'report') return Math.max(groupedWorks.report.length, remoteCounts.report);
    // video + short share Firestore mediaType === 'video'
    return groupedWorks[groupKey].length;
  };

  const sortedWorks = useMemo(() => {
    return [...works].sort((a, b) => {
      const dateDiff = getWorkSortTimestamp(b) - getWorkSortTimestamp(a);
      if (dateDiff !== 0) return dateDiff;
      const updA = a.updatedAt ? Date.parse(a.updatedAt) || 0 : 0;
      const updB = b.updatedAt ? Date.parse(b.updatedAt) || 0 : 0;
      if (updB !== updA) return updB - updA;
      return String(b.id || '').localeCompare(String(a.id || ''));
    });
  }, [works]);

  const searchedWorks = useMemo(() => {
    const q = searchQuery.toLowerCase().trim();
    if (!q) return sortedWorks;
    return sortedWorks.filter((work) => {
      const titleMatch = work.title?.toLowerCase().includes(q);
      const descMatch = work.description?.toLowerCase().includes(q);
      const catMatch = work.category?.toLowerCase().includes(q);
      const badgeMatch = work.badge?.toLowerCase().includes(q);
      const creatorMatch = work.creator?.toLowerCase().includes(q);
      const resMatch = work.resolution?.toLowerCase().includes(q);
      return titleMatch || descMatch || catMatch || badgeMatch || creatorMatch || resMatch;
    });
  }, [sortedWorks, searchQuery]);

  const groupedWorks = useMemo(() => {
    const groups: Record<MediaGroupKey, PublishedWork[]> = {
      video: [],
      short: [],
      infographic: [],
      photo: [],
      report: [],
    };
    searchedWorks.forEach((work) => {
      groups[classifyWorkMediaGroup(work)].push(work);
    });
    return groups;
  }, [searchedWorks]);

  const filteredWorks =
    selectedType === 'all' ? searchedWorks : groupedWorks[selectedType] || [];

  const handleScrollShelf = (key: string, direction: 'left' | 'right') => {
    playDigitalSound('click');
    const el = rowRefs.current[key];
    if (el) {
      el.scrollBy({
        left: direction === 'left' ? -380 : 380,
        behavior: 'smooth',
      });
    }
  };

  const getSafeExternalHref = (rawUrl?: string): string => {
    const trimmed = rawUrl?.trim() || '';
    if (!trimmed) return '#';
    if (trimmed.startsWith('#')) {
      return /^#[a-zA-Z0-9_-]+$/.test(trimmed) ? trimmed : '#';
    }
    if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
      return trimmed;
    }
    if (/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(trimmed)) {
      try {
        const parsed = new URL(trimmed);
        return parsed.protocol === 'https:' || parsed.protocol === 'http:' ? parsed.toString() : '#';
      } catch {
        return '#';
      }
    }
    if (trimmed.includes('.') && !/\s/.test(trimmed)) {
      try {
        const parsed = new URL(`https://${trimmed}`);
        return parsed.protocol === 'https:' ? parsed.toString() : '#';
      } catch {
        return '#';
      }
    }
    return '#';
  };

  const handleOpenCard = (work: PublishedWork) => {
    playDigitalSound('click');
    const safeUrl = getSafeExternalHref(work.linkUrl);
    if (safeUrl && safeUrl !== '#' && !safeUrl.startsWith('#')) {
      window.open(safeUrl, '_blank', 'noopener,noreferrer');
      return;
    }
    if (safeUrl.startsWith('#') && /^#[a-zA-Z0-9_-]+$/.test(safeUrl)) {
      const el = document.querySelector(safeUrl);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
        return;
      }
    }
    setActiveModalWork(work);
    setModalVideoPlaying(true);
    setCopiedLink(false);
  };

  const handleCloseModal = () => {
    playDigitalSound('tab');
    setActiveModalWork(null);
  };

  const getYouTubeEmbedUrl = (url?: string) => {
    if (!url) return null;
    const regExp = /^.*(youtu.be\/|v\/|u\/\w\/|embed\/|shorts\/|watch\?v=|&v=)([^#&?]*).*/;
    const match = url.match(regExp);
    return match && match[2].length === 11
      ? `https://www.youtube.com/embed/${match[2]}?autoplay=1&rel=0`
      : null;
  };

  const getResolutionConfig = (work: PublishedWork): ResolutionConfig => {
    if (classifyWorkMediaGroup(work) === 'short') {
      return RESOLUTION_STYLES['9:16'];
    }
    const resKey = work.resolution || (work.mediaType === 'video' ? '16:9' : '4:3');
    return RESOLUTION_STYLES[resKey] || RESOLUTION_STYLES['16:9'];
  };

  const handleShareDirect = (platform: 'line' | 'facebook' | 'twitter' | 'copy_link') => {
    if (!activeModalWork) return;
    playDigitalSound('click');

    const shareUrl = activeModalWork.linkUrl.startsWith('http')
      ? activeModalWork.linkUrl
      : `${window.location.origin}/#work-${activeModalWork.id}`;
    const shareTitle = `${activeModalWork.title} - สตง. สำนักงานการตรวจเงินแผ่นดิน`;

    recordShareEvent(activeModalWork.id, activeModalWork.title, platform, activeModalWork.category, shareUrl);

    if (platform === 'copy_link') {
      navigator.clipboard.writeText(`${shareTitle}\n${shareUrl}`);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
      return;
    }

    let url = '';
    if (platform === 'line') {
      url = `https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(shareUrl)}`;
    } else if (platform === 'facebook') {
      url = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}`;
    } else if (platform === 'twitter') {
      url = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareTitle)}&url=${encodeURIComponent(shareUrl)}`;
    }

    if (url) {
      window.open(url, '_blank', 'noopener,noreferrer,width=600,height=500');
    }
  };

  return (
    <section
      id="published-works"
      className="relative w-full py-14 md:py-24 scroll-mt-14 bg-[var(--surface-bg)] border-b border-[var(--border-default)] text-[var(--text-body)]"
    >
      <div className="w-full max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-12">
        {/* Section Title + Sync/Retry */}
        <div className="flex flex-wrap items-center justify-between gap-4 mb-7">
          <h2
            className="text-[19px] leading-[27px] sm:text-[28px] sm:leading-[38px] md:text-[40px] md:leading-[52px] font-medium text-[var(--text-heading)] [text-shadow:0_2px_8px_rgba(15,23,42,0.20)] dark:[text-shadow:0_2px_10px_rgba(0,0,0,0.65)]"
            title="คลังสื่อดิจิทัล สำนักประชาสัมพันธ์และสื่อสารองค์กร"
          >
            <span className="block sm:inline">คลังสื่อดิจิทัล</span>{' '}
            <span className="block sm:inline">สำนักประชาสัมพันธ์และสื่อสารองค์กร</span>
          </h2>

          {isSyncing && (
            <span className="text-[14px] text-[var(--text-secondary)]">
              กำลังโหลดคลังสื่อ {works.length.toLocaleString('th-TH')}
              {typeof remoteTotal === 'number' && remoteTotal > 0
                ? ` / ${remoteTotal.toLocaleString('th-TH')}`
                : ''}{' '}
              รายการ...
            </span>
          )}
          {!isSyncing && quotaInterrupted && onRetryLoad && (
            <button
              type="button"
              onClick={() => {
                playDigitalSound('click');
                onRetryLoad();
              }}
              className="inline-flex items-center gap-2 min-h-[42px] px-4 rounded-[6px] text-[14px] font-medium bg-[#FBF6EA] hover:bg-[#F4E9CE] dark:bg-[#1E1A12] dark:hover:bg-[#2A2418] text-[var(--text-heading)] border border-[#B8903E] shadow-[0_3px_10px_rgba(184,144,62,0.22)] hover:shadow-[0_5px_14px_rgba(184,144,62,0.32)] transition-all cursor-pointer"
            >
              <RefreshCw className="w-4 h-4 text-[#D97706]" />
              <span>
                โหลดข้อมูลคลังสื่อเพิ่มเติมอีกครั้ง
                {typeof remoteTotal === 'number' && remoteTotal > 0
                  ? ` (${works.length.toLocaleString('th-TH')}/${remoteTotal.toLocaleString('th-TH')})`
                  : ''}
              </span>
            </button>
          )}
        </div>

        {/* Elevated Gold-Trimmed Toolbar: Distinct Category Buttons + Search */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 rounded-[10px] border border-[var(--border-gold)] bg-[#F5F7FB] dark:bg-[#121722] p-2.5 sm:p-3 shadow-[0_4px_16px_rgba(15,23,42,0.06)] dark:shadow-[0_4px_16px_rgba(0,0,0,0.4)] mb-10 md:mb-12">
          <nav
            className="flex items-center gap-2 overflow-x-auto no-scrollbar py-0.5"
            aria-label="กรองประเภทสื่อ"
          >
            <button
              type="button"
              onClick={() => {
                playDigitalSound('tab');
                setSelectedType('all');
              }}
              className={`inline-flex items-center gap-2 px-3.5 min-h-[42px] rounded-[6px] text-[14px] font-medium whitespace-nowrap border transition-all cursor-pointer shrink-0 ${
                selectedType === 'all'
                  ? 'bg-[#153675] text-white border-[#D4B46A] shadow-[0_4px_12px_rgba(21,54,117,0.30)]'
                  : 'bg-white dark:bg-[#1B2230] text-[var(--text-heading)] border-[#D5BE84]/80 dark:border-[#6B5830] shadow-[0_2px_6px_rgba(15,23,42,0.06)] hover:border-[#B8903E] hover:bg-[#FCF8EE] dark:hover:bg-[#252E40]'
              }`}
            >
              <span>ทั้งหมดแยกตามประเภท</span>
              <span
                className={`text-[13px] px-1.5 py-0.5 rounded-[4px] tabular-nums leading-none ${
                  selectedType === 'all'
                    ? 'bg-white/15 text-[#F5E4B8]'
                    : 'bg-[#EEF1F6] dark:bg-white/10 text-[var(--text-secondary)]'
                }`}
              >
                {getDisplayTotalCount().toLocaleString('th-TH')}
              </span>
            </button>

            {MEDIA_GROUP_CONFIGS.map((group) => {
              const count = getDisplayTotalCount(group.key);
              if (group.key === 'report' && count === 0) return null;
              const isActive = selectedType === group.key;

              return (
                <button
                  key={group.key}
                  type="button"
                  onClick={() => {
                    playDigitalSound('tab');
                    setSelectedType(group.key);
                    if (!fullArchiveLoaded && onLoadFullArchive) {
                      onLoadFullArchive();
                    }
                  }}
                  className={`inline-flex items-center gap-2 px-3.5 min-h-[42px] rounded-[6px] text-[14px] font-medium whitespace-nowrap border transition-all cursor-pointer shrink-0 ${
                    isActive
                      ? 'bg-[#153675] text-white border-[#D4B46A] shadow-[0_4px_12px_rgba(21,54,117,0.30)]'
                      : 'bg-white dark:bg-[#1B2230] text-[var(--text-heading)] border-[#D5BE84]/80 dark:border-[#6B5830] shadow-[0_2px_6px_rgba(15,23,42,0.06)] hover:border-[#B8903E] hover:bg-[#FCF8EE] dark:hover:bg-[#252E40]'
                  }`}
                >
                  <span>{group.shortLabel}</span>
                  <span
                    className={`text-[13px] px-1.5 py-0.5 rounded-[4px] tabular-nums leading-none ${
                      isActive
                        ? 'bg-white/15 text-[#F5E4B8]'
                        : 'bg-[#EEF1F6] dark:bg-white/10 text-[var(--text-secondary)]'
                    }`}
                  >
                    {count.toLocaleString('th-TH')}
                  </span>
                </button>
              );
            })}
          </nav>

          {/* Search Input */}
          <div className="relative w-full lg:w-[290px] xl:w-[330px] shrink-0">
            <Search className="w-4 h-4 text-[#B8903E] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter' && searchQuery.trim() && !fullArchiveLoaded && onLoadFullArchive) {
                  onLoadFullArchive();
                }
              }}
              placeholder="ค้นหาคลิป สารคดี อินโฟกราฟิก หรือหัวข้อข่าวทั้งหมด..."
              className="input-clean w-full !pl-10 !pr-9 !h-[42px] !rounded-[6px] !text-[14px] !bg-white dark:!bg-[#0D1118] !border-[#C5A059] shadow-[0_2px_8px_rgba(15,23,42,0.08)] focus:!border-[#A67C2E]"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="w-8 h-8 rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-heading)] absolute right-1 top-1/2 -translate-y-1/2 cursor-pointer"
                title="ล้างข้อความค้นหา"
                aria-label="ล้างข้อความค้นหา"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Media Shelves by Category */}
        <div className="space-y-12 md:space-y-14">
          {selectedType === 'all' ? (
            <>
              {MEDIA_GROUP_CONFIGS.map((group, groupIdx) => {
                const items = groupedWorks[group.key];
                if (items.length === 0) return null;
                const isVerticalShelf = group.key === 'short';

                return (
                  <div
                    key={`shelf-${group.key}`}
                    className={groupIdx > 0 ? 'pt-10 border-t border-[var(--border-default)]' : ''}
                  >
                    {/* Shelf Header */}
                    <div className="flex flex-wrap items-end justify-between gap-3 mb-5">
                      <div>
                        <div className="flex items-baseline gap-2.5 flex-wrap">
                          <h3 className="text-[20px] leading-[30px] md:text-[24px] md:leading-[34px] font-medium text-[var(--text-heading)]">
                            {group.label}
                          </h3>
                          <span className="text-[14px] text-[var(--text-secondary)] tabular-nums">
                            {getDisplayTotalCount(group.key).toLocaleString('th-TH')} รายการ
                          </span>
                        </div>
                        <p className="text-[14px] leading-[22px] text-[var(--text-secondary)] mt-0.5">
                          {group.description}
                        </p>
                      </div>

                      <button
                        type="button"
                        onClick={() => {
                          playDigitalSound('tab');
                          setSelectedType(group.key);
                          if (!fullArchiveLoaded && onLoadFullArchive) {
                            onLoadFullArchive();
                          }
                        }}
                        className="inline-flex items-center gap-1.5 text-[14px] font-medium text-[var(--text-heading)] hover:text-[var(--accent-blue)] transition-colors cursor-pointer min-h-[44px] md:min-h-[36px] shrink-0"
                      >
                        <span>ดูเฉพาะหมวดนี้</span>
                        <ArrowRight className="w-4 h-4" />
                      </button>
                    </div>

                    {/* Shelf Scroll Row */}
                    <div className="relative group/shelf">
                      <button
                        type="button"
                        onClick={() => handleScrollShelf(group.key, 'left')}
                        className="hidden sm:flex absolute left-2 top-[38%] -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-[var(--surface-bg)] border border-[var(--border-gold)] shadow-[0_4px_12px_rgba(15,23,42,0.14)] text-[var(--text-heading)] hover:border-[var(--border-gold-strong)] hover:bg-[var(--surface-alt)] items-center justify-center transition-opacity opacity-90 sm:opacity-0 group-hover/shelf:opacity-100 cursor-pointer"
                        title={`เลื่อนซ้าย ${group.label}`}
                        aria-label={`เลื่อนซ้าย ${group.label}`}
                      >
                        <ChevronLeft className="w-5 h-5" />
                      </button>

                      <button
                        type="button"
                        onClick={() => handleScrollShelf(group.key, 'right')}
                        className="hidden sm:flex absolute right-2 top-[38%] -translate-y-1/2 z-20 w-10 h-10 rounded-full bg-[var(--surface-bg)] border border-[var(--border-gold)] shadow-[0_4px_12px_rgba(15,23,42,0.14)] text-[var(--text-heading)] hover:border-[var(--border-gold-strong)] hover:bg-[var(--surface-alt)] items-center justify-center transition-opacity opacity-90 sm:opacity-0 group-hover/shelf:opacity-100 cursor-pointer"
                        title={`เลื่อนขวา ${group.label}`}
                        aria-label={`เลื่อนขวา ${group.label}`}
                      >
                        <ChevronRight className="w-5 h-5" />
                      </button>

                      <div
                        ref={(el) => {
                          rowRefs.current[group.key] = el;
                        }}
                        className="flex items-start gap-4 sm:gap-5 overflow-x-auto overflow-y-hidden scroll-smooth snap-x pb-2 no-scrollbar"
                        style={{ scrollbarWidth: 'none', msOverflowStyle: 'none' }}
                      >
                        {(() => {
                          const visibleCount = shelfLimits[group.key] ?? SHELF_INITIAL_COUNT;
                          const visibleItems = items.slice(0, visibleCount);
                          const remainingCount = items.length - visibleItems.length;

                          return (
                            <>
                              {visibleItems.map((work) => {
                                const resConfig = getResolutionConfig(work);
                                const isInfographic = group.key === 'infographic';
                                const widthClass = isVerticalShelf
                                  ? 'w-[120px] sm:w-[138px]'
                                  : isInfographic
                                    ? 'w-[142px] sm:w-[162px]'
                                    : group.key === 'photo'
                                      ? 'w-[168px] sm:w-[196px]'
                                      : resConfig.shelfWidthClass;
                                const aspectClass = isVerticalShelf
                                  ? 'aspect-[9/16]'
                                  : isInfographic
                                    ? 'aspect-[3/4]'
                                    : resConfig.aspectClass;

                                return (
                                  <button
                                    key={`${group.key}-${work.id}`}
                                    type="button"
                                    onClick={() => handleOpenCard(work)}
                                    className={`group shrink-0 snap-start text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-blue)] rounded-[8px] ${widthClass}`}
                                    title={`คลิกเปิดดู: ${work.title}`}
                                  >
                                    {/* Media first — true aspect ratio, 8px radius, no border glow/shadow */}
                                    <div
                                      className={`w-full overflow-hidden rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] shadow-[0_3px_12px_rgba(15,23,42,0.06)] group-hover:shadow-[0_10px_24px_rgba(15,23,42,0.12)] dark:shadow-[0_2px_10px_rgba(0,0,0,0.45)] transition-shadow duration-200 ${aspectClass}`}
                                    >
                                      <img
                                        src={work.imageUrl}
                                        alt={work.title}
                                        referrerPolicy="no-referrer"
                                        loading="lazy"
                                        decoding="async"
                                        className={`w-full h-full transition-transform duration-300 group-hover:scale-[1.03] ${
                                          isInfographic ? 'object-contain bg-[var(--surface-bg)]' : 'object-cover'
                                        }`}
                                        onError={(e) => {
                                          const target = e.target as HTMLImageElement;
                                          target.onerror = null;
                                          target.src = '/assets/images/sai_audit_hero_1791689796943.jpg';
                                        }}
                                      />
                                    </div>

                                    {/* Title & small grey meta below the image */}
                                    <div className="pt-2.5 space-y-1">
                                      <div className="flex items-center gap-1.5 text-[13px] text-[var(--text-secondary)] truncate">
                                        <span>{group.shortLabel}</span>
                                        {!isVerticalShelf && !isInfographic && (
                                          <>
                                            <span aria-hidden="true">·</span>
                                            <span>{resConfig.badge}</span>
                                          </>
                                        )}
                                      </div>
                                      <h4 className="text-[14px] leading-[22px] sm:text-[15px] sm:leading-[23px] font-medium text-[var(--text-heading)] group-hover:text-[var(--accent-blue)] transition-colors line-clamp-2">
                                        {work.title}
                                      </h4>
                                    </div>
                                  </button>
                                );
                              })}

                              {(remainingCount > 0 || (!fullArchiveLoaded && getDisplayTotalCount(group.key) > items.length)) && (
                                <button
                                  type="button"
                                  onClick={() => {
                                    playDigitalSound('click');
                                    if (!fullArchiveLoaded && onLoadFullArchive) {
                                      onLoadFullArchive();
                                    }
                                    setShelfLimits((prev) => ({
                                      ...prev,
                                      [group.key]: (prev[group.key] ?? SHELF_INITIAL_COUNT) + SHELF_LOAD_STEP,
                                    }));
                                  }}
                                  className={`shrink-0 snap-start rounded-[8px] border border-[var(--border-default)] bg-[var(--surface-alt)] shadow-[0_2px_10px_rgba(15,23,42,0.05)] hover:shadow-[0_6px_18px_rgba(15,23,42,0.1)] hover:border-[var(--accent-blue)] flex flex-col items-center justify-center gap-2 px-3 text-center transition-all cursor-pointer ${
                                    isVerticalShelf
                                      ? 'w-[120px] sm:w-[138px] aspect-[9/16]'
                                      : group.key === 'infographic'
                                        ? 'w-[142px] sm:w-[162px] aspect-[3/4]'
                                        : 'w-[154px] sm:w-[182px] aspect-video'
                                  }`}
                                  title="โหลดเพิ่มเติม"
                                >
                                  <LayoutGrid className="w-5 h-5 text-[var(--text-secondary)]" />
                                  <span className="text-[15px] font-medium text-[var(--text-heading)]">
                                    โหลดเพิ่มเติม
                                  </span>
                                  <span className="text-[13px] text-[var(--text-secondary)] tabular-nums">
                                    เหลืออีก {Math.max(remainingCount, getDisplayTotalCount(group.key) - visibleItems.length).toLocaleString('th-TH')} รายการ
                                  </span>
                                </button>
                              )}
                            </>
                          );
                        })()}
                      </div>
                    </div>
                  </div>
                );
              })}
            </>
          ) : (
            (() => {
              const activeGroup =
                MEDIA_GROUP_CONFIGS.find((g) => g.key === selectedType) || MEDIA_GROUP_CONFIGS[0];
              const isVerticalGrid = activeGroup.key === 'short';

              return (
                <div>
                  <div className="flex flex-wrap items-end justify-between gap-3 mb-8">
                    <div>
                      <h3 className="text-[22px] md:text-[26px] leading-[34px] font-medium text-[var(--text-heading)]">
                        {activeGroup.label} ({getDisplayTotalCount(activeGroup.key).toLocaleString('th-TH')} รายการ)
                      </h3>
                      <p className="text-[14px] text-[var(--text-secondary)] mt-0.5">
                        {activeGroup.description}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => {
                        playDigitalSound('tab');
                        setSelectedType('all');
                      }}
                      className="btn-secondary !h-[40px]"
                    >
                      <ChevronLeft className="w-4 h-4" />
                      <span>ดูแยกทุกประเภท</span>
                    </button>
                  </div>

                  {filteredWorks.length > 0 && (
                    <>
                      <div
                        className={`grid gap-4 sm:gap-5 ${
                          isVerticalGrid
                            ? 'grid-cols-3 sm:grid-cols-4 md:grid-cols-5 lg:grid-cols-6'
                            : activeGroup.key === 'infographic'
                              ? 'grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-5 xl:grid-cols-6'
                              : 'grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5'
                        }`}
                      >
                        {filteredWorks.slice(0, gridLimit).map((work) => {
                          const resConfig = getResolutionConfig(work);
                          const isInfographic = activeGroup.key === 'infographic';
                          return (
                            <button
                              key={`filtered-${work.id}`}
                              type="button"
                              onClick={() => handleOpenCard(work)}
                              className="group text-left cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--accent-blue)] rounded-[8px]"
                              title={`คลิกเปิดดู: ${work.title}`}
                            >
                              <div
                                className={`w-full overflow-hidden rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] shadow-[0_3px_12px_rgba(15,23,42,0.06)] group-hover:shadow-[0_10px_24px_rgba(15,23,42,0.12)] dark:shadow-[0_2px_10px_rgba(0,0,0,0.45)] transition-shadow duration-200 ${
                                  isVerticalGrid
                                    ? 'aspect-[9/16]'
                                    : isInfographic
                                      ? 'aspect-[3/4]'
                                      : resConfig.aspectClass
                                }`}
                              >
                                <img
                                  src={work.imageUrl}
                                  alt={work.title}
                                  referrerPolicy="no-referrer"
                                  loading="lazy"
                                  decoding="async"
                                  className={`w-full h-full transition-transform duration-300 group-hover:scale-[1.03] ${
                                    isInfographic ? 'object-contain bg-[var(--surface-bg)]' : 'object-cover'
                                  }`}
                                  onError={(e) => {
                                    const target = e.target as HTMLImageElement;
                                    target.onerror = null;
                                    target.src = '/assets/images/sai_audit_hero_1791689796943.jpg';
                                  }}
                                />
                              </div>

                              <div className="pt-2.5 space-y-1">
                                <div className="flex items-center gap-1.5 text-[13px] text-[var(--text-secondary)] truncate">
                                  <span>{activeGroup.shortLabel}</span>
                                  {!isVerticalGrid && !isInfographic && (
                                    <>
                                      <span aria-hidden="true">·</span>
                                      <span>{resConfig.badge}</span>
                                    </>
                                  )}
                                </div>
                                <h4 className="text-[14px] leading-[22px] sm:text-[15px] sm:leading-[23px] font-medium text-[var(--text-heading)] group-hover:text-[var(--accent-blue)] transition-colors line-clamp-2">
                                  {work.title}
                                </h4>
                              </div>
                            </button>
                          );
                        })}
                      </div>

                      {filteredWorks.length > gridLimit && (
                        <div className="mt-10 flex flex-col items-center gap-3">
                          <p className="text-[14px] text-[var(--text-secondary)] tabular-nums">
                            แสดง {Math.min(gridLimit, filteredWorks.length).toLocaleString('th-TH')} จาก{' '}
                            {filteredWorks.length.toLocaleString('th-TH')} รายการ
                          </p>
                          <button
                            type="button"
                            onClick={() => {
                              playDigitalSound('click');
                              setGridLimit((prev) => prev + GRID_LOAD_STEP);
                            }}
                            className="btn-secondary"
                          >
                            <span>
                              โหลดเพิ่มเติม (+{Math.min(GRID_LOAD_STEP, filteredWorks.length - gridLimit).toLocaleString('th-TH')} รายการ)
                            </span>
                            <ChevronRight className="w-4 h-4" />
                          </button>
                        </div>
                      )}
                    </>
                  )}
                </div>
              );
            })()
          )}

          {/* Empty state */}
          {filteredWorks.length === 0 && (
            <div className="py-16 text-center max-w-md mx-auto space-y-4">
              <Search className="w-6 h-6 mx-auto text-[var(--text-secondary)]" />
              <h4 className="text-[20px] font-medium text-[var(--text-heading)]">
                ไม่พบสื่อที่ตรงกับคำค้นหา
              </h4>
              <p className="text-[15px] text-[var(--text-secondary)]">
                ลองค้นหาด้วยคำอื่น หรือแสดงสื่อทุกประเภทในคลังสื่อดิจิทัล
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchQuery('');
                  setSelectedType('all');
                }}
                className="btn-primary"
              >
                แสดงสื่อทั้งหมด
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Media Detail Modal (Solid Opaque Surface) */}
      {activeModalWork && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 dialog-backdrop"
          onClick={handleCloseModal}
          role="dialog"
          aria-modal="true"
        >
          <div
            className="relative w-full max-w-3xl max-h-[92vh] flex flex-col rounded-[12px] dialog-surface overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Modal Top Bar */}
            <div className="px-5 py-3.5 border-b border-[var(--border-default)] flex items-center justify-between gap-3">
              <div className="flex items-center gap-2 text-[14px] text-[var(--text-secondary)]">
                <span className="font-medium text-[var(--text-heading)]">
                  {getResolutionConfig(activeModalWork).badge}
                </span>
                <span aria-hidden="true">·</span>
                <span>{activeModalWork.category}</span>
              </div>

              <div className="flex items-center gap-3">
                <span className="text-[13px] hidden sm:inline text-[var(--text-secondary)]">
                  กด ESC หรือคลิกเพื่อปิด
                </span>
                <button
                  type="button"
                  onClick={handleCloseModal}
                  className="w-10 h-10 rounded-full flex items-center justify-center text-[var(--text-heading)] hover:bg-[var(--surface-alt)] transition-colors cursor-pointer"
                  title="ปิดหน้าต่าง"
                  aria-label="ปิดหน้าต่าง"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>
            </div>

            {/* Media Player Stage */}
            <div className="relative aspect-video w-full bg-black overflow-hidden flex items-center justify-center">
              {getYouTubeEmbedUrl(activeModalWork.linkUrl) ? (
                <iframe
                  src={getYouTubeEmbedUrl(activeModalWork.linkUrl) || ''}
                  title={activeModalWork.title}
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              ) : (
                <div className="relative w-full h-full flex items-center justify-center">
                  <img
                    src={activeModalWork.imageUrl}
                    alt={activeModalWork.title}
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-contain bg-black"
                  />
                  <div className="absolute inset-0 bg-black/35 pointer-events-none" />

                  <button
                    type="button"
                    onClick={() => setModalVideoPlaying(!modalVideoPlaying)}
                    className="w-14 h-14 rounded-full bg-white text-[#171A20] flex items-center justify-center hover:scale-105 transition-transform cursor-pointer z-10"
                    title={modalVideoPlaying ? 'หยุดเล่นชั่วคราว' : 'เล่นวิดีโอ'}
                  >
                    {modalVideoPlaying ? (
                      <Pause className="w-6 h-6" />
                    ) : (
                      <Play className="w-6 h-6 translate-x-0.5" />
                    )}
                  </button>

                  <div className="absolute bottom-3 left-4 right-4 flex items-center justify-between text-[13px] text-white z-10">
                    <div className="flex items-center gap-2">
                      <span className="bg-black/65 px-2.5 py-1 rounded-[4px] tabular-nums">
                        {activeModalWork.duration || '02:30'}
                      </span>
                      <button
                        type="button"
                        onClick={() => setModalMuted(!modalMuted)}
                        className="w-9 h-9 rounded-full bg-black/65 hover:bg-black/85 text-white flex items-center justify-center cursor-pointer"
                        title={modalMuted ? 'เปิดเสียง' : 'ปิดเสียง'}
                      >
                        {modalMuted ? <VolumeX className="w-4 h-4" /> : <Volume2 className="w-4 h-4" />}
                      </button>
                    </div>

                    <a
                      href={getSafeExternalHref(activeModalWork.linkUrl)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 h-9 px-3 rounded-[4px] bg-white text-[#171A20] font-medium text-[13px] hover:bg-[#F4F4F4] transition-colors cursor-pointer"
                    >
                      <span>เปิดเต็มจอ / ต้นฉบับ</span>
                      <ExternalLink className="w-3.5 h-3.5" />
                    </a>
                  </div>
                </div>
              )}
            </div>

            {/* Details */}
            <div className="p-5 sm:p-6 overflow-y-auto space-y-5">
              <div>
                <h3 className="text-[20px] sm:text-[22px] leading-[30px] font-medium text-[var(--text-heading)]">
                  {activeModalWork.title}
                </h3>

                <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[14px] text-[var(--text-secondary)] mt-3 pb-4 border-b border-[var(--border-default)]">
                  <span className="inline-flex items-center gap-1.5">
                    <Calendar className="w-4 h-4" />
                    <span>เผยแพร่: {activeModalWork.publishDate}</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Eye className="w-4 h-4" />
                    <span>ยอดรับชม {activeModalWork.views} ครั้ง</span>
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <Building2 className="w-4 h-4" />
                    <span>{activeModalWork.creator || 'สำนักประชาสัมพันธ์และสื่อสารองค์กร สตง.'}</span>
                  </span>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center gap-1.5 text-[14px] font-medium text-[var(--text-heading)]">
                  <Info className="w-4 h-4 text-[var(--text-secondary)]" />
                  <span>สาระสำคัญและรายละเอียดของสื่อประชาสัมพันธ์</span>
                </div>
                <p className="text-[16px] leading-[26px] text-[var(--text-body)]">
                  {activeModalWork.description}
                </p>
              </div>

              {/* Share & Actions Toolbar */}
              <div className="pt-4 border-t border-[var(--border-default)] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex flex-wrap items-center gap-2">
                  <span className="text-[14px] text-[var(--text-secondary)] mr-1 inline-flex items-center gap-1">
                    <Share2 className="w-4 h-4" />
                    แชร์:
                  </span>
                  <button
                    type="button"
                    onClick={() => handleShareDirect('line')}
                    className="btn-secondary !h-[36px] !px-3 !text-[13px]"
                    title="แชร์ไปยัง LINE"
                  >
                    LINE
                  </button>
                  <button
                    type="button"
                    onClick={() => handleShareDirect('facebook')}
                    className="btn-secondary !h-[36px] !px-3 !text-[13px]"
                    title="แชร์ไปยัง Facebook"
                  >
                    Facebook
                  </button>
                  <button
                    type="button"
                    onClick={() => handleShareDirect('twitter')}
                    className="btn-secondary !h-[36px] !px-3 !text-[13px]"
                    title="แชร์ไปยัง X (Twitter)"
                  >
                    X
                  </button>
                  <button
                    type="button"
                    onClick={() => handleShareDirect('copy_link')}
                    className="btn-secondary !h-[36px] !px-3 !text-[13px]"
                    title="คัดลอกลิงก์"
                  >
                    {copiedLink ? (
                      <>
                        <Check className="w-4 h-4 text-[#12B76A]" />
                        <span>คัดลอกแล้ว!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-4 h-4" />
                        <span>คัดลอกลิงก์</span>
                      </>
                    )}
                  </button>
                </div>

                <div className="flex items-center gap-2 self-end sm:self-auto">
                  <button
                    type="button"
                    onClick={() => setShareItem(activeModalWork)}
                    className="btn-secondary !h-[40px] !px-3"
                  >
                    <Share2 className="w-4 h-4" />
                    <span>แชร์เพิ่มเติม</span>
                  </button>
                  <a
                    href={getSafeExternalHref(activeModalWork.linkUrl)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="btn-primary !h-[40px]"
                  >
                    <span>เปิดชมสื่อต้นฉบับ</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                </div>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Universal ShareModal */}
      <ShareModal
        isOpen={!!shareItem}
        onClose={() => setShareItem(null)}
        item={shareItem}
      />
    </section>
  );
};
