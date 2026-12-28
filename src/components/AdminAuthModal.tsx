import React, { useState, useEffect } from 'react';
import {
  ShieldCheck,
  X,
  Lock,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertTriangle,
  RefreshCw,
  ArrowRight,
  KeyRound,
  UserCheck,
} from 'lucide-react';
import { User } from 'firebase/auth';
import {
  auth,
  ADMIN_EMAILS,
  isAuthorizedAdminEmail,
  isPasscodeExemptAdminEmail,
  signInAdminWithGoogle,
  signOutAdmin,
} from '../firebase';
import { playDigitalSound } from '../utils/audioEffects';

interface AdminAuthModalProps {
  isOpen: boolean;
  onClose: () => void;
  onAuthSuccess: (email: string) => void;
  embedded?: boolean;
  hideClose?: boolean;
}

// SHA-256 digests of "<lowercase_email>:<passcode>"
const ADMIN_PASSCODE_HASHES: Record<string, string> = {
  'jakwil@jakwil.page': 'd3b8a57ccd23f9bb8cf6a3830eb2e5432bcc78eb36af2637125cbdcb05fa935c',
  'auditpicture.webapp@gmail.com': 'f04de4b527b6a6d85f9425fd4978c1b982b972a99b6eacc0d56362b85358a027',
};

