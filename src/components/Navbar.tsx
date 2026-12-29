import React, { useState, useEffect, useRef } from 'react';
import {
  Menu,
  X,
  Search,
  ExternalLink,
  ChevronRight,
  ChevronDown,
  Megaphone,
  Newspaper,
  Camera,
} from 'lucide-react';
import { AppData } from '../types';
import { QuickSearchBar } from './QuickSearchBar';
import { playDigitalSound } from '../utils/audioEffects';

interface NavbarProps {
  onOpenBureauStructure: () => void;
  searchData: AppData;
}

export const Navbar: React.FC<NavbarProps> = ({
  onOpenBureauStructure,
  searchData,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [searchModalOpen, setSearchModalOpen] = useState(false);
  const [servicesDropdownOpen, setServicesDropdownOpen] = useState(false);
  const servicesDropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key === 'k') {
        e.preventDefault();
        setSearchModalOpen((prev) => !prev);
      } else if (e.key === 'Escape') {
        setSearchModalOpen(false);
        setMobileMenuOpen(false);
        setServicesDropdownOpen(false);
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        servicesDropdownRef.current &&
        !servicesDropdownRef.current.contains(e.target as Node)
      ) {
        setServicesDropdownOpen(false);
      }
    };
    if (servicesDropdownOpen) {
      document.addEventListener('mousedown', handleClickOutside);
    }
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
    };
  }, [servicesDropdownOpen]);

  useEffect(() => {
    if (!mobileMenuOpen && !searchModalOpen) return;
    const prev = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      document.body.style.overflow = prev;
    };
  }, [mobileMenuOpen, searchModalOpen]);

  return (
    <>
      {/* 56px Sticky Rich Royal Blue Header with Subtle Glow & Gold Trim */}
      <header className="sticky top-0 z-50 w-full h-14 bg-gradient-to-r from-[#0F2A5E] via-[#173B82] to-[#0F2A5E] dark:from-[#0C224D] dark:via-[#143370] dark:to-[#0C224D] border-b-2 border-[#D4B46A] shadow-[0_4px_22px_rgba(23,59,130,0.42),0_1px_10px_rgba(212,180,106,0.28)] text-white select-none transition-colors duration-200">
        <div className="w-full max-w-[1380px] h-full px-4 sm:px-6 lg:px-10 mx-auto flex items-center justify-between gap-3">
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
              <span className="hidden sm:block lg:hidden xl:block text-[12px] font-normal text-white/75 whitespace-nowrap">
                สำนักประชาสัมพันธ์และสื่อสารองค์กร (สปส.)
              </span>
            </div>
          </a>

          {/* Center-Right: Core Section Links on Desktop Only */}
          <nav
            aria-label="ลิงก์หลัก"
            className="hidden lg:flex items-center gap-1 xl:gap-2 text-[13px] xl:text-[14px] font-medium text-white/90"
          >
            <button
              type="button"
              onClick={() => {
                playDigitalSound('select');
                onOpenBureauStructure();
              }}
              className="px-3 py-1.5 rounded-[6px] hover:text-white hover:bg-white/12 transition-colors whitespace-nowrap cursor-pointer"
            >
              โครงสร้างและภารกิจ
            </button>
            <a
              href="#published-works"
              onClick={() => playDigitalSound('select')}
              className="px-3 py-1.5 rounded-[6px] hover:text-white hover:bg-white/12 transition-colors whitespace-nowrap"
            >
              คลังสื่อดิจิทัล
            </a>
            <a
              href="#incident-timeline"
              onClick={() => playDigitalSound('select')}
              className="px-3 py-1.5 rounded-[6px] hover:text-white hover:bg-white/12 transition-colors whitespace-nowrap"
            >
              สถานการณ์อาคาร สตง.
            </a>

            {/* Desktop Dropdown: ระบบงานและบริการ */}
            <div className="relative" ref={servicesDropdownRef}>
              <button
                type="button"
                onClick={() => {
                  playDigitalSound('select');
                  setServicesDropdownOpen((prev) => !prev);
                }}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[6px] transition-colors whitespace-nowrap cursor-pointer ${
                  servicesDropdownOpen
                    ? 'text-white bg-white/20'
                    : 'hover:text-white hover:bg-white/12'
                }`}
                aria-expanded={servicesDropdownOpen}
                aria-haspopup="true"
              >
                <span>ระบบงานและบริการ</span>
                <ChevronDown
                  className={`w-3.5 h-3.5 transition-transform duration-200 ${
                    servicesDropdownOpen ? 'rotate-180 text-[#F3DFA6]' : 'text-white/80'
                  }`}
                />
              </button>

              {servicesDropdownOpen && (
                <div
                  className="absolute right-0 top-full mt-2 w-[380px] p-4 bg-white dark:bg-[#0B172E] rounded-2xl shadow-[0_18px_45px_rgba(15,42,94,0.32)] border border-[#CBD5E1] dark:border-[var(--border-default)] animate-fadeIn z-50 text-[var(--ink-heading)] select-none"
                  role="menu"
                >
                  <div className="text-[13px] font-semibold text-[#475569] dark:text-[#94A3B8] mb-3 px-1">
                    ระบบงานและบริการสำคัญ
                  </div>

                  <div className="flex flex-col gap-2.5">
                    <a
                      href="https://pr-request-system.vercel.app"
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => {
                        playDigitalSound('select');
                        setServicesDropdownOpen(false);
                      }}
                      className="group w-full px-4 py-3 rounded-[14px] bg-gradient-to-r from-[#0F2A5E] via-[#173B82] to-[#1D4696] text-white border border-[#D4B46A] shadow-[0_4px_16px_rgba(15,42,94,0.25)] hover:shadow-[0_8px_24px_rgba(15,42,94,0.35)] hover:-translate-y-[1px] active:translate-y-0 flex items-center justify-between gap-3 transition-all duration-200"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-10 h-10 rounded-[10px] bg-[#D4B46A]/20 border border-[#D4B46A]/70 flex items-center justify-center shrink-0">
                          <Megaphone className="w-5 h-5 text-[#F3DFA6]" strokeWidth={1.8} />
                        </span>
                        <div className="flex flex-col leading-snug min-w-0">
                          <span className="text-[15px] font-semibold text-white truncate">
                            ขอรับการสนับสนุนงาน PR
                          </span>
                          <span className="text-[12px] text-white/80 truncate">
                            แจ้งขอความอนุเคราะห์ด้านประชาสัมพันธ์
                          </span>
                        </div>
                      </div>
                      <ExternalLink className="w-4 h-4 stroke-[2] text-[#F3DFA6] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0" />
                    </a>

                    <a
                      href="https://saonewsmonitor.pages.dev/all/"
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => {
                        playDigitalSound('select');
                        setServicesDropdownOpen(false);
                      }}
                      className="group w-full px-4 py-3 rounded-[14px] bg-gradient-to-r from-[#8C6D23] via-[#B8923A] to-[#9A7A2E] text-white border border-[#F3DFA6]/90 shadow-[0_4px_16px_rgba(140,109,35,0.25)] hover:shadow-[0_8px_24px_rgba(140,109,35,0.35)] hover:-translate-y-[1px] active:translate-y-0 flex items-center justify-between gap-3 transition-all duration-200"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-10 h-10 rounded-[10px] bg-white/20 border border-white/45 flex items-center justify-center shrink-0">
                          <Newspaper className="w-5 h-5 text-white" strokeWidth={1.8} />
                        </span>
                        <div className="flex flex-col leading-snug min-w-0">
                          <span className="text-[15px] font-semibold text-white truncate">
                            SAO News Monitor (ข่าวจากสื่อ)
                          </span>
                          <span className="text-[12px] text-white/90 truncate">
                            ติดตามและวิเคราะห์ข่าว สตง. จากสื่อมวลชน
                          </span>
                        </div>
                      </div>
                      <ExternalLink className="w-4 h-4 stroke-[2] text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0" />
                    </a>

                    <a
                      href="https://kengpix-studio-for-sao.pages.dev"
                      target="_blank"
                      rel="noopener noreferrer"
                      onClick={() => {
                        playDigitalSound('select');
                        setServicesDropdownOpen(false);
                      }}
                      className="group w-full px-4 py-3 rounded-[14px] bg-gradient-to-r from-[#0C4E42] via-[#106A59] to-[#0A4137] text-white border border-[#5EEAD4]/70 shadow-[0_4px_16px_rgba(12,78,66,0.25)] hover:shadow-[0_8px_24px_rgba(12,78,66,0.35)] hover:-translate-y-[1px] active:translate-y-0 flex items-center justify-between gap-3 transition-all duration-200"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <span className="w-10 h-10 rounded-[10px] bg-white/20 border border-white/45 flex items-center justify-center shrink-0">
                          <Camera className="w-5 h-5 text-white" strokeWidth={1.8} />
                        </span>
                        <div className="flex flex-col leading-snug min-w-0">
                          <span className="text-[15px] font-semibold text-white truncate">
                            จัดทำภาพถ่ายบุคลากร
                          </span>
                          <span className="text-[12px] text-white/90 truncate">
                            KengPix Studio ระบบถ่ายภาพบุคลากร สตง.
                          </span>
                        </div>
                      </div>
                      <ExternalLink className="w-4 h-4 stroke-[2] text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0" />
                    </a>
                  </div>
                </div>
              )}
            </div>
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
            className="fixed inset-y-0 right-0 z-[55] w-full sm:w-[400px] bg-[#F8FAFC] dark:bg-[var(--surface-bg)] text-[var(--ink-heading)] border-l border-[var(--border-default)] shadow-[-14px_0_40px_rgba(15,42,94,0.22)] flex flex-col animate-slide-in-right"
          >
            <div className="h-11 sm:h-14 px-4 sm:px-5 flex items-center justify-between bg-gradient-to-r from-[#0F2A5E] to-[#173B82] border-b-2 border-[#D4B46A] text-white shrink-0">
              <div className="flex flex-col leading-tight">
                <span className="text-[12px] sm:text-[14px] font-semibold text-white">
                  PR - SAI Thailand
                </span>
                <span className="text-[10px] sm:text-[11px] text-[#F3DFA6]">
                  เมนูนำทางและระบบบริการ
                </span>
              </div>
              <button
                type="button"
                onClick={() => {
                  playDigitalSound('blip');
                  setMobileMenuOpen(false);
                }}
                className="w-7 h-7 sm:w-9 sm:h-9 rounded-full flex items-center justify-center text-white/90 hover:text-white hover:bg-white/15 transition-colors cursor-pointer"
                aria-label="ปิดเมนู"
              >
                <X className="w-4 h-4 sm:w-5 sm:h-5 stroke-[1.75]" />
              </button>
            </div>

            <nav className="flex-1 overflow-y-auto px-3 sm:px-4 py-3 sm:py-5 flex flex-col gap-1.5 sm:gap-2.5">
              <a
                href="#home"
                onClick={() => {
                  playDigitalSound('select');
                  setMobileMenuOpen(false);
                }}
                className="group w-full px-3 py-2 sm:px-4 sm:py-3 rounded-[7px] sm:rounded-[10px] bg-white dark:bg-[var(--surface-alt)] border border-[#E2E8F0] dark:border-[var(--border-default)] shadow-[0_1px_4px_rgba(15,42,94,0.05)] sm:shadow-[0_2px_8px_rgba(15,42,94,0.06)] hover:shadow-[0_6px_16px_rgba(15,42,94,0.12)] hover:border-[#3E6AE1]/45 hover:-translate-y-[1px] active:translate-y-0 flex items-center justify-between gap-2 text-[12px] sm:text-[16px] font-medium text-[#0F2A5E] dark:text-[var(--ink-heading)] hover:text-[#1D4696] transition-all duration-200"
              >
                <span>หน้าแรก</span>
                <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#94A3B8] group-hover:text-[#1D4696] group-hover:translate-x-0.5 transition-all shrink-0" />
              </a>

              <button
                type="button"
                onClick={() => {
                  playDigitalSound('select');
                  setMobileMenuOpen(false);
                  onOpenBureauStructure();
                }}
                className="group w-full px-3 py-2 sm:px-4 sm:py-3 rounded-[7px] sm:rounded-[10px] bg-white dark:bg-[var(--surface-alt)] border border-[#E2E8F0] dark:border-[var(--border-default)] shadow-[0_1px_4px_rgba(15,42,94,0.05)] sm:shadow-[0_2px_8px_rgba(15,42,94,0.06)] hover:shadow-[0_6px_16px_rgba(15,42,94,0.12)] hover:border-[#3E6AE1]/45 hover:-translate-y-[1px] active:translate-y-0 flex items-center justify-between gap-2 text-[12px] sm:text-[16px] font-medium text-[#0F2A5E] dark:text-[var(--ink-heading)] hover:text-[#1D4696] text-left transition-all duration-200 cursor-pointer"
              >
                <span>โครงสร้างและภารกิจ</span>
                <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#94A3B8] group-hover:text-[#1D4696] group-hover:translate-x-0.5 transition-all shrink-0" />
              </button>

              <a
                href="#incident-timeline"
                onClick={() => {
                  playDigitalSound('select');
                  setMobileMenuOpen(false);
                }}
                className="group w-full px-3 py-2 sm:px-4 sm:py-3 rounded-[7px] sm:rounded-[10px] bg-white dark:bg-[var(--surface-alt)] border border-[#E2E8F0] dark:border-[var(--border-default)] shadow-[0_1px_4px_rgba(15,42,94,0.05)] sm:shadow-[0_2px_8px_rgba(15,42,94,0.06)] hover:shadow-[0_6px_16px_rgba(15,42,94,0.12)] hover:border-[#3E6AE1]/45 hover:-translate-y-[1px] active:translate-y-0 flex items-center justify-between gap-2 text-[12px] sm:text-[16px] font-medium text-[#0F2A5E] dark:text-[var(--ink-heading)] hover:text-[#1D4696] transition-all duration-200"
              >
                <span>สถานการณ์อาคาร สตง.</span>
                <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#94A3B8] group-hover:text-[#1D4696] group-hover:translate-x-0.5 transition-all shrink-0" />
              </a>

              <a
                href="#published-works"
                onClick={() => {
                  playDigitalSound('select');
                  setMobileMenuOpen(false);
                }}
                className="group w-full px-3 py-2 sm:px-4 sm:py-3 rounded-[7px] sm:rounded-[10px] bg-white dark:bg-[var(--surface-alt)] border border-[#E2E8F0] dark:border-[var(--border-default)] shadow-[0_1px_4px_rgba(15,42,94,0.05)] sm:shadow-[0_2px_8px_rgba(15,42,94,0.06)] hover:shadow-[0_6px_16px_rgba(15,42,94,0.12)] hover:border-[#3E6AE1]/45 hover:-translate-y-[1px] active:translate-y-0 flex items-center justify-between gap-2 text-[12px] sm:text-[16px] font-medium text-[#0F2A5E] dark:text-[var(--ink-heading)] hover:text-[#1D4696] transition-all duration-200"
              >
                <span>คลังสื่อดิจิทัล</span>
                <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#94A3B8] group-hover:text-[#1D4696] group-hover:translate-x-0.5 transition-all shrink-0" />
              </a>

              <a
                href="#public-interest"
                onClick={() => {
                  playDigitalSound('select');
                  setMobileMenuOpen(false);
                }}
                className="group w-full px-3 py-2 sm:px-4 sm:py-3 rounded-[7px] sm:rounded-[10px] bg-white dark:bg-[var(--surface-alt)] border border-[#E2E8F0] dark:border-[var(--border-default)] shadow-[0_1px_4px_rgba(15,42,94,0.05)] sm:shadow-[0_2px_8px_rgba(15,42,94,0.06)] hover:shadow-[0_6px_16px_rgba(15,42,94,0.12)] hover:border-[#3E6AE1]/45 hover:-translate-y-[1px] active:translate-y-0 flex items-center justify-between gap-2 text-[12px] sm:text-[16px] font-medium text-[#0F2A5E] dark:text-[var(--ink-heading)] hover:text-[#1D4696] transition-all duration-200"
              >
                <span>ประเด็นเด่นที่น่าสนใจ (e-Audit)</span>
                <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-[#94A3B8] group-hover:text-[#1D4696] group-hover:translate-x-0.5 transition-all shrink-0" />
              </a>

              <div className="pt-2 sm:pt-3 mt-1 sm:mt-1.5 border-t border-[#CBD5E1]/70 dark:border-[var(--border-default)] flex flex-col gap-2 sm:gap-3">
                <span className="px-1 text-[10px] sm:text-[12px] font-semibold tracking-wide text-[#64748B] dark:text-[var(--ink-secondary)]">
                  ระบบงานและบริการสำคัญ
                </span>

                <a
                  href="https://pr-request-system.vercel.app"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    playDigitalSound('select');
                    setMobileMenuOpen(false);
                  }}
                  className="group w-full px-3 py-2.5 sm:px-4 sm:py-3.5 rounded-[8px] sm:rounded-[12px] bg-gradient-to-r from-[#0F2A5E] via-[#173B82] to-[#1D4696] text-white border border-[#D4B46A] shadow-[0_6px_18px_rgba(15,42,94,0.28)] sm:shadow-[0_8px_22px_rgba(15,42,94,0.32)] hover:shadow-[0_12px_28px_rgba(15,42,94,0.42)] hover:-translate-y-[1px] active:translate-y-0 flex items-center justify-between gap-2.5 sm:gap-3 transition-all duration-200"
                >
                  <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                    <span className="w-7 h-7 sm:w-10 sm:h-10 rounded-[6px] sm:rounded-[10px] bg-[#D4B46A]/20 border border-[#D4B46A]/70 flex items-center justify-center shrink-0">
                      <Megaphone className="w-3.5 h-3.5 sm:w-5 sm:h-5 text-[#F3DFA6]" strokeWidth={1.8} />
                    </span>
                    <div className="flex flex-col leading-snug min-w-0">
                      <span className="text-[12px] sm:text-[16px] font-semibold text-white truncate">
                        ขอรับการสนับสนุนงาน PR
                      </span>
                      <span className="text-[10px] sm:text-[12px] text-white/80 truncate">
                        แจ้งขอความอนุเคราะห์ด้านประชาสัมพันธ์
                      </span>
                    </div>
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2] text-[#F3DFA6] group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0" />
                </a>

                <a
                  href="https://saonewsmonitor.pages.dev/all/"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    playDigitalSound('select');
                    setMobileMenuOpen(false);
                  }}
                  className="group w-full px-3 py-2.5 sm:px-4 sm:py-3.5 rounded-[8px] sm:rounded-[12px] bg-gradient-to-r from-[#8C6D23] via-[#B8923A] to-[#9A7A2E] text-white border border-[#F3DFA6]/90 shadow-[0_6px_18px_rgba(140,109,35,0.28)] sm:shadow-[0_8px_22px_rgba(140,109,35,0.34)] hover:shadow-[0_12px_28px_rgba(140,109,35,0.44)] hover:-translate-y-[1px] active:translate-y-0 flex items-center justify-between gap-2.5 sm:gap-3 transition-all duration-200"
                >
                  <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                    <span className="w-7 h-7 sm:w-10 sm:h-10 rounded-[6px] sm:rounded-[10px] bg-white/20 border border-white/45 flex items-center justify-center shrink-0">
                      <Newspaper className="w-3.5 h-3.5 sm:w-5 sm:h-5 text-white" strokeWidth={1.8} />
                    </span>
                    <div className="flex flex-col leading-snug min-w-0">
                      <span className="text-[12px] sm:text-[16px] font-semibold text-white truncate">
                        SAO News Monitor (ข่าวจากสื่อ)
                      </span>
                      <span className="text-[10px] sm:text-[12px] text-white/90 truncate">
                        ติดตามและวิเคราะห์ข่าว สตง. จากสื่อมวลชน
                      </span>
                    </div>
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2] text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0" />
                </a>

                <a
                  href="https://kengpix-studio-for-sao.pages.dev"
                  target="_blank"
                  rel="noopener noreferrer"
                  onClick={() => {
                    playDigitalSound('select');
                    setMobileMenuOpen(false);
                  }}
                  className="group w-full px-3 py-2.5 sm:px-4 sm:py-3.5 rounded-[8px] sm:rounded-[12px] bg-gradient-to-r from-[#0C4E42] via-[#106A59] to-[#0A4137] text-white border border-[#5EEAD4]/70 shadow-[0_6px_18px_rgba(12,78,66,0.28)] sm:shadow-[0_8px_22px_rgba(12,78,66,0.34)] hover:shadow-[0_12px_28px_rgba(12,78,66,0.44)] hover:-translate-y-[1px] active:translate-y-0 flex items-center justify-between gap-2.5 sm:gap-3 transition-all duration-200"
                >
                  <div className="flex items-center gap-2.5 sm:gap-3 min-w-0">
                    <span className="w-7 h-7 sm:w-10 sm:h-10 rounded-[6px] sm:rounded-[10px] bg-white/20 border border-white/45 flex items-center justify-center shrink-0">
                      <Camera className="w-3.5 h-3.5 sm:w-5 sm:h-5 text-white" strokeWidth={1.8} />
                    </span>
                    <div className="flex flex-col leading-snug min-w-0">
                      <span className="text-[12px] sm:text-[16px] font-semibold text-white truncate">
                        จัดทำภาพถ่ายบุคลากร
                      </span>
                      <span className="text-[10px] sm:text-[12px] text-white/90 truncate">
                        KengPix Studio ระบบถ่ายภาพบุคลากร สตง.
                      </span>
                    </div>
                  </div>
                  <ExternalLink className="w-3.5 h-3.5 sm:w-4 sm:h-4 stroke-[2] text-white group-hover:translate-x-0.5 group-hover:-translate-y-0.5 transition-transform shrink-0" />
                </a>
              </div>
            </nav>
          </aside>
        </>
      )}
    </>
  );
};
