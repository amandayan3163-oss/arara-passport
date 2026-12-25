/**
 * Arara Passport Index — Persistent Profile, Saved Combos & Deep-Link URL Parser
 * Supports: ?country=br, ?preset=br-vs-ae, ?tab=compare, ?ref=arara_vip
 */

const STORAGE_KEY = 'arara_passport_state_v1';

export function loadPersistedState(defaultWeights) {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return makeDefaultState(defaultWeights);
    const parsed = JSON.parse(raw);
    return {
      ...makeDefaultState(defaultWeights),
      ...parsed,
      weights: { ...defaultWeights, ...(parsed.weights || {}) },
    };
  } catch {
    return makeDefaultState(defaultWeights);
  }
}

export function savePersistedState(partial) {
  try {
    const prev = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    const next = { ...prev, ...partial, updatedAt: Date.now() };
    localStorage.setItem(STORAGE_KEY, JSON.stringify(next));
  } catch {
    // Ignore private browsing quota errors
  }
}

function makeDefaultState(defaultWeights) {
  return {
    weights: { ...defaultWeights },
    compareCodes: ['BR', 'AE', 'PT'],
    comboBase: 'BR',
    comboExtras: ['PT'],
    savedCombos: [
      {
        id: 'preset_br_pt',
        title: '葡语跨大西洋双栖（巴西 + 葡萄牙）',
        type: 'combo',
        base: 'BR',
        codes: ['BR', 'PT'],
        createdAt: '2026-12-25',
      },
      {
        id: 'preset_br_ae',
        title: '拉美护照 vs 零税枢纽（巴西 vs 阿联酋）',
        type: 'compare',
        codes: ['BR', 'AE'],
        createdAt: '2026-12-25',
      },
    ],
    bookmarks: ['BR', 'AE', 'PT', 'SG'],
    userNickname: 'Arara 探索家',
    refCode: 'arara_vip',
    fxDisplayBase: 'CNY',
  };
}

export function parseInitialUrlParams(validCodesSet) {
  const params = new URLSearchParams(window.location.search);
  const out = {
    country: null,
    presetCodes: null,
    tab: null,
    ref: params.get('ref') || null,
  };

  const country = (params.get('country') || '').toUpperCase().trim();
  if (country && validCodesSet.has(country)) {
    out.country = country;
  }

  const preset = (params.get('preset') || '').trim();
  if (preset) {
    const codes = preset
      .toUpperCase()
      .split(/(?:-VS-|-PLUS-|[-,|+])/)
      .map((s) => s.trim())
      .filter((c) => validCodesSet.has(c));
    const unique = [...new Set(codes)].slice(0, 4);
    if (unique.length >= 2) {
      out.presetCodes = unique;
      out.presetMode = preset.toLowerCase().includes('plus') ? 'combo' : 'compare';
    }
  }

  const tab = (params.get('tab') || '').toLowerCase().trim();
  if (['wall', 'compare', 'combo', 'welcoming', 'pass'].includes(tab)) {
    out.tab = tab;
  }

  return out;
}

export function buildShareUrl({ country, presetCodes, mode = 'compare', ref = 'arara_vip' }) {
  const url = new URL(window.location.href);
  url.search = '';
  if (country) {
    url.searchParams.set('country', country.toLowerCase());
  } else if (presetCodes && presetCodes.length >= 2) {
    const sep = mode === 'combo' ? '-plus-' : '-vs-';
    url.searchParams.set('preset', presetCodes.map((c) => c.toLowerCase()).join(sep));
    url.searchParams.set('tab', mode === 'combo' ? 'combo' : 'compare');
  }
  if (ref && ref.trim()) {
    url.searchParams.set('ref', ref.trim());
  }
  return url.toString();
}
