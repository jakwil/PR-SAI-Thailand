import React, { useState } from 'react';
import {
  HelpCircle,
  ChevronDown,
  PhoneCall,
  FileCheck,
  Share2,
  ExternalLink,
  ArrowRight,
  Sparkles,
  Users,
  Compass,
  Cpu,
  ChevronRight,
} from 'lucide-react';
import { ShareModal } from './ShareModal';
import { EAuditDeepDiveModal } from './EAuditDeepDiveModal';
import { EAUDIT_FAQS, EAuditDeepDiveTabId, EAuditFaqItem } from '../data/eAuditData';
import { playDigitalSound } from '../utils/audioEffects';

interface PublicInterestSectionProps {}

function renderFaqIcon(iconKey: EAuditFaqItem['iconKey']) {
  switch (iconKey) {
    case 'sparkles':
      return <Sparkles className="w-5 h-5" />;
    case 'users':
      return <Users className="w-5 h-5" />;
    case 'compass':
      return <Compass className="w-5 h-5" />;
    case 'cpu':
      return <Cpu className="w-5 h-5" />;
    case 'phone':
      return <PhoneCall className="w-5 h-5" />;
    case 'external':
      return <ExternalLink className="w-5 h-5" />;
    case 'shield':
      return <FileCheck className="w-5 h-5" />;
    default:
      return <HelpCircle className="w-5 h-5" />;
  }
}

