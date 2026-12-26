import React, { useState, useEffect, useRef, useMemo } from 'react';
import {
  X,
  Plus,
  Trash2,
  Edit2,
  Save,
  BookOpen,
  Film,
  Layers,
  Clock,
  ExternalLink,
  Upload,
  CheckCircle,
  FileText,
  Link as LinkIcon,
  Image as ImageIcon,
  ArrowUp,
  ArrowDown,
  Sparkles,
  Radio,
  Volume2,
  Database,
  BarChart3,
  TrendingUp,
  Users,
  Share2,
  Globe,
  Smartphone,
  Laptop,
  Calendar,
  Download,
  RefreshCw,
  Play,
  Pause,
  Activity,
  Eye,
  Check,
  PieChart,
  MessageSquare,
  HelpCircle,
  Bot,
  AlertTriangle,
  Filter,
  Search,
  CheckCircle2,
  CheckSquare,
  Square,
  Network,
  ChevronDown,
  ChevronRight,
  ArrowUpDown,
  Building2,
  Tag,
  LayoutGrid
} from 'lucide-react';
import {
  AppData,
  KnowledgeItem,
  PublishedWork,
  ViralClip,
  IncidentMilestone,
  HeroStory,
  ChatbotSettings,
  MarqueeTickerSettings,
  MarqueeMessageItem,
  BureauGroupId,
  GroupWorkItem
} from '../types';
import {
  BUREAU_GROUPS_WITH_WORKS,
  getBureauGroupById,
  getBureauGroupLabel,
} from '../data/bureauStructure';
import {
  defaultChatbotSettings,
  defaultMarqueeTicker,
  deleteItemFromFirestore,
  deleteMultipleItemsFromFirestore,
  saveSingleItemToFirestore,
  saveChatbotSettings,
  saveMarqueeTickerSettings
} from '../firebase';
import { getAnalyticsSummary, AnalyticsSummary } from '../utils/analytics';
import { ShareModal } from './ShareModal';
import { AdminChangeConfirmModal, PendingAdminAction } from './AdminChangeConfirmModal';
import { AICoverStudioModal } from './AICoverStudioModal';
import { BeaconRippleDot } from './BeaconRippleDot';
import { MarqueeTicker } from './MarqueeTicker';
import { AdminTickerTab } from './AdminTickerTab';
import { playDigitalSound } from '../utils/audioEffects';

const THAI_MONTHS_FULL = [
  'มกราคม',
  'กุมภาพันธ์',
  'มีนาคม',
  'เมษายน',
  'พฤษภาคม',
  'มิถุนายน',
  'กรกฎาคม',
  'สิงหาคม',
  'กันยายน',
  'ตุลาคม',
  'พฤศจิกายน',
  'ธันวาคม',
];

const THAI_MONTHS_SHORT = [
  'ม.ค.',
  'ก.พ.',
  'มี.ค.',
  'เม.ย.',
  'พ.ค.',
  'มิ.ย.',
  'ก.ค.',
  'ส.ค.',
  'ก.ย.',
  'ต.ค.',
  'พ.ย.',
  'ธ.ค.',
];

function parseWorkDateInfo(work: PublishedWork): {
  monthKey: string;
  monthLabel: string;
  sortTimestamp: number;
  formattedDate: string;
} {
  const candidates = [work.publishDate, work.updatedAt].filter(Boolean) as string[];

  for (const rawInput of candidates) {
    const raw = rawInput.trim();
    if (!raw) continue;

    // 1. YYYY-MM-DD or ISO string (supports CE or BE years)
    const isoMatch = raw.match(/^(\d{4})-(\d{1,2})(?:-(\d{1,2}))?/);
    if (isoMatch) {
      let year = parseInt(isoMatch[1], 10);
      const month = parseInt(isoMatch[2], 10);
      const day = isoMatch[3] ? parseInt(isoMatch[3], 10) : 1;
      if (month >= 1 && month <= 12) {
        if (year > 2400) year -= 543;
        const thaiYear = year + 543;
        const mm = String(month).padStart(2, '0');
        return {
          monthKey: `${year}-${mm}`,
          monthLabel: `${THAI_MONTHS_FULL[month - 1]} ${thaiYear}`,
          sortTimestamp: Date.UTC(year, month - 1, day),
          formattedDate: `${day} ${THAI_MONTHS_SHORT[month - 1]} ${thaiYear}`,
        };
      }
    }

    // 2. DD/MM/YYYY or DD-MM-YYYY
    const dmyMatch = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})/);
    if (dmyMatch) {
      const day = parseInt(dmyMatch[1], 10);
      const month = parseInt(dmyMatch[2], 10);
      let year = parseInt(dmyMatch[3], 10);
      if (month >= 1 && month <= 12) {
        if (year > 2400) year -= 543;
        const thaiYear = year + 543;
        const mm = String(month).padStart(2, '0');
        return {
          monthKey: `${year}-${mm}`,
          monthLabel: `${THAI_MONTHS_FULL[month - 1]} ${thaiYear}`,
          sortTimestamp: Date.UTC(year, month - 1, day),
          formattedDate: `${day} ${THAI_MONTHS_SHORT[month - 1]} ${thaiYear}`,
        };
      }
    }

    // 3. Fallback Date.parse
    const parsed = Date.parse(raw);
    if (!Number.isNaN(parsed)) {
      const dt = new Date(parsed);
      const year = dt.getUTCFullYear();
      const month = dt.getUTCMonth() + 1;
      const day = dt.getUTCDate();
      const thaiYear = year + 543;
      const mm = String(month).padStart(2, '0');
      return {
        monthKey: `${year}-${mm}`,
        monthLabel: `${THAI_MONTHS_FULL[month - 1]} ${thaiYear}`,
        sortTimestamp: parsed,
        formattedDate: `${day} ${THAI_MONTHS_SHORT[month - 1]} ${thaiYear}`,
      };
    }
  }

  return {
    monthKey: 'unknown',
    monthLabel: 'ไม่ระบุเดือน/ปี',
    sortTimestamp: 0,
    formattedDate: work.publishDate || '-',
  };
}

