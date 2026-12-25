const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3000';
const VISITOR_ID_KEY = 'onega_vid';

export type TrackEventPayload = {
  type:
    | 'page_view'
    | 'product_view'
    | 'add_to_cart'
    | 'checkout_start'
    | 'social_click'
    | 'search'
    | 'ui_click';
  path?: string;
  productId?: number;
  lang?: 'en' | 'ru' | 'arm';
  referrer?: string;
  target?: string;
  query?: string;
  resultCount?: number;
};

function getOrCreateVisitorId(): string | undefined {
  if (typeof window === 'undefined') return undefined;
  try {
    let existing = window.localStorage.getItem(VISITOR_ID_KEY);
    if (existing && existing.length >= 8) return existing;
    existing =
      typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function'
        ? crypto.randomUUID()
        : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 12)}`;
    window.localStorage.setItem(VISITOR_ID_KEY, existing);
    return existing;
  } catch {
    return undefined;
  }
}

/**
 * Fire-and-forget privacy-friendly event beacon. Never blocks UI or throws.
 */
export function trackStoreEvent(payload: TrackEventPayload): void {
  if (typeof window === 'undefined') return;
  const currentPath = payload.path || window.location.pathname;
  if (currentPath.startsWith('/admin') || currentPath.startsWith('/auth/callback')) {
    return;
  }

  const body = JSON.stringify({
    ...payload,
    path: currentPath,
    visitorId: getOrCreateVisitorId(),
  });

  try {
    fetch(`${API_URL}/api/products/analytics/track`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body,
      keepalive: true,
    }).catch(() => {});
  } catch {
    // Never interrupt storefront interactions
  }
}
