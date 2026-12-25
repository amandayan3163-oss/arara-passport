/**
 * ARARA GLOBAL 2.0 — Memo-Isolated Multi-Center Intelligence Terminal Controller
 * - Sharded on-demand /data/* loading (fast first paint, lazy Residency/Tax/Cities/Business/Risk shards)
 * - 7 Primary Intelligence Centers + Pass/Privacy (Desktop Sidebar + Mobile Bottom Nav + More Sheet)
 * - Zero AI chat/advisor; zero full-page reloads; zero flash overlays; strict arara_passport_* isolation
 */

import { esc } from './components/PassportBook.js';
import { renderFxTopBar } from './components/FxTopBar.js';
import { renderVisaStepBar } from './components/VisaStepBar.js';
import { renderPosterToCanvas } from './components/PosterCanvas.js';
import { tweenNumber } from './components/Motion.js';
import { loadCoreBootstrapShards, loadShard } from './services/dataLoader.js';
import { ASSET_VER, rankCoreCountries, normalizeWeights, isCustomWeights } from './services/scoreService.js';
import { getInitialFxState, loadFxRates, formatFxRate, formatMoneyShort, convertAmount } from './services/fx.js';
import {
  loadPersistedState,
  savePersistedState,
  clearAllAraraPassportLocalData,
  parseInitialUrlParams,
  buildShareUrl,
  buildExternalPortalUrl,
} from './services/storage.js';
import { renderDiscoverPage, renderWallMapInner, renderWallGridInner, filterWallList } from './pages/DiscoverPage.js';
import { renderPassportPage } from './pages/PassportPage.js';
import { renderResidencyPage, renderResidencyPlanOutput } from './pages/ResidencyPage.js';
import { renderTaxPage, renderTaxResultInner } from './pages/TaxPage.js';
import { renderLifestylePage } from './pages/LifestylePage.js';
import { renderBusinessPage } from './pages/BusinessPage.js';
import { renderRiskPage } from './pages/RiskPage.js';
import { renderPassPage } from './pages/PassPage.js';
import { renderCountryDrawerHtml } from './pages/CountryDetailPage.js';

const SIDEBAR_CENTERS = [
  { id: 'discover', icon: '⚖️', label: 'Discover · 发现与五维对比', group: 'CORE' },
  { id: 'passport', icon: '🛂', label: 'Passport · 199国与组合', group: 'CENTERS' },
  { id: 'residency', icon: '🏡', label: 'Residency · 居留与路径', group: 'CENTERS' },
  { id: 'tax', icon: '🧮', label: 'Tax · 税务与居民计算', group: 'CENTERS' },
  { id: 'lifestyle', icon: '🏙️', label: 'Lifestyle · 18城生活成本', group: 'CENTERS' },
  { id: 'business', icon: '🏭', label: 'Business · 10行业评估', group: 'CENTERS' },
  { id: 'risk', icon: '🛡️', label: 'Risk · 风险监控时间线', group: 'CENTERS' },
  { id: 'pass', icon: '🎨', label: 'Pass · 海报权限与隐私', group: 'SYSTEM' },
];

const MOBILE_PRIMARY_TABS = [
  { id: 'discover', icon: '⚖️', label: '发现对比' },
  { id: 'passport', icon: '🛂', label: '护照' },
  { id: 'tax', icon: '🧮', label: '税务' },
  { id: 'lifestyle', icon: '🏙️', label: '18城' },
  { id: '__more__', icon: '☰', label: '更多' },
];

let state = null;
let toastTimer = null;
let deferredInstallPrompt = null;
let lastVisaMatchedCount = 50;
let lastFxConverted = 0;

const memoKeys = {
  fxTopBar: '',
  sidebar: '',
  rightRail: '',
  drawer: '',
  modal: '',
};

