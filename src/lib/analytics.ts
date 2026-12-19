import { track as vercelTrack } from '@vercel/analytics';
import { SITE_CONFIG } from '../config/site';

export type AnalyticsEventName =
  | 'view_landing'
  | 'click_pure_base_cta'
  | 'open_constructor'
  | 'click_collection_print'
  | 'select_garment'
  | 'select_print'
  | 'upload_custom_print'
  | 'toggle_designer_help'
  | 'open_size_guide'
  | 'add_to_cart'
  | 'remove_from_cart'
  | 'begin_checkout'
  | 'submit_order'
  | 'click_telegram_order'
  | 'copy_order_summary';

export interface UtmContext {
  utm_source?: string;
  utm_medium?: string;
  utm_campaign?: string;
  utm_content?: string;
}

export interface StoredAnalyticsEvent {
  id: string;
  name: AnalyticsEventName;
  timestamp: string;
  sessionId: string;
  utm: UtmContext;
  props: Record<string, string | number | boolean>;
}

const EVENTS_KEY = 'futbolka_mvp_events_v1';
const SESSION_KEY = 'futbolka_mvp_session_v1';
const UTM_KEY = 'futbolka_mvp_utm_v1';
const MAX_STORED_EVENTS = 200;

declare global {
  interface Window {
    ym?: (...args: unknown[]) => void;
  }
}

let ymInitialized = false;

function getSessionId(): string {
  try {
    const existing = sessionStorage.getItem(SESSION_KEY);
    if (existing) return existing;
    const next = `sess_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    sessionStorage.setItem(SESSION_KEY, next);
    return next;
  } catch {
    return 'sess_memory';
  }
}

export function captureUtmParams(): UtmContext {
  try {
    const params = new URLSearchParams(window.location.search);
    const fresh: UtmContext = {};
    const keys: (keyof UtmContext)[] = ['utm_source', 'utm_medium', 'utm_campaign', 'utm_content'];
    let found = false;
    for (const key of keys) {
      const value = params.get(key);
      if (value) {
        fresh[key] = value.slice(0, 80);
        found = true;
      }
    }
    if (found) {
      localStorage.setItem(UTM_KEY, JSON.stringify(fresh));
      return fresh;
    }
    const saved = localStorage.getItem(UTM_KEY);
    return saved ? (JSON.parse(saved) as UtmContext) : {};
  } catch {
    return {};
  }
}

export function initAnalytics(): void {
  captureUtmParams();
  const counterId = SITE_CONFIG.ymCounterId;
  if (!counterId || ymInitialized || typeof window === 'undefined') return;
  const numericId = Number(counterId);
  if (!Number.isFinite(numericId) || numericId <= 0) return;

  ymInitialized = true;
  const ymQueue = function (...args: unknown[]) {
    const fn = window.ym as unknown as { a?: unknown[]; l?: number };
    fn.a = fn.a || [];
    fn.a.push(args);
  };
  (ymQueue as unknown as { l: number }).l = Date.now();
  window.ym = ymQueue;

  const script = document.createElement('script');
  script.async = true;
  script.src = 'https://mc.yandex.ru/metrika/tag.js';
  document.head.appendChild(script);

  window.ym(numericId, 'init', {
    clickmap: true,
    trackLinks: true,
    accurateTrackBounce: true,
    webvisor: true,
  });
}

export function getStoredEvents(): StoredAnalyticsEvent[] {
  try {
    const raw = localStorage.getItem(EVENTS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? (parsed as StoredAnalyticsEvent[]) : [];
  } catch {
    return [];
  }
}

export function clearStoredEvents(): void {
  try {
    localStorage.removeItem(EVENTS_KEY);
    window.dispatchEvent(new CustomEvent('futbolka:analytics-updated'));
  } catch {
    // ignore storage errors
  }
}

export function trackEvent(
  name: AnalyticsEventName,
  props: Record<string, string | number | boolean> = {}
): void {
  const utm = captureUtmParams();
  const entry: StoredAnalyticsEvent = {
    id: `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
    name,
    timestamp: new Date().toISOString(),
    sessionId: getSessionId(),
    utm,
    props,
  };

  try {
    const prev = getStoredEvents();
    const next = [...prev, entry].slice(-MAX_STORED_EVENTS);
    localStorage.setItem(EVENTS_KEY, JSON.stringify(next));
    window.dispatchEvent(new CustomEvent('futbolka:analytics-updated', { detail: entry }));
  } catch {
    // ignore storage errors
  }

  // 1. Vercel Web Analytics custom events (safe no-op if unavailable)
  try {
    vercelTrack(name, { ...props, ...(utm.utm_source ? { utm_source: utm.utm_source } : {}) });
  } catch {
    // ignore
  }

  // 2. Yandex.Metrika reachGoal when configured
  const counterId = Number(SITE_CONFIG.ymCounterId);
  if (Number.isFinite(counterId) && counterId > 0 && typeof window.ym === 'function') {
    try {
      window.ym(counterId, 'reachGoal', name, { ...props, ...utm });
    } catch {
      // ignore
    }
  }

  // 3. Lightweight Vercel Serverless Logger (/api/track)
  if (typeof window !== 'undefined' && typeof fetch === 'function') {
    fetch('/api/track', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(entry),
      keepalive: true,
    }).catch(() => {
      // silent fallback during local Vite dev without vercel dev
    });
  }
}
