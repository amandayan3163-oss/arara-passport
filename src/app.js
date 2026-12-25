/**
 * Arara Passport v4.1.0 — Main SPA Controller
 * 5 Bottom Navigation Tabs in exact requested order:
 *   1. 首页 (home)     — 全球身份与护照规划主页（把身份当首页，1:1 探险鸟天空地标 Banner + 搜索框）
 *   2. 探索 (explore)  — 六大智能模块总览与子中心
 *   3. 国情 (national) — 全球购买力与生活质量（置于导航栏第三位）
 *   4. 比较 (compare)  — 护照对比台（2–4 国 3D 护照本 + 正五边形雷达 + 免签进度）
 *   5. 我的 (my)       — 收藏夹、30 秒偏好测验、分享海报与数据隐私
 */

import { esc } from './components/PassportBook.js';
import { renderFlagSvg } from './components/FlagIcon.js';
import { renderVisaStepBar } from './components/VisaStepBar.js';
import { renderPosterToCanvas } from './components/PosterCanvas.js';
import { tweenNumber } from './components/Motion.js';
import { loadCoreBootstrapShards, loadShard } from './services/dataLoader.js';
import { ASSET_VER, rankCoreCountries } from './services/scoreService.js';
import { getInitialFxState, loadFxRates, convertAmount } from './services/fx.js';
import {
  loadPersistedState,
  savePersistedState,
  clearAllAraraPassportLocalData,
  parseInitialUrlParams,
  buildShareUrl,
} from './services/storage.js';
import { renderHomePage } from './pages/HomePage.js';
import { renderExplorePage } from './pages/ExplorePage.js';
import { renderNationalPage } from './pages/NationalPage.js';
import { renderComparePage } from './pages/ComparePage.js';
import { renderMyPage } from './pages/MyPage.js';
import { renderWallMapInner, renderWallGridInner, filterWallList } from './pages/PassportPage.js';
import { renderResidencyPlanOutput } from './pages/ResidencyPage.js';
import { renderTaxResultInner } from './pages/TaxPage.js';
import { renderCountryDetailModal } from './pages/CountryDetailPage.js';

const BOTTOM_TABS = [
  {
    id: 'home',
    label: '首页',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><path d="M3 10.5L12 3l9 7.5"/><path d="M5 9.5V20a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V9.5"/><path d="M9 21v-6h6v6"/></svg>',
  },
  {
    id: 'explore',
    label: '探索',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><circle cx="11" cy="11" r="7.5"/><line x1="16.6" y1="16.6" x2="21" y2="21"/></svg>',
  },
  {
    id: 'national',
    label: '国情',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4" ry="9"/><line x1="3.4" y1="9" x2="20.6" y2="9"/><line x1="3.4" y1="15" x2="20.6" y2="15"/></svg>',
  },
  {
    id: 'compare',
    label: '比较',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="3" x2="12" y2="21"/><path d="M5 7h14"/><path d="M5 7l-2.5 6h5L5 7z"/><path d="M19 7l-2.5 6h5L19 7z"/><line x1="8" y1="21" x2="16" y2="21"/></svg>',
  },
  {
    id: 'my',
    label: '我的',
    svg: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="8" r="4"/><path d="M4.5 20c1.4-3.6 4.2-5.5 7.5-5.5s6.1 1.9 7.5 5.5"/></svg>',
  },
];

let state = null;
let toastTimer = null;
let lastVisaMatchedCount = 50;

function showToast(msg) {
  const slot = document.getElementById('slot-toast');
  if (!slot) return;
  slot.innerHTML = `<div class="toast-banner" role="status">${esc(msg)}</div>`;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    slot.innerHTML = '';
  }, 2400);
}

function recomputeRankings() {
  state.ranked = rankCoreCountries(state.coreCountries, state.weights, state.meta);
  state.rankedMap = {};
  state.ranked.forEach((item) => {
    state.rankedMap[item.country.code] = item;
  });
}

function persistNow() {
  savePersistedState({
    weights: state.weights,
    compareCodes: state.compareCodes,
    comboCodes: state.comboCodes,
    bookmarks: state.bookmarks,
    savedCombos: state.savedCombos,
    userNickname: state.userNickname,
    refCode: state.refCode,
    startAppParam: state.startAppParam,
    fxBase: state.fxBase,
    fxTarget: state.fxTarget,
    fxAmount: state.fxAmount,
  });
}

async function ensureShardLoaded(key, relPath) {
  if (state.shards[key]) return;
  try {
    state.shards[key] = await loadShard(relPath);
    patchMain();
  } catch (err) {
    showToast(`分片加载失败：${err.message}`);
  }
}

function ensureShardsForCurrentView() {
  if (state.activeTab === 'home') {
    if (state.identitySubtab === 'residency') ensureShardLoaded('residency', 'residency/programs.json');
    if (state.identitySubtab === 'tax') ensureShardLoaded('tax', 'tax/rules.json');
  }
  if (state.activeTab === 'national' && state.nationalSubtab === 'cost') {
    ensureShardLoaded('cities', 'cities/cities_18.json');
  }
  if (state.activeTab === 'explore') {
    if (!state.exploreSub) ensureShardLoaded('risk', 'risk/assessments.json');
    if (state.exploreSub === 'passport') ensureShardLoaded('visaSummary', 'visas/summary_199.json');
    if (state.exploreSub === 'residency') ensureShardLoaded('residency', 'residency/programs.json');
    if (state.exploreSub === 'tax') ensureShardLoaded('tax', 'tax/rules.json');
    if (state.exploreSub === 'lifestyle') ensureShardLoaded('cities', 'cities/cities_18.json');
    if (state.exploreSub === 'business') ensureShardLoaded('business', 'business/industries.json');
    if (state.exploreSub === 'risk') ensureShardLoaded('risk', 'risk/assessments.json');
  }
}

