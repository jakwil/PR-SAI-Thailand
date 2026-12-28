import React, { useState } from 'react';
import { Download, Share, Monitor, Smartphone, X, PlusSquare } from 'lucide-react';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface AdminPWAInstallButtonProps {
  variant?: 'dark' | 'light';
}

export const AdminPWAInstallButton: React.FC<AdminPWAInstallButtonProps> = ({
  variant = 'light',
}) => {
  const { isInstallable, isInstalled, platform, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  // Automatically hide when already running as an installed standalone app
  if (isInstalled) {
    return null;
  }

  const handleClick = async () => {
    if (isInstallable) {
      await install();
      return;
    }
    setShowGuide(true);
  };

  const buttonClass =
    variant === 'dark'
      ? 'inline-flex items-center gap-1.5 px-3 h-9 rounded-[6px] border border-[#D4B46A]/70 bg-white/10 hover:bg-white/20 text-[13px] font-medium text-white transition-colors cursor-pointer shrink-0 whitespace-nowrap'
      : 'inline-flex items-center gap-1.5 px-3 h-9 rounded-[6px] border border-[var(--border-default)] bg-[var(--surface-alt)] hover:border-[var(--accent-blue)] text-[13px] font-medium text-[var(--text-heading)] transition-colors cursor-pointer shrink-0 whitespace-nowrap';

  const label = isInstallable ? 'ติดตั้งแอป' : 'ติดตั้งเป็นแอป';

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className={buttonClass}
        title="ติดตั้งระบบ Admin เป็นแอปบน Windows, macOS, Linux, iOS และ Android"
      >
        <Download className="w-3.5 h-3.5 shrink-0" />
        <span className="hidden sm:inline">{label}</span>
        <span className="sm:hidden">ติดตั้ง</span>
      </button>

      {showGuide && (
        <div
          className="fixed inset-0 z-[120] flex items-center justify-center bg-black/55 backdrop-blur-xs p-4"
          onClick={() => setShowGuide(false)}
        >
          <div
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-pwa-guide-title"
            className="w-full max-w-md rounded-[14px] border border-[#E2E8F0] bg-white text-[#171A20] shadow-2xl overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-center justify-between gap-3 px-5 py-4 bg-[#09244F] text-white border-b-2 border-[#D4B46A]">
              <div className="flex items-center gap-3 min-w-0">
                <img
                  src="./pwa-192x192.png"
                  alt="SAI Admin"
                  className="w-9 h-9 rounded-[8px] shrink-0"
                  onError={(e) => {
                    (e.target as HTMLElement).style.display = 'none';
                  }}
                />
                <div className="min-w-0">
                  <h3 id="admin-pwa-guide-title" className="text-[15px] font-semibold !text-white truncate">
                    ติดตั้ง SAI Admin เป็นแอป
                  </h3>
                  <p className="text-[12px] text-[#E5C97B] truncate">
                    รองรับ Windows · macOS · Linux · iOS · Android
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label="ปิดคำแนะนำ"
                className="w-8 h-8 rounded-full inline-flex items-center justify-center text-white/80 hover:text-white hover:bg-white/10 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-5 space-y-4 text-[14px] text-[#334155] leading-relaxed">
              {platform === 'ios' && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 font-semibold text-[#09244F]">
                    <Smartphone className="w-4 h-4 shrink-0" />
                    <span>วิธีติดตั้งบน iPhone / iPad (Safari)</span>
                  </div>
                  <ol className="space-y-2.5 pl-1">
                    <li className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-[#09244F] text-white text-[12px] font-semibold inline-flex items-center justify-center shrink-0 mt-0.5">1</span>
                      <span>กดปุ่ม <strong className="inline-flex items-center gap-1 text-[#09244F]">แชร์ <Share className="w-3.5 h-3.5 inline" /></strong> ที่แถบเครื่องมือ Safari</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-[#09244F] text-white text-[12px] font-semibold inline-flex items-center justify-center shrink-0 mt-0.5">2</span>
                      <span>เลื่อนลงแล้วเลือก <strong className="inline-flex items-center gap-1 text-[#09244F]">เพิ่มไปยังหน้าจอโฮม <PlusSquare className="w-3.5 h-3.5 inline" /></strong></span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-[#09244F] text-white text-[12px] font-semibold inline-flex items-center justify-center shrink-0 mt-0.5">3</span>
                      <span>กด <strong>เพิ่ม (Add)</strong> เพื่อใช้งานเป็นแอปเต็มหน้าจอ</span>
                    </li>
                  </ol>
                </div>
              )}

              {platform === 'mac-safari' && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 font-semibold text-[#09244F]">
                    <Monitor className="w-4 h-4 shrink-0" />
                    <span>วิธีติดตั้งบน macOS (Safari)</span>
                  </div>
                  <ol className="space-y-2.5 pl-1">
                    <li className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-[#09244F] text-white text-[12px] font-semibold inline-flex items-center justify-center shrink-0 mt-0.5">1</span>
                      <span>คลิกเมนู <strong>ไฟล์ (File)</strong> ที่แถบเมนูด้านบนสุดของหน้าจอ</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-[#09244F] text-white text-[12px] font-semibold inline-flex items-center justify-center shrink-0 mt-0.5">2</span>
                      <span>เลือก <strong>เพิ่มไปยัง Dock... (Add to Dock)</strong> แล้วกด <strong>เพิ่ม</strong></span>
                    </li>
                  </ol>
                </div>
              )}

              {platform === 'android-other' && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 font-semibold text-[#09244F]">
                    <Smartphone className="w-4 h-4 shrink-0" />
                    <span>วิธีติดตั้งบน Android</span>
                  </div>
                  <ol className="space-y-2.5 pl-1">
                    <li className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-[#09244F] text-white text-[12px] font-semibold inline-flex items-center justify-center shrink-0 mt-0.5">1</span>
                      <span>กดปุ่มเมนู <strong>⋮</strong> มุมขวาบนของ Chrome / Edge</span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-[#09244F] text-white text-[12px] font-semibold inline-flex items-center justify-center shrink-0 mt-0.5">2</span>
                      <span>เลือก <strong>ติดตั้งแอป (Install app)</strong> หรือ <strong>เพิ่มไปยังหน้าจอหลัก</strong></span>
                    </li>
                  </ol>
                </div>
              )}

              {platform === 'desktop-other' && (
                <div className="space-y-3">
                  <div className="flex items-center gap-2 font-semibold text-[#09244F]">
                    <Monitor className="w-4 h-4 shrink-0" />
                    <span>วิธีติดตั้งบน Windows / macOS / Linux</span>
                  </div>
                  <ol className="space-y-2.5 pl-1">
                    <li className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-[#09244F] text-white text-[12px] font-semibold inline-flex items-center justify-center shrink-0 mt-0.5">1</span>
                      <span>เปิดหน้าเว็บ Admin บนแท็บใหม่ใน <strong>Chrome</strong> หรือ <strong>Edge</strong></span>
                    </li>
                    <li className="flex items-start gap-2.5">
                      <span className="w-5 h-5 rounded-full bg-[#09244F] text-white text-[12px] font-semibold inline-flex items-center justify-center shrink-0 mt-0.5">2</span>
                      <span>กดไอคอน <strong>ติดตั้งแอป</strong> ทางขวาของช่อง URL หรือเปิดเมนูเบราว์เซอร์แล้วเลือก <strong>Install SAI Admin</strong></span>
                    </li>
                  </ol>
                  <p className="text-[12px] text-[#64748B] bg-[#F1F5F9] rounded-[8px] px-3 py-2">
                    สำหรับ Safari บน macOS ให้เลือก <strong>File → Add to Dock</strong>
                  </p>
                </div>
              )}

              <button
                type="button"
                onClick={() => setShowGuide(false)}
                className="w-full h-10 rounded-[8px] bg-[#09244F] hover:bg-[#133372] text-white text-[14px] font-medium transition-colors cursor-pointer"
              >
                เข้าใจแล้ว
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
