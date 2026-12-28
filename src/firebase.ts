import { initializeApp } from 'firebase/app';
import {
  getAuth,
  GoogleAuthProvider,
  signInWithPopup,
  signOut,
  onAuthStateChanged,
  User
} from 'firebase/auth';
import {
  getFirestore,
  initializeFirestore,
  doc,
  getDoc,
  getDocFromServer,
  getDocs,
  collection,
  setDoc,
  deleteDoc,
  onSnapshot,
  arrayUnion
} from 'firebase/firestore';
import firebaseConfig from '../firebase-applet-config.json';
import {
  AppData,
  HeroStory,
  KnowledgeItem,
  PublishedWork,
  ViralClip,
  IncidentMilestone,
  MusicSettings,
  ChatbotSettings,
  NewsSubscriber,
  NewsBroadcastLog,
  MarqueeTickerSettings
} from './types';

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const isSafariBrowser =
  typeof navigator !== 'undefined' &&
  /^((?!chrome|android|crios|fxios|edgios).)*safari/i.test(navigator.userAgent);

export const db = (() => {
  try {
    return initializeFirestore(
      app,
      isSafariBrowser
        ? { experimentalForceLongPolling: true }
        : { experimentalAutoDetectLongPolling: true },
      firebaseConfig.firestoreDatabaseId
    );
  } catch {
    return getFirestore(app, firebaseConfig.firestoreDatabaseId);
  }
})();
export const auth = getAuth(app);

export const ADMIN_EMAILS = [
  'jakwil@jakwil.page',
  'auditpicture.webapp@gmail.com',
] as const;

export const PASSCODE_EXEMPT_ADMIN_EMAILS = [
  'auditpicture.webapp@gmail.com',
] as const;

export function isAuthorizedAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return (ADMIN_EMAILS as readonly string[]).includes(normalized);
}

export function isPasscodeExemptAdminEmail(email?: string | null): boolean {
  if (!email) return false;
  const normalized = email.trim().toLowerCase();
  return (PASSCODE_EXEMPT_ADMIN_EMAILS as readonly string[]).includes(normalized);
}

export async function getAdminAuthHeaders(): Promise<Record<string, string>> {
  const user = auth.currentUser;
  if (!user) return {};
  try {
    const token = await user.getIdToken();
    return token ? { Authorization: `Bearer ${token}` } : {};
  } catch {
    return {};
  }
}

export async function signInAdminWithGoogle(hintEmail?: string): Promise<User> {
  const provider = new GoogleAuthProvider();
  provider.setCustomParameters({
    prompt: 'select_account',
    ...(hintEmail ? { login_hint: hintEmail } : {}),
  });
  const result = await signInWithPopup(auth, provider);
  const email = result.user?.email?.trim().toLowerCase();
  if (!isAuthorizedAdminEmail(email)) {
    await signOut(auth);
    throw new Error(
      `บัญชี Google (${result.user?.email || 'ไม่ระบุอีเมล'}) ไม่มีสิทธิ์ผู้ดูแลระบบ (อนุญาตเฉพาะ jakwil@jakwil.page และ auditpicture.webapp@gmail.com)`
    );
  }
  return result.user;
}

export async function signOutAdmin(): Promise<void> {
  await signOut(auth);
}

export { onAuthStateChanged };

function stripUndefined<T extends Record<string, any>>(obj: T): T {
  const cleaned: Record<string, any> = {};
  for (const [key, value] of Object.entries(obj)) {
    if (value !== undefined) {
      cleaned[key] = value;
    }
  }
  return cleaned as T;
}

// Test connection shortly after boot so it never competes with initial public data hydration
async function testConnection() {
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}
if (typeof window !== 'undefined') {
  window.setTimeout(() => {
    void testConnection();
  }, 2000);
}

// Error handler specification
export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
) {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid || null,
      email: auth.currentUser?.email || null,
      emailVerified: auth.currentUser?.emailVerified || null,
      isAnonymous: auth.currentUser?.isAnonymous || null,
      tenantId: auth.currentUser?.tenantId || null,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.warn('Firestore Operation Info: ', JSON.stringify(errInfo));
  return errInfo;
}

// Convert Google Drive link or web audio link to direct streaming audio link via proxy
export function parseGoogleDriveAudioUrl(url: string): string {
  if (!url) return 'https://cdn.freesound.org/previews/612/612095_5674468-lq.mp3';
  const trimmed = url.trim();

  // If already an audio proxy URL or data URI
  if (trimmed.startsWith('/api/audio-proxy') || trimmed.startsWith('data:audio')) {
    return trimmed;
  }

  // If already a direct audio file link (.mp3, .wav, .ogg, etc.) and NOT a google drive link
  if (/\.(mp3|wav|ogg|aac|m4a)(\?.*)?$/i.test(trimmed) && !trimmed.includes('drive.google.com')) {
    return trimmed;
  }

  // Extract Google Drive file ID from /file/d/FILE_ID or id=FILE_ID or /folders/ or long hash
  const fileIdMatch =
    trimmed.match(/\/file\/d\/([a-zA-Z0-9_-]+)/) ||
    trimmed.match(/[?&]id=([a-zA-Z0-9_-]+)/) ||
    trimmed.match(/\/folders\/([a-zA-Z0-9_-]+)/) ||
    trimmed.match(/drive\.google\.com\/.*\/([a-zA-Z0-9_-]{25,})/);

  if (fileIdMatch && fileIdMatch[1]) {
    const fileId = fileIdMatch[1];
    return `/api/audio-proxy?id=${fileId}&url=${encodeURIComponent(trimmed)}`;
  }

  // If user pasted general Google Drive URL (like drive.google.com/drive/u/0/home)
  if (trimmed.includes('drive.google.com') || trimmed.includes('docs.google.com')) {
    return `/api/audio-proxy?url=${encodeURIComponent(trimmed)}`;
  }

  // If another external web audio URL
  if (trimmed.startsWith('http://') || trimmed.startsWith('https://')) {
    return `/api/audio-proxy?url=${encodeURIComponent(trimmed)}`;
  }

  return 'https://cdn.freesound.org/previews/612/612095_5674468-lq.mp3';
}

// Default Music Settings
export const defaultMusicSettings: MusicSettings = {
  driveUrl: '',
  streamUrl: '',
  title: 'PR - SAI Thailand Ambient Melody',
  defaultVolume: 0,
  duckingVolume: 0,
  enabled: false,
  updatedAt: new Date().toISOString(),
};

// Default Chatbot Settings (เปิดใช้งานเป็นไอคอนเริ่มต้น ไม่เปิดหน้าต่างอ้าอัตโนมัติ)
export const defaultChatbotSettings: ChatbotSettings = {
  enabled: true,
  autoOpen: false,
  welcomeMessage:
    'สวัสดีครับ/ค่ะ ยินดีต้อนรับสู่ PR - SAI Thailand! ผม/ดิฉันคือผู้ช่วย AI ประชาสัมพันธ์องค์กร พร้อมให้ข้อมูลภารกิจการตรวจเงินแผ่นดิน สื่อประชาสัมพันธ์ และรายงานข้อเท็จจริงสถานการณ์อาคาร สตง. ทรุดตัว สอบถามเรื่องใดได้เลยครับ/ค่ะ',
  updatedAt: new Date().toISOString(),
};

// Default Marquee Ticker Settings (แถบข้อความประกาศวิ่งใต้บาร์บน)
export const defaultMarqueeTicker: MarqueeTickerSettings = {
  enabled: true,
  direction: 'right-to-left', // เปลี่ยนเป็นขวาไปซ้ายตามคำสั่งผู้ใช้
  speedSeconds: 85, // เคลื่อนไหวช้ามากๆ (85 วินาทีต่อรอบ อ่านง่ายนุ่มนวล)
  pauseOnHover: true,
  prefixLabel: '',
  messages: [
    {
      id: 'msg-1',
      text: 'ศูนย์กลางประชาสัมพันธ์และสื่อสารองค์กร สตง. · SAI THAILAND',
      textColor: '#f59e0b',
      dotColor: '#f59e0b',
      active: true,
    },
    {
      id: 'msg-2',
      text: 'ร่วมสร้างความโปร่งใส แจ้งเบาะแสการใช้เงินแผ่นดิน โทรสายด่วน สตง. 1730 ตลอด 24 ชั่วโมง',
      textColor: '#38bdf8',
      dotColor: '#38bdf8',
      linkUrl: 'tel:1730',
      active: true,
    },
    {
      id: 'msg-3',
      text: 'ติดตามความคืบหน้าสถานการณ์อาคาร สตง. และมาตรการความปลอดภัยวิศวกรรมโครงสร้าง',
      textColor: '#f43f5e',
      dotColor: '#f43f5e',
      linkUrl: '#incident-timeline',
      active: true,
    },
    {
      id: 'msg-4',
      text: 'ขอรับการสนับสนุนสื่อประชาสัมพันธ์และวิทยากรได้ที่ระบบออนไลน์ pr-request-system',
      textColor: '#34d399',
      dotColor: '#34d399',
      linkUrl: 'https://pr-request-system.vercel.app',
      active: true,
    },
  ],
  updatedAt: new Date().toISOString(),
};

