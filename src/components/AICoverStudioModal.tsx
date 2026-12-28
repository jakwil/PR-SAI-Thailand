import React, { useState, useEffect } from 'react';
import {
  X,
  Wand2,
  Check,
  Camera,
  Cpu,
  Building2,
  BarChart3,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import { playDigitalSound } from '../utils/audioEffects';
import { getAdminAuthHeaders } from '../firebase';

interface AICoverStudioModalProps {
  isOpen: boolean;
  onClose: () => void;
  storyTitle?: string;
  subtitle?: string;
  category?: string;
  onSelectImage: (imageUrl: string) => void;
}

export const AICoverStudioModal: React.FC<AICoverStudioModalProps> = ({
  isOpen,
  onClose,
  storyTitle = '',
  subtitle = '',
  category = '',
  onSelectImage,
}) => {
  const [prompt, setPrompt] = useState('');
  const [selectedStyle, setSelectedStyle] = useState<'inspection' | 'digital' | 'official' | 'infographic'>('digital');
  const [isGenerating, setIsGenerating] = useState(false);
  const [currentResultUrl, setCurrentResultUrl] = useState<string | null>(null);
  const [generationNote, setGenerationNote] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const curatedCovers = [
    {
      id: 'insp-1',
      title: 'วิศวกรและผู้บริหาร สตง. ตรวจงานโครงสร้าง',
      styleName: 'ภาพถ่ายข่าวสมจริง',
      category: 'การลงพื้นที่ตรวจสอบ',
      url: '/src/assets/images/sai_hero_inspection_1792297056517.jpg',
    },
    {
      id: 'digi-1',
      title: 'ศูนย์ปฏิบัติการ Digital Audit & ข้อมูลงบประมาณ',
      styleName: 'เทคโนโลยีดิจิทัล AI',
      category: 'นวัตกรรมดิจิทัล',
      url: '/src/assets/images/sai_digital_audit_ai_1792297056483.jpg',
    },
    {
      id: 'press-1',
      title: 'ภาพชุดการประชุมแถลงข่าว คณะผู้บริหาร สตง.',
      styleName: 'แถลงข่าวทางการ',
      category: 'ข่าวภาพนิ่ง',
      url: '/src/assets/images/sai_press_photo_1791791796122.jpg',
    },
    {
      id: 'info-1',
      title: 'Infographic: สรุปผลสัมฤทธิ์และดัชนีความโปร่งใส',
      styleName: 'สรุปสาระสำคัญ',
      category: 'อินโฟกราฟิก',
      url: '/src/assets/images/sai_infographic_stats_1791791809566.jpg',
    },
  ];

  useEffect(() => {
    if (isOpen) {
      setPrompt(storyTitle || 'ภารกิจตรวจสอบเงินแผ่นดินเพื่อประโยชน์สูงสุดของประเทศชาติ');
      setCurrentResultUrl(null);
      setError(null);
      setGenerationNote(null);
    }
  }, [isOpen, storyTitle]);

  if (!isOpen) return null;

  const handleGenerateCover = async () => {
    try {
      setIsGenerating(true);
      setError(null);
      setGenerationNote(null);
      playDigitalSound('select');

      const authHeaders = await getAdminAuthHeaders();
      const res = await fetch('/api/ai/generate-cover', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json', ...authHeaders },
        body: JSON.stringify({
          prompt: prompt.trim(),
          storyTitle,
          subtitle,
          category,
          style: selectedStyle,
          aspectRatio: '16:9',
        }),
      });

      const data = await res.json();

      if (!res.ok) {
        throw new Error(data.error || 'สร้างภาพ COVER ไม่สำเร็จ');
      }

      if (data.imageUrl) {
        setCurrentResultUrl(data.imageUrl);
        if (data.note) setGenerationNote(data.note);
        playDigitalSound('confirm');
      } else {
        throw new Error('ไม่ได้รับข้อมูลรูปภาพจาก AI');
      }
    } catch (err: any) {
      console.error('Generate cover error:', err);
      setError(err.message || 'เกิดข้อผิดพลาดในการสร้างภาพ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setIsGenerating(false);
    }
  };

  const compressDataUrlIfNeeded = (url: string, maxChars = 450000): Promise<string> => {
    if (!url.startsWith('data:image/') || url.length <= maxChars) {
      return Promise.resolve(url);
    }
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        let w = img.width;
        let h = img.height;
        const maxWidth = 1280;
        if (w > maxWidth) {
          h = Math.round((h * maxWidth) / w);
          w = maxWidth;
        }
        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) return resolve(url);
        ctx.drawImage(img, 0, 0, w, h);
        const compressed = canvas.toDataURL('image/jpeg', 0.82);
        resolve(compressed.length < url.length ? compressed : url);
      };
      img.onerror = () => resolve(url);
      img.src = url;
    });
  };

  const handleApplyImage = async (url: string) => {
    playDigitalSound('confirm');
    const safeUrl = await compressDataUrlIfNeeded(url);
    onSelectImage(safeUrl);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 dialog-backdrop overflow-y-auto"
      role="dialog"
      aria-modal="true"
    >
      <div
        className="relative w-full max-w-3xl my-6 rounded-[12px] dialog-surface overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[var(--border-default)] flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <Wand2 className="w-5 h-5 text-[var(--text-heading)] shrink-0" />
            <div className="min-w-0">
              <span className="text-[13px] text-[var(--text-secondary)] block">
                AI Cover Studio (High Quality 16:9)
              </span>
              <h3 className="text-[17px] font-medium text-[var(--text-heading)] truncate">
                ให้ AI ออกแบบภาพ COVER ข่าว Hero อัตโนมัติ
              </h3>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--text-heading)] hover:bg-[var(--surface-alt)] transition-colors cursor-pointer"
            title="ปิด"
            aria-label="ปิด"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="p-6 overflow-y-auto space-y-5 flex-1">
          {/* Context */}
          <div className="p-4 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] space-y-1">
            <div className="flex items-center gap-2 text-[13px] text-[var(--text-secondary)]">
              <span>{category || 'ข่าวประชาสัมพันธ์ สตง.'}</span>
              <span aria-hidden="true">·</span>
              <span>อัตราส่วนภาพ: 16:9 Widescreen คมชัดสูง</span>
            </div>
            <h4 className="font-medium text-[var(--text-heading)] text-[15px] line-clamp-1">
              {storyTitle || 'ระบุชื่อหัวข้อข่าว'}
            </h4>
            {subtitle && (
              <p className="text-[13px] text-[var(--text-secondary)] line-clamp-1">{subtitle}</p>
            )}
          </div>

          {/* Style Selector */}
          <div className="space-y-2">
            <label className="block text-[14px] font-medium text-[var(--text-heading)]">
              1. เลือกสไตล์ภาพปกที่ต้องการ (Visual Theme)
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {[
                { key: 'digital' as const, label: 'Digital Audit', desc: 'โฮโลกราฟิก 3D แผนที่ไทย เครือข่ายงบประมาณ', Icon: Cpu },
                { key: 'inspection' as const, label: 'ลงพื้นที่ตรวจสอบ', desc: 'วิศวกร สตง. หมวกนิรภัย ตรวจแบบแปลนจริง', Icon: Camera },
                { key: 'official' as const, label: 'แถลงข่าวทางการ', desc: 'ห้องแถลงข่าว สตง. ตราสัญลักษณ์ทองหลวง', Icon: Building2 },
                { key: 'infographic' as const, label: 'Infographic', desc: 'กราฟิกสถิติดิจิทัล คอนทราสต์คมชัด ทันสมัย', Icon: BarChart3 },
              ].map((st) => {
                const IconComp = st.Icon;
                const active = selectedStyle === st.key;
                return (
                  <button
                    key={st.key}
                    type="button"
                    onClick={() => {
                      playDigitalSound('select');
                      setSelectedStyle(st.key);
                    }}
                    className={`p-3 rounded-[8px] border text-left transition-colors cursor-pointer flex flex-col justify-between gap-1.5 ${
                      active
                        ? 'bg-[var(--surface-bg)] border-[var(--accent-blue)]'
                        : 'bg-[var(--surface-alt)] border-[var(--border-default)] hover:border-[var(--text-secondary)]'
                    }`}
                  >
                    <div className="flex items-center gap-1.5 text-[var(--text-heading)]">
                      <IconComp className="w-4 h-4 shrink-0" />
                      <span className="text-[14px] font-medium">{st.label}</span>
                    </div>
                    <span className="text-[13px] text-[var(--text-secondary)] leading-[18px]">
                      {st.desc}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Prompt */}
          <div className="space-y-1.5">
            <label className="block text-[14px] font-medium text-[var(--text-heading)]">
              2. ข้อความอธิบายภาพ (Prompt ให้ AI ออกแบบ)
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                placeholder="ระบุคำสั่งภาพ หรือใช้เนื้อหาข่าวอัตโนมัติ..."
                className="input-clean flex-1 !h-[40px] !text-[14px]"
              />
              <button
                type="button"
                onClick={handleGenerateCover}
                disabled={isGenerating || !prompt}
                className="btn-primary !h-[40px] whitespace-nowrap disabled:opacity-50"
              >
                <Wand2 className={`w-4 h-4 ${isGenerating ? 'animate-spin' : ''}`} />
                <span>{isGenerating ? 'กำลังสร้างภาพ...' : 'สร้างภาพด้วย AI'}</span>
              </button>
            </div>
          </div>

          {error && (
            <div className="p-3 rounded-[8px] bg-[var(--surface-alt)] border border-[#DC2626] text-[13px] flex items-center gap-2 text-[var(--text-body)]">
              <AlertCircle className="w-4 h-4 text-[#DC2626] shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {generationNote && (
            <div className="p-3 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] text-[13px] flex items-center gap-2 text-[var(--text-body)]">
              <CheckCircle2 className="w-4 h-4 text-[#12B76A] shrink-0" />
              <span>{generationNote}</span>
            </div>
          )}

          {currentResultUrl && (
            <div className="p-4 rounded-[8px] border border-[var(--accent-blue)] space-y-3">
              <div className="flex items-center justify-between text-[14px]">
                <span className="font-medium text-[var(--text-heading)]">
                  ผลลัพธ์ภาพ COVER ที่สร้างสำเร็จ (16:9)
                </span>
                <span className="text-[13px] text-[#12B76A]">Ready to Apply</span>
              </div>
              <div className="aspect-video rounded-[8px] overflow-hidden border border-[var(--border-default)] bg-[var(--surface-alt)]">
                <img src={currentResultUrl} alt="Generated Cover" className="w-full h-full object-cover" />
              </div>
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => handleApplyImage(currentResultUrl)}
                  className="btn-primary"
                >
                  <Check className="w-4 h-4" />
                  <span>นำภาพนี้ไปใช้เป็น COVER ทันที</span>
                </button>
              </div>
            </div>
          )}

          {/* Curated Gallery */}
          <div className="space-y-3 pt-4 border-t border-[var(--border-default)]">
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <label className="text-[14px] font-medium text-[var(--text-heading)]">
                หรือเลือกจากภาพ COVER คุณภาพสูงระดับ 8K ที่เตรียมไว้สำหรับ สตง.
              </label>
              <span className="text-[13px] text-[var(--text-secondary)]">คลิกที่ภาพเพื่อเลือกทันที</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              {curatedCovers.map((cov) => (
                <button
                  key={cov.id}
                  type="button"
                  onClick={() => handleApplyImage(cov.url)}
                  className="group text-left rounded-[8px] border border-[var(--border-default)] hover:border-[var(--accent-blue)] bg-[var(--surface-alt)] overflow-hidden cursor-pointer transition-colors"
                >
                  <div className="aspect-video overflow-hidden">
                    <img
                      src={cov.url}
                      alt={cov.title}
                      className="w-full h-full object-cover group-hover:scale-[1.02] transition-transform duration-300"
                    />
                  </div>
                  <div className="p-3 flex items-center justify-between gap-2">
                    <div className="min-w-0">
                      <h5 className="font-medium text-[var(--text-heading)] text-[14px] truncate">
                        {cov.title}
                      </h5>
                      <span className="text-[13px] text-[var(--text-secondary)]">
                        {cov.category} · {cov.styleName}
                      </span>
                    </div>
                    <span className="text-[13px] font-medium text-[var(--accent-blue)] shrink-0">
                      เลือก
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[var(--border-default)] flex justify-end">
          <button type="button" onClick={onClose} className="btn-secondary">
            ปิดหน้าต่าง
          </button>
        </div>
      </div>
    </div>
  );
};
