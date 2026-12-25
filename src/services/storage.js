/**
 * Arara Passport Index v2.0 — Strictly Isolated Storage & Deep-Link / Telegram Mini App Hook
 * All localStorage/sessionStorage keys strictly prefixed with `arara_passport_`
 * Default Compare Slot 1 = CN (China); Slots 2 & 3 empty (NO BR/PT defaults!)
 */

const STATE_KEY = 'arara_passport_state_v2';

export function loadPersistedState(defaultWeights) {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (!raw) return makeDefaultState(defaultWeights);
    const parsed = JSON.parse(raw);
    const def = makeDefaultState(defaultWeights);
    const cmp = Array.isArray(parsed.compareCodes) && parsed.compareCodes.length
      ? parsed.compareCodes.slice(0, 3)
      : ['CN'];
    return {
      ...def,
      ...parsed,
      compareCodes: cmp,
      weights: { ...defaultWeights, ...(parsed.weights || {}) },
    };
  } catch {
    return makeDefaultState(defaultWeights);
  }
}

export function savePersistedState(partial) {
  try {
    const prev = JSON.parse(localStorage.getItem(STATE_KEY) || '{}');
    const next = { ...prev, ...partial, updatedAt: Date.now() };
    localStorage.setItem(STATE_KEY, JSON.stringify(next));
  } catch {
    // Ignore storage errors in private browsing
  }
}

function makeDefaultState(defaultWeights) {
  return {
    weights: { ...defaultWeights },
    // Section 6 requirement: Slot 1 locked to CN; Slot 2 & Slot 3 empty by default (no BR/PT defaults!)
    compareCodes: ['CN'],
    comboBase: 'CN',
    comboExtras: ['SG'],
    fxBase: 'CNY',
    fxTarget: 'USD',
    fxAmount: 10000,
    savedCombos: [
      {
        id: 'preset_cn_sg_ae',
        title: '亚洲与中东双极对比（中国 vs 新加坡 vs 阿联酋）',
        type: 'compare',
        codes: ['CN', 'SG', 'AE'],
        createdAt: '2026-12-25',
      },
      {
        id: 'preset_cn_hk_my',
        title: '华语圈出海方案（中国 + 中国香港 + 马来西亚）',
        type: 'combo',
        base: 'CN',
        codes: ['CN', 'HK', 'MY'],
        createdAt: '2026-12-25',
      },
    ],
    bookmarks: ['CN', 'SG', 'AE', 'JP'],
    userNickname: 'Arara 探索家',
    refCode: 'arara_vip',
    startAppParam: '',
  };
}

export function parseInitialUrlParams(validCodesSet) {
  const params = new URLSearchParams(window.location.search);
  const tgStart =
    (typeof window !== 'undefined' &&
      window.Telegram &&
      window.Telegram.WebApp &&
      window.Telegram.WebApp.initDataUnsafe &&
      window.Telegram.WebApp.initDataUnsafe.start_param) ||
    '';

  const out = {
    country: null,
    presetCodes: null,
    presetMode: 'compare',
    tab: null,
    ref: params.get('ref') || null,
    startapp: params.get('startapp') || tgStart || '',
  };

  const country = (params.get('country') || '').toUpperCase().trim();
  if (country && validCodesSet.has(country)) {
    out.country = country;
  }

  const compareParam = (params.get('compare') || '').trim();
  const preset = (params.get('preset') || compareParam).trim();
  if (preset) {
    const codes = preset
      .toUpperCase()
      .split(/(?:-VS-|-PLUS-|[-,|+])/)
      .map((s) => s.trim())
      .filter((c) => validCodesSet.has(c));
    const unique = [...new Set(codes)].slice(0, 3);
    if (unique.length >= 1) {
      out.presetCodes = unique;
      out.presetMode = preset.toLowerCase().includes('plus') ? 'combo' : 'compare';
    }
  }

  const tab = (params.get('tab') || '').toLowerCase().trim();
  if (['wall', 'compare', 'combo', 'welcoming', 'pass'].includes(tab)) {
    out.tab = tab;
  }

  // Telegram Mini App startapp deep-link decoder (e.g. startapp=cmp_cn_jp_sg or startapp=c_jp)
  if (out.startapp && !out.country && !out.presetCodes) {
    const sa = out.startapp.toUpperCase();
    if (sa.startsWith('C_') && validCodesSet.has(sa.slice(2))) {
      out.country = sa.slice(2);
    } else if (sa.startsWith('CMP_')) {
      const codes = sa.slice(4).split('_').filter((c) => validCodesSet.has(c)).slice(0, 3);
      if (codes.length) {
        out.presetCodes = codes;
        out.presetMode = 'compare';
      }
    }
  }

  return out;
}

export function buildShareUrl({ country, presetCodes, mode = 'compare', ref = 'arara_vip', startapp = '' }) {
  const url = new URL(window.location.href);
  url.search = '';
  if (country) {
    url.searchParams.set('country', country.toLowerCase());
  } else if (presetCodes && presetCodes.length >= 1) {
    const sep = mode === 'combo' ? '-plus-' : '-vs-';
    url.searchParams.set('preset', presetCodes.map((c) => c.toLowerCase()).join(sep));
    url.searchParams.set('tab', mode === 'combo' ? 'combo' : 'compare');
  }
  if (ref && ref.trim()) {
    url.searchParams.set('ref', ref.trim());
  }
  if (startapp && startapp.trim()) {
    url.searchParams.set('startapp', startapp.trim());
  }
  return url.toString();
}

export function buildExternalPortalUrl(baseUrl, { ref = '', startapp = '' }) {
  const url = new URL(baseUrl);
  if (ref) url.searchParams.set('ref', ref);
  if (startapp) url.searchParams.set('startapp', startapp);
  return url.toString();
}