async function bootstrap() {
  try {
    const core = await loadCoreBootstrapShards();
    const coreCountries = Object.values(core.profilesMap);
    const validSet = new Set(Object.keys(core.profilesMap));

    const persisted = loadPersistedState(core.scoresMeta.defaultWeights);
    const urlParams = parseInitialUrlParams(validSet);

    let activeTab = urlParams.tab || 'discover';
    let discoverMode = urlParams.focusCompare ? 'compare' : 'compare';
    let drawerCountryCode = urlParams.country || null;
    let compareCodes = persisted.compareCodes;
    let comboCodes = persisted.comboCodes;

    if (urlParams.presetCodes) {
      if (urlParams.presetMode === 'combo') {
        comboCodes = urlParams.presetCodes.slice(0, 5);
        activeTab = 'passport';
      } else {
        compareCodes = urlParams.presetCodes.slice(0, 3);
        activeTab = 'discover';
        discoverMode = 'compare';
      }
    }

    const initialFx = getInitialFxState(core.fxFallback);

    state = {
      countriesIndex: core.countriesIndex,
      profilesMap: core.profilesMap,
      coreCountries,
      visaMatrix: core.visaCore.matrix,
      citizenshipRules: core.citizenshipRules,
      meta: core.scoresMeta,
      fxFallback: core.fxFallback,
      fx: initialFx,
      fxBase: persisted.fxBase || 'CNY',
      fxTarget: persisted.fxTarget || 'USD',
      fxAmount: persisted.fxAmount ?? 10000,
      activeTab,
      discoverMode,
      globalScoreView: 'overall',
      passportSubtab: 'optimizer',
      atlasFilter: { search: '', region: 'all', cover: 'all', status: 'all' },
      mapAnchorCode: urlParams.country || 'CN',
      drawerCountryCode,
      detailSubtab: 'visa',
      detailVisaFilter: 'ALL',
      weights: persisted.weights,
      compareCodes,
      compareFilter: { search: '', region: 'all', diffOnly: false },
      comboCodes,
      welcomingFocusCode: urlParams.country || 'CN',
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
      taxCompareCodes: persisted.taxCompareCodes || ['CN', 'SG', 'AE'],
      lifestyleCityIds: persisted.lifestyleCityIds || ['shanghai', 'tokyo', 'singapore'],
      cityCalc: { household: 'single', tier: 'comfort', includeCoworking: true },
      businessIndustryId: 'ai_saas',
      businessCompareCodes: persisted.businessCompareCodes || ['CN', 'SG', 'AE'],
      bookmarks: persisted.bookmarks,
      savedCombos: persisted.savedCombos,
      userNickname: persisted.userNickname,
      refCode: urlParams.ref || persisted.refCode || 'arara_vip',
      startAppParam: urlParams.startapp || persisted.startAppParam || '',
      posterConfig: {
        mode: urlParams.presetMode === 'combo' ? 'combo' : urlParams.presetCodes ? 'compare' : 'single',
        singleCode: urlParams.country || 'CN',
      },
      wallFilter: { search: '', cover: 'all', region: 'all', bloc: 'all', minMobility: 0, sort: 'overall' },
      shards: { residency: null, tax: null, cities: null, business: null, risk: null },
      modal: null,
      ranked: [],
      rankedMap: {},
    };

    recomputeRankings();
    lastVisaMatchedCount = coreCountries.length;
    lastFxConverted = convertAmount(state.fxAmount, state.fxBase, state.fxTarget, state.fx.rates);

    mountShellOnce();
    patchAllSlots();
    bindGlobalEvents();
    registerPwaHooks();

    // Ensure lazy shard loads if URL landed directly on a lazy tab
    ensureShardForTab(state.activeTab);

    // Non-blocking async FX load
    loadFxRates(core.fxFallback).then((fxResult) => {
      const changed = fxResult.label !== state.fx.label || fxResult.provenance !== state.fx.provenance;
      state.fx = fxResult;
      if (changed) {
        patchFxTopBar(true);
        patchRightRail();
        if (state.activeTab === 'discover' || state.activeTab === 'lifestyle') patchMainStage();
        if (state.drawerCountryCode && state.detailSubtab === 'fx') patchDrawer();
      }
    });
  } catch (err) {
    document.getElementById('app').innerHTML = `
      <div class="skeleton-shell" style="text-align:center;padding-top:60px;">
        <div style="font-size:18px;font-weight:900;color:#F59E0B;">分片数据包加载异常</div>
        <div style="font-size:13px;color:#94A3B8;">${esc(err.message || err)}</div>
      </div>
    `;
  }
}

async function ensureShardForTab(tabId) {
  const map = {
    residency: ['residency', 'residency/programs.json'],
    tax: ['tax', 'tax/rules.json'],
    lifestyle: ['cities', 'cities/cities_18.json'],
    business: ['business', 'business/industries.json'],
    risk: ['risk', 'risk/assessments.json'],
  };
  const target = map[tabId];
  if (!target) return;
  const [key, path] = target;
  if (state.shards[key]) return;
  try {
    state.shards[key] = await loadShard(path);
    if (state.activeTab === tabId) patchMainStage();
  } catch (err) {
    showToast(`分片加载失败：${err.message}`);
  }
}

function mountShellOnce() {
  const app = document.getElementById('app');
  app.innerHTML = `
    <header id="slot-mobile-hud" class="mobile-hud"></header>
    <div id="slot-fx-topbar" class="fx-topbar-slot" role="region" aria-label="置顶换汇报价条"></div>
    <div class="app-shell">
      <aside id="slot-sidebar" class="sidebar" aria-label="主导航"></aside>
      <main id="slot-main" class="main-stage"></main>
      <aside id="slot-right-rail" class="widget-rail" aria-label="权重与对比槽"></aside>
    </div>
    <nav id="slot-mobile-nav" class="mobile-bottom-nav" aria-label="底部导航"></nav>
    <div id="slot-drawer" class="drawer-layer" aria-hidden="true">
      <div class="drawer-backdrop" data-close-drawer="1"></div>
      <div id="slot-drawer-panel" class="drawer-panel" role="dialog" aria-modal="true" aria-label="国家深度档案抽屉"></div>
    </div>
    <div id="slot-modal"></div>
  `;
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
    taxCompareCodes: state.taxCompareCodes,
    lifestyleCityIds: state.lifestyleCityIds,
    businessCompareCodes: state.businessCompareCodes,
    fxBase: state.fxBase,
    fxTarget: state.fxTarget,
    fxAmount: state.fxAmount,
    bookmarks: state.bookmarks,
    savedCombos: state.savedCombos,
    userNickname: state.userNickname,
    refCode: state.refCode,
    startAppParam: state.startAppParam,
  });
}

function showToast(msg) {
  if (toastTimer) clearTimeout(toastTimer);
  const existing = document.querySelector('.toast-banner');
  if (existing) existing.remove();
  const div = document.createElement('div');
  div.className = 'toast-banner';
  div.textContent = msg;
  document.body.appendChild(div);
  toastTimer = setTimeout(() => div.remove(), 2400);
}

function patchAllSlots() {
  patchFxTopBar(false);
  patchSidebar();
  patchMobileNavAndHud();
  patchMainStage();
  patchRightRail();
  patchDrawer();
  patchModal();
}

