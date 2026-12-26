import React, { useEffect, useState } from 'react';
import {
  X,
  Home,
  Scale,
  Database,
  Plane,
  Users,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Compass,
  Layers,
} from 'lucide-react';
import { EAUDIT_DEEP_DIVE, EAuditDeepDiveTabId } from '../data/eAuditData';
import { playDigitalSound } from '../utils/audioEffects';

interface EAuditDeepDiveModalProps {
  isOpen: boolean;
  initialTab?: EAuditDeepDiveTabId;
  onClose: () => void;
}

const TABS: {
  id: EAuditDeepDiveTabId;
  label: string;
  shortLabel: string;
  icon: React.ReactNode;
}[] = [
  {
    id: 'overview',
    label: 'วิสัยทัศน์ & กรอบกฎหมาย 2570',
    shortLabel: 'ภาพรวม 2570',
    icon: <Scale className="w-4 h-4" />,
  },
  {
    id: 'systems',
    label: 'ระบบ e-Audit (11+10) & 13 ระบบหลัก',
    shortLabel: 'ระบบ e-Audit',
    icon: <Layers className="w-4 h-4" />,
  },
  {
    id: 'bigdata-ai',
    label: 'Big Data 5V & เทคโนโลยี AI',
    shortLabel: 'Big Data & AI',
    icon: <Database className="w-4 h-4" />,
  },
  {
    id: 'drone-gis',
    label: 'โดรนสำรวจ & ระบบ GIS',
    shortLabel: 'โดรน & GIS',
    icon: <Plane className="w-4 h-4" />,
  },
  {
    id: 'joint-hr',
    label: 'Joint SAO & HR Digital',
    shortLabel: 'Joint SAO',
    icon: <Users className="w-4 h-4" />,
  },
];

