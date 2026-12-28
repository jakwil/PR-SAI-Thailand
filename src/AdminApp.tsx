import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  ShieldCheck,
  ExternalLink,
  LogOut,
  LayoutDashboard,
  RefreshCw,
  Database,
  AlertTriangle,
} from 'lucide-react';
import { AdminPanel } from './components/AdminPanel';
import { AdminAuthModal } from './components/AdminAuthModal';
import { AdminPWAInstallButton } from './components/AdminPWAInstallButton';
import { AdminOfflineIndicator } from './components/AdminOfflineIndicator';
import {
  auth,
  onAuthStateChanged,
  isAuthorizedAdminEmail,
  isPasscodeExemptAdminEmail,
  signOutAdmin,
  defaultMusicSettings,
  defaultChatbotSettings,
  defaultMarqueeTicker,
  fetchFullAdminAppData,
  subscribeToAppData,
  subscribeToAdminData,
  syncAllDataToFirestore,
  getAdminAuthHeaders,
  loadCachedAppDataSnapshotAsync,
  saveCachedAppDataSnapshot,
  looksLikeDefaultSeedWorks,
} from './firebase';
import { AppData } from './types';

const ADMIN_VERIFIED_SESSION_KEY = 'sai_admin_verified_email';
const DEFAULT_PUBLIC_SITE_URL = 'https://pr-sai-thailand.pages.dev';

function getPublicSiteUrl(): string {
  const configured = import.meta.env.VITE_PUBLIC_SITE_URL;
  if (configured && typeof configured === 'string' && configured.trim()) {
    return configured.trim();
  }
  if (typeof window !== 'undefined' && window.location.pathname.startsWith('/admin')) {
    return '/';
  }
  return DEFAULT_PUBLIC_SITE_URL;
}

const EMPTY_ADMIN_DATA: AppData = {
  heroStories: [],
  knowledgeBase: [],
  publishedWorks: [],
  viralClips: [],
  incidentTimeline: [],
  musicSettings: defaultMusicSettings,
  chatbotSettings: defaultChatbotSettings,
  marqueeTicker: defaultMarqueeTicker,
};

function isRealCachedSnapshot(cached: Partial<AppData> | null): cached is Partial<AppData> {
  if (!cached || typeof cached !== 'object') return false;
  if (Array.isArray(cached.publishedWorks) && cached.publishedWorks.length > 0) {
    return !looksLikeDefaultSeedWorks(cached.publishedWorks);
  }
  return false;
}