// Default News Subscribers
export const defaultNewsSubscribers: NewsSubscriber[] = [
  {
    id: 'sub-admin-jakwil',
    email: 'jakwil@jakwil.page',
    storyId: 'story-photo-1',
    storyTitle: 'ข่าวภาพนิ่ง: คณะผู้บริหารและผู้ตรวจเงินแผ่นดินลงพื้นที่ตรวจสอบงานโครงสร้างและข้อเท็จจริง',
    category: 'ข่าวภาพนิ่ง / ภาพกิจกรรม',
    subscribedAt: '2026-10-18T10:00:00.000Z',
    active: true,
    tags: ['ผู้ดูแลระบบ', 'ข่าวเด่น สตง.', 'ทุกหมวดหมู่'],
    notifyCount: 1,
    lastNotifiedAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'sub-1',
    email: 'somchai.audit@egat.co.th',
    storyId: 'story-info-1',
    storyTitle: 'Infographic: สรุปผลสัมฤทธิ์การตรวจเงินแผ่นดิน คืนเงินหลวงกลับสู่ชาติกว่า 1.8 หมื่นล้านบาท',
    category: 'อินโฟกราฟิกสรุปสาระสำคัญ',
    subscribedAt: '2026-10-12T09:30:00.000Z',
    active: true,
    tags: ['การเงินการคลัง', 'ผลสัมฤทธิ์'],
    notifyCount: 2,
    lastNotifiedAt: '2026-10-14T11:00:00.000Z',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'sub-2',
    email: 'karnjana.p@dpt.go.th',
    storyId: 'story-photo-1',
    storyTitle: 'ข่าวภาพนิ่ง: คณะผู้บริหารและผู้ตรวจเงินแผ่นดินลงพื้นที่ตรวจสอบงานโครงสร้างและข้อเท็จจริง',
    category: 'ข่าวภาพนิ่ง / ภาพกิจกรรม',
    subscribedAt: '2026-10-13T10:15:00.000Z',
    active: true,
    tags: ['วิศวกรรม', 'อาคารสตง', 'ความปลอดภัย'],
    notifyCount: 1,
    lastNotifiedAt: '2026-10-14T11:00:00.000Z',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'sub-3',
    email: 'prasert.finance@bb.go.th',
    storyId: 'story-1',
    storyTitle: 'นวัตกรรม Digital Audit & MRV พลิกโฉมความโปร่งใสภาครัฐด้วย Data Analytics',
    category: 'นวัตกรรมดิจิทัล สตง.',
    subscribedAt: '2026-10-14T14:20:00.000Z',
    active: true,
    tags: ['Digital Audit', 'เทคโนโลยี', 'Data Analytics'],
    notifyCount: 0,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'sub-4',
    email: 'wiparat.mcu@gmail.com',
    storyId: 'story-4',
    storyTitle: 'ศูนย์บัญชาการตรวจเงินแผ่นดิน: เทคโนโลยี AI สกัดกั้นการทุจริตเชิงรุก',
    category: 'ภารกิจตรวจสอบ',
    subscribedAt: '2026-10-15T08:45:00.000Z',
    active: true,
    tags: ['AI', 'ป้องปรามทุจริต'],
    notifyCount: 1,
    lastNotifiedAt: '2026-10-15T16:00:00.000Z',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'sub-5',
    email: 'nattapol.news@thaipbs.or.th',
    storyId: 'story-video-1',
    storyTitle: 'ข่าววิดีโอ: เปิดห้องส่งสตูดิโอ สตง. ถ่ายทอดสดเจาะลึกงบประมาณและข้อมูลการตรวจสอบแบบเรียลไทม์',
    category: 'รายการโทรทัศน์ / วิดีโอ',
    subscribedAt: '2026-10-15T11:10:00.000Z',
    active: true,
    tags: ['สื่อมวลชน', 'วิดีโอสตูดิโอ', 'ถ่ายทอดสด'],
    notifyCount: 0,
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'sub-6',
    email: 'anchalee.civil@eit.or.th',
    storyId: 'story-3',
    storyTitle: 'รายงานสถานการณ์และมาตรการวิศวกรรม: อาคาร สตง. ทรุดตัว ล่าสุด',
    category: 'แถลงการณ์สำคัญ',
    subscribedAt: '2026-10-16T13:00:00.000Z',
    active: true,
    tags: ['วิศวกรรมสถาน', 'แถลงการณ์', 'มาตรการความปลอดภัย'],
    notifyCount: 1,
    lastNotifiedAt: '2026-10-16T17:00:00.000Z',
    updatedAt: new Date().toISOString(),
  },
  {
    id: 'sub-7',
    email: 'pr.officer@mof.go.th',
    storyId: 'story-5',
    storyTitle: 'แคมเปญพลังพลเมือง: ร่วมตรวจสอบงบประมาณท้องถิ่นทั่วไทย',
    category: 'การมีส่วนร่วมประชาชน',
    subscribedAt: '2026-10-16T15:30:00.000Z',
    active: true,
    tags: ['ภาคประชาชน', 'สายด่วน1730'],
    notifyCount: 0,
    updatedAt: new Date().toISOString(),
  }
];

export const defaultNewsBroadcasts: NewsBroadcastLog[] = [
  {
    id: 'bcast-1',
    storyId: 'story-photo-1',
    storyTitle: 'ข่าวภาพนิ่ง: คณะผู้บริหารและผู้ตรวจเงินแผ่นดินลงพื้นที่ตรวจสอบงานโครงสร้างและข้อเท็จจริง',
    subject: '📢 แจ้งเตือนข่าวสำคัญ สตง.: คณะผู้บริหารลงพื้นที่ตรวจสอบงานโครงสร้างและแถลงความคืบหน้า',
    summary: 'สรุปผลการตรวจสอบร่วมกับ วสท. และกรมโยธาธิการฯ ยืนยันโครงสร้างปลอดภัย บุคลากรและประชาชนมั่นใจได้',
    recipientCount: 3,
    recipients: ['karnjana.p@dpt.go.th', 'anchalee.civil@eit.or.th', 'somchai.audit@egat.co.th'],
    aiGenerated: true,
    sentAt: '2026-10-14T11:00:00.000Z'
  }
];

export type AppCollectionName =
  | 'heroStories'
  | 'knowledgeBase'
  | 'publishedWorks'
  | 'viralClips'
  | 'incidentTimeline';

let seedingInFlight: Promise<void> | null = null;
const LOCAL_DELETED_KEY = 'sai_deleted_mockup_keys_v1';

function getLocalDeletedSet(): Set<string> {
  if (typeof window === 'undefined') return new Set();
  try {
    const raw = window.localStorage.getItem(LOCAL_DELETED_KEY);
    if (!raw) return new Set();
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? new Set(parsed.map(String)) : new Set();
  } catch {
    return new Set();
  }
}

function addLocalDeletedKey(key: string) {
  if (typeof window === 'undefined') return;
  try {
    const set = getLocalDeletedSet();
    set.add(key);
    window.localStorage.setItem(LOCAL_DELETED_KEY, JSON.stringify(Array.from(set)));
  } catch {
    // Ignore storage quota errors
  }
}

function clearLocalDeletedKeys() {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(LOCAL_DELETED_KEY);
  } catch {
    // Ignore
  }
}

export class FirestoreQuotaError extends Error {
  constructor(message = 'Firestore daily quota exceeded') {
    super(message);
    this.name = 'FirestoreQuotaError';
  }
}

export function isFirestoreQuotaError(err: unknown): boolean {
  if (!err) return false;
  if (err instanceof FirestoreQuotaError) return true;
  const code = typeof (err as any)?.code === 'string' || typeof (err as any)?.code === 'number'
    ? String((err as any).code).toLowerCase()
    : '';
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    code === 'resource-exhausted' ||
    code === '429' ||
    msg.includes('resource_exhausted') ||
    msg.includes('resource-exhausted') ||
    msg.includes('quota limit exceeded') ||
    msg.includes('quota exceeded') ||
    msg.includes(': 429')
  );
}

const PUBLIC_CACHE_KEY = 'sai_public_cache_v4';
const LEGACY_PUBLIC_CACHE_KEYS = ['sai_public_cache_v3', 'sai_public_cache_v2'];
const PUBLIC_CACHE_META_KEY = 'sai_public_cache_meta_v4';
const LEGACY_PUBLIC_CACHE_META_KEY = 'sai_public_cache_meta_v3';
const PUBLIC_IDB_NAME = 'sai_public_cache_idb_v2';
const PUBLIC_IDB_STORE = 'snapshots';
const PUBLIC_IDB_RECORD_KEY = 'public_app_data';
const MAX_LOCALSTORAGE_CHARS = 1_800_000;

export interface PublishedWorksCounts {
  total: number;
  video: number;
  photo: number;
  infographic: number;
  report: number;
}

interface PublicCacheMeta {
  revision: string;
  worksCount: number;
  complete?: boolean;
  coverReady?: boolean;
  counts?: PublishedWorksCounts | null;
  savedAt: number;
}

interface PublicCacheRecord {
  data: Partial<AppData>;
  meta: PublicCacheMeta | null;
}