export const PublicInterestSection: React.FC<PublicInterestSectionProps> = () => {
  const [openIndex, setOpenIndex] = useState<number | null>(0);
  const [shareEaudit, setShareEaudit] = useState<{
    id: string;
    title: string;
    category?: string;
    description?: string;
    linkUrl?: string;
  } | null>(null);
  const [deepDiveTab, setDeepDiveTab] = useState<EAuditDeepDiveTabId>('overview');
  const [isDeepDiveOpen, setIsDeepDiveOpen] = useState(false);

  const openDeepDive = (tab: EAuditDeepDiveTabId = 'overview') => {
    playDigitalSound('select');
    setDeepDiveTab(tab);
    setIsDeepDiveOpen(true);
  };

  return (
    <section
      id="public-interest"
      className="relative w-full py-14 md:py-24 scroll-mt-14 bg-[var(--surface-bg)] border-b border-[var(--border-default)] text-[var(--text-body)]"
    >
      <div className="w-full max-w-[1380px] mx-auto px-4 sm:px-6 lg:px-12">
        {/* Section Header */}
        <div className="max-w-3xl mb-10 md:mb-12">
          <p className="text-[14px] font-medium text-[var(--text-secondary)] mb-2">
            ประเด็นเด่นที่น่าสนใจ
          </p>
          <h2 className="text-[28px] leading-[40px] md:text-[40px] md:leading-[52px] font-medium text-[var(--text-heading)]">
            ข้อมูล e-Audit (Public Interest &amp; Insights)
          </h2>
          <p className="text-[16px] leading-[27px] text-[var(--text-secondary)] mt-3">
            เรื่องใหม่และสำคัญของ สตง. กับการตรวจเงินแผ่นดินทางอิเล็กทรอนิกส์ (e-Audit) เริ่มตั้งแต่ปีงบประมาณ 2570 พร้อมสิทธิการมีส่วนร่วมของประชาชน
          </p>
        </div>

        {/* Borderless Accordion List with 1px Dividers */}
        <div className="max-w-4xl border-t border-[var(--border-default)]">
          {EAUDIT_FAQS.map((item, idx) => {
            const isOpen = openIndex === idx;

            return (
              <div key={item.id} className="border-b border-[var(--border-default)]">
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? null : idx)}
                  aria-expanded={isOpen}
                  className="w-full flex items-center justify-between py-5 md:py-6 text-left gap-4 cursor-pointer min-h-[44px] focus-visible:outline-2 focus-visible:outline-offset-[-2px] focus-visible:outline-[var(--accent-blue)]"
                >
                  <div className="flex items-start sm:items-center gap-3.5 min-w-0">
                    <span className="text-[var(--text-secondary)] shrink-0 mt-0.5 sm:mt-0">
                      {renderFaqIcon(item.iconKey)}
                    </span>
                    <div className="min-w-0 space-y-1">
                      {item.badge && (
                        <span className="block text-[13px] font-medium text-[var(--text-secondary)]">
                          {item.badge}
                        </span>
                      )}
                      <h3 className="text-[17px] leading-[28px] md:text-[18px] md:leading-[30px] font-medium text-[var(--text-heading)]">
                        {item.q}
                      </h3>
                    </div>
                  </div>

                  <ChevronDown
                    className={`w-5 h-5 shrink-0 text-[var(--text-secondary)] transition-transform duration-200 ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {isOpen && (
                  <div className="pb-6 pl-0 sm:pl-[34px] space-y-4">
                    <p className="text-[16px] leading-[27px] text-[var(--text-body)]">
                      {item.summary}
                    </p>

                    {item.bullets && item.bullets.length > 0 && (
                      <ul className="space-y-2 text-[16px] leading-[27px] text-[var(--text-body)]">
                        {item.bullets.map((b, bIdx) => (
                          <li key={bIdx} className="flex items-start gap-3">
                            <span
                              className="w-1.5 h-1.5 rounded-full bg-[var(--text-secondary)] mt-[11px] shrink-0"
                              aria-hidden="true"
                            />
                            <span>{b}</span>
                          </li>
                        ))}
                      </ul>
                    )}

                    <div className="pt-2 flex flex-wrap items-center gap-2.5">
                      {item.deepDiveTab ? (
                        <button
                          type="button"
                          onClick={() => openDeepDive(item.deepDiveTab)}
                          className="btn-secondary !h-[40px]"
                        >
                          <span>{item.actionText}</span>
                          <ArrowRight className="w-4 h-4" />
                        </button>
                      ) : item.actionAnchor ? (
                        <a
                          href={item.actionAnchor}
                          className="btn-secondary !h-[40px]"
                        >
                          <span>{item.actionText}</span>
                          <ArrowRight className="w-4 h-4" />
                        </a>
                      ) : (
                        <a
                          href={item.actionLink}
                          target={item.actionLink?.startsWith('http') ? '_blank' : undefined}
                          rel="noopener noreferrer"
                          className="btn-secondary !h-[40px]"
                        >
                          <span>{item.actionText}</span>
                          <ExternalLink className="w-4 h-4" />
                        </a>
                      )}

                      <button
                        type="button"
                        onClick={() =>
                          setShareEaudit({
                            id: item.id,
                            title: item.q,
                            category: 'ข้อมูล e-Audit สตง. (ปีงบประมาณ 2570)',
                            description: `${item.summary}${
                              item.bullets ? ' • ' + item.bullets.join(' • ') : ''
                            }`,
                            linkUrl:
                              typeof window !== 'undefined'
                                ? `${window.location.origin}/#public-interest`
                                : '',
                          })
                        }
                        className="inline-flex items-center gap-1.5 h-[40px] px-3 rounded-[4px] text-[14px] font-medium text-[var(--text-secondary)] hover:text-[var(--text-heading)] transition-colors cursor-pointer"
                        title="แชร์คำถาม-คำตอบนี้"
                      >
                        <Share2 className="w-4 h-4" />
                        <span>แชร์ข้อมูลนี้</span>
                      </button>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Quiet Highlight Card for Deep-Dive Technical Explorer (30% smaller on smartphone view) */}
        <div className="max-w-4xl mt-6 sm:mt-10 p-4 sm:p-8 rounded-[8px] sm:rounded-[12px] border border-[var(--border-gold)] bg-[var(--surface-alt)] shadow-[0_3px_12px_rgba(15,23,42,0.05)] dark:shadow-[0_4px_16px_rgba(0,0,0,0.4)] flex flex-col sm:flex-row sm:items-center justify-between gap-4 sm:gap-6">
          <div className="space-y-1 sm:space-y-1.5 max-w-2xl">
            <p className="text-[11px] leading-[16px] sm:text-[14px] sm:leading-normal font-medium text-[var(--text-secondary)]">
              ชุดข้อมูล e-Audit ปีงบประมาณ 2570 (ฉบับสมบูรณ์)
            </p>
            <h3 className="text-[14px] leading-[21px] sm:text-[20px] sm:leading-[30px] md:text-[22px] md:leading-[32px] font-medium text-[var(--text-heading)]">
              สำรวจเทคโนโลยีการตรวจเงินแผ่นดินยุคดิจิทัล (Drone • GIS • Big Data 5V &amp; AI)
            </h3>
            <p className="text-[11px] leading-[17px] sm:text-[15px] sm:leading-[24px] text-[var(--text-secondary)]">
              เจาะลึกโครงสร้าง 11+10 ระบบหลัก แพลตฟอร์ม 13 ระบบ กรณีศึกษาจริง และบริการ Joint SAO (รอภาพประกอบเพิ่มเติม)
            </p>
          </div>
          <button
            type="button"
            onClick={() => openDeepDive('overview')}
            className="btn-primary shrink-0 text-[12px] sm:text-[14px] min-h-[36px] sm:min-h-[44px] py-1.5 px-3.5 sm:px-5"
          >
            <span>เปิดดูข้อมูล e-Audit ครบทุกมิติ</span>
            <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
          </button>
        </div>
      </div>

      {/* Share Modal Dialog */}
      <ShareModal
        isOpen={!!shareEaudit}
        onClose={() => setShareEaudit(null)}
        item={shareEaudit}
      />

      {/* Full-Screen e-Audit Deep Dive Modal */}
      <EAuditDeepDiveModal
        isOpen={isDeepDiveOpen}
        initialTab={deepDiveTab}
        onClose={() => setIsDeepDiveOpen(false)}
      />
    </section>
  );
};
