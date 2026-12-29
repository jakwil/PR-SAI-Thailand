import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  X,
  AlertTriangle,
  RefreshCw,
} from 'lucide-react';
import { signInAdminWithGoogle } from '../firebase';
import { playDigitalSound } from '../utils/audioEffects';

interface AdminAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: (email: string) => void;
  embedded?: boolean;
  hideClose?: boolean;
}

export const AdminAuthModal: React.FC<AdminAuthModalProps> = ({
  isOpen,
  onClose,
  onAuthSuccess,
  embedded = false,
  hideClose = false,
}) => {
  const [isSigningInGoogle, setIsSigningInGoogle] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [unauthorizedDomainHint, setUnauthorizedDomainHint] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      setUnauthorizedDomainHint(null);
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleAuthError = (err: any) => {
    const code = err?.code || '';
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      setErrorMsg('ยกเลิกการเข้าสู่ระบบด้วย Google กรุณากดลองใหม่อีกครั้ง');
    } else if (code === 'auth/popup-blocked') {
      setErrorMsg('เบราว์เซอร์บล็อกหน้าต่างป๊อปอัป กรุณาอนุญาต Pop-up สำหรับเว็บไซต์นี้แล้วลองใหม่');
    } else if (code === 'auth/unauthorized-domain') {
      const host = typeof window !== 'undefined' ? window.location.hostname : '';
      setUnauthorizedDomainHint(host);
      setErrorMsg(
        `โดเมน "${host}" ยังไม่ได้รับอนุญาตใน Firebase Authentication กรุณาเพิ่มใน Firebase Console → Authentication → Settings → Authorized domains`
      );
    } else {
      setErrorMsg(err?.message || 'ไม่สามารถเข้าสู่ระบบด้วย Google ได้ กรุณาลองใหม่อีกครั้ง');
    }
    playDigitalSound('blip');
  };

  const handleGoogleSignIn = async () => {
    setErrorMsg(null);
    setUnauthorizedDomainHint(null);
    setIsSigningInGoogle(true);
    playDigitalSound('select');

    try {
      const user = await signInAdminWithGoogle();
      const signedInEmail = user.email?.trim().toLowerCase() || '';
      playDigitalSound('confirm');
      onAuthSuccess(signedInEmail);
    } catch (err: any) {
      console.error('Google Admin Sign-In error:', err);
      handleAuthError(err);
    } finally {
      setIsSigningInGoogle(false);
    }
  };

  return (
    <div
      className={
        embedded
          ? 'w-full flex items-center justify-center'
          : 'fixed inset-0 z-[80] flex items-center justify-center p-4 dialog-backdrop'
      }
      role={embedded ? undefined : 'dialog'}
      aria-modal={embedded ? undefined : 'true'}
    >
      <div className="relative w-full max-w-md rounded-[12px] dialog-surface overflow-hidden shadow-xl">
        {/* Header */}
        <div className="px-6 py-4 border-b border-[var(--border-default)] flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <ShieldCheck className="w-5 h-5 text-[var(--text-heading)] shrink-0" />
            <div className="min-w-0">
              <h3 className="text-[16px] font-medium text-[var(--text-heading)]">
                เข้าสู่ระบบผู้ดูแลระบบ
              </h3>
              <p className="text-[13px] text-[var(--text-secondary)]">
                ยืนยันตัวตนด้วยบัญชี Google ที่ได้รับสิทธิ์
              </p>
            </div>
          </div>

          {!hideClose && (
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--text-heading)] hover:bg-[var(--surface-alt)] transition-colors cursor-pointer"
              title="ปิดหน้าต่าง"
              aria-label="ปิดหน้าต่าง"
            >
              <X className="w-5 h-5" />
            </button>
          )}
        </div>

        {/* Body */}
        <div className="p-6 space-y-5">
          {errorMsg && (
            <div className="p-3.5 rounded-[8px] bg-[var(--surface-alt)] border border-[#DC2626] text-[13px] flex items-start gap-2.5 text-[var(--text-body)]">
              <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
              <div className="space-y-1">
                <p className="leading-[20px]">{errorMsg}</p>
                {unauthorizedDomainHint && (
                  <p className="text-[13px] font-medium text-[var(--text-heading)] break-all">
                    Domain ที่ต้องเพิ่ม: {unauthorizedDomainHint}
                  </p>
                )}
              </div>
            </div>
          )}

          <p className="text-[14px] text-[var(--text-body)] leading-[22px]">
            กรุณาเข้าสู่ระบบด้วยบัญชี <strong className="font-medium text-[var(--text-heading)]">Google</strong> ที่ได้รับสิทธิ์ผู้ดูแลระบบเพื่อจัดการข้อมูล
          </p>

          <button
            type="button"
            disabled={isSigningInGoogle}
            onClick={handleGoogleSignIn}
            className="btn-primary w-full disabled:opacity-60"
          >
            {isSigningInGoogle ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>กำลังเข้าสู่ระบบด้วย Google...</span>
              </>
            ) : (
              <>
                <svg className="w-4 h-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                  <path
                    fill="currentColor"
                    d="M21.35 11.1h-9.18v2.98h5.27c-.23 1.48-1.7 4.35-5.27 4.35-3.17 0-5.76-2.63-5.76-5.87s2.59-5.87 5.76-5.87c1.81 0 3.02.77 3.71 1.43l2.53-2.44C16.78 4.18 14.68 3.25 12.17 3.25 7.21 3.25 3.2 7.26 3.2 12.22s4.01 8.97 8.97 8.97c5.18 0 8.62-3.64 8.62-8.77 0-.59-.07-1.04-.14-1.32z"
                  />
                </svg>
                <span>เข้าสู่ระบบด้วย Google</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
