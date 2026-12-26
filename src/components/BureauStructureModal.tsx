import React, { useEffect, useRef, useState } from 'react';
import {
  X,
  Network,
  ArrowLeft,
  ArrowRight,
  Layers,
  ChevronRight,
  Megaphone,
  Compass,
  Clapperboard,
  FolderKanban,
  Home,
} from 'lucide-react';
import { AppData, BureauGroupId, GroupWorkItem } from '../types';
import {
  BUREAU_EXECUTIVE_TITLE,
  BUREAU_GROUPS,
  BUREAU_SUBTITLE,
  BUREAU_TITLE,
} from '../data/bureauStructure';
import { playDigitalSound } from '../utils/audioEffects';

interface BureauStructureModalProps {
  isOpen: boolean;
  onClose: () => void;
  data: AppData;
  isAdminLoggedIn?: boolean;
  onOpenAdminGroupWorks?: () => void;
  onGroupWorkSaved?: (savedItem: GroupWorkItem) => void;
}

function renderGroupIcon(groupId: BureauGroupId, className = 'w-5 h-5') {
  switch (groupId) {
    case 'group-media-relations':
      return <Megaphone className={className} />;
    case 'group-corp-strategy':
      return <Compass className={className} />;
    case 'group-media-production':
      return <Clapperboard className={className} />;
    case 'group-general-admin':
      return <FolderKanban className={className} />;
  }
}

