import React, { useState, useEffect, useRef, Suspense, lazy } from 'react';
import { ThreeCanvas } from './components/ThreeCanvas';
import { Navbar } from './components/Navbar';
import { HeroSection } from './components/HeroSection';
import { BuildingIncidentSection } from './components/BuildingIncidentSection';
import { PublishedWorksSection } from './components/PublishedWorksSection';
import { PublicInterestSection } from './components/PublicInterestSection';
import { Footer } from './components/Footer';

const AIChatbotWidget = lazy(() =>
  import('./components/AIChatbotWidget').then((m) => ({ default: m.AIChatbotWidget }))
);
const BureauStructureModal = lazy(() =>
  import('./components/BureauStructureModal').then((m) => ({ default: m.BureauStructureModal }))
);
import {
  defaultMarqueeTicker,
  fetchLatestPublicAppDataWithStatus,
  fetchFullPublishedWorksArchive,
  getCachedAppDataSnapshot,
  loadCachedAppDataSnapshotAsync,
  saveCachedAppDataSnapshot,
  type PublishedWorksCounts,
} from './firebase';
import { initialData } from './data/initialAppData';
import { AppData } from './types';
import { Network, ChevronRight, AlertTriangle } from 'lucide-react';
import { recordVisitorVisit } from './utils/analytics';
export default function App() {
  const [hasHydratedLiveData, setHasHydratedLiveData] = useState<boolean>(() =>
    Boolean(getCachedAppDataSnapshot())
  );
  const [data, setData] = useState<AppData>(() => {
    const cached = getCachedAppDataSnapshot();
    return cached ? { ...initialData, ...cached } : initialData;
  });
  const [firestoreQuotaExceeded, setFirestoreQuotaExceeded] = useState(false);
  const [isSyncingWorks, setIsSyncingWorks] = useState(false);
  const [remoteWorksTotal, setRemoteWorksTotal] = useState<number | null>(null);
  const [remoteWorksCounts, setRemoteWorksCounts] = useState<PublishedWorksCounts | null>(null);
  const [fullArchiveLoaded, setFullArchiveLoaded] = useState(false);
  const fullArchiveInFlightRef = useRef<Promise<void> | null>(null);
  const triggerPublicSyncRef = useRef<((forceRefresh?: boolean) => void) | null>(null);
  const dataRef = useRef<AppData>(data);
  useEffect(() => {
    dataRef.current = data;
  }, [data]);

  const isChatbotEnabled = data.chatbotSettings?.enabled ?? true;
  // Default: icon button only (closed window)
  const [isChatbotOpen, setIsChatbotOpen] = useState(false);

  // Sync chatbot enabled state: if disabled in settings, ensure chat window is closed
  useEffect(() => {
    if (data.chatbotSettings?.enabled === false) {
      setIsChatbotOpen(false);
    }
  }, [data.chatbotSettings?.enabled]);

  const [externalChatPrompt, setExternalChatPrompt] = useState<string | null>(null);
  const [isBureauModalOpen, setIsBureauModalOpen] = useState(false);

  // Check URL hash for direct links to bureau structure (#org-structure, #bureau-structure)
  useEffect(() => {
    const checkHash = () => {
      if (typeof window === 'undefined') return;
      const hash = window.location.hash.toLowerCase();
      const search = window.location.search.toLowerCase();
      if (
        hash === '#org-structure' ||
        hash === '#bureau-structure' ||
        search.includes('view=structure')
      ) {
        setIsBureauModalOpen(true);
      }
    };

    checkHash();
    window.addEventListener('hashchange', checkHash);
    return () => window.removeEventListener('hashchange', checkHash);
  }, []);

  const handleOpenBureauStructure = () => {
    setIsBureauModalOpen(true);
    if (typeof window !== 'undefined') {
      window.history.pushState(null, '', '#org-structure');
    }
  };

  const handleCloseBureauStructure = () => {
    setIsBureauModalOpen(false);
    if (typeof window !== 'undefined') {
      const hash = window.location.hash.toLowerCase();
      if (hash === '#org-structure' || hash === '#bureau-structure') {
        window.history.pushState(null, '', window.location.pathname);
      }
    }
  };

  // Ensure page always opens at the very top on initial visit unless a specific section hash is provided
  useEffect(() => {
    if (typeof window !== 'undefined' && !window.location.hash) {
      if ('scrollRestoration' in window.history) {
        window.history.scrollRestoration = 'manual';
      }
      window.scrollTo(0, 0);
    }
  }, []);

  // Initialize and synchronize public collections with Firebase Firestore
  // Uses 1-doc revision check (settings/mockup_version) + localStorage cache to minimize daily read units.
  useEffect(() => {
    let isDisposed = false;
    let lastSyncTime = Date.now();
    let hasReceivedLiveData = false;
    let hasAppliedCacheSnapshot = Boolean(getCachedAppDataSnapshot());

    const applyUpdate = (
      partial: Partial<AppData>,
      options?: {
        revision?: string;
        skipCacheSave?: boolean;
        complete?: boolean;
        coverReady?: boolean;
        counts?: PublishedWorksCounts | null;
      }
    ) => {
      if (isDisposed || Object.keys(partial).length === 0) return;
      setHasHydratedLiveData(true);
      setData((prev) => {
        const next = { ...prev, ...partial };
        if (!options?.skipCacheSave) {
          saveCachedAppDataSnapshot(next, options?.revision, {
            complete: options?.complete,
            coverReady: options?.coverReady,
            counts: options?.counts,
          });
        }
        return next;
      });
    };

    // Fast asynchronous IndexedDB hydration for cached cover or full archive snapshots
    if (!hasAppliedCacheSnapshot) {
      void loadCachedAppDataSnapshotAsync().then((idbCached) => {
        if (isDisposed || hasReceivedLiveData || !idbCached) return;
        hasAppliedCacheSnapshot = true;
        if (Array.isArray(idbCached.publishedWorks) && idbCached.publishedWorks.length > 500) {
          setFullArchiveLoaded(true);
        }
        applyUpdate(idbCached, { skipCacheSave: true });
      });
    }

    const runPublicSync = (forceRefresh = false) => {
      if (!isDisposed) {
        setIsSyncingWorks(true);
      }
      return fetchLatestPublicAppDataWithStatus({
        forceRefresh,
        onWorksProgress: (coverWorks, done) => {
          if (isDisposed || coverWorks.length === 0) return;
          hasReceivedLiveData = true;
          setData((prev) => {
            if (prev.publishedWorks.length > coverWorks.length && !forceRefresh) {
              return prev;
            }
            return { ...prev, publishedWorks: coverWorks };
          });
          setHasHydratedLiveData(true);
          if (done) {
            setIsSyncingWorks(false);
          }
        },
      })
        .then((res) => {
          if (isDisposed) return;
          setIsSyncingWorks(false);
          setFirestoreQuotaExceeded(res.quotaExceeded);
          if (typeof res.remoteWorksCount === 'number') {
            setRemoteWorksTotal(res.remoteWorksCount);
          }
          if (res.worksCounts) {
            setRemoteWorksCounts(res.worksCounts);
          }
          if (res.worksComplete) {
            setFullArchiveLoaded(true);
          }
          if (res.fromCacheRevision) {
            if (!hasAppliedCacheSnapshot && !hasReceivedLiveData && Object.keys(res.data).length > 0) {
              hasAppliedCacheSnapshot = true;
              applyUpdate(res.data, { skipCacheSave: true });
            } else {
              setHasHydratedLiveData(true);
            }
            return;
          }
          if (Object.keys(res.data).length > 0) {
            hasReceivedLiveData = true;
            applyUpdate(res.data, {
              revision: res.revision,
              skipCacheSave: !res.coverReady && !res.worksComplete && res.quotaExceeded,
              complete: Boolean(res.worksComplete),
              coverReady: Boolean(res.coverReady),
              counts: res.worksCounts ?? null,
            });
          } else if (res.quotaExceeded) {
            setHasHydratedLiveData(true);
          }
        })
        .catch(() => {
          if (!isDisposed) setIsSyncingWorks(false);
        });
    };

    triggerPublicSyncRef.current = (forceRefresh = false) => {
      void runPublicSync(forceRefresh);
    };

    // Safety fallback if visitor is completely offline on very first visit
    const offlineFallbackTimer = window.setTimeout(() => {
      if (!isDisposed) {
        setHasHydratedLiveData(true);
      }
    }, 3500);

    // 1. Immediate parallel Cover-First REST fetch (~140 docs + real counts)
    void runPublicSync(false);

    // 2. Lightweight 1-doc sentinel re-check when user switches back to tab or regains network
    const handleRevalidate = () => {
      if (typeof document !== 'undefined' && document.visibilityState === 'hidden') return;
      const now = Date.now();
      if (now - lastSyncTime < 30_000) return;
      lastSyncTime = now;
      void runPublicSync(false);
    };

    window.addEventListener('visibilitychange', handleRevalidate);
    window.addEventListener('online', handleRevalidate);

    // 3. Record local-only visit count (no Firestore writes)
    recordVisitorVisit();

    return () => {
      isDisposed = true;
      window.clearTimeout(offlineFallbackTimer);
      window.removeEventListener('visibilitychange', handleRevalidate);
      window.removeEventListener('online', handleRevalidate);
    };
  }, []);

  // Pre-warm and pre-decode site images once live data hydrates so scrolling up/down is instantaneous
  const prewarmedImageUrlsRef = useRef<Set<string>>(new Set());
  useEffect(() => {
    if (!hasHydratedLiveData || typeof window === 'undefined') return;

    const candidates: string[] = [];
    for (const s of data.heroStories || []) {
      if (s.imageUrl) candidates.push(s.imageUrl);
    }
    for (const w of data.publishedWorks || []) {
      if (w.imageUrl) candidates.push(w.imageUrl);
    }
    for (const t of data.incidentTimeline || []) {
      if (t.imageUrl) candidates.push(t.imageUrl);
    }

    const toPrewarm = candidates
      .filter((url) => typeof url === 'string' && url.length > 0 && !url.startsWith('data:') && !prewarmedImageUrlsRef.current.has(url))
      .slice(0, 32);

    if (toPrewarm.length === 0) return;

    const timerId = window.setTimeout(() => {
      toPrewarm.forEach((url) => {
        prewarmedImageUrlsRef.current.add(url);
        const img = new Image();
        img.referrerPolicy = 'no-referrer';
        img.decoding = 'async';
        img.src = url;
        if (typeof img.decode === 'function') {
          img.decode().catch(() => null);
        }
      });
    }, 120);

    return () => window.clearTimeout(timerId);
  }, [
    hasHydratedLiveData,
    data.heroStories,
    data.publishedWorks,
    data.incidentTimeline,
  ]);



  const handleLoadFullArchive = (forceRefresh = false) => {
    if (fullArchiveLoaded && !forceRefresh) return;
    if (fullArchiveInFlightRef.current) return;
    setIsSyncingWorks(true);
    setFirestoreQuotaExceeded(false);

    const task = fetchFullPublishedWorksArchive({
      forceRefresh,
      currentAppData: dataRef.current,
      onProgress: (works) => {
        if (works.length > 0) {
          setData((prev) => {
            if (works.length < prev.publishedWorks.length && !forceRefresh) return prev;
            return { ...prev, publishedWorks: works };
          });
        }
      },
    })
      .then((res) => {
        setFirestoreQuotaExceeded(res.quotaExceeded);
        if (typeof res.remoteTotal === 'number') {
          setRemoteWorksTotal(res.remoteTotal);
        }
        if (res.items.length > 0) {
          setData((prev) => {
            if (res.items.length < prev.publishedWorks.length && !forceRefresh) return prev;
            return { ...prev, publishedWorks: res.items };
          });
        }
        if (res.complete) {
          setFullArchiveLoaded(true);
        }
      })
      .finally(() => {
        setIsSyncingWorks(false);
        fullArchiveInFlightRef.current = null;
      });

    fullArchiveInFlightRef.current = task;
  };

  const handleAskAi = (promptText: string) => {
    if (!isChatbotEnabled) return;
    setExternalChatPrompt(promptText);
    setIsChatbotOpen(true);
  };

  return (
    <div className="relative min-h-screen overflow-x-clip bg-[var(--surface-bg)] text-[var(--ink-body)] transition-colors duration-200">
      {/* Ambient Architectural Background (intentionally empty in clean theme) */}
      <ThreeCanvas />

      {/* Main Content Layer */}
      <div className="relative z-10 flex flex-col min-h-screen">
        <Navbar
          onOpenBureauStructure={handleOpenBureauStructure}
          searchData={data}
        />

        <main className="flex-1">
          {firestoreQuotaExceeded && data.publishedWorks.length <= initialData.publishedWorks.length && (
            <div className="w-full bg-[var(--surface-alt)] border-b border-[var(--border-default)]">
              <div
                role="status"
                className="section-shell py-2.5 flex items-start gap-2.5 text-[13px] text-[var(--ink-body)]"
              >
                <AlertTriangle className="w-4 h-4 stroke-[1.5] text-[#B45309] dark:text-[#FBBF24] shrink-0 mt-1" />
                <div className="leading-[1.6]">
                  <span className="font-medium text-[var(--ink-heading)]">
                    ฐานข้อมูลใช้งานโควตาการอ่านฟรีรายวันครบกำหนดชั่วคราว (ข้อมูลที่อัปเดตทั้งหมดยังคงปลอดภัยในระบบ)
                  </span>{' '}
                  <span className="text-[var(--ink-secondary)]">
                    ระบบจะรีเซ็ตโควตาการอ่านใหม่โดยอัตโนมัติในรอบวันถัดไป (หลัง 00:00 น. เวลา Pacific / ประมาณ 15:00 น. เวลาไทย) ขณะนี้หน้าเว็บจึงแสดงข้อมูลสำรองชั่วคราว
                  </span>
                </div>
              </div>
            </div>
          )}
          {!hasHydratedLiveData ? (
            <div className="w-full space-y-6 pb-12" aria-busy="true" aria-label="กำลังโหลดข้อมูล">
              <div className="h-10 w-full bg-[var(--surface-alt)] border-b border-[var(--border-default)]" />
              <div className="w-full h-[70vh] sm:h-[80vh] bg-[var(--surface-alt)]" />
              <div className="section-shell space-y-3">
                <div className="h-7 w-2/3 sm:w-1/2 rounded-[4px] bg-[var(--surface-alt)]" />
                <div className="h-4 w-1/3 rounded-[4px] bg-[var(--surface-alt)]" />
              </div>
            </div>
          ) : (
            <>
              {/* 1. Hero Carousel พร้อมแถบประกาศวิ่ง Marquee Ticker */}
              <HeroSection
                stories={data.heroStories || []}
                marqueeTicker={data.marqueeTicker || defaultMarqueeTicker}
              />

              {/* 2. คลังสื่อดิจิทัล & วารสาร */}
              <PublishedWorksSection
                works={data.publishedWorks}
                isSyncing={isSyncingWorks}
                remoteTotal={remoteWorksTotal}
                remoteCounts={remoteWorksCounts}
                fullArchiveLoaded={fullArchiveLoaded}
                quotaInterrupted={
                  firestoreQuotaExceeded &&
                  (remoteWorksTotal === null || data.publishedWorks.length < remoteWorksTotal)
                }
                onLoadFullArchive={() => handleLoadFullArchive(false)}
                onRetryLoad={() => {
                  if (data.publishedWorks.length > 30) {
                    handleLoadFullArchive(true);
                  } else {
                    triggerPublicSyncRef.current?.(true);
                  }
                }}
              />

              {/* 3. ศูนย์ข้อมูลสถานการณ์ฉุกเฉินและวิศวกรรมโครงสร้าง สตง. */}
              <BuildingIncidentSection
                timeline={data.incidentTimeline}
                onAskAiAboutIncident={() =>
                  handleAskAi('ช่วยสรุปข้อเท็จจริงและมาตรการความปลอดภัยจากเหตุการณ์อาคาร สตง. ทรุดตัว')
                }
              />

              {/* 6. ข้อมูล e-Audit */}
              <PublicInterestSection />
            </>
          )}

          {/* Quick End CTA Strip: รู้จัก 4 กลุ่มงานของเรา */}
          <section
            id="org-structure"
            className="w-full py-14 sm:py-24 bg-[var(--surface-alt)] border-t border-[var(--border-default)]"
          >
            <div className="section-shell">
              <div className="flex flex-col md:flex-row md:items-center justify-between gap-6 rounded-[12px] border border-[var(--border-gold)] bg-[var(--surface-bg)] p-6 sm:p-8 shadow-[0_4px_16px_rgba(15,23,42,0.06)] dark:shadow-[0_4px_16px_rgba(0,0,0,0.4)]">
                <div className="flex items-start gap-4 max-w-2xl">
                  <Network className="w-5 h-5 stroke-[1.5] text-[var(--ink-heading)] shrink-0 mt-1.5" />
                  <div className="space-y-1">
                    <h3 className="text-[20px] sm:text-[24px] font-medium leading-[1.4] text-[var(--ink-heading)]">
                      รู้จัก 4 กลุ่มงานของเรา · สำนักประชาสัมพันธ์และสื่อสารองค์กร
                    </h3>
                    <p className="text-[15px] sm:text-[16px] text-[var(--ink-secondary)] leading-[1.65]">
                      ดูแผนผังโครงสร้างภายในและบทบาทภารกิจหลักของแต่ละกลุ่มงานแบบเต็มจอ
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleOpenBureauStructure}
                  className="btn-primary shrink-0 self-start md:self-center"
                >
                  <span>เปิดดูโครงสร้างและภารกิจ</span>
                  <ChevronRight className="w-4 h-4 stroke-[1.5]" />
                </button>
              </div>
            </div>
          </section>
        </main>

        <Footer />

        {/* Full-Screen Bureau Structure Modal (Lazy-loaded on demand) */}
        {isBureauModalOpen && (
          <Suspense fallback={null}>
            <BureauStructureModal
              isOpen={isBureauModalOpen}
              onClose={handleCloseBureauStructure}
              data={data}
              isAdminLoggedIn={false}
            />
          </Suspense>
        )}

        {/* Floating Compact AI Chatbot Widget (Lazy-loaded after initial Hero paint) */}
        {isChatbotEnabled && (
          <Suspense fallback={null}>
            <AIChatbotWidget
              isOpen={isChatbotOpen}
              onToggle={() => setIsChatbotOpen(!isChatbotOpen)}
              externalPrompt={externalChatPrompt}
              onClearExternalPrompt={() => setExternalChatPrompt(null)}
              welcomeMessage={data.chatbotSettings?.welcomeMessage}
              appData={data}
            />
          </Suspense>
        )}
      </div>
    </div>
  );
}