export default function AdminApp() {
  const [data, setData] = useState<AppData>(EMPTY_ADMIN_DATA);
  const [hasLoadedRealData, setHasLoadedRealData] = useState(false);
  const [isCheckingAuth, setIsCheckingAuth] = useState(true);
  const [isAdminLoggedIn, setIsAdminLoggedIn] = useState(false);
  const [adminEmail, setAdminEmail] = useState<string | null>(null);
  const [isAdminPanelOpen, setIsAdminPanelOpen] = useState(true);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncProgressText, setSyncProgressText] = useState<string>('กำลังเชื่อมต่อฐานข้อมูลหลัก...');
  const [loadError, setLoadError] = useState<string | null>(null);
  const [quotaExceeded, setQuotaExceeded] = useState(false);
  const [lastSyncedAt, setLastSyncedAt] = useState<string | null>(null);
  const [reloadNonce, setReloadNonce] = useState(0);
  const forceRefreshRef = useRef(false);
  const hasLoadedRealDataRef = useRef(false);
  hasLoadedRealDataRef.current = hasLoadedRealData;

  // Monitor Firebase Auth session and verify admin authorization
  useEffect(() => {
    const unsubAuth = onAuthStateChanged(auth, (user) => {
      const email = user?.email?.trim().toLowerCase() || '';
      const verifiedEmail =
        typeof window !== 'undefined' ? window.sessionStorage.getItem(ADMIN_VERIFIED_SESSION_KEY) : null;

      if (user && isAuthorizedAdminEmail(email)) {
        if (verifiedEmail === email || isPasscodeExemptAdminEmail(email)) {
          if (typeof window !== 'undefined') {
            window.sessionStorage.setItem(ADMIN_VERIFIED_SESSION_KEY, email);
          }
          setIsAdminLoggedIn(true);
          setAdminEmail(email);
          setIsAdminPanelOpen(true);
        } else {
          setIsAdminLoggedIn(false);
          setAdminEmail(null);
        }
      } else {
        setIsAdminLoggedIn(false);
        setAdminEmail(null);
      }
      setIsCheckingAuth(false);
    });

    return () => unsubAuth();
  }, []);

  // Load real Firestore data via revision-checked REST POST :runQuery + IndexedDB cache
  // (Only attaches live listeners after REST succeeds without quota errors to save daily read units.)
  useEffect(() => {
    if (!isAdminLoggedIn || !adminEmail || !isAuthorizedAdminEmail(adminEmail)) return;
    const currentEmail = auth.currentUser?.email?.trim().toLowerCase() || '';
    if (currentEmail !== adminEmail) return;

    let isDisposed = false;
    let unsubPublic: (() => void) | null = null;
    let unsubAdmin: (() => void) | null = null;
    const shouldForceRefresh = forceRefreshRef.current;
    forceRefreshRef.current = false;

    setIsSyncing(true);
    setLoadError(null);
    setQuotaExceeded(false);
    setSyncProgressText('กำลังโหลดข้อมูลจริงจากฐานข้อมูล Firestore...');

    // 1. Fast IndexedDB hydration (real snapshots only — never mockups)
    void loadCachedAppDataSnapshotAsync().then((idbCached) => {
      if (isDisposed || !isRealCachedSnapshot(idbCached)) return;
      setData((prev) => {
        if (prev.publishedWorks.length >= (idbCached.publishedWorks?.length || 0) && prev.publishedWorks.length > 0) {
          return prev;
        }
        return {
          ...prev,
          ...idbCached,
          heroStories: Array.isArray(idbCached.heroStories) ? idbCached.heroStories : prev.heroStories,
          knowledgeBase: Array.isArray(idbCached.knowledgeBase) ? idbCached.knowledgeBase : prev.knowledgeBase,
          publishedWorks: Array.isArray(idbCached.publishedWorks) ? idbCached.publishedWorks : prev.publishedWorks,
          viralClips: Array.isArray(idbCached.viralClips) ? idbCached.viralClips : prev.viralClips,
          incidentTimeline: Array.isArray(idbCached.incidentTimeline)
            ? idbCached.incidentTimeline
            : prev.incidentTimeline,
        };
      });
      setHasLoadedRealData(true);
    });

    // 2. Revision-checked full REST fetch across all 5 collections + settings
    void fetchFullAdminAppData({
      forceRefresh: shouldForceRefresh,
      onPartial: (partial) => {
        if (isDisposed) return;
        setData((prev) => ({
          ...prev,
          ...partial,
        }));
        setSyncProgressText('กำลังโหลดคลังสื่อ Media Library ทั้งหมด...');
      },
      onWorksProgress: (works, done) => {
        if (isDisposed) return;
        if (works.length > 0) {
          setData((prev) => ({
            ...prev,
            publishedWorks: works,
          }));
          setHasLoadedRealData(true);
          setSyncProgressText(
            done
              ? `โหลดข้อมูลจริงครบ ${works.length.toLocaleString('th-TH')} รายการแล้ว`
              : `กำลังโหลด Media Library... (${works.length.toLocaleString('th-TH')} รายการ)`
          );
        }
      },
    }).then((res) => {
      if (isDisposed) return;
      setIsSyncing(false);
      setQuotaExceeded(res.quotaExceeded);

      if (Object.keys(res.data).length > 0) {
        setData((prev) => ({
          ...prev,
          ...res.data,
        }));
        setHasLoadedRealData(true);
        setLastSyncedAt(new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }));
      }

      if (res.error) {
        setLoadError(res.error);
      } else if (res.data.publishedWorks && res.data.publishedWorks.length === 0 && res.remoteWorksCount && res.remoteWorksCount > 0) {
        setLoadError(`ไม่สามารถดึงรายการ Media Library (${res.remoteWorksCount.toLocaleString('th-TH')} รายการ) ได้ กรุณาลองโหลดใหม่อีกครั้ง`);
      }

      // Attach lightweight live listeners only when Firestore is healthy (avoids burning 429 quota)
      if (!res.quotaExceeded && !res.error) {
        unsubPublic = subscribeToAppData(
          (partial) => {
            if (isDisposed) return;
            setData((prev) => {
              const next = { ...prev, ...partial };
              if (hasLoadedRealDataRef.current && next.publishedWorks.length > 0 && !looksLikeDefaultSeedWorks(next.publishedWorks)) {
                saveCachedAppDataSnapshot(next);
              }
              return next;
            });
            setLastSyncedAt(new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }));
          },
          {
            skipPublishedWorks: true,
            onError: (_err, path) => {
              console.warn('Admin live listener warning on:', path);
            },
          }
        );

        unsubAdmin = subscribeToAdminData((partial) => {
          if (isDisposed) return;
          setData((prev) => ({ ...prev, ...partial }));
        });
      }
    });

    return () => {
      isDisposed = true;
      unsubPublic?.();
      unsubAdmin?.();
    };
  }, [isAdminLoggedIn, adminEmail, reloadNonce]);

  const handleAuthSuccess = (email: string) => {
    const normalized = email.trim().toLowerCase();
    if (typeof window !== 'undefined') {
      window.sessionStorage.setItem(ADMIN_VERIFIED_SESSION_KEY, normalized);
    }
    setAdminEmail(normalized);
    setIsAdminLoggedIn(true);
    setIsAdminPanelOpen(true);
  };

  const handleLogout = async () => {
    if (typeof window !== 'undefined') {
      window.sessionStorage.removeItem(ADMIN_VERIFIED_SESSION_KEY);
    }
    setIsAdminLoggedIn(false);
    setAdminEmail(null);
    setIsAdminPanelOpen(false);
    setHasLoadedRealData(false);
    setData(EMPTY_ADMIN_DATA);
    setLoadError(null);
    await signOutAdmin().catch(() => null);
  };

  const handleRetrySync = useCallback(() => {
    forceRefreshRef.current = true;
    setReloadNonce((n) => n + 1);
  }, []);

  const handleUpdateData = useCallback(
    async (newData: AppData, options?: { skipFirestoreSync?: boolean }) => {
      if (!hasLoadedRealDataRef.current && !options?.skipFirestoreSync) {
        throw new Error('กรุณารอให้ระบบโหลดข้อมูลจริงจากฐานข้อมูลเสร็จก่อนบันทึก');
      }

      setData(newData);
      if (
        hasLoadedRealDataRef.current &&
        Array.isArray(newData.publishedWorks) &&
        newData.publishedWorks.length > 0 &&
        !looksLikeDefaultSeedWorks(newData.publishedWorks)
      ) {
        saveCachedAppDataSnapshot(newData);
      }

      if (!options?.skipFirestoreSync) {
        await syncAllDataToFirestore(newData);
      }

      if (auth.currentUser && hasLoadedRealDataRef.current) {
        const authHeaders = await getAdminAuthHeaders();
        fetch('/api/data', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json', ...authHeaders },
          body: JSON.stringify(newData),
        }).catch(() => null);
      }
      setLastSyncedAt(new Date().toLocaleTimeString('th-TH', { hour: '2-digit', minute: '2-digit' }));
    },
    []
  );

  // Loading auth state
  if (isCheckingAuth) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-[#0B204A] via-[#133372] to-[#0B204A] text-white p-6">
        <RefreshCw className="w-8 h-8 animate-spin text-[#D4B46A] mb-4" />
        <p className="text-[15px] text-white/85">กำลังตรวจสอบสิทธิ์ผู้ดูแลระบบ...</p>
      </div>
    );
  }

  // Dedicated Sign-In view (no public news / no biometric button)
  if (!isAdminLoggedIn) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-[#0B204A] via-[#153678] to-[#0B204A] flex flex-col">
        <header className="w-full h-16 px-6 border-b border-[#D4B46A]/60 bg-[#0B204A]/70 backdrop-blur flex items-center justify-between text-white">
          <div className="flex items-center gap-3 min-w-0">
            <img
              src="https://i.postimg.cc/90TgPftw/Untitled-design-2026-10-13T095211-499.png"
              alt="โลโก้ สตง."
              referrerPolicy="no-referrer"
              className="h-8 w-auto object-contain shrink-0"
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
            <div className="leading-tight min-w-0">
              <div className="text-[15px] font-semibold truncate">PR - SAI Thailand · Admin Console</div>
              <div className="text-[12px] text-[#E5C97B] truncate">ระบบจัดการข้อมูลแยกส่วนสำหรับผู้ดูแลระบบ</div>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <AdminPWAInstallButton variant="dark" />
            <a
              href={getPublicSiteUrl()}
              className="hidden sm:inline-flex items-center gap-1.5 px-3.5 h-9 rounded-[6px] border border-[#D4B46A]/70 text-[13px] font-medium text-white hover:bg-white/10 transition-colors"
            >
              <span>กลับหน้าเว็บประชาชน</span>
              <ExternalLink className="w-3.5 h-3.5" />
            </a>
          </div>
        </header>

        <main className="flex-1 flex items-center justify-center p-4">
          <div className="w-full max-w-md space-y-4">
            <div className="text-center text-white space-y-1.5 mb-2">
              <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/10 border border-[#D4B46A]/60 text-[#F3DFA6] text-[12px] font-medium">
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Restricted Access · MFA Recommended</span>
              </div>
              <h1 className="text-[22px] font-semibold tracking-tight !text-white">
                เข้าสู่ระบบผู้ดูแล PR - SAI Thailand
              </h1>
              <p className="text-[14px] text-white/75 leading-relaxed">
                เชื่อมต่อฐานข้อมูลหลักชุดเดียวกับเว็บประชาชน กรุณายืนยันตัวตนด้วยบัญชีผู้ดูแลระบบที่ได้รับอนุญาต
              </p>
            </div>

            <AdminAuthModal
              isOpen={true}
              embedded={true}
              hideClose={true}
              onClose={() => {
                if (typeof window !== 'undefined') {
                  window.location.href = getPublicSiteUrl();
                }
              }}
              onAuthSuccess={handleAuthSuccess}
            />
          </div>
        </main>
        <AdminOfflineIndicator />
      </div>
    );
  }

  // Wait for first real Firestore payload (never flash or allow editing mockup data)
  if (!hasLoadedRealData) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center bg-gradient-to-br from-[#0B204A] via-[#133372] to-[#0B204A] text-white p-6">
        <div className="max-w-lg w-full rounded-[16px] bg-white/10 border border-white/25 backdrop-blur p-8 text-center space-y-5 shadow-2xl">
          {loadError ? (
            <>
              <div className="w-12 h-12 mx-auto rounded-full bg-amber-500/20 border border-amber-300/70 flex items-center justify-center text-amber-200">
                <AlertTriangle className="w-6 h-6" />
              </div>
              <div className="space-y-2.5">
                <h1 className="text-[20px] font-semibold !text-white">
                  {quotaExceeded
                    ? 'โควตาการอ่านรายวันของฐานข้อมูลเต็มชั่วคราว (429)'
                    : 'ไม่สามารถโหลดข้อมูลจริงได้ชั่วคราว'}
                </h1>
                <p className="text-[14px] text-white/90 leading-relaxed">
                  {quotaExceeded
                    ? 'ข้อมูลจริงทั้งหมดยังคงปลอดภัยในระบบ (Media Library 2,169 รายการ) ฐานข้อมูลนี้เป็น Free-tier database ที่จำกัด 50,000 อ่าน/วัน โดยจะรีเซ็ตโควตาอัตโนมัติเวลาประมาณ 15:00 น. (เวลาไทย)'
                    : 'ระบบหยุดแสดงข้อมูลจำลองเพื่อป้องกันการแก้ไขผิดพลาด กรุณากดลองโหลดใหม่อีกครั้ง'}
                </p>
                {quotaExceeded && (
                  <p className="text-[13px] text-[#F3DFA6] leading-relaxed">
                    หมายเหตุ: ฐานข้อมูล Free-tier เดิมจะไม่ปลดเพดานอัตโนมัติแม้เปิด Blaze แล้ว หากต้องการใช้งานไม่จำกัดต้องสร้างฐานข้อมูล Standard ใหม่แล้วย้ายข้อมูลไป
                  </p>
                )}
                <p className="text-[12px] text-white/65 break-words">{loadError}</p>
              </div>
              <div className="flex flex-col sm:flex-row gap-2.5 justify-center pt-1">
                <button
                  type="button"
                  onClick={handleRetrySync}
                  className="inline-flex items-center justify-center gap-2 px-5 h-10 rounded-[8px] bg-[#D4B46A] text-[#0B204A] text-[14px] font-semibold hover:bg-[#E5C97B] transition-colors cursor-pointer"
                >
                  <RefreshCw className="w-4 h-4" />
                  <span>ลองโหลดใหม่</span>
                </button>
                <button
                  type="button"
                  onClick={handleLogout}
                  className="inline-flex items-center justify-center gap-2 px-5 h-10 rounded-[8px] bg-white/15 border border-white/30 text-white text-[14px] font-medium hover:bg-white/25 transition-colors cursor-pointer"
                >
                  <LogOut className="w-4 h-4" />
                  <span>ออกจากระบบ</span>
                </button>
              </div>
            </>
          ) : (
            <>
              <RefreshCw className="w-8 h-8 animate-spin text-[#D4B46A] mx-auto" />
              <div className="space-y-1.5">
                <h1 className="text-[20px] font-semibold !text-white">กำลังโหลดข้อมูลจริงจากฐานข้อมูล</h1>
                <p className="text-[14px] text-white/85">{syncProgressText}</p>
              </div>
              <p className="text-[12px] text-white/65">{adminEmail}</p>
            </>
          )}
        </div>
      </div>
    );
  }

  // Authenticated full-screen Admin Console
  if (isAdminPanelOpen) {
    return (
      <>
        {(isSyncing || loadError) && (
          <div
            role="status"
            className="fixed bottom-4 left-4 z-[95] max-w-sm rounded-[10px] border border-[#D4B46A]/80 bg-[#0B204A] text-white shadow-lg px-4 py-2.5 flex items-center gap-2.5 text-[13px]"
          >
            {loadError ? (
              <>
                <AlertTriangle className="w-4 h-4 text-amber-300 shrink-0" />
                <span className="flex-1 truncate">ซิงค์บางส่วนไม่สำเร็จ</span>
                <button
                  type="button"
                  onClick={handleRetrySync}
                  className="px-2.5 py-1 rounded bg-[#D4B46A] text-[#0B204A] font-semibold text-[12px] cursor-pointer"
                >
                  ลองใหม่
                </button>
              </>
            ) : (
              <>
                <RefreshCw className="w-4 h-4 animate-spin text-[#D4B46A] shrink-0" />
                <span className="truncate">{syncProgressText}</span>
              </>
            )}
          </div>
        )}
        <AdminPanel
          isOpen={true}
          onClose={() => setIsAdminPanelOpen(false)}
          data={data}
          onUpdateData={handleUpdateData}
          onLogout={handleLogout}
          initialTab="summaries"
        />
        <AdminOfflineIndicator />
      </>
    );
  }

  // Fallback launcher view if the user clicks "X" inside AdminPanel
  return (
    <div className="min-h-screen bg-[#F8FAFC] flex flex-col">
      <header className="w-full h-16 px-6 bg-gradient-to-r from-[#0F2A5E] via-[#173B82] to-[#0F2A5E] border-b-2 border-[#D4B46A] text-white flex items-center justify-between gap-4">
        <div className="flex items-center gap-3 min-w-0">
          <ShieldCheck className="w-5 h-5 text-[#4ADE80] shrink-0" />
          <div className="leading-tight min-w-0">
            <div className="text-[15px] font-semibold truncate">PR - SAI Thailand · Admin Console</div>
            <div className="text-[12px] text-white/75 truncate">{adminEmail}</div>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <AdminPWAInstallButton variant="dark" />
          <button
            type="button"
            onClick={handleLogout}
            className="inline-flex items-center gap-1.5 px-3.5 h-9 rounded-[6px] bg-white/10 hover:bg-white/20 border border-white/25 text-[13px] font-medium cursor-pointer"
          >
            <LogOut className="w-4 h-4" />
            <span>ออกจากระบบ</span>
          </button>
        </div>
      </header>

      <main className="flex-1 flex items-center justify-center p-6">
        <div className="max-w-lg w-full bg-white rounded-[16px] border border-[#E2E8F0] shadow-sm p-8 text-center space-y-6">
          <div className="w-14 h-14 mx-auto rounded-full bg-[#EEF2FF] border border-[#D4B46A]/60 flex items-center justify-center text-[#0F2A5E]">
            <LayoutDashboard className="w-7 h-7" />
          </div>
          <div className="space-y-2">
            <h1 className="text-[22px] font-semibold text-[#0F2A5E]">
              พร้อมจัดการข้อมูล PR - SAI Thailand
            </h1>
            <p className="text-[14px] text-[#475569] leading-relaxed">
              เชื่อมต่อฐานข้อมูลหลักชุดเดียวกับหน้าเว็บประชาชนแล้ว
            </p>
            <div className="inline-flex items-center gap-2 text-[13px] text-[#64748B] pt-1">
              <Database className="w-4 h-4 text-[#0F2A5E]" />
              <span>
                {isSyncing
                  ? syncProgressText
                  : `ข้อมูลจริงพร้อมใช้งาน · ผลงาน ${data.publishedWorks.length.toLocaleString('th-TH')} รายการ${lastSyncedAt ? ` (อัปเดต ${lastSyncedAt})` : ''}`}
              </span>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row flex-wrap gap-3 justify-center">
            <button
              type="button"
              onClick={() => setIsAdminPanelOpen(true)}
              className="btn-primary px-6 cursor-pointer"
            >
              <LayoutDashboard className="w-4 h-4" />
              <span>เปิดแผงควบคุม Admin</span>
            </button>
            <button
              type="button"
              onClick={handleRetrySync}
              disabled={isSyncing}
              className="btn-secondary px-5 cursor-pointer disabled:opacity-60"
            >
              <RefreshCw className={`w-4 h-4 ${isSyncing ? 'animate-spin' : ''}`} />
              <span>ซิงค์ข้อมูลล่าสุด</span>
            </button>
            <a
              href={getPublicSiteUrl()}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-secondary px-6"
            >
              <span>เปิดดูเว็บประชาชน</span>
              <ExternalLink className="w-4 h-4" />
            </a>
          </div>
        </div>
      </main>
      <AdminOfflineIndicator />
    </div>
  );
}