function patchFxTopBar(animateRollup = false) {
  const key = `${state.fx.label}|${state.fx.provenance}|${state.fxBase}|${state.fxTarget}|${state.fxAmount}|${state.fx.rates[state.fxTarget]}`;
  if (memoKeys.fxTopBar === key) return;
  memoKeys.fxTopBar = key;

  const slot = document.getElementById('slot-fx-topbar');
  if (!slot) return;

  const activeIsAmt = document.activeElement && document.activeElement.id === 'fx-topbar-amount';
  const prevConverted = lastFxConverted;
  const nextConverted = convertAmount(state.fxAmount, state.fxBase, state.fxTarget, state.fx.rates);
  lastFxConverted = nextConverted;

  if (activeIsAmt) {
    const resEl = document.getElementById('fx-converted-num');
    if (resEl) resEl.textContent = formatMoneyShort(nextConverted);
    return;
  }

  slot.innerHTML = renderFxTopBar(state);
  if (animateRollup) {
    const resEl = document.getElementById('fx-converted-num');
    tweenNumber(resEl, prevConverted, nextConverted, { duration: 480, formatter: formatMoneyShort });
  }
}

function patchSidebar() {
  const key = `${state.activeTab}|${state.compareCodes.length}|${Boolean(deferredInstallPrompt)}|${state.refCode}`;
  if (memoKeys.sidebar === key) return;
  memoKeys.sidebar = key;

  const slot = document.getElementById('slot-sidebar');
  if (!slot) return;

  const ptPortalUrl = buildExternalPortalUrl('https://amandayan3163-oss.github.io/portuguese-250/', {
    ref: state.refCode,
    startapp: state.startAppParam || 'arara_global',
  });

  const renderGroup = (grp, title) => `
    <div class="nav-section-lbl">${title}</div>
    ${SIDEBAR_CENTERS.filter((i) => i.group === grp)
      .map((item) => {
        const isActive = state.activeTab === item.id;
        const badge = item.id === 'discover' ? `<span class="nav-pill">${state.compareCodes.length}/3</span>` : '';
        return `
          <button type="button" class="nav-item ${isActive ? 'active' : ''}" data-nav="${item.id}">
            <span class="nav-ico">${item.icon}</span>
            <span>${item.label}</span>
            ${badge}
          </button>
        `;
      })
      .join('')}
  `;

  slot.innerHTML = `
    <div class="brand-lockup" data-nav="discover" role="button" tabindex="0">
      <div class="mascot-medallion">
        <img src="./src/assets/arara/arara_logo_hd.png?v=${ASSET_VER}" alt="ARARA GLOBAL" />
      </div>
      <div>
        <strong>ARARA GLOBAL</strong>
        <span class="brand-badge">TERMINAL 2.0</span>
      </div>
    </div>

    ${renderGroup('CORE', 'Overview')}
    ${renderGroup('CENTERS', 'Six Intelligence Centers')}
    ${renderGroup('SYSTEM', 'Studio & Privacy')}

    ${deferredInstallPrompt ? `<button type="button" class="btn btn-amber btn-sm" style="width:100%;margin-top:6px;" data-install-pwa="1">📲 安装 PWA</button>` : ''}

    <div class="sidebar-footer">
      <strong>分片数据包 v${esc(state.meta.version)}</strong>
      199 区域索引 · 50 核验核心国 · 独立缓存前缀 <code>arara-passport-</code>
      <a class="sidebar-ext-link" href="${esc(ptPortalUrl)}" target="_blank" rel="noopener noreferrer">🦜 独立外语站 portuguese-250 ↗</a>
    </div>
  `;
}

function patchMobileNavAndHud() {
  const hud = document.getElementById('slot-mobile-hud');
  const nav = document.getElementById('slot-mobile-nav');
  if (hud) {
    const customW = isCustomWeights(state.weights, state.meta.defaultWeights);
    hud.innerHTML = `
      <div class="mobile-hud-brand" data-nav="discover" role="button" tabindex="0">
        <img src="./src/assets/arara/arara_logo_hd.png?v=${ASSET_VER}" alt="ARARA" />
        <span>ARARA GLOBAL 2.0</span>
      </div>
      <div class="mobile-hud-actions">
        <button type="button" class="pill ${customW ? 'pill-amber' : 'pill-blue'}" data-open-weights-modal="1">🎚️ ${customW ? '自定义权重' : '权重'}</button>
        <button type="button" class="pill pill-slate" data-open-more-menu="1">☰ 中心</button>
      </div>
    `;
  }
  if (nav) {
    const moreTabs = ['residency', 'business', 'risk', 'pass'];
    nav.innerHTML = MOBILE_PRIMARY_TABS.map((item) => {
      const isMore = item.id === '__more__';
      const active = isMore ? moreTabs.includes(state.activeTab) : state.activeTab === item.id;
      return `
        <button type="button" class="mb-tab ${active ? 'active' : ''}" ${isMore ? 'data-open-more-menu="1"' : `data-nav="${item.id}"`}>
          <span class="mb-ico">${item.icon}</span>
          <span>${item.label}</span>
        </button>
      `;
    }).join('');
  }
}

function renderWeightSlidersHtml() {
  const norm = normalizeWeights(state.weights);
  const labels = state.meta.weightLabels;
  const customW = isCustomWeights(state.weights, state.meta.defaultWeights);
  return `
    ${customW ? `<div class="pill pill-amber" style="width:100%;justify-content:center;margin-bottom:8px;">✦ 自定义权重生效中</div>` : ''}
    <div class="weight-preset-row">
      ${state.meta.weightPresets
        .map((p) => `<button type="button" class="wp-btn" data-weight-preset="${esc(p.id)}">${p.emoji} ${esc(p.name.split(' ')[0])}</button>`)
        .join('')}
    </div>
    ${Object.keys(labels)
      .map(
        (k) => `
        <div class="slider-item">
          <div class="slider-row">
            <span>${esc(labels[k].title)}</span>
            <span class="mono" style="color:#38BDF8;">${Math.round(norm[k] * 100)}%</span>
          </div>
          <input type="range" min="0" max="60" step="2" value="${state.weights[k]}" data-weight-slider="${k}" aria-label="${esc(labels[k].title)}权重" />
        </div>
      `
      )
      .join('')}
  `;
}

