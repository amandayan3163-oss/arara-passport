/**
 * Arara Passport Index v2.0 — Memo-Isolated Zero-Flash SPA Controller
 * - Independent mount slots: Top FX Bar, Sidebar, Main Stage, Wall Map, Visa Step Bar, Wall Grid, Right Rail, Slide-Over Drawer, Modal
 * - Clicking a country updates ONLY selectedIso + Drawer + Map Highlight (zero full-page redraw, zero FX refetch!)
 * - Pure click-only Visa Step Bar updates ONLY Visa Bar + Wall Grid with smooth numeric rollup
 */

import { esc } from './components/PassportBook.js';
import { renderFxTopBar } from './components/FxTopBar.js';
import { renderVisaStepBar } from './components/VisaStepBar.js';
import { renderPosterToCanvas } from './components/PosterCanvas.js';
import { tweenNumber } from './components/Motion.js';
import {
  ASSET_VER,
  rankAllCountries,
  normalizeWeights,
  isCustomWeights,
  computeMoneyVelocity,
  QUIZ_QUESTIONS,
  evaluateQuizMatches,
} from './engine/scoring.js';
import { getInitialFxState, loadFxRates, formatFxRate, formatMoneyShort, convertAmount } from './services/fx.js';
import {
  loadPersistedState,
  savePersistedState,
  parseInitialUrlParams,
  buildShareUrl,
  buildExternalPortalUrl,
} from './services/storage.js';
import { renderWallPage, renderWallMapInner, renderWallGridInner, filterWallList } from './pages/WallPage.js';
import { renderCountryDrawerHtml } from './pages/CountryDetailPage.js';
import { renderComparePage } from './pages/ComparePage.js';
import { renderComboPage } from './pages/ComboPage.js';
import { renderWelcomingPage } from './pages/WelcomingPage.js';
import { renderPassPage } from './pages/PassPage.js';

const NAV_ITEMS = [
  { id: 'wall', icon: '🗺️', label: '护照墙与地图', short: '护照墙' },
  { id: 'compare', icon: '⚖️', label: '四维对比台', short: '对比台' },
  { id: 'combo', icon: '🧪', label: '叠加模拟', short: '叠加' },
  { id: 'welcoming', icon: '🌍', label: '迎客开放', short: '迎客榜' },
  { id: 'pass', icon: '🎨', label: '档案与海报', short: '海报 Pass' },
];

let state = null;
let toastTimer = null;
let deferredInstallPrompt = null;
let lastVisaMatchedCount = 50;
let lastFxConverted = 0;

// Memo keys per isolated container
const memoKeys = {
  fxTopBar: '',
  sidebar: '',
  rightRail: '',
  drawer: '',
  modal: '',
};

