/**
 * ARARA GLOBAL 2.0 — Strictly Isolated Storage (`arara_passport_*`), LGPD/GDPR Clear, & Deep-Link Parser
 * NEVER shares keys or runtime state with portuguese-250.
 * Default Compare Slot 1 = CN (China); Slots 2 & 3 empty (zero BR/PT defaults!).
 */

const STATE_KEY = 'arara_passport_state_v3';

export function loadPersistedState(defaultWeights) {
  try {
    const raw = localStorage.getItem(STATE_KEY);
    if (!raw) return makeDefaultState(defaultWeights);
    const parsed = JSON.parse(raw);
    const def = makeDefaultState(defaultWeights);
    const cmp =
      Array.isArray(parsed.compareCodes) && parsed.compareCodes.length
        ? parsed.compareCodes.slice(0, 4)
        : ['CN', 'PT', 'SG'];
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
    // ignore
  }
}

/**
 * LGPD / GDPR Privacy Tool: clears ONLY `arara_passport_*` localStorage/sessionStorage keys!
 * Never touches sibling site keys (e.g., portuguese-250).
 */
export function clearAllAraraPassportLocalData() {
  let removed = 0;
  try {
    const lsKeys = [];
    for (let i = 0; i < localStorage.length; i++) {
      const k = localStorage.key(i);
      if (k && k.startsWith('arara_passport_')) lsKeys.push(k);
    }
    lsKeys.forEach((k) => {
      localStorage.removeItem(k);
      removed += 1;
    });

    const ssKeys = [];
    for (let i = 0; i < sessionStorage.length; i++) {
      const k = sessionStorage.key(i);
      if (k && k.startsWith('arara_passport_')) ssKeys.push(k);
    }
    ssKeys.forEach((k) => {
      sessionStorage.removeItem(k);
      removed += 1;
    });
  } catch {
    // ignore
  }
  return removed;
}

function makeDefaultState(defaultWeights) {
  return {
    weights: { ...(defaultWeights || { mobility: 28, tax: 20, money: 24, living: 14, residency: 14 }) },
    compareCodes: ['CN', 'PT', 'SG'],
    comboCodes: ['CN', 'PT'],
    taxCompareCodes: ['CN', 'SG', 'AE'],
    lifestyleCityIds: ['shanghai', 'tokyo', 'singapore'],
    businessCompareCodes: ['CN', 'SG', 'AE'],
    fxBase: 'USD',
    fxTarget: 'BRL',
    fxAmount: 10000,
    planTierPreview: 'FREE',
    savedCombos: [
      {
        id: 'preset_cn_sg_ae',
        title: '亚洲与中东对比（中国 vs 新加坡 vs 阿联酋）',
        type: 'compare',
        codes: ['CN', 'SG', 'AE'],
        createdAt: '2026-12-25',
      },
      {
        id: 'preset_cn_sg_combo',
        title: '多护照联合覆盖（中国 + 新加坡）',
        type: 'combo',
        codes: ['CN', 'SG'],
        createdAt: '2026-12-25',
      },
    ],
    bookmarks: ['CN', 'SG', 'AE', 'JP'],
    userNickname: 'Arara Terminal',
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
  if (country && (!validCodesSet || validCodesSet.has(country))) {
    out.country = country;
  }

  const preset = (params.get('preset') || params.get('compare') || '').trim();
  if (preset) {
    const codes = preset
      .toUpperCase()
      .split(/(?:-VS-|-PLUS-|[-,|+])/)
      .map((s) => s.trim())
      .filter((c) => !validCodesSet || validCodesSet.has(c));
    const unique = [...new Set(codes)].slice(0, 5);
    if (unique.length >= 1) {
      out.presetCodes = unique;
      out.presetMode = preset.toLowerCase().includes('plus') ? 'combo' : 'compare';
    }
  }

  const rawTab = (params.get('tab') || '').toLowerCase().trim();
  const tabMap = {
    home: 'home',
    explore: 'home',
    wall: 'home',
    plan: 'plan',
    identity: 'plan',
    combo: 'plan',
    national: 'national',
    discover: 'national',
    passport: 'passport',
    compare: 'compare',
    my: 'my',
    pass: 'my',
    residency: 'residency',
    tax: 'tax',
    lifestyle: 'lifestyle',
    business: 'business',
    risk: 'risk',
  };
  if (tabMap[rawTab]) out.tab = tabMap[rawTab];

  return out;
}

export function buildShareUrl({ country, presetCodes, mode = 'compare', tab = '', ref = 'arara_vip', startapp = '' }) {
  const url = new URL(window.location.href);
  url.search = '';
  if (country) {
    url.searchParams.set('country', country.toLowerCase());
  } else if (presetCodes && presetCodes.length >= 1) {
    const sep = mode === 'combo' ? '-plus-' : '-vs-';
    url.searchParams.set('preset', presetCodes.map((c) => c.toLowerCase()).join(sep));
    url.searchParams.set('tab', mode === 'combo' ? 'passport' : 'compare');
  } else if (tab) {
    url.searchParams.set('tab', tab);
  }
  if (ref && ref.trim()) url.searchParams.set('ref', ref.trim());
  if (startapp && startapp.trim()) url.searchParams.set('startapp', startapp.trim());
  return url.toString();
}

export function buildExternalPortalUrl(baseUrl = 'https://amandayan3163-oss.github.io/portuguese-250/', { ref = '', startapp = '' } = {}) {
  const url = new URL(typeof baseUrl === 'string' ? baseUrl : 'https://amandayan3163-oss.github.io/portuguese-250/');
  if (ref) url.searchParams.set('ref', ref);
  if (startapp) url.searchParams.set('startapp', startapp);
  return url.toString();
}