function getAdminYouTubeEmbedUrl(url?: string): string | null {
  if (!url) return null;
  const regExp = /^.*(youtu\.be\/|v\/|u\/\w\/|embed\/|watch\?v=|&v=|shorts\/)([^#&?]*).*/;
  const match = url.match(regExp);
  return match && match[2] && match[2].length === 11
    ? `https://www.youtube.com/embed/${match[2]}?rel=0`
    : null;
}

function isAdminDirectVideoUrl(url?: string): boolean {
  if (!url) return false;
  const cleanUrl = url.split('?')[0].toLowerCase();
  return /\.(mp4|webm|mov|m4v|ogg)$/.test(cleanUrl);
}

function isShortVerticalVideoUrl(url?: string): boolean {
  if (!url) return false;
  const u = url.toLowerCase();
  return (
    u.includes('youtube.com/shorts/') ||
    u.includes('youtu.be/shorts/') ||
    u.includes('/reel/') ||
    u.includes('/reels/') ||
    u.includes('tiktok.com/')
  );
}

function getMediaTypeLabel(mediaType?: PublishedWork['mediaType']): {
  label: string;
  badgeClass: string;
} {
  switch (mediaType) {
    case 'video':
      return {
        label: '🎬 คลิปวิดีโอ / รายการ',
        badgeClass: 'bg-[var(--surface-alt)] text-[#DC2626] dark:text-[#F87171] border-[var(--border-default)]',
      };
    case 'infographic':
      return {
        label: '📊 อินโฟกราฟิก',
        badgeClass: 'bg-[var(--accent-blue)]/20 text-white border-[var(--border-default)]',
      };
    case 'report':
      return {
        label: '📄 รายงาน / เอกสาร',
        badgeClass: 'bg-[var(--surface-alt)] text-[#15803D] dark:text-[#4ADE80] border-[var(--border-default)]',
      };
    default:
      return {
        label: '📷 ภาพข่าว / สื่อประชาสัมพันธ์',
        badgeClass: 'bg-[var(--accent-blue)]/20 text-white border-[var(--border-default)]',
      };
  }
}

type AdminTabType =
  | 'summaries'
  | 'ticker'
  | 'chatbot'
  | 'stories'
  | 'kb'
  | 'works'
  | 'groupWorks'
  | 'clips'
  | 'timeline';

interface AdminPanelProps {
  isOpen: boolean;
  onClose: () => void;
  data: AppData;
  onUpdateData: (newData: AppData, options?: { skipFirestoreSync?: boolean }) => Promise<void>;
  onLogout: () => void;
  initialTab?: AdminTabType;
}

export const AdminPanel: React.FC<AdminPanelProps> = ({
  isOpen,
  onClose,
  data,
  onUpdateData,
  onLogout,
  initialTab = 'summaries',
}) => {
  const [activeTab, setActiveTab] = useState<AdminTabType>(initialTab);

  useEffect(() => {
    if (!isOpen) return;
    if (initialTab) {
      setActiveTab(initialTab);
    }
  }, [isOpen, initialTab]);
  const [timeframe, setTimeframe] = useState<'today' | '7days' | '30days' | 'all'>('7days');
  const [analyticsData, setAnalyticsData] = useState<AnalyticsSummary>(getAnalyticsSummary());
  const [isRefreshingStats, setIsRefreshingStats] = useState(false);
  const [exportNotice, setExportNotice] = useState<string | null>(null);
  const [testShareItem, setTestShareItem] = useState<{ id: string; title: string; category?: string; linkUrl?: string } | null>(null);

  // Marquee Ticker Settings state (แถบประกาศวิ่งใต้บาร์บน)
  const [tickerSettings, setTickerSettings] = useState<MarqueeTickerSettings>(
    data.marqueeTicker || defaultMarqueeTicker
  );
  const [editingTickerMsg, setEditingTickerMsg] = useState<Partial<MarqueeMessageItem> | null>(null);
  const [isAddTickerOpen, setIsAddTickerOpen] = useState(false);
  const [tickerSaveNotice, setTickerSaveNotice] = useState<string | null>(null);

  useEffect(() => {
    if (data.marqueeTicker) {
      setTickerSettings(data.marqueeTicker);
    }
  }, [data.marqueeTicker]);

  const [pendingAdminAction, setPendingAdminAction] = useState<PendingAdminAction | null>(null);

  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccess, setSaveSuccess] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Chatbot Settings state (ควบคุมการเปิด/ปิด AI Chatbot)
  const [chatbotSettings, setChatbotSettings] = useState<ChatbotSettings>(
    data.chatbotSettings || defaultChatbotSettings
  );

  useEffect(() => {
    if (data.chatbotSettings) {
      setChatbotSettings(data.chatbotSettings);
    }
  }, [data.chatbotSettings]);

  // Modals for editing / adding
  const [editingStory, setEditingStory] = useState<Partial<HeroStory> | null>(null);
  const [editingKb, setEditingKb] = useState<Partial<KnowledgeItem> | null>(null);
  const [editingWork, setEditingWork] = useState<Partial<PublishedWork> | null>(null);
  const [previewWork, setPreviewWork] = useState<PublishedWork | null>(null);
  const [selectedWorkIds, setSelectedWorkIds] = useState<string[]>([]);
  const [workSearchQuery, setWorkSearchQuery] = useState('');
  const [workMonthFilter, setWorkMonthFilter] = useState<string>('all');
  const [workSortOrder, setWorkSortOrder] = useState<'newest' | 'oldest'>('newest');
  const [workGroupByMonth, setWorkGroupByMonth] = useState<boolean>(true);
  const [collapsedWorkMonths, setCollapsedWorkMonths] = useState<Record<string, boolean>>({});
  const [editingGroupWork, setEditingGroupWork] = useState<Partial<GroupWorkItem> | null>(null);
  const [selectedGroupWorkIds, setSelectedGroupWorkIds] = useState<string[]>([]);
  const [groupWorkFilter, setGroupWorkFilter] = useState<'all' | BureauGroupId>('all');
  const groupWorkImageInputRef = useRef<HTMLInputElement | null>(null);
  const groupWorkGalleryInputRef = useRef<HTMLInputElement | null>(null);
  const [isUploadingGroupWorkImage, setIsUploadingGroupWorkImage] = useState(false);
  const [isUploadingGalleryImage, setIsUploadingGalleryImage] = useState(false);
  const [galleryUrlInput, setGalleryUrlInput] = useState('');
  const [editingClip, setEditingClip] = useState<Partial<ViralClip> | null>(null);
  const [editingMilestone, setEditingMilestone] = useState<Partial<IncidentMilestone> | null>(null);

  useEffect(() => {
    const validIds = new Set(data.publishedWorks.map((w) => w.id));
    setSelectedWorkIds((prev) => prev.filter((id) => validIds.has(id)));
    setPreviewWork((prev) => (prev ? data.publishedWorks.find((w) => w.id === prev.id) || null : null));
  }, [data.publishedWorks]);

  const workDateMap = useMemo(() => {
    const map = new Map<string, ReturnType<typeof parseWorkDateInfo>>();
    for (const work of data.publishedWorks) {
      map.set(work.id, parseWorkDateInfo(work));
    }
    return map;
  }, [data.publishedWorks]);

  const workMonthOptions = useMemo(() => {
    const counts = new Map<string, { key: string; label: string; count: number }>();
    for (const work of data.publishedWorks) {
      const info = workDateMap.get(work.id) || parseWorkDateInfo(work);
      const existing = counts.get(info.monthKey);
      if (existing) {
        existing.count += 1;
      } else {
        counts.set(info.monthKey, {
          key: info.monthKey,
          label: info.monthLabel,
          count: 1,
        });
      }
    }
    return Array.from(counts.values()).sort((a, b) => {
      if (a.key === 'unknown') return 1;
      if (b.key === 'unknown') return -1;
      return workSortOrder === 'newest'
        ? b.key.localeCompare(a.key)
        : a.key.localeCompare(b.key);
    });
  }, [data.publishedWorks, workDateMap, workSortOrder]);

  useEffect(() => {
    if (
      workMonthFilter !== 'all' &&
      !workMonthOptions.some((opt) => opt.key === workMonthFilter)
    ) {
      setWorkMonthFilter('all');
    }
  }, [workMonthFilter, workMonthOptions]);

  const filteredSortedWorks = useMemo(() => {
    const q = workSearchQuery.trim().toLowerCase();
    const filtered = data.publishedWorks.filter((work) => {
      const info = workDateMap.get(work.id) || parseWorkDateInfo(work);
      if (workMonthFilter !== 'all' && info.monthKey !== workMonthFilter) {
        return false;
      }
      if (q) {
        const hay = [
          work.title,
          work.category,
          work.description,
          work.badge,
          work.publishDate,
          info.monthLabel,
          info.formattedDate,
          work.creator,
        ]
          .filter(Boolean)
          .join(' ')
          .toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });

    return [...filtered].sort((a, b) => {
      const infoA = workDateMap.get(a.id) || parseWorkDateInfo(a);
      const infoB = workDateMap.get(b.id) || parseWorkDateInfo(b);
      if (infoA.sortTimestamp !== infoB.sortTimestamp) {
        return workSortOrder === 'newest'
          ? infoB.sortTimestamp - infoA.sortTimestamp
          : infoA.sortTimestamp - infoB.sortTimestamp;
      }
      return a.title.localeCompare(b.title, 'th');
    });
  }, [data.publishedWorks, workDateMap, workMonthFilter, workSearchQuery, workSortOrder]);

  const groupedWorksByMonth = useMemo(() => {
    const groups = new Map<string, { monthKey: string; monthLabel: string; items: PublishedWork[] }>();
    for (const work of filteredSortedWorks) {
      const info = workDateMap.get(work.id) || parseWorkDateInfo(work);
      const existing = groups.get(info.monthKey);
      if (existing) {
        existing.items.push(work);
      } else {
        groups.set(info.monthKey, {
          monthKey: info.monthKey,
          monthLabel: info.monthLabel,
          items: [work],
        });
      }
    }
    return Array.from(groups.values());
  }, [filteredSortedWorks, workDateMap]);

  useEffect(() => {
    const validIds = new Set((data.groupWorks || []).map((w) => w.id));
    setSelectedGroupWorkIds((prev) => prev.filter((id) => validIds.has(id)));
  }, [data.groupWorks]);

  // Hero Story Cover Image Upload & AI Generator State
  const coverFileInputRef = useRef<HTMLInputElement | null>(null);
  const [isUploadingCover, setIsUploadingCover] = useState(false);
  const [showAiCoverModal, setShowAiCoverModal] = useState(false);
  const [uploadCoverSuccess, setUploadCoverSuccess] = useState<string | null>(null);

  // Compress local uploaded image via Canvas so it fits cleanly inside Firestore (< 350KB) on any host
  const compressImageToDataUrl = (file: File, maxWidth = 1280, quality = 0.82): Promise<string> => {
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = (ev) => {
        const src = ev.target?.result as string;
        if (!src) return reject(new Error('ไม่สามารถอ่านไฟล์ภาพได้'));
        const img = new Image();
        img.onload = () => {
          let w = img.width;
          let h = img.height;
          if (w > maxWidth) {
            h = Math.round((h * maxWidth) / w);
            w = maxWidth;
          }
          const canvas = document.createElement('canvas');
          canvas.width = w;
          canvas.height = h;
          const ctx = canvas.getContext('2d');
          if (!ctx) return resolve(src);
          ctx.drawImage(img, 0, 0, w, h);
          const compressed = canvas.toDataURL('image/jpeg', quality);
          resolve(compressed.length < src.length ? compressed : src);
        };
        img.onerror = () => resolve(src);
        img.src = src;
      };
      reader.onerror = () => reject(new Error('อ่านไฟล์ไม่สำเร็จ'));
      reader.readAsDataURL(file);
    });
  };

  const handleCoverFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    try {
      setIsUploadingCover(true);
      playDigitalSound('select');

      const compressedDataUrl = await compressImageToDataUrl(file);
      let finalUrl = compressedDataUrl;

      // Try local backend upload if not on static Cloudflare Pages; otherwise store compressed data URL directly in Firestore
      const isPagesDev = typeof window !== 'undefined' && window.location.hostname.endsWith('.pages.dev');
      if (!isPagesDev) {
        try {
          const res = await fetch('/api/upload-cover', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              imageBase64: compressedDataUrl,
              filename: file.name,
            }),
          });
          if (res.ok) {
            const resData = await res.json();
            if (resData.imageUrl && !resData.inlineOnly) {
              finalUrl = resData.imageUrl;
            }
          }
        } catch {
          // Use compressedDataUrl fallback seamlessly
        }
      }

      setEditingStory((prev) => (prev ? { ...prev, imageUrl: finalUrl } : prev));
      setUploadCoverSuccess(`โหลดภาพ "${file.name}" เข้าสู่ระบบเรียบร้อย!`);
      playDigitalSound('confirm');
      setTimeout(() => setUploadCoverSuccess(null), 4000);
    } catch (err) {
      console.error('File reading error:', err);
    } finally {
      setIsUploadingCover(false);
      if (coverFileInputRef.current) coverFileInputRef.current.value = '';
    }
  };

  // Multimodal file upload simulation status
  const [multimodalNotice, setMultimodalNotice] = useState('');

  if (!isOpen) return null;

  const triggerSave = async (
    updatedData: AppData,
    options?: { skipFirestoreSync?: boolean; rethrow?: boolean }
  ) => {
    setIsSaving(true);
    setSaveError(null);
    try {
      await onUpdateData(updatedData, { skipFirestoreSync: options?.skipFirestoreSync });
      setSaveSuccess(true);
      setTimeout(() => setSaveSuccess(false), 2500);
    } catch (err: any) {
      console.error('Save error', err);
      setSaveError(err?.message || 'ไม่สามารถบันทึกข้อมูลลงฐานข้อมูลได้ กรุณาตรวจสอบสิทธิ์การเข้าสู่ระบบ');
      setTimeout(() => setSaveError(null), 6000);
      if (options?.rethrow) {
        throw err;
      }
    } finally {
      setIsSaving(false);
    }
  };

  // Toggle AI Chatbot On/Off (with Confirmation Modal)
  const handleToggleChatbot = async (enabledState: boolean) => {
    playDigitalSound(enabledState ? 'select' : 'blip');
    const updated: ChatbotSettings = {
      ...chatbotSettings,
      enabled: enabledState,
      autoOpen: false,
      updatedAt: new Date().toISOString(),
    };
    setPendingAdminAction({
      mode: 'settings',
      sectionName: 'ระบบ AI Chatbot',
      actionTitle: enabledState
        ? 'ยืนยันเปิดใช้งาน AI Chatbot บนหน้าเว็บไซต์'
        : 'ยืนยันปิดการใช้งาน AI Chatbot บนหน้าเว็บไซต์',
      itemTitle: enabledState ? 'สถานะใหม่: เปิดใช้งาน (Online)' : 'สถานะใหม่: ปิดการใช้งาน (Disabled)',
      summaryFields: [
        { label: 'การแสดงผล', value: enabledState ? 'แสดงไอคอนมุมขวาล่างทุกหน้า' : 'ซ่อน AI Chatbot ทั้งหมด' },
      ],
      confirmLabel: enabledState ? 'ยืนยันเปิดใช้งาน' : 'ยืนยันปิดใช้งาน',
      onConfirm: async () => {
        await saveChatbotSettings(updated);
        setChatbotSettings(updated);
        await triggerSave({ ...data, chatbotSettings: updated }, { skipFirestoreSync: true, rethrow: true });
      },
    });
  };

  // Save detailed Chatbot Settings (with Confirmation Modal)
  const handleSaveChatbotSettings = async () => {
    playDigitalSound('select');
    const updated: ChatbotSettings = {
      ...chatbotSettings,
      updatedAt: new Date().toISOString(),
    };
    setPendingAdminAction({
      mode: 'settings',
      sectionName: 'ระบบ AI Chatbot',
      actionTitle: 'ยืนยันบันทึกการตั้งค่า AI Chatbot',
      itemTitle: chatbotSettings.enabled ? 'AI Chatbot (เปิดใช้งาน)' : 'AI Chatbot (ปิดใช้งาน)',
      summaryFields: [
        { label: 'สถานะ', value: updated.enabled ? 'Online (แสดงไอคอน)' : 'Disabled (ซ่อน)' },
        { label: 'เปิดแชทอัตโนมัติ', value: updated.autoOpen ? 'เปิดอัตโนมัติเมื่อเข้าเว็บ' : 'แสดงเป็นปุ่มไอคอน' },
        { label: 'ข้อความต้อนรับ', value: (updated.welcomeMessage || '').slice(0, 120) },
      ],
      onConfirm: async () => {
        await saveChatbotSettings(updated);
        setChatbotSettings(updated);
        await triggerSave({ ...data, chatbotSettings: updated }, { skipFirestoreSync: true, rethrow: true });
      },
    });
  };

  // Marquee Ticker Handlers (with Confirmation Modal)
  const requestTickerSaveConfirmation = (
    newSettings: MarqueeTickerSettings,
    meta: {
      mode: PendingAdminAction['mode'];
      actionTitle: string;
      itemTitle: string;
      summaryFields?: PendingAdminAction['summaryFields'];
      onAfterSuccess?: () => void;
    }
  ) => {
    setPendingAdminAction({
      mode: meta.mode,
      sectionName: 'แถบประกาศวิ่ง (Marquee Ticker)',
      actionTitle: meta.actionTitle,
      itemTitle: meta.itemTitle,
      summaryFields: meta.summaryFields,
      onConfirm: async () => {
        await saveMarqueeTickerSettings(newSettings);
        setTickerSettings(newSettings);
        await triggerSave(
          { ...data, marqueeTicker: newSettings },
          { skipFirestoreSync: true, rethrow: true }
        );
        setTickerSaveNotice('บันทึกการตั้งค่าแถบประกาศวิ่งเรียบร้อยแล้ว');
        setTimeout(() => setTickerSaveNotice(null), 3000);
        meta.onAfterSuccess?.();
      },
    });
  };

  const handleToggleTicker = async (enabledState: boolean) => {
    playDigitalSound(enabledState ? 'select' : 'blip');
    const updated: MarqueeTickerSettings = {
      ...tickerSettings,
      enabled: enabledState,
      updatedAt: new Date().toISOString(),
    };
    requestTickerSaveConfirmation(updated, {
      mode: 'settings',
      actionTitle: enabledState ? 'ยืนยันเปิดแสดงแถบประกาศวิ่ง' : 'ยืนยันปิดแสดงแถบประกาศวิ่ง',
      itemTitle: enabledState ? 'เปิดแถบประกาศวิ่ง (Active)' : 'ปิดแถบประกาศวิ่ง (Disabled)',
    });
  };

  const handleChangeTickerDirection = async (direction: 'left-to-right' | 'right-to-left') => {
    playDigitalSound('blip');
    const updated: MarqueeTickerSettings = {
      ...tickerSettings,
      direction,
      updatedAt: new Date().toISOString(),
    };
    requestTickerSaveConfirmation(updated, {
      mode: 'settings',
      actionTitle: 'ยืนยันเปลี่ยนทิศทางแถบประกาศวิ่ง',
      itemTitle: direction === 'right-to-left' ? 'วิ่งจากขวาไปซ้าย ⬅️' : 'วิ่งจากซ้ายไปขวา ➡️',
    });
  };

  const handleChangeTickerSpeed = async (seconds: number) => {
    playDigitalSound('select');
    const updated: MarqueeTickerSettings = {
      ...tickerSettings,
      speedSeconds: seconds,
      updatedAt: new Date().toISOString(),
    };
    requestTickerSaveConfirmation(updated, {
      mode: 'settings',
      actionTitle: 'ยืนยันปรับความเร็วแถบประกาศวิ่ง',
      itemTitle: `ความเร็วใหม่: ${seconds} วินาที / รอบ`,
    });
  };

  const handleToggleTickerPauseOnHover = async (pause: boolean) => {
    playDigitalSound('blip');
    const updated: MarqueeTickerSettings = {
      ...tickerSettings,
      pauseOnHover: pause,
      updatedAt: new Date().toISOString(),
    };
    requestTickerSaveConfirmation(updated, {
      mode: 'settings',
      actionTitle: 'ยืนยันปรับการหยุดเมื่อชี้เมาส์',
      itemTitle: pause ? 'เปิดหยุดอัตโนมัติเมื่อชี้เมาส์' : 'วิ่งต่อเนื่องไม่หยุดเมื่อชี้เมาส์',
    });
  };

  const handleToggleTickerMessageActive = async (msgId: string) => {
    playDigitalSound('blip');
    const target = tickerSettings.messages.find((m) => m.id === msgId);
    const nextActive = target ? target.active === false : true;
    const updatedMessages = tickerSettings.messages.map((m) =>
      m.id === msgId ? { ...m, active: !m.active } : m
    );
    const updated: MarqueeTickerSettings = {
      ...tickerSettings,
      messages: updatedMessages,
      updatedAt: new Date().toISOString(),
    };
    requestTickerSaveConfirmation(updated, {
      mode: 'settings',
      actionTitle: nextActive ? 'ยืนยันเปิดแสดงข้อความประกาศ' : 'ยืนยันปิดซ่อนข้อความประกาศ',
      itemTitle: target?.text || msgId,
    });
  };

  const handleDeleteTickerMessage = async (msgId: string) => {
    playDigitalSound('blip');
    const target = tickerSettings.messages.find((m) => m.id === msgId);
    const updatedMessages = tickerSettings.messages.filter((m) => m.id !== msgId);
    const updated: MarqueeTickerSettings = {
      ...tickerSettings,
      messages: updatedMessages,
      updatedAt: new Date().toISOString(),
    };
    requestTickerSaveConfirmation(updated, {
      mode: 'delete',
      actionTitle: 'ยืนยันลบข้อความประกาศวิ่ง',
      itemTitle: target?.text || msgId,
      summaryFields: target?.linkUrl
        ? [{ label: 'ลิงก์ปลายทาง', value: target.linkUrl, mono: true }]
        : undefined,
    });
  };

  const handleMoveTickerMessage = async (index: number, direction: 'up' | 'down') => {
    playDigitalSound('blip');
    const targetIdx = direction === 'up' ? index - 1 : index + 1;
    if (targetIdx < 0 || targetIdx >= tickerSettings.messages.length) return;
    const items = [...tickerSettings.messages];
    const [moved] = items.splice(index, 1);
    items.splice(targetIdx, 0, moved);
    const updated: MarqueeTickerSettings = {
      ...tickerSettings,
      messages: items,
      updatedAt: new Date().toISOString(),
    };
    requestTickerSaveConfirmation(updated, {
      mode: 'update',
      actionTitle: 'ยืนยันเปลี่ยนลำดับข้อความประกาศ',
      itemTitle: moved.text,
      summaryFields: [
        { label: 'ลำดับใหม่', value: `เลื่อนจากตำแหน่ง #${index + 1} เป็น #${targetIdx + 1}` },
      ],
    });
  };

  const handleSaveTickerMessage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingTickerMsg || !editingTickerMsg.text?.trim()) return;
    playDigitalSound('select');

    const isEdit = Boolean(editingTickerMsg.id);
    const trimmedText = editingTickerMsg.text.trim();
    let updatedList = [...tickerSettings.messages];
    if (editingTickerMsg.id) {
      updatedList = updatedList.map((m) =>
        m.id === editingTickerMsg.id
          ? {
              ...m,
              text: trimmedText,
              textColor: editingTickerMsg.textColor || '#f59e0b',
              dotColor: editingTickerMsg.dotColor || editingTickerMsg.textColor || '#f59e0b',
              linkUrl: editingTickerMsg.linkUrl || '',
              active: editingTickerMsg.active !== false,
            }
          : m
      );
    } else {
      const newMsg: MarqueeMessageItem = {
        id: `msg-${Date.now()}`,
        text: trimmedText,
        textColor: editingTickerMsg.textColor || '#f59e0b',
        dotColor: editingTickerMsg.dotColor || editingTickerMsg.textColor || '#f59e0b',
        linkUrl: editingTickerMsg.linkUrl || '',
        active: editingTickerMsg.active !== false,
      };
      updatedList.push(newMsg);
    }

    const updated: MarqueeTickerSettings = {
      ...tickerSettings,
      messages: updatedList,
      updatedAt: new Date().toISOString(),
    };
    requestTickerSaveConfirmation(updated, {
      mode: isEdit ? 'update' : 'publish',
      actionTitle: isEdit ? 'ยืนยันแก้ไขข้อความประกาศวิ่ง' : 'ยืนยันเผยแพร่ข้อความประกาศวิ่งใหม่',
      itemTitle: trimmedText,
      summaryFields: [
        { label: 'สีตัวอักษร', value: editingTickerMsg.textColor || '#f59e0b', mono: true },
        { label: 'ลิงก์ปลายทาง', value: editingTickerMsg.linkUrl || 'ไม่มีลิงก์', mono: true },
      ],
      onAfterSuccess: () => {
        setEditingTickerMsg(null);
        setIsAddTickerOpen(false);
      },
    });
  };


  // Summaries Handlers
  const handleRefreshAnalytics = () => {
    playDigitalSound('blip');
    setIsRefreshingStats(true);
    setTimeout(() => {
      setAnalyticsData(getAnalyticsSummary());
      setIsRefreshingStats(false);
    }, 500);
  };

  const handleExportReport = () => {
    playDigitalSound('select');
    const rows = [
      ['รายงานสรุปภาพรวมระบบและการแชร์ข่าว สำนักงานการตรวจเงินแผ่นดิน (สตง.)'],
      ['วันที่จัดทำรายงาน', new Date().toLocaleDateString('th-TH'), new Date().toLocaleTimeString('th-TH')],
      [],
      ['=== 1. สถิติผู้เข้าชมและภาพรวม (Traffic & Engagement Overview) ==='],
      ['ผู้เข้าชมรวม (Total Visitors)', analyticsData.totalVisitors],
      ['ผู้เข้าชมวันนี้ (Today Visitors)', analyticsData.todayVisitors],
      ['อัตราการเติบโตของผู้เข้าชม (Growth Rate)', `${analyticsData.visitorGrowthPct}%`],
      ['การแชร์ข่าวสารรวม (Total Shares)', analyticsData.totalShares],
      ['การแชร์วันนี้ (Today Shares)', analyticsData.todayShares],
      ['อัตราการเติบโตของการแชร์', `${analyticsData.shareGrowthPct}%`],
      ['เวลาเฉลี่ยในเว็บไซต์ (Avg Engagement Duration)', analyticsData.avgEngagementTime],
      ['Bounce Rate', `${analyticsData.bounceRatePct}%`],
      [],
      ['=== 2. สัดส่วนช่องทางการแชร์ข่าว (Share Platform Breakdown) ==='],
      ['แชร์ผ่าน LINE', analyticsData.platformShares.line],
      ['แชร์ผ่าน Facebook', analyticsData.platformShares.facebook],
      ['แชร์ผ่าน X (Twitter)', analyticsData.platformShares.twitter],
      ['คัดลอกลิงก์ตรง (Direct Link Copy)', analyticsData.platformShares.copy_link],
      ['แชร์ผ่านระบบปฏิบัติการมือถือ (Native Share)', analyticsData.platformShares.native],
      [],
      ['=== 3. อันดับข่าวและสื่อที่ถูกแชร์มากที่สุด (Top Shared News & Media Ranking) ==='],
      ['อันดับ', 'ชื่อข่าว/หัวข้อ', 'หมวดหมู่', 'ยอดแชร์รวม', 'ยอดเข้าชม', 'กิจกรรมล่าสุด'],
      ...analyticsData.topSharedItems.map((item, idx) => [
        idx + 1,
        `"${item.title.replace(/"/g, '""')}"`,
        item.category,
        item.shares,
        item.views,
        item.lastShared,
      ]),
      [],
      ['=== 4. ฐานข้อมูลและสื่อในระบบ (Total Repositories Summary) ==='],
      ['ภาพข่าวม้าหมุน Hero Stories', `${(data.heroStories || []).length} / 10 เรื่อง`],
      ['คลังความรู้ AI Grounding', `${data.knowledgeBase.length} หัวข้อ`],
      ['คลังสื่อดิจิทัล Published Works', `${data.publishedWorks.length} ชิ้นงาน`],
      ['คลิปและข่าวไวรัล Viral Clips', `${data.viralClips.length} คลิป`],
      ['จุดไทม์ไลน์อาคาร สตง.', `${data.incidentTimeline.length} บันทึก`],
      ['สถานะระบบ AI Chatbot', chatbotSettings.enabled ? 'เปิดใช้งาน' : 'ปิดใช้งาน'],
    ];

    const csvContent = '\uFEFF' + rows.map((e) => e.join(',')).join('\n');
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.setAttribute('href', url);
    link.setAttribute('download', `SAI_Summary_Report_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    setExportNotice('ดาวน์โหลดรายงานสรุป CSV เรียบร้อยแล้ว');
    setTimeout(() => setExportNotice(null), 3500);
  };

  const storiesList = data.heroStories || [];

  // Hero Story Handlers (with Confirmation Modal + Atomic Firestore Operations)
  const handleSaveStory = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingStory || !editingStory.title) return;

    let storyObj: HeroStory;
    if (editingStory.id) {
      const existing = storiesList.find((s) => s.id === editingStory.id) || {};
      storyObj = { ...existing, ...editingStory } as HeroStory;
    } else {
      if (storiesList.length >= 10) {
        setSaveError('ภาพข่าวม้าหมุน Hero รองรับได้สูงสุด 10 เรื่อง กรุณาลบเรื่องเดิมออกก่อนเพิ่มใหม่');
        setTimeout(() => setSaveError(null), 5000);
        return;
      }
      storyObj = {
        id: `story-${Date.now()}`,
        title: editingStory.title || '',
        subtitle: editingStory.subtitle || '',
        category: editingStory.category || 'ข่าวเด่น สตง.',
        imageUrl: editingStory.imageUrl || '/src/assets/images/sai_digital_network_1791693065277.jpg',
        linkUrl: editingStory.linkUrl || 'https://pr-request-system.vercel.app',
        date: editingStory.date || 'ตุลาคม 2569',
        badge: editingStory.badge || 'ข่าวใหม่',
        mediaType: editingStory.mediaType,
        bureauGroup: editingStory.bureauGroup,
        missionIndexes:
          editingStory.bureauGroup && editingStory.missionIndexes?.length
            ? editingStory.missionIndexes
            : undefined,
        order: storiesList.length + 1,
      };
    }

    const isEdit = Boolean(editingStory.id);
    playDigitalSound('select');
    setEditingStory(null);
    setPendingAdminAction({
      mode: isEdit ? 'update' : 'publish',
      sectionName: 'ภาพข่าว Hero Carousel',
      actionTitle: isEdit ? 'ยืนยันบันทึกการแก้ไขภาพข่าว Hero' : 'ยืนยันเผยแพร่ภาพข่าว Hero ใหม่',
      itemTitle: storyObj.title,
      imageUrl: storyObj.imageUrl,
      summaryFields: [
        { label: 'หมวดหมู่', value: storyObj.category || '-' },
        { label: 'วันที่', value: storyObj.date || '-' },
      ],
      confirmLabel: isEdit ? 'บันทึกการแก้ไข' : 'เผยแพร่ข่าว',
      onConfirm: async () => {
        const updatedStories = [...storiesList];
        const existingIdx = updatedStories.findIndex((s) => s.id === storyObj.id);
        if (existingIdx >= 0) {
          updatedStories[existingIdx] = storyObj;
        } else {
          updatedStories.push(storyObj);
        }
        await saveSingleItemToFirestore('heroStories', storyObj);
        await triggerSave(
          { ...data, heroStories: updatedStories },
          { skipFirestoreSync: true, rethrow: true }
        );
      },
    });
  };

  const handleDeleteStory = (id: string) => {
    const target = storiesList.find((s) => s.id === id);
    const updated = storiesList.filter((s) => s.id !== id);
    playDigitalSound('blip');
    setPendingAdminAction({
      mode: 'delete',
      sectionName: 'ภาพข่าว Hero Carousel',
      actionTitle: 'ยืนยันลบภาพข่าวออกจาก Hero Carousel',
      itemTitle: target?.title || id,
      imageUrl: target?.imageUrl,
      summaryFields: [
        { label: 'หมวดหมู่', value: target?.category || '-' },
        { label: 'วันที่', value: target?.date || '-' },
      ],
      onConfirm: async () => {
        await deleteItemFromFirestore('heroStories', id);
        await triggerSave({ ...data, heroStories: updated }, { skipFirestoreSync: true, rethrow: true });
      },
    });
  };

  const handleMoveStory = (index: number, direction: 'up' | 'down') => {
    const targetIndex = direction === 'up' ? index - 1 : index + 1;
    if (targetIndex < 0 || targetIndex >= storiesList.length) return;
    const movedStory = storiesList[index];
    const updated = [...storiesList];
    updated[index] = updated[targetIndex];
    updated[targetIndex] = movedStory;
    const reordered = updated.map((s, idx) => ({ ...s, order: idx + 1 }));
    playDigitalSound('select');
    setPendingAdminAction({
      mode: 'update',
      sectionName: 'ภาพข่าว Hero Carousel',
      actionTitle: 'ยืนยันเปลี่ยนลำดับภาพข่าว Hero',
      itemTitle: movedStory.title,
      imageUrl: movedStory.imageUrl,
      summaryFields: [
        { label: 'ตำแหน่งใหม่', value: `ลำดับ #${index + 1} → #${targetIndex + 1}` },
      ],
      onConfirm: async () => {
        await Promise.all(
          reordered.map((story) => saveSingleItemToFirestore('heroStories', story))
        );
        await triggerSave({ ...data, heroStories: reordered }, { skipFirestoreSync: true, rethrow: true });
      },
    });
  };

  // KB Handlers (with Confirmation Modal + Atomic Firestore Operations)
  const handleSaveKb = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingKb || !editingKb.title || !editingKb.content) return;

    const isEdit = Boolean(editingKb.id);
    const existing = editingKb.id ? data.knowledgeBase.find((item) => item.id === editingKb.id) : undefined;
    const kbToSave: KnowledgeItem = existing
      ? ({ ...existing, ...editingKb, updatedAt: new Date().toISOString() } as KnowledgeItem)
      : {
          id: `kb-${Date.now()}`,
          title: editingKb.title || '',
          category: editingKb.category || 'ทั่วไป',
          content: editingKb.content || '',
          sourceType: editingKb.sourceType || 'raw_text',
          sourceUrl: editingKb.sourceUrl || '',
          dateAdded: new Date().toISOString().split('T')[0],
          updatedAt: new Date().toISOString(),
        };

    const updatedList = isEdit
      ? data.knowledgeBase.map((item) => (item.id === kbToSave.id ? kbToSave : item))
      : [...data.knowledgeBase, kbToSave];

    playDigitalSound('select');
    setPendingAdminAction({
      mode: isEdit ? 'update' : 'publish',
      sectionName: 'คลังความรู้ AI (Knowledge Base)',
      actionTitle: isEdit ? 'ยืนยันแก้ไขข้อมูลคลังความรู้ AI' : 'ยืนยันเผยแพร่ข้อมูลใหม่เข้าคลังความรู้ AI',
      itemTitle: kbToSave.title,
      summaryFields: [
        { label: 'หมวดหมู่', value: kbToSave.category },
        { label: 'ประเภทที่มา', value: kbToSave.sourceType, mono: true },
        { label: 'เนื้อหาโดยย่อ', value: kbToSave.content.slice(0, 140) },
      ],
      onConfirm: async () => {
        await saveSingleItemToFirestore('knowledgeBase', kbToSave);
        await triggerSave({ ...data, knowledgeBase: updatedList }, { skipFirestoreSync: true, rethrow: true });
        setEditingKb(null);
      },
    });
  };

  const handleDeleteKb = (id: string) => {
    const target = data.knowledgeBase.find((k) => k.id === id);
    const updated = data.knowledgeBase.filter((k) => k.id !== id);
    playDigitalSound('blip');
    setPendingAdminAction({
      mode: 'delete',
      sectionName: 'คลังความรู้ AI (Knowledge Base)',
      actionTitle: 'ยืนยันลบหัวข้อความรู้ออกจากระบบ',
      itemTitle: target?.title || id,
      summaryFields: [
        { label: 'หมวดหมู่', value: target?.category || '-' },
        { label: 'รหัสเอกสาร', value: id, mono: true },
      ],
      onConfirm: async () => {
        await deleteItemFromFirestore('knowledgeBase', id);
        await triggerSave({ ...data, knowledgeBase: updated }, { skipFirestoreSync: true, rethrow: true });
      },
    });
  };

  // Published Works / Media Library Handlers (with Confirmation Modal + Atomic Firestore Operations)
  const handleSaveWork = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingWork || !editingWork.title) return;

    const isEdit = Boolean(editingWork.id);
    const existing = editingWork.id ? data.publishedWorks.find((w) => w.id === editingWork.id) : undefined;
    const isShortUrl = isShortVerticalVideoUrl(editingWork.linkUrl || editingWork.videoUrl);
    const resolvedResolution: PublishedWork['resolution'] =
      editingWork.resolution ||
      (isShortUrl ? '9:16' : editingWork.mediaType === 'video' ? '16:9' : '4:3');
    const workToSave: PublishedWork = existing
      ? ({
          ...existing,
          ...editingWork,
          resolution:
            editingWork.resolution && editingWork.resolution !== existing.resolution
              ? editingWork.resolution
              : isShortUrl && existing.mediaType === 'video'
                ? '9:16'
                : editingWork.resolution || existing.resolution,
          updatedAt: new Date().toISOString(),
        } as PublishedWork)
      : {
          id: `work-${Date.now()}`,
          title: editingWork.title || '',
          category: editingWork.category || 'สื่อประชาสัมพันธ์',
          description: editingWork.description || '',
          linkUrl: editingWork.linkUrl || 'https://pr-request-system.vercel.app',
          imageUrl: editingWork.imageUrl || '/src/assets/images/sai_audit_hero_1791689796943.jpg',
          publishDate: editingWork.publishDate || new Date().toISOString().split('T')[0],
          views: editingWork.views || '1,500',
          badge: editingWork.badge || 'ผลงานใหม่',
          mediaType: editingWork.mediaType || (isShortUrl ? 'video' : 'photo'),
          resolution: resolvedResolution,
          duration: editingWork.duration,
          creator: editingWork.creator,
          videoUrl: editingWork.videoUrl,
          bureauGroup: editingWork.bureauGroup,
          missionIndexes:
            editingWork.bureauGroup && editingWork.missionIndexes?.length
              ? editingWork.missionIndexes
              : undefined,
          updatedAt: new Date().toISOString(),
        };

    const updatedList = isEdit
      ? data.publishedWorks.map((w) => (w.id === workToSave.id ? workToSave : w))
      : [...data.publishedWorks, workToSave];

    playDigitalSound('select');
    setPendingAdminAction({
      mode: isEdit ? 'update' : 'publish',
      sectionName: 'Media Library (คลังสื่อดิจิทัล)',
      actionTitle: isEdit ? 'ยืนยันแก้ไขสื่อในคลังดิจิทัล' : 'ยืนยันเผยแพร่สื่อใหม่ขึ้นหน้าเว็บไซต์',
      itemTitle: workToSave.title,
      imageUrl: workToSave.imageUrl,
      summaryFields: [
        { label: 'หมวดหมู่', value: workToSave.category },
        { label: 'รูปแบบสื่อ', value: workToSave.mediaType || 'photo', mono: true },
        { label: 'ลิงก์ปลายทาง', value: workToSave.linkUrl, mono: true },
        { label: 'รายละเอียด', value: workToSave.description.slice(0, 120) },
      ],
      onConfirm: async () => {
        await saveSingleItemToFirestore('publishedWorks', workToSave);
        await triggerSave({ ...data, publishedWorks: updatedList }, { skipFirestoreSync: true, rethrow: true });
        setEditingWork(null);
      },
    });
  };

  const handleDeleteWork = (id: string) => {
    const target = data.publishedWorks.find((w) => w.id === id);
    const updated = data.publishedWorks.filter((w) => w.id !== id);
    playDigitalSound('blip');
    setPendingAdminAction({
      mode: 'delete',
      sectionName: 'Media Library (คลังสื่อดิจิทัล)',
      actionTitle: 'ยืนยันลบรายการสื่อออกจากคลังดิจิทัล',
      itemTitle: target?.title || id,
      imageUrl: target?.imageUrl,
      summaryFields: [
        { label: 'หมวดหมู่', value: target?.category || '-' },
        { label: 'รหัสเอกสาร', value: id, mono: true },
      ],
      onConfirm: async () => {
        await deleteItemFromFirestore('publishedWorks', id);
        setSelectedWorkIds((prev) => prev.filter((selectedId) => selectedId !== id));
        await triggerSave({ ...data, publishedWorks: updated }, { skipFirestoreSync: true, rethrow: true });
      },
    });
  };

  const toggleWorkSelection = (id: string) => {
    playDigitalSound('blip');
    setSelectedWorkIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleSelectAllWorks = () => {
    playDigitalSound('select');
    const targetIds = filteredSortedWorks.map((w) => w.id);
    if (targetIds.length === 0) return;
    const allVisibleSelected = targetIds.every((id) => selectedWorkIds.includes(id));
    if (allVisibleSelected) {
      const targetSet = new Set(targetIds);
      setSelectedWorkIds((prev) => prev.filter((id) => !targetSet.has(id)));
    } else {
      setSelectedWorkIds((prev) => Array.from(new Set([...prev, ...targetIds])));
    }
  };

  const handleToggleSelectMonthWorks = (monthItems: PublishedWork[]) => {
    playDigitalSound('select');
    const monthIds = monthItems.map((w) => w.id);
    if (monthIds.length === 0) return;
    const allMonthSelected = monthIds.every((id) => selectedWorkIds.includes(id));
    if (allMonthSelected) {
      const monthSet = new Set(monthIds);
      setSelectedWorkIds((prev) => prev.filter((id) => !monthSet.has(id)));
    } else {
      setSelectedWorkIds((prev) => Array.from(new Set([...prev, ...monthIds])));
    }
  };

  const handleBulkDeleteWorks = () => {
    if (selectedWorkIds.length === 0) return;
    const selectedSet = new Set(selectedWorkIds);
    const targets = data.publishedWorks.filter((w) => selectedSet.has(w.id));
    const updated = data.publishedWorks.filter((w) => !selectedSet.has(w.id));
    const previewTitles = targets
      .slice(0, 4)
      .map((w, i) => `${i + 1}. ${w.title}`)
      .join(' | ');
    const extraCount = targets.length > 4 ? ` (+อีก ${targets.length - 4} รายการ)` : '';

    playDigitalSound('blip');
    setPendingAdminAction({
      mode: 'delete',
      sectionName: 'Media Library (คลังสื่อดิจิทัล)',
      actionTitle: `ยืนยันลบรายการที่เลือกทั้งหมด ${targets.length} รายการ`,
      itemTitle: `รายการ Media Library ที่เลือกไว้ ${targets.length} รายการ`,
      imageUrl: targets[0]?.imageUrl,
      description:
        'เมื่อยืนยันแล้ว รายการทั้งหมดที่เลือกไว้จะถูกลบออกจากฐานข้อมูล Cloud Firestore และหน้าเว็บไซต์ทันทีโดยไม่กลับมาอีก',
      summaryFields: [
        { label: 'จำนวนที่จะลบ', value: `${targets.length} รายการ` },
        { label: 'รายการตัวอย่าง', value: `${previewTitles}${extraCount}` },
      ],
      confirmLabel: `ยืนยันลบถาวร (${targets.length} รายการ)`,
      onConfirm: async () => {
        await deleteMultipleItemsFromFirestore('publishedWorks', selectedWorkIds);
        setSelectedWorkIds([]);
        await triggerSave({ ...data, publishedWorks: updated }, { skipFirestoreSync: true, rethrow: true });
      },
    });
  };

  // Bureau Group Works Handlers (ผลงานตาม 4 กลุ่มงานของสำนักฯ)
  const handleUploadGroupWorkImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setIsUploadingGroupWorkImage(true);
    try {
      const dataUrl = await compressImageToDataUrl(file, 1100, 0.78);
      setEditingGroupWork((prev) => (prev ? { ...prev, imageUrl: dataUrl } : prev));
    } catch {
      alert('ไม่สามารถอัปโหลดรูปภาพได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setIsUploadingGroupWorkImage(false);
      e.target.value = '';
    }
  };

  const handleUploadGroupWorkGalleryImage = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = Array.from(e.target.files || []);
    if (files.length === 0) return;
    const currentGallery = editingGroupWork?.galleryImages || [];
    const remainingSlots = Math.max(0, 5 - currentGallery.length);
    if (remainingSlots === 0) {
      setSaveError('ภาพประกอบเพิ่มเติมรองรับสูงสุด 5 ภาพต่อ 1 ผลงาน');
      setTimeout(() => setSaveError(null), 4000);
      e.target.value = '';
      return;
    }

    setIsUploadingGalleryImage(true);
    try {
      const toProcess = files.slice(0, remainingSlots);
      const uploaded: string[] = [];
      for (const file of toProcess) {
        const dataUrl = await compressImageToDataUrl(file, 960, 0.72);
        uploaded.push(dataUrl);
      }
      setEditingGroupWork((prev) =>
        prev
          ? {
              ...prev,
              galleryImages: [...(prev.galleryImages || []), ...uploaded].slice(0, 5),
            }
          : prev
      );
    } catch {
      alert('ไม่สามารถอัปโหลดภาพประกอบได้ กรุณาลองใหม่อีกครั้ง');
    } finally {
      setIsUploadingGalleryImage(false);
      e.target.value = '';
    }
  };

  const handleSaveGroupWork = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingGroupWork || !editingGroupWork.title || !editingGroupWork.groupId) return;

    const currentList = data.groupWorks || [];
    const isEdit = Boolean(editingGroupWork.id);
    const existing = editingGroupWork.id
      ? currentList.find((item) => item.id === editingGroupWork.id)
      : undefined;

    const cleanMissions = Array.from(
      new Set((editingGroupWork.missionIndexes || []).filter((n) => Number.isInteger(n) && n >= 1))
    ).sort((a, b) => a - b);

    const cleanGallery = (editingGroupWork.galleryImages || [])
      .map((u) => u.trim())
      .filter(Boolean)
      .slice(0, 5);

    const itemToSave: GroupWorkItem = existing
      ? ({
          ...existing,
          ...editingGroupWork,
          missionIndexes: cleanMissions.length > 0 ? cleanMissions : undefined,
          galleryImages: cleanGallery.length > 0 ? cleanGallery : undefined,
          updatedAt: new Date().toISOString(),
        } as GroupWorkItem)
      : {
          id: `gw-${Date.now()}`,
          groupId: editingGroupWork.groupId,
          missionIndexes: cleanMissions.length > 0 ? cleanMissions : undefined,
          title: editingGroupWork.title.trim(),
          description: (editingGroupWork.description || '').trim(),
          imageUrl: editingGroupWork.imageUrl || '/src/assets/images/sai_press_photo_1791791796122.jpg',
          galleryImages: cleanGallery.length > 0 ? cleanGallery : undefined,
          workDate: editingGroupWork.workDate || new Date().toISOString().split('T')[0],
          linkUrl: editingGroupWork.linkUrl?.trim() || undefined,
          badge: editingGroupWork.badge?.trim() || undefined,
          mediaType: editingGroupWork.mediaType || 'photo',
          updatedAt: new Date().toISOString(),
        };

    const updatedList = isEdit
      ? currentList.map((w) => (w.id === itemToSave.id ? itemToSave : w))
      : [itemToSave, ...currentList];

    playDigitalSound('select');
    setPendingAdminAction({
      mode: isEdit ? 'update' : 'publish',
      sectionName: 'โครงสร้าง & ผลงานตามกลุ่มงาน',
      actionTitle: isEdit ? 'ยืนยันแก้ไขผลงานของกลุ่มงาน' : 'ยืนยันเพิ่มผลงานกลุ่มงานขึ้นหน้าเว็บไซต์',
      itemTitle: itemToSave.title,
      imageUrl: itemToSave.imageUrl,
      summaryFields: [
        { label: 'กลุ่มงาน', value: getBureauGroupLabel(itemToSave.groupId) },
        {
          label: 'ภารกิจที่เชื่อมโยง',
          value: cleanMissions.length > 0 ? cleanMissions.map((n) => `ข้อ ${n}`).join(', ') : 'ไม่ได้ระบุ',
        },
        { label: 'วันที่ผลงาน', value: itemToSave.workDate, mono: true },
        { label: 'ภาพประกอบเพิ่มเติม', value: `${cleanGallery.length} ภาพ` },
      ],
      onConfirm: async () => {
        await saveSingleItemToFirestore('groupWorks', itemToSave);
        await triggerSave({ ...data, groupWorks: updatedList }, { skipFirestoreSync: true, rethrow: true });
        setEditingGroupWork(null);
      },
    });
  };

  const handleDeleteGroupWork = (id: string) => {
    const currentList = data.groupWorks || [];
    const target = currentList.find((w) => w.id === id);
    const updated = currentList.filter((w) => w.id !== id);
    playDigitalSound('blip');
    setPendingAdminAction({
      mode: 'delete',
      sectionName: 'โครงสร้าง & ผลงานตามกลุ่มงาน',
      actionTitle: 'ยืนยันลบผลงานออกจากกลุ่มงาน',
      itemTitle: target?.title || id,
      imageUrl: target?.imageUrl,
      summaryFields: [
        { label: 'กลุ่มงาน', value: getBureauGroupLabel(target?.groupId) },
        { label: 'รหัสเอกสาร', value: id, mono: true },
      ],
      onConfirm: async () => {
        await deleteItemFromFirestore('groupWorks', id);
        setSelectedGroupWorkIds((prev) => prev.filter((sid) => sid !== id));
        await triggerSave({ ...data, groupWorks: updated }, { skipFirestoreSync: true, rethrow: true });
      },
    });
  };

  const toggleGroupWorkSelection = (id: string) => {
    playDigitalSound('blip');
    setSelectedGroupWorkIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleSelectAllGroupWorks = (visibleItems: GroupWorkItem[]) => {
    playDigitalSound('select');
    const visibleIds = visibleItems.map((w) => w.id);
    const allSelected = visibleIds.length > 0 && visibleIds.every((id) => selectedGroupWorkIds.includes(id));
    if (allSelected) {
      setSelectedGroupWorkIds((prev) => prev.filter((id) => !visibleIds.includes(id)));
    } else {
      setSelectedGroupWorkIds((prev) => Array.from(new Set([...prev, ...visibleIds])));
    }
  };

  const handleBulkDeleteGroupWorks = () => {
    if (selectedGroupWorkIds.length === 0) return;
    const currentList = data.groupWorks || [];
    const selectedSet = new Set(selectedGroupWorkIds);
    const targets = currentList.filter((w) => selectedSet.has(w.id));
    const updated = currentList.filter((w) => !selectedSet.has(w.id));
    playDigitalSound('blip');
    setPendingAdminAction({
      mode: 'delete',
      sectionName: 'โครงสร้าง & ผลงานตามกลุ่มงาน',
      actionTitle: `ยืนยันลบผลงานกลุ่มที่เลือกทั้งหมด ${targets.length} รายการ`,
      itemTitle: `ผลงานกลุ่มงาน ${targets.length} รายการ`,
      imageUrl: targets[0]?.imageUrl,
      summaryFields: [
        { label: 'จำนวนที่จะลบ', value: `${targets.length} รายการ` },
        {
          label: 'รายการตัวอย่าง',
          value: targets
            .slice(0, 3)
            .map((t, i) => `${i + 1}. ${t.title}`)
            .join(' | '),
        },
      ],
      confirmLabel: `ยืนยันลบถาวร (${targets.length} รายการ)`,
      onConfirm: async () => {
        await deleteMultipleItemsFromFirestore('groupWorks', selectedGroupWorkIds);
        setSelectedGroupWorkIds([]);
        await triggerSave({ ...data, groupWorks: updated }, { skipFirestoreSync: true, rethrow: true });
      },
    });
  };

  // Viral Clips Handlers (with Confirmation Modal + Atomic Firestore Operations)
  const handleSaveClip = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingClip || !editingClip.title) return;

    const isEdit = Boolean(editingClip.id);
    const existing = editingClip.id ? data.viralClips.find((c) => c.id === editingClip.id) : undefined;
    const clipToSave: ViralClip = existing
      ? ({ ...existing, ...editingClip, updatedAt: new Date().toISOString() } as ViralClip)
      : {
          id: `clip-${Date.now()}`,
          title: editingClip.title || '',
          creator: editingClip.creator || 'PR - SAI Thailand',
          views: editingClip.views || '10K',
          duration: editingClip.duration || '01:00',
          thumbnail: editingClip.thumbnail || '/src/assets/images/sai_public_campaign_1791689820118.jpg',
          linkUrl: editingClip.linkUrl || 'https://youtube.com',
          highlight: editingClip.highlight || 'คลิปประชาสัมพันธ์น่าสนใจ',
          mediaType: editingClip.mediaType || 'video',
          bureauGroup: editingClip.bureauGroup,
          missionIndexes:
            editingClip.bureauGroup && editingClip.missionIndexes?.length
              ? editingClip.missionIndexes
              : undefined,
          updatedAt: new Date().toISOString(),
        };

    const updatedList = isEdit
      ? data.viralClips.map((c) => (c.id === clipToSave.id ? clipToSave : c))
      : [...data.viralClips, clipToSave];

    playDigitalSound('select');
    setPendingAdminAction({
      mode: isEdit ? 'update' : 'publish',
      sectionName: 'คลิปไวรัล (Viral Clips)',
      actionTitle: isEdit ? 'ยืนยันแก้ไขคลิปไวรัล' : 'ยืนยันเผยแพร่คลิปไวรัลใหม่ขึ้นหน้าเว็บไซต์',
      itemTitle: clipToSave.title,
      imageUrl: clipToSave.thumbnail,
      summaryFields: [
        { label: 'ผู้จัดทำ', value: clipToSave.creator },
        { label: 'ความยาว', value: clipToSave.duration, mono: true },
        { label: 'ลิงก์วิดีโอ', value: clipToSave.linkUrl, mono: true },
      ],
      onConfirm: async () => {
        await saveSingleItemToFirestore('viralClips', clipToSave);
        await triggerSave({ ...data, viralClips: updatedList }, { skipFirestoreSync: true, rethrow: true });
        setEditingClip(null);
      },
    });
  };

  const handleDeleteClip = (id: string) => {
    const target = data.viralClips.find((c) => c.id === id);
    const updated = data.viralClips.filter((c) => c.id !== id);
    playDigitalSound('blip');
    setPendingAdminAction({
      mode: 'delete',
      sectionName: 'คลิปไวรัล (Viral Clips)',
      actionTitle: 'ยืนยันลบคลิปไวรัลออกจากหน้าเว็บไซต์',
      itemTitle: target?.title || id,
      imageUrl: target?.thumbnail,
      summaryFields: [
        { label: 'ผู้จัดทำ', value: target?.creator || '-' },
        { label: 'รหัสเอกสาร', value: id, mono: true },
      ],
      onConfirm: async () => {
        await deleteItemFromFirestore('viralClips', id);
        await triggerSave({ ...data, viralClips: updated }, { skipFirestoreSync: true, rethrow: true });
      },
    });
  };

  // Incident Timeline Handlers (with Confirmation Modal + Atomic Firestore Operations)
  const handleMoveMilestone = (idx: number, direction: 'up' | 'down') => {
    const targetIdx = direction === 'up' ? idx - 1 : idx + 1;
    if (targetIdx < 0 || targetIdx >= data.incidentTimeline.length) return;
    const moved = data.incidentTimeline[idx];
    const updated = [...data.incidentTimeline];
    updated.splice(idx, 1);
    updated.splice(targetIdx, 0, moved);

    playDigitalSound('select');
    setPendingAdminAction({
      mode: 'update',
      sectionName: 'Timeline เหตุการณ์อาคาร สตง.',
      actionTitle: 'ยืนยันเปลี่ยนลำดับโหนด Timeline',
      itemTitle: moved.title,
      summaryFields: [
        { label: 'ช่วงเหตุการณ์', value: moved.date },
        { label: 'ตำแหน่งใหม่', value: `ลำดับที่ ${idx + 1} → ลำดับที่ ${targetIdx + 1}` },
      ],
      onConfirm: async () => {
        await Promise.all([
          saveSingleItemToFirestore('incidentTimeline', updated[idx]),
          saveSingleItemToFirestore('incidentTimeline', updated[targetIdx]),
        ]);
        await triggerSave(
          { ...data, incidentTimeline: updated },
          { skipFirestoreSync: true, rethrow: true }
        );
      },
    });
  };

  const handleSaveMilestone = (e: React.FormEvent) => {
    e.preventDefault();
    if (!editingMilestone || !editingMilestone.title) return;

    const isEdit = Boolean(editingMilestone.id);
    const existing = editingMilestone.id
      ? data.incidentTimeline.find((m) => m.id === editingMilestone.id)
      : undefined;
    const milestoneToSave: IncidentMilestone = existing
      ? ({ ...existing, ...editingMilestone, updatedAt: new Date().toISOString() } as IncidentMilestone)
      : {
          id: `tl-${Date.now()}`,
          date: editingMilestone.date || 'ปัจจุบัน',
          time: editingMilestone.time || 'ล่าสุด',
          phase: editingMilestone.phase || 'รายงานสถานการณ์',
          title: editingMilestone.title || '',
          description: editingMilestone.description || '',
          status: editingMilestone.status || 'ดำเนินการ',
          imageUrl: editingMilestone.imageUrl || '/src/assets/images/sai_building_inspection_1791689807795.jpg',
          technicalDetails: editingMilestone.technicalDetails || 'ตรวจสอบมาตรฐานความปลอดภัย',
          shortTitle: editingMilestone.shortTitle || '',
          fullStatement: editingMilestone.fullStatement || '',
          mediaType: editingMilestone.mediaType || 'photo',
          videoUrl: editingMilestone.videoUrl || '',
          referenceTitle: editingMilestone.referenceTitle || '',
          referenceUrl: editingMilestone.referenceUrl || '',
          colorAccent: editingMilestone.colorAccent || 'orange',
          icon: editingMilestone.icon || 'lightbulb',
          updatedAt: new Date().toISOString(),
        };

    const updatedList = isEdit
      ? data.incidentTimeline.map((m) => (m.id === milestoneToSave.id ? milestoneToSave : m))
      : [...data.incidentTimeline, milestoneToSave];

    playDigitalSound('select');
    setPendingAdminAction({
      mode: isEdit ? 'update' : 'publish',
      sectionName: 'Timeline เหตุการณ์อาคาร สตง.',
      actionTitle: isEdit ? 'ยืนยันแก้ไขข้อมูลเหตุการณ์ Timeline' : 'ยืนยันเผยแพร่ช่วงเหตุการณ์ Timeline ใหม่',
      itemTitle: milestoneToSave.title,
      imageUrl: milestoneToSave.imageUrl,
      summaryFields: [
        { label: 'วันที่ / เวลา', value: `${milestoneToSave.date} ${milestoneToSave.time}` },
        { label: 'ขั้นตอน / สถานะ', value: `${milestoneToSave.phase} · ${milestoneToSave.status}` },
        { label: 'สรุปย่อ', value: milestoneToSave.description.slice(0, 120) },
      ],
      onConfirm: async () => {
        await saveSingleItemToFirestore('incidentTimeline', milestoneToSave);
        await triggerSave({ ...data, incidentTimeline: updatedList }, { skipFirestoreSync: true, rethrow: true });
        setEditingMilestone(null);
      },
    });
  };

  const handleDeleteMilestone = (id: string) => {
    const target = data.incidentTimeline.find((m) => m.id === id);
    const updated = data.incidentTimeline.filter((m) => m.id !== id);
    playDigitalSound('blip');
    setPendingAdminAction({
      mode: 'delete',
      sectionName: 'Timeline เหตุการณ์อาคาร สตง.',
      actionTitle: 'ยืนยันลบโหนดเหตุการณ์ออกจาก Timeline',
      itemTitle: target?.title || id,
      imageUrl: target?.imageUrl,
      summaryFields: [
        { label: 'วันที่', value: target?.date || '-' },
        { label: 'รหัสเอกสาร', value: id, mono: true },
      ],
      onConfirm: async () => {
        await deleteItemFromFirestore('incidentTimeline', id);
        await triggerSave({ ...data, incidentTimeline: updated }, { skipFirestoreSync: true, rethrow: true });
      },
    });
  };

  // File Upload simulation for Multimodal Parsing
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setMultimodalNotice(`กำลังประมวลผลไฟล์มัลติโมดอล: ${file.name}...`);
    setTimeout(() => {
      setMultimodalNotice(`สกัดข้อมูลจาก ${file.name} เรียบร้อยแล้ว! นำเข้าสู่แบบฟอร์มคลังความรู้`);
      setEditingKb({
        title: `สรุปเอกสาร: ${file.name.replace(/\.[^/.]+$/, '')}`,
        category: 'เอกสาร/อินโฟกราฟิกนำเข้า',
        content: `เนื้อหาและข้อเท็จจริงที่สกัดจากไฟล์ ${file.name} โดยระบบ Multimodal AI: ข้อมูลได้รับการตรวจสอบและจัดเข้าหมวดหมู่สำหรับใช้ตอบคำถามผู้ใช้ผ่าน AI Chatbot อัตโนมัติ`,
        sourceType: file.type.includes('image') ? 'infographic' : 'pdf_summary',
      });
    }, 900);
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-5 dialog-backdrop">
      <div className="relative w-full max-w-6xl h-[92vh] bg-[var(--surface-bg)] border border-[var(--border-default)] rounded-[12px] flex flex-col overflow-hidden text-[var(--text-body)]">
        {/* Header - Dense & Clean */}
        <div className="flex items-center justify-between gap-3 px-4 sm:px-6 h-14 shrink-0 border-b border-[var(--border-default)] bg-[var(--surface-bg)]">
          <div className="flex items-center gap-2.5 min-w-0">
            <div className="w-7 h-7 rounded-[4px] bg-[var(--surface-alt)] border border-[var(--border-default)] flex items-center justify-center text-[var(--text-heading)] shrink-0">
              <Layers className="w-4 h-4" strokeWidth={1.6} />
            </div>
            <h2 className="text-[15px] font-medium text-[var(--text-heading)] flex items-center gap-2 truncate">
              <span className="truncate">ระบบบริหารจัดการข้อมูล PR - SAI Thailand</span>
              <span className="text-[13px] px-1.5 py-0.5 rounded-[4px] border border-[var(--border-default)] bg-[var(--surface-alt)] text-[var(--text-secondary)] font-normal shrink-0">
                ADMIN
              </span>
            </h2>
          </div>

          <div className="flex items-center gap-2 shrink-0">
            {saveError && (
              <span className="hidden sm:inline-flex items-center gap-1.5 text-[13px] text-[#DC2626] px-2.5 py-1 rounded-[4px] border border-[var(--border-default)] bg-[var(--surface-alt)]">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                <span className="max-w-[220px] truncate" title={saveError}>{saveError}</span>
              </span>
            )}
            {saveSuccess && (
              <span className="inline-flex items-center gap-1.5 text-[13px] text-[#16A34A] font-medium">
                <CheckCircle className="w-3.5 h-3.5" />
                บันทึกแล้ว
              </span>
            )}
            <button
              onClick={onLogout}
              className="btn-secondary !h-9 !px-3 !text-[13px] !text-[#DC2626]"
            >
              ออกจากระบบ
            </button>
            <button
              onClick={onClose}
              aria-label="ปิดหน้าต่างจัดการ"
              className="w-9 h-9 rounded-full inline-flex items-center justify-center text-[var(--text-secondary)] hover:text-[var(--text-heading)] hover:bg-[var(--surface-alt)] transition-colors"
            >
              <X className="w-5 h-5" strokeWidth={1.6} />
            </button>
          </div>
        </div>

        {/* Tab Navigation - Underline style */}
        <div className="flex items-center gap-5 px-4 sm:px-6 border-b border-[var(--border-default)] bg-[var(--surface-bg)] overflow-x-auto select-none shrink-0">
          <button
            onClick={() => {
              playDigitalSound('select');
              setActiveTab('summaries');
            }}
            className={`relative flex items-center gap-1.5 h-11 text-[13px] whitespace-nowrap shrink-0 transition-colors border-b-2 -mb-[1px] ${
              activeTab === 'summaries'
                ? 'border-[var(--accent-blue)] text-[var(--text-heading)] font-medium'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-heading)]'
            }`}
          >
            <BarChart3 className="w-4 h-4" strokeWidth={1.6} />
            <span>Overview</span>
          </button>
          <button
            onClick={() => {
              playDigitalSound('select');
              setActiveTab('chatbot');
            }}
            className={`relative flex items-center gap-1.5 h-11 text-[13px] whitespace-nowrap shrink-0 transition-colors border-b-2 -mb-[1px] ${
              activeTab === 'chatbot'
                ? 'border-[var(--accent-blue)] text-[var(--text-heading)] font-medium'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-heading)]'
            }`}
          >
            <Bot className="w-4 h-4" strokeWidth={1.6} />
            <span>AI Chatbot</span>
            <span className="inline-flex items-center gap-1 text-[13px] text-[var(--text-secondary)]">
              <span
                className={`w-1.5 h-1.5 rounded-full ${
                  chatbotSettings.enabled ? 'bg-[#16A34A]' : 'bg-[#DC2626]'
                }`}
              />
              {chatbotSettings.enabled ? 'เปิด' : 'ปิด'}
            </span>
          </button>
          <button
            onClick={() => {
              playDigitalSound('select');
              setActiveTab('ticker');
            }}
            className={`relative flex items-center gap-1.5 h-11 text-[13px] whitespace-nowrap shrink-0 transition-colors border-b-2 -mb-[1px] ${
              activeTab === 'ticker'
                ? 'border-[var(--accent-blue)] text-[var(--text-heading)] font-medium'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-heading)]'
            }`}
          >
            <BeaconRippleDot color="#D97706" size="sm" />
            <span>แถบประกาศวิ่ง Ticker</span>
            <span className="text-[13px] text-[var(--text-secondary)]">
              ({tickerSettings.enabled ? `${tickerSettings.messages.filter((m) => m.active).length} ข้อความ` : 'ปิด'})
            </span>
          </button>
          <button
            onClick={() => {
              playDigitalSound('select');
              setActiveTab('stories');
            }}
            className={`relative flex items-center gap-1.5 h-11 text-[13px] whitespace-nowrap shrink-0 transition-colors border-b-2 -mb-[1px] ${
              activeTab === 'stories'
                ? 'border-[var(--accent-blue)] text-[var(--text-heading)] font-medium'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-heading)]'
            }`}
          >
            <Radio className="w-4 h-4" strokeWidth={1.6} />
            <span>Highlight ({storiesList.length}/10)</span>
          </button>
          <button
            onClick={() => setActiveTab('kb')}
            className={`relative flex items-center gap-1.5 h-11 text-[13px] whitespace-nowrap shrink-0 transition-colors border-b-2 -mb-[1px] ${
              activeTab === 'kb'
                ? 'border-[var(--accent-blue)] text-[var(--text-heading)] font-medium'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-heading)]'
            }`}
          >
            <BookOpen className="w-4 h-4" strokeWidth={1.6} />
            <span>AI Training Data ({data.knowledgeBase.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('works')}
            className={`relative flex items-center gap-1.5 h-11 text-[13px] whitespace-nowrap shrink-0 transition-colors border-b-2 -mb-[1px] ${
              activeTab === 'works'
                ? 'border-[var(--accent-blue)] text-[var(--text-heading)] font-medium'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-heading)]'
            }`}
          >
            <Film className="w-4 h-4" strokeWidth={1.6} />
            <span>Media Library ({data.publishedWorks.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('groupWorks')}
            className={`relative flex items-center gap-1.5 h-11 text-[13px] whitespace-nowrap shrink-0 transition-colors border-b-2 -mb-[1px] ${
              activeTab === 'groupWorks'
                ? 'border-[var(--accent-blue)] text-[var(--text-heading)] font-medium'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-heading)]'
            }`}
          >
            <Network className="w-4 h-4" strokeWidth={1.6} />
            <span>ผลงานกลุ่มงาน ({(data.groupWorks || []).length})</span>
          </button>
          <button
            onClick={() => setActiveTab('clips')}
            className={`relative flex items-center gap-1.5 h-11 text-[13px] whitespace-nowrap shrink-0 transition-colors border-b-2 -mb-[1px] ${
              activeTab === 'clips'
                ? 'border-[var(--accent-blue)] text-[var(--text-heading)] font-medium'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-heading)]'
            }`}
          >
            <Film className="w-4 h-4" strokeWidth={1.6} />
            <span>คลิปวิดีโอ ({data.viralClips.length})</span>
          </button>
          <button
            onClick={() => setActiveTab('timeline')}
            className={`relative flex items-center gap-1.5 h-11 text-[13px] whitespace-nowrap shrink-0 transition-colors border-b-2 -mb-[1px] ${
              activeTab === 'timeline'
                ? 'border-[var(--accent-blue)] text-[var(--text-heading)] font-medium'
                : 'border-transparent text-[var(--text-secondary)] hover:text-[var(--text-heading)]'
            }`}
          >
            <Clock className="w-4 h-4" strokeWidth={1.6} />
            <span>ไทม์ไลน์อาคาร สตง. ({data.incidentTimeline.length})</span>
          </button>
        </div>

        {/* Content Body */}
        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-[var(--surface-bg)]">
          {/* TAB: EXECUTIVE SUMMARIES & ANALYTICS DASHBOARD */}
          {activeTab === 'summaries' && (
            <div className="space-y-6 text-left animate-fadeIn">
              {/* Export Toast Notice */}
              {exportNotice && (
                <div className="flex items-center gap-2 p-3 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] text-[#15803D] dark:text-[#4ADE80] text-xs animate-fadeIn">
                  <CheckCircle className="w-4 h-4 text-[#15803D] dark:text-[#4ADE80] shrink-0" />
                  <span className="font-semibold">{exportNotice}</span>
                </div>
              )}

              {/* Dashboard Header Bar */}
              <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4 p-5 rounded-[8px] bg-[var(--surface-bg)] border border-[var(--border-default)]">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <div className="w-8 h-8 rounded-[8px] bg-[var(--accent-blue)]/20 border border-[var(--border-default)] flex items-center justify-center text-white">
                      <BarChart3 className="w-4 h-4" />
                    </div>
                    <h3 className="text-base sm:text-lg font-medium text-[var(--text-heading)] flex items-center gap-2">
                      <span>แดชบอร์ดสรุปภาพรวมและสถิติ (Executive Summaries)</span>
                    </h3>
                  </div>
                  <p className="text-xs text-[var(--text-body)]">
                    รายงานความเคลื่อนไหวผู้เข้าชม (Visitors Traffic), สถิติการแชร์ข่าวสาร (News Shares), คลังสื่อดิจิทัล และสถานะระบบ 24 ชม.
                  </p>
                </div>

                <div className="flex flex-wrap items-center gap-2.5">
                  {/* Period Filter Buttons */}
                  <div className="flex items-center bg-[var(--surface-alt)] border border-[var(--border-default)] p-1 rounded-[8px]">
                    <button
                      onClick={() => {
                        playDigitalSound('blip');
                        setTimeframe('today');
                      }}
                      className={`px-2.5 py-1 rounded-[4px] text-xs font-medium transition-all ${
                        timeframe === 'today'
                          ? 'bg-[var(--accent-blue)] text-white font-medium'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-heading)]'
                      } `}
                    >
                      วันนี้
                    </button>
                    <button
                      onClick={() => {
                        playDigitalSound('blip');
                        setTimeframe('7days');
                      }}
                      className={`px-2.5 py-1 rounded-[4px] text-xs font-medium transition-all ${
                        timeframe === '7days'
                          ? 'bg-[var(--accent-blue)] text-white font-medium'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-heading)]'
                      } `}
                    >
                      7 วันล่าสุด
                    </button>
                    <button
                      onClick={() => {
                        playDigitalSound('blip');
                        setTimeframe('30days');
                      }}
                      className={`px-2.5 py-1 rounded-[4px] text-xs font-medium transition-all ${
                        timeframe === '30days'
                          ? 'bg-[var(--accent-blue)] text-white font-medium'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-heading)]'
                      } `}
                    >
                      30 วัน
                    </button>
                    <button
                      onClick={() => {
                        playDigitalSound('blip');
                        setTimeframe('all');
                      }}
                      className={`px-2.5 py-1 rounded-[4px] text-xs font-medium transition-all ${
                        timeframe === 'all'
                          ? 'bg-[var(--accent-blue)] text-white font-medium'
                          : 'text-[var(--text-secondary)] hover:text-[var(--text-heading)]'
                      } `}
                    >
                      ทั้งหมด
                    </button>
                  </div>

                  {/* Refresh Button */}
                  <button
                    onClick={handleRefreshAnalytics}
                    disabled={isRefreshingStats}
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-[8px] bg-[var(--surface-alt)] hover:bg-[var(--accent-blue-hover)]/20 text-[var(--accent-blue)] border border-[var(--border-default)] text-xs font-medium transition-colors"
                    title="รีเฟรชข้อมูลสถิติ"
                  >
                    <RefreshCw
                      className={`w-3.5 h-3.5 ${isRefreshingStats ? 'animate-spin text-[var(--accent-blue)]' : ''} `}
                    />
                    <span>รีเฟรช</span>
                  </button>

                  {/* Export CSV Button */}
                  <button
                    onClick={handleExportReport}
                    className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-[8px] bg-[#16A34A] hover:bg-[#15803D] text-white font-medium text-xs transition-all active:scale-95"
                    title="ส่งออกรายงานเป็นไฟล์ CSV"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>ส่งออกรายงาน CSV</span>
                  </button>
                </div>
              </div>

              {/* 4 Core KPI Summary Cards */}
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
                {/* 1. Total Visitors */}
                <div className="p-4 rounded-[8px] bg-[var(--surface-bg)] border border-[var(--border-default)] space-y-2 relative overflow-hidden group">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--text-body)]">
                      ผู้เข้าชมเว็บไซต์รวม
                    </span>
                    <div className="w-8 h-8 rounded-[8px] bg-[var(--accent-blue)]/20 text-white flex items-center justify-center">
                      <Users className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-semibold text-[var(--text-heading)] font-mono tracking-tight">
                      {analyticsData.totalVisitors.toLocaleString()}
                    </span>
                    <span className="text-xs text-[#15803D] dark:text-[#4ADE80] font-semibold flex items-center gap-0.5">
                      <TrendingUp className="w-3 h-3" />
                      +{analyticsData.visitorGrowthPct}%
                    </span>
                  </div>
                  <div className="pt-2 border-t border-[var(--border-default)] flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                    <span>วันนี้: +{analyticsData.todayVisitors.toLocaleString()} ครั้ง</span>
                    <span className="text-[var(--accent-blue)]/80 font-mono">
                      เฉลี่ย {analyticsData.avgEngagementTime}
                    </span>
                  </div>
                </div>

                {/* 2. Total Shares */}
                <div className="p-4 rounded-[8px] bg-[var(--surface-bg)] border border-[var(--border-default)] space-y-2 relative overflow-hidden group">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--text-body)]">
                      ยอดการแชร์ข่าวสารรวม
                    </span>
                    <div className="w-8 h-8 rounded-[8px] bg-[var(--surface-alt)] text-[#15803D] dark:text-[#4ADE80] flex items-center justify-center">
                      <Share2 className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-semibold text-[var(--text-heading)] font-mono tracking-tight">
                      {analyticsData.totalShares.toLocaleString()}
                    </span>
                    <span className="text-xs text-[#15803D] dark:text-[#4ADE80] font-semibold flex items-center gap-0.5">
                      <TrendingUp className="w-3 h-3" />
                      +{analyticsData.shareGrowthPct}%
                    </span>
                  </div>
                  <div className="pt-2 border-t border-[var(--border-default)] flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                    <span>วันนี้: +{analyticsData.todayShares.toLocaleString()} ครั้ง</span>
                    <span className="text-[#15803D] dark:text-[#4ADE80]/80 font-mono">LINE สูงสุด 45%</span>
                  </div>
                </div>

                {/* 3. Total Content Items in System */}
                <div className="p-4 rounded-[8px] bg-[var(--surface-bg)] border border-[var(--border-default)] space-y-2 relative overflow-hidden group">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--text-body)]">
                      คลังข้อมูลและสื่อทั้งหมด
                    </span>
                    <div className="w-8 h-8 rounded-[8px] bg-[var(--accent-blue)]/20 text-white flex items-center justify-center">
                      <Layers className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="flex items-baseline gap-2">
                    <span className="text-2xl font-semibold text-[var(--text-heading)] font-mono tracking-tight">
                      {storiesList.length +
                        data.knowledgeBase.length +
                        data.publishedWorks.length +
                        data.viralClips.length +
                        data.incidentTimeline.length}
                    </span>
                    <span className="text-[11px] text-[#B45309] dark:text-[#FBBF24] font-medium">รายการในระบบ</span>
                  </div>
                  <div className="pt-2 border-t border-[var(--border-default)] flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                    <span>
                      Hero: {storiesList.length} · สื่อ: {data.publishedWorks.length}
                    </span>
                    <span className="text-[#B45309] dark:text-[#FBBF24]/80">คลิป: {data.viralClips.length}</span>
                  </div>
                </div>

                {/* 4. Cloud & AI System Status */}
                <div className="p-4 rounded-[8px] bg-[var(--surface-bg)] border border-[var(--border-default)] space-y-2 relative overflow-hidden group">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[var(--text-body)]">
                      Cloud Firestore & AI สตง.
                    </span>
                    <div className="w-8 h-8 rounded-[8px] bg-[var(--surface-alt)] text-[var(--accent-blue)] flex items-center justify-center">
                      <Database className="w-4 h-4" />
                    </div>
                  </div>
                  <div className="flex items-center justify-between">
                    <div>
                      <div className="flex items-center gap-1.5">
                        <span className="w-2 h-2 rounded-full bg-[#16A34A]" />
                        <span className="text-xs font-medium text-[var(--text-heading)]">
                          คลาวด์ออนไลน์ 24 ชม.
                        </span>
                      </div>
                      <span className="text-xs text-[var(--text-secondary)] font-mono block mt-0.5">
                        AI Grounding: {data.knowledgeBase.length} หมวดความรู้
                      </span>
                    </div>
                    <span className="px-2 py-0.5 rounded-full bg-[var(--surface-alt)] text-[#15803D] dark:text-[#4ADE80] text-xs font-mono border border-[var(--border-default)]">
                      ONLINE
                    </span>
                  </div>
                  <div className="pt-2 border-t border-[var(--border-default)] flex items-center justify-between text-[11px] text-[var(--text-secondary)]">
                    <span className="text-[#15803D] dark:text-[#4ADE80] flex items-center gap-1">
                      <CheckCircle2 className="w-3 h-3" />
                      ความปลอดภัย 24/7
                    </span>
                    <button
                      onClick={() => setActiveTab('chatbot')}
                      className="text-[var(--accent-blue)] hover:underline text-[11px]"
                    >
                      ตั้งค่า AI →
                    </button>
                  </div>
                </div>
              </div>

              {/* Two Column Section: Traffic Chart & Share Distribution */}
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
                {/* Left 7 Cols: 7-Day Traffic & Share Interactive Chart */}
                <div className="lg:col-span-7 p-5 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] space-y-4">
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--border-default)] pb-3">
                    <div>
                      <h4 className="text-sm font-medium text-[var(--text-heading)] flex items-center gap-2">
                        <Activity className="w-4 h-4 text-[var(--accent-blue)]" />
                        <span>แนวโน้มผู้เข้าชมและการแชร์ 7 วันล่าสุด (Traffic & Shares)</span>
                      </h4>
                      <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                        เปรียบเทียบสถิติผู้เข้าชมรายวัน (สีฟ้า) กับยอดการแชร์ข่าวสาร (สีเขียว)
                      </p>
                    </div>

                    {/* Legend */}
                    <div className="flex items-center gap-3 text-[11px]">
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded bg-[var(--accent-blue)]" />
                        <span className="text-[var(--text-body)]">ผู้เข้าชม (Visitors)</span>
                      </div>
                      <div className="flex items-center gap-1.5">
                        <span className="w-2.5 h-2.5 rounded bg-[#16A34A]" />
                        <span className="text-[var(--text-body)]">การแชร์ (Shares)</span>
                      </div>
                    </div>
                  </div>

                  {/* SVG Multi-Bar Visualization */}
                  <div className="space-y-3 pt-2">
                    <div className="grid grid-cols-7 gap-2 items-end h-44 px-2 pt-6 pb-2 bg-[var(--surface-alt)] rounded-[8px] border border-[var(--border-default)]">
                      {analyticsData.dailyTrends.map((d, i) => {
                        const maxVal = 3200;
                        const visHeightPct = Math.min(100, Math.round((d.visitors / maxVal) * 100));
                        const shareHeightPct = Math.min(100, Math.round(((d.shares * 3.5) / maxVal) * 100));

                        return (
                          <div
                            key={i}
                            className="flex flex-col items-center justify-end h-full group relative cursor-pointer"
                          >
                            {/* Hover Tooltip */}
                            <div className="absolute -top-10 left-1/2 -translate-x-1/2 hidden group-hover:flex flex-col items-center bg-[#040e2b] border border-[var(--border-default)] px-2 py-1 rounded text-xs z-30 whitespace-nowrap pointer-events-none">
                              <span className="text-[var(--text-heading)] font-medium">{d.label}</span>
                              <span className="text-[var(--accent-blue)]">ผู้เข้าชม: {d.visitors.toLocaleString()}</span>
                              <span className="text-[#15803D] dark:text-[#4ADE80]">แชร์: {d.shares.toLocaleString()}</span>
                            </div>

                            {/* Dual Bars Container */}
                            <div className="w-full flex items-end justify-center gap-1 h-32">
                              {/* Visitor Bar */}
                              <div
                                style={{ height: `${visHeightPct}%` }}
                                className="w-2.5 sm:w-3.5 bg-[var(--accent-blue)] rounded-t transition-all group-hover:brightness-125"
                              />
                              {/* Share Bar */}
                              <div
                                style={{ height: `${shareHeightPct}%` }}
                                className="w-2.5 sm:w-3.5 bg-[#16A34A] hover:bg-[#15803D] rounded-t transition-all group-hover:brightness-125"
                              />
                            </div>

                            {/* Date Label */}
                            <span className="text-xs text-[var(--text-secondary)] font-mono mt-2 truncate w-full text-center">
                              {d.label}
                            </span>
                          </div>
                        );
                      })}
                    </div>

                    <div className="grid grid-cols-3 gap-2 pt-2 text-center text-xs">
                      <div className="p-2 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)]">
                        <span className="text-xs text-[var(--text-secondary)] block">อัตราการมีส่วนร่วม</span>
                        <span className="text-sm font-medium text-[var(--text-heading)] font-mono">78.4%</span>
                      </div>
                      <div className="p-2 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)]">
                        <span className="text-xs text-[var(--text-secondary)] block">ระยะเวลาในเว็บเฉลี่ย</span>
                        <span className="text-sm font-medium text-[var(--accent-blue)] font-mono">
                          {analyticsData.avgEngagementTime}
                        </span>
                      </div>
                      <div className="p-2 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)]">
                        <span className="text-xs text-[var(--text-secondary)] block">Bounce Rate</span>
                        <span className="text-sm font-medium text-[var(--text-body)] font-mono">
                          {analyticsData.bounceRatePct}%
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Right 5 Cols: Share Platform Distribution & Devices */}
                <div className="lg:col-span-5 p-5 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] space-y-4">
                  <div className="border-b border-[var(--border-default)] pb-3">
                    <h4 className="text-sm font-medium text-[var(--text-heading)] flex items-center gap-2">
                      <PieChart className="w-4 h-4 text-[#15803D] dark:text-[#4ADE80]" />
                      <span>สัดส่วนช่องทางการแชร์ข่าว (Share Distribution)</span>
                    </h4>
                    <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                      แยกตามแอปพลิเคชันที่ประชาชนส่งต่อข้อมูล
                    </p>
                  </div>

                  {/* Channel Bars */}
                  <div className="space-y-3">
                    {/* LINE */}
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-semibold text-[#15803D] dark:text-[#4ADE80] flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-[#06c755]" />
                          LINE Official & Groups
                        </span>
                        <span className="font-mono text-[var(--text-heading)]">
                          {analyticsData.platformShares.line.toLocaleString()} ครั้ง (
                          {Math.round((analyticsData.platformShares.line / analyticsData.totalShares) * 100)}%)
                        </span>
                      </div>
                      <div className="w-full h-2 bg-[var(--surface-alt)] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#06c755] rounded-full"
                          style={{
                            width: `${Math.round((analyticsData.platformShares.line / analyticsData.totalShares) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>

                    {/* Facebook */}
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-semibold text-[var(--accent-blue)] flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-[#1877f2]" />
                          Facebook News Feed
                        </span>
                        <span className="font-mono text-[var(--text-heading)]">
                          {analyticsData.platformShares.facebook.toLocaleString()} ครั้ง (
                          {Math.round((analyticsData.platformShares.facebook / analyticsData.totalShares) * 100)}%)
                        </span>
                      </div>
                      <div className="w-full h-2 bg-[var(--surface-alt)] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[#1877f2] rounded-full"
                          style={{
                            width: `${Math.round((analyticsData.platformShares.facebook / analyticsData.totalShares) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>

                    {/* X (Twitter) */}
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-semibold text-[var(--text-body)] flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-slate-400" />
                          X (Twitter)
                        </span>
                        <span className="font-mono text-[var(--text-heading)]">
                          {analyticsData.platformShares.twitter.toLocaleString()} ครั้ง (
                          {Math.round((analyticsData.platformShares.twitter / analyticsData.totalShares) * 100)}%)
                        </span>
                      </div>
                      <div className="w-full h-2 bg-[var(--surface-alt)] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-slate-400 rounded-full"
                          style={{
                            width: `${Math.round((analyticsData.platformShares.twitter / analyticsData.totalShares) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>

                    {/* Copy Link */}
                    <div>
                      <div className="flex justify-between text-xs mb-1">
                        <span className="font-semibold text-[var(--accent-blue)] flex items-center gap-1.5">
                          <span className="w-2 h-2 rounded-full bg-[var(--accent-blue)]" />
                          คัดลอกลิงก์ตรง (Direct Link)
                        </span>
                        <span className="font-mono text-[var(--text-heading)]">
                          {analyticsData.platformShares.copy_link.toLocaleString()} ครั้ง (
                          {Math.round((analyticsData.platformShares.copy_link / analyticsData.totalShares) * 100)}%)
                        </span>
                      </div>
                      <div className="w-full h-2 bg-[var(--surface-alt)] rounded-full overflow-hidden">
                        <div
                          className="h-full bg-[var(--accent-blue)] rounded-full"
                          style={{
                            width: `${Math.round((analyticsData.platformShares.copy_link / analyticsData.totalShares) * 100)}%`,
                          }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Device breakdown & Peak hours */}
                  <div className="pt-3 border-t border-[var(--border-default)] space-y-2">
                    <span className="text-[11px] font-semibold text-[var(--text-body)] block">
                      อุปกรณ์ที่ประชาชนเข้าใช้งาน (Device Types):
                    </span>
                    <div className="grid grid-cols-3 gap-2 text-center text-xs">
                      <div className="p-2 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)]">
                        <Smartphone className="w-3.5 h-3.5 text-[var(--accent-blue)] mx-auto mb-0.5" />
                        <span className="text-xs text-[var(--text-secondary)] block">สมาร์ตโฟน</span>
                        <span className="font-medium text-[var(--text-heading)] font-mono">
                          {analyticsData.deviceBreakdown.mobile}%
                        </span>
                      </div>
                      <div className="p-2 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)]">
                        <Laptop className="w-3.5 h-3.5 text-[var(--accent-blue)] mx-auto mb-0.5" />
                        <span className="text-xs text-[var(--text-secondary)] block">คอมพิวเตอร์</span>
                        <span className="font-medium text-[var(--text-heading)] font-mono">
                          {analyticsData.deviceBreakdown.desktop}%
                        </span>
                      </div>
                      <div className="p-2 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)]">
                        <Globe className="w-3.5 h-3.5 text-[#B45309] dark:text-[#FBBF24] mx-auto mb-0.5" />
                        <span className="text-xs text-[var(--text-secondary)] block">แท็บเล็ต</span>
                        <span className="font-medium text-[var(--text-heading)] font-mono">
                          {analyticsData.deviceBreakdown.tablet}%
                        </span>
                      </div>
                    </div>
                    <div className="text-xs text-[var(--text-secondary)] pt-1 flex items-center justify-between">
                      <span>ช่วงเวลาใช้งานสูงสุด:</span>
                      <span className="text-[var(--accent-blue)] font-mono font-semibold">
                        09:00-11:30 น. & 13:30-15:30 น.
                      </span>
                    </div>
                  </div>
                </div>
              </div>

              {/* Top Shared News & Media Content Table */}
              <div className="p-5 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] space-y-4">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 border-b border-[var(--border-default)] pb-3">
                  <div>
                    <h4 className="text-sm font-medium text-[var(--text-heading)] flex items-center gap-2">
                      <TrendingUp className="w-4 h-4 text-[#15803D] dark:text-[#4ADE80]" />
                      <span>อันดับข่าวและสื่อที่ถูกแชร์มากที่สุด (Top Shared News & Media Content)</span>
                    </h4>
                    <p className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                      แสดงรายการข่าวที่มีประชาชนส่งต่อและมีปฏิสัมพันธ์สูงสุด พร้อมปุ่มทดสอบแชร์
                    </p>
                  </div>
                  <span className="text-xs font-mono text-white bg-[var(--accent-blue)]/10 border border-[var(--border-default)] px-2 py-0.5 rounded">
                    REALTIME TRACKING
                  </span>
                </div>

                <div className="overflow-x-auto">
                  <table className="w-full text-left text-xs">
                    <thead>
                      <tr className="border-b border-[var(--border-default)] text-[var(--text-secondary)] text-[11px] font-semibold">
                        <th className="py-2.5 px-3">#</th>
                        <th className="py-2.5 px-3">ชื่อข่าว / สื่อประชาสัมพันธ์</th>
                        <th className="py-2.5 px-3">หมวดหมู่</th>
                        <th className="py-2.5 px-3 text-center">ยอดชม (Views)</th>
                        <th className="py-2.5 px-3 text-center">ยอดแชร์ (Shares)</th>
                        <th className="py-2.5 px-3">กิจกรรมล่าสุด</th>
                        <th className="py-2.5 px-3 text-right">การจัดการ</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-cyan-500/10">
                      {analyticsData.topSharedItems.map((item, idx) => (
                        <tr
                          key={item.id}
                          className="hover:bg-[var(--accent-blue-hover)]/5 transition-colors group"
                        >
                          <td className="py-3 px-3 font-mono font-medium text-[var(--accent-blue)]">
                            {idx === 0 ? '🥇 1' : idx === 1 ? '🥈 2' : idx === 2 ? '🥉 3' : `${idx + 1}`}
                          </td>
                          <td className="py-3 px-3 max-w-xs">
                            <span className="font-semibold text-[var(--text-heading)] group-hover:text-[var(--accent-blue)] transition-colors line-clamp-1">
                              {item.title}
                            </span>
                          </td>
                          <td className="py-3 px-3 whitespace-nowrap">
                            <span className="text-xs px-2 py-0.5 rounded bg-[var(--surface-alt)] text-[var(--accent-blue)] border border-[var(--border-default)]">
                              {item.category}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-center font-mono text-[var(--text-body)]">
                            {item.views}
                          </td>
                          <td className="py-3 px-3 text-center">
                            <span className="inline-flex items-center gap-1 font-mono font-medium text-[#15803D] dark:text-[#4ADE80] bg-[var(--surface-alt)] border border-[var(--border-default)] px-2 py-0.5 rounded">
                              <Share2 className="w-3 h-3" />
                              {item.shares.toLocaleString()}
                            </span>
                          </td>
                          <td className="py-3 px-3 text-[11px] text-[var(--text-secondary)] whitespace-nowrap">
                            {item.lastShared}
                          </td>
                          <td className="py-3 px-3 text-right whitespace-nowrap">
                            <button
                              type="button"
                              onClick={() => {
                                playDigitalSound('blip');
                                setTestShareItem({
                                  id: item.id,
                                  title: item.title,
                                  category: item.category,
                                  linkUrl: typeof window !== 'undefined' ? `${window.location.origin}/#${item.id}` : '',
                                });
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-[4px] bg-[var(--accent-blue)]/20 hover:bg-[var(--accent-blue-hover)]/30 text-white border border-[var(--border-default)] text-[11px] font-medium transition-colors cursor-pointer"
                              title="ทดสอบแชร์ข่าวนี้"
                            >
                              <Share2 className="w-3 h-3 text-[var(--accent-blue)]" />
                              <span>แชร์ต่อ</span>
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* Central Quick Jump Hub */}
              <div className="p-5 rounded-[8px] bg-[var(--surface-bg)] border border-[var(--border-default)] space-y-3">
                <h4 className="text-xs font-medium text-[var(--text-heading)] flex items-center gap-2">
                  <Sparkles className="w-4 h-4 text-[var(--accent-blue)]" />
                  <span>ทางลัดศูนย์บัญชาการข้อมูล สตง. (Quick Action Hub)</span>
                </h4>
                <p className="text-[11px] text-[var(--text-body)]">
                  คลิกเพื่อเข้าสู่หน้าจัดการเนื้อหาและตั้งค่าส่วนต่างๆ ได้อย่างรวดเร็ว
                </p>

                <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-2.5 pt-1">
                  <button
                    onClick={() => {
                      playDigitalSound('select');
                      setActiveTab('stories');
                    }}
                    className="p-3 rounded-[8px] bg-[var(--surface-alt)] hover:bg-[var(--accent-blue-hover)]/20 border border-[var(--border-default)] text-left transition-all hover:scale-[1.02]"
                  >
                    <Radio className="w-4 h-4 text-[var(--accent-blue)] mb-1" />
                    <span className="text-xs font-medium text-[var(--text-heading)] block">ภาพข่าว Hero</span>
                    <span className="text-xs text-[var(--text-secondary)] font-mono">
                      {storiesList.length}/10 เรื่อง
                    </span>
                  </button>

                  <button
                    onClick={() => {
                      playDigitalSound('select');
                      setActiveTab('works');
                    }}
                    className="p-3 rounded-[8px] bg-[var(--surface-alt)] hover:bg-[var(--accent-blue-hover)]/20 border border-[var(--border-default)] text-left transition-all hover:scale-[1.02]"
                  >
                    <Film className="w-4 h-4 text-[#B45309] dark:text-[#FBBF24] mb-1" />
                    <span className="text-xs font-medium text-[var(--text-heading)] block">คลังสื่อดิจิทัล</span>
                    <span className="text-xs text-[var(--text-secondary)] font-mono">
                      {data.publishedWorks.length} ผลงาน
                    </span>
                  </button>

                  <button
                    onClick={() => {
                      playDigitalSound('select');
                      setActiveTab('clips');
                    }}
                    className="p-3 rounded-[8px] bg-[var(--surface-alt)] hover:bg-[var(--accent-blue-hover)]/20 border border-[var(--border-default)] text-left transition-all hover:scale-[1.02]"
                  >
                    <Film className="w-4 h-4 text-[#DC2626] dark:text-[#F87171] mb-1" />
                    <span className="text-xs font-medium text-[var(--text-heading)] block">คลิปไวรัล</span>
                    <span className="text-xs text-[var(--text-secondary)] font-mono">
                      {data.viralClips.length} รายการ
                    </span>
                  </button>

                  <button
                    onClick={() => {
                      playDigitalSound('select');
                      setActiveTab('timeline');
                    }}
                    className="p-3 rounded-[8px] bg-[var(--surface-alt)] hover:bg-[var(--accent-blue-hover)]/20 border border-[var(--border-default)] text-left transition-all hover:scale-[1.02]"
                  >
                    <Clock className="w-4 h-4 text-[var(--accent-blue)] mb-1" />
                    <span className="text-xs font-medium text-[var(--text-heading)] block">ไทม์ไลน์อาคาร</span>
                    <span className="text-xs text-[var(--text-secondary)] font-mono">
                      {data.incidentTimeline.length} จุดบันทึก
                    </span>
                  </button>

                  <button
                    onClick={() => {
                      playDigitalSound('select');
                      setActiveTab('kb');
                    }}
                    className="p-3 rounded-[8px] bg-[var(--surface-alt)] hover:bg-[var(--accent-blue-hover)]/20 border border-[var(--border-default)] text-left transition-all hover:scale-[1.02]"
                  >
                    <BookOpen className="w-4 h-4 text-[var(--accent-blue)] mb-1" />
                    <span className="text-xs font-medium text-[var(--text-heading)] block">AI Training Data</span>
                    <span className="text-xs text-[var(--text-secondary)] font-mono">
                      {data.knowledgeBase.length} หัวข้อ
                    </span>
                  </button>

                  <button
                    onClick={() => {
                      playDigitalSound('select');
                      setActiveTab('chatbot');
                    }}
                    className="p-3 rounded-[8px] bg-[var(--surface-alt)] hover:bg-[var(--accent-blue-hover)]/20 border border-[var(--border-default)] text-left transition-all hover:scale-[1.02]"
                  >
                    <Bot className="w-4 h-4 text-[var(--accent-blue)] mb-1" />
                    <span className="text-xs font-medium text-[var(--text-heading)] block">AI Chatbot</span>
                    <span
                      className={`text-xs font-mono ${
                        chatbotSettings.enabled ? 'text-[#15803D] dark:text-[#4ADE80] font-medium' : 'text-[#DC2626] dark:text-[#F87171]'
                      } `}
                    >
                      {chatbotSettings.enabled ? 'เปิดใช้งาน' : 'ปิด'}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          )}

          {/* TAB: MARQUEE TICKER MANAGEMENT (จัดการแถบประกาศวิ่งใต้บาร์บน) */}
          {activeTab === 'ticker' && (
            <AdminTickerTab
              settings={tickerSettings}
              onToggleEnabled={handleToggleTicker}
              onChangeDirection={handleChangeTickerDirection}
              onChangeSpeed={handleChangeTickerSpeed}
              onTogglePauseOnHover={handleToggleTickerPauseOnHover}
              onUpdatePrefix={async (prefix) => {
                const updated: MarqueeTickerSettings = {
                  ...tickerSettings,
                  prefixLabel: prefix,
                  updatedAt: new Date().toISOString(),
                };
                requestTickerSaveConfirmation(updated, {
                  mode: 'settings',
                  actionTitle: 'ยืนยันเปลี่ยนคำนำหน้าแถบประกาศวิ่ง',
                  itemTitle: prefix || '(ไม่มีคำนำหน้า)',
                });
              }}
              onToggleMessageActive={handleToggleTickerMessageActive}
              onDeleteMessage={handleDeleteTickerMessage}
              onMoveMessage={handleMoveTickerMessage}
              onSaveMessage={handleSaveTickerMessage}
              editingMsg={editingTickerMsg}
              setEditingMsg={setEditingTickerMsg}
              isAddOpen={isAddTickerOpen}
              setIsAddOpen={setIsAddTickerOpen}
              saveNotice={tickerSaveNotice}
            />
          )}

          {/* TAB: AI CHATBOT MANAGEMENT (เปิด/ปิด และควบคุมการแสดงผล) */}
          {activeTab === 'chatbot' && (
            <div className="space-y-6 text-left animate-fadeIn">
              {/* Header Banner */}
              <div className="p-5 rounded-[8px] bg-[var(--surface-bg)] border border-[var(--border-default)] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="w-11 h-11 rounded-[8px] bg-[var(--accent-blue)] hover:bg-[var(--accent-blue-hover)] flex items-center justify-center text-white shrink-0">
                    <Bot className="w-6 h-6" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <h3 className="text-base sm:text-lg font-medium text-[var(--text-heading)]">
                        จัดการและควบคุม AI Chatbot ประชาสัมพันธ์ (PR - SAI AI Assistant)
                      </h3>
                      <span
                        className={`text-xs px-2.5 py-0.5 rounded-full font-mono font-medium border ${
                          chatbotSettings.enabled
                            ? 'bg-[var(--surface-alt)] text-[#15803D] dark:text-[#4ADE80] border-[var(--border-default)]'
                            : 'bg-[var(--surface-alt)] text-[#DC2626] dark:text-[#F87171] border-[var(--border-default)]'
                        } `}
                      >
                        {chatbotSettings.enabled ? '● ONLINE' : '○ DISABLED'}
                      </span>
                    </div>
                    <p className="text-xs text-[var(--text-body)] mt-1">
                      ตั้งค่าการเปิด/ปิด AI Chatbot บนหน้าเว็บ: เมื่อเปิดใช้งาน จะแสดงผลเป็นไอคอนปุ่มลอยมุมขวาล่าง ผู้ใช้สามารถคลิกเปิดหน้าต่างแชทได้ตามต้องการ
                    </p>
                  </div>
                </div>

                <div className="flex items-center gap-2 shrink-0">
                  <button
                    onClick={handleSaveChatbotSettings}
                    disabled={isSaving}
                    className="flex items-center gap-2 px-4 py-2 rounded-[8px] bg-[var(--accent-blue)] hover:bg-[var(--accent-blue-hover)] text-white font-medium text-xs transition-all active:scale-95 disabled:opacity-50"
                  >
                    <Save className="w-4 h-4" />
                    <span>{isSaving ? 'กำลังบันทึก...' : 'บันทึกการตั้งค่า Chatbot'}</span>
                  </button>
                </div>
              </div>

              {/* Master Control: Big Toggle & Status Card */}
              <div
                className={`p-6 rounded-[8px] border transition-all duration-300 ${
                  chatbotSettings.enabled
                    ? 'bg-[var(--surface-bg)] border-[var(--border-default)]'
                    : 'bg-[var(--surface-bg)] border-[var(--border-default)]'
                } `}
              >
                <div className="flex flex-col md:flex-row md:items-center justify-between gap-6">
                  <div className="space-y-2">
                    <div className="flex items-center gap-2">
                      <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                        สวิตช์หลักควบคุมการแสดงผล (Master Display Switch)
                      </span>
                    </div>

                    <div className="flex items-center gap-3">
                      <div
                        className={`w-4 h-4 rounded-full ${
                          chatbotSettings.enabled
                            ? 'bg-[#16A34A]'
                            : 'bg-[#DC2626]'
                        } `}
                      />
                      <h4 className="text-xl sm:text-2xl font-semibold text-[var(--text-heading)]">
                        {chatbotSettings.enabled ? 'เปิดใช้งาน AI Chatbot' : 'ปิดการใช้งาน AI Chatbot'}
                      </h4>
                    </div>

                    <p className="text-xs sm:text-sm text-[var(--text-body)] leading-relaxed max-w-2xl">
                      {chatbotSettings.enabled ? (
                        <span className="text-[#15803D] dark:text-[#4ADE80]/90">
                          ✓ <strong>เปิดใช้งานอยู่:</strong> แสดงผลเป็นไอคอนปุ่มแชท AI ลอยอยู่มุมขวาล่างพร้อมให้บริการ (ยังไม่ต้องเปิดหน้าต่างแชทค้างไว้จนกว่าผู้ใช้จะกดเปิด)
                        </span>
                      ) : (
                        <span className="text-[#DC2626] dark:text-[#F87171]/90">
                          ✕ <strong>ปิดการใช้งานอยู่:</strong> ผู้ใช้งานทั่วไปจะไม่เห็น AI Chatbot เลย (ระบบจะซ่อนไอคอนปุ่มแชทลอยและหน้าต่างสนทนาทั้งหมด 100%)
                        </span>
                      )}
                    </p>
                  </div>

                  {/* Fast Action Buttons */}
                  <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleToggleChatbot(true)}
                      className={`flex items-center justify-center gap-2 px-5 py-3 rounded-[8px] font-medium text-xs sm:text-sm transition-all active:scale-95 ${
                        chatbotSettings.enabled
                          ? 'bg-[#16A34A] text-white'
                          : 'bg-[var(--surface-alt)] hover:bg-[var(--border-default)] text-[#15803D] dark:text-[#4ADE80] border border-[var(--border-default)]'
                      } `}
                    >
                      <Check className="w-4 h-4" />
                      <span>เปิดใช้งาน (Active)</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => handleToggleChatbot(false)}
                      className={`flex items-center justify-center gap-2 px-5 py-3 rounded-[8px] font-medium text-xs sm:text-sm transition-all active:scale-95 ${
                        !chatbotSettings.enabled
                          ? 'bg-[#DC2626] text-white'
                          : 'bg-[var(--surface-alt)] hover:bg-[var(--border-default)] text-[#DC2626] dark:text-[#F87171] border border-[var(--border-default)]'
                      } `}
                    >
                      <X className="w-4 h-4" />
                      <span>ปิดการใช้งาน (Disable)</span>
                    </button>
                  </div>
                </div>
              </div>

              {/* Behavior & Customization Options */}
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
                {/* 1. Behavior Options */}
                <div className="p-5 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] space-y-4">
                  <div className="flex items-center gap-2 border-b border-[var(--border-default)] pb-3">
                    <Sparkles className="w-4 h-4 text-[var(--accent-blue)]" />
                    <h4 className="text-sm font-medium text-[var(--text-heading)]">
                      พฤติกรรมการแสดงผลเมื่อเปิดใช้งาน (Display Behavior)
                    </h4>
                  </div>

                  <div className="space-y-3">
                    {/* Auto-Open Option */}
                    <label className="flex items-start gap-3 p-3.5 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] hover:border-[var(--border-default)] cursor-pointer transition-colors">
                      <input
                        type="checkbox"
                        checked={chatbotSettings.autoOpen}
                        onChange={(e) =>
                          setChatbotSettings({
                            ...chatbotSettings,
                            autoOpen: e.target.checked,
                          })
                        }
                        className="w-4 h-4 mt-0.5 accent-cyan-400 rounded cursor-pointer shrink-0"
                      />
                      <div className="space-y-0.5">
                        <span className="text-xs font-medium text-[var(--text-heading)] block">
                          เปิดหน้าต่างแชทขึ้นมาทันทีเมื่อเข้าชมหน้าแรก (Auto-Open on Page Load)
                        </span>
                        <p className="text-[11px] text-[var(--text-body)] leading-relaxed">
                          เมื่อเปิดใช้งาน ตัวหน้าต่างแชทจะเปิดอ้าขึ้นมาทันทีในทุกมุมมอง ไม่ต้องรอให้ผู้ใช้คลิกปุ่มแชท
                        </p>
                      </div>
                    </label>

                    {/* Viewport Notice */}
                    <div className="p-3.5 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] space-y-2">
                      <span className="text-[11px] font-medium text-[var(--text-body)] flex items-center gap-1.5">
                        <Smartphone className="w-3.5 h-3.5 text-[var(--accent-blue)]" />
                        <span>การแสดงผลในทุกมุมมอง (All Viewports)</span>
                      </span>
                      <ul className="text-[11px] text-[var(--text-secondary)] space-y-1 list-disc list-inside">
                        <li><strong className="text-[var(--text-body)]">Smartphone / มือถือ:</strong> หน้าต่างปรับสัดส่วนพอดี (+20% กะทัดรัด) ชิดขวาล่าง ไม่บังส่วนสำคัญของหน้าเว็บ</li>
                        <li><strong className="text-[var(--text-body)]">Desktop / แท็บเล็ต:</strong> แสดงผลขนาดกว้างขวาง สบายตา ชิดมุมขวาล่าง</li>
                        <li><strong className="text-[var(--text-body)]">ผู้ใช้สามารถ:</strong> กดปุ่มย่อ/ปิด (X หรือ Minimize) ได้ตลอดเวลาหากต้องการ</li>
                      </ul>
                    </div>

                    {/* Training Data Link */}
                    <div className="p-3.5 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] flex items-center justify-between gap-3">
                      <div className="flex items-center gap-2">
                        <BookOpen className="w-4 h-4 text-[var(--accent-blue)] shrink-0" />
                        <span className="text-xs text-[var(--accent-blue)]">
                          คลังความรู้ AI Grounding: <strong>{data.knowledgeBase.length} หัวข้อ</strong>
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          playDigitalSound('select');
                          setActiveTab('kb');
                        }}
                        className="text-xs text-[var(--accent-blue)] hover:text-[var(--accent-blue)] underline underline-offset-2 font-medium"
                      >
                        แก้ไขข้อมูลความรู้ →
                      </button>
                    </div>
                  </div>
                </div>

                {/* 2. Welcome Greeting Customization */}
                <div className="p-5 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] space-y-4">
                  <div className="flex items-center justify-between border-b border-[var(--border-default)] pb-3">
                    <div className="flex items-center gap-2">
                      <MessageSquare className="w-4 h-4 text-[var(--accent-blue)]" />
                      <h4 className="text-sm font-medium text-[var(--text-heading)]">ข้อความต้อนรับของ AI Chatbot (Welcome Greeting)</h4>
                    </div>
                    <button
                      type="button"
                      onClick={() => {
                        setChatbotSettings({
                          ...chatbotSettings,
                          welcomeMessage: defaultChatbotSettings.welcomeMessage,
                        });
                      }}
                      className="text-xs text-[var(--text-secondary)] hover:text-[var(--accent-blue)] underline font-mono"
                    >
                      คืนค่าเริ่มต้น
                    </button>
                  </div>

                  <div className="space-y-2">
                    <label className="block text-xs font-semibold text-[var(--text-body)]">
                      ข้อความทักทายแรกเมื่อเปิดหน้าต่างแชท:
                    </label>
                    <textarea
                      rows={4}
                      value={chatbotSettings.welcomeMessage || ''}
                      onChange={(e) =>
                        setChatbotSettings({
                          ...chatbotSettings,
                          welcomeMessage: e.target.value,
                        })
                      }
                      className="w-full px-3 py-2.5 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] text-[var(--text-heading)] text-xs leading-relaxed focus:outline-none focus:border-[var(--accent-blue)] resize-none font-sans"
                      placeholder="ใส่ข้อความต้อนรับของ AI Chatbot..."
                    />
                    <p className="text-xs text-[var(--text-secondary)]">
                      ข้อความนี้จะแสดงเป็นบอลลูนแรกสุดจากบอทเมื่อผู้ใช้งานเปิดหน้าต่างแชท
                    </p>
                  </div>

                  {/* Live Simulation Preview inside Admin */}
                  <div className="p-3.5 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] space-y-2">
                    <div className="flex items-center justify-between text-[11px] text-[var(--accent-blue)] font-mono">
                      <span className="flex items-center gap-1.5">
                        <Bot className="w-3.5 h-3.5 text-[var(--accent-blue)]" />
                        ตัวอย่างการแสดงผลข้อความต้อนรับ:
                      </span>
                      <span className="text-xs px-1.5 py-0.2 rounded bg-[var(--surface-alt)] text-[#15803D] dark:text-[#4ADE80] border border-[var(--border-default)]">
                        PREVIEW
                      </span>
                    </div>

                    <div className="p-3 rounded-[4px] bg-[#061438] border border-[var(--border-default)] text-[var(--text-body)] text-xs leading-relaxed">
                      {chatbotSettings.welcomeMessage || defaultChatbotSettings.welcomeMessage}
                    </div>
                  </div>
                </div>
              </div>

              {/* Bottom Save Bar */}
              <div className="flex items-center justify-end gap-3 pt-2">
                <button
                  type="button"
                  onClick={handleSaveChatbotSettings}
                  disabled={isSaving}
                  className="flex items-center gap-2 px-6 py-2.5 rounded-[8px] bg-[var(--accent-blue)] hover:bg-[var(--accent-blue-hover)] text-white font-medium text-xs transition-all active:scale-95 disabled:opacity-50"
                >
                  <Save className="w-4 h-4" />
                  <span>{isSaving ? 'กำลังบันทึกข้อมูล...' : 'บันทึกการตั้งค่า AI Chatbot'}</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 0: HERO STORIES CAROUSEL */}
          {activeTab === 'stories' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)]">
                <div>
                  <h3 className="text-sm font-semibold text-[var(--text-heading)] flex items-center gap-2">
                    <span>Highlight (ภาพข่าวไฮไลต์ Hero สูงสุด 10 เรื่อง)</span>
                    <span className="text-xs font-mono px-2 py-0.5 rounded bg-[var(--accent-blue)]/20 text-white">
                      {storiesList.length} / 10 เรื่อง
                    </span>
                  </h3>
                  <p className="text-xs text-[var(--text-body)] mt-0.5">
                    ภาพข่าวไฮไลต์พร้อมข้อความที่แสดงด้านบนสุดของเว็บ สามารถเพิ่ม แก้ไข ลบ และจัดเรียงลำดับได้
                  </p>
                </div>
                <button
                  onClick={() => {
                    if (storiesList.length >= 10) {
                      setSaveError('ภาพข่าวม้าหมุนครบจำนวนสูงสุด 10 เรื่องแล้ว กรุณาลบเรื่องเดิมก่อนเพิ่มใหม่');
                      setTimeout(() => setSaveError(null), 5000);
                      return;
                    }
                    setEditingStory({
                      title: '',
                      subtitle: '',
                      category: 'ข่าวเด่น สตง.',
                      imageUrl: '/src/assets/images/sai_digital_network_1791693065277.jpg',
                      linkUrl: 'https://pr-request-system.vercel.app',
                      date: 'ตุลาคม 2569',
                      badge: 'ข่าวใหม่',
                      order: storiesList.length + 1,
                    });
                  }}
                  disabled={storiesList.length >= 10}
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] bg-[var(--accent-blue)] hover:bg-[var(--accent-blue-hover)] disabled:opacity-40 text-white text-xs font-medium transition-all"
                >
                  <Plus className="w-4 h-4" />
                  <span>เพิ่มภาพข่าว ({storiesList.length}/10)</span>
                </button>
              </div>

              {/* Stories List */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {storiesList.map((story, idx) => (
                  <div
                    key={story.id}
                    className="p-3.5 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] hover:border-[var(--border-default)] transition-colors flex gap-4"
                  >
                    <div className="relative w-28 h-24 rounded-[4px] overflow-hidden shrink-0 border border-[var(--border-default)]">
                      <img
                        src={story.imageUrl}
                        alt={story.title}
                        className="w-full h-full object-cover"
                        onError={(e) => {
                          const target = e.target as HTMLImageElement;
                          target.onerror = null;
                          target.src = '/assets/images/sai_digital_network_1791693065277.jpg';
                        }}
                      />
                      <span className="absolute bottom-1 right-1 px-1 rounded bg-black/80 text-xs text-white font-mono">
                        #{idx + 1}
                      </span>
                    </div>

                    <div className="flex-1 flex flex-col justify-between">
                      <div>
                        <div className="flex items-center justify-between text-[11px] text-[var(--accent-blue)] mb-1">
                          <span className="font-semibold">{story.category}</span>
                          <span className="text-[var(--text-secondary)] text-xs">{story.date}</span>
                        </div>
                        <h4 className="text-xs font-medium text-[var(--text-heading)] line-clamp-1">
                          {story.title}
                        </h4>
                        <p className="text-[11px] text-[var(--text-body)] line-clamp-2 mt-1">
                          {story.subtitle}
                        </p>
                      </div>

                      <div className="flex items-center justify-between pt-2 border-t border-[var(--border-default)]">
                        {story.badge && (
                          <span className="text-xs px-1.5 py-0.5 rounded bg-[var(--surface-alt)] text-[var(--accent-blue)]">
                            {story.badge}
                          </span>
                        )}
                        <div className="flex items-center gap-1 ml-auto">
                          <button
                            onClick={() => handleMoveStory(idx, 'up')}
                            disabled={idx === 0}
                            className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-heading)] disabled:opacity-30"
                            title="เลื่อนขึ้น"
                          >
                            <ArrowUp className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleMoveStory(idx, 'down')}
                            disabled={idx === storiesList.length - 1}
                            className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-heading)] disabled:opacity-30"
                            title="เลื่อนลง"
                          >
                            <ArrowDown className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => setEditingStory(story)}
                            className="p-1 text-[var(--text-secondary)] hover:text-[var(--accent-blue)]"
                            title="แก้ไข"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                          <button
                            onClick={() => handleDeleteStory(story.id)}
                            className="p-1 text-[#DC2626] dark:text-[#F87171] hover:text-[#DC2626] dark:text-[#F87171]"
                            title="ลบ"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
          {/* TAB 1: KNOWLEDGE BASE */}
          {activeTab === 'kb' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)]">
                <div>
                  <h3 className="text-sm font-semibold text-[var(--text-heading)]">
                    AI Training Data (คลังความรู้สำหรับ AI ประชาสัมพันธ์)
                  </h3>
                  <p className="text-xs text-[var(--text-body)]">
                    ข้อมูลส่วนนี้จะถูกใช้เป็นสมองให้ผู้ช่วย AI นำไปตอบคำถามประชาชนอย่างแม่นยำ
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <label className="flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-[var(--surface-alt)] hover:bg-[var(--surface-alt)] text-[var(--accent-blue)] border border-[var(--border-default)] text-xs font-medium cursor-pointer transition-colors">
                    <Upload className="w-3.5 h-3.5" />
                    <span>นำเข้า PDF / ภาพมัลติโมดอล</span>
                    <input
                      type="file"
                      accept=".pdf,.png,.jpg,.jpeg"
                      onChange={handleFileUpload}
                      className="hidden"
                    />
                  </label>
                  <button
                    onClick={() =>
                      setEditingKb({
                        title: '',
                        category: 'ข้อมูลทั่วไป',
                        content: '',
                        sourceType: 'raw_text',
                      })
                    }
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-[var(--accent-blue)] hover:bg-[var(--accent-blue-hover)] text-white text-xs font-medium transition-colors"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>เพิ่มข้อมูลใหม่</span>
                  </button>
                </div>
              </div>

              {multimodalNotice && (
                <div className="p-3 rounded-[4px] bg-[var(--surface-alt)] border border-[var(--border-default)] text-[var(--accent-blue)] text-xs flex items-center gap-2">
                  <CheckCircle className="w-4 h-4 shrink-0" />
                  <span>{multimodalNotice}</span>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                {data.knowledgeBase.map((item) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] hover:border-[var(--border-default)] transition-colors flex flex-col justify-between space-y-3"
                  >
                    <div>
                      <div className="flex items-start justify-between gap-2 mb-2">
                        <span className="text-[11px] font-medium text-[var(--accent-blue)]">
                          {item.category}
                        </span>
                        <div className="flex items-center gap-1 text-[11px] text-[var(--text-secondary)]">
                          {item.sourceType === 'url' && <LinkIcon className="w-3 h-3" />}
                          {item.sourceType === 'pdf_summary' && <FileText className="w-3 h-3" />}
                          {item.sourceType === 'infographic' && <ImageIcon className="w-3 h-3" />}
                          <span>{item.dateAdded}</span>
                        </div>
                      </div>
                      <h4 className="text-xs font-semibold text-[var(--text-heading)] mb-1.5 line-clamp-1">
                        {item.title}
                      </h4>
                      <p className="text-xs text-[var(--text-body)] line-clamp-3 leading-relaxed">
                        {item.content}
                      </p>
                      {item.sourceUrl && (
                        <a
                          href={item.sourceUrl}
                          target="_blank"
                          rel="noreferrer"
                          className="inline-flex items-center gap-1 text-[11px] text-[var(--accent-blue)] hover:underline mt-2"
                        >
                          <ExternalLink className="w-3 h-3" />
                          <span>แหล่งอ้างอิง</span>
                        </a>
                      )}
                    </div>
                    <div className="flex items-center justify-end gap-2 pt-2 border-t border-[var(--border-default)]">
                      <button
                        onClick={() => setEditingKb(item)}
                        className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-heading)] rounded hover:bg-[var(--surface-alt)]"
                        title="แก้ไข"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteKb(item.id)}
                        className="p-1.5 text-[#DC2626] dark:text-[#F87171] hover:text-[#DC2626] dark:text-[#F87171] rounded hover:bg-[var(--border-default)]"
                        title="ลบ"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 2: PUBLISHED WORKS */}
          {activeTab === 'works' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)]">
                <div>
                  <h3 className="text-sm font-semibold text-[var(--text-heading)]">
                    Media Library (คลังสื่อดิจิทัล & ข่าวสาร)
                  </h3>
                  <p className="text-xs text-[var(--text-body)] mt-0.5">
                    คลิกที่การ์ดแต่ละรายการเพื่อดูคลิปวิดีโอหรือรายละเอียดข่าว · กดช่องสี่เหลี่ยมด้านซ้ายเพื่อเลือกหลายรายการสำหรับลบ · จัดเรียงและกรองรายเดือนได้
                  </p>
                </div>
                <div className="flex flex-wrap items-center gap-2">
                  {filteredSortedWorks.length > 0 && (() => {
                    const allVisibleSelected =
                      filteredSortedWorks.length > 0 &&
                      filteredSortedWorks.every((w) => selectedWorkIds.includes(w.id));
                    return (
                      <button
                        type="button"
                        onClick={handleToggleSelectAllWorks}
                        className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] text-xs font-semibold border transition-colors cursor-pointer ${
                          allVisibleSelected
                            ? 'bg-[var(--accent-blue)]/20 border-[var(--border-default)] text-white'
                            : 'bg-[var(--surface-alt)] border-[var(--border-default)] text-[var(--text-body)] hover:border-[var(--border-default)] hover:text-[var(--text-heading)]'
                        } `}
                      >
                        {allVisibleSelected ? (
                          <CheckSquare className="w-3.5 h-3.5 text-[#B45309] dark:text-[#FBBF24]" />
                        ) : (
                          <Square className="w-3.5 h-3.5 text-[var(--accent-blue)]" />
                        )}
                        <span>
                          {allVisibleSelected
                            ? 'ยกเลิกเลือกที่แสดง'
                            : `เลือกทั้งหมด (${filteredSortedWorks.length})`}
                        </span>
                      </button>
                    );
                  })()}

                  {selectedWorkIds.length > 0 && (
                    <button
                      type="button"
                      onClick={handleBulkDeleteWorks}
                      className="flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-medium transition-all active:scale-95 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>ลบที่เลือก ({selectedWorkIds.length})</span>
                    </button>
                  )}

                  <button
                    type="button"
                    onClick={() =>
                      setEditingWork({
                        title: '',
                        category: 'สื่อประชาสัมพันธ์',
                        description: '',
                        linkUrl: 'https://pr-request-system.vercel.app',
                        imageUrl: '/src/assets/images/sai_audit_hero_1791689796943.jpg',
                        publishDate: new Date().toISOString().split('T')[0],
                        views: '1,500',
                        badge: 'ผลงานใหม่',
                      })
                    }
                    className="flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-[var(--accent-blue)] hover:bg-[var(--accent-blue-hover)] text-white text-xs font-medium transition-colors cursor-pointer"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    <span>เพิ่มผลงานเผยแพร่</span>
                  </button>
                </div>
              </div>

              {/* Monthly Grouping, Sorting & Search Toolbar */}
              {data.publishedWorks.length > 0 && (
                <div className="p-3.5 rounded-[8px] bg-[#04102d] border border-[var(--border-default)] space-y-3">
                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-2.5 items-center">
                    {/* Search Input */}
                    <div className="relative lg:col-span-4">
                      <Search className="w-3.5 h-3.5 text-[var(--accent-blue)] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                      <input
                        type="text"
                        value={workSearchQuery}
                        onChange={(e) => setWorkSearchQuery(e.target.value)}
                        placeholder="ค้นหาชื่อคลิป ข่าว หมวดหมู่ หรือรายละเอียด..."
                        className="w-full pl-8 pr-8 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[4px] text-xs text-[var(--text-heading)] placeholder:text-[var(--text-secondary)] outline-none focus:border-[var(--accent-blue)]"
                      />
                      {workSearchQuery && (
                        <button
                          type="button"
                          onClick={() => setWorkSearchQuery('')}
                          className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[var(--text-secondary)] hover:text-[var(--text-heading)] cursor-pointer"
                          title="ล้างคำค้นหา"
                        >
                          <X className="w-3.5 h-3.5" />
                        </button>
                      )}
                    </div>

                    {/* Month Filter Select */}
                    <div className="flex items-center gap-2 lg:col-span-3">
                      <Calendar className="w-3.5 h-3.5 text-[#B45309] dark:text-[#FBBF24] shrink-0" />
                      <select
                        value={workMonthFilter}
                        onChange={(e) => setWorkMonthFilter(e.target.value)}
                        className="w-full px-2.5 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[4px] text-xs text-[var(--text-heading)] outline-none focus:border-[var(--accent-blue)] cursor-pointer"
                      >
                        <option value="all">
                          ทุกเดือน ({data.publishedWorks.length} รายการ)
                        </option>
                        {workMonthOptions.map((m) => (
                          <option key={m.key} value={m.key}>
                            {m.label} ({m.count} รายการ)
                          </option>
                        ))}
                      </select>
                    </div>

                    {/* Sort Order Toggle */}
                    <div className="lg:col-span-2">
                      <button
                        type="button"
                        onClick={() => {
                          playDigitalSound('blip');
                          setWorkSortOrder((prev) => (prev === 'newest' ? 'oldest' : 'newest'));
                        }}
                        className="w-full flex items-center justify-center gap-1.5 px-3 py-2 rounded-[4px] bg-[var(--surface-alt)] hover:bg-[var(--accent-blue-hover)]/10 border border-[var(--border-default)] hover:border-[var(--border-default)] text-xs text-[var(--text-body)] font-medium transition-colors cursor-pointer"
                        title="สลับการเรียงลำดับเดือนและวันที่"
                      >
                        <ArrowUpDown className="w-3.5 h-3.5 text-[var(--accent-blue)] shrink-0" />
                        <span>{workSortOrder === 'newest' ? 'ล่าสุด → เก่าสุด' : 'เก่าสุด → ล่าสุด'}</span>
                      </button>
                    </div>

                    {/* Grouping Mode Toggle */}
                    <div className="lg:col-span-3 flex items-center bg-[var(--surface-alt)] p-1 rounded-[4px] border border-[var(--border-default)]">
                      <button
                        type="button"
                        onClick={() => {
                          playDigitalSound('blip');
                          setWorkGroupByMonth(true);
                        }}
                        className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                          workGroupByMonth
                            ? 'bg-[var(--accent-blue)] text-white shadow'
                            : 'text-[var(--text-body)] hover:text-[var(--text-heading)]'
                        } `}
                      >
                        <Calendar className="w-3 h-3" />
                        <span>จัดกลุ่มรายเดือน</span>
                      </button>
                      <button
                        type="button"
                        onClick={() => {
                          playDigitalSound('blip');
                          setWorkGroupByMonth(false);
                        }}
                        className={`flex-1 flex items-center justify-center gap-1.5 py-1.5 px-2 rounded-md text-[11px] font-semibold transition-all cursor-pointer ${
                          !workGroupByMonth
                            ? 'bg-[var(--accent-blue)] text-white shadow'
                            : 'text-[var(--text-body)] hover:text-[var(--text-heading)]'
                        } `}
                      >
                        <LayoutGrid className="w-3 h-3" />
                        <span>แสดงรวมทั้งหมด</span>
                      </button>
                    </div>
                  </div>

                  {/* Quick Month Chips when there are multiple months */}
                  {workMonthOptions.length > 1 && (
                    <div className="flex items-center gap-1.5 overflow-x-auto pb-1 no-scrollbar">
                      <button
                        type="button"
                        onClick={() => setWorkMonthFilter('all')}
                        className={`shrink-0 px-2.5 py-1 rounded-[4px] text-[11px] font-semibold border transition-colors cursor-pointer ${
                          workMonthFilter === 'all'
                            ? 'bg-[var(--accent-blue)]/20 border-[var(--border-default)] text-white'
                            : 'bg-[var(--surface-alt)] border-[var(--border-default)] text-[var(--text-secondary)] hover:text-[var(--text-heading)] hover:border-[var(--border-default)]'
                        } `}
                      >
                        ทุกเดือน ({data.publishedWorks.length})
                      </button>
                      {workMonthOptions.map((m) => (
                        <button
                          key={m.key}
                          type="button"
                          onClick={() => setWorkMonthFilter(m.key)}
                          className={`shrink-0 px-2.5 py-1 rounded-[4px] text-[11px] font-medium border transition-colors cursor-pointer ${
                            workMonthFilter === m.key
                              ? 'bg-[var(--accent-blue)]/20 border-[var(--border-default)] text-white font-semibold'
                              : 'bg-[var(--surface-alt)] border-[var(--border-default)] text-[var(--text-body)] hover:text-[var(--text-heading)] hover:border-[var(--border-default)]'
                          } `}
                        >
                          {m.label} ({m.count})
                        </button>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Sticky Selection Bar when items are checked */}
              {selectedWorkIds.length > 0 && (
                <div className="sticky top-0 z-20 flex flex-wrap items-center justify-between gap-3 px-4 py-2.5 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] animate-fadeIn">
                  <div className="flex items-center gap-2 text-xs">
                    <CheckSquare className="w-4 h-4 text-[#B45309] dark:text-[#FBBF24] shrink-0" />
                    <span className="font-medium text-[var(--text-heading)]">
                      เลือกไว้แล้ว {selectedWorkIds.length} จาก {data.publishedWorks.length} รายการ
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        playDigitalSound('blip');
                        setSelectedWorkIds([]);
                      }}
                      className="px-2.5 py-1 rounded-[4px] bg-[var(--surface-alt)] hover:bg-[var(--surface-alt)] text-[var(--text-body)] hover:text-[var(--text-heading)] text-xs font-medium transition-colors cursor-pointer"
                    >
                      ล้างที่เลือก
                    </button>
                    <button
                      type="button"
                      onClick={handleBulkDeleteWorks}
                      className="flex items-center gap-1.5 px-3.5 py-1.5 rounded-[4px] bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-medium transition-all active:scale-95 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>ยืนยันลบ {selectedWorkIds.length} รายการที่เลือก</span>
                    </button>
                  </div>
                </div>
              )}

              {data.publishedWorks.length === 0 ? (
                <div className="text-center py-12 px-4 rounded-[8px] border border-dashed border-[var(--border-default)] text-[var(--text-secondary)] text-xs">
                  ยังไม่มีรายการใน Media Library สามารถกดปุ่ม "เพิ่มผลงานเผยแพร่" เพื่อเพิ่มข้อมูลใหม่ได้ทันที
                </div>
              ) : filteredSortedWorks.length === 0 ? (
                <div className="text-center py-12 px-4 rounded-[8px] border border-dashed border-[var(--border-default)] text-[var(--text-body)] text-xs space-y-2">
                  <p>ไม่พบคลิปหรือข่าวสารที่ตรงกับเงื่อนไขการค้นหา / เดือนที่เลือก</p>
                  <button
                    type="button"
                    onClick={() => {
                      setWorkSearchQuery('');
                      setWorkMonthFilter('all');
                    }}
                    className="px-3 py-1.5 rounded-[4px] bg-[var(--accent-blue)]/20 hover:bg-[var(--accent-blue-hover)]/30 border border-[var(--border-default)] text-white font-semibold cursor-pointer"
                  >
                    แสดงทุกรายการและทุกเดือน
                  </button>
                </div>
              ) : (
                <div className="space-y-5">
                  {(workGroupByMonth
                    ? groupedWorksByMonth
                    : [
                        {
                          monthKey: 'flat-all',
                          monthLabel: '',
                          items: filteredSortedWorks,
                        },
                      ]
                  ).map((group) => {
                    const isCollapsed = workGroupByMonth && Boolean(collapsedWorkMonths[group.monthKey]);
                    const selectedInGroupCount = group.items.filter((w) =>
                      selectedWorkIds.includes(w.id)
                    ).length;
                    const allInGroupSelected =
                      group.items.length > 0 && selectedInGroupCount === group.items.length;

                    return (
                      <div key={group.monthKey} className="space-y-3">
                        {workGroupByMonth && (
                          <div className="flex flex-wrap items-center justify-between gap-2 px-3.5 py-2.5 rounded-[8px] bg-[var(--surface-bg)] border border-[var(--border-default)]">
                            <button
                              type="button"
                              onClick={() =>
                                setCollapsedWorkMonths((prev) => ({
                                  ...prev,
                                  [group.monthKey]: !prev[group.monthKey],
                                }))
                              }
                              className="flex items-center gap-2 text-left cursor-pointer group"
                            >
                              {isCollapsed ? (
                                <ChevronRight className="w-4 h-4 text-[var(--accent-blue)] group-hover:translate-x-0.5 transition-transform" />
                              ) : (
                                <ChevronDown className="w-4 h-4 text-[var(--accent-blue)]" />
                              )}
                              <Calendar className="w-4 h-4 text-[#B45309] dark:text-[#FBBF24]" />
                              <span className="text-xs sm:text-sm font-medium text-[var(--text-heading)]">
                                {group.monthLabel}
                              </span>
                              <span className="px-2 py-0.5 rounded-md bg-[var(--accent-blue)]/15 border border-[var(--border-default)] text-[11px] font-semibold text-white">
                                {group.items.length} รายการ
                              </span>
                              {selectedInGroupCount > 0 && (
                                <span className="px-2 py-0.5 rounded-md bg-[var(--accent-blue)]/20 border border-[var(--border-default)] text-[11px] font-semibold text-white">
                                  เลือกแล้ว {selectedInGroupCount}
                                </span>
                              )}
                            </button>

                            <div className="flex items-center gap-2">
                              <button
                                type="button"
                                onClick={() => handleToggleSelectMonthWorks(group.items)}
                                className={`flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] text-[11px] font-semibold border transition-colors cursor-pointer ${
                                  allInGroupSelected
                                    ? 'bg-[var(--accent-blue)]/20 border-[var(--border-default)] text-white'
                                    : 'bg-[#030b1f] border-[var(--border-default)] text-[var(--text-body)] hover:text-[var(--text-heading)] hover:border-[var(--border-default)]'
                                } `}
                              >
                                {allInGroupSelected ? (
                                  <CheckSquare className="w-3 h-3 text-[#B45309] dark:text-[#FBBF24]" />
                                ) : (
                                  <Square className="w-3 h-3 text-[var(--accent-blue)]" />
                                )}
                                <span>
                                  {allInGroupSelected ? 'ยกเลิกทั้งเดือนนี้' : 'เลือกทั้งเดือนนี้'}
                                </span>
                              </button>
                            </div>
                          </div>
                        )}

                        {!isCollapsed && (
                          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                            {group.items.map((work) => {
                              const isSelected = selectedWorkIds.includes(work.id);
                              const dateInfo = workDateMap.get(work.id) || parseWorkDateInfo(work);
                              const typeMeta = getMediaTypeLabel(work.mediaType);
                              return (
                                <div
                                  key={work.id}
                                  onClick={() => {
                                    playDigitalSound('click');
                                    setPreviewWork(work);
                                  }}
                                  className={`group/card p-3 rounded-[8px] border transition-all flex gap-3.5 cursor-pointer ${
                                    isSelected
                                      ? 'bg-[var(--accent-blue)]/10 border-[var(--border-default)]'
                                      : 'bg-[var(--surface-alt)] border-[var(--border-default)] hover:border-[var(--border-default)] hover:bg-[var(--surface-alt)]'
                                  } `}
                                  title="คลิกเพื่อดูรายละเอียดหรือคลิปวิดีโอ"
                                >
                                  {/* Multi-select Checkbox (Dedicated for Bulk Delete Selection) */}
                                  <div className="flex items-start pt-1 shrink-0">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        toggleWorkSelection(work.id);
                                      }}
                                      aria-label={isSelected ? `ยกเลิกเลือก ${work.title}` : `เลือก ${work.title}`}
                                      title="เลือกเพื่อลบรายการ"
                                      className={`w-5 h-5 rounded-md border flex items-center justify-center transition-all cursor-pointer ${
                                        isSelected
                                          ? 'bg-[var(--accent-blue)] border-[var(--border-default)] text-white'
                                          : 'bg-[var(--surface-alt)] border-[var(--border-default)] text-transparent hover:border-[var(--border-default)]'
                                      } `}
                                    >
                                      <Check className="w-3.5 h-3.5 stroke-[3]" />
                                    </button>
                                  </div>

                                  <div className="relative w-24 sm:w-28 h-24 shrink-0 rounded-[4px] overflow-hidden border border-[var(--border-default)] bg-[var(--surface-alt)]">
                                    <img
                                      src={work.imageUrl}
                                      alt={work.title}
                                      loading="lazy"
                                      className="w-full h-full object-cover group-hover/card:scale-105 transition-transform duration-300"
                                      onError={(e) => {
                                        const target = e.target as HTMLImageElement;
                                        target.onerror = null;
                                        target.src = '/assets/images/sai_audit_hero_1791689796943.jpg';
                                      }}
                                    />
                                    {(work.mediaType === 'video' || Boolean(getAdminYouTubeEmbedUrl(work.videoUrl || work.linkUrl))) && (
                                      <span className="absolute inset-0 flex items-center justify-center bg-black/35 group-hover/card:bg-black/20 transition-colors">
                                        <span className="w-8 h-8 rounded-full bg-[var(--surface-alt)] text-white flex items-center justify-center">
                                          <Play className="w-3.5 h-3.5 fill-white translate-x-0.5" />
                                        </span>
                                      </span>
                                    )}
                                  </div>

                                  <div className="flex-1 min-w-0 flex flex-col justify-between">
                                    <div>
                                      <div className="flex items-center justify-between gap-2 text-[11px] text-[var(--accent-blue)] mb-1">
                                        <span className="truncate">{work.category}</span>
                                        <span className="text-[var(--text-body)] shrink-0 font-mono text-xs">
                                          {dateInfo.formattedDate}
                                        </span>
                                      </div>
                                      <h4 className="text-xs font-semibold text-[var(--text-heading)] line-clamp-1 group-hover/card:text-[var(--accent-blue)] transition-colors">
                                        {work.title}
                                      </h4>
                                      <p className="text-xs text-[var(--text-body)] line-clamp-2 mt-1">
                                        {work.description}
                                      </p>
                                    </div>
                                    <div className="flex items-center justify-between pt-2 border-t border-[var(--border-default)] mt-1.5 gap-2">
                                      <div className="flex items-center gap-2 min-w-0">
                                        <span className={`px-1.5 py-0.5 rounded border text-xs font-medium truncate ${typeMeta.badgeClass} `}>
                                          {typeMeta.label}
                                        </span>
                                        <span className="text-xs text-[var(--text-secondary)] shrink-0 hidden sm:inline">
                                          เข้าชม {work.views}
                                        </span>
                                      </div>
                                      <div className="flex items-center gap-1 shrink-0">
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            playDigitalSound('click');
                                            setPreviewWork(work);
                                          }}
                                          className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-[var(--accent-blue)]/15 hover:bg-[var(--accent-blue-hover)]/30 border border-[var(--border-default)] text-xs font-semibold text-white cursor-pointer"
                                          title="คลิกดูคลิปหรือรายละเอียดงาน"
                                        >
                                          <Eye className="w-3 h-3" />
                                          <span>ดูงาน</span>
                                        </button>
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            setEditingWork(work);
                                          }}
                                          className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-heading)] cursor-pointer"
                                          title="แก้ไข"
                                        >
                                          <Edit2 className="w-3.5 h-3.5" />
                                        </button>
                                        <button
                                          type="button"
                                          onClick={(e) => {
                                            e.stopPropagation();
                                            handleDeleteWork(work.id);
                                          }}
                                          className="p-1 text-[#DC2626] dark:text-[#F87171] hover:text-[#DC2626] dark:text-[#F87171] cursor-pointer"
                                          title="ลบรายการนี้"
                                        >
                                          <Trash2 className="w-3.5 h-3.5" />
                                        </button>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        )}
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* TAB: BUREAU GROUP WORKS (โครงสร้าง & ผลงานตาม 4 กลุ่มงาน) */}
          {activeTab === 'groupWorks' && (
            <div className="space-y-4">
              {(() => {
                const allGroupWorks = (data.groupWorks || []).filter(
                  (item) => item.groupId !== 'group-general-admin'
                );
                const visibleGroupWorks =
                  groupWorkFilter === 'all'
                    ? allGroupWorks
                    : allGroupWorks.filter((item) => item.groupId === groupWorkFilter);
                const allVisibleSelected =
                  visibleGroupWorks.length > 0 &&
                  visibleGroupWorks.every((item) => selectedGroupWorkIds.includes(item.id));

                return (
                  <>
                    <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)]">
                      <div>
                        <h3 className="text-sm font-semibold text-[var(--text-heading)] flex items-center gap-2">
                          <Network className="w-4 h-4 text-[#B45309] dark:text-[#FBBF24]" />
                          <span>ผลงานตามกลุ่มงาน (โครงสร้างสำนักประชาสัมพันธ์และสื่อสารองค์กร)</span>
                        </h3>
                        <p className="text-xs text-[var(--text-body)] mt-0.5">
                          เพิ่ม แก้ไข หรือลบ ภาพและรายละเอียดผลงานแยกตาม 3 กลุ่มงานหลัก
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        {visibleGroupWorks.length > 0 && (
                          <button
                            type="button"
                            onClick={() => handleToggleSelectAllGroupWorks(visibleGroupWorks)}
                            className={`flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] text-xs font-semibold border transition-colors cursor-pointer ${
                              allVisibleSelected
                                ? 'bg-[var(--accent-blue)]/20 border-[var(--border-default)] text-white'
                                : 'bg-[var(--surface-alt)] border-[var(--border-default)] text-[var(--text-body)] hover:border-[var(--border-default)] hover:text-[var(--text-heading)]'
                            } `}
                          >
                            {allVisibleSelected ? (
                              <CheckSquare className="w-3.5 h-3.5 text-[#B45309] dark:text-[#FBBF24]" />
                            ) : (
                              <Square className="w-3.5 h-3.5 text-[var(--accent-blue)]" />
                            )}
                            <span>{allVisibleSelected ? 'ยกเลิกเลือกทั้งหมด' : `เลือกทั้งหมด (${visibleGroupWorks.length})`}</span>
                          </button>
                        )}
                        {selectedGroupWorkIds.length > 0 && (
                          <button
                            type="button"
                            onClick={handleBulkDeleteGroupWorks}
                            className="flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-medium cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            <span>ลบที่เลือก ({selectedGroupWorkIds.length})</span>
                          </button>
                        )}
                        <button
                          type="button"
                          onClick={() =>
                            setEditingGroupWork({
                              groupId: groupWorkFilter === 'all' ? 'group-media-relations' : groupWorkFilter,
                              missionIndexes: [],
                              galleryImages: [],
                              title: '',
                              description: '',
                              imageUrl: '/src/assets/images/sai_press_photo_1791791796122.jpg',
                              workDate: new Date().toISOString().split('T')[0],
                              linkUrl: '',
                              badge: '',
                              mediaType: 'photo',
                            })
                          }
                          className="flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-[var(--accent-blue)] hover:bg-[var(--accent-blue-hover)] text-white text-xs font-medium transition-colors cursor-pointer"
                        >
                          <Plus className="w-3.5 h-3.5" />
                          <span>เพิ่มผลงานกลุ่มงาน</span>
                        </button>
                      </div>
                    </div>

                    {/* Group Filter Tabs */}
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => setGroupWorkFilter('all')}
                        className={`px-3 py-1.5 rounded-[4px] text-xs font-medium border transition-colors cursor-pointer ${
                          groupWorkFilter === 'all'
                            ? 'bg-[var(--accent-blue)]/20 border-[var(--border-default)] text-white'
                            : 'bg-[var(--surface-alt)] border-[var(--border-default)] text-[var(--text-body)] hover:border-[var(--border-default)]'
                        } `}
                      >
                        ทุกกลุ่มงาน ({allGroupWorks.length})
                      </button>
                      {BUREAU_GROUPS_WITH_WORKS.map((g) => {
                        const directCount = allGroupWorks.filter((w) => w.groupId === g.id).length;
                        const mediaLibCount = data.publishedWorks.filter((w) => w.bureauGroup === g.id).length;
                        const heroCount = (data.heroStories || []).filter((s) => s.bureauGroup === g.id).length;
                        const clipCount = (data.viralClips || []).filter((c) => c.bureauGroup === g.id).length;
                        const linkedExtra = mediaLibCount + heroCount + clipCount;
                        return (
                          <button
                            key={g.id}
                            type="button"
                            onClick={() => setGroupWorkFilter(g.id)}
                            className={`px-3 py-1.5 rounded-[4px] text-xs font-medium border transition-colors cursor-pointer ${
                              groupWorkFilter === g.id
                                ? 'bg-[var(--accent-blue)]/20 border-[var(--border-default)] text-white'
                                : 'bg-[var(--surface-alt)] border-[var(--border-default)] text-[var(--text-body)] hover:border-[var(--border-default)]'
                            } `}
                          >
                            {g.order}. {g.shortName} ({directCount}
                            {linkedExtra > 0 ? ` + ${linkedExtra} เชื่อมโยง` : ''})
                          </button>
                        );
                      })}
                    </div>

                    {visibleGroupWorks.length === 0 ? (
                      <div className="text-center py-12 px-4 rounded-[8px] border border-dashed border-[var(--border-default)] text-[var(--text-secondary)] text-xs">
                        ยังไม่มีผลงานในหมวดนี้ สามารถกดปุ่ม "เพิ่มผลงานกลุ่มงาน" เพื่อเพิ่มภาพและรายละเอียดได้ทันที
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                        {visibleGroupWorks.map((item) => {
                          const isSelected = selectedGroupWorkIds.includes(item.id);
                          return (
                            <div
                              key={item.id}
                              onClick={() => toggleGroupWorkSelection(item.id)}
                              className={`p-3 rounded-[8px] border transition-all flex gap-3.5 select-none cursor-pointer ${
                                isSelected
                                  ? 'bg-[var(--accent-blue)]/10 border-[var(--border-default)]'
                                  : 'bg-[var(--surface-alt)] border-[var(--border-default)] hover:border-[var(--border-default)]'
                              } `}
                            >
                              <div className="flex items-start pt-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={(e) => {
                                    e.stopPropagation();
                                    toggleGroupWorkSelection(item.id);
                                  }}
                                  className={`w-5 h-5 rounded-md border flex items-center justify-center transition-all cursor-pointer ${
                                    isSelected
                                      ? 'bg-[var(--accent-blue)] border-[var(--border-default)] text-white'
                                      : 'bg-[var(--surface-alt)] border-[var(--border-default)] text-transparent hover:border-[var(--border-default)]'
                                  } `}
                                >
                                  <Check className="w-3.5 h-3.5 stroke-[3]" />
                                </button>
                              </div>
                              <img
                                src={item.imageUrl}
                                alt={item.title}
                                className="w-24 sm:w-28 h-24 object-cover rounded-[4px] shrink-0 border border-[var(--border-default)]"
                                onError={(e) => {
                                  const target = e.target as HTMLImageElement;
                                  target.onerror = null;
                                  target.src = '/assets/images/sai_audit_hero_1791689796943.jpg';
                                }}
                              />
                              <div className="flex-1 min-w-0 flex flex-col justify-between">
                                <div>
                                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#B45309] dark:text-[#FBBF24] mb-1">
                                    <span className="truncate font-semibold">{getBureauGroupLabel(item.groupId)}</span>
                                    <span className="text-[var(--text-secondary)] shrink-0">{item.workDate}</span>
                                  </div>
                                  <h4 className="text-xs font-semibold text-[var(--text-heading)] line-clamp-1">{item.title}</h4>
                                  <p className="text-xs text-[var(--text-body)] line-clamp-2 mt-1">{item.description}</p>
                                </div>
                                <div className="flex items-center justify-between pt-2 border-t border-[var(--border-default)] gap-2">
                                  <div className="flex items-center gap-1.5 min-w-0 flex-wrap">
                                    <span className="text-xs text-[var(--text-secondary)] truncate max-w-[120px]">
                                      {item.badge || item.mediaType || 'photo'}
                                    </span>
                                    {item.missionIndexes && item.missionIndexes.length > 0 && (
                                      <span className="text-xs px-1.5 py-0.2 rounded bg-[var(--accent-blue)]/15 text-white border border-[var(--border-default)]">
                                        ภารกิจ {item.missionIndexes.join(',')}
                                      </span>
                                    )}
                                    {item.galleryImages && item.galleryImages.length > 0 && (
                                      <span className="text-xs px-1.5 py-0.2 rounded bg-[var(--accent-blue)]/15 text-white border border-[var(--border-default)]">
                                        +{item.galleryImages.length} ภาพ
                                      </span>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        setGalleryUrlInput('');
                                        setEditingGroupWork(item);
                                      }}
                                      className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-heading)] cursor-pointer"
                                      title="แก้ไข"
                                    >
                                      <Edit2 className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleDeleteGroupWork(item.id);
                                      }}
                                      className="p-1 text-[#DC2626] dark:text-[#F87171] hover:text-[#DC2626] dark:text-[#F87171] cursor-pointer"
                                      title="ลบรายการนี้"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              </div>
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </>
                );
              })()}
            </div>
          )}

          {/* TAB 3: VIRAL CLIPS */}
          {activeTab === 'clips' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)]">
                <div>
                  <h3 className="text-sm font-semibold text-[var(--text-heading)]">
                    คลิปไวรัลและสื่อวิดีโอยอดนิยม
                  </h3>
                  <p className="text-xs text-[var(--text-body)]">
                    แสดงบนหน้าแรก พร้อมระยะเวลาและยอดผู้เข้าชม
                  </p>
                </div>
                <button
                  onClick={() =>
                    setEditingClip({
                      title: '',
                      creator: 'PR - SAI Thailand',
                      views: '100K',
                      duration: '01:30',
                      thumbnail: '/src/assets/images/sai_public_campaign_1791689820118.jpg',
                      linkUrl: 'https://youtube.com',
                      highlight: 'คลิปใหม่ล่าสุด',
                    })
                  }
                  className="flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-[var(--accent-blue)] hover:bg-[var(--accent-blue-hover)] text-white text-xs font-medium transition-colors"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>เพิ่มคลิปไวรัล</span>
                </button>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                {data.viralClips.map((clip) => (
                  <div
                    key={clip.id}
                    className="p-3 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] flex flex-col justify-between"
                  >
                    <div>
                      <div className="relative aspect-video rounded-[4px] overflow-hidden mb-2 border border-[var(--border-default)]">
                        <img
                          src={clip.thumbnail}
                          alt={clip.title}
                          className="w-full h-full object-cover"
                        />
                        <span className="absolute bottom-1 right-1 px-1.5 py-0.5 rounded bg-black/80 text-xs text-white font-mono">
                          {clip.duration}
                        </span>
                      </div>
                      <h4 className="text-xs font-semibold text-[var(--text-heading)] line-clamp-2">
                        {clip.title}
                      </h4>
                      <p className="text-[11px] text-[var(--text-body)] mt-1">{clip.highlight}</p>
                    </div>
                    <div className="flex items-center justify-between pt-2 border-t border-[var(--border-default)] mt-2">
                      <span className="text-xs text-[var(--accent-blue)] font-medium">
                        {clip.views} views
                      </span>
                      <div className="flex items-center gap-1">
                        <button
                          onClick={() => setEditingClip(clip)}
                          className="p-1 text-[var(--text-secondary)] hover:text-[var(--text-heading)]"
                        >
                          <Edit2 className="w-3.5 h-3.5" />
                        </button>
                        <button
                          onClick={() => handleDeleteClip(clip.id)}
                          className="p-1 text-[#DC2626] dark:text-[#F87171] hover:text-[#DC2626] dark:text-[#F87171]"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

          {/* TAB 4: INCIDENT TIMELINE */}
          {activeTab === 'timeline' && (
            <div className="space-y-4">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 p-4 rounded-[8px] bg-[#0e162d] border border-[var(--border-default)]">
                <div>
                  <div className="flex items-center gap-2 mb-1">
                    <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626]" />
                    <h3 className="text-sm font-medium text-[var(--text-heading)]">
                      ไทม์ไลน์สถานการณ์ฉุกเฉินและวิศวกรรมโครงสร้าง (3D Interactive Timeline)
                    </h3>
                  </div>
                  <p className="text-xs text-[var(--text-body)]">
                    จัดการบล็อกช่วงเวลาแบบ 3D (เหมือนภาพแนบ Visme) ข้อความกระชับบนไทม์ไลน์ และเปิดการ์ดรายงานสมบูรณ์พร้อมภาพ/คลิป/แชร์
                  </p>
                </div>
                <button
                  onClick={() =>
                    setEditingMilestone({
                      shortTitle: `${new Date().getFullYear() + 543}`,
                      date: 'ตุลาคม 2569',
                      time: 'ล่าสุด',
                      phase: 'มาตรการตรวจสอบ',
                      title: '',
                      description: '',
                      fullStatement: '',
                      status: 'กำลังปฏิบัติการ',
                      imageUrl: '/src/assets/images/sai_building_inspection_1791689807795.jpg',
                      videoUrl: '',
                      mediaType: 'photo',
                      technicalDetails: 'วิศวกรผู้เชี่ยวชาญเข้าตรวจสอบต่อเนื่อง',
                      referenceTitle: '',
                      referenceUrl: '',
                      colorAccent: 'orange',
                      icon: 'lightbulb',
                    })
                  }
                  className="flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-medium transition-all cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>เพิ่มช่วงไทม์ไลน์ 3D</span>
                </button>
              </div>

              <div className="space-y-3">
                {data.incidentTimeline.map((item, idx) => (
                  <div
                    key={item.id}
                    className="p-4 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] hover:border-[var(--border-default)] flex flex-col sm:flex-row items-start justify-between gap-4 transition-all"
                  >
                    <div className="flex items-start gap-3.5">
                      {/* Milestone Block Tag with Color */}
                      <div className="flex flex-col items-center gap-1 shrink-0">
                        <span className="px-2.5 py-1 rounded-[4px] bg-[#DC2626] hover:bg-[#B91C1C] text-white font-mono font-medium text-xs">
                          {item.shortTitle || `0${idx + 1}`}
                        </span>
                        <span className="text-xs text-[var(--text-secondary)] font-mono">
                          ลำดับ {idx + 1}
                        </span>
                      </div>

                      <div>
                        <div className="flex items-center gap-2 mb-1 flex-wrap">
                          <span className="text-[11px] text-[#DC2626] dark:text-[#F87171] font-medium px-2 py-0.5 rounded bg-[var(--surface-alt)] border border-[var(--border-default)]">
                            {item.phase}
                          </span>
                          <span className="text-[var(--text-secondary)]">·</span>
                          <span className="text-[11px] text-[var(--text-body)] font-semibold">
                            {item.date} {item.time}
                          </span>
                          <span className="text-[var(--text-secondary)]">·</span>
                          <span className="text-xs px-2 py-0.5 rounded-full bg-[var(--surface-alt)] text-[#15803D] dark:text-[#4ADE80] border border-[var(--border-default)]">
                            {item.status}
                          </span>
                          {item.mediaType === 'video' ? (
                            <span className="text-xs px-2 py-0.5 rounded bg-[var(--surface-alt)] text-[var(--accent-blue)] border border-[var(--border-default)]">
                              🎬 มีคลิปวิดีโอ
                            </span>
                          ) : (
                            <span className="text-xs px-2 py-0.5 rounded bg-[var(--accent-blue)]/20 text-white border border-[var(--border-default)]">
                              📷 ภาพนิ่ง
                            </span>
                          )}
                          {item.colorAccent && (
                            <span className="text-xs px-2 py-0.5 rounded bg-[var(--surface-alt)] text-[var(--text-body)] border border-[var(--border-default)] font-mono">
                              โทนสี: {item.colorAccent}
                            </span>
                          )}
                        </div>

                        <h4 className="text-xs font-medium text-[var(--text-heading)] mb-1">{item.title}</h4>
                        <p className="text-xs text-[var(--text-body)] mb-2 line-clamp-2">{item.description}</p>
                        
                        {item.fullStatement && (
                          <div className="text-[11px] text-[var(--text-body)] bg-black/40 p-2 rounded-[4px] border border-[var(--border-default)] mb-2 line-clamp-2">
                            <strong className="text-[#DC2626] dark:text-[#F87171]">รายงานสมบูรณ์:</strong> {item.fullStatement}
                          </div>
                        )}

                        <p className="text-[11px] text-[var(--text-secondary)] bg-[var(--surface-alt)] p-2 rounded-[4px] border border-[var(--border-default)] font-mono">
                          <strong className="text-[#B45309] dark:text-[#FBBF24]">วิศวกรรม วสท.:</strong> {item.technicalDetails}
                        </p>
                      </div>
                    </div>

                    <div className="flex items-center gap-1.5 shrink-0">
                      <div className="flex flex-col gap-1 mr-1">
                        <button
                          type="button"
                          onClick={() => handleMoveMilestone(idx, 'up')}
                          disabled={idx === 0}
                          title="เลื่อนขึ้น"
                          className="p-1 text-[var(--text-secondary)] hover:text-[#DC2626] dark:text-[#F87171] disabled:opacity-25 hover:bg-[var(--border-default)] rounded transition-colors"
                        >
                          <ArrowUp className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => handleMoveMilestone(idx, 'down')}
                          disabled={idx === data.incidentTimeline.length - 1}
                          title="เลื่อนลง"
                          className="p-1 text-[var(--text-secondary)] hover:text-[#DC2626] dark:text-[#F87171] disabled:opacity-25 hover:bg-[var(--border-default)] rounded transition-colors"
                        >
                          <ArrowDown className="w-3.5 h-3.5" />
                        </button>
                      </div>
                      <button
                        onClick={() => setEditingMilestone(item)}
                        className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-heading)] rounded hover:bg-[var(--surface-alt)]"
                        title="แก้ไขโหนดไทม์ไลน์"
                      >
                        <Edit2 className="w-3.5 h-3.5" />
                      </button>
                      <button
                        onClick={() => handleDeleteMilestone(item.id)}
                        className="p-1.5 text-[#DC2626] dark:text-[#F87171] hover:text-[#DC2626] dark:text-[#F87171] rounded hover:bg-[var(--border-default)]"
                        title="ลบโหนดไทม์ไลน์"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}

        </div>

        {/* Modal: Edit Hero Story - Scrollable & Sticky Action Buttons */}
        {editingStory && (
          <div
            className="fixed inset-0 dialog-backdrop flex items-center justify-center p-3 sm:p-5 z-[70] overflow-y-auto animate-fadeIn"
          >
            <div className="w-full max-w-2xl max-h-[92vh] bg-[var(--surface-bg)] border border-[var(--border-default)] rounded-[8px] flex flex-col overflow-hidden my-auto">
              {/* Pinned Sticky Header */}
              <div className="px-5 py-3.5 sm:py-4 border-b border-[var(--border-default)] bg-[var(--surface-alt)] flex items-center justify-between shrink-0">
                <div className="flex items-center gap-2.5">
                  <div className="p-2 rounded-[8px] bg-[var(--accent-blue)]/20 border border-[var(--border-default)] text-white">
                    <Radio className="w-4 h-4 text-[var(--accent-blue)]" />
                  </div>
                  <div>
                    <div className="text-xs font-medium text-[var(--accent-blue)] uppercase tracking-widest font-mono">
                      Hero Carousel Story Editor
                    </div>
                    <h3 className="text-sm sm:text-base font-medium text-[var(--text-heading)] tracking-tight">
                      {editingStory.id ? 'แก้ไขภาพข่าวม้าหมุน (Hero Story)' : 'เพิ่มภาพข่าวม้าหมุน (สูงสุด 10 เรื่อง)'}
                    </h3>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingStory(null)}
                  className="p-1.5 rounded-[8px] text-[var(--text-secondary)] hover:text-[var(--text-heading)] hover:bg-[var(--surface-alt)] transition-colors cursor-pointer"
                  title="ปิดหน้าต่าง (ยกเลิก)"
                >
                  <X className="w-5 h-5" />
                </button>
              </div>

              {/* Form with Scrollable Content Body & Sticky Footer */}
              <form onSubmit={handleSaveStory} className="flex flex-col flex-1 overflow-hidden">
                {/* Scrollable Content Body */}
                <div className="p-4 sm:p-6 overflow-y-auto space-y-4 flex-1 overscroll-contain">
                  <div>
                    <label className="block text-[11px] font-semibold text-[var(--text-body)] mb-1">
                      หัวข้อข่าว / ภาพข่าว <span className="text-[#DC2626] dark:text-[#F87171]">*</span>
                    </label>
                    <input
                      type="text"
                      value={editingStory.title || ''}
                      onChange={(e) => setEditingStory({ ...editingStory, title: e.target.value })}
                      required
                      placeholder="เช่น ข่าวภาพนิ่ง: คณะผู้บริหารและผู้ตรวจเงินแผ่นดินลงพื้นที่..."
                      className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-xs text-[var(--text-heading)] placeholder:text-[var(--text-secondary)] outline-none focus:border-[var(--accent-blue)]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-semibold text-[var(--text-body)] mb-1">
                      ข้อความรายละเอียด / สรุปข่าว <span className="text-[#DC2626] dark:text-[#F87171]">*</span>
                    </label>
                    <textarea
                      rows={3}
                      value={editingStory.subtitle || ''}
                      onChange={(e) => setEditingStory({ ...editingStory, subtitle: e.target.value })}
                      required
                      placeholder="สรุปสาระสำคัญของข่าวเพื่อแสดงในภาพม้าหมุนและในอีเมลแจ้งเตือน..."
                      className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-xs text-[var(--text-heading)] placeholder:text-[var(--text-secondary)] outline-none focus:border-[var(--accent-blue)] leading-relaxed"
                    />
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-[var(--text-body)] mb-1">
                        หมวดหมู่ / แผนก <span className="text-[#DC2626] dark:text-[#F87171]">*</span>
                      </label>
                      <input
                        type="text"
                        value={editingStory.category || ''}
                        onChange={(e) => setEditingStory({ ...editingStory, category: e.target.value })}
                        required
                        placeholder="เช่น ข่าวภาพนิ่ง / ภาพกิจกรรม, นโยบาย สตง."
                        className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-xs text-[var(--text-heading)] placeholder:text-[var(--text-secondary)] outline-none focus:border-[var(--accent-blue)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[var(--text-body)] mb-1">
                        ป้ายกำกับ (Badge)
                      </label>
                      <input
                        type="text"
                        value={editingStory.badge || ''}
                        onChange={(e) => setEditingStory({ ...editingStory, badge: e.target.value })}
                        placeholder="เช่น 📷 ข่าวภาพนิ่ง, 📊 Infographic"
                        className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-xs text-[var(--text-heading)] placeholder:text-[var(--text-secondary)] outline-none focus:border-[var(--accent-blue)]"
                      />
                    </div>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] font-semibold text-[var(--text-body)] mb-1">
                        วันที่เผยแพร่
                      </label>
                      <input
                        type="text"
                        value={editingStory.date || ''}
                        onChange={(e) => setEditingStory({ ...editingStory, date: e.target.value })}
                        placeholder="เช่น 18 ตุลาคม 2569"
                        className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-xs text-[var(--text-heading)] placeholder:text-[var(--text-secondary)] outline-none focus:border-[var(--accent-blue)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[var(--text-body)] mb-1">
                        ลิงก์ข่าว (URL ปลายทาง) <span className="text-[#DC2626] dark:text-[#F87171]">*</span>
                      </label>
                      <input
                        type="text"
                        value={editingStory.linkUrl || ''}
                        onChange={(e) => setEditingStory({ ...editingStory, linkUrl: e.target.value })}
                        required
                        placeholder="#incident-timeline หรือ https://..."
                        className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-xs text-[var(--text-heading)] placeholder:text-[var(--text-secondary)] outline-none focus:border-[var(--accent-blue)] font-mono"
                      />
                    </div>
                  </div>

                  {/* Link Story to Bureau Group & Missions */}
                  <div className="p-3 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] space-y-2.5">
                    <div>
                      <label className="block text-[11px] font-semibold text-[#B45309] dark:text-[#FBBF24] mb-1">
                        เชื่อมโยงเข้าหน้า "โครงสร้างและภารกิจ" (เลือกกลุ่มงานเจ้าของข่าว - ไม่บังคับ)
                      </label>
                      <select
                        value={editingStory.bureauGroup || ''}
                        onChange={(e) =>
                          setEditingStory({
                            ...editingStory,
                            bureauGroup: (e.target.value || undefined) as BureauGroupId | undefined,
                            missionIndexes: [],
                          })
                        }
                        className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-xs text-[var(--text-heading)] outline-none focus:border-[var(--accent-blue)]"
                      >
                        <option value="">-- ไม่ระบุกลุ่มงาน (แสดงเฉพาะบน Highlight) --</option>
                        {BUREAU_GROUPS_WITH_WORKS.map((g) => (
                          <option key={g.id} value={g.id}>
                            กลุ่มงานที่ {g.order}: {g.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    {editingStory.bureauGroup && (
                      <div className="space-y-1.5">
                        <span className="block text-xs text-[var(--text-body)] font-semibold">
                          แท็กภารกิจที่เกี่ยวข้อง (เพื่อให้กรองดูผลงานรายภารกิจได้):
                        </span>
                        <div className="space-y-1">
                          {(getBureauGroupById(editingStory.bureauGroup)?.missions || []).map((mText, idx) => {
                            const mNum = idx + 1;
                            const checked = (editingStory.missionIndexes || []).includes(mNum);
                            return (
                              <label
                                key={mNum}
                                className="flex items-start gap-2 text-[11px] text-[var(--text-body)] cursor-pointer hover:text-[var(--text-heading)]"
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => {
                                    const current = editingStory.missionIndexes || [];
                                    const next = checked
                                      ? current.filter((n) => n !== mNum)
                                      : [...current, mNum].sort((a, b) => a - b);
                                    setEditingStory({ ...editingStory, missionIndexes: next });
                                  }}
                                  className="mt-0.5 accent-amber-400"
                                />
                                <span>
                                  <strong className="text-[#B45309] dark:text-[#FBBF24]">{mNum}.</strong> {mText}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>

                  {/* COVER IMAGE SELECTOR WITH LOCAL UPLOAD & AI GENERATOR */}
                  <div className="space-y-3 pt-3 border-t border-[var(--border-default)]">
                    <div className="flex items-center justify-between">
                      <label className="block text-[11px] font-medium text-[var(--accent-blue)]">
                        รูปภาพ COVER ข่าว (สัดส่วน 16:9 แนวนอน)
                      </label>
                      <span className="text-xs text-[var(--text-secondary)]">เลือกจากเครื่อง / AI สร้าง / ใส่ URL</span>
                    </div>

                    {/* Hidden file input */}
                    <input
                      type="file"
                      ref={coverFileInputRef}
                      onChange={handleCoverFileUpload}
                      accept="image/*"
                      className="hidden"
                    />

                    {/* Two Main Actions: Upload from Device & AI Cover Generator */}
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                      <button
                        type="button"
                        onClick={() => coverFileInputRef.current?.click()}
                        disabled={isUploadingCover}
                        className="p-2.5 rounded-[8px] bg-[var(--surface-alt)] hover:bg-[var(--border-default)] border border-[var(--border-default)] text-[var(--accent-blue)] text-xs font-semibold flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-95 disabled:opacity-50"
                      >
                        <Upload className={`w-4 h-4 text-[var(--accent-blue)] ${isUploadingCover ? 'animate-bounce' : ''} `} />
                        <span>{isUploadingCover ? 'กำลังโหลดภาพ...' : '📁 เลือกภาพจากเครื่อง (Upload)'}</span>
                      </button>

                      <button
                        type="button"
                        onClick={() => {
                          playDigitalSound('select');
                          setShowAiCoverModal(true);
                        }}
                        className="p-2.5 rounded-[8px] bg-[var(--surface-alt)] hover:bg-[var(--border-default)] border border-[var(--border-default)] text-[#B45309] dark:text-[#FBBF24] text-xs font-medium flex items-center justify-center gap-2 transition-all cursor-pointer active:scale-95"
                      >
                        <Sparkles className="w-4 h-4 text-[#B45309] dark:text-[#FBBF24] animate-spin" />
                        <span>✨ ให้ AI สร้างภาพ COVER</span>
                      </button>
                    </div>

                    {/* Upload Success Notice */}
                    {uploadCoverSuccess && (
                      <div className="p-2.5 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] text-[#15803D] dark:text-[#4ADE80] text-xs flex items-center gap-2 animate-fadeIn">
                        <Check className="w-4 h-4 text-[#15803D] dark:text-[#4ADE80] shrink-0" />
                        <span>{uploadCoverSuccess}</span>
                      </div>
                    )}

                    {/* Live Cover Preview */}
                    {editingStory.imageUrl && (
                      <div className="relative aspect-video rounded-[8px] overflow-hidden border border-[var(--border-default)] bg-black/60 group">
                        <img
                          src={editingStory.imageUrl}
                          alt="Story Cover Preview"
                          className="w-full h-full object-cover"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.onerror = null;
                            target.src = '/assets/images/sai_digital_network_1791693065277.jpg';
                          }}
                        />
                        <div className="absolute top-2 left-2 px-2 py-0.5 rounded text-xs font-medium bg-black/75 text-white border border-[var(--border-default)] font-mono">
                          16:9 Cover Preview
                        </div>
                        <button
                          type="button"
                          onClick={() => setEditingStory({ ...editingStory, imageUrl: '' })}
                          className="absolute top-2 right-2 p-1.5 rounded-full bg-black/70 hover:bg-[#B91C1C] text-white/90 hover:text-white transition-colors cursor-pointer"
                          title="ลบ/เปลี่ยนรูปภาพ"
                        >
                          <X className="w-4 h-4" />
                        </button>
                      </div>
                    )}

                    {/* Manual URL Input */}
                    <div>
                      <label className="block text-xs text-[var(--text-secondary)] mb-1">
                        หรือพิมพ์ / วางลิงก์รูปภาพ (Image URL)
                      </label>
                      <input
                        type="text"
                        value={editingStory.imageUrl || ''}
                        onChange={(e) => setEditingStory({ ...editingStory, imageUrl: e.target.value })}
                        placeholder="https://... หรือ /src/assets/images/..."
                        required
                        className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-xs text-[var(--text-heading)] placeholder:text-[var(--text-secondary)] outline-none focus:border-[var(--accent-blue)] font-mono"
                      />
                    </div>

                    {/* Preset Quick Selection Buttons */}
                    <div>
                      <span className="text-xs text-[var(--text-secondary)] block mb-1.5">หรือคลิกเลือกจากภาพแนะนำ สตง. (8K):</span>
                      <div className="flex flex-wrap gap-1.5">
                        <button
                          type="button"
                          onClick={() =>
                            setEditingStory({
                              ...editingStory,
                              imageUrl: '/src/assets/images/sai_hero_inspection_1792297056517.jpg',
                            })
                          }
                          className="text-xs px-2.5 py-1 rounded-[4px] bg-[var(--surface-alt)] hover:bg-[var(--border-default)] text-[#15803D] dark:text-[#4ADE80] border border-[var(--border-default)] transition-colors cursor-pointer"
                        >
                          📸 ตรวจงานโครงสร้างและแบบแปลน (8K ภาพจริง)
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setEditingStory({
                              ...editingStory,
                              imageUrl: '/src/assets/images/sai_digital_audit_ai_1792297056483.jpg',
                            })
                          }
                          className="text-xs px-2.5 py-1 rounded-[4px] bg-[var(--accent-blue)]/15 hover:bg-[var(--accent-blue-hover)]/25 text-white border border-[var(--border-default)] transition-colors cursor-pointer"
                        >
                          🌐 ศูนย์ข้อมูล Digital Audit & AI (8K)
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setEditingStory({
                              ...editingStory,
                              imageUrl: '/src/assets/images/sai_press_photo_1791791796122.jpg',
                            })
                          }
                          className="text-xs px-2.5 py-1 rounded-[4px] bg-[var(--surface-alt)] hover:bg-[var(--surface-alt)] text-[var(--accent-blue)] border border-[var(--border-default)] transition-colors cursor-pointer"
                        >
                          📷 แถลงข่าว คณะผู้บริหาร
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setEditingStory({
                              ...editingStory,
                              imageUrl: '/src/assets/images/sai_infographic_stats_1791791809566.jpg',
                            })
                          }
                          className="text-xs px-2.5 py-1 rounded-[4px] bg-[var(--accent-blue)]/15 hover:bg-[var(--accent-blue-hover)]/25 text-white border border-[var(--border-default)] transition-colors cursor-pointer"
                        >
                          📊 Infographic สรุปผลสัมฤทธิ์
                        </button>
                        <button
                          type="button"
                          onClick={() =>
                            setEditingStory({
                              ...editingStory,
                              imageUrl: '/src/assets/images/sai_earth_hologram_1791693076088.jpg',
                            })
                          }
                          className="text-xs px-2.5 py-1 rounded-[4px] bg-[var(--surface-alt)] hover:bg-[var(--surface-alt)] text-purple-300 border border-[var(--border-default)] transition-colors cursor-pointer"
                        >
                          🌐 โลกโฮโลกราฟิก เชื่อมต่อไทย
                        </button>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Pinned Sticky Footer - ALWAYS VISIBLE, NEVER CUT OFF */}
                <div className="px-5 py-3.5 border-t border-[var(--border-default)] bg-[var(--surface-alt)] flex items-center justify-between shrink-0">
                  <div className="text-[11px] text-[var(--text-secondary)]">
                    {editingStory.id ? (
                      <span className="text-[var(--accent-blue)] font-medium">กำลังแก้ไข ID: {editingStory.id}</span>
                    ) : (
                      <span className="text-[#15803D] dark:text-[#4ADE80] font-medium">+ เพิ่มข่าวใหม่</span>
                    )}
                  </div>
                  <div className="flex items-center gap-2.5">
                    <button
                      type="button"
                      onClick={() => setEditingStory(null)}
                      className="px-4 py-2 text-xs text-[var(--text-body)] hover:text-[var(--text-heading)] hover:bg-[var(--surface-alt)] rounded-[8px] border border-[var(--border-default)] transition-colors cursor-pointer"
                    >
                      ยกเลิก
                    </button>
                    <button
                      type="submit"
                      className="px-5 py-2 rounded-[8px] bg-[var(--accent-blue)] hover:bg-[var(--accent-blue-hover)] text-white text-xs font-medium active:scale-95 transition-all cursor-pointer flex items-center gap-1.5"
                    >
                      <Save className="w-4 h-4" />
                      <span>{editingStory.id ? 'บันทึกการแก้ไข' : 'บันทึกภาพข่าว'}</span>
                    </button>
                  </div>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Edit Knowledge Item */}
        {editingKb && (
          <div
            className="fixed inset-0 dialog-backdrop flex items-center justify-center p-3 sm:p-5 z-[70] overflow-y-auto animate-fadeIn"
          >
            <div className="w-full max-w-lg max-h-[92vh] bg-[var(--surface-bg)] border border-[var(--border-default)] rounded-[8px] flex flex-col overflow-hidden my-auto">
              <div className="px-5 py-3.5 border-b border-[var(--border-default)] bg-[var(--surface-alt)] flex items-center justify-between shrink-0">
                <h3 className="text-sm font-medium text-[var(--text-heading)] flex items-center gap-2">
                  <BookOpen className="w-4 h-4 text-[var(--accent-blue)]" />
                  <span>{editingKb.id ? 'แก้ไขข้อมูลคลังความรู้' : 'เพิ่มข้อมูลใหม่เข้าคลังความรู้'}</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingKb(null)}
                  className="p-1.5 rounded-[4px] text-[var(--text-secondary)] hover:text-[var(--text-heading)] hover:bg-[var(--surface-alt)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleSaveKb} className="flex flex-col flex-1 overflow-hidden">
                <div className="p-4 sm:p-5 overflow-y-auto space-y-3.5 flex-1 overscroll-contain">
                  <div>
                    <label className="block text-[11px] text-[var(--text-body)] mb-1 font-semibold">หัวข้อความรู้</label>
                    <input
                      type="text"
                      value={editingKb.title || ''}
                      onChange={(e) => setEditingKb({ ...editingKb, title: e.target.value })}
                      required
                      className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-xs text-[var(--text-heading)] outline-none focus:border-[var(--accent-blue)]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-[var(--text-body)] mb-1 font-semibold">หมวดหมู่</label>
                      <input
                        type="text"
                        value={editingKb.category || ''}
                        onChange={(e) => setEditingKb({ ...editingKb, category: e.target.value })}
                        required
                        className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-xs text-[var(--text-heading)] outline-none focus:border-[var(--accent-blue)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[var(--text-body)] mb-1 font-semibold">ประเภทที่มา</label>
                      <select
                        value={editingKb.sourceType || 'raw_text'}
                        onChange={(e) =>
                          setEditingKb({
                            ...editingKb,
                            sourceType: e.target.value as KnowledgeItem['sourceType'],
                          })
                        }
                        className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-xs text-[var(--text-heading)] outline-none focus:border-[var(--accent-blue)]"
                      >
                        <option value="raw_text">ข้อความดิบ (Raw Text)</option>
                        <option value="url">ลิงก์ URL</option>
                        <option value="pdf_summary">สรุป PDF</option>
                        <option value="infographic">อินโฟกราฟิก</option>
                      </select>
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] text-[var(--text-body)] mb-1 font-semibold">เนื้อหาความรู้</label>
                    <textarea
                      rows={4}
                      value={editingKb.content || ''}
                      onChange={(e) => setEditingKb({ ...editingKb, content: e.target.value })}
                      required
                      className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-xs text-[var(--text-heading)] leading-relaxed outline-none focus:border-[var(--accent-blue)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[var(--text-body)] mb-1 font-semibold">
                      URL อ้างอิง (ถ้ามี)
                    </label>
                    <input
                      type="url"
                      value={editingKb.sourceUrl || ''}
                      onChange={(e) => setEditingKb({ ...editingKb, sourceUrl: e.target.value })}
                      className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-xs text-[var(--text-heading)] outline-none focus:border-[var(--accent-blue)] font-mono"
                      placeholder="https://..."
                    />
                  </div>
                </div>
                <div className="px-5 py-3 border-t border-[var(--border-default)] bg-[var(--surface-alt)] flex justify-end gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setEditingKb(null)}
                    className="px-4 py-2 text-xs text-[var(--text-secondary)] hover:text-[var(--text-heading)] rounded-[8px] border border-[var(--border-default)]"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-[8px] bg-[var(--accent-blue)] hover:bg-cyan-300 text-white text-xs font-medium"
                  >
                    บันทึกข้อมูล
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Edit Published Work */}
        {editingWork && (
          <div
            className="fixed inset-0 dialog-backdrop flex items-center justify-center p-3 sm:p-5 z-[70] overflow-y-auto animate-fadeIn"
          >
            <div className="w-full max-w-lg max-h-[92vh] bg-[var(--surface-bg)] border border-[var(--border-default)] rounded-[8px] flex flex-col overflow-hidden my-auto">
              <div className="px-5 py-3.5 border-b border-[var(--border-default)] bg-[var(--surface-alt)] flex items-center justify-between shrink-0">
                <h3 className="text-sm font-medium text-[var(--text-heading)] flex items-center gap-2">
                  <Film className="w-4 h-4 text-[var(--accent-blue)]" />
                  <span>{editingWork.id ? 'แก้ไขผลงานเผยแพร่' : 'เพิ่มผลงานเผยแพร่ใหม่'}</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingWork(null)}
                  className="p-1.5 rounded-[4px] text-[var(--text-secondary)] hover:text-[var(--text-heading)] hover:bg-[var(--surface-alt)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleSaveWork} className="flex flex-col flex-1 overflow-hidden">
                <div className="p-4 sm:p-5 overflow-y-auto space-y-3.5 flex-1 overscroll-contain">
                  <div>
                    <label className="block text-[11px] text-[var(--text-body)] mb-1 font-semibold">ชื่อผลงาน / ข่าว</label>
                    <input
                      type="text"
                      value={editingWork.title || ''}
                      onChange={(e) => setEditingWork({ ...editingWork, title: e.target.value })}
                      required
                      className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-xs text-[var(--text-heading)] outline-none focus:border-[var(--accent-blue)]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-[var(--text-body)] mb-1 font-semibold">หมวดหมู่</label>
                      <input
                        type="text"
                        value={editingWork.category || ''}
                        onChange={(e) => setEditingWork({ ...editingWork, category: e.target.value })}
                        required
                        className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-xs text-[var(--text-heading)] outline-none focus:border-[var(--accent-blue)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[var(--text-body)] mb-1 font-semibold">รูปแบบสื่อ (Media Type)</label>
                      <select
                        value={editingWork.mediaType || 'photo'}
                        onChange={(e) => {
                          const nextMediaType = e.target.value as PublishedWork['mediaType'];
                          setEditingWork({
                            ...editingWork,
                            mediaType: nextMediaType,
                            resolution:
                              nextMediaType === 'video'
                                ? isShortVerticalVideoUrl(editingWork.linkUrl)
                                  ? '9:16'
                                  : editingWork.resolution === '9:16'
                                    ? '9:16'
                                    : '16:9'
                                : editingWork.resolution === '9:16' || editingWork.resolution === '16:9'
                                  ? '4:3'
                                  : editingWork.resolution,
                          });
                        }}
                        className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-xs text-[var(--text-heading)] outline-none focus:border-[var(--accent-blue)]"
                      >
                        <option value="photo">📷 ภาพนิ่ง (Photo)</option>
                        <option value="infographic">📊 อินโฟกราฟิก (Infographic)</option>
                        <option value="video">🎬 วิดีโอ & สารคดี / คลิปสั้น (Video)</option>
                        <option value="report">📄 รายงาน & ข้อเท็จจริง (Report)</option>
                      </select>
                    </div>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <div>
                      <label className="block text-[11px] text-[var(--text-body)] mb-1 font-semibold">สัดส่วนหน้าจอ (Layout)</label>
                      <select
                        value={
                          editingWork.resolution ||
                          (isShortVerticalVideoUrl(editingWork.linkUrl)
                            ? '9:16'
                            : editingWork.mediaType === 'video'
                              ? '16:9'
                              : '4:3')
                        }
                        onChange={(e) =>
                          setEditingWork({
                            ...editingWork,
                            resolution: e.target.value as PublishedWork['resolution'],
                          })
                        }
                        className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-xs text-[var(--text-heading)] outline-none focus:border-[var(--accent-blue)]"
                      >
                        <option value="9:16">📱 9:16 คลิปสั้นแนวตั้ง (Reels/Shorts)</option>
                        <option value="16:9">🎬 16:9 แนวนอน HD</option>
                        <option value="4:3">📷 4:3 ภาพนิ่ง / มาตรฐาน</option>
                        <option value="1:1">📊 1:1 จัตุรัส</option>
                        <option value="21:9">🎥 21:9 Cinema</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] text-[var(--text-body)] mb-1 font-semibold">ป้ายกำกับ (Badge)</label>
                      <input
                        type="text"
                        value={editingWork.badge || ''}
                        onChange={(e) => setEditingWork({ ...editingWork, badge: e.target.value })}
                        className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-xs text-[var(--text-heading)] outline-none focus:border-[var(--accent-blue)]"
                        placeholder="เช่น 🎬 YouTube Shorts, 📷 ภาพนิ่ง"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[var(--text-body)] mb-1 font-semibold">วันที่เผยแพร่ (จัดกลุ่มรายเดือน)</label>
                      <input
                        type="date"
                        value={editingWork.publishDate || new Date().toISOString().split('T')[0]}
                        onChange={(e) => setEditingWork({ ...editingWork, publishDate: e.target.value })}
                        className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-xs text-[var(--text-heading)] outline-none focus:border-[var(--accent-blue)] font-mono"
                      />
                    </div>
                  </div>
                  <div className="p-3 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] space-y-2.5">
                    <div>
                      <label className="block text-[11px] text-[#B45309] dark:text-[#FBBF24] mb-1 font-semibold">
                        เชื่อมโยงกับกลุ่มงานในโครงสร้างสำนัก (ไม่บังคับ)
                      </label>
                      <select
                        value={editingWork.bureauGroup || ''}
                        onChange={(e) =>
                          setEditingWork({
                            ...editingWork,
                            bureauGroup: (e.target.value || undefined) as BureauGroupId | undefined,
                            missionIndexes: [],
                          })
                        }
                        className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-xs text-[var(--text-heading)] outline-none focus:border-[var(--accent-blue)]"
                      >
                        <option value="">-- ไม่ระบุกลุ่มงาน (แสดงเฉพาะในคลังสื่อ) --</option>
                        {BUREAU_GROUPS_WITH_WORKS.map((g) => (
                          <option key={g.id} value={g.id}>
                            กลุ่มงานที่ {g.order}: {g.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    {editingWork.bureauGroup && (
                      <div className="space-y-1.5">
                        <span className="block text-xs text-[var(--text-body)] font-semibold">
                          แท็กภารกิจที่เกี่ยวข้อง:
                        </span>
                        <div className="space-y-1">
                          {(getBureauGroupById(editingWork.bureauGroup)?.missions || []).map((mText, idx) => {
                            const mNum = idx + 1;
                            const checked = (editingWork.missionIndexes || []).includes(mNum);
                            return (
                              <label
                                key={mNum}
                                className="flex items-start gap-2 text-[11px] text-[var(--text-body)] cursor-pointer hover:text-[var(--text-heading)]"
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => {
                                    const current = editingWork.missionIndexes || [];
                                    const next = checked
                                      ? current.filter((n) => n !== mNum)
                                      : [...current, mNum].sort((a, b) => a - b);
                                    setEditingWork({ ...editingWork, missionIndexes: next });
                                  }}
                                  className="mt-0.5 accent-amber-400"
                                />
                                <span>
                                  <strong className="text-[#B45309] dark:text-[#FBBF24]">{mNum}.</strong> {mText}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                  <div>
                    <label className="block text-[11px] text-[var(--text-body)] mb-1 font-semibold">คำอธิบายรายละเอียด</label>
                    <textarea
                      rows={3}
                      value={editingWork.description || ''}
                      onChange={(e) => setEditingWork({ ...editingWork, description: e.target.value })}
                      required
                      className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-xs text-[var(--text-heading)] outline-none focus:border-[var(--accent-blue)] leading-relaxed"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[var(--text-body)] mb-1 font-semibold">ลิงก์ผลงาน (URL)</label>
                    <input
                      type="url"
                      value={editingWork.linkUrl || ''}
                      onChange={(e) => {
                        const nextUrl = e.target.value;
                        const isShort = isShortVerticalVideoUrl(nextUrl);
                        setEditingWork({
                          ...editingWork,
                          linkUrl: nextUrl,
                          ...(isShort
                            ? { mediaType: 'video', resolution: '9:16' }
                            : {}),
                        });
                      }}
                      required
                      className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-xs text-[var(--text-heading)] outline-none focus:border-[var(--accent-blue)] font-mono"
                      placeholder="https://..."
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[var(--text-body)] mb-1 font-semibold">รูป Thumbnail URL</label>
                    <input
                      type="text"
                      value={editingWork.imageUrl || ''}
                      onChange={(e) => setEditingWork({ ...editingWork, imageUrl: e.target.value })}
                      required
                      className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-xs text-[var(--text-heading)] outline-none focus:border-[var(--accent-blue)] font-mono"
                    />
                    <div className="flex flex-wrap gap-1.5 mt-2">
                      <button
                        type="button"
                        onClick={() =>
                          setEditingWork({
                            ...editingWork,
                            imageUrl: '/src/assets/images/sai_press_photo_1791791796122.jpg',
                            mediaType: 'photo',
                          })
                        }
                        className="text-xs px-2.5 py-1 rounded-[4px] bg-[var(--surface-alt)] text-[#15803D] dark:text-[#4ADE80] border border-[var(--border-default)] hover:bg-[var(--border-default)] cursor-pointer"
                      >
                        📷 ภาพนิ่ง: คณะผู้ตรวจการ สตง.
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setEditingWork({
                            ...editingWork,
                            imageUrl: '/src/assets/images/sai_infographic_stats_1791791809566.jpg',
                            mediaType: 'infographic',
                          })
                        }
                        className="text-xs px-2.5 py-1 rounded-[4px] bg-[var(--accent-blue)]/15 text-white border border-[var(--border-default)] hover:bg-[var(--accent-blue-hover)]/25 cursor-pointer"
                      >
                        📊 Infographic สรุปงบประมาณ
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setEditingWork({
                            ...editingWork,
                            imageUrl: '/src/assets/images/sai_video_broadcast_1791791820641.jpg',
                            mediaType: 'video',
                          })
                        }
                        className="text-xs px-2.5 py-1 rounded-[4px] bg-[var(--surface-alt)] text-[#DC2626] dark:text-[#F87171] border border-[var(--border-default)] hover:bg-[var(--border-default)] cursor-pointer"
                      >
                        🎬 สตูดิโอวิดีโอ สตง.
                      </button>
                    </div>
                  </div>
                </div>
                <div className="px-5 py-3 border-t border-[var(--border-default)] bg-[var(--surface-alt)] flex justify-end gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setEditingWork(null)}
                    className="px-4 py-2 text-xs text-[var(--text-secondary)] hover:text-[var(--text-heading)] rounded-[8px] border border-[var(--border-default)]"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-[8px] bg-[var(--accent-blue)] hover:bg-cyan-300 text-white text-xs font-medium"
                  >
                    บันทึกผลงาน
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Preview Published Work / Media Library Item */}
        {previewWork && (() => {
          const previewDateInfo = parseWorkDateInfo(previewWork);
          const previewTypeMeta = getMediaTypeLabel(previewWork.mediaType);
          const videoSource = previewWork.videoUrl || previewWork.linkUrl;
          const ytEmbedUrl = getAdminYouTubeEmbedUrl(videoSource);
          const isDirectVideo = isAdminDirectVideoUrl(videoSource);
          const isSelectedForDelete = selectedWorkIds.includes(previewWork.id);
          const validExternalLink =
            previewWork.linkUrl &&
            previewWork.linkUrl.trim() !== '' &&
            previewWork.linkUrl.trim() !== '#';
          const normalizedExternalUrl = validExternalLink
            ? previewWork.linkUrl.startsWith('http://') || previewWork.linkUrl.startsWith('https://')
              ? previewWork.linkUrl
              : `https://${previewWork.linkUrl}`
            : '';

          return (
            <div
              onClick={() => setPreviewWork(null)}
              className="fixed inset-0 dialog-backdrop flex items-center justify-center p-3 sm:p-5 z-[70] overflow-y-auto animate-fadeIn"
            >
              <div
                onClick={(e) => e.stopPropagation()}
                className="w-full max-w-3xl max-h-[92vh] bg-[var(--surface-bg)] border border-[var(--border-default)] rounded-[8px] flex flex-col overflow-hidden my-auto"
              >
                {/* Preview Header */}
                <div className="px-5 py-3.5 border-b border-[var(--border-default)] bg-[var(--surface-alt)] flex items-center justify-between gap-3 shrink-0">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <span className={`px-2.5 py-0.5 rounded-md border text-[11px] font-semibold ${previewTypeMeta.badgeClass} `}>
                      {previewTypeMeta.label}
                    </span>
                    <span className="px-2.5 py-0.5 rounded-md bg-[var(--accent-blue)]/15 border border-[var(--border-default)] text-[11px] font-medium text-white truncate">
                      {previewWork.category}
                    </span>
                    {previewWork.badge && (
                      <span className="px-2 py-0.5 rounded-md bg-[var(--accent-blue)]/15 border border-[var(--border-default)] text-[11px] text-white">
                        {previewWork.badge}
                      </span>
                    )}
                  </div>
                  <button
                    type="button"
                    onClick={() => setPreviewWork(null)}
                    className="p-1.5 rounded-[4px] text-[var(--text-secondary)] hover:text-[var(--text-heading)] hover:bg-[var(--surface-alt)] shrink-0 cursor-pointer"
                    title="ปิดหน้าต่าง"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                {/* Preview Body */}
                <div className="overflow-y-auto flex-1 overscroll-contain">
                  {/* Media Viewer Stage */}
                  <div className="relative w-full bg-black/70 border-b border-[var(--border-default)]">
                    {ytEmbedUrl ? (
                      <div className="aspect-video w-full">
                        <iframe
                          src={ytEmbedUrl}
                          title={previewWork.title}
                          className="w-full h-full border-0"
                          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                          allowFullScreen
                        />
                      </div>
                    ) : isDirectVideo && videoSource ? (
                      <div className="aspect-video w-full bg-black flex items-center justify-center">
                        <video
                          src={videoSource}
                          poster={previewWork.imageUrl}
                          controls
                          className="w-full h-full max-h-[48vh]"
                        />
                      </div>
                    ) : (
                      <div className="relative w-full flex items-center justify-center bg-[#03091a] max-h-[48vh] overflow-hidden">
                        <img
                          src={previewWork.imageUrl}
                          alt={previewWork.title}
                          referrerPolicy="no-referrer"
                          className="w-full max-h-[48vh] object-contain"
                          onError={(e) => {
                            const target = e.target as HTMLImageElement;
                            target.onerror = null;
                            target.src = '/assets/images/sai_audit_hero_1791689796943.jpg';
                          }}
                        />
                        {previewWork.mediaType === 'video' && normalizedExternalUrl && (
                          <a
                            href={normalizedExternalUrl}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="absolute bottom-3 right-3 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-[8px] bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-medium transition-all"
                          >
                            <Play className="w-3.5 h-3.5 fill-white" />
                            <span>เปิดเล่นคลิปวิดีโอต้นฉบับ</span>
                            <ExternalLink className="w-3.5 h-3.5" />
                          </a>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Full Details */}
                  <div className="p-5 space-y-4">
                    <div>
                      <h3 className="text-base sm:text-lg font-medium text-[var(--text-heading)] leading-snug">
                        {previewWork.title}
                      </h3>

                      <div className="flex flex-wrap items-center gap-3 mt-2.5 text-xs text-[var(--text-body)]">
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-[var(--surface-alt)] border border-[var(--border-default)]">
                          <Calendar className="w-3.5 h-3.5 text-[#B45309] dark:text-[#FBBF24]" />
                          <span>เผยแพร่: {previewDateInfo.formattedDate} ({previewDateInfo.monthLabel})</span>
                        </span>
                        <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-[var(--surface-alt)] border border-[var(--border-default)]">
                          <Eye className="w-3.5 h-3.5 text-[var(--accent-blue)]" />
                          <span>เข้าชม {previewWork.views} ครั้ง</span>
                        </span>
                        {previewWork.duration && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-[var(--surface-alt)] border border-[var(--border-default)]">
                            <Clock className="w-3.5 h-3.5 text-[#15803D] dark:text-[#4ADE80]" />
                            <span>ความยาว {previewWork.duration}</span>
                          </span>
                        )}
                        {previewWork.creator && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-[var(--surface-alt)] border border-[var(--border-default)]">
                            <Building2 className="w-3.5 h-3.5 text-purple-400" />
                            <span>{previewWork.creator}</span>
                          </span>
                        )}
                        {previewWork.bureauGroup && (
                          <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-[4px] bg-[var(--accent-blue)]/10 border border-[var(--border-default)] text-white">
                            <Tag className="w-3.5 h-3.5 text-[#B45309] dark:text-[#FBBF24]" />
                            <span>{getBureauGroupLabel(previewWork.bureauGroup)}</span>
                          </span>
                        )}
                      </div>
                    </div>

                    <div className="p-4 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] space-y-1.5">
                      <div className="text-[11px] font-semibold text-[var(--accent-blue)] flex items-center gap-1.5">
                        <FileText className="w-3.5 h-3.5" />
                        <span>รายละเอียดข่าว / ข้อมูลงาน</span>
                      </div>
                      <p className="text-xs sm:text-sm text-[var(--text-body)] leading-relaxed whitespace-pre-line">
                        {previewWork.description || 'ไม่มีคำอธิบายเพิ่มเติม'}
                      </p>
                    </div>

                    {normalizedExternalUrl && (
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-3 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)]">
                        <div className="flex items-center gap-2 min-w-0">
                          <LinkIcon className="w-3.5 h-3.5 text-[var(--accent-blue)] shrink-0" />
                          <span className="text-[11px] font-mono text-[var(--text-body)] truncate">
                            {normalizedExternalUrl}
                          </span>
                        </div>
                        <a
                          href={normalizedExternalUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="shrink-0 inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-[var(--accent-blue)] hover:bg-[var(--accent-blue-hover)] text-white text-xs font-medium transition-colors"
                        >
                          <span>เปิดลิงก์ต้นฉบับ</span>
                          <ExternalLink className="w-3.5 h-3.5" />
                        </a>
                      </div>
                    )}
                  </div>
                </div>

                {/* Preview Footer Actions */}
                <div className="px-5 py-3.5 border-t border-[var(--border-default)] bg-[var(--surface-alt)] flex flex-wrap items-center justify-between gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => toggleWorkSelection(previewWork.id)}
                    className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] border text-xs font-semibold transition-colors cursor-pointer ${
                      isSelectedForDelete
                        ? 'bg-[var(--accent-blue)]/20 border-[var(--border-default)] text-white'
                        : 'bg-[var(--surface-alt)] border-[var(--border-default)] text-[var(--text-body)] hover:text-[var(--text-heading)] hover:border-[var(--border-default)]'
                    } `}
                  >
                    {isSelectedForDelete ? (
                      <CheckSquare className="w-3.5 h-3.5 text-[#B45309] dark:text-[#FBBF24]" />
                    ) : (
                      <Square className="w-3.5 h-3.5 text-[var(--accent-blue)]" />
                    )}
                    <span>{isSelectedForDelete ? 'เลือกไว้ลบแล้ว' : 'เลือกเพื่อลบ'}</span>
                  </button>

                  <div className="flex flex-wrap items-center gap-2">
                    <button
                      type="button"
                      onClick={() => {
                        const targetId = previewWork.id;
                        setPreviewWork(null);
                        handleDeleteWork(targetId);
                      }}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-[4px] bg-[var(--surface-alt)] hover:bg-[var(--border-default)] border border-[var(--border-default)] text-[#DC2626] dark:text-[#F87171] text-xs font-semibold cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                      <span>ลบรายการนี้</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setEditingWork(previewWork);
                        setPreviewWork(null);
                      }}
                      className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-[4px] bg-[var(--accent-blue)] hover:bg-[var(--accent-blue-hover)] text-white text-xs font-medium cursor-pointer"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                      <span>แก้ไขข้อมูล</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setPreviewWork(null)}
                      className="px-4 py-1.5 rounded-[4px] border border-[var(--border-default)] text-xs text-[var(--text-body)] hover:text-[var(--text-heading)] hover:bg-[var(--surface-alt)] cursor-pointer"
                    >
                      ปิด
                    </button>
                  </div>
                </div>
              </div>
            </div>
          );
        })()}

        {/* Modal: Edit Viral Clip */}
        {editingClip && (
          <div
            className="fixed inset-0 dialog-backdrop flex items-center justify-center p-3 sm:p-5 z-[70] overflow-y-auto animate-fadeIn"
          >
            <div className="w-full max-w-lg max-h-[92vh] bg-[var(--surface-bg)] border border-[var(--border-default)] rounded-[8px] flex flex-col overflow-hidden my-auto">
              <div className="px-5 py-3.5 border-b border-[var(--border-default)] bg-[var(--surface-alt)] flex items-center justify-between shrink-0">
                <h3 className="text-sm font-medium text-[var(--text-heading)] flex items-center gap-2">
                  <Film className="w-4 h-4 text-[var(--accent-blue)]" />
                  <span>{editingClip.id ? 'แก้ไขคลิปวิดีโอ' : 'เพิ่มคลิปวิดีโอใหม่'}</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingClip(null)}
                  className="p-1.5 rounded-[4px] text-[var(--text-secondary)] hover:text-[var(--text-heading)] hover:bg-[var(--surface-alt)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleSaveClip} className="flex flex-col flex-1 overflow-hidden">
                <div className="p-4 sm:p-5 overflow-y-auto space-y-3.5 flex-1 overscroll-contain">
                  <div>
                    <label className="block text-[11px] text-[var(--text-body)] mb-1 font-semibold">ชื่อคลิปวิดีโอ</label>
                    <input
                      type="text"
                      value={editingClip.title || ''}
                      onChange={(e) => setEditingClip({ ...editingClip, title: e.target.value })}
                      required
                      placeholder="เช่น รายงานพิเศษ: เบื้องหลังภารกิจตรวจเงินแผ่นดิน"
                      className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-xs text-[var(--text-heading)] outline-none focus:border-[var(--accent-blue)]"
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-[var(--text-body)] mb-1 font-semibold">ผู้จัดทำ / ช่อง</label>
                      <input
                        type="text"
                        value={editingClip.creator || ''}
                        onChange={(e) => setEditingClip({ ...editingClip, creator: e.target.value })}
                        className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-xs text-[var(--text-heading)] outline-none focus:border-[var(--accent-blue)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[var(--text-body)] mb-1 font-semibold">ความยาวคลิป</label>
                      <input
                        type="text"
                        value={editingClip.duration || ''}
                        onChange={(e) => setEditingClip({ ...editingClip, duration: e.target.value })}
                        placeholder="เช่น 02:45"
                        className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-xs text-[var(--text-heading)] outline-none focus:border-[var(--accent-blue)] font-mono"
                      />
                    </div>
                  </div>
                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-[var(--text-body)] mb-1 font-semibold">ยอดวิวที่แสดง</label>
                      <input
                        type="text"
                        value={editingClip.views || ''}
                        onChange={(e) => setEditingClip({ ...editingClip, views: e.target.value })}
                        placeholder="เช่น 150K"
                        className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-xs text-[var(--text-heading)] outline-none focus:border-[var(--accent-blue)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[var(--text-body)] mb-1 font-semibold">ไฮไลท์ / คำโปรย</label>
                      <input
                        type="text"
                        value={editingClip.highlight || ''}
                        onChange={(e) => setEditingClip({ ...editingClip, highlight: e.target.value })}
                        placeholder="เช่น คลิปไวรัลยอดนิยม"
                        className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-xs text-[var(--text-heading)] outline-none focus:border-[var(--accent-blue)]"
                      />
                    </div>
                  </div>
                  <div>
                    <label className="block text-[11px] text-[var(--text-body)] mb-1 font-semibold">ลิงก์วิดีโอ (YouTube URL)</label>
                    <input
                      type="url"
                      value={editingClip.linkUrl || ''}
                      onChange={(e) => setEditingClip({ ...editingClip, linkUrl: e.target.value })}
                      required
                      placeholder="https://www.youtube.com/watch?v=..."
                      className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-xs text-[var(--text-heading)] outline-none focus:border-[var(--accent-blue)] font-mono"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[var(--text-body)] mb-1 font-semibold">URL ภาพ Thumbnail</label>
                    <input
                      type="text"
                      value={editingClip.thumbnail || ''}
                      onChange={(e) => setEditingClip({ ...editingClip, thumbnail: e.target.value })}
                      required
                      placeholder="/src/assets/images/... หรือ https://..."
                      className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-xs text-[var(--text-heading)] outline-none focus:border-[var(--accent-blue)] font-mono"
                    />
                  </div>
                  <div className="p-3 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] space-y-2.5">
                    <div>
                      <label className="block text-[11px] text-[#B45309] dark:text-[#FBBF24] mb-1 font-semibold">
                        เชื่อมโยงเข้าหน้า "โครงสร้างและภารกิจ" (ไม่บังคับ)
                      </label>
                      <select
                        value={editingClip.bureauGroup || ''}
                        onChange={(e) =>
                          setEditingClip({
                            ...editingClip,
                            bureauGroup: (e.target.value || undefined) as BureauGroupId | undefined,
                            missionIndexes: [],
                          })
                        }
                        className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-xs text-[var(--text-heading)] outline-none focus:border-[var(--accent-blue)]"
                      >
                        <option value="">-- ไม่ระบุกลุ่มงาน (แสดงเฉพาะหมวดคลิปไวรัล) --</option>
                        {BUREAU_GROUPS_WITH_WORKS.map((g) => (
                          <option key={g.id} value={g.id}>
                            กลุ่มงานที่ {g.order}: {g.name}
                          </option>
                        ))}
                      </select>
                    </div>
                    {editingClip.bureauGroup && (
                      <div className="space-y-1.5">
                        <span className="block text-xs text-[var(--text-body)] font-semibold">
                          แท็กภารกิจที่เกี่ยวข้อง:
                        </span>
                        <div className="space-y-1">
                          {(getBureauGroupById(editingClip.bureauGroup)?.missions || []).map((mText, idx) => {
                            const mNum = idx + 1;
                            const checked = (editingClip.missionIndexes || []).includes(mNum);
                            return (
                              <label
                                key={mNum}
                                className="flex items-start gap-2 text-[11px] text-[var(--text-body)] cursor-pointer hover:text-[var(--text-heading)]"
                              >
                                <input
                                  type="checkbox"
                                  checked={checked}
                                  onChange={() => {
                                    const current = editingClip.missionIndexes || [];
                                    const next = checked
                                      ? current.filter((n) => n !== mNum)
                                      : [...current, mNum].sort((a, b) => a - b);
                                    setEditingClip({ ...editingClip, missionIndexes: next });
                                  }}
                                  className="mt-0.5 accent-amber-400"
                                />
                                <span>
                                  <strong className="text-[#B45309] dark:text-[#FBBF24]">{mNum}.</strong> {mText}
                                </span>
                              </label>
                            );
                          })}
                        </div>
                      </div>
                    )}
                  </div>
                </div>
                <div className="px-5 py-3 border-t border-[var(--border-default)] bg-[var(--surface-alt)] flex justify-end gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setEditingClip(null)}
                    className="px-4 py-2 text-xs text-[var(--text-secondary)] hover:text-[var(--text-heading)] rounded-[8px] border border-[var(--border-default)]"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-[8px] bg-[var(--accent-blue)] hover:bg-cyan-300 text-white text-xs font-medium"
                  >
                    บันทึกคลิป
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Modal: Edit Milestone */}
        {editingMilestone && (
          <div
            className="fixed inset-0 dialog-backdrop flex items-center justify-center p-3 sm:p-5 z-[70] overflow-y-auto animate-fadeIn"
          >
            <div className="w-full max-w-2xl max-h-[90vh] overflow-y-auto bg-[var(--surface-bg)] border border-[var(--border-default)] rounded-[12px] p-5 sm:p-7 text-left ring-white/10">
              <div className="flex items-center justify-between pb-3 mb-4 border-b border-[var(--border-default)]">
                <div className="flex items-center gap-2">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#DC2626]" />
                  <h3 className="text-sm font-semibold text-[var(--text-heading)]">
                    {editingMilestone.id ? 'แก้ไขโหนดไทม์ไลน์ 3D อาคาร สตง.' : 'เพิ่มโหนดไทม์ไลน์ 3D ใหม่'}
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={() => setEditingMilestone(null)}
                  className="p-1.5 text-[var(--text-secondary)] hover:text-[var(--text-heading)] rounded-[4px] hover:bg-[var(--surface-alt)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleSaveMilestone} className="space-y-4 text-xs">
                {/* Row 1: 3D Block Label & Color Accent */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-[8px] bg-[#070d1d] border border-[var(--border-default)]">
                  <div>
                    <label className="block text-[11px] font-medium text-[#DC2626] dark:text-[#F87171] mb-1">
                      ข้อความบนบล็อก 3D (ปี/ช่วง)
                    </label>
                    <input
                      type="text"
                      value={editingMilestone.shortTitle || ''}
                      onChange={(e) =>
                        setEditingMilestone({ ...editingMilestone, shortTitle: e.target.value })
                      }
                      placeholder="เช่น 2024, 2025 หรือ ระยะที่ 1"
                      className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-[var(--text-heading)] font-mono font-medium"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-[var(--text-body)] mb-1">
                      โทนสีบล็อก 3D (Color)
                    </label>
                    <select
                      value={editingMilestone.colorAccent || 'orange'}
                      onChange={(e) =>
                        setEditingMilestone({ ...editingMilestone, colorAccent: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-[var(--text-heading)] font-medium"
                    >
                      <option value="orange">🟧 ส้ม (Orange - เหมือนแบบ Visme)</option>
                      <option value="amber">🟨 ทอง / อำพัน (Amber)</option>
                      <option value="teal">🟩 เขียวหัวเป็ด (Teal)</option>
                      <option value="cyan">🟦 ฟ้าคราม (Cyan / Sky)</option>
                      <option value="emerald">🟢 เขียวมรกต (Emerald)</option>
                      <option value="rose">🟥 แดงฉุกเฉิน (Rose Alert)</option>
                      <option value="purple">🟪 ม่วงยุทธศาสตร์ (Purple)</option>
                    </select>
                  </div>

                  <div>
                    <label className="block text-[11px] font-medium text-[var(--text-body)] mb-1">
                      ไอคอนบนโหนด (Icon)
                    </label>
                    <select
                      value={editingMilestone.icon || 'lightbulb'}
                      onChange={(e) =>
                        setEditingMilestone({ ...editingMilestone, icon: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-[var(--text-heading)] font-medium"
                    >
                      <option value="lightbulb">💡 หลอดไฟ (ตรวจพบ / ความคิด)</option>
                      <option value="building">🏢 อาคาร (ตรวจสอบโครงสร้าง)</option>
                      <option value="handshake">🤝 จับมือ (BCP / ความร่วมมือ)</option>
                      <option value="target">🎯 เป้าหมาย (งานเสริมฐานราก)</option>
                      <option value="users">👥 ประชาชน / บุคลากร</option>
                      <option value="shield">🛡️ โล่ความปลอดภัย</option>
                      <option value="alert">⚠️ สัญญาณเตือนภัย</option>
                      <option value="activity">📈 กราฟการตรวจวัด</option>
                    </select>
                  </div>
                </div>

                {/* Row 2: Date, Time, Phase, Status */}
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <div>
                    <label className="block text-[11px] text-[var(--text-body)] mb-1">วันที่แสดง</label>
                    <input
                      type="text"
                      value={editingMilestone.date || ''}
                      onChange={(e) =>
                        setEditingMilestone({ ...editingMilestone, date: e.target.value })
                      }
                      placeholder="เช่น 28 กันยายน 2569"
                      required
                      className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-[var(--text-heading)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[var(--text-body)] mb-1">เวลา</label>
                    <input
                      type="text"
                      value={editingMilestone.time || ''}
                      onChange={(e) =>
                        setEditingMilestone({ ...editingMilestone, time: e.target.value })
                      }
                      placeholder="เช่น 09:30 น. หรือ ล่าสุด"
                      className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-[var(--text-heading)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[var(--text-body)] mb-1">ขั้นตอน / เฟส</label>
                    <input
                      type="text"
                      value={editingMilestone.phase || ''}
                      onChange={(e) =>
                        setEditingMilestone({ ...editingMilestone, phase: e.target.value })
                      }
                      placeholder="เช่น วิศวกรรม วสท."
                      required
                      className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-[var(--text-heading)]"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[var(--text-body)] mb-1">สถานะ</label>
                    <select
                      value={editingMilestone.status || 'ดำเนินการ'}
                      onChange={(e) =>
                        setEditingMilestone({ ...editingMilestone, status: e.target.value })
                      }
                      className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-[var(--text-heading)]"
                    >
                      <option value="ตรวจสอบแล้ว">ตรวจสอบแล้ว (ปลอดภัย)</option>
                      <option value="ดำเนินการแล้ว">ดำเนินการแล้ว</option>
                      <option value="วิเคราะห์ข้อมูล">วิเคราะห์ข้อมูล (เฝ้าระวัง)</option>
                      <option value="กำลังปฏิบัติการ">กำลังปฏิบัติการ (เรียลไทม์)</option>
                      <option value="แผนระยะยาว">แผนระยะยาว</option>
                    </select>
                  </div>
                </div>

                {/* Row 3: Title (Concise) */}
                <div>
                  <label className="block text-[11px] font-medium text-[var(--text-heading)] mb-1">
                    หัวข้อเหตุการณ์ (ข้อความกระชับบนไทม์ไลน์)
                  </label>
                  <input
                    type="text"
                    value={editingMilestone.title || ''}
                    onChange={(e) =>
                      setEditingMilestone({ ...editingMilestone, title: e.target.value })
                    }
                    placeholder="หัวข้อกระชับ 1-2 บรรทัด"
                    required
                    className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-[var(--text-heading)] font-semibold"
                  />
                </div>

                {/* Row 4: Short Description (Concise on Timeline) */}
                <div>
                  <label className="block text-[11px] text-[var(--text-body)] mb-1">
                    คำอธิบายย่อ (แสดงบนไทม์ไลน์ กระชับ 1-2 บรรทัด)
                  </label>
                  <textarea
                    rows={2}
                    value={editingMilestone.description || ''}
                    onChange={(e) =>
                      setEditingMilestone({ ...editingMilestone, description: e.target.value })
                    }
                    placeholder="คำอธิบายสรุปสั้นๆ สำหรับแสดงบนโหนดไทม์ไลน์"
                    required
                    className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-[var(--text-heading)]"
                  />
                </div>

                {/* Row 5: Full Official Statement (Displayed in Card Modal) */}
                <div>
                  <label className="block text-[11px] font-medium text-[#DC2626] dark:text-[#F87171] mb-1">
                    แถลงการณ์และรายงานข้อเท็จจริงฉบับสมบูรณ์ (แสดงในการ์ดรายละเอียดเมื่อคลิก)
                  </label>
                  <textarea
                    rows={4}
                    value={editingMilestone.fullStatement || ''}
                    onChange={(e) =>
                      setEditingMilestone({ ...editingMilestone, fullStatement: e.target.value })
                    }
                    placeholder="ใส่เนื้อหารายละเอียดครบถ้วน เช่น ข้อเท็จจริง มาตรการความปลอดภัย แผนเผชิญเหตุ..."
                    className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-[var(--text-heading)] leading-relaxed"
                  />
                </div>

                {/* Row 6: Media Selection (Photo or Video) */}
                <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 p-3 rounded-[8px] bg-[#070d1d] border border-[var(--border-default)]">
                  <div>
                    <label className="block text-[11px] font-medium text-[var(--text-body)] mb-1">
                      ชนิดสื่อมีเดีย (Media)
                    </label>
                    <select
                      value={editingMilestone.mediaType || 'photo'}
                      onChange={(e) =>
                        setEditingMilestone({
                          ...editingMilestone,
                          mediaType: e.target.value as 'photo' | 'video',
                        })
                      }
                      className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-[var(--text-heading)]"
                    >
                      <option value="photo">📷 ภาพนิ่ง (Photo / Infographic)</option>
                      <option value="video">🎬 วิดีโอคลิป (Video / YouTube)</option>
                    </select>
                  </div>

                  <div className="sm:col-span-2">
                    <label className="block text-[11px] text-[var(--text-body)] mb-1">
                      {editingMilestone.mediaType === 'video'
                        ? 'URL วิดีโอ (YouTube เช่น https://www.youtube.com/watch?v=...)'
                        : 'URL ภาพถ่าย (เช่น /src/assets/images/... หรือ URL รูปภาพ)'}
                    </label>
                    {editingMilestone.mediaType === 'video' ? (
                      <input
                        type="text"
                        value={editingMilestone.videoUrl || ''}
                        onChange={(e) =>
                          setEditingMilestone({ ...editingMilestone, videoUrl: e.target.value })
                        }
                        placeholder="https://www.youtube.com/watch?v=..."
                        className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-[var(--text-heading)] font-mono"
                      />
                    ) : (
                      <input
                        type="text"
                        value={editingMilestone.imageUrl || ''}
                        onChange={(e) =>
                          setEditingMilestone({ ...editingMilestone, imageUrl: e.target.value })
                        }
                        placeholder="/src/assets/images/... หรือ https://..."
                        className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-[var(--text-heading)] font-mono"
                      />
                    )}
                  </div>
                </div>

                {/* Row 7: Engineering Verification & Reference Links */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <div>
                    <label className="block text-[11px] text-[var(--text-body)] mb-1">
                      รายละเอียดการตรวจวัดทางวิศวกรรม (วสท.)
                    </label>
                    <textarea
                      rows={2}
                      value={editingMilestone.technicalDetails || ''}
                      onChange={(e) =>
                        setEditingMilestone({
                          ...editingMilestone,
                          technicalDetails: e.target.value,
                        })
                      }
                      placeholder="เช่น ตรวจวัด Tiltmeter 24 จุด อัตราขยับตัว 0.00 มม."
                      className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-[var(--text-heading)] font-mono"
                    />
                  </div>

                  <div className="space-y-2">
                    <div>
                      <label className="block text-[11px] text-[var(--text-body)] mb-1">
                        ชื่อเอกสารอ้างอิงทางการ (Reference Title)
                      </label>
                      <input
                        type="text"
                        value={editingMilestone.referenceTitle || ''}
                        onChange={(e) =>
                          setEditingMilestone({
                            ...editingMilestone,
                            referenceTitle: e.target.value,
                          })
                        }
                        placeholder="เช่น แถลงการณ์ สตง. ฉบับที่ 1/2569"
                        className="w-full px-3 py-1.5 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-[var(--text-heading)]"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] text-[var(--text-body)] mb-1">
                        ลิงก์เอกสารอ้างอิง (Reference URL)
                      </label>
                      <input
                        type="text"
                        value={editingMilestone.referenceUrl || ''}
                        onChange={(e) =>
                          setEditingMilestone({
                            ...editingMilestone,
                            referenceUrl: e.target.value,
                          })
                        }
                        placeholder="https://..."
                        className="w-full px-3 py-1.5 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-[var(--text-heading)] font-mono"
                      />
                    </div>
                  </div>
                </div>

                {/* Action Buttons */}
                <div className="flex justify-end gap-3 pt-3 border-t border-[var(--border-default)]">
                  <button
                    type="button"
                    onClick={() => setEditingMilestone(null)}
                    className="px-4 py-2 text-xs text-[var(--text-secondary)] hover:text-[var(--text-heading)] rounded-[8px] hover:bg-[var(--surface-alt)] transition-colors cursor-pointer"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-[8px] bg-[#DC2626] hover:bg-[#B91C1C] text-white text-xs font-medium transition-all cursor-pointer"
                  >
                    บันทึกช่วงไทม์ไลน์
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Test Share Modal */}
        <ShareModal
          isOpen={!!testShareItem}
          onClose={() => setTestShareItem(null)}
          item={testShareItem}
        />
        {/* Modal: Edit Bureau Group Work */}
        {editingGroupWork && (
          <div className="fixed inset-0 dialog-backdrop flex items-center justify-center p-3 sm:p-5 z-[70] overflow-y-auto animate-fadeIn">
            <div className="w-full max-w-lg max-h-[92vh] bg-[var(--surface-bg)] border border-[var(--border-default)] rounded-[8px] flex flex-col overflow-hidden my-auto">
              <div className="px-5 py-3.5 border-b border-[var(--border-default)] bg-[var(--surface-alt)] flex items-center justify-between shrink-0">
                <h3 className="text-sm font-medium text-[var(--text-heading)] flex items-center gap-2">
                  <Network className="w-4 h-4 text-[#B45309] dark:text-[#FBBF24]" />
                  <span>{editingGroupWork.id ? 'แก้ไขผลงานกลุ่มงาน' : 'เพิ่มผลงานกลุ่มงานใหม่'}</span>
                </h3>
                <button
                  type="button"
                  onClick={() => setEditingGroupWork(null)}
                  className="p-1.5 rounded-[4px] text-[var(--text-secondary)] hover:text-[var(--text-heading)] hover:bg-[var(--surface-alt)]"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>
              <form onSubmit={handleSaveGroupWork} className="flex flex-col flex-1 overflow-hidden">
                <div className="p-4 sm:p-5 overflow-y-auto space-y-3.5 flex-1 overscroll-contain">
                  <div>
                    <label className="block text-[11px] text-[var(--text-body)] mb-1 font-semibold">กลุ่มงานเจ้าของผลงาน</label>
                    <select
                      value={editingGroupWork.groupId || 'group-media-relations'}
                      onChange={(e) =>
                        setEditingGroupWork({
                          ...editingGroupWork,
                          groupId: e.target.value as BureauGroupId,
                          missionIndexes: [],
                        })
                      }
                      required
                      className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-xs text-[var(--text-heading)] outline-none focus:border-[var(--accent-blue)]"
                    >
                      {BUREAU_GROUPS_WITH_WORKS.map((g) => (
                        <option key={g.id} value={g.id}>
                          กลุ่มงานที่ {g.order}: {g.name}
                        </option>
                      ))}
                    </select>
                  </div>

                  {/* Mission Tags Selection */}
                  <div className="p-3 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] space-y-2">
                    <span className="block text-[11px] text-[#B45309] dark:text-[#FBBF24] font-semibold">
                      แท็กภารกิจที่เกี่ยวข้องของกลุ่มนี้ (เพื่อให้ผู้ชมกดกรองผลงานรายข้อได้)
                    </span>
                    <div className="space-y-1.5">
                      {(getBureauGroupById(editingGroupWork.groupId || 'group-media-relations')?.missions || []).map(
                        (mText, idx) => {
                          const mNum = idx + 1;
                          const checked = (editingGroupWork.missionIndexes || []).includes(mNum);
                          return (
                            <label
                              key={mNum}
                              className="flex items-start gap-2 text-[11px] text-[var(--text-body)] cursor-pointer hover:text-[var(--text-heading)]"
                            >
                              <input
                                type="checkbox"
                                checked={checked}
                                onChange={() => {
                                  const current = editingGroupWork.missionIndexes || [];
                                  const next = checked
                                    ? current.filter((n) => n !== mNum)
                                    : [...current, mNum].sort((a, b) => a - b);
                                  setEditingGroupWork({ ...editingGroupWork, missionIndexes: next });
                                }}
                                className="mt-0.5 accent-amber-400"
                              />
                              <span className="leading-relaxed">
                                <strong className="text-[#B45309] dark:text-[#FBBF24]">ภารกิจ {mNum}:</strong> {mText}
                              </span>
                            </label>
                          );
                        }
                      )}
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] text-[var(--text-body)] mb-1 font-semibold">ชื่อผลงาน / กิจกรรม</label>
                    <input
                      type="text"
                      value={editingGroupWork.title || ''}
                      onChange={(e) => setEditingGroupWork({ ...editingGroupWork, title: e.target.value })}
                      required
                      placeholder="เช่น โครงการสื่อสารเชิงรุกเครือข่ายสื่อมวลชน"
                      className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-xs text-[var(--text-heading)] outline-none focus:border-[var(--accent-blue)]"
                    />
                  </div>

                  <div className="grid grid-cols-2 gap-3">
                    <div>
                      <label className="block text-[11px] text-[var(--text-body)] mb-1 font-semibold">รูปแบบสื่อ</label>
                      <select
                        value={editingGroupWork.mediaType || 'photo'}
                        onChange={(e) =>
                          setEditingGroupWork({
                            ...editingGroupWork,
                            mediaType: e.target.value as GroupWorkItem['mediaType'],
                          })
                        }
                        className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-xs text-[var(--text-heading)] outline-none focus:border-[var(--accent-blue)]"
                      >
                        <option value="photo">📷 ภาพกิจกรรม (Photo)</option>
                        <option value="infographic">📊 อินโฟกราฟิก (Infographic)</option>
                        <option value="video">🎬 วิดีโอ / ถ่ายทอดสด (Video)</option>
                        <option value="report">📄 รายงาน / ข้อเท็จจริง (Report)</option>
                      </select>
                    </div>
                    <div>
                      <label className="block text-[11px] text-[var(--text-body)] mb-1 font-semibold">วันที่ผลงาน (YYYY-MM-DD)</label>
                      <input
                        type="text"
                        value={editingGroupWork.workDate || ''}
                        onChange={(e) => setEditingGroupWork({ ...editingGroupWork, workDate: e.target.value })}
                        required
                        placeholder="2026-10-15"
                        className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-xs text-[var(--text-heading)] outline-none focus:border-[var(--accent-blue)] font-mono"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[11px] text-[var(--text-body)] mb-1 font-semibold">ป้ายกำกับย่อย (Badge - ไม่บังคับ)</label>
                    <input
                      type="text"
                      value={editingGroupWork.badge || ''}
                      onChange={(e) => setEditingGroupWork({ ...editingGroupWork, badge: e.target.value })}
                      placeholder="เช่น สื่อมวลชนสัมพันธ์, Live Studio"
                      className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-xs text-[var(--text-heading)] outline-none focus:border-[var(--accent-blue)]"
                    />
                  </div>

                  <div>
                    <label className="block text-[11px] text-[var(--text-body)] mb-1 font-semibold">รายละเอียดผลงาน (แนะนำ 3–5 บรรทัด)</label>
                    <textarea
                      rows={3}
                      value={editingGroupWork.description || ''}
                      onChange={(e) => setEditingGroupWork({ ...editingGroupWork, description: e.target.value })}
                      required
                      className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-xs text-[var(--text-heading)] outline-none focus:border-[var(--accent-blue)] leading-relaxed"
                    />
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1">
                      <label className="block text-[11px] text-[var(--text-body)] font-semibold">ภาพปกผลงาน (Cover URL หรืออัปโหลด)</label>
                      <input
                        ref={groupWorkImageInputRef}
                        type="file"
                        accept="image/*"
                        onChange={handleUploadGroupWorkImage}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => groupWorkImageInputRef.current?.click()}
                        disabled={isUploadingGroupWorkImage}
                        className="text-[11px] px-2.5 py-0.5 rounded-[4px] bg-[var(--accent-blue)]/20 hover:bg-[var(--accent-blue-hover)]/30 text-white border border-[var(--border-default)] cursor-pointer"
                      >
                        {isUploadingGroupWorkImage ? 'กำลังบีบอัด...' : '📁 อัปโหลดภาพปก'}
                      </button>
                    </div>
                    <input
                      type="text"
                      value={editingGroupWork.imageUrl || ''}
                      onChange={(e) => setEditingGroupWork({ ...editingGroupWork, imageUrl: e.target.value })}
                      required
                      className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-xs text-[var(--text-heading)] outline-none focus:border-[var(--accent-blue)] font-mono"
                    />
                  </div>

                  {/* Multi-Image Gallery Section (up to 5 additional photos) */}
                  <div className="p-3 rounded-[8px] bg-[var(--surface-alt)] border border-[var(--border-default)] space-y-2.5">
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[11px] text-[var(--accent-blue)] font-semibold">
                        ภาพประกอบเพิ่มเติม (Gallery {(editingGroupWork.galleryImages || []).length}/5 ภาพ)
                      </span>
                      <input
                        ref={groupWorkGalleryInputRef}
                        type="file"
                        accept="image/*"
                        multiple
                        onChange={handleUploadGroupWorkGalleryImage}
                        className="hidden"
                      />
                      <button
                        type="button"
                        onClick={() => groupWorkGalleryInputRef.current?.click()}
                        disabled={
                          isUploadingGalleryImage || (editingGroupWork.galleryImages || []).length >= 5
                        }
                        className="text-[11px] px-2.5 py-0.5 rounded-[4px] bg-[var(--accent-blue)]/20 hover:bg-[var(--accent-blue-hover)]/30 text-white border border-[var(--border-default)] cursor-pointer disabled:opacity-50"
                      >
                        {isUploadingGalleryImage ? 'กำลังอัปโหลด...' : '+ อัปโหลดภาพชุด'}
                      </button>
                    </div>

                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={galleryUrlInput}
                        onChange={(e) => setGalleryUrlInput(e.target.value)}
                        placeholder="วางลิงก์ภาพเพิ่มเติม (https://...)"
                        className="flex-1 px-2.5 py-1.5 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[4px] text-[11px] text-[var(--text-heading)] outline-none font-mono"
                      />
                      <button
                        type="button"
                        disabled={!galleryUrlInput.trim() || (editingGroupWork.galleryImages || []).length >= 5}
                        onClick={() => {
                          const url = galleryUrlInput.trim();
                          if (!url) return;
                          setEditingGroupWork((prev) =>
                            prev
                              ? {
                                  ...prev,
                                  galleryImages: [...(prev.galleryImages || []), url].slice(0, 5),
                                }
                              : prev
                          );
                          setGalleryUrlInput('');
                        }}
                        className="px-3 py-1.5 rounded-[4px] bg-[var(--accent-blue)]/20 hover:bg-[var(--accent-blue-hover)]/30 border border-[var(--border-default)] text-white text-[11px] font-semibold cursor-pointer disabled:opacity-40"
                      >
                        เพิ่มลิงก์
                      </button>
                    </div>

                    {(editingGroupWork.galleryImages || []).length > 0 && (
                      <div className="grid grid-cols-5 gap-2 pt-1">
                        {(editingGroupWork.galleryImages || []).map((imgUrl, idx) => (
                          <div
                            key={`${idx}-${imgUrl.slice(0, 20)}`}
                            className="relative aspect-square rounded-[4px] overflow-hidden border border-white/15 bg-black/40 group"
                          >
                            <img
                              src={imgUrl}
                              alt={`Gallery ${idx + 1}`}
                              className="w-full h-full object-cover"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                setEditingGroupWork((prev) =>
                                  prev
                                    ? {
                                        ...prev,
                                        galleryImages: (prev.galleryImages || []).filter((_, i) => i !== idx),
                                      }
                                    : prev
                                );
                              }}
                              className="absolute top-1 right-1 w-5 h-5 rounded-full bg-black/80 hover:bg-[#B91C1C] text-white flex items-center justify-center cursor-pointer"
                              title="ลบภาพนี้"
                            >
                              <X className="w-3 h-3" />
                            </button>
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div>
                    <label className="block text-[11px] text-[var(--text-body)] mb-1 font-semibold">ลิงก์เพิ่มเติม (URL หรือ #section - ไม่บังคับ)</label>
                    <input
                      type="text"
                      value={editingGroupWork.linkUrl || ''}
                      onChange={(e) => setEditingGroupWork({ ...editingGroupWork, linkUrl: e.target.value })}
                      placeholder="https://... หรือ #published-works"
                      className="w-full px-3 py-2 bg-[var(--surface-alt)] border border-[var(--border-default)] rounded-[8px] text-xs text-[var(--text-heading)] outline-none focus:border-[var(--accent-blue)] font-mono"
                    />
                  </div>
                </div>
                <div className="px-5 py-3 border-t border-[var(--border-default)] bg-[var(--surface-alt)] flex justify-end gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => setEditingGroupWork(null)}
                    className="px-4 py-2 text-xs text-[var(--text-secondary)] hover:text-[var(--text-heading)] rounded-[8px] border border-[var(--border-default)]"
                  >
                    ยกเลิก
                  </button>
                  <button
                    type="submit"
                    className="px-5 py-2 rounded-[8px] bg-[var(--accent-blue)] hover:bg-[var(--accent-blue-hover)] text-white text-xs font-medium"
                  >
                    บันทึกผลงานกลุ่ม
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* AI Cover Studio Modal */}
        <AICoverStudioModal
          isOpen={showAiCoverModal}
          onClose={() => setShowAiCoverModal(false)}
          storyTitle={editingStory?.title}
          subtitle={editingStory?.subtitle}
          category={editingStory?.category}
          onSelectImage={(newUrl) => {
            setEditingStory((prev) => (prev ? { ...prev, imageUrl: newUrl } : prev));
          }}
        />

        {/* Universal Pre-Publish / Edit / Settings / Delete Confirmation Modal */}
        <AdminChangeConfirmModal
          action={pendingAdminAction}
          onCancel={() => setPendingAdminAction(null)}
        />
      </div>
    </div>
  );
};