function openPublicCacheDb(): Promise<IDBDatabase | null> {
  if (typeof window === 'undefined' || typeof window.indexedDB === 'undefined') {
    return Promise.resolve(null);
  }
  return new Promise((resolve) => {
    try {
      const req = window.indexedDB.open(PUBLIC_IDB_NAME, 1);
      req.onupgradeneeded = () => {
        const dbInstance = req.result;
        if (!dbInstance.objectStoreNames.contains(PUBLIC_IDB_STORE)) {
          dbInstance.createObjectStore(PUBLIC_IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => resolve(null);
      req.onblocked = () => resolve(null);
    } catch {
      resolve(null);
    }
  });
}

async function readPublicCacheFromIdb(): Promise<PublicCacheRecord | null> {
  const idb = await openPublicCacheDb();
  if (!idb) return null;
  return new Promise((resolve) => {
    try {
      const tx = idb.transaction(PUBLIC_IDB_STORE, 'readonly');
      const store = tx.objectStore(PUBLIC_IDB_STORE);
      const req = store.get(PUBLIC_IDB_RECORD_KEY);
      req.onsuccess = () => {
        idb.close();
        const val = req.result as PublicCacheRecord | undefined;
        if (val && typeof val === 'object' && val.data && typeof val.data === 'object') {
          resolve(val);
        } else {
          resolve(null);
        }
      };
      req.onerror = () => {
        idb.close();
        resolve(null);
      };
    } catch {
      idb.close();
      resolve(null);
    }
  });
}

async function writePublicCacheToIdb(record: PublicCacheRecord): Promise<void> {
  const idb = await openPublicCacheDb();
  if (!idb) return;
  return new Promise((resolve) => {
    try {
      const tx = idb.transaction(PUBLIC_IDB_STORE, 'readwrite');
      const store = tx.objectStore(PUBLIC_IDB_STORE);
      store.put(record, PUBLIC_IDB_RECORD_KEY);
      tx.oncomplete = () => {
        idb.close();
        resolve();
      };
      tx.onerror = () => {
        idb.close();
        resolve();
      };
      tx.onabort = () => {
        idb.close();
        resolve();
      };
    } catch {
      idb.close();
      resolve();
    }
  });
}

function buildCompactCacheData(data: Partial<AppData>): Partial<AppData> {
  const compact: Partial<AppData> = {};
  if (Array.isArray(data.heroStories)) compact.heroStories = data.heroStories.slice(0, 10);
  if (Array.isArray(data.knowledgeBase)) compact.knowledgeBase = data.knowledgeBase;
  if (Array.isArray(data.publishedWorks)) compact.publishedWorks = data.publishedWorks;
  if (Array.isArray(data.viralClips)) compact.viralClips = data.viralClips;
  if (Array.isArray(data.incidentTimeline)) compact.incidentTimeline = data.incidentTimeline;
  if (data.musicSettings) compact.musicSettings = data.musicSettings;
  if (data.chatbotSettings) compact.chatbotSettings = data.chatbotSettings;
  if (data.marqueeTicker) compact.marqueeTicker = data.marqueeTicker;
  return compact;
}

function clearLegacyPublicCache(): void {
  if (typeof window === 'undefined') return;
  try {
    LEGACY_PUBLIC_CACHE_KEYS.forEach((k) => window.localStorage.removeItem(k));
    window.localStorage.removeItem(LEGACY_PUBLIC_CACHE_META_KEY);
  } catch {
    // Ignore storage errors
  }
}

export function getCachedAppDataSnapshot(): Partial<AppData> | null {
  if (typeof window === 'undefined') return null;
  try {
    clearLegacyPublicCache();
    const raw = window.localStorage.getItem(PUBLIC_CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object') return null;
    return parsed as Partial<AppData>;
  } catch {
    return null;
  }
}

export async function loadCachedAppDataSnapshotAsync(): Promise<Partial<AppData> | null> {
  clearLegacyPublicCache();
  const idbRecord = await readPublicCacheFromIdb();
  if (idbRecord?.data && Object.keys(idbRecord.data).length > 0) {
    return idbRecord.data;
  }
  return getCachedAppDataSnapshot();
}

function getCachedAppDataMeta(): PublicCacheMeta | null {
  if (typeof window === 'undefined') return null;
  try {
    const raw = window.localStorage.getItem(PUBLIC_CACHE_META_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || !parsed.revision) return null;
    return parsed as PublicCacheMeta;
  } catch {
    return null;
  }
}

export function looksLikeDefaultSeedWorks(works?: PublishedWork[]): boolean {
  if (!Array.isArray(works) || works.length === 0) return false;
  if (works.length > 30) return false;
  const seedLikeCount = works.filter((w) => /^work-(v-reel|video-|cinema-|info-|photo-)/.test(w.id || '')).length;
  return seedLikeCount / works.length >= 0.7;
}

export function saveCachedAppDataSnapshot(
  data: Partial<AppData>,
  revision?: string,
  options?: { complete?: boolean; coverReady?: boolean; counts?: PublishedWorksCounts | null }
): void {
  if (typeof window === 'undefined') return;
  try {
    clearLegacyPublicCache();
    const compact = buildCompactCacheData(data);
    const worksCount = compact.publishedWorks?.length || 0;
    const isSeedOnly = looksLikeDefaultSeedWorks(compact.publishedWorks);

    // Never persist default mock works into cache as a valid live snapshot
    if (isSeedOnly && options?.complete !== true && options?.coverReady !== true) {
      return;
    }

    const existingMeta = getCachedAppDataMeta();
    const effectiveComplete =
      typeof options?.complete === 'boolean'
        ? options.complete
        : existingMeta?.complete && worksCount >= (existingMeta.worksCount || 0)
          ? true
          : false;
    const effectiveCoverReady =
      typeof options?.coverReady === 'boolean'
        ? options.coverReady
        : effectiveComplete || Boolean(existingMeta?.coverReady);
    const effectiveCounts = options?.counts ?? existingMeta?.counts ?? null;

    const meta: PublicCacheMeta | null = revision
      ? {
          revision,
          worksCount,
          complete: effectiveComplete,
          coverReady: effectiveCoverReady,
          counts: effectiveCounts,
          savedAt: Date.now(),
        }
      : existingMeta
        ? {
            ...existingMeta,
            worksCount: Math.max(worksCount, existingMeta.worksCount || 0),
            coverReady: effectiveCoverReady,
            counts: effectiveCounts,
            savedAt: Date.now(),
          }
        : null;

    // Avoid overwriting a large cached dataset with a smaller partial snapshot when no explicit complete flag is passed
    if (
      !options?.complete &&
      !options?.coverReady &&
      existingMeta?.complete &&
      existingMeta.worksCount > 50 &&
      worksCount < existingMeta.worksCount
    ) {
      return;
    }

    // Also never shrink a complete archive cache with a cover-only snapshot of the exact same revision
    if (
      existingMeta?.complete &&
      revision &&
      existingMeta.revision === revision &&
      existingMeta.worksCount > worksCount &&
      !options?.complete
    ) {
      return;
    }

    // Always persist full snapshot asynchronously in IndexedDB (handles 2,000+ docs without 5MB overflow)
    void writePublicCacheToIdb({ data: compact, meta });

    // Only mirror into localStorage if safely below the 5MB UTF-16 quota
    try {
      const serialized = JSON.stringify(compact);
      if (serialized.length <= MAX_LOCALSTORAGE_CHARS) {
        window.localStorage.setItem(PUBLIC_CACHE_KEY, serialized);
      } else {
        window.localStorage.removeItem(PUBLIC_CACHE_KEY);
      }
      if (meta) {
        window.localStorage.setItem(PUBLIC_CACHE_META_KEY, JSON.stringify(meta));
      }
    } catch {
      // Ignore localStorage quota errors; IndexedDB holds the full snapshot
    }
  } catch {
    // Ignore storage quota or private-mode errors gracefully
  }
}

const FIRESTORE_REST_BASE = `https://firestore.googleapis.com/v1/projects/${firebaseConfig.projectId}/databases/${firebaseConfig.firestoreDatabaseId}/documents`;

function decodeFirestoreValue(val: any): any {
  if (!val || typeof val !== 'object') return undefined;
  if ('nullValue' in val) return null;
  if ('booleanValue' in val) return Boolean(val.booleanValue);
  if ('integerValue' in val) return Number(val.integerValue);
  if ('doubleValue' in val) return Number(val.doubleValue);
  if ('timestampValue' in val) return val.timestampValue;
  if ('stringValue' in val) return val.stringValue;
  if ('bytesValue' in val) return val.bytesValue;
  if ('referenceValue' in val) return val.referenceValue;
  if ('geoPointValue' in val) return val.geoPointValue;
  if ('arrayValue' in val) {
    const items = Array.isArray(val.arrayValue?.values) ? val.arrayValue.values : [];
    return items.map(decodeFirestoreValue);
  }
  if ('mapValue' in val) {
    return decodeFirestoreFields(val.mapValue?.fields);
  }
  return undefined;
}

function decodeFirestoreFields(fields?: Record<string, any>): Record<string, any> {
  if (!fields || typeof fields !== 'object') return {};
  const result: Record<string, any> = {};
  for (const [key, value] of Object.entries(fields)) {
    const decoded = decodeFirestoreValue(value);
    if (decoded !== undefined) {
      result[key] = decoded;
    }
  }
  return result;
}

async function fetchDocViaRest<T>(docPath: string, signal?: AbortSignal): Promise<{ exists: boolean; data?: T }> {
  const url = `${FIRESTORE_REST_BASE}/${docPath}?key=${encodeURIComponent(firebaseConfig.apiKey)}`;
  const res = await fetch(url, {
    method: 'GET',
    cache: 'no-store',
    signal,
  });
  if (res.status === 404) {
    return { exists: false };
  }
  if (res.status === 429) {
    throw new FirestoreQuotaError(`REST GET ${docPath} quota exceeded (429)`);
  }
  if (!res.ok) {
    throw new Error(`REST GET ${docPath} failed: ${res.status}`);
  }
  const json = await res.json();
  if (!json?.fields) {
    return { exists: false };
  }
  return { exists: true, data: decodeFirestoreFields(json.fields) as T };
}

function sleepWithAbort(ms: number, signal?: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal?.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const id = window.setTimeout(() => {
      signal?.removeEventListener('abort', onAbort);
      resolve();
    }, ms);
    const onAbort = () => {
      window.clearTimeout(id);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal?.addEventListener('abort', onAbort, { once: true });
  });
}

async function fetchCollectionCountViaRest(
  collectionId: AppCollectionName,
  signal?: AbortSignal
): Promise<number | null> {
  try {
    const url = `${FIRESTORE_REST_BASE}:runAggregationQuery?key=${encodeURIComponent(firebaseConfig.apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredAggregationQuery: {
          aggregations: [{ alias: 'count', count: {} }],
          structuredQuery: { from: [{ collectionId }] },
        },
      }),
      signal,
    });
    if (res.status === 429) {
      throw new FirestoreQuotaError(`REST count ${collectionId} quota exceeded (429)`);
    }
    if (!res.ok) return null;
    const rows = await res.json();
    const rawCount = rows?.[0]?.result?.aggregateFields?.count?.integerValue;
    const parsed = Number(rawCount);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
  } catch (err) {
    if (isFirestoreQuotaError(err)) throw err;
    return null;
  }
}

interface RestCollectionResult<T> {
  items: T[];
  partial: boolean;
  quotaExceeded: boolean;
}

async function fetchCollectionViaRest<T extends { id: string }>(
  collectionId: AppCollectionName,
  signal?: AbortSignal,
  options?: {
    pageSize?: number;
    direction?: 'ASCENDING' | 'DESCENDING';
    paceMs?: number;
    onProgress?: (items: T[], done: boolean) => void;
  }
): Promise<RestCollectionResult<T>> {
  const url = `${FIRESTORE_REST_BASE}:runQuery?key=${encodeURIComponent(firebaseConfig.apiKey)}`;
  const PAGE_SIZE = options?.pageSize ?? 300;
  const MAX_PAGES = 40;
  const direction = options?.direction ?? 'ASCENDING';
  const paceMs = options?.paceMs ?? 0;
  const items: T[] = [];
  const seenIds = new Set<string>();
  let lastDocName: string | null = null;

  for (let page = 0; page < MAX_PAGES; page++) {
    if (page > 0 && paceMs > 0) {
      await sleepWithAbort(paceMs, signal);
    }

    const structuredQuery: Record<string, any> = {
      from: [{ collectionId }],
      orderBy: [{ field: { fieldPath: '__name__' }, direction }],
      limit: PAGE_SIZE,
    };
    if (lastDocName) {
      structuredQuery.startAt = {
        values: [{ referenceValue: lastDocName }],
        before: false,
      };
    }

    let rows: any = null;
    let lastErr: unknown = null;
    const retryDelays = [700, 1600, 3200];

    for (let attempt = 0; attempt <= retryDelays.length; attempt++) {
      try {
        const res = await fetch(url, {
          method: 'POST',
          cache: 'no-store',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ structuredQuery }),
          signal,
        });
        if (res.status === 429) {
          throw new FirestoreQuotaError(`REST runQuery ${collectionId} quota exceeded (429)`);
        }
        if (!res.ok) {
          throw new Error(`REST runQuery ${collectionId} failed: ${res.status}`);
        }
        const json = await res.json();
        if (Array.isArray(json)) {
          const errRow = json.find((r) => r?.error);
          if (errRow?.error) {
            if (errRow.error.code === 429 || errRow.error.status === 'RESOURCE_EXHAUSTED') {
              throw new FirestoreQuotaError(errRow.error.message || 'Firestore quota exceeded');
            }
            throw new Error(errRow.error.message || `REST runQuery ${collectionId} error`);
          }
        }
        rows = json;
        lastErr = null;
        break;
      } catch (err) {
        lastErr = err;
        if (signal?.aborted) break;
        if (isFirestoreQuotaError(err) && attempt < retryDelays.length) {
          await sleepWithAbort(retryDelays[attempt], signal);
          continue;
        }
        break;
      }
    }

    if (lastErr !== null) {
      const hitQuota = isFirestoreQuotaError(lastErr);
      if (items.length > 0) {
        // Preserve every real item already fetched instead of throwing them away!
        options?.onProgress?.([...items], true);
        return { items, partial: true, quotaExceeded: hitQuota };
      }
      throw lastErr;
    }

    if (!Array.isArray(rows)) break;

    let pageDocCount = 0;
    let newestDocName: string | null = null;
    for (const row of rows) {
      if (row?.document?.name && row?.document?.fields) {
        pageDocCount++;
        newestDocName = String(row.document.name);
        const docId = newestDocName.split('/').pop() || '';
        if (docId && !seenIds.has(docId)) {
          seenIds.add(docId);
          const decoded = decodeFirestoreFields(row.document.fields);
          items.push({ ...(decoded as T), id: docId });
        }
      }
    }

    const done = pageDocCount < PAGE_SIZE || !newestDocName;
    if (options?.onProgress && items.length > 0) {
      options.onProgress([...items], done);
    }

    if (done) {
      break;
    }
    lastDocName = newestDocName;
  }

  return { items, partial: false, quotaExceeded: false };
}

async function fetchMediaTypeCountViaRest(
  mediaType: 'video' | 'photo' | 'infographic' | 'report',
  signal?: AbortSignal
): Promise<number | null> {
  try {
    const url = `${FIRESTORE_REST_BASE}:runAggregationQuery?key=${encodeURIComponent(firebaseConfig.apiKey)}`;
    const res = await fetch(url, {
      method: 'POST',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        structuredAggregationQuery: {
          aggregations: [{ alias: 'count', count: {} }],
          structuredQuery: {
            from: [{ collectionId: 'publishedWorks' }],
            where: {
              fieldFilter: {
                field: { fieldPath: 'mediaType' },
                op: 'EQUAL',
                value: { stringValue: mediaType },
              },
            },
          },
        },
      }),
      signal,
    });
    if (res.status === 429) throw new FirestoreQuotaError(`REST count ${mediaType} quota exceeded (429)`);
    if (!res.ok) return null;
    const rows = await res.json();
    const rawCount = rows?.[0]?.result?.aggregateFields?.count?.integerValue;
    const parsed = Number(rawCount);
    return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
  } catch (err) {
    if (isFirestoreQuotaError(err)) throw err;
    return null;
  }
}

async function fetchPublishedWorksCountsViaRest(
  signal?: AbortSignal
): Promise<PublishedWorksCounts | null> {
  const [totalRes, videoRes, photoRes, infoRes, reportRes] = await Promise.allSettled([
    fetchCollectionCountViaRest('publishedWorks', signal),
    fetchMediaTypeCountViaRest('video', signal),
    fetchMediaTypeCountViaRest('photo', signal),
    fetchMediaTypeCountViaRest('infographic', signal),
    fetchMediaTypeCountViaRest('report', signal),
  ]);

  const anyQuota = [totalRes, videoRes, photoRes, infoRes, reportRes].some(
    (r) => r.status === 'rejected' && isFirestoreQuotaError(r.reason)
  );
  if (anyQuota) {
    throw new FirestoreQuotaError('REST count aggregation quota exceeded (429)');
  }

  const total = totalRes.status === 'fulfilled' ? totalRes.value : null;
  const video = videoRes.status === 'fulfilled' && videoRes.value !== null ? videoRes.value : 0;
  const photo = photoRes.status === 'fulfilled' && photoRes.value !== null ? photoRes.value : 0;
  const infographic = infoRes.status === 'fulfilled' && infoRes.value !== null ? infoRes.value : 0;
  const report = reportRes.status === 'fulfilled' && reportRes.value !== null ? reportRes.value : 0;

  if (total === null && video + photo + infographic + report === 0) return null;
  return {
    total: total ?? video + photo + infographic + report,
    video,
    photo,
    infographic,
    report,
  };
}

async function fetchWorksByMediaTypeLimit(
  mediaType: 'video' | 'photo' | 'infographic' | 'report',
  limit: number,
  signal?: AbortSignal
): Promise<PublishedWork[]> {
  const url = `${FIRESTORE_REST_BASE}:runQuery?key=${encodeURIComponent(firebaseConfig.apiKey)}`;
  const res = await fetch(url, {
    method: 'POST',
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      structuredQuery: {
        from: [{ collectionId: 'publishedWorks' }],
        where: {
          fieldFilter: {
            field: { fieldPath: 'mediaType' },
            op: 'EQUAL',
            value: { stringValue: mediaType },
          },
        },
        orderBy: [{ field: { fieldPath: '__name__' }, direction: 'DESCENDING' }],
        limit,
      },
    }),
    signal,
  });
  if (res.status === 429) {
    throw new FirestoreQuotaError(`REST cover ${mediaType} quota exceeded (429)`);
  }
  if (!res.ok) {
    throw new Error(`REST cover ${mediaType} failed: ${res.status}`);
  }
  const rows = await res.json();
  if (!Array.isArray(rows)) return [];
  const items: PublishedWork[] = [];
  for (const row of rows) {
    if (row?.error) {
      if (row.error.code === 429 || row.error.status === 'RESOURCE_EXHAUSTED') {
        throw new FirestoreQuotaError(row.error.message || 'Firestore quota exceeded');
      }
      throw new Error(row.error.message || `REST cover ${mediaType} error`);
    }
    if (row?.document?.name && row?.document?.fields) {
      const docId = String(row.document.name).split('/').pop() || '';
      const decoded = decodeFirestoreFields(row.document.fields);
      items.push({ ...(decoded as PublishedWork), id: docId });
    }
  }
  return items;
}

async function fetchCoverPublishedWorksViaRest(
  signal?: AbortSignal
): Promise<{ items: PublishedWork[]; quotaExceeded: boolean }> {
  const results = await Promise.allSettled([
    fetchWorksByMediaTypeLimit('video', 80, signal),
    fetchWorksByMediaTypeLimit('infographic', 30, signal),
    fetchWorksByMediaTypeLimit('photo', 30, signal),
    fetchWorksByMediaTypeLimit('report', 12, signal),
  ]);

  const seen = new Set<string>();
  const merged: PublishedWork[] = [];
  let quotaExceeded = false;
  for (const r of results) {
    if (r.status === 'fulfilled') {
      for (const item of r.value) {
        if (item.id && !seen.has(item.id)) {
          seen.add(item.id);
          merged.push(item);
        }
      }
    } else if (isFirestoreQuotaError(r.reason)) {
      quotaExceeded = true;
    }
  }
  return { items: merged, quotaExceeded };
}

export interface FullArchiveFetchResult {
  items: PublishedWork[];
  complete: boolean;
  quotaExceeded: boolean;
  fromCache?: boolean;
  remoteTotal?: number | null;
}

// On-demand full archive loader: triggered ONLY when user searches, switches to browse a full category,
// or clicks "โหลดเพิ่มเติม" — cached permanently in IndexedDB per revision for zero repeat reads.
export async function fetchFullPublishedWorksArchive(options?: {
  forceRefresh?: boolean;
  currentAppData?: Partial<AppData>;
  onProgress?: (works: PublishedWork[], done: boolean) => void;
}): Promise<FullArchiveFetchResult> {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeoutId =
    controller && typeof window !== 'undefined'
      ? window.setTimeout(() => controller.abort(), 45000)
      : null;

  try {
    const signal = controller?.signal;
    let remoteRevision = '';
    let counts: PublishedWorksCounts | null = null;
    try {
      const [verRes, cntRes] = await Promise.allSettled([
        fetchDocViaRest<{ updatedAt?: string }>('settings/mockup_version', signal),
        fetchPublishedWorksCountsViaRest(signal),
      ]);
      if (verRes.status === 'fulfilled') remoteRevision = verRes.value.data?.updatedAt || '';
      if (cntRes.status === 'fulfilled') counts = cntRes.value;
    } catch {
      // Continue gracefully to cache or paced fetch
    }

    const idbRecord = await readPublicCacheFromIdb();
    const meta = idbRecord?.meta || getCachedAppDataMeta();
    const cachedWorks = idbRecord?.data?.publishedWorks || [];
    const expectedTotal = counts?.total ?? null;

    if (
      !options?.forceRefresh &&
      meta?.complete &&
      remoteRevision &&
      meta.revision === remoteRevision &&
      cachedWorks.length > 0 &&
      (expectedTotal === null || cachedWorks.length >= expectedTotal)
    ) {
      options?.onProgress?.(cachedWorks, true);
      return {
        items: cachedWorks,
        complete: true,
        quotaExceeded: false,
        fromCache: true,
        remoteTotal: expectedTotal,
      };
    }

    const res = await fetchCollectionViaRest<PublishedWork>('publishedWorks', signal, {
      pageSize: 300,
      direction: 'DESCENDING',
      paceMs: 140,
      onProgress: options?.onProgress,
    });

    const isComplete =
      !res.partial &&
      !res.quotaExceeded &&
      (expectedTotal === null || res.items.length >= expectedTotal);

    if (res.items.length > 0 && !res.quotaExceeded) {
      const baseData = options?.currentAppData || idbRecord?.data || {};
      saveCachedAppDataSnapshot(
        { ...baseData, publishedWorks: res.items },
        isComplete ? remoteRevision || new Date().toISOString() : undefined,
        {
          complete: isComplete,
          coverReady: true,
          counts: counts ?? meta?.counts ?? null,
        }
      );
    }

    return {
      items: res.items,
      complete: isComplete,
      quotaExceeded: res.quotaExceeded,
      remoteTotal: expectedTotal,
    };
  } catch (err) {
    if (isFirestoreQuotaError(err)) {
      return { items: [], complete: false, quotaExceeded: true };
    }
    return { items: [], complete: false, quotaExceeded: false };
  } finally {
    if (timeoutId !== null && typeof window !== 'undefined') {
      window.clearTimeout(timeoutId);
    }
  }
}

export interface PublicAppFetchResult {
  data: Partial<AppData>;
  quotaExceeded: boolean;
  fromCacheRevision?: boolean;
  revision?: string;
  worksComplete?: boolean;
  coverReady?: boolean;
  remoteWorksCount?: number | null;
  worksCounts?: PublishedWorksCounts | null;
}

// Fast Cover-First Firestore REST v1 hydration:
// Homepage loads only ~140 cover cards across media types + exact server-side aggregation counts
// (reducing initial reads by ~93% vs loading all 2,169+ records).
// Full archive is fetched on demand via fetchFullPublishedWorksArchive() when users search or load more.
export async function fetchLatestPublicAppDataWithStatus(options?: {
  forceRefresh?: boolean;
  onWorksProgress?: (works: PublishedWork[], done: boolean) => void;
}): Promise<PublicAppFetchResult> {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeoutId =
    controller && typeof window !== 'undefined'
      ? window.setTimeout(() => controller.abort(), 30000)
      : null;

  try {
    const signal = controller?.signal;

    // 1. Check 1-doc sentinel + lightweight category aggregation counts (~5 read units total)
    let versionDoc: { exists: boolean; data?: { updatedAt?: string } } | null = null;
    let worksCounts: PublishedWorksCounts | null = null;
    try {
      const [verRes, cntRes] = await Promise.allSettled([
        fetchDocViaRest<{ updatedAt?: string }>(
          'settings/mockup_version',
          signal
        ),
        fetchPublishedWorksCountsViaRest(signal),
      ]);
      if (verRes.status === 'rejected' && isFirestoreQuotaError(verRes.reason)) {
        return { data: {}, quotaExceeded: true };
      }
      if (verRes.status === 'fulfilled') {
        versionDoc = verRes.value;
      }
      if (cntRes.status === 'fulfilled') {
        worksCounts = cntRes.value;
      }
    } catch (err) {
      if (isFirestoreQuotaError(err)) {
        return { data: {}, quotaExceeded: true };
      }
    }

    const remoteWorksCount = worksCounts?.total ?? null;
    const remoteRevision = versionDoc?.data?.updatedAt || '';

    if (!options?.forceRefresh && remoteRevision && typeof window !== 'undefined') {
      const idbRecord = await readPublicCacheFromIdb();
      const meta = idbRecord?.meta || getCachedAppDataMeta();
      const cached =
        idbRecord?.data && Object.keys(idbRecord.data).length > 0
          ? idbRecord.data
          : getCachedAppDataSnapshot();
      const cachedCount = Array.isArray(cached?.publishedWorks) ? cached.publishedWorks.length : 0;
      const fullMatches =
        Boolean(meta?.complete) &&
        meta?.revision === remoteRevision &&
        !looksLikeDefaultSeedWorks(cached?.publishedWorks) &&
        cachedCount > 0 &&
        (remoteWorksCount === null ? cachedCount > 30 : cachedCount >= remoteWorksCount);
      const coverMatches =
        Boolean(meta?.coverReady) &&
        meta?.revision === remoteRevision &&
        !looksLikeDefaultSeedWorks(cached?.publishedWorks) &&
        cachedCount > 0;

      if (
        (fullMatches || coverMatches) &&
        cached &&
        Array.isArray(cached.heroStories) &&
        cached.heroStories.length > 0
      ) {
        return {
          data: cached,
          quotaExceeded: false,
          fromCacheRevision: true,
          revision: remoteRevision,
          worksComplete: fullMatches,
          coverReady: true,
          remoteWorksCount,
          worksCounts: worksCounts ?? meta?.counts ?? null,
        };
      }
    }

    // 2. Fetch small essential collections & settings + lightweight cover cards (~140 docs max)
    const [
      storiesRes,
      kbRes,
      timelineRes,
      musicRes,
      chatbotRes,
      tickerRes,
      coverWorksRes,
    ] = await Promise.allSettled([
      fetchCollectionViaRest<HeroStory>('heroStories', signal),
      fetchCollectionViaRest<KnowledgeItem>('knowledgeBase', signal),
      fetchCollectionViaRest<IncidentMilestone>('incidentTimeline', signal),
      fetchDocViaRest<MusicSettings>('settings/music', signal),
      fetchDocViaRest<ChatbotSettings>('settings/chatbot', signal),
      fetchDocViaRest<MarqueeTickerSettings>('settings/marqueeTicker', signal),
      fetchCoverPublishedWorksViaRest(signal),
    ]);

    const settledList = [
      storiesRes,
      kbRes,
      timelineRes,
      musicRes,
      chatbotRes,
      tickerRes,
      coverWorksRes,
    ];
    const hitQuotaError =
      settledList.some((res) => res.status === 'rejected' && isFirestoreQuotaError(res.reason)) ||
      (coverWorksRes.status === 'fulfilled' && coverWorksRes.value.quotaExceeded);

    const anyCollectionFulfilled =
      storiesRes.status === 'fulfilled' ||
      coverWorksRes.status === 'fulfilled' ||
      timelineRes.status === 'fulfilled';

    if (anyCollectionFulfilled) {
      const hasSeeded = Boolean(versionDoc?.exists);
      const partial: Partial<AppData> = {};
      let coverReady = false;
      let worksComplete = false;

      if (storiesRes.status === 'fulfilled') {
        const list = [...storiesRes.value.items];
        if (list.length > 0) {
          list.sort((a, b) => (a.order || 0) - (b.order || 0));
          partial.heroStories = list.slice(0, 10);
        } else if (hasSeeded) {
          partial.heroStories = [];
        }
      }
      if (kbRes.status === 'fulfilled') {
        if (kbRes.value.items.length > 0 || hasSeeded) partial.knowledgeBase = kbRes.value.items;
      }
      if (coverWorksRes.status === 'fulfilled') {
        const w = coverWorksRes.value;
        if (w.items.length > 0 || hasSeeded) {
          partial.publishedWorks = w.items;
          coverReady = w.items.length > 0 && !w.quotaExceeded;
          worksComplete =
            !w.quotaExceeded && remoteWorksCount !== null && w.items.length >= remoteWorksCount;
          options?.onWorksProgress?.(w.items, true);
        }
      }
      if (timelineRes.status === 'fulfilled') {
        if (timelineRes.value.items.length > 0 || hasSeeded) {
          partial.incidentTimeline = timelineRes.value.items;
        }
      }
      if (musicRes.status === 'fulfilled' && musicRes.value.exists && musicRes.value.data) {
        partial.musicSettings = musicRes.value.data;
      }
      if (chatbotRes.status === 'fulfilled' && chatbotRes.value.exists && chatbotRes.value.data) {
        partial.chatbotSettings = chatbotRes.value.data;
      }
      if (tickerRes.status === 'fulfilled') {
        partial.marqueeTicker =
          tickerRes.value.exists && tickerRes.value.data
            ? tickerRes.value.data
            : defaultMarqueeTicker;
      }

      if (Object.keys(partial).length > 0) {
        return {
          data: partial,
          quotaExceeded: hitQuotaError,
          revision:
            !hitQuotaError && (coverReady || worksComplete)
              ? remoteRevision || new Date().toISOString()
              : undefined,
          worksComplete,
          coverReady,
          remoteWorksCount,
          worksCounts,
        };
      }
    }

    if (hitQuotaError) {
      return { data: {}, quotaExceeded: true, worksComplete: false, remoteWorksCount, worksCounts };
    }
  } catch (err) {
    if (isFirestoreQuotaError(err)) {
      return { data: {}, quotaExceeded: true, worksComplete: false };
    }
  } finally {
    if (timeoutId !== null && typeof window !== 'undefined') {
      window.clearTimeout(timeoutId);
    }
  }

  // Fallback to Firestore SDK reads (only when REST itself failed for non-quota reasons)
  const [
    versionRes,
    storiesRes,
    kbRes,
    worksRes,
    timelineRes,
    musicRes,
    chatbotRes,
    tickerRes,
  ] = await Promise.allSettled([
    getDoc(doc(db, 'settings', 'mockup_version')),
    getDocs(collection(db, 'heroStories')),
    getDocs(collection(db, 'knowledgeBase')),
    getDocs(collection(db, 'publishedWorks')),
    getDocs(collection(db, 'incidentTimeline')),
    getDoc(doc(db, 'settings', 'music')),
    getDoc(doc(db, 'settings', 'chatbot')),
    getDoc(doc(db, 'settings', 'marqueeTicker')),
  ]);

  const sdkQuotaExceeded = [
    versionRes,
    storiesRes,
    kbRes,
    worksRes,
    timelineRes,
    musicRes,
    chatbotRes,
    tickerRes,
  ].some((res) => res.status === 'rejected' && isFirestoreQuotaError(res.reason));

  const versionSnap = versionRes.status === 'fulfilled' ? versionRes.value : null;
  const hasSeeded = Boolean(versionSnap && versionSnap.exists());
  const sdkRevision =
    versionSnap && versionSnap.exists()
      ? (versionSnap.data()?.updatedAt as string | undefined)
      : undefined;

  const partial: Partial<AppData> = {};

  if (storiesRes.status === 'fulfilled') {
    const snap = storiesRes.value;
    if (!snap.empty) {
      const stories: HeroStory[] = [];
      snap.forEach((d) => stories.push({ ...(d.data() as HeroStory), id: d.id }));
      stories.sort((a, b) => (a.order || 0) - (b.order || 0));
      partial.heroStories = stories.slice(0, 10);
    } else if (hasSeeded) {
      partial.heroStories = [];
    }
  }

  if (kbRes.status === 'fulfilled') {
    const snap = kbRes.value;
    if (!snap.empty) {
      const kb: KnowledgeItem[] = [];
      snap.forEach((d) => kb.push({ ...(d.data() as KnowledgeItem), id: d.id }));
      partial.knowledgeBase = kb;
    } else if (hasSeeded) {
      partial.knowledgeBase = [];
    }
  }

  if (worksRes.status === 'fulfilled') {
    const snap = worksRes.value;
    if (!snap.empty) {
      const works: PublishedWork[] = [];
      snap.forEach((d) => works.push({ ...(d.data() as PublishedWork), id: d.id }));
      partial.publishedWorks = works;
    } else if (hasSeeded) {
      partial.publishedWorks = [];
    }
  }

  if (timelineRes.status === 'fulfilled') {
    const snap = timelineRes.value;
    if (!snap.empty) {
      const timeline: IncidentMilestone[] = [];
      snap.forEach((d) => timeline.push({ ...(d.data() as IncidentMilestone), id: d.id }));
      partial.incidentTimeline = timeline;
    } else if (hasSeeded) {
      partial.incidentTimeline = [];
    }
  }

  if (musicRes.status === 'fulfilled' && musicRes.value.exists()) {
    partial.musicSettings = musicRes.value.data() as MusicSettings;
  }

  if (chatbotRes.status === 'fulfilled' && chatbotRes.value.exists()) {
    partial.chatbotSettings = chatbotRes.value.data() as ChatbotSettings;
  }

  if (tickerRes.status === 'fulfilled') {
    partial.marqueeTicker = tickerRes.value.exists()
      ? (tickerRes.value.data() as MarqueeTickerSettings)
      : defaultMarqueeTicker;
  }

  return {
    data: partial,
    quotaExceeded: sdkQuotaExceeded,
    revision: !sdkQuotaExceeded ? sdkRevision || new Date().toISOString() : undefined,
  };
}

export async function fetchLatestPublicAppData(): Promise<Partial<AppData>> {
  const res = await fetchLatestPublicAppDataWithStatus();
  return res.data;
}

export interface AdminAppFetchResult {
  data: Partial<AppData>;
  complete: boolean;
  quotaExceeded: boolean;
  error: string | null;
  revision?: string;
  remoteWorksCount?: number | null;
  worksCounts?: PublishedWorksCounts | null;
}

// Reliable full Firestore REST loader for Admin Console (loads ALL 5 collections + settings via POST :runQuery)
// Avoids Safari/iframe WebChannel onSnapshot stalls and never falls back to mockup data.
export async function fetchFullAdminAppData(options?: {
  forceRefresh?: boolean;
  onWorksProgress?: (works: PublishedWork[], done: boolean) => void;
  onPartial?: (partial: Partial<AppData>) => void;
}): Promise<AdminAppFetchResult> {
  const controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
  const timeoutId =
    controller && typeof window !== 'undefined'
      ? window.setTimeout(() => controller.abort(), 60000)
      : null;

  try {
    const signal = controller?.signal;

    // 1. Check 1-doc revision sentinel FIRST (and fail fast on 429 without firing 8 more queries)
    let remoteRevision = '';
    try {
      const versionDoc = await fetchDocViaRest<{ updatedAt?: string }>('settings/mockup_version', signal);
      remoteRevision = versionDoc.data?.updatedAt || '';
    } catch (err) {
      if (isFirestoreQuotaError(err)) {
        return {
          data: {},
          complete: false,
          quotaExceeded: true,
          error: err instanceof Error ? err.message : 'Firestore quota exceeded (429)',
        };
      }
    }

    // 2. If IndexedDB already holds a complete real snapshot at the exact same revision, reuse it (1 read total!)
    if (!options?.forceRefresh && remoteRevision && typeof window !== 'undefined') {
      const idbRecord = await readPublicCacheFromIdb();
      const meta = idbRecord?.meta || getCachedAppDataMeta();
      const cached = idbRecord?.data;
      const hasAdminCollections =
        Array.isArray(cached?.heroStories) &&
        Array.isArray(cached?.knowledgeBase) &&
        Array.isArray(cached?.viralClips) &&
        Array.isArray(cached?.incidentTimeline);
      if (
        meta?.complete &&
        meta.revision === remoteRevision &&
        cached &&
        hasAdminCollections &&
        Array.isArray(cached.publishedWorks) &&
        cached.publishedWorks.length > 0 &&
        !looksLikeDefaultSeedWorks(cached.publishedWorks)
      ) {
        options?.onPartial?.(cached);
        options?.onWorksProgress?.(cached.publishedWorks, true);
        return {
          data: cached,
          complete: true,
          quotaExceeded: false,
          error: null,
          revision: remoteRevision,
          remoteWorksCount: meta.counts?.total ?? cached.publishedWorks.length,
          worksCounts: meta.counts ?? null,
        };
      }
    }

    const [
      countsRes,
      storiesRes,
      kbRes,
      clipsRes,
      timelineRes,
      musicRes,
      chatbotRes,
      tickerRes,
    ] = await Promise.allSettled([
      fetchPublishedWorksCountsViaRest(signal),
      fetchCollectionViaRest<HeroStory>('heroStories', signal),
      fetchCollectionViaRest<KnowledgeItem>('knowledgeBase', signal),
      fetchCollectionViaRest<ViralClip>('viralClips', signal),
      fetchCollectionViaRest<IncidentMilestone>('incidentTimeline', signal),
      fetchDocViaRest<MusicSettings>('settings/music', signal),
      fetchDocViaRest<ChatbotSettings>('settings/chatbot', signal),
      fetchDocViaRest<MarqueeTickerSettings>('settings/marqueeTicker', signal),
    ]);

    const partial: Partial<AppData> = {};
    let quotaExceeded = false;
    const errors: string[] = [];

    const checkRejected = (res: PromiseSettledResult<unknown>, label: string) => {
      if (res.status === 'rejected') {
        if (isFirestoreQuotaError(res.reason)) {
          quotaExceeded = true;
        }
        errors.push(`${label}: ${res.reason instanceof Error ? res.reason.message : String(res.reason)}`);
      }
    };

    checkRejected(countsRes, 'counts');
    checkRejected(storiesRes, 'heroStories');
    checkRejected(kbRes, 'knowledgeBase');
    checkRejected(clipsRes, 'viralClips');
    checkRejected(timelineRes, 'incidentTimeline');
    checkRejected(musicRes, 'settings/music');
    checkRejected(chatbotRes, 'settings/chatbot');
    checkRejected(tickerRes, 'settings/marqueeTicker');

    const worksCounts = countsRes.status === 'fulfilled' ? countsRes.value : null;
    const remoteWorksCount = worksCounts?.total ?? null;

    if (storiesRes.status === 'fulfilled') {
      const list = [...storiesRes.value.items].sort((a, b) => (a.order || 0) - (b.order || 0));
      partial.heroStories = list.slice(0, 10);
    }
    if (kbRes.status === 'fulfilled') {
      partial.knowledgeBase = kbRes.value.items;
    }
    if (clipsRes.status === 'fulfilled') {
      partial.viralClips = clipsRes.value.items;
    }
    if (timelineRes.status === 'fulfilled') {
      partial.incidentTimeline = timelineRes.value.items;
    }
    if (musicRes.status === 'fulfilled' && musicRes.value.exists && musicRes.value.data) {
      partial.musicSettings = musicRes.value.data;
    }
    if (chatbotRes.status === 'fulfilled' && chatbotRes.value.exists && chatbotRes.value.data) {
      partial.chatbotSettings = chatbotRes.value.data;
    }
    if (tickerRes.status === 'fulfilled') {
      partial.marqueeTicker =
        tickerRes.value.exists && tickerRes.value.data
          ? tickerRes.value.data
          : defaultMarqueeTicker;
    }

    if (Object.keys(partial).length > 0) {
      options?.onPartial?.(partial);
    }

    // Fetch ALL publishedWorks via paginated POST :runQuery (skip if already hit 429)
    let worksComplete = false;
    if (!quotaExceeded) {
      try {
        const worksRes = await fetchCollectionViaRest<PublishedWork>('publishedWorks', signal, {
          pageSize: 300,
          direction: 'DESCENDING',
          paceMs: 80,
          onProgress: (items, done) => {
            options?.onWorksProgress?.(items, done);
          },
        });
        partial.publishedWorks = worksRes.items;
        if (worksRes.quotaExceeded) quotaExceeded = true;
        worksComplete =
          !worksRes.partial &&
          !worksRes.quotaExceeded &&
          (remoteWorksCount === null || worksRes.items.length >= remoteWorksCount);
      } catch (err) {
        if (isFirestoreQuotaError(err)) quotaExceeded = true;
        errors.push(`publishedWorks: ${err instanceof Error ? err.message : String(err)}`);
      }
    }

    const loadedAnyCollection =
      Array.isArray(partial.heroStories) ||
      Array.isArray(partial.knowledgeBase) ||
      Array.isArray(partial.publishedWorks) ||
      Array.isArray(partial.viralClips) ||
      Array.isArray(partial.incidentTimeline);

    if (loadedAnyCollection && Array.isArray(partial.publishedWorks) && !looksLikeDefaultSeedWorks(partial.publishedWorks)) {
      saveCachedAppDataSnapshot(
        partial,
        worksComplete ? remoteRevision || new Date().toISOString() : undefined,
        {
          complete: worksComplete,
          coverReady: partial.publishedWorks.length > 0,
          counts: worksCounts,
        }
      );
    }

    return {
      data: partial,
      complete: worksComplete && loadedAnyCollection,
      quotaExceeded,
      error: loadedAnyCollection
        ? null
        : errors[0] || 'ไม่สามารถโหลดข้อมูลจริงจากฐานข้อมูล Firestore ได้',
      revision: remoteRevision || undefined,
      remoteWorksCount,
      worksCounts,
    };
  } catch (err) {
    const quota = isFirestoreQuotaError(err);
    return {
      data: {},
      complete: false,
      quotaExceeded: quota,
      error: err instanceof Error ? err.message : String(err),
    };
  } finally {
    if (timeoutId !== null && typeof window !== 'undefined') {
      window.clearTimeout(timeoutId);
    }
  }
}

// Sync and Subscribe to Entire App State in Firestore
export function subscribeToAppData(
  onUpdate: (data: Partial<AppData>) => void,
  options?: {
    onError?: (err: unknown, path: string) => void;
    skipPublishedWorks?: boolean;
  }
) {
  const unsubscribers: (() => void)[] = [];
  let hasSeededInFirestore = false;
  const emptyCollectionsSeen = new Set<AppCollectionName>();

  const reportError = (err: unknown, operationType: OperationType, path: string) => {
    handleFirestoreError(err, operationType, path);
    options?.onError?.(err, path);
  };

  // Watch mockup_version so we know whether Firestore owns empty collections
  const unsubVersion = onSnapshot(
    doc(db, 'settings', 'mockup_version'),
    (docSnap) => {
      if (docSnap.exists()) {
        hasSeededInFirestore = true;
        emptyCollectionsSeen.forEach((col) => {
          onUpdate({ [col]: [] } as Partial<AppData>);
        });
      }
    },
    (err) => {
      reportError(err, OperationType.GET, 'settings/mockup_version');
    }
  );
  unsubscribers.push(unsubVersion);

  // 1. Hero Stories
  const unsubStories = onSnapshot(
    collection(db, 'heroStories'),
    (snapshot) => {
      if (!snapshot.empty) {
        emptyCollectionsSeen.delete('heroStories');
        const stories: HeroStory[] = [];
        snapshot.forEach((docSnap) => {
          stories.push({ ...(docSnap.data() as HeroStory), id: docSnap.id });
        });
        stories.sort((a, b) => (a.order || 0) - (b.order || 0));
        onUpdate({ heroStories: stories.slice(0, 10) });
      } else {
        emptyCollectionsSeen.add('heroStories');
        if (hasSeededInFirestore) {
          onUpdate({ heroStories: [] });
        }
      }
    },
    (err) => {
      reportError(err, OperationType.LIST, 'heroStories');
    }
  );
  unsubscribers.push(unsubStories);

  // 2. Knowledge Base
  const unsubKb = onSnapshot(
    collection(db, 'knowledgeBase'),
    (snapshot) => {
      if (!snapshot.empty) {
        emptyCollectionsSeen.delete('knowledgeBase');
        const kb: KnowledgeItem[] = [];
        snapshot.forEach((docSnap) => {
          kb.push({ ...(docSnap.data() as KnowledgeItem), id: docSnap.id });
        });
        onUpdate({ knowledgeBase: kb });
      } else {
        emptyCollectionsSeen.add('knowledgeBase');
        if (hasSeededInFirestore) {
          onUpdate({ knowledgeBase: [] });
        }
      }
    },
    (err) => {
      reportError(err, OperationType.LIST, 'knowledgeBase');
    }
  );
  unsubscribers.push(unsubKb);

  // 3. Published Works (Media Library)
  if (!options?.skipPublishedWorks) {
    const unsubWorks = onSnapshot(
      collection(db, 'publishedWorks'),
      (snapshot) => {
        if (!snapshot.empty) {
          emptyCollectionsSeen.delete('publishedWorks');
          const works: PublishedWork[] = [];
          snapshot.forEach((docSnap) => {
            works.push({ ...(docSnap.data() as PublishedWork), id: docSnap.id });
          });
          onUpdate({ publishedWorks: works });
        } else {
          emptyCollectionsSeen.add('publishedWorks');
          if (hasSeededInFirestore) {
            onUpdate({ publishedWorks: [] });
          }
        }
      },
      (err) => {
        reportError(err, OperationType.LIST, 'publishedWorks');
      }
    );
    unsubscribers.push(unsubWorks);
  }

  // 4. Viral Clips
  const unsubClips = onSnapshot(
    collection(db, 'viralClips'),
    (snapshot) => {
      if (!snapshot.empty) {
        emptyCollectionsSeen.delete('viralClips');
        const clips: ViralClip[] = [];
        snapshot.forEach((docSnap) => {
          clips.push({ ...(docSnap.data() as ViralClip), id: docSnap.id });
        });
        onUpdate({ viralClips: clips });
      } else {
        emptyCollectionsSeen.add('viralClips');
        if (hasSeededInFirestore) {
          onUpdate({ viralClips: [] });
        }
      }
    },
    (err) => {
      reportError(err, OperationType.LIST, 'viralClips');
    }
  );
  unsubscribers.push(unsubClips);

  // 5. Incident Timeline
  const unsubTimeline = onSnapshot(
    collection(db, 'incidentTimeline'),
    (snapshot) => {
      if (!snapshot.empty) {
        emptyCollectionsSeen.delete('incidentTimeline');
        const timeline: IncidentMilestone[] = [];
        snapshot.forEach((docSnap) => {
          timeline.push({ ...(docSnap.data() as IncidentMilestone), id: docSnap.id });
        });
        onUpdate({ incidentTimeline: timeline });
      } else {
        emptyCollectionsSeen.add('incidentTimeline');
        if (hasSeededInFirestore) {
          onUpdate({ incidentTimeline: [] });
        }
      }
    },
    (err) => {
      reportError(err, OperationType.LIST, 'incidentTimeline');
    }
  );
  unsubscribers.push(unsubTimeline);

  // 6. Music Settings
  const unsubMusic = onSnapshot(
    doc(db, 'settings', 'music'),
    (docSnap) => {
      if (docSnap.exists()) {
        onUpdate({ musicSettings: docSnap.data() as MusicSettings });
      }
    },
    (err) => {
      reportError(err, OperationType.GET, 'settings/music');
    }
  );
  unsubscribers.push(unsubMusic);

  // 7. Chatbot Settings (เปิด/ปิด และเปิดหน้าต่างทันทีเมื่อเข้าชม)
  const unsubChatbot = onSnapshot(
    doc(db, 'settings', 'chatbot'),
    (docSnap) => {
      if (docSnap.exists()) {
        onUpdate({ chatbotSettings: docSnap.data() as ChatbotSettings });
      }
    },
    (err) => {
      reportError(err, OperationType.GET, 'settings/chatbot');
    }
  );
  unsubscribers.push(unsubChatbot);

  // 10. Marquee Ticker Settings (แถบประกาศวิ่งใต้บาร์บน)
  const unsubTicker = onSnapshot(
    doc(db, 'settings', 'marqueeTicker'),
    (docSnap) => {
      if (docSnap.exists()) {
        onUpdate({ marqueeTicker: docSnap.data() as MarqueeTickerSettings });
      } else {
        onUpdate({ marqueeTicker: defaultMarqueeTicker });
      }
    },
    (err) => {
      reportError(err, OperationType.GET, 'settings/marqueeTicker');
    }
  );
  unsubscribers.push(unsubTicker);

  return () => {
    unsubscribers.forEach((unsub) => unsub());
  };
}

// Subscribe to Admin-only PII collections (News Subscribers & Broadcast History)
export function subscribeToAdminData(onUpdate: (data: Partial<AppData>) => void) {
  const unsubscribers: (() => void)[] = [];

  // News Subscribers (ระบบผู้ติดตามข่าว Hero)
  const unsubSubscribers = onSnapshot(
    collection(db, 'newsSubscribers'),
    (snapshot) => {
      if (!snapshot.empty) {
        const subs: NewsSubscriber[] = [];
        snapshot.forEach((docSnap) => {
          subs.push({ ...(docSnap.data() as NewsSubscriber), id: docSnap.id });
        });
        subs.sort((a, b) => new Date(b.subscribedAt || 0).getTime() - new Date(a.subscribedAt || 0).getTime());
        onUpdate({ newsSubscribers: subs });
      } else {
        onUpdate({ newsSubscribers: [] });
      }
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, 'newsSubscribers');
    }
  );
  unsubscribers.push(unsubSubscribers);

  // News Broadcast Logs (ประวัติการส่งข่าวสารแจ้งเตือน)
  const unsubBroadcasts = onSnapshot(
    collection(db, 'newsBroadcasts'),
    (snapshot) => {
      if (!snapshot.empty) {
        const logs: NewsBroadcastLog[] = [];
        snapshot.forEach((docSnap) => {
          logs.push({ ...(docSnap.data() as NewsBroadcastLog), id: docSnap.id });
        });
        logs.sort((a, b) => new Date(b.sentAt || 0).getTime() - new Date(a.sentAt || 0).getTime());
        onUpdate({ newsBroadcasts: logs });
      } else {
        onUpdate({ newsBroadcasts: [] });
      }
    },
    (err) => {
      handleFirestoreError(err, OperationType.LIST, 'newsBroadcasts');
    }
  );
  unsubscribers.push(unsubBroadcasts);

  return () => {
    unsubscribers.forEach((unsub) => unsub());
  };
}

// Seed initial data into Firestore ONCE ONLY (never re-adds deleted items)
export async function seedFirestoreIfEmpty(initialData: AppData) {
  if (seedingInFlight) return seedingInFlight;

  seedingInFlight = (async () => {
    try {
      if (!isAuthorizedAdminEmail(auth.currentUser?.email)) {
        return;
      }

      const versionRef = doc(db, 'settings', 'mockup_version');
      let versionDoc;
      try {
        versionDoc = await getDocFromServer(versionRef);
      } catch {
        try {
          versionDoc = await getDoc(versionRef);
        } catch (innerErr) {
          // Do NOT assume unseeded when offline/network fails — abort safely!
          console.warn('Skipping Firestore seed check due to network error:', innerErr);
          return;
        }
      }

      if (versionDoc && versionDoc.exists()) {
        return;
      }

      const localDeleted = getLocalDeletedSet();
      const seedCollectionIfEmpty = async <T extends { id: string }>(
        colName: AppCollectionName,
        items: T[]
      ) => {
        const existingSnap = await getDocs(collection(db, colName));
        if (!existingSnap.empty) {
          // Collection already has user/admin data; do not re-create deleted mockups
          return;
        }
        const toWrite = items.filter((item) => !localDeleted.has(`${colName}:${item.id}`));
        await Promise.all(
          toWrite.map((item) => setDoc(doc(db, colName, item.id), stripUndefined(item)))
        );
      };

      console.log('Initializing Firestore mockup baseline once...');
      await Promise.all([
        seedCollectionIfEmpty('heroStories', initialData.heroStories),
        seedCollectionIfEmpty('knowledgeBase', initialData.knowledgeBase),
        seedCollectionIfEmpty('publishedWorks', initialData.publishedWorks),
        seedCollectionIfEmpty('viralClips', initialData.viralClips),
        seedCollectionIfEmpty('incidentTimeline', initialData.incidentTimeline),
        setDoc(doc(db, 'settings', 'music'), stripUndefined(defaultMusicSettings), { merge: true }),
        setDoc(doc(db, 'settings', 'chatbot'), stripUndefined(defaultChatbotSettings), { merge: true }),
      ]);

      await setDoc(
        versionRef,
        {
          version: 'v2_multimodal_news',
          seededAt: new Date().toISOString(),
          updatedAt: new Date().toISOString(),
          categories: ['photo', 'infographic', 'video'],
        },
        { merge: true }
      );
      console.log('Initial Firestore baseline created.');
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, 'seed');
    }
  })().finally(() => {
    seedingInFlight = null;
  });

  return seedingInFlight;
}

export interface SaveItemOptions {
  contributorPasscodeVerified?: boolean;
}

async function bumpPublicDataRevision(extraFields?: Record<string, any>) {
  if (!isAuthorizedAdminEmail(auth.currentUser?.email)) return;
  await setDoc(
    doc(db, 'settings', 'mockup_version'),
    {
      updatedAt: new Date().toISOString(),
      ...(extraFields || {}),
    },
    { merge: true }
  ).catch(() => null);
}

// Save single item directly to Firestore collection (fast & atomic)
export async function saveSingleItemToFirestore<T extends { id: string }>(
  collectionName: AppCollectionName,
  item: T,
  options?: SaveItemOptions
): Promise<void> {
  const currentEmail = auth.currentUser?.email;
  const isAdmin = isAuthorizedAdminEmail(currentEmail);
  if (!isAdmin) {
    throw new Error('กรุณาเข้าสู่ระบบด้วยบัญชี Google Admin ก่อนบันทึกข้อมูล');
  }
  if (!item.id) {
    throw new Error('ไม่พบรหัสเอกสารสำหรับบันทึก');
  }
  try {
    await setDoc(doc(db, collectionName, item.id), stripUndefined(item));
    if (isAdmin) {
      await bumpPublicDataRevision();
    }
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `${collectionName}/${item.id}`);
    throw err;
  }
}

// Delete single item from Firestore collection & record deletion marker
export async function deleteItemFromFirestore(
  collectionName: AppCollectionName,
  id: string
): Promise<void> {
  if (!id) return;
  if (!isAuthorizedAdminEmail(auth.currentUser?.email)) {
    throw new Error('กรุณาเข้าสู่ระบบด้วยบัญชี Google Admin ก่อนลบข้อมูล');
  }
  try {
    await deleteDoc(doc(db, collectionName, id));
    const key = `${collectionName}:${id}`;
    addLocalDeletedKey(key);
    await setDoc(
      doc(db, 'settings', 'mockup_version'),
      {
        version: 'v2_multimodal_news',
        updatedAt: new Date().toISOString(),
        deletedIds: arrayUnion(key),
      },
      { merge: true }
    ).catch(() => null);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `${collectionName}/${id}`);
    throw err;
  }
}

// Delete multiple items from Firestore collection & record deletion markers
export async function deleteMultipleItemsFromFirestore(
  collectionName: AppCollectionName,
  ids: string[]
): Promise<void> {
  const uniqueIds = Array.from(new Set(ids.filter(Boolean)));
  if (uniqueIds.length === 0) return;
  if (!isAuthorizedAdminEmail(auth.currentUser?.email)) {
    throw new Error('กรุณาเข้าสู่ระบบด้วยบัญชี Google Admin ก่อนลบข้อมูล');
  }
  try {
    await Promise.all(
      uniqueIds.map((id) => deleteDoc(doc(db, collectionName, id)))
    );
    const keys = uniqueIds.map((id) => `${collectionName}:${id}`);
    keys.forEach((key) => addLocalDeletedKey(key));
    await setDoc(
      doc(db, 'settings', 'mockup_version'),
      {
        version: 'v2_multimodal_news',
        updatedAt: new Date().toISOString(),
        deletedIds: arrayUnion(...keys),
      },
      { merge: true }
    ).catch(() => null);
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `${collectionName}/bulk(${uniqueIds.length})`);
    throw err;
  }
}

// Force reload mockup data into Firestore (explicit admin action only)
export async function reloadMockupDataToFirestore(mockData: AppData) {
  try {
    clearLocalDeletedKeys();
    for (const story of mockData.heroStories) {
      await setDoc(doc(db, 'heroStories', story.id), stripUndefined(story), { merge: true });
    }
    for (const work of mockData.publishedWorks) {
      await setDoc(doc(db, 'publishedWorks', work.id), stripUndefined(work), { merge: true });
    }
    for (const clip of mockData.viralClips) {
      await setDoc(doc(db, 'viralClips', clip.id), stripUndefined(clip), { merge: true });
    }
    await setDoc(doc(db, 'settings', 'mockup_version'), {
      version: 'v2_multimodal_news',
      deletedIds: [],
      updatedAt: new Date().toISOString(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'reloadMockup');
    throw err;
  }
}

// Save Music Settings to Firestore
export async function saveMusicSettings(settings: MusicSettings) {
  try {
    const streamUrl = parseGoogleDriveAudioUrl(settings.driveUrl);
    const dataToSave: MusicSettings = stripUndefined({
      ...settings,
      streamUrl,
      updatedAt: new Date().toISOString(),
    });
    await setDoc(doc(db, 'settings', 'music'), dataToSave);
    await bumpPublicDataRevision();
    return dataToSave;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'settings/music');
    throw err;
  }
}

// Save Chatbot Settings to Firestore
export async function saveChatbotSettings(settings: ChatbotSettings) {
  try {
    const dataToSave: ChatbotSettings = stripUndefined({
      ...settings,
      updatedAt: new Date().toISOString(),
    });
    await setDoc(doc(db, 'settings', 'chatbot'), dataToSave);
    await bumpPublicDataRevision();
    return dataToSave;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'settings/chatbot');
    throw err;
  }
}

// Save Marquee Ticker Settings to Firestore
export async function saveMarqueeTickerSettings(settings: MarqueeTickerSettings) {
  try {
    const dataToSave: MarqueeTickerSettings = stripUndefined({
      ...settings,
      updatedAt: new Date().toISOString(),
    });
    await setDoc(doc(db, 'settings', 'marqueeTicker'), dataToSave);
    await bumpPublicDataRevision();
    return dataToSave;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'settings/marqueeTicker');
    throw err;
  }
}

// Save Full App Data to Firestore
export async function syncAllDataToFirestore(data: AppData) {
  if (!isAuthorizedAdminEmail(auth.currentUser?.email)) {
    throw new Error('กรุณาเข้าสู่ระบบด้วยบัญชี Google Admin ก่อนบันทึกข้อมูล');
  }

  let firstError: unknown = null;

  const safeSet = async (col: string, id: string, payload: Record<string, any>) => {
    try {
      await setDoc(doc(db, col, id), stripUndefined(payload));
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `${col}/${id}`);
      if (!firstError) firstError = err;
    }
  };

  if (data.heroStories) {
    for (const story of data.heroStories) {
      await safeSet('heroStories', story.id, story);
    }
  }
  if (data.knowledgeBase) {
    for (const kb of data.knowledgeBase) {
      await safeSet('knowledgeBase', kb.id, kb);
    }
  }
  if (data.publishedWorks) {
    for (const work of data.publishedWorks) {
      await safeSet('publishedWorks', work.id, work);
    }
  }
  if (data.viralClips) {
    for (const clip of data.viralClips) {
      await safeSet('viralClips', clip.id, clip);
    }
  }
  if (data.incidentTimeline) {
    for (const tl of data.incidentTimeline) {
      await safeSet('incidentTimeline', tl.id, tl);
    }
  }
  if (data.musicSettings) {
    try {
      await saveMusicSettings(data.musicSettings);
    } catch (err) {
      if (!firstError) firstError = err;
    }
  }
  if (data.chatbotSettings) {
    try {
      await saveChatbotSettings(data.chatbotSettings);
    } catch (err) {
      if (!firstError) firstError = err;
    }
  }
  if (data.marqueeTicker) {
    try {
      await saveMarqueeTickerSettings(data.marqueeTicker);
    } catch (err) {
      if (!firstError) firstError = err;
    }
  }

  await bumpPublicDataRevision();

  if (firstError) {
    throw firstError;
  }
}

// News Subscriber Persistence (บันทึกผู้ติดตามข่าว)
export async function saveNewsSubscriber(subscriber: NewsSubscriber): Promise<void> {
  try {
    const id = subscriber.id || `sub_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const subToSave: NewsSubscriber = {
      ...subscriber,
      id,
      active: subscriber.active !== false,
      notifyCount: subscriber.notifyCount || 0,
      subscribedAt: subscriber.subscribedAt || new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    await setDoc(doc(db, 'newsSubscribers', id), subToSave, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'newsSubscribers');
    throw err;
  }
}

// Delete News Subscriber
export async function deleteNewsSubscriber(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'newsSubscribers', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `newsSubscribers/${id}`);
    throw err;
  }
}

// Save News Broadcast Log (บันทึกประวัติการส่งกระจายข่าวสาร)
export async function saveNewsBroadcast(broadcast: NewsBroadcastLog): Promise<void> {
  try {
    const id = broadcast.id || `bcast_${Date.now()}_${Math.random().toString(36).substr(2, 6)}`;
    const bcastToSave: NewsBroadcastLog = {
      ...broadcast,
      id,
      sentAt: broadcast.sentAt || new Date().toISOString(),
    };
    await setDoc(doc(db, 'newsBroadcasts', id), bcastToSave, { merge: true });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'newsBroadcasts');
    throw err;
  }
}

// Public browser writes to visitorLogs are disabled for security and quota protection
export async function logVisitorAction(_action: string, _page: string = 'home') {
  return;
}