function patchRightRail() {
  const key = `${JSON.stringify(state.weights)}|${state.compareCodes.join(',')}|${state.fx.label}`;
  if (memoKeys.rightRail === key) return;
  memoKeys.rightRail = key;

  const slot = document.getElementById('slot-right-rail');
  if (!slot) return;
  const customW = isCustomWeights(state.weights, state.meta.defaultWeights);
  const rates = state.fx.rates;

  slot.innerHTML = `
    <div class="rail-card">
      <div class="rail-head">
        <h3>🎚️ WOS 权重滑块</h3>
        <button type="button" class="pill ${customW ? 'pill-amber' : 'pill-slate'}" data-weight-preset="balanced" style="font-size:10px;">${customW ? '恢复 28/20/24/14/14' : '默认'}</button>
      </div>
      ${renderWeightSlidersHtml()}
    </div>

    <div class="rail-card">
      <div class="rail-head">
        <h3>⚖️ 五维对比槽 (${state.compareCodes.length}/3)</h3>
        <button type="button" class="pill pill-blue" data-discover-mode="compare" style="font-size:10px;">直达 →</button>
      </div>
      <div class="compare-dock-pills">
        ${state.compareCodes
          .map((c, idx) => {
            const co = state.profilesMap[c];
            if (!co) return '';
            const locked = idx === 0 && c === 'CN';
            return `
              <span class="dock-pill" style="${locked ? 'background:rgba(52,211,153,0.16);color:#34D399;' : ''}">
                ${locked ? '🔒 ' : ''}${esc(co.nameZh)} (${esc(c)})
                ${locked ? '' : `<button type="button" data-remove-compare="${esc(c)}">×</button>`}
              </span>
            `;
          })
          .join('')}
      </div>
      <button type="button" class="btn btn-primary btn-sm" style="width:100%;" data-discover-mode="compare">打开五维 100 分对比台</button>
    </div>

    <div class="rail-card">
      <div class="rail-head">
        <h3>💱 常用参考汇率</h3>
        <span class="prov-badge prov-${esc(state.fx.provenance || 'ESTIMATED')}">${esc(state.fx.provenance || 'ESTIMATED')}</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;">
        ${[
          ['CNY / USD', convertAmount(1, 'CNY', 'USD', rates)],
          ['CNY / JPY', convertAmount(1, 'CNY', 'JPY', rates)],
          ['CNY / SGD', convertAmount(1, 'CNY', 'SGD', rates)],
          ['CNY / EUR', convertAmount(1, 'CNY', 'EUR', rates)],
          ['CNY / AED', convertAmount(1, 'CNY', 'AED', rates)],
        ]
          .map(([lbl, v]) => `<div class="fx-row"><span>${lbl}</span><span class="fx-val">${formatFxRate(v)}</span></div>`)
          .join('')}
      </div>
    </div>
  `;
}

function patchMainStage() {
  const main = document.getElementById('slot-main');
  if (!main) return;

  const activeEl = document.activeElement;
  const activeId = activeEl && activeEl.id ? activeEl.id : null;
  const selStart = activeEl && typeof activeEl.selectionStart === 'number' ? activeEl.selectionStart : null;

  if (state.activeTab === 'discover') main.innerHTML = renderDiscoverPage(state);
  else if (state.activeTab === 'passport') main.innerHTML = renderPassportPage(state);
  else if (state.activeTab === 'residency') main.innerHTML = renderResidencyPage(state);
  else if (state.activeTab === 'tax') main.innerHTML = renderTaxPage(state);
  else if (state.activeTab === 'lifestyle') main.innerHTML = renderLifestylePage(state);
  else if (state.activeTab === 'business') main.innerHTML = renderBusinessPage(state);
  else if (state.activeTab === 'risk') main.innerHTML = renderRiskPage(state);
  else main.innerHTML = renderPassPage(state);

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

  if (state.activeTab === 'pass') {
    const canvas = document.getElementById('arara-poster-canvas');
    if (canvas) renderPosterToCanvas(canvas, state);
  }
}

function patchWallMapOnly() {
  const mapSlot = document.getElementById('slot-wall-map');
  if (mapSlot) mapSlot.innerHTML = renderWallMapInner(state);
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
      tweenNumber(numEl, prevCount, list.length, { duration: 480 });
    }
  }
  const hitEl = document.getElementById('wall-hit-count');
  if (hitEl) hitEl.textContent = String(list.length);

  const gridSlot = document.getElementById('slot-wall-grid');
  if (gridSlot) gridSlot.innerHTML = renderWallGridInner(state, false);
}

function patchDrawer() {
  const layer = document.getElementById('slot-drawer');
  const panel = document.getElementById('slot-drawer-panel');
  if (!layer || !panel) return;

  const open = Boolean(state.drawerCountryCode && state.rankedMap[state.drawerCountryCode]);
  const key = open
    ? `${state.drawerCountryCode}|${state.detailSubtab}|${state.detailVisaFilter}|${state.compareCodes.join(',')}|${state.bookmarks.join(',')}|${state.fxBase}`
    : 'CLOSED';

  if (memoKeys.drawer === key) return;
  memoKeys.drawer = key;

  if (!open) {
    layer.classList.remove('open');
    layer.setAttribute('aria-hidden', 'true');
    return;
  }

  panel.innerHTML = renderCountryDrawerHtml(state);
  layer.classList.add('open');
  layer.setAttribute('aria-hidden', 'false');
}

