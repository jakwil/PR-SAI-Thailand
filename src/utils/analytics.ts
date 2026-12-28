export interface ShareEvent {
  id: string;
  itemId: string;
  itemTitle: string;
  category?: string;
  platform: 'line' | 'facebook' | 'twitter' | 'copy_link' | 'native';
  timestamp: string;
  url?: string;
}

export interface SharedItemStat {
  id: string;
  title: string;
  category: string;
  shares: number;
  views: string;
  lastShared: string;
}

export interface DailyTrend {
  date: string;
  label: string;
  visitors: number;
  shares: number;
  pageViews: number;
}

export interface AnalyticsSummary {
  totalVisitors: number;
  todayVisitors: number;
  visitorGrowthPct: number;
  totalShares: number;
  todayShares: number;
  shareGrowthPct: number;
  avgEngagementTime: string;
  bounceRatePct: number;
  platformShares: {
    line: number;
    facebook: number;
    twitter: number;
    copy_link: number;
    native: number;
  };
  deviceBreakdown: {
    mobile: number;
    desktop: number;
    tablet: number;
  };
  topSharedItems: SharedItemStat[];
  dailyTrends: DailyTrend[];
  hourlyActivity: { hour: string; traffic: number }[];
  recentShareEvents: ShareEvent[];
  isLocalOnly: boolean;
}

const LEGACY_STORAGE_KEY_VISITORS = 'sai_analytics_visitors_count';
const STORAGE_KEY_VISITOR_EVENTS = 'sai_analytics_visitor_events_real_v1';
const STORAGE_KEY_SHARES = 'sai_analytics_share_events';
const STORAGE_KEY_SESSION = 'sai_analytics_session_id';

function clearLegacyFakeBaseline(): void {
  if (typeof window === 'undefined') return;
  try {
    window.localStorage.removeItem(LEGACY_STORAGE_KEY_VISITORS);
  } catch {
    // Ignore storage restrictions
  }
}

function readVisitorEvents(): string[] {
  if (typeof window === 'undefined') return [];
  try {
    clearLegacyFakeBaseline();
    const raw = window.localStorage.getItem(STORAGE_KEY_VISITOR_EVENTS);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed.filter((v) => typeof v === 'string') : [];
  } catch {
    return [];
  }
}

function readShareEvents(): ShareEvent[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY_SHARES);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as ShareEvent[]) : [];
  } catch {
    return [];
  }
}

// Record real browser session visit locally (no fake baseline, no Firestore writes)
export function recordVisitorVisit(): void {
  if (typeof window === 'undefined') return;

  try {
    clearLegacyFakeBaseline();
    const sessionRecorded = window.sessionStorage.getItem(STORAGE_KEY_SESSION);
    if (!sessionRecorded) {
      window.sessionStorage.setItem(STORAGE_KEY_SESSION, 'active_' + Date.now());
      const events = readVisitorEvents();
      events.unshift(new Date().toISOString());
      window.localStorage.setItem(STORAGE_KEY_VISITOR_EVENTS, JSON.stringify(events.slice(0, 500)));
    }
  } catch {
    // Ignore storage restrictions
  }
}

// Record real share event across any news / media item (stored locally on this browser)
export function recordShareEvent(
  itemId: string,
  itemTitle: string,
  platform: 'line' | 'facebook' | 'twitter' | 'copy_link' | 'native',
  category?: string,
  url?: string
): void {
  if (typeof window === 'undefined') return;

  const event: ShareEvent = {
    id: 'share_' + Date.now() + '_' + Math.random().toString(36).slice(2, 6),
    itemId,
    itemTitle,
    category: category || 'ข่าวประชาสัมพันธ์',
    platform,
    timestamp: new Date().toISOString(),
    url: url || window.location.href,
  };

  try {
    const existing = readShareEvents();
    existing.unshift(event);
    window.localStorage.setItem(STORAGE_KEY_SHARES, JSON.stringify(existing.slice(0, 300)));
  } catch {
    // Ignore storage quota
  }
}

// Generate strictly real analytics summary from actual recorded events only (zero fake baselines)
export function getAnalyticsSummary(): AnalyticsSummary {
  const visitorEvents = readVisitorEvents();
  const storedShares = readShareEvents();
  const todayIso = new Date().toISOString().slice(0, 10);

  const todayVisitors = visitorEvents.filter((ts) => ts.slice(0, 10) === todayIso).length;
  const todayShares = storedShares.filter((ev) => (ev.timestamp || '').slice(0, 10) === todayIso).length;

  const platformCounts = {
    line: 0,
    facebook: 0,
    twitter: 0,
    copy_link: 0,
    native: 0,
  };

  const itemMap = new Map<string, SharedItemStat>();
  for (const ev of storedShares) {
    if (ev.platform in platformCounts) {
      platformCounts[ev.platform]++;
    }
    const existing = itemMap.get(ev.itemId);
    const formattedTime = ev.timestamp
      ? new Date(ev.timestamp).toLocaleString('th-TH', {
          day: 'numeric',
          month: 'short',
          hour: '2-digit',
          minute: '2-digit',
        })
      : '-';
    if (existing) {
      existing.shares++;
    } else {
      itemMap.set(ev.itemId, {
        id: ev.itemId,
        title: ev.itemTitle,
        category: ev.category || 'ข่าวประชาสัมพันธ์',
        shares: 1,
        views: '-',
        lastShared: formattedTime,
      });
    }
  }

  const totalShares = storedShares.length;
  const topSharedItems = Array.from(itemMap.values()).sort((a, b) => b.shares - a.shares);

  // Real 7-day trends from actually recorded browser events (no fabricated baselines)
  const today = new Date();
  const dayNames = ['อา.', 'จ.', 'อ.', 'พ.', 'พฤ.', 'ศ.', 'ส.'];
  const dailyTrends: DailyTrend[] = [];

  for (let i = 6; i >= 0; i--) {
    const d = new Date(today);
    d.setDate(today.getDate() - i);
    const dateKey = d.toISOString().slice(0, 10);
    const dayLabel = `${dayNames[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}`;
    const dayVisitors = visitorEvents.filter((ts) => ts.slice(0, 10) === dateKey).length;
    const dayShares = storedShares.filter((ev) => (ev.timestamp || '').slice(0, 10) === dateKey).length;

    dailyTrends.push({
      date: dateKey,
      label: dayLabel,
      visitors: dayVisitors,
      shares: dayShares,
      pageViews: dayVisitors,
    });
  }

  return {
    totalVisitors: visitorEvents.length,
    todayVisitors,
    visitorGrowthPct: 0,
    totalShares,
    todayShares,
    shareGrowthPct: 0,
    avgEngagementTime: '-',
    bounceRatePct: 0,
    platformShares: platformCounts,
    deviceBreakdown: {
      mobile: 0,
      desktop: 0,
      tablet: 0,
    },
    topSharedItems: topSharedItems.slice(0, 10),
    dailyTrends,
    hourlyActivity: [],
    recentShareEvents: storedShares.slice(0, 15),
    isLocalOnly: true,
  };
}