function patchHeader() {
  const favBtn = document.querySelector('[data-open-favs]');
  if (favBtn) {
    const cnt = (state.bookmarks || []).length;
    favBtn.innerHTML = `<svg width="14" height="14" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="5" y="4" width="14" height="17" rx="2.5" stroke="#1570EF" stroke-width="2.1"/><path d="M9 4V2.8a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1V4" stroke="#1570EF" stroke-width="2"/><path d="M9.5 10.5l2.5 2 2.5-2V6.5h-5v4z" fill="#1570EF"/></svg><span>收藏</span>${cnt > 0 ? `<span class="hdr-count">${cnt}</span>` : ''}`;
  }
}

function patchTabBar() {
  const bar = document.getElementById('slot-tabbar');
  if (!bar) return;
  bar.innerHTML = BOTTOM_TABS.map(
    (t) => `
    <button type="button" class="btab ${state.activeTab === t.id ? 'active' : ''}" data-nav="${t.id}" aria-current="${state.activeTab === t.id ? 'page' : 'false'}">
      ${t.svg}
      <span>${esc(t.label)}</span>
    </button>
  `
  ).join('');
}

function patchMain() {
  const main = document.getElementById('slot-main');
  if (!main) return;

  const activeEl = document.activeElement;
  const activeId = activeEl && activeEl.id ? activeEl.id : null;
  const selStart = activeEl && typeof activeEl.selectionStart === 'number' ? activeEl.selectionStart : null;

  if (state.activeTab === 'explore') main.innerHTML = renderExplorePage(state);
  else if (state.activeTab === 'national') main.innerHTML = renderNationalPage(state);
  else if (state.activeTab === 'compare') main.innerHTML = renderComparePage(state);
  else if (state.activeTab === 'my') main.innerHTML = renderMyPage(state);
  else main.innerHTML = renderHomePage(state);

  if (activeId) {
    const nextEl = document.getElementById(activeId);
    if (nextEl && (nextEl.tagName === 'INPUT' || nextEl.tagName === 'TEXTAREA')) {
      nextEl.focus();
      if (selStart !== null && nextEl.setSelectionRange) {
        try {
          nextEl.setSelectionRange(selStart, selStart);
        } catch {
          // ignore
        }
      }
    }
  }

  if (state.activeTab === 'my' && state.mySubtab === 'poster') {
    const canvas = document.getElementById('arara-poster-canvas');
    if (canvas) renderPosterToCanvas(canvas, state);
  }
}

function renderPickerModalHtml() {
  const targetMode = state.modal?.pickerMode || 'compare';
  const q = (state.pickerSearch || '').trim().toLowerCase();
  const currentList =
    targetMode === 'national'
      ? state.nationalCodes
      : targetMode === 'identityTrio'
      ? state.identityTrioCodes
      : targetMode === 'combo'
      ? state.comboCodes
      : targetMode === 'bookmark'
      ? state.bookmarks
      : state.compareCodes;

  const filtered = state.ranked.filter(({ country }) => {
    if (!q) return true;
    return `${country.code} ${country.iso3} ${country.nameZh} ${country.nameEn}`.toLowerCase().includes(q);
  });

  const titleMap = {
    identityTrio: '选择首页身份概览对比国（3 个）',
    national: '选择国情页对比国家（3–4 个）',
    compare: '添加对比护照（2–4 个）',
    combo: '添加叠加护照（2–5 本）',
    bookmark: '添加收藏国家',
  };

  return `
    <div class="modal-backdrop">
      <div class="modal-sheet" role="dialog" aria-label="选择国家">
        <div class="modal-head">
          <h3>🌍 ${esc(titleMap[targetMode] || '选择国家')}</h3>
          <button type="button" class="close-x" data-close-modal-btn="1" aria-label="关闭">×</button>
        </div>

        <div class="form-field">
          <input type="search" id="picker-search-input" value="${esc(state.pickerSearch || '')}" placeholder="输入国家中文、英文或代码搜索（如 中国 / 日本 / SG）…" />
        </div>

        <div class="two-col-grid" style="max-height:360px;overflow-y:auto;">
          ${filtered
            .map(({ country, metrics }) => {
              const selected = currentList.includes(country.code);
              return `
                <button
                  type="button"
                  class="qs-row"
                  style="text-align:left;border:1.5px solid ${selected ? '#1379F0' : '#E2EFFC'};background:${selected ? '#EAF4FF' : '#F8FBFF'};"
                  data-pick-country="${esc(country.code)}"
                  data-pick-mode="${esc(targetMode)}"
                >
                  <div style="display:flex;align-items:center;gap:8px;min-width:0;">
                    ${renderFlagSvg(country.code, 'sm')}
                    <div style="min-width:0;">
                      <strong style="font-size:13.5px;display:block;">${esc(country.nameZh)} (${esc(country.code)})</strong>
                      <span style="font-size:11px;color:#5B718F;">综合 ${metrics.overall} · 免签 ${metrics.mobilityTotal}</span>
                    </div>
                  </div>
                  <span class="pill ${selected ? 'pill-green' : 'pill-blue'}">${selected ? '✓ 已选' : '+ 选择'}</span>
                </button>
              `;
            })
            .join('')}
        </div>
      </div>
    </div>
  `;
}

