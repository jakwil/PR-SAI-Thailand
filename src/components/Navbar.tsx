import React, { useState, useRef, useEffect } from 'react';
import {
  Fingerprint,
  Menu,
  X,
  ShieldCheck,
  Check,
  Search,
  ExternalLink,
} from 'lucide-react';
import { AppData } from '../types';
import { QuickSearchBar } from './QuickSearchBar';
import { playDigitalSound } from '../utils/audioEffects';

interface NavbarProps {
  isAdminLoggedIn: boolean;
  onOpenAdminPanel: () => void;
  onBiometricSuccess: () => void;
  onOpenBureauStructure: () => void;
  searchData: AppData;
}

export const Navbar: React.FC<NavbarProps> = ({
  isAdminLoggedIn,
  onOpenAdminPanel,
  onBiometricSuccess,
  onOpenBureauStructure,
  searchData,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [holdProgress, setHoldProgress] = useState(0);
  const [isHolding, setIsHolding] = useState(false);
  const [scanSuccess, setScanSuccess] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);

  const animationRef = useRef<number | null>(null);
  const startTimeRef = useRef<number | null>(null);
  const HOLD_DURATION = 3000;

  const startHold = () => {
    if (isAdminLoggedIn || scanSuccess || isHolding) {
      if (isAdminLoggedIn) onOpenAdminPanel();
      return;
    }

    setIsHolding(true);
    startTimeRef.current = performance.now();

    const updateProgress = (currentTime: number) => {
      if (!startTimeRef.current) return;
      const elapsed = currentTime - startTimeRef.current;
      const progress = Math.min((elapsed / HOLD_DURATION) * 100, 100);
      setHoldProgress(progress);

      if (progress < 100) {
        animationRef.current = requestAnimationFrame(updateProgress);
      } else {
        setIsHolding(false);
        setScanSuccess(true);
        if (typeof navigator !== 'undefined' && navigator.vibrate) {
          navigator.vibrate([100, 50, 150]);
        }

        setTimeout(() => {
          setScanSuccess(false);
          setHoldProgress(0);
          onBiometricSuccess();
        }, 350);
      }
    };

    animationRef.current = requestAnimationFrame(updateProgress);
  };

  const cancelHold = () => {
    if (scanSuccess) return;
    if (animationRef.current) {
      cancelAnimationFrame(animationRef.current);
    }
    setIsHolding(false);
    startTimeRef.current = null;
    setHoldProgress(0);
  };

  useEffect(() => {
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setSearchModalOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setSearchModalOpen(false);
        setMobileMenuOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    if (!mobileMenuOpen && !searchModalOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileMenuOpen, searchModalOpen]);

  const radius = 15;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference - (holdProgress / 100) * circumference;

  return (
    <>
      {/* 56px Sticky Rich Royal Blue Header with Subtle Glow & Gold Trim */}
      <header className="sticky top-0 z-50 w-full h-14 bg-gradient-to-r from-[#0F2A5E] via-[#173B82] to-[#0F2A5E] dark:from-[#0C224D] dark:via-[#143370] dark:to-[#0C224D] border-b-2 border-[#D4B46A] shadow-[0_4px_22px_rgba(23,59,130,0.42),0_1px_10px_rgba(212,180,106,0.28)] text-white select-none transition-colors duration-200">
        <div className="w-full max-w-[1380px] h-full px-4 sm:px-6 lg:px-12 mx-auto flex items-center justify-between gap-3">
          {/* Left: PR SAO Brand Logo & Title */}
          <a
            href="#home"
            onClick={(e) => {
              e.preventDefault();
              const homeEl = document.getElementById('home');
              if (homeEl) {
                homeEl.scrollIntoView({ behavior: 'smooth' });
              } else {
                window.scrollTo({ top: 0, behavior: 'smooth' });
              }
              window.history.pushState(null, '', '#home');
            }}
            title="กลับสู่หน้าแรก (Home)"
            className="flex items-center gap-2.5 min-w-0 shrink-0 rounded focus-visible:outline-2 focus-visible:outline-white transition-opacity hover:opacity-85"
          >
            <img
              src="https://i.postimg.cc/90TgPftw/Untitled-design-2026-10-13T095211-499.png"
              alt="โลโก้สำนักประชาสัมพันธ์และสื่อสารองค์กร สตง."
              referrerPolicy="no-referrer"
              className="h-7 w-auto object-contain shrink-0"
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
            <div className="flex flex-col leading-tight min-w-0">
              <span className="text-[14px] sm:text-[15px] font-medium text-white truncate">
                PR - SAI Thailand
              </span>
              <span className="hidden sm:block text-[13px] font-normal text-white/75 whitespace-nowrap">
                สำนักประชาสัมพันธ์และสื่อสารองค์กร (สปส.)
              </span>
            </div>
          </a>

          {/* Center-Right: Plain Text Links on Desktop */}
          <nav
            aria-label="ลิงก์หลัก"
            className="hidden lg:flex items-center gap-6 text-[14px] font-medium text-white/85"
          >
            <a
              href="https://pr-request-system.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors whitespace-nowrap"
              title="ขอรับการสนับสนุนงาน PR สำนักประชาสัมพันธ์และสื่อสารองค์กร (สปส.) สตง."
            >
              ขอรับการสนับสนุนงาน PR
            </a>
            <a
              href="https://saonewsmonitor.pages.dev/all/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-white transition-colors whitespace-nowrap"
              title="เปิดระบบ SAO News Monitor (ข่าวจากสื่อ)"
            >
              SAO News Monitor
            </a>
          </nav>

          {/* Right: Quiet Icon / Text Controls */}
          <div className="flex items-center gap-0.5 sm:gap-1 shrink-0">
            <button
              type="button"
              onClick={() => {
                playDigitalSound('blip');
                setSearchModalOpen(true);
              }}
              className="w-11 h-11 md:w-9 md:h-9 rounded-full flex items-center justify-center text-white/85 hover:text-white hover:bg-white/12 transition-colors cursor-pointer"
              title="ค้นหาด่วนทั่วทั้งเว็บไซต์ (Ctrl + K)"
              aria-label="ค้นหาด่วนทั่วทั้งเว็บไซต์"
            >
              <Search className="w-5 h-5 stroke-[1.5]" />
            </button>

            {/* Admin Fingerprint Trigger (3s hold preserved) */}
            <div className="hidden sm:flex relative items-center shrink-0">
              {isAdminLoggedIn ? (
                <button
                  type="button"
                  onClick={() => {
                    playDigitalSound('select');
                    onOpenAdminPanel();
                  }}
                  className="h-9 px-2.5 rounded-full text-white hover:bg-white/12 transition-colors flex items-center gap-1.5 text-[14px] font-medium cursor-pointer"
                  title="เปิดหน้าต่าง Admin"
                >
                  <ShieldCheck className="w-5 h-5 stroke-[1.5] text-[#4ADE80]" />
                  <span className="hidden md:inline">Admin</span>
                </button>
              ) : (
                <div
                  role="button"
                  tabIndex={0}
                  aria-label="แตะค้าง 3 วินาทีเพื่อเข้าสู่โหมดเลือก Google Account (Admin)"
                  className="relative w-11 h-11 md:w-9 md:h-9 rounded-full flex items-center justify-center select-none touch-none cursor-pointer text-white/85 hover:text-white hover:bg-white/12 transition-colors"
                  onMouseDown={startHold}
                  onMouseUp={cancelHold}
                  onMouseLeave={cancelHold}
                  onTouchStart={startHold}
                  onTouchEnd={cancelHold}
                  onTouchCancel={cancelHold}
                  onContextMenu={(e) => e.preventDefault()}
                  title="แตะค้าง 3 วินาทีเพื่อเข้าสู่โหมดเลือก Google Account (Admin)"
                >
                  <svg viewBox="0 0 36 36" className="absolute inset-0 w-full h-full -rotate-90 pointer-events-none">
                    <circle
                      cx="18"
                      cy="18"
                      r={radius}
                      className="stroke-transparent"
                      strokeWidth="2"
                      fill="transparent"
                    />
                    <circle
                      cx="18"
                      cy="18"
                      r={radius}
                      style={{
                        stroke: scanSuccess ? '#15803D' : isHolding ? '#3E6AE1' : 'transparent',
                      }}
                      strokeWidth="2"
                      fill="transparent"
                      strokeDasharray={circumference}
                      strokeDashoffset={strokeDashoffset}
                      strokeLinecap="round"
                    />
                  </svg>
                  {scanSuccess ? (
                    <Check className="w-5 h-5 stroke-[1.5] text-[#4ADE80]" />
                  ) : (
                    <Fingerprint
                      className={`w-5 h-5 stroke-[1.5] ${
                        isHolding ? 'text-[#7DA2F5]' : ''
                      }`}
                    />
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              onClick={() => {
                playDigitalSound('switch');
                setMobileMenuOpen(!mobileMenuOpen);
              }}
              className="min-w-[44px] h-11 md:h-9 md:px-3 rounded-[4px] flex items-center justify-center gap-1.5 text-[14px] font-medium text-white bg-white/10 hover:bg-white/18 border border-[#D4B46A]/85 hover:border-[#E5C97B] shadow-[0_0_8px_rgba(212,180,106,0.22)] transition-colors cursor-pointer shrink-0"
              aria-label="Toggle navigation"
              aria-expanded={mobileMenuOpen}
              title={mobileMenuOpen ? 'ปิดเมนู' : 'เปิดเมนู'}
            >
              <span className="hidden md:inline">Menu</span>
              {mobileMenuOpen ? (
                <X className="w-5 h-5 stroke-[1.5] md:hidden" />
              ) : (
                <Menu className="w-5 h-5 stroke-[1.5] md:hidden" />
              )}
            </button>
          </div>
        </div>
      </header>

      {/* Search Modal Dialog */}
      {searchModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-start justify-center pt-10 sm:pt-16 px-4 dialog-backdrop animate-fadeIn"
          onClick={() => setSearchModalOpen(false)}
          role="dialog"
          aria-modal="true"
          aria-label="ค้นหาด่วนทั่วทั้งเว็บไซต์ PR - SAI Thailand"
        >
          <div
            className="relative w-full max-w-3xl dialog-surface p-5 sm:p-6 animate-fadeIn"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between pb-4 mb-4 border-b border-[var(--border-default)]">
              <div className="flex items-center gap-2 text-[var(--ink-heading)] text-[15px] font-medium">
                <Search className="w-5 h-5 stroke-[1.5] text-[var(--ink-secondary)]" />
                <span>ค้นหาด่วนทั่วทั้งเว็บไซต์ PR - SAI Thailand</span>
              </div>
              <button
                type="button"
                onClick={() => setSearchModalOpen(false)}
                className="w-10 h-10 rounded-full flex items-center justify-center text-[var(--ink-secondary)] hover:text-[var(--ink-heading)] hover:bg-[var(--surface-alt)] transition-colors cursor-pointer"
                title="ปิด (Esc)"
                aria-label="ปิดหน้าต่างค้นหา"
              >
                <X className="w-5 h-5 stroke-[1.5]" />
              </button>
            </div>
            <QuickSearchBar
              data={searchData}
              onClose={() => setSearchModalOpen(false)}
              onOpenBureauStructure={onOpenBureauStructure}
              autoFocus={true}
            />
          </div>
        </div>
      )}

      {/* Right-Side Menu Panel (Full-screen on mobile) */}
      {mobileMenuOpen && (
        <>
          <div
            className="fixed inset-0 z-50 dialog-backdrop animate-fadeIn"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside
            role="dialog"
            aria-modal="true"
            aria-label="เมนูหลัก"
            className="fixed inset-y-0 right-0 z-[55] w-full sm:w-[380px] bg-[var(--surface-bg)] text-[var(--ink-heading)] border-l border-[var(--border-default)] flex flex-col animate-slide-in-right"
          >
            <div className="h-14 px-6 flex items-center justify-between border-b border-[var(--border-default)] shrink-0">
              <span className="text-[14px] font-medium text-[var(--ink-secondary)]">
                PR - SAI Thailand
              </span>
              <button
                type="button"
                onClick={() => {
                  playDigitalSound('blip');
                  setMobileMenuOpen(false);
                }}
                className="w-11 h-11 rounded-full flex items-center justify-center text-[var(--ink-heading)] hover:bg-[var(--surface-alt)] transition-colors cursor-pointer"
                aria-label="ปิดเมนู"
              >
                <X className="w-5 h-5 stroke-[1.5]" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-6 py-6 flex flex-col">
              <a
                href="#home"
                onClick={() => {
                  playDigitalSound('select');
                  setMobileMenuOpen(false);
                }}
                className="py-3.5 text-[18px] font-medium text-[var(--ink-heading)] hover:text-[var(--accent-blue)] border-b border-[var(--border-default)] transition-colors"
              >
                หน้าแรก
              </a>

              <button
                type="button"
                onClick={() => {
                  playDigitalSound('select');
                  setMobileMenuOpen(false);
                  onOpenBureauStructure();
                }}
                className="w-full py-3.5 text-[18px] font-medium text-[var(--ink-heading)] hover:text-[var(--accent-blue)] border-b border-[var(--border-default)] text-left transition-colors cursor-pointer"
              >
                โครงสร้างและภารกิจ
              </button>

              <a
                href="#viral-clips"
                onClick={() => {
                  playDigitalSound('select');
                  setMobileMenuOpen(false);
                }}
                className="py-3.5 text-[18px] font-medium text-[var(--ink-heading)] hover:text-[var(--accent-blue)] border-b border-[var(--border-default)] transition-colors"
              >
                ข่าว &amp; คลิปไวรัล สตง.
              </a>

              <a
                href="#incident-timeline"
                onClick={() => {
                  playDigitalSound('select');
                  setMobileMenuOpen(false);
                }}
                className="py-3.5 text-[18px] font-medium text-[var(--ink-heading)] hover:text-[var(--accent-blue)] border-b border-[var(--border-default)] transition-colors"
              >
                สถานการณ์อาคาร สตง.
              </a>

              <a
                href="#published-works"
                onClick={() => {
                  playDigitalSound('select');
                  setMobileMenuOpen(false);
                }}
                className="py-3.5 text-[18px] font-medium text-[var(--ink-heading)] hover:text-[var(--accent-blue)] border-b border-[var(--border-default)] transition-colors"
              >
                คลังสื่อดิจิทัล
              </a>

              <a
                href="#public-interest"
                onClick={() => {
                  playDigitalSound('select');
                  setMobileMenuOpen(false);
                }}
                className="py-3.5 text-[18px] font-medium text-[var(--ink-heading)] hover:text-[var(--accent-blue)] border-b border-[var(--border-default)] transition-colors"
              >
                ประเด็นเด่นที่น่าสนใจ (e-Audit)
              </a>

              <a
                href="https://pr-request-system.vercel.app"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  playDigitalSound('select');
                  setMobileMenuOpen(false);
                }}
                className="py-3.5 text-[18px] font-medium text-[var(--ink-heading)] hover:text-[var(--accent-blue)] border-b border-[var(--border-default)] flex items-center justify-between gap-2 transition-colors"
              >
                <span>ขอรับการสนับสนุนงาน PR</span>
                <ExternalLink className="w-4 h-4 stroke-[1.5] text-[var(--ink-secondary)] shrink-0" />
              </a>

              <a
                href="https://saonewsmonitor.pages.dev/all/"
                target="_blank"
                rel="noopener noreferrer"
                onClick={() => {
                  playDigitalSound('select');
                  setMobileMenuOpen(false);
                }}
                className="py-3.5 text-[18px] font-medium text-[var(--ink-heading)] hover:text-[var(--accent-blue)] border-b border-[var(--border-default)] flex items-center justify-between gap-2 transition-colors"
              >
                <span>SAO News Monitor (ข่าวจากสื่อ)</span>
                <ExternalLink className="w-4 h-4 stroke-[1.5] text-[var(--ink-secondary)] shrink-0" />
              </a>

              {isAdminLoggedIn && (
                <button
                  type="button"
                  onClick={() => {
                    playDigitalSound('select');
                    setMobileMenuOpen(false);
                    onOpenAdminPanel();
                  }}
                  className="w-full py-3.5 text-[18px] font-medium text-[var(--accent-blue)] border-b border-[var(--border-default)] text-left transition-colors cursor-pointer"
                >
                  แดชบอร์ดสถิติ (Admin)
                </button>
              )}

              {/* Mobile Admin Trigger */}
              {!isAdminLoggedIn && (
                <div className="sm:hidden mt-6 pt-4">
                  <button
                    type="button"
                    onMouseDown={startHold}
                    onMouseUp={cancelHold}
                    onMouseLeave={cancelHold}
                    onTouchStart={startHold}
                    onTouchEnd={cancelHold}
                    onTouchCancel={cancelHold}
                    onContextMenu={(e) => e.preventDefault()}
                    className="btn-secondary w-full"
                    title="แตะค้าง 3 วินาทีเพื่อเข้าสู่โหมดเลือก Google Account (Admin)"
                  >
                    <Fingerprint className="w-5 h-5 stroke-[1.5]" />
                    <span>{isHolding ? `กำลังยืนยัน... ${Math.round(holdProgress)}%` : 'เข้าสู่ระบบผู้ดูแล (กดค้าง 3 วินาที)'}</span>
                  </button>
                </div>
              )}
            </nav>
          </aside>
        </>
      )}
    </>
  );
};
