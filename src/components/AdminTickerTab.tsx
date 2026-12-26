import React from 'react';
import {
  Plus,
  Trash2,
  Edit2,
  ArrowUp,
  ArrowDown,
  CheckCircle,
  X,
  Sliders,
  Link as LinkIcon,
  Palette,
  Check,
} from 'lucide-react';
import { MarqueeTickerSettings, MarqueeMessageItem } from '../types';
import { BeaconRippleDot } from './BeaconRippleDot';
import { MarqueeTicker } from './MarqueeTicker';
import { playDigitalSound } from '../utils/audioEffects';

interface AdminTickerTabProps {
  settings: MarqueeTickerSettings;
  onToggleEnabled: (enabled: boolean) => Promise<void>;
  onChangeDirection: (dir: 'left-to-right' | 'right-to-left') => Promise<void>;
  onChangeSpeed: (seconds: number) => Promise<void>;
  onTogglePauseOnHover: (pause: boolean) => Promise<void>;
  onUpdatePrefix: (prefix: string) => Promise<void>;
  onToggleMessageActive: (id: string) => Promise<void>;
  onDeleteMessage: (id: string) => Promise<void>;
  onMoveMessage: (index: number, dir: 'up' | 'down') => Promise<void>;
  onSaveMessage: (e: React.FormEvent) => Promise<void>;
  editingMsg: Partial<MarqueeMessageItem> | null;
  setEditingMsg: (msg: Partial<MarqueeMessageItem> | null) => void;
  isAddOpen: boolean;
  setIsAddOpen: (open: boolean) => void;
  saveNotice: string | null;
}

const COLOR_PRESETS = [
  { name: 'ทองคำ สตง.', color: '#f59e0b' },
  { name: 'ฟ้าไพลิน Sapphire', color: '#38bdf8' },
  { name: 'แดงทับทิม แถลงการณ์', color: '#f43f5e' },
  { name: 'เขียวมรกต ธรรมาภิบาล', color: '#10b981' },
  { name: 'ม่วงเทคโนโลยี ดิจิทัล', color: '#a855f7' },
  { name: 'ขาวประกาย Platinum', color: '#ffffff' },
];

const SPEED_PRESETS = [
  { label: 'ช้ามากๆ', seconds: 85 },
  { label: 'ช้ามาก', seconds: 65 },
  { label: 'ช้า', seconds: 50 },
  { label: 'ปกติ', seconds: 35 },
  { label: 'เร็ว', seconds: 20 },
];