function renderWeightsModalHtml() {
  const sliders = [
    { key: 'mobility', label: '✈️ 出行自由度' },
    { key: 'tax', label: '🏛️ 合法税务效率' },
    { key: 'money', label: '💼 赚钱与留存速度' },
    { key: 'living', label: '🏠 生活质量与物价' },
    { key: 'residency', label: '🌱 移居与入籍友好度' },
  ];

  return `
    <div class="modal-backdrop">
      <div class="modal-sheet" role="dialog" aria-label="调整综合评分权重">
        <div class="modal-head">
          <h3>⚙️ 自定义综合评分权重</h3>
          <button type="button" class="close-x" data-close-modal-btn="1" aria-label="关闭">×</button>
        </div>

        <div class="chip-row" style="margin-bottom:12px;">
          ${state.meta.weightPresets
            .map(
              (p) => `<button type="button" class="chip" data-weight-preset="${esc(p.id)}">${esc(p.icon)} ${esc(p.label)}</button>`
            )
            .join('')}
        </div>

        <div style="display:flex;flex-direction:column;gap:10px;margin-bottom:14px;">
          ${sliders
            .map(
              (s) => `
              <div style="background:#F6FAFF;border:1px solid #E2EFFC;border-radius:13px;padding:9px 12px;">
                <div style="display:flex;justify-content:space-between;font-size:12.5px;font-weight:800;margin-bottom:4px;">
                  <span>${s.label}</span>
                  <span class="mono" style="color:#1379F0;">${state.weights[s.key]}%</span>
                </div>
                <input type="range" min="0" max="60" step="1" value="${state.weights[s.key]}" data-weight-slider="${s.key}" style="width:100%;accent-color:#1379F0;" />
              </div>
            `
            )
            .join('')}
        </div>

        <button type="button" class="btn btn-primary" style="width:100%;" data-close-modal-btn="1">完成并更新评分</button>
      </div>
    </div>
  `;
}

function patchModal() {
  const slot = document.getElementById('slot-modal');
  if (!slot) return;

  if (state.drawerCountryCode && state.rankedMap[state.drawerCountryCode]) {
    slot.innerHTML = renderCountryDetailModal(state);
    return;
  }
  if (state.modal?.type === 'picker') {
    slot.innerHTML = renderPickerModalHtml();
    return;
  }
  if (state.modal?.type === 'weights') {
    slot.innerHTML = renderWeightsModalHtml();
    return;
  }
  slot.innerHTML = '';
}

function patchWallVisaAndGridOnly(animateRollup = true) {
  const list = filterWallList(state);
  const prevCount = lastVisaMatchedCount;
  lastVisaMatchedCount = list.length;

  const visaSlot = document.getElementById('slot-visa-bar');
  if (visaSlot) {
    visaSlot.innerHTML = renderVisaStepBar({
      activeValue: state.wallFilter.minMobility || 0,
      matchedCount: list.length,
      totalCount: state.ranked.length,
    });
    if (animateRollup) {
      const numEl = document.getElementById('visa-bar-matched-num');
      tweenNumber(numEl, prevCount, list.length, { duration: 420 });
    }
  }

  const gridSlot = document.getElementById('slot-wall-grid');
  if (gridSlot) gridSlot.innerHTML = renderWallGridInner(state);
}

function updateUrlQuery(paramsObj) {
  try {
    const url = new URL(window.location.href);
    url.search = '';
    Object.entries(paramsObj).forEach(([k, v]) => {
      if (v) url.searchParams.set(k, v);
    });
    if (state.refCode) url.searchParams.set('ref', state.refCode);
    if (state.startAppParam) url.searchParams.set('startapp', state.startAppParam);
    window.history.replaceState({}, '', url.toString());
  } catch {
    // ignore
  }
}

