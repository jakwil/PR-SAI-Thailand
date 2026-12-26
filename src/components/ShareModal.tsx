import React, { useState } from 'react';
import { X, Share2, Copy, Check, Smartphone } from 'lucide-react';
import { recordShareEvent } from '../utils/analytics';
import { playDigitalSound } from '../utils/audioEffects';

export interface ShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  item: {
    id: string;
    title: string;
    category?: string;
    description?: string;
    imageUrl?: string;
    linkUrl?: string;
    badge?: string;
  } | null;
}

export const ShareModal: React.FC<ShareModalProps> = ({
  isOpen,
  onClose,
  item,
}) => {
  const [copied, setCopied] = useState(false);
  const [lastAction, setLastAction] = useState<string | null>(null);

  if (!isOpen || !item) return null;

  const currentOrigin = typeof window !== 'undefined' ? window.location.origin : '';
  const shareUrl = item.linkUrl && item.linkUrl.startsWith('http')
    ? item.linkUrl
    : `${currentOrigin}/#item-${item.id}`;

  const shareTitle = `${item.title} | สตง. สำนักงานการตรวจเงินแผ่นดิน`;
  const shareText = `${item.title} - ติดตามข้อมูลข่าวสารและนวัตกรรมตรวจเงินแผ่นดินได้ที่`;

  const handleCopyLink = async () => {
    try {
      playDigitalSound('select');
      await navigator.clipboard.writeText(`${shareTitle}\n${shareUrl}`);
      setCopied(true);
      setLastAction('คัดลอกลิงก์ไปยังคลิปบอร์ดแล้ว');
      recordShareEvent(item.id, item.title, 'copy_link', item.category, shareUrl);
      setTimeout(() => {
        setCopied(false);
        setLastAction(null);
      }, 3000);
    } catch {
      // Fallback
    }
  };

  const handleShareFacebook = () => {
    playDigitalSound('blip');
    recordShareEvent(item.id, item.title, 'facebook', item.category, shareUrl);
    const fbUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(shareUrl)}&quote=${encodeURIComponent(shareTitle)}`;
    window.open(fbUrl, '_blank', 'width=600,height=500');
    setLastAction('เปิดแชร์ไปยัง Facebook');
  };

  const handleShareLine = () => {
    playDigitalSound('blip');
    recordShareEvent(item.id, item.title, 'line', item.category, shareUrl);
    const lineUrl = `https://social-plugins.line.me/lineit/share?url=${encodeURIComponent(shareUrl)}&text=${encodeURIComponent(shareTitle)}`;
    window.open(lineUrl, '_blank', 'width=600,height=500');
    setLastAction('เปิดแชร์ไปยัง LINE');
  };

  const handleShareTwitter = () => {
    playDigitalSound('blip');
    recordShareEvent(item.id, item.title, 'twitter', item.category, shareUrl);
    const tweetUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(shareTitle)}&url=${encodeURIComponent(shareUrl)}&hashtags=สตง,SAIThailand,ตรวจเงินแผ่นดิน,eAudit`;
    window.open(tweetUrl, '_blank', 'width=600,height=500');
    setLastAction('เปิดแชร์ไปยัง X (Twitter)');
  };

  const handleNativeShare = async () => {
    if (typeof navigator !== 'undefined' && navigator.share) {
      try {
        playDigitalSound('select');
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl,
        });
        recordShareEvent(item.id, item.title, 'native', item.category, shareUrl);
        setLastAction('แชร์ผ่านระบบปฏิบัติการสำเร็จ');
      } catch {
        // User cancelled share
      }
    }
  };

  const canNativeShare = typeof navigator !== 'undefined' && !!navigator.share;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 dialog-backdrop"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
    >
      <div
        className="relative w-full max-w-md rounded-[12px] dialog-surface p-6 text-left space-y-5"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 pb-4 border-b border-[var(--border-default)]">
          <div className="flex items-center gap-3">
            <Share2 className="w-5 h-5 text-[var(--text-heading)] shrink-0" />
            <div>
              <h3 className="text-[17px] font-medium text-[var(--text-heading)]">
                แชร์ข่าว / สื่อ สตง.
              </h3>
              <p className="text-[13px] text-[var(--text-secondary)]">
                ร่วมสร้างการรับรู้และความโปร่งใสภาครัฐ
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => {
              playDigitalSound('switch');
              onClose();
            }}
            className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--text-heading)] hover:bg-[var(--surface-alt)] transition-colors cursor-pointer"
            aria-label="ปิดหน้าต่าง"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Preview */}
        <div className="p-4 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] space-y-1.5">
          <div className="flex items-center justify-between gap-2 text-[13px] text-[var(--text-secondary)]">
            <span>{item.category || 'ข่าว สตง.'}</span>
            {item.badge && <span>{item.badge}</span>}
          </div>
          <h4 className="text-[15px] leading-[24px] font-medium text-[var(--text-heading)] line-clamp-2">
            {item.title}
          </h4>
          {item.description && (
            <p className="text-[13px] leading-[20px] text-[var(--text-secondary)] line-clamp-2">
              {item.description}
            </p>
          )}
          <div className="text-[13px] text-[var(--text-secondary)] truncate pt-2 border-t border-[var(--border-default)]">
            {shareUrl}
          </div>
        </div>

        {/* Actions */}
        <div className="space-y-3">
          <span className="text-[14px] font-medium text-[var(--text-heading)] block">
            เลือกช่องทางแชร์ข่าว:
          </span>

          <div className="grid grid-cols-3 gap-2.5">
            <button
              type="button"
              onClick={handleShareLine}
              className="flex flex-col items-center justify-center gap-1 py-3 px-2 rounded-[4px] bg-[var(--surface-alt)] border border-[var(--border-default)] hover:border-[var(--text-secondary)] transition-colors cursor-pointer min-h-[64px]"
            >
              <span className="text-[14px] font-medium text-[#06c755]">LINE</span>
              <span className="text-[13px] text-[var(--text-secondary)]">แชร์ LINE</span>
            </button>

            <button
              type="button"
              onClick={handleShareFacebook}
              className="flex flex-col items-center justify-center gap-1 py-3 px-2 rounded-[4px] bg-[var(--surface-alt)] border border-[var(--border-default)] hover:border-[var(--text-secondary)] transition-colors cursor-pointer min-h-[64px]"
            >
              <span className="text-[15px] font-medium text-[#1877f2]">f</span>
              <span className="text-[13px] text-[var(--text-secondary)]">Facebook</span>
            </button>

            <button
              type="button"
              onClick={handleShareTwitter}
              className="flex flex-col items-center justify-center gap-1 py-3 px-2 rounded-[4px] bg-[var(--surface-alt)] border border-[var(--border-default)] hover:border-[var(--text-secondary)] transition-colors cursor-pointer min-h-[64px]"
            >
              <span className="text-[15px] font-medium text-[var(--text-heading)]">𝕏</span>
              <span className="text-[13px] text-[var(--text-secondary)]">X (Twitter)</span>
            </button>
          </div>

          {canNativeShare && (
            <button
              type="button"
              onClick={handleNativeShare}
              className="btn-secondary w-full"
            >
              <Smartphone className="w-4 h-4" />
              <span>แชร์ผ่านแอปอื่นในอุปกรณ์ (มือถือ / แท็บเล็ต)</span>
            </button>
          )}

          <button
            type="button"
            onClick={handleCopyLink}
            className="btn-primary w-full"
          >
            {copied ? (
              <>
                <Check className="w-4 h-4" />
                <span>คัดลอกลิงก์สำเร็จแล้ว!</span>
              </>
            ) : (
              <>
                <Copy className="w-4 h-4" />
                <span>คัดลอกลิงก์ข่าว (Copy Link)</span>
              </>
            )}
          </button>
        </div>

        {lastAction && (
          <div className="flex items-center gap-2 text-[13px] text-[var(--text-secondary)] pt-1">
            <span className="w-2 h-2 rounded-full bg-[#12B76A] shrink-0" />
            <span>{lastAction}</span>
          </div>
        )}
      </div>
    </div>
  );
};