export const AdminTickerTab: React.FC<AdminTickerTabProps> = ({
  settings,
  onToggleEnabled,
  onChangeDirection,
  onChangeSpeed,
  onTogglePauseOnHover,
  onToggleMessageActive,
  onDeleteMessage,
  onMoveMessage,
  onSaveMessage,
  editingMsg,
  setEditingMsg,
  isAddOpen,
  setIsAddOpen,
  saveNotice,
}) => {
  const currentMsg = editingMsg || {};
  const [draftSpeed, setDraftSpeed] = React.useState<number>(settings.speedSeconds || 85);

  React.useEffect(() => {
    setDraftSpeed(settings.speedSeconds || 85);
  }, [settings.speedSeconds]);

  const handleOpenAdd = () => {
    playDigitalSound('select');
    setEditingMsg({
      text: '',
      textColor: '#f59e0b',
      dotColor: '#f59e0b',
      linkUrl: '',
      active: true,
    });
    setIsAddOpen(true);
  };

  const handleOpenEdit = (msg: MarqueeMessageItem) => {
    playDigitalSound('select');
    setEditingMsg(msg);
    setIsAddOpen(true);
  };

  const handleCloseModal = () => {
    playDigitalSound('blip');
    setEditingMsg(null);
    setIsAddOpen(false);
  };

  return (
    <div className="space-y-5 text-left">
      {saveNotice && (
        <div className="flex items-center gap-2 p-3 rounded-[8px] bg-[var(--surface-alt)] border border-[#12B76A] text-[var(--text-heading)] text-[13px]">
          <CheckCircle className="w-4 h-4 text-[#12B76A] shrink-0" />
          <span className="font-medium">{saveNotice}</span>
        </div>
      )}

      {/* Header */}
      <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-4 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)]">
        <div>
          <h3 className="text-[16px] font-medium text-[var(--text-heading)]">
            จัดการแถบประกาศวิ่งใต้บาร์บน (Marquee Announcement Ticker)
          </h3>
          <p className="text-[13px] text-[var(--text-secondary)] mt-0.5">
            ปรับแต่งข้อความ สีตัวอักษร ทิศทางการเลื่อน (ซ้ายไปขวา) ระดับความเร็ว และจุดแผ่คลื่นกระพริบแบบเรียลไทม์
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onToggleEnabled(!settings.enabled)}
            className="btn-secondary !h-[38px] !text-[13px]"
          >
            <span
              className={`w-2 h-2 rounded-full ${
                settings.enabled ? 'bg-[#12B76A]' : 'bg-[#DC2626]'
              }`}
            />
            <span>
              {settings.enabled ? 'เปิดใช้งานแถบประกาศวิ่ง (Active)' : 'ปิดการแสดงผล (Disabled)'}
            </span>
          </button>

          <button
            type="button"
            onClick={handleOpenAdd}
            className="btn-primary !h-[38px] !text-[13px]"
          >
            <Plus className="w-4 h-4" />
            <span>เพิ่มข้อความใหม่</span>
          </button>
        </div>
      </div>

      {/* Live Preview */}
      <div className="p-4 rounded-[8px] border border-[var(--border-default)] space-y-2.5">
        <div className="flex items-center justify-between text-[13px] text-[var(--text-secondary)]">
          <span className="font-medium text-[var(--text-heading)]">
            ตัวอย่างการแสดงผลจริงบนหน้าเว็บ (Live Preview)
          </span>
          <span className="tabular-nums">
            {settings.direction === 'left-to-right' ? 'ซ้ายไปขวา' : 'ขวาไปซ้าย'} · {draftSpeed}s · ชี้เมาส์หยุด
          </span>
        </div>
        <div className="border border-[var(--border-default)] rounded-[4px] overflow-hidden">
          <MarqueeTicker settings={{ ...settings, speedSeconds: draftSpeed }} />
        </div>
      </div>

      {/* Controls */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        <div className="p-4 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] space-y-4">
          <h4 className="text-[14px] font-medium text-[var(--text-heading)] flex items-center gap-2">
            <Sliders className="w-4 h-4 text-[var(--text-secondary)]" />
            <span>ทิศทางการเลื่อน &amp; การควบคุมเมาส์</span>
          </h4>

          <div>
            <label className="block text-[13px] text-[var(--text-secondary)] mb-1.5">
              ทิศทางการวิ่งของข้อความ (Scroll Direction)
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onChangeDirection('right-to-left')}
                className={`h-[38px] px-3 rounded-[4px] text-[13px] font-medium border flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  settings.direction === 'right-to-left'
                    ? 'bg-[var(--surface-bg)] border-[var(--accent-blue)] text-[var(--text-heading)]'
                    : 'bg-[var(--surface-bg)] border-[var(--border-default)] text-[var(--text-secondary)]'
                }`}
              >
                <span>ขวาไปซ้าย (แนะนำ)</span>
                {settings.direction === 'right-to-left' && <Check className="w-3.5 h-3.5 text-[var(--accent-blue)]" />}
              </button>

              <button
                type="button"
                onClick={() => onChangeDirection('left-to-right')}
                className={`h-[38px] px-3 rounded-[4px] text-[13px] font-medium border flex items-center justify-center gap-1.5 cursor-pointer transition-colors ${
                  settings.direction === 'left-to-right'
                    ? 'bg-[var(--surface-bg)] border-[var(--accent-blue)] text-[var(--text-heading)]'
                    : 'bg-[var(--surface-bg)] border-[var(--border-default)] text-[var(--text-secondary)]'
                }`}
              >
                <span>ซ้ายไปขวา</span>
                {settings.direction === 'left-to-right' && <Check className="w-3.5 h-3.5 text-[var(--accent-blue)]" />}
              </button>
            </div>
          </div>

          <div className="pt-3 border-t border-[var(--border-default)] flex items-center justify-between gap-3">
            <div>
              <span className="block text-[14px] font-medium text-[var(--text-heading)]">
                หยุดการเลื่อนเมื่อวางเมาส์ชี้ (Pause on Hover)
              </span>
              <span className="text-[13px] text-[var(--text-secondary)]">
                ช่วยให้อ่านข้อความชัดเจนและกดคลิกลิงก์ได้สะดวก
              </span>
            </div>
            <button
              type="button"
              onClick={() => onTogglePauseOnHover(!settings.pauseOnHover)}
              className={`w-11 h-6 rounded-full transition-colors relative cursor-pointer shrink-0 ${
                settings.pauseOnHover ? 'bg-[var(--accent-blue)]' : 'bg-[var(--border-default)]'
              }`}
              aria-pressed={settings.pauseOnHover}
            >
              <span
                className={`absolute top-1 left-1 w-4 h-4 rounded-full bg-white transition-transform ${
                  settings.pauseOnHover ? 'translate-x-5' : 'translate-x-0'
                }`}
              />
            </button>
          </div>
        </div>

        <div className="p-4 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] space-y-4">
          <div className="flex items-center justify-between gap-2 flex-wrap">
            <h4 className="text-[14px] font-medium text-[var(--text-heading)] flex items-center gap-2">
              <Sliders className="w-4 h-4 text-[var(--text-secondary)]" />
              <span>ระดับความเร็วในการเลื่อน (Scroll Speed)</span>
            </h4>
            <div className="flex items-center gap-2">
              <span className="text-[13px] font-medium text-[var(--text-heading)] tabular-nums">
                {draftSpeed} วินาที / รอบ
              </span>
              {draftSpeed !== settings.speedSeconds && (
                <button
                  type="button"
                  onClick={() => onChangeSpeed(draftSpeed)}
                  className="btn-primary !h-[32px] !px-2.5 !text-[13px]"
                >
                  ยืนยันความเร็วใหม่
                </button>
              )}
            </div>
          </div>

          <div>
            <div className="flex items-center justify-between text-[13px] text-[var(--text-secondary)] mb-1">
              <span>เร็ว (15s)</span>
              <span>ปกติ (35-50s)</span>
              <span>ช้ามากๆ (85-120s)</span>
            </div>
            <input
              type="range"
              min={15}
              max={120}
              step={5}
              value={draftSpeed}
              onChange={(e) => setDraftSpeed(Number(e.target.value))}
              className="w-full accent-[var(--accent-blue)] cursor-pointer"
            />
          </div>

          <div>
            <label className="block text-[13px] text-[var(--text-secondary)] mb-1.5">
              ระดับความเร็วแนะนำ (Quick Presets)
            </label>
            <div className="grid grid-cols-5 gap-1.5">
              {SPEED_PRESETS.map((p) => (
                <button
                  key={p.seconds}
                  type="button"
                  onClick={() => {
                    setDraftSpeed(p.seconds);
                    onChangeSpeed(p.seconds);
                  }}
                  className={`h-[34px] px-1 rounded-[4px] text-[13px] font-medium border text-center cursor-pointer transition-colors ${
                    settings.speedSeconds === p.seconds
                      ? 'bg-[var(--accent-blue)] text-white border-[var(--accent-blue)]'
                      : 'bg-[var(--surface-bg)] border-[var(--border-default)] text-[var(--text-body)]'
                  }`}
                >
                  {p.label}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Messages List */}
      <div className="p-4 rounded-[8px] border border-[var(--border-default)] space-y-4">
        <div className="flex items-center justify-between gap-3">
          <div>
            <h4 className="text-[15px] font-medium text-[var(--text-heading)]">
              รายการข้อความประกาศวิ่ง ({settings.messages.length} ข้อความ)
            </h4>
            <p className="text-[13px] text-[var(--text-secondary)]">
              สามารถสลับลำดับ แก้ไขข้อความ เปลี่ยนสีตัวอักษร และกำหนดจุดแผ่คลื่นกระพริบได้อิสระ
            </p>
          </div>
          <button
            type="button"
            onClick={handleOpenAdd}
            className="btn-secondary !h-[36px] !px-3 !text-[13px] shrink-0"
          >
            <Plus className="w-4 h-4" />
            <span>เพิ่มข้อความ</span>
          </button>
        </div>

        {settings.messages.length === 0 ? (
          <div className="text-center py-8 px-4 rounded-[8px] border border-dashed border-[var(--border-default)] text-[var(--text-secondary)] text-[14px]">
            ยังไม่มีข้อความประกาศวิ่ง กรุณากดปุ่ม &ldquo;เพิ่มข้อความใหม่&rdquo; เพื่อเริ่มต้น
          </div>
        ) : (
          <div className="divide-y divide-[var(--border-default)] border-t border-[var(--border-default)]">
            {settings.messages.map((item, idx) => {
              const itemColor = item.textColor || '#f59e0b';
              const dotColor = item.dotColor || itemColor;

              return (
                <div
                  key={item.id}
                  className={`py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3 ${
                    item.active !== false ? '' : 'opacity-50'
                  }`}
                >
                  <div className="flex items-center gap-3 flex-1 min-w-0">
                    <div className="flex flex-col gap-0.5 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => onMoveMessage(idx, 'up')}
                        className="p-1 rounded-[4px] hover:bg-[var(--surface-alt)] text-[var(--text-secondary)] disabled:opacity-25 cursor-pointer"
                        title="เลื่อนขึ้น"
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === settings.messages.length - 1}
                        onClick={() => onMoveMessage(idx, 'down')}
                        className="p-1 rounded-[4px] hover:bg-[var(--surface-alt)] text-[var(--text-secondary)] disabled:opacity-25 cursor-pointer"
                        title="เลื่อนลง"
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                    </div>

                    <div className="shrink-0">
                      <BeaconRippleDot color={dotColor} size="md" />
                    </div>

                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="font-medium text-[14px] text-[var(--text-heading)] truncate">
                          {item.text}
                        </span>
                        <span
                          className="inline-block w-2.5 h-2.5 rounded-full border border-[var(--border-default)] shrink-0"
                          style={{ backgroundColor: itemColor }}
                          title={`รหัสสี: ${itemColor}`}
                        />
                      </div>
                      {item.linkUrl && (
                        <div className="flex items-center gap-1 mt-0.5 text-[13px] text-[var(--text-secondary)] truncate">
                          <LinkIcon className="w-3.5 h-3.5 shrink-0" />
                          <span className="truncate">{item.linkUrl}</span>
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex items-center gap-2 shrink-0 self-end sm:self-center">
                    <button
                      type="button"
                      onClick={() => onToggleMessageActive(item.id)}
                      className="btn-secondary !h-[32px] !px-2.5 !text-[13px]"
                      title={item.active !== false ? 'คลิกเพื่อปิดข้อความนี้' : 'คลิกเพื่อเปิดข้อความนี้'}
                    >
                      <span
                        className={`w-2 h-2 rounded-full ${
                          item.active !== false ? 'bg-[#12B76A]' : 'bg-[var(--text-secondary)]'
                        }`}
                      />
                      <span>{item.active !== false ? 'เปิดอยู่' : 'ปิด'}</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleOpenEdit(item)}
                      className="w-8 h-8 rounded-[4px] border border-[var(--border-default)] hover:bg-[var(--surface-alt)] text-[var(--text-heading)] flex items-center justify-center cursor-pointer"
                      title="แก้ไขข้อความ"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>

                    <button
                      type="button"
                      onClick={() => onDeleteMessage(item.id)}
                      className="w-8 h-8 rounded-[4px] border border-[var(--border-default)] hover:bg-[var(--surface-alt)] text-[#DC2626] flex items-center justify-center cursor-pointer"
                      title="ลบข้อความ"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add/Edit Modal */}
      {isAddOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 dialog-backdrop">
          <div className="relative w-full max-w-lg rounded-[12px] dialog-surface p-6 text-left space-y-4 max-h-[90vh] overflow-y-auto">
            <div className="flex items-center justify-between pb-3 border-b border-[var(--border-default)]">
              <h3 className="text-[16px] font-medium text-[var(--text-heading)]">
                {currentMsg.id ? 'แก้ไขข้อความประกาศ' : 'เพิ่มข้อความประกาศใหม่'}
              </h3>
              <button
                type="button"
                onClick={handleCloseModal}
                className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--text-heading)] hover:bg-[var(--surface-alt)] cursor-pointer"
                aria-label="ปิด"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={onSaveMessage} className="space-y-4">
              <div>
                <label className="block text-[14px] font-medium text-[var(--text-heading)] mb-1">
                  ข้อความประกาศ (Announcement Text) *
                </label>
                <textarea
                  required
                  rows={2}
                  value={currentMsg.text || ''}
                  onChange={(e) => setEditingMsg({ ...currentMsg, text: e.target.value })}
                  placeholder="พิมพ์ข้อความที่ต้องการให้วิ่งใต้บาร์บน..."
                  className="input-clean w-full !py-2 !text-[14px]"
                />
              </div>

              <div>
                <label className="text-[14px] font-medium text-[var(--text-heading)] mb-1.5 flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5">
                    <Palette className="w-4 h-4 text-[var(--text-secondary)]" />
                    <span>สีข้อความ (Text Color)</span>
                  </span>
                  <span className="text-[13px] text-[var(--text-secondary)]">
                    {currentMsg.textColor || '#f59e0b'}
                  </span>
                </label>

                <div className="grid grid-cols-3 gap-2 mb-2">
                  {COLOR_PRESETS.map((p) => {
                    const isSelected = (currentMsg.textColor || '#f59e0b') === p.color;
                    return (
                      <button
                        key={p.color}
                        type="button"
                        onClick={() =>
                          setEditingMsg({
                            ...currentMsg,
                            textColor: p.color,
                            dotColor: p.color,
                          })
                        }
                        className={`p-2 rounded-[4px] border text-[13px] font-medium flex items-center gap-2 cursor-pointer ${
                          isSelected
                            ? 'bg-[var(--surface-alt)] border-[var(--accent-blue)] text-[var(--text-heading)]'
                            : 'bg-[var(--surface-bg)] border-[var(--border-default)] text-[var(--text-secondary)]'
                        }`}
                      >
                        <span
                          className="w-3 h-3 rounded-full shrink-0 border border-[var(--border-default)]"
                          style={{ backgroundColor: p.color }}
                        />
                        <span className="truncate">{p.name}</span>
                      </button>
                    );
                  })}
                </div>

                <div className="flex items-center gap-2">
                  <input
                    type="color"
                    value={currentMsg.textColor || '#f59e0b'}
                    onChange={(e) =>
                      setEditingMsg({
                        ...currentMsg,
                        textColor: e.target.value,
                        dotColor: e.target.value,
                      })
                    }
                    className="w-9 h-9 rounded-[4px] bg-transparent border border-[var(--border-default)] cursor-pointer p-0.5"
                    title="เลือกสีแบบอิสระ"
                  />
                  <input
                    type="text"
                    value={currentMsg.textColor || '#f59e0b'}
                    onChange={(e) =>
                      setEditingMsg({
                        ...currentMsg,
                        textColor: e.target.value,
                      })
                    }
                    placeholder="#f59e0b"
                    className="input-clean flex-1 !h-[38px] !text-[14px]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-[14px] font-medium text-[var(--text-heading)] mb-1.5">
                  สีจุดแผ่คลื่นกระพริบ (Ripple Beacon Dot Color)
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setEditingMsg({
                        ...currentMsg,
                        dotColor: currentMsg.textColor || '#f59e0b',
                      })
                    }
                    className={`h-[38px] px-3 rounded-[4px] text-[13px] font-medium border cursor-pointer ${
                      (currentMsg.dotColor || currentMsg.textColor) === currentMsg.textColor
                        ? 'bg-[var(--surface-alt)] border-[var(--accent-blue)] text-[var(--text-heading)]'
                        : 'bg-[var(--surface-bg)] border-[var(--border-default)] text-[var(--text-secondary)]'
                    }`}
                  >
                    ตามสีข้อความ
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setEditingMsg({
                        ...currentMsg,
                        dotColor: '#f43f5e',
                      })
                    }
                    className={`h-[38px] px-3 rounded-[4px] text-[13px] font-medium border inline-flex items-center justify-center gap-2 cursor-pointer ${
                      currentMsg.dotColor === '#f43f5e'
                        ? 'bg-[var(--surface-alt)] border-[var(--accent-blue)] text-[var(--text-heading)]'
                        : 'bg-[var(--surface-bg)] border-[var(--border-default)] text-[var(--text-secondary)]'
                    }`}
                  >
                    <span className="w-2 h-2 rounded-full bg-[#DC2626]" />
                    <span>สีแดงเหมือนในคลิป</span>
                  </button>
                </div>
              </div>

              <div>
                <label className="block text-[14px] font-medium text-[var(--text-heading)] mb-1">
                  ลิงก์เมื่อคลิกข้อความ (Optional Link)
                </label>
                <input
                  type="text"
                  value={currentMsg.linkUrl || ''}
                  onChange={(e) => setEditingMsg({ ...currentMsg, linkUrl: e.target.value })}
                  placeholder="เช่น #incident-timeline หรือ tel:1730 หรือ https://..."
                  className="input-clean w-full !h-[40px] !text-[14px]"
                />
                <div className="flex flex-wrap items-center gap-1.5 mt-2">
                  <span className="text-[13px] text-[var(--text-secondary)]">ทางลัด:</span>
                  {[
                    { label: 'ไทม์ไลน์อาคาร', url: '#incident-timeline' },
                    { label: 'คลังสื่อดิจิทัล', url: '#published-works' },
                    { label: 'e-Audit', url: '#public-interest' },
                    { label: 'สายด่วน 1730', url: 'tel:1730' },
                    { label: 'ระบบขอรับสื่อ', url: 'https://pr-request-system.vercel.app' },
                  ].map((s) => (
                    <button
                      key={s.url}
                      type="button"
                      onClick={() => setEditingMsg({ ...currentMsg, linkUrl: s.url })}
                      className="px-2.5 py-1 rounded-[4px] bg-[var(--surface-alt)] border border-[var(--border-default)] text-[13px] text-[var(--text-heading)] hover:border-[var(--accent-blue)] cursor-pointer"
                    >
                      {s.label}
                    </button>
                  ))}
                </div>
              </div>

              <div className="p-3 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] space-y-1">
                <span className="text-[13px] text-[var(--text-secondary)]">ตัวอย่างข้อความ:</span>
                <div className="flex items-center gap-2.5 py-1">
                  <BeaconRippleDot
                    color={currentMsg.dotColor || currentMsg.textColor || '#f59e0b'}
                    size="md"
                  />
                  <span className="font-medium text-[14px] text-[var(--text-heading)]">
                    {currentMsg.text || 'พิมพ์ข้อความเพื่อดูตัวอย่าง'}
                  </span>
                </div>
              </div>

              <div className="flex items-center justify-end gap-2 pt-3 border-t border-[var(--border-default)]">
                <button type="button" onClick={handleCloseModal} className="btn-secondary">
                  ยกเลิก
                </button>
                <button type="submit" className="btn-primary">
                  บันทึกข้อความ
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