function switchTab(nextTab) {
  state.activeTab = nextTab;
  if (nextTab === 'explore') state.exploreSub = null;
  state.drawerCountryCode = null;
  state.modal = null;
  updateUrlQuery({ tab: nextTab });
  patchTabBar();
  patchModal();
  patchMain();
  ensureShardsForCurrentView();
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function bindEvents() {
  document.addEventListener('submit', (e) => e.preventDefault());

  document.addEventListener('click', async (e) => {
    if ((state?.modal || state?.drawerCountryCode) && e.target.classList?.contains('modal-backdrop')) {
      state.modal = null;
      state.drawerCountryCode = null;
      patchModal();
      return;
    }

    const target = e.target.closest(
      '[data-nav], [data-hero-back], [data-open-quiz], [data-open-favs], [data-identity-sub], [data-identity-trio], [data-national-sub], [data-national-focus], [data-national-preset], [data-national-region], [data-fx-base], [data-insight-more], [data-go-explore-sub], [data-passport-sub], [data-atlas-status], [data-my-sub], [data-open-country], [data-map-select], [data-map-anchor], [data-visa-step], [data-wall-cover], [data-wall-region], [data-reset-wall-filters], [data-open-picker], [data-pick-country], [data-toggle-compare], [data-remove-compare], [data-clear-compare], [data-compare-radar], [data-toggle-compare-detail], [data-toggle-compare-diff], [data-open-weights-modal], [data-weight-preset], [data-close-modal-btn], [data-detail-subtab], [data-detail-visa-filter], [data-toggle-bookmark], [data-combo-add], [data-combo-remove], [data-combo-preset], [data-save-current-compare], [data-save-current-combo], [data-load-saved-combo], [data-delete-saved-combo], [data-poster-compare], [data-poster-mode], [data-download-poster], [data-copy-compare-link], [data-quiz-q], [data-res-cat], [data-res-select], [data-tax-cmp-remove], [data-city-remove], [data-city-toggle], [data-biz-ind], [data-biz-remove], [data-clear-local-data], [data-search-go]'
    );
    if (!target) return;

    if (target.dataset.closeModalBtn) {
      state.modal = null;
      state.drawerCountryCode = null;
      patchModal();
      return;
    }
    if (target.dataset.nav) {
      switchTab(target.dataset.nav);
      return;
    }
    if (target.dataset.heroBack) {
      if (target.dataset.heroBack === 'explore') {
        state.activeTab = 'explore';
        state.exploreSub = null;
        patchTabBar();
        patchMain();
        window.scrollTo({ top: 0, behavior: 'smooth' });
      } else {
        switchTab(target.dataset.heroBack);
      }
      return;
    }
    if (target.dataset.openQuiz) {
      state.activeTab = 'my';
      state.mySubtab = 'quiz';
      state.drawerCountryCode = null;
      state.modal = null;
      patchTabBar();
      patchModal();
      patchMain();
      return;
    }
    if (target.dataset.openFavs) {
      state.activeTab = 'my';
      state.mySubtab = 'favs';
      state.drawerCountryCode = null;
      state.modal = null;
      patchTabBar();
      patchModal();
      patchMain();
      return;
    }
    if (target.dataset.identitySub) {
      state.identitySubtab = target.dataset.identitySub;
      patchMain();
      ensureShardsForCurrentView();
      return;
    }
    if (target.dataset.identityTrio) {
      const next = target.dataset.identityTrio.split(',').filter((c) => state.rankedMap[c]);
      if (next.length) {
        state.identityTrioCodes = next;
        state.mapAnchorCode = next[0];
        patchMain();
      }
      return;
    }
    if (target.dataset.nationalSub) {
      state.nationalSubtab = target.dataset.nationalSub;
      patchMain();
      ensureShardsForCurrentView();
      return;
    }
    if (target.dataset.nationalFocus) {
      state.nationalFocusCode = target.dataset.nationalFocus;
      patchMain();
      return;
    }
    if (target.dataset.nationalPreset) {
      const next = target.dataset.nationalPreset.split(',').filter((c) => state.rankedMap[c]);
      if (next.length) {
        state.nationalCodes = next;
        state.nationalFocusCode = next[0];
        patchMain();
      }
      return;
    }
    if (target.dataset.nationalRegion) {
      state.nationalRegion = target.dataset.nationalRegion;
      patchMain();
      return;
    }
    if (target.dataset.fxBase) {
      state.fxBase = target.dataset.fxBase;
      persistNow();
      patchMain();
      if (state.drawerCountryCode) patchModal();
      return;
    }
    if (target.dataset.insightMore) {
      if (target.dataset.insightMore === 'go-combo') {
        state.activeTab = 'home';
        state.identitySubtab = 'combo';
        patchTabBar();
        patchMain();
      } else if (target.dataset.insightMore === 'go-national-analysis') {
        state.activeTab = 'national';
        state.nationalSubtab = 'analysis';
        patchTabBar();
        patchMain();
      } else {
        switchTab('compare');
      }
      return;
    }
    if (target.dataset.goExploreSub) {
      state.activeTab = 'explore';
      state.exploreSub = target.dataset.goExploreSub;
      state.drawerCountryCode = null;
      state.modal = null;
      patchTabBar();
      patchModal();
      patchMain();
      ensureShardsForCurrentView();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (target.dataset.passportSub) {
      state.passportSubtab = target.dataset.passportSub;
      patchMain();
      ensureShardsForCurrentView();
      return;
    }
    if (target.dataset.atlasStatus) {
      state.atlasFilter.status = target.dataset.atlasStatus;
      patchMain();
      return;
    }
    if (target.dataset.mySub) {
      state.mySubtab = target.dataset.mySub;
      patchMain();
      return;
    }
    if (target.dataset.openCountry || target.dataset.mapSelect) {
      const code = target.dataset.openCountry || target.dataset.mapSelect;
      if (state.rankedMap[code]) {
        state.drawerCountryCode = code;
        state.detailSubtab = 'overview';
        state.detailVisaFilter = 'ALL';
        patchModal();
      }
      return;
    }
    if (target.dataset.mapAnchor) {
      const code = target.dataset.mapAnchor;
      if (state.profilesMap[code]) {
        state.mapAnchorCode = code;
        const mapSlot = document.getElementById('slot-wall-map');
        if (mapSlot) mapSlot.innerHTML = renderWallMapInner(state);
        showToast(`地图视角已切换为 ${state.profilesMap[code].nameZh}`);
      }
      return;
    }
    if (target.dataset.visaStep !== undefined) {
      state.wallFilter.minMobility = Number(target.dataset.visaStep);
      patchWallVisaAndGridOnly(true);
      return;
    }
    if (target.dataset.wallCover) { state.wallFilter.cover = target.dataset.wallCover; patchWallVisaAndGridOnly(false); return; }
    if (target.dataset.wallRegion) { state.wallFilter.region = target.dataset.wallRegion; patchWallVisaAndGridOnly(false); return; }
    if (target.dataset.resetWallFilters) {
      state.wallFilter = { search: '', cover: 'all', region: 'all', minMobility: 0 };
      patchMain();
      return;
    }
    if (target.dataset.openPicker) {
      state.pickerSearch = '';
      state.modal = { type: 'picker', pickerMode: target.dataset.openPicker };
      state.drawerCountryCode = null;
      patchModal();
      return;
    }
    if (target.dataset.pickCountry) {
      const code = target.dataset.pickCountry;
      const mode = target.dataset.pickMode;
      if (mode === 'identityTrio') {
        if (state.identityTrioCodes.includes(code)) {
          if (state.identityTrioCodes.length > 1) state.identityTrioCodes = state.identityTrioCodes.filter((x) => x !== code);
        } else {
          state.identityTrioCodes = [...state.identityTrioCodes.slice(-2), code];
        }
      } else if (mode === 'national') {
        if (state.nationalCodes.includes(code)) {
          if (state.nationalCodes.length > 1) state.nationalCodes = state.nationalCodes.filter((x) => x !== code);
        } else {
          state.nationalCodes = [...state.nationalCodes.slice(-3), code];
        }
        state.nationalFocusCode = code;
      } else if (mode === 'combo') {
        if (state.comboCodes.includes(code)) {
          if (state.comboCodes.length > 1) state.comboCodes = state.comboCodes.filter((x) => x !== code);
        } else if (state.comboCodes.length < 5) {
          state.comboCodes = [...state.comboCodes, code];
        } else {
          showToast('多护照叠加最多支持 5 本');
        }
      } else if (mode === 'bookmark') {
        state.bookmarks = state.bookmarks.includes(code)
          ? state.bookmarks.filter((x) => x !== code)
          : [code, ...state.bookmarks];
        patchHeader();
      } else {
        if (state.compareCodes.includes(code)) {
          if (state.compareCodes.length > 1) state.compareCodes = state.compareCodes.filter((x) => x !== code);
        } else if (state.compareCodes.length < 4) {
          state.compareCodes = [...state.compareCodes, code];
        } else {
          showToast('护照对比台最多同时对比 4 个国家');
        }
      }
      persistNow();
      patchModal();
      patchMain();
      return;
    }
    if (target.dataset.toggleCompare) {
      const code = target.dataset.toggleCompare;
      if (state.compareCodes.includes(code)) {
        if (state.compareCodes.length <= 1) {
          showToast('对比台至少保留 1 个国家');
          return;
        }
        state.compareCodes = state.compareCodes.filter((c) => c !== code);
      } else {
        if (state.compareCodes.length >= 4) {
          showToast('对比台最多支持 4 个国家，请先移除一个');
          return;
        }
        state.compareCodes = [...state.compareCodes, code];
        showToast(`已将 ${state.profilesMap[code]?.nameZh || code} 加入对比台`);
      }
      state.compareSearch = '';
      persistNow();
      patchMain();
      if (state.drawerCountryCode) patchModal();
      return;
    }
    if (target.dataset.removeCompare) {
      const code = target.dataset.removeCompare;
      if (state.compareCodes.length > 1) {
        state.compareCodes = state.compareCodes.filter((c) => c !== code);
        persistNow();
        patchMain();
      } else {
        showToast('请至少保留 1 个基准国家');
      }
      return;
    }
    if (target.dataset.clearCompare) {
      state.compareCodes = ['CN'];
      persistNow();
      patchMain();
      showToast('已重置为中国基准，可点击「添加国家」重新选择');
      return;
    }
    if (target.dataset.compareRadar) {
      state.compareRadarMode = target.dataset.compareRadar;
      patchMain();
      return;
    }
    if (target.dataset.toggleCompareDetail) {
      state.compareShowDetail = !state.compareShowDetail;
      patchMain();
      return;
    }
    if (target.dataset.toggleCompareDiff) {
      state.compareFilter.diffOnly = !state.compareFilter.diffOnly;
      patchMain();
      return;
    }
    if (target.dataset.openWeightsModal) {
      state.drawerCountryCode = null;
      state.modal = { type: 'weights' };
      patchModal();
      return;
    }
    if (target.dataset.weightPreset) {
      const p = state.meta.weightPresets.find((x) => x.id === target.dataset.weightPreset);
      if (p) {
        state.weights = { ...p.weights };
        recomputeRankings();
        persistNow();
        patchModal();
        patchMain();
      }
      return;
    }
    if (target.dataset.detailSubtab) { state.detailSubtab = target.dataset.detailSubtab; patchModal(); return; }
    if (target.dataset.detailVisaFilter) { state.detailVisaFilter = target.dataset.detailVisaFilter; patchModal(); return; }
    if (target.dataset.toggleBookmark) {
      const c = target.dataset.toggleBookmark;
      state.bookmarks = state.bookmarks.includes(c) ? state.bookmarks.filter((x) => x !== c) : [c, ...state.bookmarks];
      state.mySearch = '';
      persistNow();
      patchHeader();
      patchModal();
      if (state.activeTab === 'my') patchMain();
      return;
    }
    if (target.dataset.comboAdd) {
      const c = target.dataset.comboAdd;
      if (!state.comboCodes.includes(c) && state.comboCodes.length < 5) {
        state.comboCodes = [...state.comboCodes, c];
        persistNow();
      }
      state.drawerCountryCode = null;
      state.identitySubtab = 'combo';
      switchTab('home');
      return;
    }
    if (target.dataset.comboRemove) {
      if (state.comboCodes.length > 1) {
        state.comboCodes = state.comboCodes.filter((x) => x !== target.dataset.comboRemove);
        persistNow();
        patchMain();
      }
      return;
    }
    if (target.dataset.comboPreset) {
      state.comboCodes = target.dataset.comboPreset.split(',').filter((c) => state.profilesMap[c]).slice(0, 5);
      persistNow();
      patchMain();
      return;
    }
    if (target.dataset.saveCurrentCompare) {
      const names = state.compareCodes.map((c) => state.profilesMap[c]?.nameZh || c).join(' vs ');
      state.savedCombos = [{ id: `cmp_${Date.now()}`, title: `对比：${names}`, type: 'compare', codes: [...state.compareCodes], createdAt: '2026-12-25' }, ...state.savedCombos].slice(0, 12);
      persistNow();
      showToast('已保存至「我的 → 收藏」');
      return;
    }
    if (target.dataset.saveCurrentCombo) {
      const names = state.comboCodes.map((c) => state.profilesMap[c]?.nameZh || c).join(' + ');
      state.savedCombos = [{ id: `combo_${Date.now()}`, title: `身份叠加：${names}`, type: 'combo', codes: [...state.comboCodes], createdAt: '2026-12-25' }, ...state.savedCombos].slice(0, 12);
      persistNow();
      showToast('护照组合已保存至「我的」');
      return;
    }
    if (target.dataset.loadSavedCombo) {
      const found = state.savedCombos.find((x) => x.id === target.dataset.loadSavedCombo);
      if (found) {
        if (found.type === 'combo') {
          state.comboCodes = found.codes.slice(0, 5);
          state.identitySubtab = 'combo';
          switchTab('home');
        } else {
          state.compareCodes = found.codes.slice(0, 4);
          switchTab('compare');
        }
      }
      return;
    }
    if (target.dataset.deleteSavedCombo) {
      state.savedCombos = state.savedCombos.filter((x) => x.id !== target.dataset.deleteSavedCombo);
      persistNow();
      patchMain();
      return;
    }
    if (target.dataset.posterCompare) {
      state.posterConfig.mode = 'compare';
      state.activeTab = 'my';
      state.mySubtab = 'poster';
      patchTabBar();
      patchMain();
      return;
    }
    if (target.dataset.posterMode) {
      state.posterConfig.mode = target.dataset.posterMode;
      patchMain();
      return;
    }
    if (target.dataset.downloadPoster) {
      const canvas = document.getElementById('arara-poster-canvas');
      if (canvas) {
        const a = document.createElement('a');
        a.download = `arara-passport-${state.posterConfig.mode}.png`;
        a.href = canvas.toDataURL('image/png');
        a.click();
        showToast('高清海报 PNG 已导出');
      }
      return;
    }
    if (target.dataset.copyCompareLink) {
      const url = buildShareUrl({ presetCodes: state.compareCodes, mode: 'compare', ref: state.refCode, startapp: state.startAppParam });
      try { await navigator.clipboard.writeText(url); } catch { /* ignore */ }
      showToast('对比分享链接已复制 ✓');
      return;
    }
    if (target.dataset.quizQ) {
      state.quizAnswers[target.dataset.quizQ] = target.dataset.quizV;
      patchMain();
      return;
    }
    if (target.dataset.resCat) { state.residencyFilter.category = target.dataset.resCat; patchMain(); return; }
    if (target.dataset.resSelect) { state.residencySelectedId = target.dataset.resSelect; patchMain(); return; }
    if (target.dataset.taxCmpRemove) {
      if (state.taxCompareCodes.length > 2) {
        state.taxCompareCodes = state.taxCompareCodes.filter((c) => c !== target.dataset.taxCmpRemove);
        patchMain();
      }
      return;
    }
    if (target.dataset.cityRemove) {
      if (state.lifestyleCityIds.length > 2) {
        state.lifestyleCityIds = state.lifestyleCityIds.filter((id) => id !== target.dataset.cityRemove);
        patchMain();
      }
      return;
    }
    if (target.dataset.cityToggle) {
      const id = target.dataset.cityToggle;
      if (state.lifestyleCityIds.includes(id)) {
        if (state.lifestyleCityIds.length > 2) state.lifestyleCityIds = state.lifestyleCityIds.filter((x) => x !== id);
      } else if (state.lifestyleCityIds.length < 5) {
        state.lifestyleCityIds = [...state.lifestyleCityIds, id];
      } else {
        showToast('最多同时对比 5 座城市');
      }
      patchMain();
      return;
    }
    if (target.dataset.bizInd) { state.businessIndustryId = target.dataset.bizInd; patchMain(); return; }
    if (target.dataset.bizRemove) {
      if (state.businessCompareCodes.length > 2) {
        state.businessCompareCodes = state.businessCompareCodes.filter((c) => c !== target.dataset.bizRemove);
        patchMain();
      }
      return;
    }
    if (target.dataset.clearLocalData) {
      const removed = clearAllAraraPassportLocalData();
      state.weights = { ...state.meta.defaultWeights };
      state.identityTrioCodes = ['CN', 'PT', 'SG'];
      state.nationalCodes = ['BR', 'PT', 'SG'];
      state.compareCodes = ['CN', 'PT', 'SG'];
      state.comboCodes = ['CN', 'PT'];
      state.bookmarks = ['CN', 'PT', 'SG'];
      state.savedCombos = [];
      recomputeRankings();
      patchHeader();
      patchMain();
      showToast(`已清除 ${removed} 项本机缓存数据`);
      return;
    }
    if (target.dataset.searchGo) {
      const mode = target.dataset.searchGo;
      const rawQ =
        mode === 'explore'
          ? state.exploreSearch
          : mode === 'national'
          ? state.nationalSearch
          : mode === 'compare'
          ? state.compareSearch
          : mode === 'my'
          ? state.mySearch
          : state.homeIdentitySearch;
      const q = (rawQ || '').trim().toLowerCase();
      if (!q) return;
      const hit = state.ranked.find(({ country }) =>
        `${country.code} ${country.iso3} ${country.nameZh} ${country.nameEn}`.toLowerCase().includes(q)
      );
      if (hit) {
        if (mode === 'compare') {
          if (!state.compareCodes.includes(hit.country.code) && state.compareCodes.length < 4) {
            state.compareCodes = [...state.compareCodes, hit.country.code];
            state.compareSearch = '';
            persistNow();
            patchMain();
            showToast(`已将 ${hit.country.nameZh} 加入对比台`);
          }
        } else {
          state.drawerCountryCode = hit.country.code;
          patchModal();
        }
      }
    }
  });

  document.addEventListener('input', (e) => {
    const el = e.target;
    if (el.id === 'home-identity-search') { state.homeIdentitySearch = el.value; patchMain(); return; }
    if (el.id === 'national-search-input') { state.nationalSearch = el.value; patchMain(); return; }
    if (el.id === 'explore-search-input') { state.exploreSearch = el.value; patchMain(); return; }
    if (el.id === 'compare-search-input') { state.compareSearch = el.value; patchMain(); return; }
    if (el.id === 'my-search-input') { state.mySearch = el.value; patchMain(); return; }
    if (el.id === 'picker-search-input') {
      state.pickerSearch = el.value;
      patchModal();
      const inp = document.getElementById('picker-search-input');
      if (inp) { inp.focus(); inp.setSelectionRange(el.value.length, el.value.length); }
      return;
    }
    if (el.id === 'fx-home-amount') {
      state.fxAmount = Math.max(0, Number(el.value) || 0);
      persistNow();
      const out = document.getElementById('fx-home-live-out');
      if (out) {
        const conv = convertAmount(state.fxAmount, state.fxBase, state.fxTarget, state.fx.rates);
        out.querySelector('strong').textContent = `${conv ? conv.toLocaleString('en-US', { maximumFractionDigits: 2 }) : '—'} ${state.fxTarget}`;
      }
      return;
    }
    if (el.id === 'wall-search-input') { state.wallFilter.search = el.value; patchWallVisaAndGridOnly(false); return; }
    if (el.id === 'atlas199-search') { state.atlasFilter.search = el.value; patchMain(); return; }
    if (el.id === 'residency-search') { state.residencyFilter.search = el.value; patchMain(); return; }
    if (el.id === 'res-family-input') {
      state.residencyFamily = Math.max(1, Math.min(8, Number(el.value) || 1));
      const out = document.getElementById('residency-plan-output');
      if (out) out.innerHTML = renderResidencyPlanOutput(state);
      return;
    }
    if (el.id === 'tax-days-cur' || el.id === 'tax-days-p1' || el.id === 'tax-days-p2' || el.id === 'tax-consec-yrs' || el.id === 'tax-uk-ties') {
      if (el.id === 'tax-days-cur') state.taxCalc.daysCurrentYear = Number(el.value) || 0;
      else if (el.id === 'tax-days-p1') state.taxCalc.daysPrevYear = Number(el.value) || 0;
      else if (el.id === 'tax-days-p2') state.taxCalc.daysTwoYearsAgo = Number(el.value) || 0;
      else if (el.id === 'tax-consec-yrs') state.taxCalc.consecutiveResidenceYears = Number(el.value) || 0;
      else if (el.id === 'tax-uk-ties') state.taxCalc.ukTiesCount = Number(el.value) || 0;
      const out = document.getElementById('tax-result-panel');
      if (out) out.innerHTML = renderTaxResultInner(state);
      return;
    }
    if (el.id === 'poster-nickname') {
      state.userNickname = el.value;
      persistNow();
      const c = document.getElementById('arara-poster-canvas');
      if (c) renderPosterToCanvas(c, state);
      return;
    }
    if (el.id === 'poster-ref') {
      state.refCode = el.value.replace(/[^a-zA-Z0-9_-]/g, '');
      persistNow();
      const c = document.getElementById('arara-poster-canvas');
      if (c) renderPosterToCanvas(c, state);
      return;
    }
    if (el.dataset.weightSlider) {
      state.weights[el.dataset.weightSlider] = Number(el.value);
      recomputeRankings();
      persistNow();
      patchModal();
      patchMain();
    }
  });

  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.id === 'fx-home-target' && el.value) { state.fxTarget = el.value; persistNow(); patchMain(); return; }
    if (el.id === 'wall-map-anchor-select' && el.value) {
      state.mapAnchorCode = el.value;
      const mapSlot = document.getElementById('slot-wall-map');
      if (mapSlot) mapSlot.innerHTML = renderWallMapInner(state);
      return;
    }
    if (el.id === 'welcoming-select' && el.value) { state.welcomingFocusCode = el.value; patchMain(); return; }
    if (el.id === 'residency-budget') { state.residencyFilter.maxBudgetUsd = Number(el.value); patchMain(); return; }
    if (el.id === 'res-want-cit') {
      state.residencyWantCit = el.checked;
      const out = document.getElementById('residency-plan-output');
      if (out) out.innerHTML = renderResidencyPlanOutput(state);
      return;
    }
    if (el.id === 'tax-calc-code') { state.taxCalc.jurisdictionCode = el.value; patchMain(); return; }
    if (el.id === 'tax-home') { state.taxCalc.hasPermanentHome = el.checked; patchMain(); return; }
    if (el.id === 'tax-vital') { state.taxCalc.hasCenterOfVitalInterests = el.checked; patchMain(); return; }
    if (el.id === 'tax-biz') { state.taxCalc.hasLocalEmploymentOrBusiness = el.checked; patchMain(); return; }
    if (el.id === 'tax-perm') { state.taxCalc.isCitizenOrPermanentVisa = el.checked; patchMain(); return; }
    if (el.id === 'tax-noother') { state.taxCalc.noOther183DayCountry = el.checked; patchMain(); return; }
    if (el.id === 'tax-cmp-add' && el.value) {
      if (!state.taxCompareCodes.includes(el.value) && state.taxCompareCodes.length < 5) {
        state.taxCompareCodes = [...state.taxCompareCodes, el.value];
        patchMain();
      }
      return;
    }
    if (el.id === 'city-household') { state.cityCalc.household = el.value; patchMain(); return; }
    if (el.id === 'city-tier') { state.cityCalc.tier = el.value; patchMain(); return; }
    if (el.id === 'city-cowork') { state.cityCalc.includeCoworking = el.checked; patchMain(); return; }
    if (el.id === 'city-add-select' && el.value) {
      if (!state.lifestyleCityIds.includes(el.value) && state.lifestyleCityIds.length < 5) {
        state.lifestyleCityIds = [...state.lifestyleCityIds, el.value];
        patchMain();
      }
      return;
    }
    if (el.id === 'biz-add-select' && el.value) {
      if (!state.businessCompareCodes.includes(el.value) && state.businessCompareCodes.length < 5) {
        state.businessCompareCodes = [...state.businessCompareCodes, el.value];
        patchMain();
      }
      return;
    }
    if (el.id === 'poster-single-select') { state.posterConfig.singleCode = el.value; patchMain(); }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && (state?.modal || state?.drawerCountryCode)) {
      state.modal = null;
      state.drawerCountryCode = null;
      patchModal();
    }
  });
}

