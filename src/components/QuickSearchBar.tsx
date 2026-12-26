import React, { useState, useRef, useEffect, useMemo } from 'react';
import {
  Search,
  X,
  Radio,
  Building,
  BookOpen,
  Film,
  BookMarked,
  ExternalLink,
  Network,
  Cpu,
  Megaphone,
  ArrowRight,
} from 'lucide-react';
import { AppData } from '../types';
import { EAUDIT_FAQS, EAUDIT_DEEP_DIVE } from '../data/eAuditData';
import { BUREAU_GROUPS, defaultGroupWorks } from '../data/bureauStructure';
import { playDigitalSound } from '../utils/audioEffects';

export type SearchDomainKey =
  | 'stories'
  | 'timeline'
  | 'works'
  | 'clips'
  | 'eaudit'
  | 'bureau'
  | 'announcements'
  | 'kb';

interface SearchIndexEntry {
  id: string;
  domain: SearchDomainKey;
  title: string;
  subtitle: string;
  metaLeft: string;
  metaRight?: string;
  targetHash?: string;
  externalUrl?: string;
  openBureau?: boolean;
  titleLower: string;
  metaLower: string;
  searchText: string;
}

interface QuickSearchBarProps {
  data: AppData;
  onClose?: () => void;
  onOpenBureauStructure?: () => void;
  autoFocus?: boolean;
}

const DOMAIN_META: Record<SearchDomainKey, { label: string; shortLabel: string }> = {
  timeline: { label: 'Timeline เหตุการณ์อาคาร สตง.', shortLabel: 'Timeline อาคาร' },
  eaudit: { label: 'ประเด็นเด่นที่น่าสนใจ · ข้อมูล e-Audit (ปีงบ 2570)', shortLabel: 'e-Audit 2570' },
  works: { label: 'คลังสื่อดิจิทัล & ข่าวสาร (Media Library)', shortLabel: 'คลังสื่อดิจิทัล' },
  stories: { label: 'ภาพข่าวไฮไลต์หน้าแรก', shortLabel: 'ข่าวไฮไลต์' },
  clips: { label: 'ข่าว & คลิปไวรัล สตง.', shortLabel: 'คลิปไวรัล' },
  bureau: { label: 'โครงสร้าง ภารกิจ และผลงาน 4 กลุ่มงาน', shortLabel: 'โครงสร้างกลุ่มงาน' },
  announcements: { label: 'แถบประกาศข่าวด่วน', shortLabel: 'ประกาศด่วน' },
  kb: { label: 'คลังความรู้ สตง. (Knowledge Base)', shortLabel: 'คลังความรู้' },
};

const DOMAIN_ORDER: SearchDomainKey[] = [
  'timeline',
  'eaudit',
  'stories',
  'works',
  'clips',
  'bureau',
  'announcements',
  'kb',
];

function renderDomainIcon(domain: SearchDomainKey) {
  const cls = 'w-4 h-4 text-[var(--text-secondary)] shrink-0';
  switch (domain) {
    case 'timeline':
      return <Building className={cls} />;
    case 'eaudit':
      return <Cpu className={cls} />;
    case 'works':
      return <BookOpen className={cls} />;
    case 'stories':
      return <Radio className={cls} />;
    case 'clips':
      return <Film className={cls} />;
    case 'bureau':
      return <Network className={cls} />;
    case 'announcements':
      return <Megaphone className={cls} />;
    case 'kb':
      return <BookMarked className={cls} />;
  }
}

