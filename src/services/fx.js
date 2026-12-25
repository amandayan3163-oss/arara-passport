/**
 * Arara Passport Index — Incremental FX Service with 12-hour localStorage TTL
 * Automatically falls back to build-time snapshot (`fx_fallback.json`) on offline/error.
 */

const CACHE_KEY = 'arara_passport_fx_v1';
const TTL_MS = 12 * 60 * 60 * 1000; // 12 hours
const FX_API_URL = 'https://open.er-api.com/v6/latest/USD';

export function readCachedFx() {
  try {
    const raw = localStorage.getItem(CACHE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    if (!parsed || !parsed.rates || !parsed.fetchedAt) return null;
    return parsed;
  } catch {
    return null;
  }
}

export async function loadFxRates(fallbackData, { forceRefresh = false } = {}) {
  const cached = readCachedFx();
  const now = Date.now();

  if (!forceRefresh && cached && now - cached.fetchedAt < TTL_MS) {
    return {
      rates: { ...fallbackData.rates, ...cached.rates },
      status: 'cached_live',
      updatedAt: cached.fetchedAt,
      label: `Cached · ${formatShortTime(cached.fetchedAt)}`,
      source: cached.source || 'Open ER API (12h 缓存)',
    };
  }

  // Attempt live fetch with short timeout so UI never stalls
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4500);
    const res = await fetch(FX_API_URL, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (data && data.rates && data.rates.BRL && data.rates.CNY) {
      const merged = { ...fallbackData.rates, ...data.rates };
      const payload = {
        rates: merged,
        fetchedAt: now,
        source: 'Open ER API Live',
      };
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
      } catch {
        // Ignore storage quota errors
      }
      return {
        rates: merged,
        status: 'live',
        updatedAt: now,
        label: `Live · ${formatShortTime(now)}`,
        source: 'Open ER API Live',
      };
    }
  } catch {
    // Graceful fallback below
  }

  // If expired cache exists, prefer it over older build snapshot but clearly mark Cached
  if (cached) {
    return {
      rates: { ...fallbackData.rates, ...cached.rates },
      status: 'cached_stale',
      updatedAt: cached.fetchedAt,
      label: `Cached · ${formatShortTime(cached.fetchedAt)}`,
      source: '本地缓存兜底',
    };
  }

  return {
    rates: { ...fallbackData.rates },
    status: 'fallback',
    updatedAt: null,
    label: `Cached · 快照 ${fallbackData.snapshotDate}`,
    source: fallbackData.source || '构建时静态快照',
  };
}

export function formatFxRate(rate) {
  if (!Number.isFinite(rate)) return '—';
  if (rate >= 1000) return Math.round(rate).toLocaleString('en-US');
  if (rate >= 100) return rate.toFixed(1);
  if (rate >= 10) return rate.toFixed(2);
  return rate.toFixed(3);
}

export function convertAmount(amount, fromCode, toCode, rates) {
  const fromRate = rates[fromCode] || 1;
  const toRate = rates[toCode] || 1;
  const inUsd = amount / fromRate;
  return inUsd * toRate;
}

function formatShortTime(ts) {
  try {
    const d = new Date(ts);
    const mm = String(d.getMonth() + 1).padStart(2, '0');
    const dd = String(d.getDate()).padStart(2, '0');
    const hh = String(d.getHours()).padStart(2, '0');
    const mi = String(d.getMinutes()).padStart(2, '0');
    return `${mm}-${dd} ${hh}:${mi}`;
  } catch {
    return '本地';
  }
}