async function bootstrap() {
  const core = await loadCoreBootstrapShards();
  const persisted = loadPersistedState(core.scoresMeta.defaultWeights);
  const urlParams = parseInitialUrlParams(new Set(Object.keys(core.profilesMap)));
  const coreCountries = Object.values(core.profilesMap);

  const exploreSubs = ['passport', 'residency', 'tax', 'lifestyle', 'business', 'risk'];
  const initialExploreSub = exploreSubs.includes(urlParams.tab) ? urlParams.tab : null;
  const tabAliases = {
    home: 'home',
    identity: 'home',
    explore: 'explore',
    national: 'national',
    compare: 'compare',
    my: 'my',
  };
  const initialTab = initialExploreSub ? 'explore' : tabAliases[urlParams.tab] || 'home';

  const savedCompare =
    Array.isArray(persisted.compareCodes) && persisted.compareCodes.length >= 2
      ? persisted.compareCodes.filter((c) => core.profilesMap[c]).slice(0, 4)
      : ['CN', 'PT', 'SG'];

  state = {
    countriesIndex: core.countriesIndex,
    profilesMap: core.profilesMap,
    coreCountries,
    visaMatrix: core.visaCore.matrix,
    meta: core.scoresMeta,
    fxFallback: core.fxFallback,
    citizenshipRules: core.citizenshipRules,
    shards: {
      visaSummary: null,
      residency: null,
      tax: null,
      cities: null,
      business: null,
      risk: null,
    },

    activeTab: urlParams.presetCodes
      ? urlParams.presetMode === 'combo'
        ? 'home'
        : 'compare'
      : initialTab,

    // Tab 1: 首页 (身份与护照规划主页)
    identitySubtab: urlParams.presetMode === 'combo' && urlParams.presetCodes ? 'combo' : 'overview',
    identityTrioCodes: ['CN', 'PT', 'SG'],
    homeIdentitySearch: '',

    // Tab 2: 探索
    exploreSub: initialExploreSub,
    exploreSearch: '',
    passportSubtab: 'wall',

    // Tab 3: 国情 (全球购买力与生活质量)
    nationalSubtab: 'overview',
    nationalCodes: ['BR', 'PT', 'SG'],
    nationalFocusCode: 'BR',
    nationalRegion: 'all',
    nationalSearch: '',

    // Tab 4: 比较
    compareSearch: '',

    // Tab 5: 我的
    mySubtab: 'favs',
    mySearch: '',

    weights: persisted.weights || { ...core.scoresMeta.defaultWeights },
    fx: getInitialFxState(core.fxFallback),
    fxBase: persisted.fxBase || 'USD',
    fxTarget: persisted.fxTarget || 'BRL',
    fxAmount: persisted.fxAmount ?? 10000,

    compareCodes:
      urlParams.presetMode === 'compare' && urlParams.presetCodes?.length
        ? urlParams.presetCodes.filter((c) => core.profilesMap[c]).slice(0, 4)
        : savedCompare,
    compareRadarMode: 'wos',
    compareShowDetail: false,
    compareFilter: { diffOnly: true },

    comboCodes:
      urlParams.presetMode === 'combo' && urlParams.presetCodes?.length
        ? urlParams.presetCodes.filter((c) => core.profilesMap[c]).slice(0, 5)
        : (persisted.comboCodes || ['CN', 'PT']).filter((c) => core.profilesMap[c]).slice(0, 5),

    bookmarks: (persisted.bookmarks || ['CN', 'PT', 'SG']).filter((c) => core.profilesMap[c]),
    savedCombos: persisted.savedCombos || [],
    userNickname: persisted.userNickname || 'Arara Explorer',
    refCode: urlParams.ref || persisted.refCode || 'arara_vip',
    startAppParam: urlParams.startapp || persisted.startAppParam || '',

    wallFilter: { search: '', cover: 'all', region: 'all', minMobility: 0 },
    atlasFilter: { search: '', region: 'all', status: 'ALL' },
    mapAnchorCode: 'CN',
    welcomingFocusCode: 'CN',

    residencyFilter: { category: 'ALL', maxBudgetUsd: 1000000, search: '' },
    residencySelectedId: null,
    residencyFamily: 1,
    residencyWantCit: false,

    taxCalc: {
      jurisdictionCode: 'US',
      daysCurrentYear: 120,
      daysPrevYear: 150,
      daysTwoYearsAgo: 120,
      hasPermanentHome: false,
      hasCenterOfVitalInterests: false,
      hasLocalEmploymentOrBusiness: false,
      isCitizenOrPermanentVisa: false,
      consecutiveResidenceYears: 2,
      noOther183DayCountry: true,
      ukTiesCount: 2,
    },
    taxCompareCodes: ['CN', 'SG', 'AE'],
    lifestyleCityIds: ['shanghai', 'tokyo', 'singapore'],
    cityCalc: { household: 'single', tier: 'comfort', includeCoworking: true },
    businessIndustryId: null,
    businessCompareCodes: ['CN', 'SG', 'AE'],

    quizAnswers: { goal: 'cost', climate: 'mild', budget: 'mid' },
    posterConfig: { mode: 'compare', singleCode: 'CN' },

    drawerCountryCode: urlParams.country && core.profilesMap[urlParams.country] ? urlParams.country : null,
    detailSubtab: 'overview',
    detailVisaFilter: 'ALL',
    modal: null,
    pickerSearch: '',
  };

  recomputeRankings();
  bindEvents();
  patchHeader();
  patchTabBar();
  patchMain();
  patchModal();
  ensureShardsForCurrentView();

  loadFxRates(core.fxFallback).then((fxRes) => {
    state.fx = fxRes;
    if (state.activeTab === 'national' || (state.activeTab === 'explore' && state.exploreSub === 'lifestyle')) {
      patchMain();
    }
  });

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register(`./sw.js?v=${ASSET_VER}`).catch(() => {});
  }
}

bootstrap();