async function sha256Hex(input: string): Promise<string> {
  const bytes = new TextEncoder().encode(input);
  const hashBuffer = await crypto.subtle.digest('SHA-256', bytes);
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export const AdminAuthModal: React.FC<AdminAuthModalProps> = ({
  isOpen,
  onClose,
  onAuthSuccess,
  embedded = false,
  hideClose = false,
}) => {
  const [googleUser, setGoogleUser] = useState<User | null>(null);
  const [isSigningInGoogle, setIsSigningInGoogle] = useState(false);
  const [passcode, setPasscode] = useState('');
  const [showPasscode, setShowPasscode] = useState(false);
  const [isVerifyingPasscode, setIsVerifyingPasscode] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [unauthorizedDomainHint, setUnauthorizedDomainHint] = useState<string | null>(null);

  useEffect(() => {
    if (isOpen) {
      setErrorMsg(null);
      setUnauthorizedDomainHint(null);
      setPasscode('');
      const current = auth.currentUser;
      if (current && isAuthorizedAdminEmail(current.email)) {
        setGoogleUser(current);
      } else {
        setGoogleUser(null);
      }
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const handleAuthError = (err: any) => {
    const code = err?.code || '';
    if (code === 'auth/popup-closed-by-user' || code === 'auth/cancelled-popup-request') {
      setErrorMsg('ยกเลิกการเชื่อมต่อบัญชี Google Account กรุณากดลองใหม่อีกครั้ง');
    } else if (code === 'auth/popup-blocked') {
      setErrorMsg('เบราว์เซอร์บล็อกหน้าต่างป๊อปอัป กรุณาอนุญาต Pop-up สำหรับเว็บไซต์นี้แล้วลองใหม่');
    } else if (code === 'auth/unauthorized-domain') {
      const host = typeof window !== 'undefined' ? window.location.hostname : '';
      setUnauthorizedDomainHint(host);
      setErrorMsg(
        `โดเมน "${host}" ยังไม่ได้รับอนุญาตใน Firebase Authentication กรุณาเพิ่มใน Firebase Console → Authentication → Settings → Authorized domains`
      );
    } else {
      setErrorMsg(err?.message || 'ไม่สามารถเชื่อมต่อ Google Account ได้ กรุณาลองใหม่อีกครั้ง');
    }
    playDigitalSound('blip');
  };

  const handleSelectGoogleAccount = async (hintEmail?: string) => {
    setErrorMsg(null);
    setUnauthorizedDomainHint(null);
    setIsSigningInGoogle(true);
    playDigitalSound('select');

    try {
      const user = await signInAdminWithGoogle(hintEmail);
      const signedInEmail = user.email?.trim().toLowerCase() || '';
      if (isPasscodeExemptAdminEmail(signedInEmail)) {
        playDigitalSound('confirm');
        onAuthSuccess(signedInEmail);
        return;
      }
      setGoogleUser(user);
      setPasscode('');
      playDigitalSound('confirm');
    } catch (err: any) {
      console.error('Google Admin Sign-In error:', err);
      handleAuthError(err);
    } finally {
      setIsSigningInGoogle(false);
    }
  };

  const handleSwitchAccount = async () => {
    playDigitalSound('click');
    setErrorMsg(null);
    setPasscode('');
    await signOutAdmin().catch(() => null);
    setGoogleUser(null);
  };

  const handleVerifyPasscode = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!googleUser?.email) return;

    const email = googleUser.email.trim().toLowerCase();
    const expectedHash = ADMIN_PASSCODE_HASHES[email];
    if (!expectedHash) {
      setErrorMsg('บัญชีนี้ไม่ได้รับอนุญาตให้เข้าใช้งานระบบ Admin');
      return;
    }

    if (!passcode) {
      setErrorMsg('กรุณากรอก Passcode เพื่อยืนยันตัวตน');
      playDigitalSound('blip');
      return;
    }

    setIsVerifyingPasscode(true);
    setErrorMsg(null);

    try {
      const digest = await sha256Hex(`${email}:${passcode}`);
      if (digest === expectedHash) {
        playDigitalSound('confirm');
        onAuthSuccess(email);
      } else {
        playDigitalSound('blip');
        setErrorMsg(`Passcode สำหรับบัญชี ${email} ไม่ถูกต้อง กรุณาลองใหม่อีกครั้ง`);
      }
    } catch (err) {
      console.error('Passcode verification error:', err);
      setErrorMsg('เกิดข้อผิดพลาดในการตรวจสอบรหัสผ่าน');
    } finally {
      setIsVerifyingPasscode(false);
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
                เข้าสู่ระบบผู้ดูแลหลัก (Full Admin)
              </h3>
              <p className="text-[13px] text-[var(--text-secondary)]">
                เลือก Google Account เพื่อยืนยันสิทธิ์ผู้ดูแลระบบ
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

          {/* Step Indicator */}
          <div className="flex items-center gap-2 text-[13px]">
            <div
              className={`flex-1 pb-2 border-b-2 flex items-center gap-1.5 ${
                googleUser
                  ? 'border-[#12B76A] text-[var(--text-heading)] font-medium'
                  : 'border-[var(--accent-blue)] text-[var(--text-heading)] font-medium'
              }`}
            >
              {googleUser ? (
                <CheckCircle2 className="w-4 h-4 text-[#12B76A] shrink-0" />
              ) : (
                <UserCheck className="w-4 h-4 shrink-0" />
              )}
              <span>1. เลือก Google Account</span>
            </div>
            <div
              className={`flex-1 pb-2 border-b-2 flex items-center gap-1.5 ${
                googleUser
                  ? 'border-[var(--accent-blue)] text-[var(--text-heading)] font-medium'
                  : 'border-[var(--border-default)] text-[var(--text-secondary)]'
              }`}
            >
              <KeyRound className="w-4 h-4 shrink-0" />
              <span>2. ยืนยัน Passcode</span>
            </div>
          </div>

          {!googleUser ? (
            <div className="space-y-3">
              <p className="text-[14px] text-[var(--text-body)] leading-[22px]">
                กรุณาเลือกบัญชี <strong className="font-medium text-[var(--text-heading)]">Google Account</strong> ที่ได้รับสิทธิ์ผู้ดูแลระบบเพื่อดำเนินการต่อ:
              </p>

              <div className="space-y-2">
                {ADMIN_EMAILS.map((email, idx) => {
                  const noPasscode = isPasscodeExemptAdminEmail(email);
                  return (
                    <button
                      key={email}
                      type="button"
                      disabled={isSigningInGoogle}
                      onClick={() => handleSelectGoogleAccount(email)}
                      className="w-full p-3.5 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] hover:border-[var(--accent-blue)] transition-colors flex items-center justify-between gap-3 text-left cursor-pointer disabled:opacity-50"
                    >
                      <div className="flex items-center gap-3 min-w-0">
                        <div className="w-9 h-9 rounded-full bg-[var(--surface-bg)] border border-[var(--border-default)] text-[var(--text-heading)] flex items-center justify-center shrink-0 font-medium text-[14px]">
                          G
                        </div>
                        <div className="min-w-0">
                          <div className="text-[14px] font-medium text-[var(--text-heading)] truncate">
                            {email}
                          </div>
                          <div className="text-[13px] text-[var(--text-secondary)] flex items-center gap-1.5 flex-wrap">
                            <span>บัญชีผู้ดูแลระบบ #{idx + 1} · Google Sign-In</span>
                            {noPasscode && (
                              <span className="text-[#12B76A] font-medium">
                                · ไม่ต้องใช้ Passcode
                              </span>
                            )}
                          </div>
                        </div>
                      </div>
                      <ArrowRight className="w-4 h-4 text-[var(--text-secondary)] shrink-0" />
                    </button>
                  );
                })}
              </div>

              <button
                type="button"
                disabled={isSigningInGoogle}
                onClick={() => handleSelectGoogleAccount()}
                className="btn-primary w-full disabled:opacity-60"
              >
                {isSigningInGoogle ? (
                  <>
                    <RefreshCw className="w-4 h-4 animate-spin" />
                    <span>กำลังเปิดหน้าต่างเลือกบัญชี Google...</span>
                  </>
                ) : (
                  <>
                    <UserCheck className="w-4 h-4" />
                    <span>เปิดหน้าต่างเลือกบัญชี Google Account</span>
                  </>
                )}
              </button>
            </div>
          ) : (
            <form onSubmit={handleVerifyPasscode} className="space-y-4">
              <div className="p-3.5 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] flex items-center justify-between gap-2">
                <div className="flex items-center gap-3 min-w-0">
                  {googleUser.photoURL ? (
                    <img
                      src={googleUser.photoURL}
                      alt={googleUser.email || 'Admin'}
                      className="w-9 h-9 rounded-full border border-[var(--border-default)] shrink-0"
                    />
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-[var(--surface-bg)] border border-[var(--border-default)] flex items-center justify-center text-[var(--text-heading)] font-medium text-[14px] shrink-0">
                      {googleUser.email?.[0]?.toUpperCase() || 'A'}
                    </div>
                  )}
                  <div className="min-w-0">
                    <div className="text-[13px] text-[#12B76A] font-medium">
                      ยืนยัน Google Account สำเร็จ
                    </div>
                    <div className="text-[14px] font-medium text-[var(--text-heading)] truncate">
                      {googleUser.email}
                    </div>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={handleSwitchAccount}
                  className="btn-secondary !h-[36px] !px-3 !text-[13px] shrink-0"
                >
                  สลับบัญชี
                </button>
              </div>

              {isPasscodeExemptAdminEmail(googleUser.email) ? (
                <div className="space-y-4">
                  <p className="text-[14px] text-[var(--text-body)] bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] p-3.5">
                    บัญชีนี้ได้รับอนุญาตให้เข้าใช้งานระบบ Admin ด้วย Google Account โดยไม่ต้องกรอก Passcode
                  </p>
                  <div className="flex items-center justify-end gap-2">
                    <button type="button" onClick={onClose} className="btn-secondary">
                      ยกเลิก
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        playDigitalSound('confirm');
                        onAuthSuccess(googleUser.email!.trim().toLowerCase());
                      }}
                      className="btn-primary"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      <span>เข้าสู่ระบบ Admin ทันที</span>
                    </button>
                  </div>
                </div>
              ) : (
                <>
                  <div>
                    <label className="block text-[14px] text-[var(--text-heading)] font-medium mb-1.5">
                      กรอก Passcode ประจำบัญชีนี้
                    </label>
                    <div className="relative">
                      <Lock className="w-4 h-4 text-[var(--text-secondary)] absolute left-3 top-[12px] pointer-events-none" />
                      <input
                        type={showPasscode ? 'text' : 'password'}
                        value={passcode}
                        onChange={(e) => setPasscode(e.target.value)}
                        autoFocus
                        placeholder="ระบุ Passcode..."
                        className="input-clean w-full !pl-9 !pr-10 !h-[42px]"
                      />
                      <button
                        type="button"
                        onClick={() => setShowPasscode(!showPasscode)}
                        className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-heading)] absolute right-1 top-[3px] cursor-pointer"
                        title={showPasscode ? 'ซ่อน Passcode' : 'แสดง Passcode'}
                      >
                        {showPasscode ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                      </button>
                    </div>
                  </div>

                  <div className="flex items-center justify-end gap-2 pt-1">
                    <button type="button" onClick={onClose} className="btn-secondary">
                      ยกเลิก
                    </button>
                    <button
                      type="submit"
                      disabled={isVerifyingPasscode}
                      className="btn-primary disabled:opacity-60"
                    >
                      <ShieldCheck className="w-4 h-4" />
                      <span>{isVerifyingPasscode ? 'กำลังตรวจสอบ...' : 'เข้าสู่ระบบ Admin'}</span>
                    </button>
                  </div>
                </>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
};
