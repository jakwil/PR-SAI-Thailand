import React from 'react';
import { ArrowUp, ExternalLink } from 'lucide-react';

export const Footer: React.FC = () => {
  const scrollToTop = () => {
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <footer className="section-cv relative w-full overflow-hidden bg-gradient-to-r from-[#0A1E46] via-[#143575] to-[#0A1E46] border-t-2 border-[#D4B46A] shadow-[0_-6px_28px_rgba(15,42,94,0.36),0_-1px_14px_rgba(212,180,106,0.32)] text-white/80">
      {/* Subtle luminous top-center ambient glow & gold hairline sheen */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 bg-[radial-gradient(ellipse_70%_60%_at_50%_0%,rgba(96,150,255,0.22),transparent_72%)]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent via-[#F7E5B0]/90 to-transparent"
      />

      <div className="relative z-10 section-shell py-10 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex items-center gap-3">
            <img
              src="https://i.postimg.cc/90TgPftw/Untitled-design-2026-10-13T095211-499.png"
              alt="Logo SAI Thailand"
              referrerPolicy="no-referrer"
              loading="eager"
              decoding="async"
              className="h-8 w-auto object-contain shrink-0 drop-shadow-[0_0_8px_rgba(212,180,106,0.35)]"
              onError={(e) => {
                (e.target as HTMLElement).style.display = 'none';
              }}
            />
            <div>
              <span className="text-[14px] font-semibold text-white tracking-tight block">
                PR - SAI Thailand
              </span>
              <p className="text-[13px] text-[#E6ECF8]/80">
                สำนักประชาสัมพันธ์และสื่อสารองค์กร (สปส.) สำนักงานการตรวจเงินแผ่นดิน (สตง.)
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-x-3 sm:gap-x-4 gap-y-2 text-[13px] font-medium text-white/90">
            <a
              href="tel:022718000,2224"
              title="ติดต่อสำนักประชาสัมพันธ์และสื่อสารองค์กร 02-271-8000 ต่อ 2224"
              className="text-white/85 hover:text-[#F3DFA6] transition-colors py-1.5"
            >
              02-271-8000 ต่อ 2224
            </a>

            <div className="flex flex-wrap items-center gap-2 sm:gap-2.5">
              <a
                href="https://pr-request-system.vercel.app"
                target="_blank"
                rel="noopener noreferrer"
                title="เปิดระบบขอรับการสนับสนุนงาน PR"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-[6px] bg-gradient-to-b from-[#132D63] to-[#0E2452] hover:from-[#1A3D82] hover:to-[#14326B] text-white border border-[#D4B46A]/45 hover:border-[#F3DFA6] shadow-[0_2px_8px_rgba(10,30,70,0.4),inset_0_1px_0_rgba(255,255,255,0.08)] hover:shadow-[0_4px_14px_rgba(212,180,106,0.22)] hover:-translate-y-[1px] active:translate-y-0 transition-all duration-200 text-[12px] sm:text-[13px] font-medium"
              >
                <span>ระบบขอรับการสนับสนุนงาน PR</span>
                <ExternalLink className="w-3 h-3 text-[#F3DFA6] shrink-0" strokeWidth={2} />
              </a>

              <a
                href="https://saonewsmonitor.pages.dev/all/"
                target="_blank"
                rel="noopener noreferrer"
                title="เปิดระบบ SAO News Monitor (ข่าวจากสื่อ)"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-[6px] bg-gradient-to-b from-[#132D63] to-[#0E2452] hover:from-[#1A3D82] hover:to-[#14326B] text-white border border-[#D4B46A]/45 hover:border-[#F3DFA6] shadow-[0_2px_8px_rgba(10,30,70,0.4),inset_0_1px_0_rgba(255,255,255,0.08)] hover:shadow-[0_4px_14px_rgba(212,180,106,0.22)] hover:-translate-y-[1px] active:translate-y-0 transition-all duration-200 text-[12px] sm:text-[13px] font-medium"
              >
                <span>SAO News Monitor (ข่าวจากสื่อ)</span>
                <ExternalLink className="w-3 h-3 text-[#F3DFA6] shrink-0" strokeWidth={2} />
              </a>

              <a
                href="https://kengpix-studio-for-sao.pages.dev"
                target="_blank"
                rel="noopener noreferrer"
                title="เปิดระบบจัดทำภาพถ่ายบุคลากร (KengPix Studio for SAO)"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-[6px] bg-gradient-to-b from-[#132D63] to-[#0E2452] hover:from-[#1A3D82] hover:to-[#14326B] text-white border border-[#D4B46A]/45 hover:border-[#F3DFA6] shadow-[0_2px_8px_rgba(10,30,70,0.4),inset_0_1px_0_rgba(255,255,255,0.08)] hover:shadow-[0_4px_14px_rgba(212,180,106,0.22)] hover:-translate-y-[1px] active:translate-y-0 transition-all duration-200 text-[12px] sm:text-[13px] font-medium"
              >
                <span>จัดทำภาพถ่ายบุคลากร</span>
                <ExternalLink className="w-3 h-3 text-[#F3DFA6] shrink-0" strokeWidth={2} />
              </a>
            </div>

            <button
              type="button"
              onClick={scrollToTop}
              className="w-9 h-9 rounded-full flex items-center justify-center border border-[#D4B46A]/75 bg-white/10 text-[#F3DFA6] hover:bg-[#D4B46A]/22 hover:border-[#F3DFA6] hover:text-white shadow-[0_0_12px_rgba(212,180,106,0.24)] transition-all cursor-pointer ml-auto sm:ml-0"
              title="กลับขึ้นบนสุด"
              aria-label="กลับขึ้นบนสุด"
            >
              <ArrowUp className="w-4 h-4 stroke-[1.75]" />
            </button>
          </div>
        </div>

        <div className="pt-6 border-t border-[#D4B46A]/30 flex flex-col sm:flex-row sm:items-center justify-between gap-3 text-[13px] text-white/75">
          <span>
            © 2026 PR - SAI Thailand (สำนักงานการตรวจเงินแผ่นดิน). All Rights Reserved.
          </span>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-1">
            <a href="#incident-timeline" className="hover:text-[#F3DFA6] transition-colors">
              สถานการณ์อาคาร สตง.
            </a>
            <a href="#published-works" className="hover:text-[#F3DFA6] transition-colors">
              คลังสื่อดิจิทัล
            </a>
            <a href="#public-interest" className="hover:text-[#F3DFA6] transition-colors">
              ข้อมูล e-Audit
            </a>
          </div>
        </div>
      </div>
    </footer>
  );
};