export const EAuditDeepDiveModal: React.FC<EAuditDeepDiveModalProps> = ({
  isOpen,
  initialTab = 'overview',
  onClose,
}) => {
  const [activeTab, setActiveTab] = useState<EAuditDeepDiveTabId>(initialTab);

  useEffect(() => {
    if (isOpen) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);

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

  return (
    <div
      className="fixed inset-0 z-[75] flex flex-col bg-[var(--surface-bg)] text-[var(--text-body)] overflow-hidden"
      role="dialog"
      aria-modal="true"
      aria-label="ศูนย์ข้อมูล e-Audit ปีงบประมาณ 2570 สำนักงานการตรวจเงินแผ่นดิน"
    >
      {/* Solid Sticky Header */}
      <header className="shrink-0 bg-[var(--surface-bg)] border-b border-[var(--border-default)]">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-12 h-14 flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="text-[16px] sm:text-[17px] font-medium text-[var(--text-heading)] truncate">
              {EAUDIT_DEEP_DIVE.title}
            </h2>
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

        {/* Underline Tabs */}
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-12 border-t border-[var(--border-default)]">
          <div className="flex items-center gap-6 overflow-x-auto no-scrollbar -mb-px">
            {TABS.map((tab) => {
              const isActive = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    playDigitalSound('select');
                    setActiveTab(tab.id);
                  }}
                  className={`inline-flex items-center gap-2 py-3 text-[14px] font-medium whitespace-nowrap border-b-2 transition-colors cursor-pointer shrink-0 min-h-[44px] ${
                    isActive
                      ? 'border-[var(--accent-blue)] text-[var(--text-heading)]'
                      : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-heading)]'
                  }`}
                >
                  {tab.icon}
                  <span className="hidden md:inline">{tab.label}</span>
                  <span className="md:hidden">{tab.shortLabel}</span>
                </button>
              );
            })}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto overscroll-contain">
        <div className="max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-12 py-8 md:py-12 space-y-10">
          <div className="p-4 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] text-[14px] leading-[22px] text-[var(--text-body)]">
            <strong className="font-medium text-[var(--text-heading)]">ชุดข้อมูล e-Audit ปีงบประมาณ 2570:</strong>{' '}
            นำเสนอสาระสำคัญครบทุกพันธกิจในรูปแบบอ่านง่าย (พร้อมรองรับการอัปโหลดภาพอินโฟกราฟิกเพิ่มเติมในขั้นตอนถัดไป)
          </div>

          {activeTab === 'overview' && (
            <div className="space-y-10">
              <div className="space-y-5">
                <p className="text-[14px] text-[var(--text-secondary)]">
                  วิสัยทัศน์หลัก สตง. · Driving Digital SAO&apos;s DNA
                </p>
                <h3 className="text-[24px] leading-[34px] md:text-[32px] md:leading-[42px] font-medium text-[var(--text-heading)]">
                  {EAUDIT_DEEP_DIVE.vision.concept}
                </h3>
                <p className="text-[16px] leading-[27px] text-[var(--text-body)] max-w-4xl">
                  {EAUDIT_DEEP_DIVE.vision.description}
                </p>
                <div className="p-5 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] text-[15px] leading-[25px]">
                  <strong className="font-medium text-[var(--text-heading)] block mb-1">หลักการสำคัญ:</strong>
                  {EAUDIT_DEEP_DIVE.vision.corePrinciple}
                </div>

                <div className="pt-4 space-y-4">
                  <h4 className="text-[17px] font-medium text-[var(--text-heading)]">
                    วงจรการตรวจสอบดิจิทัล (Audit Journey) 5 ขั้นตอน
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                    {EAUDIT_DEEP_DIVE.vision.auditJourney.map((stage) => (
                      <div
                        key={stage.step}
                        className="p-4 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] space-y-1.5"
                      >
                        <div className="text-[13px] font-medium text-[var(--accent-blue)] tabular-nums">
                          {stage.step}
                        </div>
                        <div className="text-[15px] font-medium text-[var(--text-heading)]">
                          {stage.name}
                        </div>
                        <p className="text-[14px] leading-[22px] text-[var(--text-secondary)]">
                          {stage.detail}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-4">
                  <h4 className="text-[15px] font-medium text-[var(--text-heading)] mb-3">
                    ค่านิยมและเป้าหมายหลัก 5 ประการ
                  </h4>
                  <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3">
                    {EAUDIT_DEEP_DIVE.vision.values.map((val, i) => (
                      <div
                        key={i}
                        className="p-4 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] text-center"
                      >
                        <div className="text-[15px] font-medium text-[var(--text-heading)]">{val.title}</div>
                        <div className="text-[13px] text-[var(--text-secondary)] mt-0.5">{val.en}</div>
                      </div>
                    ))}
                  </div>
                </div>
              </div>

              <div className="pt-10 border-t border-[var(--border-default)] space-y-5">
                <div className="flex items-center gap-2.5">
                  <Scale className="w-5 h-5 text-[var(--text-heading)] shrink-0" />
                  <h3 className="text-[22px] leading-[32px] font-medium text-[var(--text-heading)]">
                    กรอบเวลา กฎหมาย และบทบาทของระบบ e-Audit (เริ่มปีงบประมาณ 2570)
                  </h3>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="p-5 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] space-y-3">
                    <span className="text-[14px] font-medium text-[var(--text-heading)]">อ้างอิงกฎหมายและวันเริ่มใช้</span>
                    <p className="text-[15px] leading-[25px] text-[var(--text-body)]">
                      {EAUDIT_DEEP_DIVE.legalFramework.gazetteRef}
                    </p>
                    <p className="text-[14px] font-medium text-[var(--text-heading)] pt-2 border-t border-[var(--border-default)]">
                      {EAUDIT_DEEP_DIVE.legalFramework.effectiveDate}
                    </p>
                  </div>

                  <div className="p-5 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] space-y-3">
                    <span className="text-[14px] font-medium text-[var(--text-heading)]">กลุ่มเป้าหมายและกรณีขอขยายเวลา</span>
                    <p className="text-[15px] leading-[25px] text-[var(--text-body)]">
                      {EAUDIT_DEEP_DIVE.legalFramework.targetAgencies}
                    </p>
                    <p className="text-[14px] leading-[22px] text-[var(--text-secondary)] pt-2 border-t border-[var(--border-default)]">
                      {EAUDIT_DEEP_DIVE.legalFramework.gracePeriod}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="p-5 rounded-[8px] border border-[var(--border-default)] space-y-1.5">
                    <h4 className="text-[15px] font-medium text-[var(--text-heading)]">สิ่งที่เปลี่ยน (What Changes)</h4>
                    <p className="text-[15px] leading-[25px] text-[var(--text-body)]">
                      {EAUDIT_DEEP_DIVE.legalFramework.changeComparison.changed}
                    </p>
                  </div>
                  <div className="p-5 rounded-[8px] border border-[var(--border-default)] space-y-1.5">
                    <h4 className="text-[15px] font-medium text-[var(--text-heading)]">สิ่งที่ไม่เปลี่ยน (What Remains)</h4>
                    <p className="text-[15px] leading-[25px] text-[var(--text-body)]">
                      {EAUDIT_DEEP_DIVE.legalFramework.changeComparison.unchanged}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'systems' && (
            <div className="space-y-10">
              <div className="space-y-5">
                <div>
                  <p className="text-[14px] text-[var(--text-secondary)]">พันธกิจที่ 1</p>
                  <h3 className="text-[22px] leading-[32px] font-medium text-[var(--text-heading)] mt-1">
                    โครงการพัฒนาแพลตฟอร์มการตรวจเงินแผ่นดิน (13 ระบบงานหลักและบริการ)
                  </h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {EAUDIT_DEEP_DIVE.mission1Systems.map((sys, idx) => (
                    <div
                      key={idx}
                      className="flex items-start gap-3 p-4 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] text-[15px] leading-[24px]"
                    >
                      <span className="text-[var(--text-secondary)] font-medium tabular-nums shrink-0 w-6">
                        {idx + 1}.
                      </span>
                      <span>{sys}</span>
                    </div>
                  ))}
                </div>
                <div className="p-4 rounded-[8px] border border-[var(--border-default)] text-[14px] text-[var(--text-secondary)]">
                  {EAUDIT_DEEP_DIVE.mission1AiNote}
                </div>
              </div>

              <div className="pt-10 border-t border-[var(--border-default)] space-y-6">
                <div>
                  <p className="text-[14px] text-[var(--text-secondary)]">พันธกิจที่ 4 · แกนกลางระบบ e-Audit</p>
                  <h3 className="text-[22px] leading-[32px] font-medium text-[var(--text-heading)] mt-1">
                    ระบบบริหารงานตรวจสอบ (11 ระบบ) และระบบสนับสนุนการตรวจสอบ (10 ระบบ)
                  </h3>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="p-5 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] space-y-3">
                    <h4 className="text-[16px] font-medium text-[var(--text-heading)]">
                      ระบบบริหารงานตรวจสอบ (11 ระบบ)
                    </h4>
                    <ol className="space-y-2 text-[15px] leading-[24px]">
                      {EAUDIT_DEEP_DIVE.eAudit11AdminSystems.map((item, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                          <span className="text-[var(--text-secondary)] tabular-nums w-6 shrink-0">{i + 1}.</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ol>
                  </div>

                  <div className="p-5 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] space-y-3">
                    <h4 className="text-[16px] font-medium text-[var(--text-heading)]">
                      ระบบสนับสนุนการตรวจสอบ (10 ระบบ)
                    </h4>
                    <ol className="space-y-2 text-[15px] leading-[24px]">
                      {EAUDIT_DEEP_DIVE.eAudit10SupportSystems.map((item, i) => (
                        <li key={i} className="flex items-start gap-2.5">
                          <span className="text-[var(--text-secondary)] tabular-nums w-6 shrink-0">{i + 1}.</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                  <div className="p-5 rounded-[8px] border border-[var(--border-default)] space-y-3">
                    <h4 className="text-[16px] font-medium text-[var(--text-heading)]">
                      ระบบการประชุมและชี้แจงทางอิเล็กทรอนิกส์ (SMART SAO)
                    </h4>
                    <div className="flex flex-wrap gap-2">
                      {EAUDIT_DEEP_DIVE.smartSaoModules.map((mod, idx) => (
                        <span
                          key={idx}
                          className="px-3 py-1.5 rounded-[4px] bg-[var(--surface-alt)] border border-[var(--border-default)] text-[14px]"
                        >
                          {idx + 1}. {mod}
                        </span>
                      ))}
                    </div>
                  </div>

                  <div className="p-5 rounded-[8px] border border-[var(--border-default)] space-y-2">
                    <h4 className="text-[16px] font-medium text-[var(--text-heading)]">
                      แพลตฟอร์มศูนย์ข้อมูลขนาดใหญ่ (Big Data Platform for State Audit)
                    </h4>
                    <p className="text-[15px] leading-[24px] text-[var(--text-body)]">
                      <strong className="font-medium text-[var(--text-heading)]">สถานะ:</strong> {EAUDIT_DEEP_DIVE.bigDataPlatform.status}
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'bigdata-ai' && (
            <div className="space-y-10">
              <div className="space-y-5">
                <h3 className="text-[22px] leading-[32px] font-medium text-[var(--text-heading)]">
                  การเชื่อมโยงข้อมูลภาครัฐแบบครบวงจรสู่ Audit Intelligence
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                  <div className="p-5 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] space-y-3">
                    <h4 className="text-[15px] font-medium text-[var(--text-heading)]">1. แหล่งข้อมูลต้นทาง</h4>
                    <div className="flex flex-wrap gap-2">
                      {EAUDIT_DEEP_DIVE.dataIntegrationFlow.sources.map((src) => (
                        <span
                          key={src}
                          className="px-2.5 py-1 rounded-[4px] bg-[var(--surface-bg)] border border-[var(--border-default)] text-[13px]"
                        >
                          {src}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="p-5 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] space-y-2">
                    <h4 className="text-[15px] font-medium text-[var(--text-heading)]">2. Data Platform (5 ระบบ)</h4>
                    <ul className="space-y-1.5 text-[14px] leading-[22px]">
                      {EAUDIT_DEEP_DIVE.dataIntegrationFlow.platform5.map((p, i) => (
                        <li key={i}>• {p}</li>
                      ))}
                    </ul>
                  </div>
                  <div className="p-5 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] space-y-3">
                    <h4 className="text-[15px] font-medium text-[var(--text-heading)]">3. Analytics, AI &amp; ผลลัพธ์</h4>
                    <div className="flex flex-wrap gap-2">
                      {EAUDIT_DEEP_DIVE.dataIntegrationFlow.analytics.map((a) => (
                        <span
                          key={a}
                          className="px-2.5 py-1 rounded-[4px] bg-[var(--surface-bg)] border border-[var(--border-default)] text-[13px]"
                        >
                          {a}
                        </span>
                      ))}
                    </div>
                    <p className="text-[14px] leading-[22px] text-[var(--text-secondary)]">
                      {EAUDIT_DEEP_DIVE.dataIntegrationFlow.outcomes}
                    </p>
                  </div>
                </div>
              </div>

              <div className="pt-10 border-t border-[var(--border-default)] space-y-5">
                <h3 className="text-[22px] leading-[32px] font-medium text-[var(--text-heading)]">
                  หลักการ Big Data 5V สำหรับการตรวจเงินแผ่นดิน
                </h3>
                <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-4">
                  {EAUDIT_DEEP_DIVE.bigData5V.map((v) => (
                    <div
                      key={v.letter}
                      className="p-4 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] space-y-1.5"
                    >
                      <span className="text-[13px] font-medium text-[var(--accent-blue)]">
                        {v.letter}
                      </span>
                      <h4 className="text-[15px] font-medium text-[var(--text-heading)]">{v.name}</h4>
                      <p className="text-[14px] leading-[22px] text-[var(--text-secondary)]">{v.detail}</p>
                    </div>
                  ))}
                </div>
              </div>

              <div className="pt-10 border-t border-[var(--border-default)] space-y-5">
                <h3 className="text-[22px] leading-[32px] font-medium text-[var(--text-heading)]">
                  การยกระดับการตรวจสอบด้วย AI และ Data Analytics
                </h3>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="p-5 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] space-y-1.5">
                    <strong className="text-[15px] font-medium text-[var(--text-heading)] block">เทคโนโลยีด้าน AI:</strong>
                    <p className="text-[15px] leading-[25px]">{EAUDIT_DEEP_DIVE.aiCapabilities.aiTools}</p>
                  </div>
                  <div className="p-5 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] space-y-1.5">
                    <strong className="text-[15px] font-medium text-[var(--text-heading)] block">เทคโนโลยีด้าน Data Analytics:</strong>
                    <p className="text-[15px] leading-[25px]">{EAUDIT_DEEP_DIVE.aiCapabilities.analyticsTools}</p>
                  </div>
                </div>
                <div className="p-4 rounded-[8px] border border-[var(--border-default)] text-[14px] font-medium text-[var(--text-heading)] text-center">
                  ความเชื่อมโยง: {EAUDIT_DEEP_DIVE.aiCapabilities.chain}
                </div>
                <div>
                  <h4 className="text-[15px] font-medium text-[var(--text-heading)] mb-3">
                    กิจกรรมท้าทายทักษะ Data Analytics &amp; AI Challenger (5 ด่าน + โบนัส)
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-5 gap-3">
                    {EAUDIT_DEEP_DIVE.aiCapabilities.challengerStages.map((stage, idx) => (
                      <div
                        key={idx}
                        className="p-4 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] text-[14px] leading-[22px]"
                      >
                        {stage}
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'drone-gis' && (
            <div className="space-y-10">
              <div className="space-y-5">
                <div className="flex items-center gap-2.5">
                  <Compass className="w-5 h-5 text-[var(--text-heading)] shrink-0" />
                  <h3 className="text-[22px] leading-[32px] font-medium text-[var(--text-heading)]">
                    4 เทคโนโลยีสำรวจทางอากาศ ดาวเทียม และ GIS พร้อมกรณีศึกษาจริง
                  </h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  {EAUDIT_DEEP_DIVE.droneGis.fourTechnologies.map((tech, idx) => (
                    <div
                      key={idx}
                      className="p-5 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] space-y-2.5"
                    >
                      <h4 className="text-[16px] font-medium text-[var(--text-heading)]">{tech.name}</h4>
                      <p className="text-[14px] leading-[22px] text-[var(--text-secondary)]">{tech.desc}</p>
                      <div className="pt-2.5 border-t border-[var(--border-default)] text-[14px] leading-[22px] text-[var(--text-body)]">
                        {tech.caseStudy}
                      </div>
                    </div>
                  ))}
                </div>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-10 border-t border-[var(--border-default)]">
                <div className="lg:col-span-5 p-5 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] space-y-3">
                  <h4 className="text-[16px] font-medium text-[var(--text-heading)]">การประยุกต์ใช้ 5 ด้านเพื่อความยั่งยืน</h4>
                  <ul className="space-y-2 text-[15px]">
                    {EAUDIT_DEEP_DIVE.droneGis.fiveApplications.map((appItem, idx) => (
                      <li key={idx} className="flex items-center gap-2.5">
                        <CheckCircle2 className="w-4 h-4 text-[#12B76A] shrink-0" />
                        <span>{appItem}</span>
                      </li>
                    ))}
                  </ul>
                  <p className="text-[14px] leading-[22px] text-[var(--text-secondary)] pt-3 border-t border-[var(--border-default)]">
                    {EAUDIT_DEEP_DIVE.droneGis.flightMission}
                  </p>
                </div>

                <div className="lg:col-span-7 p-5 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] space-y-4">
                  <h4 className="text-[16px] font-medium text-[var(--text-heading)]">
                    ยุทโธปกรณ์โดรนสำรวจของ สตง. (4 รุ่นหลัก)
                  </h4>
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                    {EAUDIT_DEEP_DIVE.droneGis.droneModels.map((drone) => (
                      <div
                        key={drone.model}
                        className="p-4 rounded-[8px] bg-[var(--surface-bg)] border border-[var(--border-default)] space-y-1"
                      >
                        <div className="text-[14px] font-medium text-[var(--text-heading)]">
                          {drone.model}
                        </div>
                        <p className="text-[14px] leading-[22px] text-[var(--text-secondary)]">{drone.role}</p>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'joint-hr' && (
            <div className="space-y-10">
              <div className="space-y-5">
                <div>
                  <p className="text-[14px] text-[var(--text-secondary)]">พันธกิจที่ 3 · การมีส่วนร่วมและความโปร่งใส</p>
                  <h3 className="text-[22px] leading-[32px] font-medium text-[var(--text-heading)] mt-1">
                    Joint SAO ระบบสารสนเทศเพื่อประชาชน ภาคเอกชน และหน่วยรับตรวจ
                  </h3>
                  <p className="text-[14px] text-[var(--text-secondary)] mt-1">
                    &ldquo;{EAUDIT_DEEP_DIVE.jointSao.slogans[0]}&rdquo; · &ldquo;{EAUDIT_DEEP_DIVE.jointSao.slogans[1]}&rdquo;
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {EAUDIT_DEEP_DIVE.jointSao.sixServices.map((srv, idx) => (
                    <div
                      key={idx}
                      className="p-5 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] space-y-1.5"
                    >
                      <div className="text-[13px] font-medium text-[var(--accent-blue)] tabular-nums">
                        {idx + 1}
                      </div>
                      <h4 className="text-[16px] font-medium text-[var(--text-heading)]">{srv.title}</h4>
                      <p className="text-[14px] leading-[22px] text-[var(--text-secondary)]">{srv.detail}</p>
                    </div>
                  ))}
                </div>

                <div className="p-5 rounded-[8px] border border-[var(--border-default)] text-[14px] leading-[22px] space-y-1.5">
                  <div>
                    <strong className="font-medium text-[var(--text-heading)]">กลุ่มผู้ใช้งาน (4 กลุ่ม):</strong>{' '}
                    {EAUDIT_DEEP_DIVE.jointSao.userGroups.join(' · ')}
                  </div>
                  <div>
                    <strong className="font-medium text-[var(--text-heading)]">ช่องทางการเข้าถึงและยืนยันตัวตน:</strong>{' '}
                    {EAUDIT_DEEP_DIVE.jointSao.accessChannels}
                  </div>
                </div>
              </div>

              <div className="pt-10 border-t border-[var(--border-default)] space-y-5">
                <div className="flex items-center gap-2.5">
                  <ShieldCheck className="w-5 h-5 text-[var(--text-heading)] shrink-0" />
                  <h3 className="text-[22px] leading-[32px] font-medium text-[var(--text-heading)]">
                    ระบบดิจิทัลด้านทรัพยากรบุคคลและการเรียนรู้ของ สตง. (HR Digital Platform)
                  </h3>
                </div>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {EAUDIT_DEEP_DIVE.hrDigital.map((hr) => (
                    <div
                      key={hr.name}
                      className="p-5 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] space-y-1.5"
                    >
                      <h4 className="text-[16px] font-medium text-[var(--text-heading)]">{hr.name}</h4>
                      <p className="text-[14px] leading-[22px] text-[var(--text-secondary)]">{hr.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          )}

          <div className="pt-4 border-t border-[var(--border-default)] flex justify-end">
            <button
              type="button"
              onClick={() => {
                playDigitalSound('blip');
                onClose();
              }}
              className="btn-secondary"
            >
              <span>กลับหน้าเว็บไซต์หลัก</span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