export const BureauStructureModal: React.FC<BureauStructureModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [selectedGroupId, setSelectedGroupId] = useState<BureauGroupId>('group-media-relations');
  const detailPanelRef = useRef<HTMLDivElement | null>(null);
  const scrollContainerRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => {
      document.body.style.overflow = prevOverflow;
      window.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const activeIndex = Math.max(
    0,
    BUREAU_GROUPS.findIndex((g) => g.id === selectedGroupId)
  );
  const activeGroup = BUREAU_GROUPS[activeIndex] || BUREAU_GROUPS[0];
  const prevGroup =
    BUREAU_GROUPS[(activeIndex - 1 + BUREAU_GROUPS.length) % BUREAU_GROUPS.length];
  const nextGroup = BUREAU_GROUPS[(activeIndex + 1) % BUREAU_GROUPS.length];

  const handleSelectGroup = (groupId: BureauGroupId) => {
    playDigitalSound('select');
    setSelectedGroupId(groupId);
    if (typeof window !== 'undefined' && window.innerWidth < 1024 && detailPanelRef.current) {
      setTimeout(() => {
        detailPanelRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 60);
    }
  };

  return (
    <div
      className="fixed inset-0 z-[75] flex flex-col bg-[var(--surface-bg)] text-[var(--text-body)] overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="โครงสร้างและภารกิจสำนักประชาสัมพันธ์และสื่อสารองค์กร"
    >
      {/* Solid 56px Sticky Header */}
      <header className="shrink-0 bg-[var(--surface-bg)] border-b border-[var(--border-default)]">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-12 h-14 flex items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <Network className="w-5 h-5 text-[var(--text-heading)] shrink-0" />
            <div className="min-w-0">
              <h2 className="text-[16px] sm:text-[17px] font-medium text-[var(--text-heading)] truncate">
                โครงสร้างและภารกิจภายใน{BUREAU_TITLE}
              </h2>
            </div>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => {
                playDigitalSound('select');
                onClose();
                if (typeof window !== 'undefined') {
                  setTimeout(() => {
                    window.scrollTo({ top: 0, behavior: 'smooth' });
                  }, 80);
                }
              }}
              className="btn-secondary !h-[36px] !px-3"
              title="กลับสู่หน้าหลัก (Home)"
            >
              <Home className="w-4 h-4" />
              <span>Home</span>
            </button>
            <button
              type="button"
              onClick={() => {
                playDigitalSound('blip');
                onClose();
              }}
              className="w-10 h-10 rounded-full flex items-center justify-center text-[var(--text-heading)] hover:bg-[var(--surface-alt)] transition-colors cursor-pointer"
              title="ปิดหน้าต่างเต็มจอ (Esc)"
              aria-label="ปิดหน้าต่าง"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>
      </header>

      {/* Main Scrollable Content */}
      <div ref={scrollContainerRef} className="flex-1 overflow-y-auto overscroll-contain">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-12 py-10 md:py-16 space-y-12">
          {/* Org Root Header */}
          <section aria-label="แผนผังโครงสร้างสำนักประชาสัมพันธ์และสื่อสารองค์กร" className="space-y-8">
            <div className="max-w-2xl">
              <p className="text-[14px] font-medium text-[var(--text-secondary)] mb-2">
                {BUREAU_EXECUTIVE_TITLE} · {BUREAU_SUBTITLE} · 4 กลุ่มงานหลัก
              </p>
              <h3 className="text-[28px] leading-[40px] md:text-[40px] md:leading-[52px] font-medium text-[var(--text-heading)]">
                {BUREAU_TITLE}
              </h3>
              <p className="text-[16px] leading-[27px] text-[var(--text-secondary)] mt-2">
                เลือกกลุ่มงานด้านล่างเพื่อดูบทบาทและภารกิจสำคัญของแต่ละกลุ่มงาน
              </p>
            </div>

            {/* 4 Equal Neutral Cards — Selected card has blue border only */}
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
              {BUREAU_GROUPS.map((group) => {
                const isSelected = group.id === selectedGroupId;

                return (
                  <button
                    key={group.id}
                    type="button"
                    onClick={() => handleSelectGroup(group.id)}
                    className={`text-left p-6 rounded-[8px] bg-[var(--surface-alt)] border transition-colors cursor-pointer flex flex-col justify-between gap-5 ${
                      isSelected
                        ? 'border-[var(--accent-blue)]'
                        : 'border-[var(--border-default)] hover:border-[var(--text-secondary)]'
                    }`}
                  >
                    <div className="space-y-3">
                      <div className="flex items-center justify-between gap-2 text-[var(--text-secondary)]">
                        <span className="text-[13px] font-medium">
                          กลุ่มงานที่ {group.order}
                        </span>
                        {renderGroupIcon(group.id, 'w-5 h-5')}
                      </div>

                      <div>
                        <h4 className="text-[17px] leading-[28px] font-medium text-[var(--text-heading)]">
                          {group.name}
                        </h4>
                        <p className="text-[14px] leading-[22px] text-[var(--text-secondary)] line-clamp-3 mt-1.5">
                          {group.summary}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center justify-between pt-4 border-t border-[var(--border-default)] text-[14px]">
                      <span className="text-[var(--text-secondary)]">
                        ภารกิจ {group.missions.length} ด้าน
                      </span>
                      <span
                        className={`inline-flex items-center gap-1 font-medium ${
                          isSelected ? 'text-[var(--accent-blue)]' : 'text-[var(--text-heading)]'
                        }`}
                      >
                        <span>{isSelected ? 'กำลังแสดง' : 'ดูภารกิจ'}</span>
                        <ChevronRight className="w-4 h-4" />
                      </span>
                    </div>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Active Group Missions */}
          <section
            ref={detailPanelRef}
            className="pt-10 border-t border-[var(--border-default)] space-y-8"
            aria-label={`ภารกิจของ ${activeGroup.name}`}
          >
            <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
              <div className="space-y-1.5">
                <p className="text-[14px] text-[var(--text-secondary)]">
                  กลุ่มงานที่ {activeGroup.order} · {activeGroup.englishName}
                </p>
                <h3 className="text-[24px] leading-[34px] md:text-[32px] md:leading-[42px] font-medium text-[var(--text-heading)]">
                  {activeGroup.name}
                </h3>
                <p className="text-[16px] leading-[27px] text-[var(--text-body)] max-w-3xl">
                  {activeGroup.summary}
                </p>
              </div>

              <div className="inline-flex items-center gap-2 text-[14px] font-medium text-[var(--text-secondary)] shrink-0">
                <Layers className="w-4 h-4" />
                <span>ภารกิจหลัก {activeGroup.missions.length} ด้าน</span>
              </div>
            </div>

            <div className="space-y-4">
              <h4 className="text-[17px] font-medium text-[var(--text-heading)]">
                บทบาทและภารกิจของ{activeGroup.name}
              </h4>

              <ol className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {activeGroup.missions.map((mission, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-4 p-5 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)]"
                  >
                    <span className="text-[15px] font-medium text-[var(--text-secondary)] tabular-nums shrink-0 mt-0.5 w-6">
                      {idx + 1}.
                    </span>
                    <p className="text-[16px] leading-[27px] text-[var(--text-body)]">
                      {mission}
                    </p>
                  </li>
                ))}
              </ol>
            </div>

            {/* Bottom Navigation Between 4 Groups */}
            <div className="pt-6 border-t border-[var(--border-default)] flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => handleSelectGroup(prevGroup.id)}
                className="btn-secondary"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>กลุ่มก่อนหน้า: {prevGroup.shortName}</span>
              </button>

              <button
                type="button"
                onClick={() => handleSelectGroup(nextGroup.id)}
                className="btn-primary ml-auto"
              >
                <span>กลุ่มถัดไป: {nextGroup.shortName}</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
