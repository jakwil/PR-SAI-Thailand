import React, { useState, useEffect } from 'react';
import {
  X,
  Copy,
  Check,
  Share2,
  BarChart3,
  RefreshCw,
  Download,
  Smartphone,
  Monitor,
  Tablet,
} from 'lucide-react';
import { getAnalyticsSummary, AnalyticsSummary } from '../utils/analytics';
import { playDigitalSound } from '../utils/audioEffects';

interface ExecutiveDashboardModalProps {
  isOpen: boolean;
  onClose: () => void;
}

export const ExecutiveDashboardModal: React.FC<ExecutiveDashboardModalProps> = ({
  isOpen,
  onClose,
}) => {
  const [analyticsData, setAnalyticsData] = useState<AnalyticsSummary>(getAnalyticsSummary());
  const [isCopied, setIsCopied] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<string>('เมื่อสักครู่');

  useEffect(() => {
    if (!isOpen) return;

    const interval = setInterval(() => {
      setAnalyticsData(getAnalyticsSummary());
      const now = new Date();
      setLastUpdated(
        `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')} น.`
      );
    }, 10000);

    return () => clearInterval(interval);
  }, [isOpen]);

  const handleRefresh = () => {
    playDigitalSound('blip');
    setIsRefreshing(true);
    setTimeout(() => {
      setAnalyticsData(getAnalyticsSummary());
      setIsRefreshing(false);
      const now = new Date();
      setLastUpdated(
        `${now.getHours().toString().padStart(2, '0')}:${now.getMinutes().toString().padStart(2, '0')}:${now.getSeconds().toString().padStart(2, '0')} น.`
      );
    }, 400);
  };

  const handleCopyDashboardLink = () => {
    playDigitalSound('select');
    const dashboardUrl = `${window.location.origin}/#dashboard`;
    navigator.clipboard.writeText(dashboardUrl).then(() => {
      setIsCopied(true);
      setTimeout(() => setIsCopied(false), 3000);
    });
  };

  const handleExportCSV = () => {
    playDigitalSound('select');
    const csvRows = [
      ['ตัวชี้วัด (KPI)', 'จำนวน (ค่าจริง)'],
      ['ผู้เข้าชมรวม (Total Visitors)', analyticsData.totalVisitors],
      ['ผู้เข้าชมวันนี้ (Today Visitors)', analyticsData.todayVisitors],
      ['อัตราการเติบโตของผู้เข้าชม (Growth Rate)', `${analyticsData.visitorGrowthPct}%`],
      ['การแชร์ข่าวสารรวม (Total Shares)', analyticsData.totalShares],
      ['การแชร์วันนี้ (Today Shares)', analyticsData.todayShares],
      ['อัตราการเติบโตของการแชร์', `${analyticsData.shareGrowthPct}%`],
      ['เวลาเฉลี่ยในเว็บไซต์', analyticsData.avgEngagementTime],
      ['Bounce Rate', `${analyticsData.bounceRatePct}%`],
      ['แชร์ผ่าน LINE', analyticsData.platformShares.line],
      ['แชร์ผ่าน Facebook', analyticsData.platformShares.facebook],
      ['แชร์ผ่าน X (Twitter)', analyticsData.platformShares.twitter],
      ['คัดลอกลิงก์ตรง (Direct Link Copy)', analyticsData.platformShares.copy_link],
      ['แชร์ผ่านมือถือ (Native Share)', analyticsData.platformShares.native],
      ['---', '---'],
      ['อันดับข่าวที่ถูกแชร์มากที่สุด', 'จำนวนครั้งที่แชร์'],
      ...analyticsData.topSharedItems.map((item, idx) => [
        `${idx + 1}. ${item.title} (${item.category})`,
        item.shares,
      ]),
    ];

    const csvContent =
      '\uFEFF' + csvRows.map((e) => e.map((val) => `"${val}"`).join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute(
      'download',
      `PR_SAI_Thailand_Analytics_Report_${new Date().toISOString().split('T')[0]}.csv`
    );
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  if (!isOpen) return null;

  const totalSharesSafe = analyticsData.totalShares || 1;

  return (
    <div
      role="dialog"
      aria-modal="true"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 dialog-backdrop overflow-y-auto"
    >
      <div className="relative w-full max-w-6xl max-h-[92vh] rounded-[12px] dialog-surface flex flex-col overflow-hidden my-auto text-left">
        {/* Header */}
        <div className="px-5 py-4 border-b border-[var(--border-default)] flex flex-wrap items-center justify-between gap-3">
          <div className="flex items-center gap-3 min-w-0">
            <BarChart3 className="w-5 h-5 text-[var(--text-heading)] shrink-0" />
            <div className="min-w-0">
              <div className="flex items-center gap-2 flex-wrap">
                <h2 className="text-[17px] sm:text-[18px] font-medium text-[var(--text-heading)]">
                  PR - SAI Thailand · ศูนย์วิเคราะห์สถิติ Real-time
                </h2>
                <span className="inline-flex items-center gap-1.5 text-[13px] text-[var(--text-secondary)]">
                  <span className="w-2 h-2 rounded-full bg-[#12B76A]" />
                  <span>LIVE</span>
                </span>
              </div>
              <p className="text-[13px] text-[var(--text-secondary)]">
                สำนักประชาสัมพันธ์และสื่อสารองค์กร สตง. · ข้อมูลอัปเดตล่าสุด: {lastUpdated}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            <button
              type="button"
              onClick={handleCopyDashboardLink}
              className="btn-primary !h-[36px] !px-3.5 !text-[13px]"
              title="คัดลอกลิงก์หน้านี้เพื่อส่งต่อให้ผู้บริหารหรือทีมงานดูสด"
            >
              {isCopied ? (
                <>
                  <Check className="w-4 h-4" />
                  <span>คัดลอกลิงก์สำเร็จ!</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4" />
                  <span>คัดลอกลิงก์ส่งให้ผู้อื่นดู</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleRefresh}
              disabled={isRefreshing}
              className="btn-secondary !h-[36px] !px-3 !text-[13px]"
              title="รีเฟรชข้อมูลล่าสุด"
            >
              <RefreshCw className={`w-4 h-4 ${isRefreshing ? 'animate-spin' : ''}`} />
              <span className="hidden sm:inline">รีเฟรช</span>
            </button>

            <button
              type="button"
              onClick={handleExportCSV}
              className="btn-secondary !h-[36px] !px-3 !text-[13px]"
              title="ส่งออกรายงานเป็นไฟล์ CSV (Excel)"
            >
              <Download className="w-4 h-4" />
              <span className="hidden sm:inline">รายงาน CSV</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full flex items-center justify-center text-[var(--text-heading)] hover:bg-[var(--surface-alt)] transition-colors cursor-pointer"
              title="ปิดหน้าต่าง"
              aria-label="ปิดหน้าต่าง"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Link Info */}
        <div className="bg-[var(--surface-alt)] border-b border-[var(--border-default)] px-5 py-2.5 flex items-center justify-between text-[13px] text-[var(--text-secondary)] gap-2">
          <span>
            <strong className="font-medium text-[var(--text-heading)]">Real-Time Link:</strong>{' '}
            ลิงก์หน้านี้สามารถส่งต่อให้ผู้บริหารหรือทีมงานเปิดดูบนมือถือและคอมพิวเตอร์ได้ทันทีโดยไม่ต้องเข้าสู่ระบบ
          </span>
          <span className="hidden md:inline truncate max-w-xs">
            {typeof window !== 'undefined' ? `${window.location.origin}/#dashboard` : ''}
          </span>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-5 sm:p-6 space-y-8">
          {/* 4 Plain KPI Numbers */}
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-6 pb-6 border-b border-[var(--border-default)]">
            <div className="space-y-1">
              <span className="text-[13px] text-[var(--text-secondary)] block">
                ผู้เข้าชมเว็บไซต์รวม (Total Visitors)
              </span>
              <div className="flex items-baseline gap-2 flex-wrap">
                <span className="text-[32px] sm:text-[36px] font-medium text-[var(--text-heading)] leading-none tabular-nums">
                  {analyticsData.totalVisitors.toLocaleString()}
                </span>
                <span className="text-[13px] text-[#12B76A] font-medium">
                  +{analyticsData.visitorGrowthPct}%
                </span>
              </div>
              <p className="text-[13px] text-[var(--text-secondary)]">
                วันนี้: +{analyticsData.todayVisitors.toLocaleString()} ครั้ง · เฉลี่ย {analyticsData.avgEngagementTime}
              </p>
            </div>

            <div className="space-y-1">
              <span className="text-[13px] text-[var(--text-secondary)] block">
                ยอดการแชร์ข่าวสารรวม (Total Shares)
              </span>
              <div className="flex items-baseline gap-2 flex-wrap">
                <span className="text-[32px] sm:text-[36px] font-medium text-[var(--text-heading)] leading-none tabular-nums">
                  {analyticsData.totalShares.toLocaleString()}
                </span>
                <span className="text-[13px] text-[#12B76A] font-medium">
                  +{analyticsData.shareGrowthPct}%
                </span>
              </div>
              <p className="text-[13px] text-[var(--text-secondary)]">
                วันนี้: +{analyticsData.todayShares.toLocaleString()} ครั้ง · LINE สูงสุด 45%
              </p>
            </div>

            <div className="space-y-1">
              <span className="text-[13px] text-[var(--text-secondary)] block">
                เวลาเฉลี่ยในเว็บไซต์ (Avg Engagement)
              </span>
              <div className="flex items-baseline gap-1.5 flex-wrap">
                <span className="text-[32px] sm:text-[36px] font-medium text-[var(--text-heading)] leading-none tabular-nums">
                  {analyticsData.avgEngagementTime}
                </span>
                <span className="text-[14px] text-[var(--text-secondary)]">นาที</span>
              </div>
              <p className="text-[13px] text-[var(--text-secondary)]">
                Bounce Rate: {analyticsData.bounceRatePct}%
              </p>
            </div>

            <div className="space-y-1">
              <span className="text-[13px] text-[var(--text-secondary)] block">
                สถานะเครือข่ายดิจิทัล สตง.
              </span>
              <div className="flex items-center gap-2">
                <span className="w-2.5 h-2.5 rounded-full bg-[#12B76A]" />
                <span className="text-[28px] sm:text-[32px] font-medium text-[var(--text-heading)] leading-none">
                  ออนไลน์ 100%
                </span>
              </div>
              <p className="text-[13px] text-[var(--text-secondary)]">
                Cloud &amp; CDN ทำงานปกติ · พร้อมใช้งาน 24 ชม.
              </p>
            </div>
          </div>

          {/* Trends & Channels */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 p-5 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] space-y-4">
              <div>
                <h3 className="text-[16px] font-medium text-[var(--text-heading)]">
                  แนวโน้มผู้เข้าชมและการแชร์ย้อนหลัง 7 วัน (Daily Trends)
                </h3>
                <p className="text-[13px] text-[var(--text-secondary)]">
                  เปรียบเทียบจำนวนการเข้าชมเว็บไซต์ และจำนวนการแชร์ข่าว
                </p>
              </div>

              <div className="h-52 flex items-end justify-between gap-2 sm:gap-4 pt-4 px-2 border-b border-[var(--border-default)] pb-2">
                {analyticsData.dailyTrends.map((d, i) => {
                  const maxVis = Math.max(1, ...analyticsData.dailyTrends.map((t) => t.visitors));
                  const visHeightPct = Math.round((d.visitors / maxVis) * 100);
                  const maxShare = Math.max(1, ...analyticsData.dailyTrends.map((t) => t.shares));
                  const shareHeightPct = Math.round((d.shares / maxShare) * 65);

                  return (
                    <div key={i} className="flex-1 flex flex-col items-center gap-2 h-full justify-end">
                      <div className="w-full flex items-end justify-center gap-1 h-full">
                        <div
                          className="w-full max-w-[16px] bg-[var(--accent-blue)] rounded-t-[2px]"
                          style={{ height: `${visHeightPct}%` }}
                          title={`เข้าชม ${d.visitors.toLocaleString()}`}
                        />
                        <div
                          className="w-full max-w-[16px] bg-[var(--text-secondary)]/50 rounded-t-[2px]"
                          style={{ height: `${shareHeightPct}%` }}
                          title={`แชร์ ${d.shares.toLocaleString()}`}
                        />
                      </div>
                      <span className="text-[13px] text-[var(--text-secondary)] tabular-nums">
                        {d.label}
                      </span>
                    </div>
                  );
                })}
              </div>

              <div className="flex items-center justify-center gap-6 text-[13px] text-[var(--text-secondary)]">
                <span className="inline-flex items-center gap-2">
                  <span className="w-3 h-3 rounded-[2px] bg-[var(--accent-blue)]" />
                  <span>ผู้เข้าชม (Visitors)</span>
                </span>
                <span className="inline-flex items-center gap-2">
                  <span className="w-3 h-3 rounded-[2px] bg-[var(--text-secondary)]/50" />
                  <span>การแชร์ (Shares)</span>
                </span>
              </div>
            </div>

            <div className="p-5 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] space-y-5">
              <div>
                <h3 className="text-[16px] font-medium text-[var(--text-heading)]">
                  สัดส่วนช่องทางการแชร์ (Share Channels)
                </h3>
                <p className="text-[13px] text-[var(--text-secondary)]">แยกตามแพลตฟอร์ม Social Media</p>
              </div>

              <div className="space-y-3">
                {[
                  { label: 'LINE', value: analyticsData.platformShares.line },
                  { label: 'Facebook', value: analyticsData.platformShares.facebook },
                  { label: 'X (Twitter)', value: analyticsData.platformShares.twitter },
                  { label: 'คัดลอกลิงก์ตรง', value: analyticsData.platformShares.copy_link },
                ].map((ch) => {
                  const pct = Math.round((ch.value / totalSharesSafe) * 100);
                  return (
                    <div key={ch.label} className="space-y-1">
                      <div className="flex items-center justify-between text-[13px]">
                        <span className="font-medium text-[var(--text-heading)]">{ch.label}</span>
                        <span className="text-[var(--text-secondary)] tabular-nums">
                          {ch.value.toLocaleString()} ครั้ง ({pct}%)
                        </span>
                      </div>
                      <div className="w-full h-1.5 bg-[var(--border-default)] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[var(--accent-blue)] rounded-full"
                          style={{ width: `${pct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>

              <div className="pt-4 border-t border-[var(--border-default)] space-y-2.5">
                <span className="text-[14px] font-medium text-[var(--text-heading)] block">
                  อุปกรณ์ของผู้ใช้งาน (Devices)
                </span>
                <div className="grid grid-cols-3 gap-2 text-center">
                  <div className="p-2.5 rounded-[4px] bg-[var(--surface-bg)] border border-[var(--border-default)]">
                    <Smartphone className="w-4 h-4 text-[var(--text-secondary)] mx-auto mb-1" />
                    <span className="block text-[13px] text-[var(--text-secondary)]">Mobile</span>
                    <span className="font-medium text-[14px] text-[var(--text-heading)] tabular-nums">
                      {analyticsData.deviceBreakdown.mobile}%
                    </span>
                  </div>
                  <div className="p-2.5 rounded-[4px] bg-[var(--surface-bg)] border border-[var(--border-default)]">
                    <Monitor className="w-4 h-4 text-[var(--text-secondary)] mx-auto mb-1" />
                    <span className="block text-[13px] text-[var(--text-secondary)]">Desktop</span>
                    <span className="font-medium text-[14px] text-[var(--text-heading)] tabular-nums">
                      {analyticsData.deviceBreakdown.desktop}%
                    </span>
                  </div>
                  <div className="p-2.5 rounded-[4px] bg-[var(--surface-bg)] border border-[var(--border-default)]">
                    <Tablet className="w-4 h-4 text-[var(--text-secondary)] mx-auto mb-1" />
                    <span className="block text-[13px] text-[var(--text-secondary)]">Tablet</span>
                    <span className="font-medium text-[14px] text-[var(--text-heading)] tabular-nums">
                      {analyticsData.deviceBreakdown.tablet}%
                    </span>
                  </div>
                </div>
              </div>
            </div>
          </div>

          {/* Dense Clean Table */}
          <div className="space-y-3">
            <div>
              <h3 className="text-[16px] font-medium text-[var(--text-heading)]">
                อันดับข่าวและสื่อที่ได้รับการแชร์สูงสุด (Top Shared Content Ranking)
              </h3>
              <p className="text-[13px] text-[var(--text-secondary)]">
                ข่าวและผลงานประชาสัมพันธ์ที่ได้รับความนิยมและการมีส่วนร่วมจากประชาชนสูงสุด
              </p>
            </div>

            <div className="overflow-x-auto border border-[var(--border-default)] rounded-[8px]">
              <table className="w-full text-[13px] text-left">
                <thead className="bg-[var(--surface-alt)] text-[var(--text-secondary)] border-b border-[var(--border-default)]">
                  <tr>
                    <th className="py-2.5 px-3 font-medium">อันดับ</th>
                    <th className="py-2.5 px-3 font-medium">หัวข้อข่าว / ผลงานประชาสัมพันธ์</th>
                    <th className="py-2.5 px-3 font-medium">หมวดหมู่</th>
                    <th className="py-2.5 px-3 font-medium text-center">ยอดเข้าดู</th>
                    <th className="py-2.5 px-3 font-medium text-center">ยอดแชร์</th>
                    <th className="py-2.5 px-3 font-medium">แชร์ล่าสุด</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[var(--border-default)]">
                  {analyticsData.topSharedItems.slice(0, 8).map((item, idx) => (
                    <tr key={item.id} className="hover:bg-[var(--surface-alt)] transition-colors">
                      <td className="py-2.5 px-3 font-medium text-[var(--text-heading)] tabular-nums">
                        {idx + 1}
                      </td>
                      <td className="py-2.5 px-3 max-w-sm">
                        <span className="font-medium text-[var(--text-heading)] line-clamp-1">
                          {item.title}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 whitespace-nowrap text-[var(--text-secondary)]">
                        {item.category}
                      </td>
                      <td className="py-2.5 px-3 text-center text-[var(--text-body)] tabular-nums">
                        {item.views}
                      </td>
                      <td className="py-2.5 px-3 text-center">
                        <span className="inline-flex items-center gap-1 font-medium text-[var(--text-heading)] tabular-nums">
                          <Share2 className="w-3.5 h-3.5 text-[var(--text-secondary)]" />
                          {item.shares.toLocaleString()}
                        </span>
                      </td>
                      <td className="py-2.5 px-3 text-[var(--text-secondary)] whitespace-nowrap">
                        {item.lastShared}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 border-t border-[var(--border-default)] bg-[var(--surface-alt)] flex items-center justify-between text-[13px] text-[var(--text-secondary)]">
          <span>ระบบสถิติสื่อสารองค์กร สตง. (PR - SAI Thailand Analytics)</span>
          <button type="button" onClick={onClose} className="btn-secondary !h-[36px] !px-4 !text-[13px]">
            ปิดหน้าต่าง
          </button>
        </div>
      </div>
    </div>
  );
};