async function bootstrap() {
  try {
    const q = `?v=${ASSET_VER}`;
    const [countries, visaMatrix, meta, fxFallback] = await Promise.all([
      fetch(`./src/data/countries.json${q}`).then((r) => r.json()),
      fetch(`./src/data/visa_matrix.json${q}`).then((r) => r.json()),
      fetch(`./src/data/scores_meta.json${q}`).then((r) => r.json()),
      fetch(`./src/data/fx_fallback.json${q}`).then((r) => r.json()),
    ]);

    const countriesMap = {};
    countries.forEach((c) => {
      countriesMap[c.code] = c;
    });
    const validSet = new Set(Object.keys(countriesMap));

    const persisted = loadPersistedState(meta.defaultWeights);
    const urlParams = parseInitialUrlParams(validSet);

    let activeTab = urlParams.tab || 'wall';
    let drawerCountryCode = urlParams.country || null;
    let compareCodes = persisted.compareCodes;
    let comboBase = persisted.comboBase;
    let comboExtras = persisted.comboExtras;

    if (urlParams.presetCodes) {
      if (urlParams.presetMode === 'combo') {
        comboBase = urlParams.presetCodes[0];
        comboExtras = urlParams.presetCodes.slice(1, 3);
        activeTab = 'combo';
      } else {
        compareCodes = urlParams.presetCodes.slice(0, 3);
        activeTab = 'compare';
      }
    }

    const initialFx = getInitialFxState(fxFallback);

    state = {
      countries,
      countriesMap,
      visaMatrix,
      meta,
      fxFallback,
      fx: initialFx,
      fxBase: persisted.fxBase || 'CNY',
      fxTarget: persisted.fxTarget || 'USD',
      fxAmount: persisted.fxAmount ?? 10000,
      activeTab,
      mapAnchorCode: urlParams.country || 'CN',
      drawerCountryCode,
      detailSubtab: 'visa',
      detailVisaFilter: 'ALL',
      weights: persisted.weights,
      compareCodes,
      compareFilter: { search: '', region: 'all', diffOnly: false },
      comboBase,
      comboExtras,
      welcomingFocusCode: urlParams.country || 'CN',
      welcomingRegion: 'all',
      bookmarks: persisted.bookmarks,
      savedCombos: persisted.savedCombos,
      userNickname: persisted.userNickname,
      refCode: urlParams.ref || persisted.refCode || 'arara_vip',
      startAppParam: urlParams.startapp || persisted.startAppParam || '',
      posterConfig: {
        mode: urlParams.presetMode === 'combo' ? 'combo' : urlParams.presetCodes ? 'compare' : 'single',
        singleCode: urlParams.country || 'CN',
      },
      wallFilter: {
        search: '',
        cover: 'all',
        region: 'all',
        bloc: 'all',
        minMobility: 0,
        sort: 'overall',
      },
      quizAnswers: {},
      modal: null,
      toast: null,
      ranked: [],
      rankedMap: {},
    };

    recomputeRankings();
    lastVisaMatchedCount = state.countries.length;
    lastFxConverted = convertAmount(state.fxAmount, state.fxBase, state.fxTarget, state.fx.rates);

    // Mount persistent shell ONCE (never blown away on state changes!)
    mountShellOnce();
    patchAllSlots();
    bindGlobalEvents();
    registerPwaHooks();

    // Non-blocking async FX refresh (updates ONLY FX topbar & compare FX cells if live differs)
    loadFxRates(fxFallback).then((fxResult) => {
      const changed = fxResult.label !== state.fx.label || fxResult.status !== state.fx.status;
      state.fx = fxResult;
      if (changed) {
        patchFxTopBar(true);
        patchRightRail();
        if (state.activeTab === 'compare') patchMainStage();
        if (state.drawerCountryCode && state.detailSubtab === 'fx') patchDrawer();
      }
    });
  } catch (err) {
    document.getElementById('app').innerHTML = `
      <div class="skeleton-shell" style="text-align:center;padding-top:60px;">
        <div style="font-size:18px;font-weight:900;color:#B45309;">数据包加载异常</div>
        <div style="font-size:13px;font-weight:700;color:#64748B;">${esc(err.message || err)}</div>
        <div style="font-size:12.5px;font-weight:700;color:#64748B;">请通过本地 HTTP 服务或 GitHub Pages 访问。</div>
      </div>
    `;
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
      <aside id="slot-right-rail" class="widget-rail" aria-label="快捷控制台"></aside>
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
  state.ranked = rankAllCountries(state.countries, state.weights, state.meta);
  state.rankedMap = {};
  state.ranked.forEach((item) => {
    state.rankedMap[item.country.code] = item;
  });
}

function persistNow() {
  savePersistedState({
    weights: state.weights,
    compareCodes: state.compareCodes,
    comboBase: state.comboBase,
    comboExtras: state.comboExtras,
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
  state.toast = msg;
  if (toastTimer) clearTimeout(toastTimer);
  const existing = document.querySelector('.toast-banner');
  if (existing) existing.remove();
  const div = document.createElement('div');
  div.className = 'toast-banner';
  div.textContent = msg;
  document.body.appendChild(div);
  toastTimer = setTimeout(() => {
    state.toast = null;
    div.remove();
  }, 2400);
}

/* === SURGICAL MEMO-ISOLATED SLOT PATCHERS === */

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
  const key = `${state.fx.label}|${state.fxBase}|${state.fxTarget}|${state.fxAmount}|${state.fx.rates[state.fxTarget]}`;
  if (memoKeys.fxTopBar === key) return;
  memoKeys.fxTopBar = key;

  const slot = document.getElementById('slot-fx-topbar');
  if (!slot) return;

  const activeIsAmt = document.activeElement && document.activeElement.id === 'fx-topbar-amount';
  const prevConverted = lastFxConverted;
  const nextConverted = convertAmount(state.fxAmount, state.fxBase, state.fxTarget, state.fx.rates);
  lastFxConverted = nextConverted;

  if (activeIsAmt) {
    // Surgical numeric-only update while typing in amount box — zero input flicker!
    const resEl = document.getElementById('fx-converted-num');
    if (resEl) resEl.textContent = formatMoneyShort(nextConverted);
    return;
  }

  slot.innerHTML = renderFxTopBar(state);
  if (animateRollup) {
    const resEl = document.getElementById('fx-converted-num');
    tweenNumber(resEl, prevConverted, nextConverted, {
      duration: 500,
      formatter: formatMoneyShort,
    });
  }
}

function patchSidebar() {
  const key = `${state.activeTab}|${state.compareCodes.length}|${Boolean(deferredInstallPrompt)}|${state.refCode}|${state.startAppParam}`;
  if (memoKeys.sidebar === key) return;
  memoKeys.sidebar = key;

  const slot = document.getElementById('slot-sidebar');
  if (!slot) return;

  const ptPortalUrl = buildExternalPortalUrl('https://amandayan3163-oss.github.io/portuguese-250/', {
    ref: state.refCode,
    startapp: state.startAppParam || 'arara_passport',
  });

  slot.innerHTML = `
    <div class="brand-lockup" data-nav="wall" role="button" tabindex="0">
      <img src="./src/assets/arara/arara_logo_hd.png?v=${ASSET_VER}" alt="Arara Passport 徽章" />
      <div>
        <strong>Arara Passport</strong>
        <span class="brand-badge">护照指数 · 手账版</span>
      </div>
    </div>

    ${NAV_ITEMS.map((item) => {
      const isActive = state.activeTab === item.id;
      const badge =
        item.id === 'compare' && state.compareCodes.length
          ? `<span class="nav-pill">${state.compareCodes.length}</span>`
          : '';
      return `
        <button type="button" class="nav-item ${isActive ? 'active' : ''}" data-nav="${item.id}">
          <span class="nav-ico">${item.icon}</span>
          <span>${item.label}</span>
          ${badge}
        </button>
      `;
    }).join('')}

    <button type="button" class="sidebar-quiz-cta" data-open-quiz="1">
      <span style="font-size:21px;">🧭</span>
      <span>
        4 题测适合我的国家
        <span class="sub">出行 · 税务 · 气候 · 预算</span>
      </span>
    </button>

    ${
      deferredInstallPrompt
        ? `<button type="button" class="btn btn-amber btn-sm" style="width:100%;margin-top:6px;" data-install-pwa="1">📲 安装到桌面 / 手机</button>`
        : ''
    }

    <div class="sidebar-footer">
      <strong>独立数据包 v${esc(state.meta.version)}</strong>
      50 国无边界地图 + 2,500 双边矩阵，独立缓存与命名空间。
      <a class="sidebar-ext-link" href="${esc(ptPortalUrl)}" target="_blank" rel="noopener noreferrer">🦜 访问 Arara 葡语站 ↗</a>
    </div>
  `;
}

function patchMobileNavAndHud() {
  const hud = document.getElementById('slot-mobile-hud');
  const nav = document.getElementById('slot-mobile-nav');
  if (hud) {
    const customW = isCustomWeights(state.weights, state.meta.defaultWeights);
    hud.innerHTML = `
      <div class="mobile-hud-brand" data-nav="wall" role="button" tabindex="0">
        <img src="./src/assets/arara/arara_logo_hd.png?v=${ASSET_VER}" alt="Arara" />
        <span>Arara Passport</span>
      </div>
      <div class="mobile-hud-actions">
        <button type="button" class="pill pill-gold" data-open-quiz="1">🧭 测验</button>
        <button type="button" class="pill ${customW ? 'pill-amber' : 'pill-blue'}" data-open-weights-modal="1">🎚️ ${customW ? '自定义权重' : '权重'}</button>
      </div>
    `;
  }
  if (nav) {
    nav.innerHTML = NAV_ITEMS.map((item) => {
      const isActive = state.activeTab === item.id;
      return `
        <button type="button" class="mb-tab ${isActive ? 'active' : ''}" data-nav="${item.id}">
          <span class="mb-ico">${item.icon}</span>
          <span>${item.short}</span>
          ${item.id === 'compare' && state.compareCodes.length ? `<span class="mb-dot">${state.compareCodes.length}</span>` : ''}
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
    ${
      customW
        ? `<div class="pill pill-amber" style="width:100%;justify-content:center;margin-bottom:8px;">✦ 当前已启用自定义权重</div>`
        : ''
    }
    <div class="weight-preset-row">
      ${state.meta.weightPresets
        .map(
          (p) =>
            `<button type="button" class="wp-btn" data-weight-preset="${esc(p.id)}">${p.emoji} ${esc(p.name)}</button>`
        )
        .join('')}
    </div>
    ${Object.keys(labels)
      .map(
        (k) => `
        <div class="slider-item">
          <div class="slider-row">
            <span>${esc(labels[k].title)}</span>
            <span class="mono" style="color:#0369A1;">${Math.round(norm[k] * 100)}%</span>
          </div>
          <input type="range" min="0" max="60" step="2" value="${state.weights[k]}" data-weight-slider="${k}" aria-label="${esc(labels[k].title)}权重" />
        </div>
      `
      )
      .join('')}
    <div style="font-size:10.5px;font-weight:700;color:#94A3B8;line-height:1.45;margin-top:4px;">
      仅供参考权重，不构成投资、移民或实盘建议。
    </div>
  `;
}

function patchRightRail() {
  const key = `${JSON.stringify(state.weights)}|${state.compareCodes.join(',')}|${state.fx.label}|${state.fxBase}`;
  if (memoKeys.rightRail === key) return;
  memoKeys.rightRail = key;

  const slot = document.getElementById('slot-right-rail');
  if (!slot) return;

  const customW = isCustomWeights(state.weights, state.meta.defaultWeights);
  const rates = state.fx.rates;
  const quickPairs = [
    { label: 'CNY / USD', val: formatFxRate(convertAmount(1, 'CNY', 'USD', rates)) },
    { label: 'CNY / JPY', val: formatFxRate(convertAmount(1, 'CNY', 'JPY', rates)) },
    { label: 'CNY / SGD', val: formatFxRate(convertAmount(1, 'CNY', 'SGD', rates)) },
    { label: 'CNY / EUR', val: formatFxRate(convertAmount(1, 'CNY', 'EUR', rates)) },
    { label: 'CNY / AED', val: formatFxRate(convertAmount(1, 'CNY', 'AED', rates)) },
  ];

  slot.innerHTML = `
    <div class="rail-card">
      <div class="rail-head">
        <h3>🎚️ 实时权重算分</h3>
        <button type="button" class="pill ${customW ? 'pill-amber' : 'pill-slate'}" data-weight-preset="balanced" style="font-size:10.5px;">${customW ? '恢复默认' : '均衡'}</button>
      </div>
      ${renderWeightSlidersHtml()}
    </div>

    <div class="rail-card">
      <div class="rail-head">
        <h3>⚖️ 对比槽 (${state.compareCodes.length}/3)</h3>
        <button type="button" class="pill pill-blue" data-nav="compare" style="font-size:10.5px;">四维对比 →</button>
      </div>
      <div class="compare-dock-pills">
        ${state.compareCodes
          .map((c, idx) => {
            const co = state.countriesMap[c];
            if (!co) return '';
            const locked = idx === 0 && c === 'CN';
            return `
              <span class="dock-pill" style="${locked ? 'background:#EDF9E7;color:#166534;' : ''}">
                ${locked ? '🔒 ' : ''}${esc(co.nameZh)} (${esc(c)})
                ${locked ? '' : `<button type="button" data-remove-compare="${esc(c)}" aria-label="移除 ${esc(co.nameZh)}">×</button>`}
              </span>
            `;
          })
          .join('')}
      </div>
      <button type="button" class="btn btn-primary btn-sm" style="width:100%;" data-nav="compare">打开四维 100 分对比台</button>
    </div>

    <div class="rail-card">
      <div class="rail-head">
        <h3>💱 常用参考汇率</h3>
        <span class="pill pill-amber" style="font-size:10px;">非实盘</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:6px;">
        ${quickPairs
          .map(
            (p) => `
            <div class="fx-row">
              <span style="color:#475569;">${p.label}</span>
              <span class="fx-val">${p.val}</span>
            </div>
          `
          )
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

  if (state.activeTab === 'wall') main.innerHTML = renderWallPage(state);
  else if (state.activeTab === 'compare') main.innerHTML = renderComparePage(state);
  else if (state.activeTab === 'combo') main.innerHTML = renderComboPage(state);
  else if (state.activeTab === 'welcoming') main.innerHTML = renderWelcomingPage(state);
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

/* Isolated sub-patchers inside WallPage (ZERO full-page redraw!) */
function patchWallMapOnly() {
  const mapSlot = document.getElementById('slot-wall-map');
  if (mapSlot) {
    mapSlot.innerHTML = renderWallMapInner(state);
  }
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
  if (gridSlot) {
    gridSlot.innerHTML = renderWallGridInner(state, false);
  }
}

/* Isolated GPU Slide-Over Country Drawer (Zero reload, Zero flash!) */
function patchDrawer() {
  const layer = document.getElementById('slot-drawer');
  const panel = document.getElementById('slot-drawer-panel');
  if (!layer || !panel) return;

  const open = Boolean(state.drawerCountryCode && state.rankedMap[state.drawerCountryCode]);
  const key = open
    ? `${state.drawerCountryCode}|${state.detailSubtab}|${state.detailVisaFilter}|${state.compareCodes.join(',')}|${state.bookmarks.join(',')}|${state.fxBase}|${state.fx.label}`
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
  const key = state.modal ? JSON.stringify(state.modal) + JSON.stringify(state.quizAnswers) + JSON.stringify(state.weights) : 'NONE';
  if (memoKeys.modal === key) return;
  memoKeys.modal = key;

  const slot = document.getElementById('slot-modal');
  if (!slot) return;
  slot.innerHTML = renderActiveModalHtml();
}

function renderActiveModalHtml() {
  if (!state.modal) return '';

  if (state.modal.type === 'money') {
    const c = state.countriesMap[state.modal.code];
    if (!c) return '';
    const mv = c.livingAndMoney.moneyVelocity;
    const score = computeMoneyVelocity(c);
    return `
      <div class="modal-backdrop">
        <div class="modal-sheet">
          <div class="modal-head">
            <h3>💸 ${esc(c.nameZh)} (${esc(c.code)}) · 赚钱速度三因子拆解</h3>
            <button type="button" class="close-x" data-close-modal-btn="1" aria-label="关闭">×</button>
          </div>
          <div style="display:flex;align-items:center;gap:14px;background:#F3FBF4;border:2px solid #BBF7D0;border-radius:18px;padding:12px 14px;margin-bottom:14px;">
            <img src="./src/assets/arara/arara_compare_hd.png?v=${ASSET_VER}" alt="Arara 搞钱评估" width="66" height="66" style="object-fit:contain;" />
            <div>
              <div style="font-size:12px;font-weight:800;color:#15803D;">三因子综合得分（非单一 GDP 口径）</div>
              <div class="mono" style="font-size:28px;font-weight:900;color:#166534;">${score} <span style="font-size:14px;">/ 100</span></div>
            </div>
          </div>
          <div class="card-soft" style="margin-bottom:8px;">
            <strong style="font-size:13px;">① 税后可支配留存：${mv.afterTaxRetention} / 100（权重 38%）</strong>
            <p style="margin:4px 0 0;font-size:12px;font-weight:700;color:#475569;">${esc(c.tax.system)} · 个人所得税边际 ${esc(c.tax.pitTop)}</p>
          </div>
          <div class="card-soft" style="margin-bottom:8px;">
            <strong style="font-size:13px;">② 产业薪资弹性：${mv.industrySalaryElasticity} / 100（权重 34%）</strong>
            <p style="margin:4px 0 0;font-size:12px;font-weight:700;color:#475569;">PPP 人均 $${c.economy.pppPerCapitaUsd.toLocaleString()} · 年增速 ${c.economy.gdpGrowthPct}%</p>
          </div>
          <div class="card-soft" style="margin-bottom:12px;">
            <strong style="font-size:13px;">③ 跨境收款便利度：${mv.crossBorderPaymentEase} / 100（权重 28%）</strong>
            <p style="margin:4px 0 0;font-size:12px;font-weight:700;color:#475569;">多币种账户、国际电汇与跨境结算顺畅度</p>
          </div>
          <div class="synergy-card synergy-green" style="margin-bottom:12px;">${esc(mv.note)}</div>
          <button type="button" class="btn btn-primary" style="width:100%;" data-close-modal-btn="1">明白了</button>
        </div>
      </div>
    `;
  }

  if (state.modal.type === 'weights') {
    return `
      <div class="modal-backdrop">
        <div class="modal-sheet">
          <div class="modal-head">
            <h3>🎚️ 自定义 5 维打分权重</h3>
            <button type="button" class="close-x" data-close-modal-btn="1" aria-label="关闭">×</button>
          </div>
          ${renderWeightSlidersHtml()}
          <button type="button" class="btn btn-primary" style="width:100%;margin-top:10px;" data-close-modal-btn="1">完成并应用权重</button>
        </div>
      </div>
    `;
  }

  if (state.modal.type === 'quiz') {
    const answeredCount = Object.keys(state.quizAnswers || {}).length;
    const isComplete = answeredCount >= QUIZ_QUESTIONS.length;
    const matches = isComplete ? evaluateQuizMatches(state.quizAnswers, state.ranked) : [];
    const recCodes = matches.map((m) => m.country.code);

    return `
      <div class="modal-backdrop">
        <div class="modal-sheet">
          <div class="modal-head">
            <h3>🧭 4 题身份与合法税务场景小测验</h3>
            <button type="button" class="close-x" data-close-modal-btn="1" aria-label="关闭">×</button>
          </div>
          ${
            !isComplete
              ? `
            <p style="margin:0 0 12px;font-size:12.5px;font-weight:700;color:#64748B;">点选下方 4 题偏好，Arara 为你匹配 Top 3 目标国并可一键带入对比台：</p>
            ${QUIZ_QUESTIONS.map((q) => {
              const chosen = state.quizAnswers[q.id];
              return `
                <div style="margin-bottom:12px;">
                  <div style="font-size:13.5px;font-weight:900;margin-bottom:6px;color:#0F172A;">${esc(q.title)}</div>
                  ${q.options
                    .map(
                      (opt) => `
                      <button type="button" class="quiz-opt ${chosen === opt.id ? 'selected' : ''}" data-quiz-pick="${q.id}|${opt.id}">
                        ${esc(opt.label)}
                      </button>
                    `
                    )
                    .join('')}
                </div>
              `;
            }).join('')}
          `
              : `
            <div style="display:flex;align-items:center;gap:12px;background:#EDF9E7;border:2px solid #BBF7D0;border-radius:18px;padding:12px;margin-bottom:12px;">
              <img src="./src/assets/arara/arara_navigator_hd.png?v=${ASSET_VER}" alt="测验结果" width="64" height="64" style="object-fit:contain;" />
              <div>
                <strong style="font-size:15px;color:#166534;">你的 Arara 推荐 Top 3 出炉！</strong>
                <div style="font-size:12px;font-weight:700;color:#15803D;">可直接一键拉入对比台（与默认中国 CN 横评）或生成结果海报。</div>
              </div>
            </div>
            ${matches
              .map(
                (m, idx) => `
                <div class="card-soft" style="margin-bottom:8px;display:flex;align-items:center;justify-content:space-between;gap:10px;">
                  <div>
                    <strong style="font-size:14.5px;">#${idx + 1} ${esc(m.country.nameZh)} (${esc(m.country.code)}) · 契合度 ${m.matchScore}%</strong>
                    <div style="font-size:12px;font-weight:700;color:#64748B;margin-top:2px;">
                      四维 ${m.metrics.compare4D.total}/100 · 流动度 ${m.metrics.mobilityTotal} · 属地税制友好 ${m.metrics.sub.tax}
                    </div>
                  </div>
                  <button type="button" class="btn btn-ghost btn-sm" data-open-drawer="${esc(m.country.code)}">看抽屉</button>
                </div>
              `
              )
              .join('')}
            <div style="display:flex;flex-wrap:wrap;gap:8px;margin-top:12px;">
              <button type="button" class="btn btn-primary btn-sm" style="flex:1;" data-quiz-to-compare="${esc(recCodes.slice(0, 2).join(','))}">⚖️ 与中国 (CN) 同屏对比</button>
              <button type="button" class="btn btn-blue btn-sm" data-quiz-to-poster="${esc(recCodes[0] || 'SG')}">🎨 生成结果分享卡</button>
              <button type="button" class="btn btn-ghost btn-sm" data-quiz-reset="1">重测</button>
            </div>
            <p style="margin:10px 0 0;font-size:11px;font-weight:700;color:#64748B;">${esc(state.meta.disclaimers.general)}</p>
          `
          }
        </div>
      </div>
    `;
  }

  if (state.modal.type === 'lead') {
    const shareUrl = buildShareUrl({
      presetCodes: state.compareCodes,
      mode: 'compare',
      ref: state.refCode,
      startapp: state.startAppParam,
    });
    return `
      <div class="modal-backdrop">
        <div class="modal-sheet">
          <div class="modal-head">
            <h3>🚀 导出我的 Arara 评估清单</h3>
            <button type="button" class="close-x" data-close-modal-btn="1" aria-label="关闭">×</button>
          </div>
          <div class="card-soft mono" style="font-size:12px;line-height:1.65;margin-bottom:12px;word-break:break-all;">
            昵称：${esc(state.userNickname)}<br/>
            渠道码 ref：${esc(state.refCode)}<br/>
            Mini App startapp：${esc(state.startAppParam || '未设置')}<br/>
            对比台组合：${state.compareCodes.join(' vs ')}<br/>
            叠加方案：${state.comboBase} + ${state.comboExtras.join(' + ')}<br/>
            直达链接：${esc(shareUrl)}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button type="button" class="btn btn-primary" style="flex:1;" data-copy-text="【Arara Passport 评估清单】昵称：${esc(state.userNickname)} | ref=${esc(state.refCode)} | 对比：${state.compareCodes.join(' vs ')} | 链接：${esc(shareUrl)}">📋 一键复制清单</button>
            <button type="button" class="btn btn-ghost" data-close-modal-btn="1">关闭</button>
          </div>
        </div>
      </div>
    `;
  }

  return '';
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
  if (!state.countriesMap[code]) return;
  state.drawerCountryCode = code;
  state.detailSubtab = 'visa';
  state.detailVisaFilter = 'ALL';
  updateUrlQuery({
    tab: state.activeTab === 'wall' ? null : state.activeTab,
    country: code.toLowerCase(),
  });
  // Surgical update ONLY: slide open drawer + highlight map selection! Zero full-page redraw!
  patchDrawer();
  if (state.activeTab === 'wall') patchWallMapOnly();
}

function closeCountryDrawer() {
  if (!state.drawerCountryCode) return;
  state.drawerCountryCode = null;
  updateUrlQuery({ tab: state.activeTab === 'wall' ? null : state.activeTab });
  patchDrawer();
  if (state.activeTab === 'wall') patchWallMapOnly();
}

function bindGlobalEvents() {
  // Prevent any accidental form submit or anchor jump reload
  document.addEventListener('submit', (e) => e.preventDefault());

  document.addEventListener('click', async (e) => {
    // Direct backdrop click closes modal
    if (state?.modal && e.target && e.target.classList && e.target.classList.contains('modal-backdrop')) {
      state.modal = null;
      patchModal();
      return;
    }

    const target = e.target.closest(
      '[data-nav], [data-open-drawer], [data-map-select], [data-close-drawer], [data-map-anchor], [data-visa-step], [data-fx-base], [data-fx-swap], [data-set-fx-target], [data-refresh-fx], [data-toggle-compare], [data-remove-compare], [data-wall-cover], [data-wall-region], [data-wall-bloc], [data-reset-wall-filters], [data-detail-subtab], [data-detail-visa-filter], [data-toggle-bookmark], [data-combo-with], [data-poster-country], [data-copy-country-link], [data-toggle-compare-diff], [data-save-current-compare], [data-poster-compare], [data-copy-compare-link], [data-remove-combo-extra], [data-apply-combo-preset], [data-save-current-combo], [data-poster-combo], [data-copy-combo-link], [data-welcome-focus], [data-welcome-region], [data-poster-mode], [data-download-poster], [data-copy-text], [data-load-saved-combo], [data-delete-saved-combo], [data-weight-preset], [data-open-money-modal], [data-open-weights-modal], [data-open-quiz], [data-quiz-pick], [data-quiz-reset], [data-quiz-to-compare], [data-quiz-to-poster], [data-open-lead-modal], [data-close-modal-btn], [data-install-pwa]'
    );
    if (!target) return;

    // Never allow accidental anchor navigation if element is not external link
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
      const nextTab = target.dataset.nav;
      state.drawerCountryCode = null;
      state.activeTab = nextTab;
      updateUrlQuery({ tab: nextTab === 'wall' ? null : nextTab });
      patchSidebar();
      patchMobileNavAndHud();
      patchDrawer();
      patchMainStage();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (target.dataset.openDrawer || target.dataset.mapSelect) {
      const code = target.dataset.openDrawer || target.dataset.mapSelect;
      if (state.modal && state.modal.type === 'quiz') {
        state.modal = null;
        patchModal();
      }
      openCountryDrawer(code);
      return;
    }

    if (target.dataset.mapAnchor) {
      const code = target.dataset.mapAnchor;
      if (state.countriesMap[code]) {
        state.mapAnchorCode = code;
        if (state.activeTab === 'wall') {
          patchMainStage();
        } else {
          state.activeTab = 'wall';
          patchSidebar();
          patchMobileNavAndHud();
          patchMainStage();
        }
        showToast(`无边界地图已切换为「${state.countriesMap[code].nameZh}」护照视角`);
      }
      return;
    }

    // Pure Click-Only Visa Step Bar (ZERO drag, ZERO range, ZERO full-page flash!)
    if (target.dataset.visaStep !== undefined) {
      const stepVal = Number(target.dataset.visaStep);
      state.wallFilter.minMobility = stepVal;
      patchWallVisaAndGridOnly(true);
      return;
    }

    // Top FX Bar Controls
    if (target.dataset.fxBase) {
      const nextBase = target.dataset.fxBase;
      if (nextBase === state.fxTarget) {
        state.fxTarget = state.fxBase;
      }
      state.fxBase = nextBase;
      persistNow();
      patchFxTopBar(true);
      patchRightRail();
      if (state.activeTab === 'compare') patchMainStage();
      if (state.drawerCountryCode && state.detailSubtab === 'fx') patchDrawer();
      return;
    }

    if (target.dataset.fxSwap) {
      if (['CNY', 'USD', 'EUR'].includes(state.fxTarget)) {
        const tmp = state.fxBase;
        state.fxBase = state.fxTarget;
        state.fxTarget = tmp;
      } else {
        // Flip base to USD if target is non-base, or show reverse toast
        const prevTarget = state.fxTarget;
        state.fxTarget = state.fxBase;
        showToast(`当前基准仅支持 CNY/USD/EUR，已切换目标为 ${state.fxTarget}（原 ${prevTarget}）`);
      }
      persistNow();
      patchFxTopBar(true);
      if (state.activeTab === 'compare') patchMainStage();
      return;
    }

    if (target.dataset.setFxTarget) {
      const cur = target.dataset.setFxTarget;
      if (state.fx.rates[cur]) {
        state.fxTarget = cur;
        persistNow();
        patchFxTopBar(true);
        showToast(`置顶换汇目标已设为 ${cur}（参考报价）`);
      }
      return;
    }

    if (target.dataset.refreshFx) {
      showToast('正在刷新参考汇率…');
      const fxResult = await loadFxRates(state.fxFallback, { forceRefresh: true });
      state.fx = fxResult;
      patchFxTopBar(true);
      patchRightRail();
      if (state.activeTab === 'compare') patchMainStage();
      showToast(fxResult.isFallback ? '当前离线：已使用本地静态快照兜底' : '参考汇率已更新并缓存 12 小时');
      return;
    }

    if (target.dataset.toggleCompare) {
      const code = target.dataset.toggleCompare;
      if (state.compareCodes.includes(code)) {
        if (code === 'CN' && state.compareCodes[0] === 'CN') {
          showToast('中国 (CN) 为默认基准槽位 1，可在对比台添加其他 2 国同屏比较');
          return;
        }
        state.compareCodes = state.compareCodes.filter((c) => c !== code);
        showToast(`已从对比台移除 ${state.countriesMap[code]?.nameZh || code}`);
      } else {
        if (state.compareCodes.length >= 3) {
          showToast('对比台最多支持 3 国同屏对比，请先移出一个空位');
          return;
        }
        state.compareCodes = [...state.compareCodes, code];
        showToast(`已加入四维对比台：${state.countriesMap[code]?.nameZh || code} (${state.compareCodes.length}/3)`);
      }
      persistNow();
      patchSidebar();
      patchMobileNavAndHud();
      patchRightRail();
      if (state.activeTab === 'wall') patchWallGridOnlyLight();
      else if (state.activeTab === 'compare') patchMainStage();
      if (state.drawerCountryCode) patchDrawer();
      return;
    }

    if (target.dataset.removeCompare) {
      const code = target.dataset.removeCompare;
      if (code === 'CN' && state.compareCodes[0] === 'CN') return;
      state.compareCodes = state.compareCodes.filter((c) => c !== code);
      persistNow();
      patchSidebar();
      patchMobileNavAndHud();
      patchRightRail();
      if (state.activeTab === 'compare') patchMainStage();
      else if (state.activeTab === 'wall') patchWallGridOnlyLight();
      return;
    }

    if (target.dataset.wallCover) {
      state.wallFilter.cover = target.dataset.wallCover;
      patchMainStage();
      return;
    }
    if (target.dataset.wallRegion) {
      state.wallFilter.region = target.dataset.wallRegion;
      patchMainStage();
      return;
    }
    if (target.dataset.wallBloc) {
      state.wallFilter.bloc = target.dataset.wallBloc;
      patchMainStage();
      return;
    }
    if (target.dataset.resetWallFilters) {
      state.wallFilter = { search: '', cover: 'all', region: 'all', bloc: 'all', minMobility: 0, sort: 'overall' };
      patchMainStage();
      return;
    }

    if (target.dataset.detailSubtab) {
      state.detailSubtab = target.dataset.detailSubtab;
      patchDrawer();
      return;
    }
    if (target.dataset.detailVisaFilter) {
      state.detailVisaFilter = target.dataset.detailVisaFilter;
      patchDrawer();
      return;
    }

    if (target.dataset.toggleBookmark) {
      const code = target.dataset.toggleBookmark;
      if (state.bookmarks.includes(code)) {
        state.bookmarks = state.bookmarks.filter((c) => c !== code);
        showToast('已取消收藏');
      } else {
        state.bookmarks = [code, ...state.bookmarks];
        showToast(`已收藏 ${state.countriesMap[code]?.nameZh || code}`);
      }
      persistNow();
      patchDrawer();
      if (state.activeTab === 'pass') patchMainStage();
      return;
    }

    if (target.dataset.comboWith) {
      const code = target.dataset.comboWith;
      state.comboBase = code;
      state.comboExtras = state.comboExtras.filter((c) => c !== code);
      if (state.comboExtras.length === 0) state.comboExtras = [code === 'SG' ? 'AE' : 'SG'];
      state.drawerCountryCode = null;
      state.activeTab = 'combo';
      persistNow();
      updateUrlQuery({ tab: 'combo' });
      patchSidebar();
      patchMobileNavAndHud();
      patchDrawer();
      patchMainStage();
      return;
    }

    if (target.dataset.posterCountry) {
      state.posterConfig = { mode: 'single', singleCode: target.dataset.posterCountry };
      state.drawerCountryCode = null;
      state.activeTab = 'pass';
      patchSidebar();
      patchMobileNavAndHud();
      patchDrawer();
      patchMainStage();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (target.dataset.copyCountryLink) {
      const link = buildShareUrl({
        country: target.dataset.copyCountryLink,
        ref: state.refCode,
        startapp: state.startAppParam,
      });
      await copyToClipboard(link);
      showToast('已复制国家直达链接（含 ref 参数）');
      return;
    }

    if (target.dataset.toggleCompareDiff) {
      state.compareFilter.diffOnly = !state.compareFilter.diffOnly;
      patchMainStage();
      return;
    }

    if (target.dataset.saveCurrentCompare) {
      const names = state.compareCodes.map((c) => state.countriesMap[c]?.nameZh || c).join(' vs ');
      const entry = {
        id: `cmp_${Date.now()}`,
        title: `四维对比：${names}`,
        type: 'compare',
        codes: [...state.compareCodes],
        createdAt: new Date().toISOString().slice(0, 10),
      };
      state.savedCombos = [entry, ...state.savedCombos].slice(0, 12);
      persistNow();
      showToast('已保存到「档案与海报」');
      return;
    }

    if (target.dataset.posterCompare) {
      state.posterConfig.mode = 'compare';
      state.activeTab = 'pass';
      patchSidebar();
      patchMobileNavAndHud();
      patchMainStage();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (target.dataset.copyCompareLink) {
      const link = buildShareUrl({
        presetCodes: state.compareCodes,
        mode: 'compare',
        ref: state.refCode,
        startapp: state.startAppParam,
      });
      await copyToClipboard(link);
      showToast('已复制四维对比台直达链接 ✓');
      return;
    }

    if (target.dataset.removeComboExtra) {
      state.comboExtras = state.comboExtras.filter((c) => c !== target.dataset.removeComboExtra);
      persistNow();
      patchMainStage();
      return;
    }

    if (target.dataset.applyComboPreset) {
      const [base, exStr] = target.dataset.applyComboPreset.split('|');
      state.comboBase = base;
      state.comboExtras = (exStr || '').split(',').filter((c) => c && c !== base && state.countriesMap[c]);
      persistNow();
      patchMainStage();
      return;
    }

    if (target.dataset.saveCurrentCombo) {
      const all = [state.comboBase, ...state.comboExtras];
      const names = all.map((c) => state.countriesMap[c]?.nameZh || c).join(' + ');
      const entry = {
        id: `combo_${Date.now()}`,
        title: `叠加方案：${names}`,
        type: 'combo',
        base: state.comboBase,
        codes: all,
        createdAt: new Date().toISOString().slice(0, 10),
      };
      state.savedCombos = [entry, ...state.savedCombos].slice(0, 12);
      persistNow();
      showToast('叠加方案已存入档案');
      return;
    }

    if (target.dataset.posterCombo) {
      state.posterConfig.mode = 'combo';
      state.activeTab = 'pass';
      patchSidebar();
      patchMobileNavAndHud();
      patchMainStage();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }

    if (target.dataset.copyComboLink) {
      const link = buildShareUrl({
        presetCodes: [state.comboBase, ...state.comboExtras],
        mode: 'combo',
        ref: state.refCode,
        startapp: state.startAppParam,
      });
      await copyToClipboard(link);
      showToast('已复制叠加模拟链接 ✓');
      return;
    }

    if (target.dataset.welcomeFocus) {
      state.welcomingFocusCode = target.dataset.welcomeFocus;
      patchMainStage();
      return;
    }
    if (target.dataset.welcomeRegion) {
      state.welcomingRegion = target.dataset.welcomeRegion;
      patchMainStage();
      return;
    }

    if (target.dataset.posterMode) {
      state.posterConfig.mode = target.dataset.posterMode;
      patchMainStage();
      return;
    }

    if (target.dataset.downloadPoster) {
      const canvas = document.getElementById('arara-poster-canvas');
      if (canvas) {
        const a = document.createElement('a');
        const slug =
          state.posterConfig.mode === 'single'
            ? state.posterConfig.singleCode
            : state.posterConfig.mode === 'compare'
            ? state.compareCodes.join('-vs-')
            : [state.comboBase, ...state.comboExtras].join('-plus-');
        a.download = `arara-passport-${slug.toLowerCase()}.png`;
        a.href = canvas.toDataURL('image/png');
        a.click();
        showToast('高清 900×1350 手账雷达海报已下载 🎉');
      }
      return;
    }

    if (target.dataset.copyText) {
      await copyToClipboard(target.dataset.copyText);
      showToast('已复制到剪贴板 ✓');
      return;
    }

    if (target.dataset.loadSavedCombo) {
      const found = state.savedCombos.find((x) => x.id === target.dataset.loadSavedCombo);
      if (found) {
        if (found.type === 'combo') {
          state.comboBase = found.base || found.codes[0];
          state.comboExtras = found.codes.slice(1, 3);
          state.activeTab = 'combo';
        } else {
          state.compareCodes = found.codes.slice(0, 3);
          state.activeTab = 'compare';
        }
        persistNow();
        patchSidebar();
        patchMobileNavAndHud();
        patchRightRail();
        patchMainStage();
      }
      return;
    }

    if (target.dataset.deleteSavedCombo) {
      state.savedCombos = state.savedCombos.filter((x) => x.id !== target.dataset.deleteSavedCombo);
      persistNow();
      patchMainStage();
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
        if (state.activeTab === 'wall') patchWallVisaAndGridOnly(false);
        else patchMainStage();
        showToast(`已切换「${p.name}」权重`);
      }
      return;
    }

    if (target.dataset.openMoneyModal) {
      state.modal = { type: 'money', code: target.dataset.openMoneyModal };
      patchModal();
      return;
    }
    if (target.dataset.openWeightsModal) {
      state.modal = { type: 'weights' };
      patchModal();
      return;
    }
    if (target.dataset.openQuiz) {
      state.modal = { type: 'quiz' };
      patchModal();
      return;
    }
    if (target.dataset.quizPick) {
      const [qid, oid] = target.dataset.quizPick.split('|');
      state.quizAnswers = { ...state.quizAnswers, [qid]: oid };
      patchModal();
      return;
    }
    if (target.dataset.quizReset) {
      state.quizAnswers = {};
      patchModal();
      return;
    }
    if (target.dataset.quizToCompare) {
      const rec = target.dataset.quizToCompare.split(',').filter((c) => c && c !== 'CN' && state.countriesMap[c]).slice(0, 2);
      state.compareCodes = ['CN', ...rec];
      state.modal = null;
      state.activeTab = 'compare';
      persistNow();
      patchModal();
      patchSidebar();
      patchMobileNavAndHud();
      patchRightRail();
      patchMainStage();
      window.scrollTo({ top: 0, behavior: 'smooth' });
      return;
    }
    if (target.dataset.quizToPoster) {
      state.posterConfig = { mode: 'single', singleCode: target.dataset.quizToPoster };
      state.modal = null;
      state.activeTab = 'pass';
      patchModal();
      patchSidebar();
      patchMobileNavAndHud();
      patchMainStage();
      return;
    }
    if (target.dataset.openLeadModal) {
      state.modal = { type: 'lead' };
      patchModal();
      return;
    }
    if (target.dataset.installPwa && deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      patchSidebar();
    }
  });

  document.addEventListener('input', (e) => {
    const el = e.target;
    if (el.id === 'fx-topbar-amount') {
      state.fxAmount = Math.max(0, Number(el.value) || 0);
      persistNow();
      patchFxTopBar(false);
      return;
    }
    if (el.id === 'wall-search-input') {
      state.wallFilter.search = el.value;
      patchWallVisaAndGridOnly(false);
      return;
    }
    if (el.id === 'compare-dest-search') {
      state.compareFilter.search = el.value;
      patchMainStage();
      return;
    }
    if (el.id === 'poster-nickname') {
      state.userNickname = el.value;
      persistNow();
      const canvas = document.getElementById('arara-poster-canvas');
      if (canvas) renderPosterToCanvas(canvas, state);
      return;
    }
    if (el.id === 'poster-ref') {
      state.refCode = el.value.replace(/[^a-zA-Z0-9_-]/g, '');
      persistNow();
      const canvas = document.getElementById('arara-poster-canvas');
      if (canvas) renderPosterToCanvas(canvas, state);
      return;
    }
    if (el.id === 'poster-startapp') {
      state.startAppParam = el.value.replace(/[^a-zA-Z0-9_-]/g, '');
      persistNow();
      const canvas = document.getElementById('arara-poster-canvas');
      if (canvas) renderPosterToCanvas(canvas, state);
      return;
    }
    if (el.dataset.weightSlider) {
      state.weights[el.dataset.weightSlider] = Number(el.value);
      recomputeRankings();
      persistNow();
      patchRightRail();
      patchMobileNavAndHud();
      if (state.activeTab === 'wall') patchWallVisaAndGridOnly(false);
      else if (state.activeTab === 'compare' || state.activeTab === 'combo') patchMainStage();
      if (state.modal && state.modal.type === 'weights') patchModal();
    }
  });

  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.id === 'fx-topbar-target' && el.value) {
      state.fxTarget = el.value;
      persistNow();
      patchFxTopBar(true);
      return;
    }
    if (el.id === 'wall-map-anchor-select' && el.value) {
      state.mapAnchorCode = el.value;
      patchWallMapOnly();
      return;
    }
    if (el.id === 'wall-sort-select') {
      state.wallFilter.sort = el.value;
      patchWallVisaAndGridOnly(false);
      return;
    }
    if (el.dataset.compareSlotAdd !== undefined && el.value) {
      if (!state.compareCodes.includes(el.value) && state.compareCodes.length < 3) {
        state.compareCodes = [...state.compareCodes, el.value];
        persistNow();
        patchSidebar();
        patchMobileNavAndHud();
        patchRightRail();
        patchMainStage();
      }
      return;
    }
    if (el.id === 'compare-region-select') {
      state.compareFilter.region = el.value;
      patchMainStage();
      return;
    }
    if (el.id === 'combo-base-select') {
      state.comboBase = el.value;
      state.comboExtras = state.comboExtras.filter((c) => c !== el.value);
      persistNow();
      patchMainStage();
      return;
    }
    if (el.id === 'combo-add-extra' && el.value) {
      if (!state.comboExtras.includes(el.value) && el.value !== state.comboBase && state.comboExtras.length < 2) {
        state.comboExtras = [...state.comboExtras, el.value];
        persistNow();
        patchMainStage();
      }
      return;
    }
    if (el.id === 'poster-single-select') {
      state.posterConfig.singleCode = el.value;
      patchMainStage();
    }
  });

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape') {
      if (state?.modal) {
        state.modal = null;
        patchModal();
      } else if (state?.drawerCountryCode) {
        closeCountryDrawer();
      }
    }
  });
}

function patchWallGridOnlyLight() {
  const gridSlot = document.getElementById('slot-wall-grid');
  if (gridSlot) gridSlot.innerHTML = renderWallGridInner(state, false);
}

async function copyToClipboard(text) {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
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
    // Non-forcing registration: never triggers page reload/flash
    navigator.serviceWorker.register(`./sw.js?v=${ASSET_VER}`).catch(() => {});
  }
}

bootstrap();
