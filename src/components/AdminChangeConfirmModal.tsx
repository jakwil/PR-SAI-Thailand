import React, { useState, useEffect } from 'react';
import {
  X,
  ShieldCheck,
  AlertTriangle,
  Trash2,
  CheckCircle2,
  Settings,
  RefreshCw,
  ArrowRight,
} from 'lucide-react';
import { playDigitalSound } from '../utils/audioEffects';

export type AdminConfirmMode = 'publish' | 'update' | 'delete' | 'settings';

export interface AdminConfirmPreviewField {
  label: string;
  value: string;
  mono?: boolean;
}

export interface PendingAdminAction {
  mode: AdminConfirmMode;
  sectionName: string;
  actionTitle: string;
  itemTitle: string;
  description?: string;
  imageUrl?: string;
  summaryFields?: AdminConfirmPreviewField[];
  confirmLabel?: string;
  onConfirm: () => Promise<void>;
}

interface AdminChangeConfirmModalProps {
  action: PendingAdminAction | null;
  onCancel: () => void;
}

export const AdminChangeConfirmModal: React.FC<AdminChangeConfirmModalProps> = ({
  action,
  onCancel,
}) => {
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  useEffect(() => {
    setIsSubmitting(false);
    setErrorMsg(null);
  }, [action]);

  if (!action) return null;

  const isDelete = action.mode === 'delete';
  const isSettings = action.mode === 'settings';

  const handleConfirm = async () => {
    if (isSubmitting) return;
    setIsSubmitting(true);
    setErrorMsg(null);
    playDigitalSound('select');

    try {
      await action.onConfirm();
      playDigitalSound('confirm');
      onCancel();
    } catch (err: any) {
      console.error('Admin confirm action failed:', err);
      playDigitalSound('blip');
      setErrorMsg(
        err?.message ||
          'ไม่สามารถบันทึกการเปลี่ยนแปลงลงฐานข้อมูลได้ กรุณาตรวจสอบการเชื่อมต่อและสิทธิ์ผู้ดูแลระบบ'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const defaultConfirmText = isDelete
    ? 'ยืนยันการลบถาวร'
    : action.mode === 'publish'
      ? 'ยืนยันเผยแพร่ขึ้นเว็บไซต์ (Confirm & Publish)'
      : isSettings
        ? 'ยืนยันบันทึกการตั้งค่า'
        : 'ยืนยันการแก้ไข & เผยแพร่';

  return (
    <div
      className="fixed inset-0 z-[95] flex items-center justify-center p-4 dialog-backdrop overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="relative w-full max-w-lg my-6 rounded-[12px] dialog-surface overflow-hidden flex flex-col max-h-[90vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[var(--border-default)] flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            {isDelete ? (
              <Trash2 className="w-5 h-5 text-[#DC2626] shrink-0" />
            ) : isSettings ? (
              <Settings className="w-5 h-5 text-[var(--text-heading)] shrink-0" />
            ) : (
              <ShieldCheck className="w-5 h-5 text-[var(--text-heading)] shrink-0" />
            )}
            <div className="min-w-0">
              <span className="text-[13px] text-[var(--text-secondary)] block truncate">
                {action.sectionName} · Pre-Publish Verification
              </span>
              <h3 className="text-[16px] font-medium text-[var(--text-heading)] truncate">
                {action.actionTitle}
              </h3>
            </div>
          </div>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => {
              playDigitalSound('blip');
              onCancel();
            }}
            className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--text-heading)] hover:bg-[var(--surface-alt)] transition-colors cursor-pointer disabled:opacity-40"
            title="ยกเลิก"
            aria-label="ยกเลิก"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-4 flex-1">
          <div className="p-4 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] flex items-start gap-3 text-[14px]">
            {isDelete ? (
              <AlertTriangle className="w-5 h-5 text-[#DC2626] shrink-0 mt-0.5" />
            ) : (
              <ShieldCheck className="w-5 h-5 text-[var(--accent-blue)] shrink-0 mt-0.5" />
            )}
            <div className="space-y-1">
              <p className={`font-medium ${isDelete ? 'text-[#DC2626]' : 'text-[var(--text-heading)]'}`}>
                {isDelete
                  ? 'คำเตือน: กรุณายืนยันก่อนลบข้อมูลออกจากระบบ'
                  : 'กรุณาตรวจสอบรายละเอียดก่อนเผยแพร่การเปลี่ยนแปลง'}
              </p>
              <p className="text-[13px] text-[var(--text-secondary)] leading-[20px]">
                {action.description ||
                  (isDelete
                    ? 'เมื่อยืนยันแล้ว รายการนี้จะถูกลบออกจากฐานข้อมูล Firestore และหน้าเว็บไซต์สาธารณะทันทีโดยไม่กลับมาอีก'
                    : 'เมื่อกดยืนยัน ข้อมูลจะถูกบันทึกเข้าสู่ฐานข้อมูล Cloud Firestore และแสดงผลบนหน้าเว็บไซต์ PR - SAI Thailand ทันที')}
              </p>
            </div>
          </div>

          {/* Preview Card */}
          <div className="p-4 rounded-[8px] border border-[var(--border-default)] space-y-3">
            <div className="flex items-start gap-3">
              {action.imageUrl && (
                <img
                  src={action.imageUrl}
                  alt={action.itemTitle}
                  className="w-20 h-16 object-cover rounded-[4px] border border-[var(--border-default)] shrink-0 bg-[var(--surface-alt)]"
                  onError={(e) => {
                    const target = e.target as HTMLImageElement;
                    target.style.display = 'none';
                  }}
                />
              )}
              <div className="min-w-0 flex-1">
                <span className="text-[13px] text-[var(--text-secondary)] block mb-0.5">
                  รายการที่ดำเนินการ:
                </span>
                <h4 className="text-[15px] font-medium text-[var(--text-heading)] leading-[24px] break-words">
                  {action.itemTitle}
                </h4>
              </div>
            </div>

            {action.summaryFields && action.summaryFields.length > 0 && (
              <div className="pt-3 border-t border-[var(--border-default)] space-y-1.5">
                {action.summaryFields.map((field, idx) => (
                  <div
                    key={`${field.label}-${idx}`}
                    className="flex flex-col sm:flex-row sm:items-center justify-between gap-1 text-[13px]"
                  >
                    <span className="text-[var(--text-secondary)] shrink-0">{field.label}:</span>
                    <span className="text-[var(--text-heading)] sm:text-right break-all line-clamp-2 font-medium">
                      {field.value || '-'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {errorMsg && (
            <div className="p-3.5 rounded-[8px] border border-[#DC2626] bg-[var(--surface-alt)] text-[13px] flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 text-[#DC2626] shrink-0 mt-0.5" />
              <div>
                <p className="font-medium text-[#DC2626]">เกิดข้อผิดพลาดในการบันทึกข้อมูล</p>
                <p className="mt-0.5 text-[var(--text-body)] leading-[20px]">{errorMsg}</p>
              </div>
            </div>
          )}
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[var(--border-default)] flex flex-col-reverse sm:flex-row items-center justify-end gap-2.5 shrink-0">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={() => {
              playDigitalSound('blip');
              onCancel();
            }}
            className="btn-secondary w-full sm:w-auto disabled:opacity-40"
          >
            ยกเลิก / กลับไปแก้ไข
          </button>

          <button
            type="button"
            disabled={isSubmitting}
            onClick={handleConfirm}
            className={`w-full sm:w-auto inline-flex items-center justify-center gap-2 h-[44px] md:h-[40px] px-5 rounded-[4px] text-[14px] font-medium transition-colors cursor-pointer disabled:opacity-60 ${
              isDelete
                ? 'bg-[#DC2626] hover:bg-[#B91C1C] text-white'
                : 'bg-[var(--accent-blue)] hover:bg-[var(--accent-blue-hover)] text-white'
            }`}
          >
            {isSubmitting ? (
              <>
                <RefreshCw className="w-4 h-4 animate-spin" />
                <span>กำลังบันทึกสู่ระบบ...</span>
              </>
            ) : isDelete ? (
              <>
                <Trash2 className="w-4 h-4" />
                <span>{action.confirmLabel || defaultConfirmText}</span>
              </>
            ) : (
              <>
                <CheckCircle2 className="w-4 h-4" />
                <span>{action.confirmLabel || defaultConfirmText}</span>
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
};