function patchModal() {
  const key = state.modal ? JSON.stringify(state.modal) + JSON.stringify(state.weights) : 'NONE';
  if (memoKeys.modal === key) return;
  memoKeys.modal = key;
  const slot = document.getElementById('slot-modal');
  if (!slot) return;

  if (!state.modal) {
    slot.innerHTML = '';
    return;
  }
  if (state.modal.type === 'weights') {
    slot.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-sheet">
          <div class="modal-head">
            <h3>🎚️ 自定义 WOS 五维权重</h3>
            <button type="button" class="close-x" data-close-modal-btn="1" aria-label="关闭">×</button>
          </div>
          ${renderWeightSlidersHtml()}
          <button type="button" class="btn btn-primary" style="width:100%;margin-top:10px;" data-close-modal-btn="1">完成</button>
        </div>
      </div>
    `;
    return;
  }
  if (state.modal.type === 'more') {
    slot.innerHTML = `
      <div class="modal-backdrop">
        <div class="modal-sheet">
          <div class="modal-head">
            <h3>☰ 全部六大情报中心与系统工具</h3>
            <button type="button" class="close-x" data-close-modal-btn="1" aria-label="关闭">×</button>
          </div>
          <div style="display:grid;grid-template-columns:repeat(2,1fr);gap:8px;">
            ${SIDEBAR_CENTERS.map(
              (item) => `
              <button type="button" class="btn ${state.activeTab === item.id ? 'btn-primary' : 'btn-ghost'}" style="justify-content:flex-start;" data-nav="${item.id}">
                <span>${item.icon}</span><span>${item.label.split(' · ')[0]} · ${item.label.split(' · ')[1]}</span>
              </button>
            `
            ).join('')}
          </div>
        </div>
      </div>
    `;
  }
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

function openCountryDrawer(code) {
  if (!state.profilesMap[code]) return;
  state.drawerCountryCode = code;
  state.detailSubtab = 'visa';
  state.detailVisaFilter = 'ALL';
  updateUrlQuery({ tab: state.activeTab, country: code.toLowerCase() });
  patchDrawer();
  if (state.activeTab === 'discover' && state.discoverMode === 'explore') patchWallMapOnly();
}

function closeCountryDrawer() {
  if (!state.drawerCountryCode) return;
  state.drawerCountryCode = null;
  updateUrlQuery({ tab: state.activeTab });
  patchDrawer();
  if (state.activeTab === 'discover' && state.discoverMode === 'explore') patchWallMapOnly();
}

function switchTab(nextTab) {
  state.activeTab = nextTab;
  state.modal = null;
  state.drawerCountryCode = null;
  updateUrlQuery({ tab: nextTab });
  patchModal();
  patchSidebar();
  patchMobileNavAndHud();
  patchDrawer();
  patchMainStage();
  ensureShardForTab(nextTab);
  window.scrollTo({ top: 0, behavior: 'smooth' });
}

function bindGlobalEvents() {
  document.addEventListener('submit', (e) => e.preventDefault());

  document.addEventListener('click', async (e) => {
    if (state?.modal && e.target && e.target.classList && e.target.classList.contains('modal-backdrop')) {
      state.modal = null;
      patchModal();
      return;
    }

    const target = e.target.closest(
      '[data-nav], [data-discover-mode], [data-score-view], [data-passport-sub], [data-atlas-status], [data-open-drawer], [data-map-select], [data-close-drawer], [data-map-anchor], [data-visa-step], [data-fx-base], [data-fx-swap], [data-set-fx-target], [data-refresh-fx], [data-toggle-compare], [data-remove-compare], [data-wall-cover], [data-wall-region], [data-wall-bloc], [data-reset-wall-filters], [data-detail-subtab], [data-detail-visa-filter], [data-toggle-bookmark], [data-combo-add], [data-combo-remove], [data-combo-preset], [data-poster-country], [data-toggle-compare-diff], [data-save-current-compare], [data-poster-compare], [data-copy-compare-link], [data-save-current-combo], [data-poster-combo], [data-copy-combo-link], [data-welcome-focus], [data-res-cat], [data-res-select], [data-tax-cmp-remove], [data-city-remove], [data-city-toggle], [data-biz-ind], [data-biz-remove], [data-poster-mode], [data-download-poster], [data-copy-text], [data-load-saved-combo], [data-delete-saved-combo], [data-clear-local-data], [data-weight-preset], [data-open-weights-modal], [data-open-more-menu], [data-close-modal-btn], [data-install-pwa]'
    );
    if (!target) return;
    if (target.tagName === 'A' && !target.hasAttribute('target')) e.preventDefault();

    if (target.dataset.closeModalBtn) {
      state.modal = null;
      patchModal();
      return;
    }
    if (target.dataset.closeDrawer) {
      closeCountryDrawer();
      return;
    }
    if (target.dataset.nav) {
      switchTab(target.dataset.nav);
      return;
    }
    if (target.dataset.discoverMode) {
      state.activeTab = 'discover';
      state.discoverMode = target.dataset.discoverMode;
      patchSidebar();
      patchMobileNavAndHud();
      patchMainStage();
      return;
    }
    if (target.dataset.scoreView) {
      state.globalScoreView = target.dataset.scoreView;
      patchMainStage();
      return;
    }
    if (target.dataset.passportSub) {
      state.passportSubtab = target.dataset.passportSub;
      patchMainStage();
      return;
    }
    if (target.dataset.atlasStatus) {
      state.atlasFilter.status = target.dataset.atlasStatus;
      patchMainStage();
      return;
    }
    if (target.dataset.openDrawer || target.dataset.mapSelect) {
      openCountryDrawer(target.dataset.openDrawer || target.dataset.mapSelect);
      return;
    }
    if (target.dataset.mapAnchor) {
      const code = target.dataset.mapAnchor;
      if (state.profilesMap[code]) {
        state.mapAnchorCode = code;
        state.activeTab = 'discover';
        state.discoverMode = 'explore';
        patchSidebar();
        patchMobileNavAndHud();
        patchMainStage();
        showToast(`无边界地图已切至 ${state.profilesMap[code].nameZh} 视角`);
      }
      return;
    }
    if (target.dataset.visaStep !== undefined) {
      state.wallFilter.minMobility = Number(target.dataset.visaStep);
      patchWallVisaAndGridOnly(true);
      return;
    }
    if (target.dataset.fxBase) {
      const nextBase = target.dataset.fxBase;
      if (nextBase === state.fxTarget) state.fxTarget = state.fxBase;
      state.fxBase = nextBase;
      persistNow();
      patchFxTopBar(true);
      patchRightRail();
      if (state.activeTab === 'discover' || state.activeTab === 'lifestyle') patchMainStage();
      if (state.drawerCountryCode && state.detailSubtab === 'fx') patchDrawer();
      return;
    }
    if (target.dataset.fxSwap) {
      if (['CNY', 'USD', 'EUR'].includes(state.fxTarget)) {
        const tmp = state.fxBase;
        state.fxBase = state.fxTarget;
        state.fxTarget = tmp;
      } else {
        state.fxTarget = state.fxBase;
      }
      persistNow();
      patchFxTopBar(true);
      if (state.activeTab === 'discover') patchMainStage();
      return;
    }
    if (target.dataset.setFxTarget) {
      const cur = target.dataset.setFxTarget;
      if (state.fx.rates[cur]) {
        state.fxTarget = cur;
        persistNow();
        patchFxTopBar(true);
        showToast(`置顶换汇目标已设为 ${cur}`);
      }
      return;
    }
    if (target.dataset.refreshFx) {
      const fxResult = await loadFxRates(state.fxFallback, { forceRefresh: true });
      state.fx = fxResult;
      patchFxTopBar(true);
      patchRightRail();
      if (state.activeTab === 'discover' || state.activeTab === 'lifestyle') patchMainStage();
      showToast(fxResult.isFallback ? '已回退本地静态汇率快照' : '参考汇率已刷新（12h 缓存）');
      return;
    }
    if (target.dataset.toggleCompare) {
      const code = target.dataset.toggleCompare;
      if (state.compareCodes.includes(code)) {
        if (code === 'CN' && state.compareCodes[0] === 'CN') {
          showToast('中国 (CN) 为槽位 1 默认基准，请在对比台增选其他国家');
          return;
        }
        state.compareCodes = state.compareCodes.filter((c) => c !== code);
      } else {
        if (state.compareCodes.length >= 3) {
          showToast('五维对比台最多支持 3 国同屏');
          return;
        }
        state.compareCodes = [...state.compareCodes, code];
      }
      persistNow();
      patchSidebar();
      patchRightRail();
      if (state.activeTab === 'discover') patchMainStage();
      if (state.drawerCountryCode) patchDrawer();
      return;
    }
    if (target.dataset.removeCompare) {
      const code = target.dataset.removeCompare;
      if (code === 'CN' && state.compareCodes[0] === 'CN') return;
      state.compareCodes = state.compareCodes.filter((c) => c !== code);
      persistNow();
      patchSidebar();
      patchRightRail();
      if (state.activeTab === 'discover') patchMainStage();
      return;
    }
    if (target.dataset.wallCover) { state.wallFilter.cover = target.dataset.wallCover; patchMainStage(); return; }
    if (target.dataset.wallRegion) { state.wallFilter.region = target.dataset.wallRegion; patchMainStage(); return; }
    if (target.dataset.wallBloc) { state.wallFilter.bloc = target.dataset.wallBloc; patchMainStage(); return; }
    if (target.dataset.resetWallFilters) {
      state.wallFilter = { search: '', cover: 'all', region: 'all', bloc: 'all', minMobility: 0, sort: 'overall' };
      patchMainStage();
      return;
    }
    if (target.dataset.detailSubtab) { state.detailSubtab = target.dataset.detailSubtab; patchDrawer(); return; }
    if (target.dataset.detailVisaFilter) { state.detailVisaFilter = target.dataset.detailVisaFilter; patchDrawer(); return; }
    if (target.dataset.toggleBookmark) {
      const c = target.dataset.toggleBookmark;
      state.bookmarks = state.bookmarks.includes(c) ? state.bookmarks.filter((x) => x !== c) : [c, ...state.bookmarks];
      persistNow();
      patchDrawer();
      if (state.activeTab === 'pass') patchMainStage();
      return;
    }
    if (target.dataset.comboAdd) {
      const c = target.dataset.comboAdd;
      if (!state.comboCodes.includes(c) && state.comboCodes.length < 5) {
        state.comboCodes = [...state.comboCodes, c];
        persistNow();
      }
      state.passportSubtab = 'optimizer';
      switchTab('passport');
      return;
    }
    if (target.dataset.comboRemove) {
      if (state.comboCodes.length > 1) {
        state.comboCodes = state.comboCodes.filter((x) => x !== target.dataset.comboRemove);
        persistNow();
        patchMainStage();
      }
      return;
    }
    if (target.dataset.comboPreset) {
      state.comboCodes = target.dataset.comboPreset.split(',').filter((c) => state.profilesMap[c]).slice(0, 5);
      persistNow();
      patchMainStage();
      return;
    }
    if (target.dataset.posterCountry) {
      state.posterConfig = { mode: 'single', singleCode: target.dataset.posterCountry };
      switchTab('pass');
      return;
    }
    if (target.dataset.toggleCompareDiff) { state.compareFilter.diffOnly = !state.compareFilter.diffOnly; patchMainStage(); return; }
    if (target.dataset.saveCurrentCompare) {
      const names = state.compareCodes.map((c) => state.profilesMap[c]?.nameZh || c).join(' vs ');
      state.savedCombos = [{ id: `cmp_${Date.now()}`, title: `五维对比：${names}`, type: 'compare', codes: [...state.compareCodes], createdAt: '2026-12-25' }, ...state.savedCombos].slice(0, 12);
      persistNow();
      showToast('已保存五维对比组合');
      return;
    }
    if (target.dataset.posterCompare) { state.posterConfig.mode = 'compare'; switchTab('pass'); return; }
    if (target.dataset.copyCompareLink) {
      await copyToClipboard(buildShareUrl({ presetCodes: state.compareCodes, mode: 'compare', ref: state.refCode, startapp: state.startAppParam }));
      showToast('已复制五维对比直达链接 ✓');
      return;
    }
    if (target.dataset.saveCurrentCombo) {
      const names = state.comboCodes.map((c) => state.profilesMap[c]?.nameZh || c).join(' + ');
      state.savedCombos = [{ id: `combo_${Date.now()}`, title: `多护照组合：${names}`, type: 'combo', codes: [...state.comboCodes], createdAt: '2026-12-25' }, ...state.savedCombos].slice(0, 12);
      persistNow();
      showToast('已保存护照组合');
      return;
    }
    if (target.dataset.posterCombo) { state.posterConfig.mode = 'combo'; switchTab('pass'); return; }
    if (target.dataset.copyComboLink) {
      await copyToClipboard(buildShareUrl({ presetCodes: state.comboCodes, mode: 'combo', ref: state.refCode, startapp: state.startAppParam }));
      showToast('已复制护照组合链接 ✓');
      return;
    }
    if (target.dataset.welcomeFocus) { state.welcomingFocusCode = target.dataset.welcomeFocus; patchMainStage(); return; }
    if (target.dataset.resCat) { state.residencyFilter.category = target.dataset.resCat; patchMainStage(); return; }
    if (target.dataset.resSelect) { state.residencySelectedId = target.dataset.resSelect; patchMainStage(); return; }
    if (target.dataset.taxCmpRemove) {
      if (state.taxCompareCodes.length > 2) {
        state.taxCompareCodes = state.taxCompareCodes.filter((c) => c !== target.dataset.taxCmpRemove);
        persistNow();
        patchMainStage();
      }
      return;
    }
    if (target.dataset.cityRemove) {
      if (state.lifestyleCityIds.length > 2) {
        state.lifestyleCityIds = state.lifestyleCityIds.filter((id) => id !== target.dataset.cityRemove);
        persistNow();
        patchMainStage();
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
        showToast('最多支持 5 城并排对比');
        return;
      }
      persistNow();
      patchMainStage();
      return;
    }
    if (target.dataset.bizInd) { state.businessIndustryId = target.dataset.bizInd; patchMainStage(); return; }
    if (target.dataset.bizRemove) {
      if (state.businessCompareCodes.length > 2) {
        state.businessCompareCodes = state.businessCompareCodes.filter((c) => c !== target.dataset.bizRemove);
        persistNow();
        patchMainStage();
      }
      return;
    }
    if (target.dataset.posterMode) { state.posterConfig.mode = target.dataset.posterMode; patchMainStage(); return; }
    if (target.dataset.downloadPoster) {
      const canvas = document.getElementById('arara-poster-canvas');
      if (canvas) {
        const a = document.createElement('a');
        a.download = `arara-global-${state.posterConfig.mode}.png`;
        a.href = canvas.toDataURL('image/png');
        a.click();
        showToast('高清 900×1350 雷达战报海报已下载');
      }
      return;
    }
    if (target.dataset.copyText) { await copyToClipboard(target.dataset.copyText); showToast('已复制 ✓'); return; }
    if (target.dataset.loadSavedCombo) {
      const found = state.savedCombos.find((x) => x.id === target.dataset.loadSavedCombo);
      if (found) {
        if (found.type === 'combo') {
          state.comboCodes = found.codes.slice(0, 5);
          state.passportSubtab = 'optimizer';
          switchTab('passport');
        } else {
          state.compareCodes = found.codes.slice(0, 3);
          state.discoverMode = 'compare';
          switchTab('discover');
        }
        persistNow();
      }
      return;
    }
    if (target.dataset.deleteSavedCombo) {
      state.savedCombos = state.savedCombos.filter((x) => x.id !== target.dataset.deleteSavedCombo);
      persistNow();
      patchMainStage();
      return;
    }
    if (target.dataset.clearLocalData) {
      const removed = clearAllAraraPassportLocalData();
      state.weights = { ...state.meta.defaultWeights };
      state.compareCodes = ['CN'];
      state.comboCodes = ['CN', 'SG'];
      state.bookmarks = ['CN'];
      recomputeRankings();
      memoKeys.fxTopBar = '';
      memoKeys.sidebar = '';
      memoKeys.rightRail = '';
      patchAllSlots();
      showToast(`已清除 ${removed} 项 arara_passport_* 本机存储数据（不影响外语站）`);
      return;
    }
    if (target.dataset.weightPreset) {
      const p = state.meta.weightPresets.find((x) => x.id === target.dataset.weightPreset);
      if (p) {
        state.weights = { ...p.weights };
        recomputeRankings();
        persistNow();
        patchRightRail();
        patchMobileNavAndHud();
        if (state.modal && state.modal.type === 'weights') patchModal();
        patchMainStage();
      }
      return;
    }
    if (target.dataset.openWeightsModal) { state.modal = { type: 'weights' }; patchModal(); return; }
    if (target.dataset.openMoreMenu) { state.modal = { type: 'more' }; patchModal(); return; }
    if (target.dataset.installPwa && deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      patchSidebar();
    }
  });

  document.addEventListener('input', (e) => {
    const el = e.target;
    if (el.id === 'fx-topbar-amount') { state.fxAmount = Math.max(0, Number(el.value) || 0); persistNow(); patchFxTopBar(false); return; }
    if (el.id === 'wall-search-input') { state.wallFilter.search = el.value; patchWallVisaAndGridOnly(false); return; }
    if (el.id === 'compare-dest-search') { state.compareFilter.search = el.value; patchMainStage(); return; }
    if (el.id === 'atlas199-search') { state.atlasFilter.search = el.value; patchMainStage(); return; }
    if (el.id === 'residency-search') { state.residencyFilter.search = el.value; patchMainStage(); return; }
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
    if (el.id === 'poster-nickname') { state.userNickname = el.value; persistNow(); const c = document.getElementById('arara-poster-canvas'); if (c) renderPosterToCanvas(c, state); return; }
    if (el.id === 'poster-ref') { state.refCode = el.value.replace(/[^a-zA-Z0-9_-]/g, ''); persistNow(); const c = document.getElementById('arara-poster-canvas'); if (c) renderPosterToCanvas(c, state); return; }
    if (el.id === 'poster-startapp') { state.startAppParam = el.value.replace(/[^a-zA-Z0-9_-]/g, ''); persistNow(); const c = document.getElementById('arara-poster-canvas'); if (c) renderPosterToCanvas(c, state); return; }
    if (el.dataset.weightSlider) {
      state.weights[el.dataset.weightSlider] = Number(el.value);
      recomputeRankings();
      persistNow();
      patchRightRail();
      patchMobileNavAndHud();
      if (state.activeTab === 'discover') patchMainStage();
      if (state.modal && state.modal.type === 'weights') patchModal();
    }
  });

  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.id === 'fx-topbar-target' && el.value) { state.fxTarget = el.value; persistNow(); patchFxTopBar(true); return; }
    if (el.id === 'wall-map-anchor-select' && el.value) { state.mapAnchorCode = el.value; patchWallMapOnly(); return; }
    if (el.id === 'wall-sort-select') { state.wallFilter.sort = el.value; patchWallVisaAndGridOnly(false); return; }
    if (el.dataset.compareSlotAdd !== undefined && el.value) {
      if (!state.compareCodes.includes(el.value) && state.compareCodes.length < 3) {
        state.compareCodes = [...state.compareCodes, el.value];
        persistNow();
        patchSidebar();
        patchRightRail();
        patchMainStage();
      }
      return;
    }
    if (el.id === 'compare-region-select') { state.compareFilter.region = el.value; patchMainStage(); return; }
    if (el.id === 'combo-opt-add' && el.value) {
      if (!state.comboCodes.includes(el.value) && state.comboCodes.length < 5) {
        state.comboCodes = [...state.comboCodes, el.value];
        persistNow();
        patchMainStage();
      }
      return;
    }
    if (el.id === 'atlas199-region') { state.atlasFilter.region = el.value; patchMainStage(); return; }
    if (el.id === 'atlas199-cover') { state.atlasFilter.cover = el.value; patchMainStage(); return; }
    if (el.id === 'residency-budget') { state.residencyFilter.maxBudgetUsd = Number(el.value); patchMainStage(); return; }
    if (el.id === 'res-want-cit') { state.residencyWantCit = el.checked; patchMainStage(); return; }
    if (el.id === 'tax-calc-code') { state.taxCalc.jurisdictionCode = el.value; patchMainStage(); return; }
    if (el.id === 'tax-home') { state.taxCalc.hasPermanentHome = el.checked; patchMainStage(); return; }
    if (el.id === 'tax-vital') { state.taxCalc.hasCenterOfVitalInterests = el.checked; patchMainStage(); return; }
    if (el.id === 'tax-biz') { state.taxCalc.hasLocalEmploymentOrBusiness = el.checked; patchMainStage(); return; }
    if (el.id === 'tax-perm') { state.taxCalc.isCitizenOrPermanentVisa = el.checked; patchMainStage(); return; }
    if (el.id === 'tax-noother') { state.taxCalc.noOther183DayCountry = el.checked; patchMainStage(); return; }
    if (el.id === 'tax-cmp-add' && el.value) {
      if (!state.taxCompareCodes.includes(el.value) && state.taxCompareCodes.length < 5) {
        state.taxCompareCodes = [...state.taxCompareCodes, el.value];
        persistNow();
        patchMainStage();
      }
      return;
    }
    if (el.id === 'city-household') { state.cityCalc.household = el.value; patchMainStage(); return; }
    if (el.id === 'city-tier') { state.cityCalc.tier = el.value; patchMainStage(); return; }
    if (el.id === 'city-cowork') { state.cityCalc.includeCoworking = el.checked; patchMainStage(); return; }
    if (el.id === 'city-add-select' && el.value) {
      if (!state.lifestyleCityIds.includes(el.value) && state.lifestyleCityIds.length < 5) {
        state.lifestyleCityIds = [...state.lifestyleCityIds, el.value];
        persistNow();
        patchMainStage();
      }
      return;
    }
    if (el.id === 'biz-add-select' && el.value) {
      if (!state.businessCompareCodes.includes(el.value) && state.businessCompareCodes.length < 5) {
        state.businessCompareCodes = [...state.businessCompareCodes, el.value];
        persistNow();
        patchMainStage();
      }
      return;
    }
    if (el.id === 'poster-single-select') { state.posterConfig.singleCode = el.value; patchMainStage(); }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (state?.modal) { state.modal = null; patchModal(); }
      else if (state?.drawerCountryCode) { closeCountryDrawer(); }
    }
  });
}

async function copyToClipboard(text) {
  try { await navigator.clipboard.writeText(text); }
  catch {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    document.execCommand('copy');
    ta.remove();
  }
}

function registerPwaHooks() {
  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredInstallPrompt = e;
    patchSidebar();
  });
  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register(`./sw.js?v=${ASSET_VER}`).catch(() => {});
  }
}

bootstrap();
