import React from 'react';
import { ArrowUp } from 'lucide-react';

export const Footer: React.FC = () => {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="section-cv w-full bg-[var(--surface-bg)] border-t border-[var(--border-gold)] text-[var(--ink-secondary)]">
      <div className="section-shell py-10 space-y-6">
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <img
              src="https://i.postimg.cc/90TgPftw/Untitled-design-2026-10-13T095211-499.png"
              alt="Logo SAI Thailand"
              referrerPolicy="no-referrer"
              loading="eager"
              decoding="async"
              className="h-8 w-auto object-contain shrink-0"
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
            <div>
              <span className="text-[14px] font-medium text-[var(--ink-heading)] block">
                PR - SAI Thailand
              </span>
              <p className="text-[13px] text-[var(--ink-secondary)]">
                สำนักประชาสัมพันธ์และสื่อสารองค์กร (สปส.) สำนักงานการตรวจเงินแผ่นดิน (สตง.)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[13px] font-medium text-[var(--ink-body)]">
            <a
              href="tel:022718000,2224"
              title="ติดต่อสำนักประชาสัมพันธ์และสื่อสารองค์กร 02-271-8000 ต่อ 2224"
              className="hover:text-[var(--ink-heading)] transition-colors"
            >
              02-271-8000 ต่อ 2224
            </a>
            <a
              href="https://pr-request-system.vercel.app"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[var(--ink-heading)] transition-colors"
            >
              ระบบขอรับการสนับสนุนงาน PR
            </a>
            <a
              href="https://saonewsmonitor.pages.dev/all/"
              target="_blank"
              rel="noopener noreferrer"
              title="เปิดระบบ SAO News Monitor (ข่าวจากสื่อ)"
              className="hover:text-[var(--ink-heading)] transition-colors"
            >
              SAO News Monitor (ข่าวจากสื่อ)
            </a>
            <button
              type="button"
              onClick={scrollToTop}
              className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--ink-body)] hover:text-[var(--ink-heading)] hover:bg-[var(--border-default)]/50 transition-colors cursor-pointer"
              title="กลับขึ้นบนสุด"
              aria-label="กลับขึ้นบนสุด"
            >
              <ArrowUp className="w-4 h-4 stroke-[1.5]" />
            </button>
          </div>
        </div>

        <div className="pt-6 border-t border-[var(--border-default)] flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[13px] text-[var(--ink-secondary)]">
          <span>
            © 2026 PR - SAI Thailand (สำนักงานการตรวจเงินแผ่นดิน). All Rights Reserved.
          </span>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <a href="#incident-timeline" className="hover:text-[var(--ink-heading)] transition-colors">
              สถานการณ์อาคาร สตง.
            </a>
            <a href="#published-works" className="hover:text-[var(--ink-heading)] transition-colors">
              คลังสื่อดิจิทัล
            </a>
            <a href="#public-interest" className="hover:text-[var(--ink-heading)] transition-colors">
              ข้อมูล e-Audit
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};