export const QuickSearchBar: React.FC<QuickSearchBarProps> = ({
  data,
  onClose,
  onOpenBureauStructure,
  autoFocus = true,
}) => {
  const [query, setQuery] = useState('');
  const [activeDomainFilter, setActiveDomainFilter] = useState<'all' | SearchDomainKey>('all');
  const [expandedDomains, setExpandedDomains] = useState<Record<string, boolean>>({});
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (!autoFocus) return;
    const raf = window.requestAnimationFrame(() => {
      inputRef.current?.focus();
    });
    return () => window.cancelAnimationFrame(raf);
  }, [autoFocus]);

  const searchIndex = useMemo<SearchIndexEntry[]>(() => {
    const entries: SearchIndexEntry[] = [];

    const pushEntry = (
      item: Omit<SearchIndexEntry, 'titleLower' | 'metaLower' | 'searchText'>,
      extraFields: Array<string | undefined> = []
    ) => {
      const titleLower = item.title.toLowerCase();
      const metaLower = `${item.metaLeft} ${item.metaRight || ''}`.toLowerCase();
      const searchText = [item.title, item.subtitle, item.metaLeft, item.metaRight, ...extraFields]
        .filter(Boolean)
        .join(' ')
        .toLowerCase();
      entries.push({ ...item, titleLower, metaLower, searchText });
    };

    for (const s of data.heroStories || []) {
      const hasExt = Boolean(s.linkUrl && s.linkUrl.startsWith('http'));
      pushEntry(
        {
          id: `story-${s.id}`,
          domain: 'stories',
          title: s.title,
          subtitle: s.subtitle,
          metaLeft: s.category,
          metaRight: s.date,
          targetHash: '#home',
          externalUrl: hasExt ? s.linkUrl : undefined,
        },
        [s.badge]
      );
    }

    for (const t of data.incidentTimeline || []) {
      pushEntry(
        {
          id: `tl-${t.id}`,
          domain: 'timeline',
          title: t.title,
          subtitle: t.description,
          metaLeft: t.phase,
          metaRight: t.date,
          targetHash: '#incident-timeline',
        },
        [t.status, t.technicalDetails, t.fullStatement, t.shortTitle, t.referenceTitle]
      );
    }

    for (const w of data.publishedWorks || []) {
      const validUrl = w.linkUrl && w.linkUrl !== '#' && !w.linkUrl.startsWith('#') ? w.linkUrl : undefined;
      pushEntry(
        {
          id: `work-${w.id}`,
          domain: 'works',
          title: w.title,
          subtitle: w.description,
          metaLeft: w.category,
          metaRight: w.publishDate ? `${w.publishDate} · เข้าชม ${w.views}` : `เข้าชม ${w.views}`,
          targetHash: '#published-works',
          externalUrl: validUrl,
        },
        [w.badge, w.creator, w.mediaType, w.publishDate]
      );
    }

    for (const c of data.viralClips || []) {
      const validUrl = c.linkUrl && c.linkUrl !== '#' && !c.linkUrl.startsWith('#') ? c.linkUrl : undefined;
      pushEntry(
        {
          id: `clip-${c.id}`,
          domain: 'clips',
          title: c.title,
          subtitle: c.highlight,
          metaLeft: c.creator,
          metaRight: c.duration,
          targetHash: '#viral-clips',
          externalUrl: validUrl,
        },
        [c.views, c.mediaType]
      );
    }

    for (const faq of EAUDIT_FAQS) {
      pushEntry(
        {
          id: `faq-${faq.id}`,
          domain: 'eaudit',
          title: faq.q,
          subtitle: faq.summary,
          metaLeft: faq.badge || 'ประเด็นเด่น e-Audit',
          metaRight: faq.actionText,
          targetHash: faq.actionAnchor || '#public-interest',
          externalUrl:
            faq.actionLink && faq.actionLink.startsWith('http') ? faq.actionLink : undefined,
        },
        faq.bullets || []
      );
    }

    pushEntry(
      {
        id: 'eaudit-legal',
        domain: 'eaudit',
        title: 'กรอบแนวปฏิบัติ e-Audit พ.ศ. 2569 (ราชกิจจานุเบกษา 25 ก.ย. 2569)',
        subtitle: `${EAUDIT_DEEP_DIVE.legalFramework.effectiveDate} · ${EAUDIT_DEEP_DIVE.legalFramework.targetAgencies}`,
        metaLeft: 'กรอบกฎหมาย e-Audit ปีงบ 2570',
        metaRight: 'เริ่ม 1 ต.ค. 2569',
        targetHash: '#public-interest',
      },
      [
        EAUDIT_DEEP_DIVE.legalFramework.gazetteRef,
        EAUDIT_DEEP_DIVE.legalFramework.gracePeriod,
        EAUDIT_DEEP_DIVE.vision.concept,
        EAUDIT_DEEP_DIVE.vision.description,
      ]
    );

    pushEntry(
      {
        id: 'eaudit-systems',
        domain: 'eaudit',
        title: 'โครงสร้างระบบ e-Audit ครบวงจร (ภารกิจที่ 1 · 11 ระบบงานตรวจสอบ · 10 ระบบสนับสนุน · Smart SAO)',
        subtitle:
          'ครอบคลุม Portal, FFDA, e-Media, e-Tracking, AI วิเคราะห์ข้อมูล, 11 ระบบงานตรวจสอบ, Search Engine และระบบประชุมอิเล็กทรอนิกส์',
        metaLeft: 'ระบบงาน e-Audit & Smart SAO',
        targetHash: '#public-interest',
      },
      [
        ...EAUDIT_DEEP_DIVE.mission1Systems,
        ...EAUDIT_DEEP_DIVE.eAudit11AdminSystems,
        ...EAUDIT_DEEP_DIVE.eAudit10SupportSystems,
        ...EAUDIT_DEEP_DIVE.smartSaoModules,
      ]
    );

    pushEntry(
      {
        id: 'eaudit-bigdata-ai',
        domain: 'eaudit',
        title: 'Big Data 5V (Volume, Velocity, Variety, Veracity, Value) และ AI-Driven Audit',
        subtitle: `${EAUDIT_DEEP_DIVE.aiCapabilities.aiTools} · เชื่อมโยง GFMIS, e-GP, e-LAAS, GIS`,
        metaLeft: 'Big Data & AI ของ สตง.',
        targetHash: '#public-interest',
      },
      [
        ...EAUDIT_DEEP_DIVE.bigData5V.map((v) => `${v.name} ${v.detail}`),
        ...EAUDIT_DEEP_DIVE.bigDataPlatform.reasons,
        EAUDIT_DEEP_DIVE.aiCapabilities.analyticsTools,
      ]
    );

    pushEntry(
      {
        id: 'eaudit-drone-gis',
        domain: 'eaudit',
        title: 'เทคโนโลยีโดรน ภาพถ่ายดาวเทียม และ GIS 3 มิติ (ICS VL260, DJI M350, Mavic 3E/3T)',
        subtitle: 'ตรวจสอบน้ำท่วม ป่าชายเลน เหมืองแร่ และแบบจำลอง 3 มิติ (DEM/DTM, Orthophoto)',
        metaLeft: 'Drone & GIS Audit',
        targetHash: '#public-interest',
      },
      [
        ...EAUDIT_DEEP_DIVE.droneGis.fourTechnologies.map(
          (t) => `${t.name} ${t.desc} ${t.caseStudy}`
        ),
        ...EAUDIT_DEEP_DIVE.droneGis.droneModels.map((d) => `${d.model} ${d.role}`),
      ]
    );

    pushEntry(
      {
        id: 'eaudit-joint-hr',
        domain: 'eaudit',
        title: 'Joint SAO 6 บริการดิจิทัลภาคประชาชน และ HR Digital (Audit e-Learning, DPIS 6, mySAO)',
        subtitle: EAUDIT_DEEP_DIVE.jointSao.accessChannels,
        metaLeft: 'Joint SAO & HR Digital',
        targetHash: '#public-interest',
      },
      [
        ...EAUDIT_DEEP_DIVE.jointSao.sixServices.map((s) => `${s.title} ${s.detail}`),
        ...EAUDIT_DEEP_DIVE.hrDigital.map((h) => `${h.name} ${h.detail}`),
      ]
    );

    for (const g of BUREAU_GROUPS) {
      pushEntry(
        {
          id: `bureau-group-${g.id}`,
          domain: 'bureau',
          title: `กลุ่มงานที่ ${g.order}: ${g.name}`,
          subtitle: g.summary,
          metaLeft: g.englishName,
          metaRight: `ภารกิจ ${g.missions.length} ด้าน`,
          openBureau: true,
        },
        [g.shortName, ...g.missions]
      );
    }

    const groupWorksSource =
      data.groupWorks && data.groupWorks.length > 0 ? data.groupWorks : defaultGroupWorks;
    for (const gw of groupWorksSource) {
      pushEntry(
        {
          id: `bureau-work-${gw.id}`,
          domain: 'bureau',
          title: gw.title,
          subtitle: gw.description,
          metaLeft: gw.badge || 'ผลงานกลุ่มงาน',
          metaRight: gw.workDate,
          openBureau: true,
        },
        [gw.groupId, gw.mediaType]
      );
    }

    for (const msg of data.marqueeTicker?.messages || []) {
      if (!msg.active) continue;
      const isHash = msg.linkUrl?.startsWith('#');
      const isExt = msg.linkUrl?.startsWith('http');
      pushEntry({
        id: `ticker-${msg.id}`,
        domain: 'announcements',
        title: msg.text,
        subtitle: 'ประกาศข่าวสารประชาสัมพันธ์บนแถบข่าววิ่ง สตง.',
        metaLeft: data.marqueeTicker?.prefixLabel || 'ประกาศด่วน สตง.',
        targetHash: isHash ? msg.linkUrl : '#home',
        externalUrl: isExt ? msg.linkUrl : undefined,
      });
    }

    for (const k of data.knowledgeBase || []) {
      const validUrl = k.sourceUrl && k.sourceUrl.startsWith('http') ? k.sourceUrl : undefined;
      pushEntry({
        id: `kb-${k.id}`,
        domain: 'kb',
        title: k.title,
        subtitle: k.content,
        metaLeft: k.category,
        metaRight: k.dateAdded,
        externalUrl: validUrl,
      });
    }

    return entries;
  }, [data]);

  const cleanQuery = query.trim().toLowerCase();

  const { groupedResults, countsByDomain, totalResults, topResult } = useMemo(() => {
    const emptyCounts: Record<SearchDomainKey, number> = {
      timeline: 0,
      eaudit: 0,
      stories: 0,
      works: 0,
      clips: 0,
      bureau: 0,
      announcements: 0,
      kb: 0,
    };

    if (!cleanQuery) {
      return {
        groupedResults: [] as { domain: SearchDomainKey; items: SearchIndexEntry[] }[],
        countsByDomain: emptyCounts,
        totalResults: 0,
        topResult: null as SearchIndexEntry | null,
      };
    }

    const tokens = cleanQuery.split(/\s+/).filter(Boolean);
    const scoredByDomain: Record<SearchDomainKey, { entry: SearchIndexEntry; score: number }[]> = {
      timeline: [],
      eaudit: [],
      stories: [],
      works: [],
      clips: [],
      bureau: [],
      announcements: [],
      kb: [],
    };

    let grandTotal = 0;

    for (const entry of searchIndex) {
      let matchedAll = true;
      for (let i = 0; i < tokens.length; i++) {
        if (!entry.searchText.includes(tokens[i])) {
          matchedAll = false;
          break;
        }
      }
      if (!matchedAll) continue;

      let score = 0;
      if (entry.titleLower.includes(cleanQuery)) score += 60;
      for (const t of tokens) {
        if (entry.titleLower.includes(t)) score += 25;
        else if (entry.metaLower.includes(t)) score += 10;
        else score += 3;
      }

      scoredByDomain[entry.domain].push({ entry, score });
      emptyCounts[entry.domain] += 1;
      grandTotal += 1;
    }

    const groups: { domain: SearchDomainKey; items: SearchIndexEntry[] }[] = [];
    let bestOverall: { entry: SearchIndexEntry; score: number } | null = null;

    for (const domain of DOMAIN_ORDER) {
      const list = scoredByDomain[domain];
      if (list.length === 0) continue;
      list.sort((a, b) => b.score - a.score);
      if (!bestOverall || list[0].score > bestOverall.score) {
        bestOverall = list[0];
      }
      if (activeDomainFilter === 'all' || activeDomainFilter === domain) {
        groups.push({ domain, items: list.map((x) => x.entry) });
      }
    }

    return {
      groupedResults: groups,
      countsByDomain: emptyCounts,
      totalResults: grandTotal,
      topResult: bestOverall?.entry || null,
    };
  }, [cleanQuery, searchIndex, activeDomainFilter]);

  const quickPills = [
    'e-Audit 2570',
    'อาคาร สตง.',
    'ศาลอาญา',
    'เงินเยียวยา',
    'Joint SAO',
    'โดรน GIS',
    'โครงสร้างกลุ่มงาน',
    '02-271-8000',
  ];

  const handleOpenEntry = (entry: SearchIndexEntry) => {
    playDigitalSound('click');
    onClose?.();

    if (entry.openBureau && onOpenBureauStructure) {
      onOpenBureauStructure();
      return;
    }

    if (entry.externalUrl) {
      let url = entry.externalUrl.trim();
      if (!url.startsWith('http://') && !url.startsWith('https://')) {
        url = `https://${url}`;
      }
      window.open(url, '_blank', 'noopener,noreferrer');
      return;
    }

    if (entry.targetHash) {
      const el = document.querySelector(entry.targetHash);
      if (el) {
        el.scrollIntoView({ behavior: 'smooth' });
      }
    }
  };

  return (
    <div className="w-full flex flex-col gap-4">
      {/* Search Input */}
      <div className="relative flex items-center">
        <Search className="w-5 h-5 text-[var(--text-secondary)] absolute left-3.5 pointer-events-none" />
        <input
          ref={inputRef}
          type="text"
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setActiveDomainFilter('all');
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter' && topResult) {
              e.preventDefault();
              handleOpenEntry(topResult);
            }
          }}
          placeholder="ค้นหาด่วนทั่วทั้งเว็บ: ข่าว / Timeline อาคาร / e-Audit / คลิป / กลุ่มงาน..."
          className="input-clean w-full !pl-11 !pr-11 !h-[44px] !text-[15px]"
        />
        {query && (
          <button
            type="button"
            onClick={() => {
              setQuery('');
              setActiveDomainFilter('all');
              inputRef.current?.focus();
            }}
            className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-heading)] absolute right-1.5 cursor-pointer"
            title="ล้างคำค้นหา"
            aria-label="ล้างคำค้นหา"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Quick Suggestions & Domain Filter Tabs */}
      <div className="space-y-3 pb-3 border-b border-[var(--border-default)]">
        <div className="flex flex-wrap items-center justify-between gap-2 text-[13px] text-[var(--text-secondary)]">
          <span>คำค้นหายอดนิยม (ค้นหาทั่วทั้งเว็บไซต์ทันที)</span>
          <span className="tabular-nums">
            {cleanQuery
              ? `พบทั้งหมด ${totalResults} รายการ`
              : `${searchIndex.length} รายการพร้อมค้นหา`}
          </span>
        </div>

        <div className="flex flex-wrap gap-2">
          {quickPills.map((pill) => (
            <button
              key={pill}
              type="button"
              onClick={() => {
                setQuery(pill);
                setActiveDomainFilter('all');
                inputRef.current?.focus();
              }}
              className={`h-[34px] px-3 rounded-[4px] text-[13px] font-medium border transition-colors cursor-pointer ${
                query === pill
                  ? 'bg-[var(--accent-blue)] text-white border-[var(--accent-blue)]'
                  : 'bg-[var(--surface-alt)] text-[var(--text-body)] border-[var(--border-default)] hover:border-[var(--text-secondary)]'
              }`}
            >
              {pill}
            </button>
          ))}
        </div>

        {cleanQuery && totalResults > 0 && (
          <div className="flex items-center gap-5 overflow-x-auto pt-1 no-scrollbar">
            <button
              type="button"
              onClick={() => setActiveDomainFilter('all')}
              className={`shrink-0 pb-1.5 text-[14px] font-medium border-b-2 transition-colors cursor-pointer ${
                activeDomainFilter === 'all'
                  ? 'border-[var(--accent-blue)] text-[var(--text-heading)]'
                  : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-heading)]'
              }`}
            >
              ทั้งหมด ({totalResults})
            </button>
            {DOMAIN_ORDER.filter((d) => countsByDomain[d] > 0).map((d) => (
              <button
                key={d}
                type="button"
                onClick={() => setActiveDomainFilter(d)}
                className={`shrink-0 pb-1.5 text-[14px] font-medium border-b-2 transition-colors cursor-pointer ${
                  activeDomainFilter === d
                    ? 'border-[var(--accent-blue)] text-[var(--text-heading)]'
                    : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-heading)]'
                }`}
              >
                {DOMAIN_META[d].shortLabel} ({countsByDomain[d]})
              </button>
            ))}
          </div>
        )}
      </div>

      {/* Results Area */}
      <div className="max-h-[56vh] overflow-y-auto pr-1 space-y-6">
        {cleanQuery ? (
          totalResults === 0 ? (
            <div className="py-10 text-center space-y-2">
              <p className="text-[15px] font-medium text-[var(--text-heading)]">
                ไม่พบข้อมูลที่ตรงกับ &ldquo;{query}&rdquo; ในเว็บไซต์
              </p>
              <p className="text-[14px] text-[var(--text-secondary)]">
                ลองค้นหาคำว่า &ldquo;e-Audit&rdquo;, &ldquo;อาคาร&rdquo;, &ldquo;ศาลอาญา&rdquo;, &ldquo;โดรน&rdquo;, หรือ &ldquo;กลุ่มงาน&rdquo;
              </p>
            </div>
          ) : (
            groupedResults.map((group) => {
              const meta = DOMAIN_META[group.domain];
              const isExpanded = Boolean(expandedDomains[group.domain]);
              const initialLimit = activeDomainFilter === group.domain ? 24 : 6;
              const visibleItems = isExpanded ? group.items : group.items.slice(0, initialLimit);
              const hiddenCount = group.items.length - visibleItems.length;

              return (
                <div key={group.domain} className="space-y-3">
                  <div className="flex items-center justify-between gap-2">
                    <div className="flex items-center gap-2 text-[14px] font-medium text-[var(--text-heading)]">
                      {renderDomainIcon(group.domain)}
                      <span>
                        {meta.label} ({group.items.length})
                      </span>
                    </div>
                    {hiddenCount > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedDomains((prev) => ({ ...prev, [group.domain]: true }))
                        }
                        className="text-[13px] text-[var(--accent-blue)] hover:underline font-medium cursor-pointer"
                      >
                        ดูทั้งหมดอีก {hiddenCount} รายการ ›
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                    {visibleItems.map((entry) => (
                      <button
                        key={entry.id}
                        type="button"
                        onClick={() => handleOpenEntry(entry)}
                        className="text-left w-full p-4 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] hover:border-[var(--accent-blue)] transition-colors cursor-pointer group/res"
                      >
                        <div className="flex items-center justify-between gap-2 text-[13px] text-[var(--text-secondary)] mb-1.5">
                          <span className="truncate">{entry.metaLeft}</span>
                          <span className="shrink-0 inline-flex items-center gap-1">
                            {entry.metaRight && <span>{entry.metaRight}</span>}
                            {entry.externalUrl ? (
                              <ExternalLink className="w-3.5 h-3.5" />
                            ) : (
                              <ArrowRight className="w-3.5 h-3.5 group-hover/res:translate-x-0.5 transition-transform" />
                            )}
                          </span>
                        </div>
                        <h4 className="text-[15px] leading-[24px] font-medium text-[var(--text-heading)] line-clamp-1 group-hover/res:text-[var(--accent-blue)] transition-colors">
                          {entry.title}
                        </h4>
                        <p className="text-[13px] leading-[20px] text-[var(--text-secondary)] line-clamp-2 mt-1">
                          {entry.subtitle}
                        </p>
                      </button>
                    ))}
                  </div>
                </div>
              );
            })
          )
        ) : (
          <div className="py-6 text-center space-y-1.5">
            <p className="text-[15px] font-medium text-[var(--text-heading)]">
              พิมพ์คำค้นหาเพื่อค้นหาข้อมูลทุกส่วนในเว็บไซต์ทันที ({searchIndex.length} รายการ)
            </p>
            <p className="text-[14px] text-[var(--text-secondary)]">
              ครอบคลุม ข่าวสาร · คลังสื่อดิจิทัล · Timeline อาคาร สตง. · ข้อมูล e-Audit 2570 · โครงสร้าง 4 กลุ่มงาน · คลิปไวรัล
            </p>
          </div>
        )}
      </div>
    </div>
  );
};
