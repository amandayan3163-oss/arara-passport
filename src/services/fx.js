/**
 * ARARA GLOBAL 2.0 — Non-Blocking FX Service (`arara_passport_fx_v3`)
 * Explicit provenance badge: VERIFIED (live/fresh 12h) | EXPIRED (stale cache) | ESTIMATED (build snapshot)
 * NEVER fabricates live update timestamps!
 */

const CACHE_KEY = 'arara_passport_fx_v3';
const TTL_MS = 12 * 60 * 60 * 1000;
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

export function getInitialFxState(fallbackData) {
  const cached = readCachedFx();
  const now = Date.now();
  if (cached) {
    const expired = now - cached.fetchedAt >= TTL_MS;
    return {
      rates: { ...fallbackData.rates, ...cached.rates },
      goldBenchmark: fallbackData.goldBenchmark,
      status: expired ? 'cached_stale' : 'cached_live',
      provenance: expired ? 'EXPIRED' : 'SECONDARY',
      isFallback: expired,
      updatedAt: cached.fetchedAt,
      label: `${expired ? '缓存过期' : '缓存'} · ${formatShortTime(cached.fetchedAt)}`,
      source: cached.source || 'Open ER API (12h 缓存)',
    };
  }
  return {
    rates: { ...fallbackData.rates },
    goldBenchmark: fallbackData.goldBenchmark,
    status: 'fallback',
    provenance: 'ESTIMATED',
    isFallback: true,
    updatedAt: null,
    label: `静态快照 · ${fallbackData.snapshotDate}`,
    source: fallbackData.source || '本地静态快照',
  };
}

export async function loadFxRates(fallbackData, { forceRefresh = false } = {}) {
  const cached = readCachedFx();
  const now = Date.now();

  if (!forceRefresh && cached && now - cached.fetchedAt < TTL_MS) {
    return {
      rates: { ...fallbackData.rates, ...cached.rates },
      goldBenchmark: fallbackData.goldBenchmark,
      status: 'cached_live',
      provenance: 'SECONDARY',
      isFallback: false,
      updatedAt: cached.fetchedAt,
      label: `缓存 · ${formatShortTime(cached.fetchedAt)}`,
      source: cached.source || 'Open ER API (12h 缓存)',
    };
  }

  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 3800);
    const res = await fetch(FX_API_URL, { signal: ctrl.signal });
    clearTimeout(timer);
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    if (data && data.rates && data.rates.CNY && data.rates.EUR) {
      const merged = { ...fallbackData.rates, ...data.rates };
      const payload = { rates: merged, fetchedAt: now, source: 'Open ER API' };
      try {
        localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
      } catch {
        // ignore
      }
      return {
        rates: merged,
        goldBenchmark: fallbackData.goldBenchmark,
        status: 'live',
        provenance: 'VERIFIED',
        isFallback: false,
        updatedAt: now,
        label: `实时缓存 · ${formatShortTime(now)}`,
        source: 'Open ER API',
      };
    }
  } catch {
    // Immediate honest fallback
  }

  if (cached) {
    return {
      rates: { ...fallbackData.rates, ...cached.rates },
      goldBenchmark: fallbackData.goldBenchmark,
      status: 'cached_stale',
      provenance: 'EXPIRED',
      isFallback: true,
      updatedAt: cached.fetchedAt,
      label: `兜底缓存 · ${formatShortTime(cached.fetchedAt)}`,
      source: '过期本地缓存兜底',
    };
  }

  return {
    rates: { ...fallbackData.rates },
    goldBenchmark: fallbackData.goldBenchmark,
    status: 'fallback',
    provenance: 'ESTIMATED',
    isFallback: true,
    updatedAt: null,
    label: `静态快照 · ${fallbackData.snapshotDate}`,
    source: fallbackData.source || '本地静态快照',
  };
}

export function formatFxRate(rate) {
  if (!Number.isFinite(rate)) return '—';
  if (rate >= 1000) return Math.round(rate).toLocaleString('en-US');
  if (rate >= 100) return rate.toFixed(2);
  if (rate >= 10) return rate.toFixed(3);
  return rate.toFixed(4);
}

export function formatMoneyShort(val) {
  if (!Number.isFinite(val)) return '—';
  if (Math.abs(val) >= 10000) return Math.round(val).toLocaleString('en-US');
  if (Math.abs(val) >= 100) return val.toLocaleString('en-US', { maximumFractionDigits: 1 });
  return val.toLocaleString('en-US', { maximumFractionDigits: 2 });
}

export function convertAmount(amount, fromCode, toCode, rates) {
  const fromRate = rates[fromCode] || 1;
  const toRate = rates[toCode] || 1;
  return (amount / fromRate) * toRate;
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
