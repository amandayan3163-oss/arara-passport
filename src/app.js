/**
 * Arara Passport Index — Main App Controller
 * Zero-build ES Module SPA + Offline Static Data + 12h FX Cache + Deep-Link Routing
 */

import { esc } from './components/PassportBook.js';
import { renderPosterToCanvas } from './components/PosterCanvas.js';
import { rankAllCountries, normalizeWeights, computeMoneyVelocity } from './engine/scoring.js';
import { loadFxRates, formatFxRate } from './services/fx.js';
import {
  loadPersistedState,
  savePersistedState,
  parseInitialUrlParams,
  buildShareUrl,
} from './services/storage.js';
import { renderWallPage } from './pages/WallPage.js';
import { renderCountryDetailPage } from './pages/CountryDetailPage.js';
import { renderComparePage } from './pages/ComparePage.js';
import { renderComboPage } from './pages/ComboPage.js';
import { renderWelcomingPage } from './pages/WelcomingPage.js';
import { renderPassPage } from './pages/PassPage.js';

const NAV_ITEMS = [
  { id: 'wall', icon: '🛂', label: '护照墙', short: '护照墙' },
  { id: 'compare', icon: '⚖️', label: '对比矩阵', short: '对比台' },
  { id: 'combo', icon: '🧪', label: '叠加模拟', short: '叠加' },
  { id: 'welcoming', icon: '🌍', label: '迎客开放', short: '迎客榜' },
  { id: 'pass', icon: '🎨', label: '档案海报', short: '海报 Pass' },
];

let state = null;
let toastTimer = null;
let deferredInstallPrompt = null;

async function bootstrap() {
  try {
    const [countries, visaMatrix, meta, fxFallback] = await Promise.all([
      fetch('./src/data/countries.json').then((r) => r.json()),
      fetch('./src/data/visa_matrix.json').then((r) => r.json()),
      fetch('./src/data/scores_meta.json').then((r) => r.json()),
      fetch('./src/data/fx_fallback.json').then((r) => r.json()),
    ]);

    const countriesMap = {};
    countries.forEach((c) => {
      countriesMap[c.code] = c;
    });
    const validSet = new Set(Object.keys(countriesMap));

    const persisted = loadPersistedState(meta.defaultWeights);
    const urlParams = parseInitialUrlParams(validSet);

    let activeTab = urlParams.tab || 'wall';
    let selectedCountryCode = urlParams.country || null;
    let compareCodes = persisted.compareCodes;
    let comboBase = persisted.comboBase;
    let comboExtras = persisted.comboExtras;

    if (urlParams.presetCodes) {
      if (urlParams.presetMode === 'combo') {
        comboBase = urlParams.presetCodes[0];
        comboExtras = urlParams.presetCodes.slice(1, 3);
        activeTab = 'combo';
        selectedCountryCode = null;
      } else {
        compareCodes = urlParams.presetCodes.slice(0, 4);
        activeTab = 'compare';
        selectedCountryCode = null;
      }
    }

    state = {
      countries,
      countriesMap,
      visaMatrix,
      meta,
      fxFallback,
      fx: {
        rates: { ...fxFallback.rates },
        status: 'fallback',
        label: `Cached · 快照 ${fxFallback.snapshotDate}`,
        source: fxFallback.source,
      },
      activeTab,
      selectedCountryCode,
      detailSubtab: 'visa',
      detailVisaFilter: 'ALL',
      fxCalcUsd: 1000,
      weights: persisted.weights,
      compareCodes,
      compareFilter: { search: '', region: 'all', diffOnly: false },
      comboBase,
      comboExtras,
      welcomingFocusCode: urlParams.country || 'BR',
      welcomingRegion: 'all',
      bookmarks: persisted.bookmarks,
      savedCombos: persisted.savedCombos,
      userNickname: persisted.userNickname,
      refCode: urlParams.ref || persisted.refCode || 'arara_vip',
      posterConfig: {
        mode: urlParams.presetMode === 'combo' ? 'combo' : urlParams.presetCodes ? 'compare' : 'single',
        singleCode: urlParams.country || 'BR',
      },
      wallFilter: {
        search: '',
        cover: 'all',
        region: 'all',
        bloc: 'all',
        minMobility: 0,
        sort: 'overall',
      },
      modal: null,
      toast: null,
      ranked: [],
      rankedMap: {},
    };

    recomputeRankings();
    render();
    bindGlobalEvents();
    registerPwaHooks();

    // Non-blocking incremental FX load (12h cache + live fetch + fallback)
    loadFxRates(fxFallback).then((fxResult) => {
      state.fx = fxResult;
      render();
    });
  } catch (err) {
    document.getElementById('app').innerHTML = `
      <div class="boot-splash">
        <div class="boot-title" style="color:#B45309;">数据包加载失败</div>
        <div class="boot-sub">${esc(err.message || err)}</div>
        <div class="boot-sub">请通过本地 HTTP 服务器访问（如运行 scripts/serve.ps1），不要使用 file:// 直接双击。</div>
      </div>
    `;
  }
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
    bookmarks: state.bookmarks,
    savedCombos: state.savedCombos,
    userNickname: state.userNickname,
    refCode: state.refCode,
  });
}

function showToast(msg) {
  state.toast = msg;
  if (toastTimer) clearTimeout(toastTimer);
  renderToastOnly();
  toastTimer = setTimeout(() => {
    state.toast = null;
    renderToastOnly();
  }, 2500);
}

function renderToastOnly() {
  const existing = document.querySelector('.toast-banner');
  if (existing) existing.remove();
  if (state.toast) {
    const div = document.createElement('div');
    div.className = 'toast-banner';
    div.textContent = state.toast;
    document.body.appendChild(div);
  }
}

function renderWeightSlidersHtml() {
  const norm = normalizeWeights(state.weights);
  const labels = state.meta.weightLabels;
  return `
    <div class="weight-preset-row">
      ${state.meta.weightPresets
        .map(
          (p) =>
            `<button class="wp-btn" data-weight-preset="${esc(p.id)}">${p.emoji} ${esc(p.name)}</button>`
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
  `;
}

function renderRightRail() {
  const rates = state.fx.rates;
  const fxPairs = [
    { label: 'USD / BRL', val: formatFxRate(rates.BRL) },
    { label: 'USD / CNY', val: formatFxRate(rates.CNY) },
    { label: 'CNY / BRL', val: formatFxRate(rates.BRL / rates.CNY) },
    { label: 'USD / EUR', val: formatFxRate(rates.EUR) },
    { label: 'USD / AED', val: formatFxRate(rates.AED) },
    { label: 'USD / JPY', val: formatFxRate(rates.JPY) },
  ];

  return `
    <aside class="widget-rail" aria-label="快捷控制台">
      <div class="rail-card">
        <div class="rail-head">
          <h3>🎚️ 实时权重算分</h3>
          <button class="pill pill-slate" data-weight-preset="balanced" style="font-size:10.5px;">重置</button>
        </div>
        ${renderWeightSlidersHtml()}
      </div>

      <div class="rail-card">
        <div class="rail-head">
          <h3>⚖️ 对比槽 (${state.compareCodes.length}/4)</h3>
          <button class="pill pill-blue" data-nav="compare" style="font-size:10.5px;">去对比 →</button>
        </div>
        <div class="compare-dock-pills">
          ${
            state.compareCodes.length
              ? state.compareCodes
                  .map((c) => {
                    const co = state.countriesMap[c];
                    if (!co) return '';
                    return `
                      <span class="dock-pill">
                        ${esc(co.flag)} ${esc(co.nameZh)}
                        <button data-remove-compare="${esc(c)}" aria-label="移除 ${esc(co.nameZh)}">×</button>
                      </span>
                    `;
                  })
                  .join('')
              : `<span style="font-size:12px;font-weight:700;color:#64748B;">点击护照卡「+ 对比」加入</span>`
          }
        </div>
        <button class="btn btn-primary btn-sm" style="width:100%;" data-nav="compare">打开多国差异矩阵</button>
      </div>

      <div class="rail-card">
        <div class="rail-head">
          <h3>💱 汇率看板</h3>
          <button class="pill ${state.fx.status === 'live' ? 'pill-green' : 'pill-amber'} mono" style="font-size:10px;" data-refresh-fx="1" title="点击刷新汇率">
            ↻ ${esc(state.fx.label)}
          </button>
        </div>
        <div class="fx-ticker-list">
          ${fxPairs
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
    </aside>
  `;
}

function renderActiveModal() {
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
            <button class="close-x" data-close-modal-btn="1" aria-label="关闭">×</button>
          </div>
          <div style="display:flex;align-items:center;gap:14px;background:#F3FBF4;border:2px solid #BBF7D0;border-radius:18px;padding:12px 14px;margin-bottom:14px;">
            <img src="./src/assets/arara/parrot_cash.png" alt="Arara 搞钱鹦鹉" width="66" height="66" style="object-fit:contain;" />
            <div>
              <div style="font-size:12px;font-weight:800;color:#15803D;">综合赚钱速度得分（非单一 GDP 口径）</div>
              <div class="mono" style="font-size:30px;font-weight:900;color:#166534;">${score} <span style="font-size:14px;">/ 100</span></div>
            </div>
          </div>

          <div class="card-soft" style="margin-bottom:10px;">
            <strong style="font-size:13.5px;">① 税后可支配留存：${mv.afterTaxRetention} / 100（权重 38%）</strong>
            <p style="margin:4px 0 0;font-size:12.5px;font-weight:700;color:#475569;">衡量边际个税、社保、资本利得与合法税制效率（${esc(c.tax.system)} · 最高个税 ${esc(c.tax.pitTop)}）对实得收入的留存能力。</p>
          </div>
          <div class="card-soft" style="margin-bottom:10px;">
            <strong style="font-size:13.5px;">② 产业薪资弹性：${mv.industrySalaryElasticity} / 100（权重 34%）</strong>
            <p style="margin:4px 0 0;font-size:12.5px;font-weight:700;color:#475569;">衡量高附加值产业（AI/金融/出海/新能源）天花板与成长弹性（人均 PPP $${c.economy.pppPerCapitaUsd.toLocaleString()} · 增速 ${c.economy.gdpGrowthPct}%）。</p>
          </div>
          <div class="card-soft" style="margin-bottom:12px;">
            <strong style="font-size:13.5px;">③ 跨境收款便利度：${mv.crossBorderPaymentEase} / 100（权重 28%）</strong>
            <p style="margin:4px 0 0;font-size:12.5px;font-weight:700;color:#475569;">衡量 Stripe / 国际电汇 / 多币种银行账户与资本自由结汇的实操顺畅度。</p>
          </div>

          <div class="synergy-card synergy-green" style="margin-bottom:12px;">
            <strong>Arara 实战点评：</strong>${esc(mv.note)}
          </div>
          <button class="btn btn-primary" style="width:100%;" data-close-modal-btn="1">明白了</button>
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
            <button class="close-x" data-close-modal-btn="1" aria-label="关闭">×</button>
          </div>
          <p style="margin:0 0 12px;font-size:12.5px;font-weight:700;color:#64748B;">拖动滑块或点选预设，全站 48 国综合分与排行榜立即重算：</p>
          ${renderWeightSlidersHtml()}
          <button class="btn btn-primary" style="width:100%;margin-top:8px;" data-close-modal-btn="1">完成并查看榜单</button>
        </div>
      </div>
    `;
  }

  if (state.modal.type === 'lead') {
    const shareUrl = buildShareUrl({
      presetCodes: state.compareCodes.length >= 2 ? state.compareCodes : ['BR', 'AE'],
      mode: 'compare',
      ref: state.refCode,
    });
    return `
      <div class="modal-backdrop">
        <div class="modal-sheet">
          <div class="modal-head">
            <h3>🚀 导出我的身份评估清单</h3>
            <button class="close-x" data-close-modal-btn="1" aria-label="关闭">×</button>
          </div>
          <p style="margin:0 0 10px;font-size:13px;font-weight:700;color:#475569;line-height:1.55;">
            已汇总你的当前偏好权重、收藏国家（${state.bookmarks.join('、') || '无'}）及对比/叠加组合，并附带渠道参数 <code class="mono">ref=${esc(state.refCode)}</code>：
          </p>
          <div class="card-soft mono" style="font-size:12px;line-height:1.6;margin-bottom:12px;word-break:break-all;">
            昵称：${esc(state.userNickname)}<br/>
            渠道码：${esc(state.refCode)}<br/>
            当前对比：${state.compareCodes.join(' vs ')}<br/>
            当前叠加：${state.comboBase} + ${state.comboExtras.join(' + ')}<br/>
            专属回显链接：${esc(shareUrl)}
          </div>
          <div style="display:flex;gap:8px;flex-wrap:wrap;">
            <button class="btn btn-primary" style="flex:1;" data-copy-text="【Arara Passport 评估清单】昵称：${esc(state.userNickname)} | 渠道：${esc(state.refCode)} | 对比：${state.compareCodes.join(' vs ')} | 叠加：${state.comboBase}+${state.comboExtras.join('+')} | 链接：${esc(shareUrl)}">📋 一键复制评估清单</button>
            <button class="btn btn-ghost" data-close-modal-btn="1">关闭</button>
          </div>
        </div>
      </div>
    `;
  }

  return '';
}

function render() {
  const app = document.getElementById('app');
  if (!app || !state) return;

  // Preserve active search input focus/cursor if user is typing
  const activeEl = document.activeElement;
  const activeId = activeEl && activeEl.id ? activeEl.id : null;
  const selStart = activeEl && typeof activeEl.selectionStart === 'number' ? activeEl.selectionStart : null;

  let mainHtml = '';
  if (state.selectedCountryCode) {
    mainHtml = renderCountryDetailPage(state);
  } else if (state.activeTab === 'wall') {
    mainHtml = renderWallPage(state);
  } else if (state.activeTab === 'compare') {
    mainHtml = renderComparePage(state);
  } else if (state.activeTab === 'combo') {
    mainHtml = renderComboPage(state);
  } else if (state.activeTab === 'welcoming') {
    mainHtml = renderWelcomingPage(state);
  } else {
    mainHtml = renderPassPage(state);
  }

  app.innerHTML = `
    <header class="mobile-hud">
      <div class="mobile-hud-brand" data-nav="wall" role="button" tabindex="0">
        <img src="./src/assets/arara/arara_logo_head.png" alt="Arara" />
        <span>Arara Passport</span>
      </div>
      <div class="mobile-hud-actions">
        <button class="pill pill-amber" data-open-weights-modal="1">🎚️ 权重</button>
        <button class="pill ${state.fx.status === 'live' ? 'pill-green' : 'pill-slate'} mono" data-refresh-fx="1" style="font-size:10.5px;">
          ${state.fx.status === 'live' ? 'FX Live' : 'FX Cached'}
        </button>
      </div>
    </header>

    <div class="app-shell">
      <aside class="sidebar" aria-label="主导航">
        <div class="brand-lockup" data-nav="wall" role="button" tabindex="0">
          <img src="./src/assets/arara/arara_logo_head.png" alt="Arara 标志" />
          <div>
            <strong>Arara Passport</strong>
            <span class="brand-badge">护照指数 · 卡通版</span>
          </div>
        </div>

        ${NAV_ITEMS.map((item) => {
          const isActive = !state.selectedCountryCode && state.activeTab === item.id;
          const badge =
            item.id === 'compare' && state.compareCodes.length
              ? `<span class="nav-pill">${state.compareCodes.length}</span>`
              : '';
          return `
            <button class="nav-item ${isActive ? 'active' : ''}" data-nav="${item.id}">
              <span class="nav-ico">${item.icon}</span>
              <span>${item.label}</span>
              ${badge}
            </button>
          `;
        }).join('')}

        <button class="sidebar-brazil-cta" data-open-country="BR">
          <span class="iso-mini-badge" style="background:#163A70;">BR</span>
          <span>
            巴西旗舰样本
            <span class="sub">免签169 · 城市/税制/搞钱</span>
          </span>
        </button>

        ${
          deferredInstallPrompt
            ? `<button class="btn btn-amber btn-sm" style="width:100%;margin-top:6px;" data-install-pwa="1">📲 安装到桌面 / 手机</button>`
            : ''
        }

        <div class="sidebar-footer">
          <strong>离线数据包 v${esc(state.meta.version)}</strong>
          48 核心国精确双边矩阵 + 198 全球流动度基准，断网仍可查算与导出海报。
        </div>
      </aside>

      <main class="main-stage">
        ${mainHtml}
      </main>

      ${renderRightRail()}
    </div>

    <nav class="mobile-bottom-nav" aria-label="底部导航">
      ${NAV_ITEMS.map((item) => {
        const isActive = !state.selectedCountryCode && state.activeTab === item.id;
        return `
          <button class="mb-tab ${isActive ? 'active' : ''}" data-nav="${item.id}">
            <span class="mb-ico">${item.icon}</span>
            <span>${item.short}</span>
            ${item.id === 'compare' && state.compareCodes.length ? `<span class="mb-dot">${state.compareCodes.length}</span>` : ''}
          </button>
        `;
      }).join('')}
    </nav>

    ${renderActiveModal()}
  `;

  // Re-focus text input if user was typing
  if (activeId) {
    const nextEl = document.getElementById(activeId);
    if (nextEl && (nextEl.tagName === 'INPUT' || nextEl.tagName === 'TEXTAREA')) {
      nextEl.focus();
      if (selStart !== null && nextEl.setSelectionRange) {
        try {
          nextEl.setSelectionRange(selStart, selStart);
        } catch {
          // Ignore number inputs
        }
      }
    }
  }

  // Render live Canvas poster when on Pass page
  if (!state.selectedCountryCode && state.activeTab === 'pass') {
    const canvas = document.getElementById('arara-poster-canvas');
    if (canvas) {
      renderPosterToCanvas(canvas, state);
    }
  }

  renderToastOnly();
}

function updateUrlQuery(paramsObj) {
  try {
    const url = new URL(window.location.href);
    url.search = '';
    Object.entries(paramsObj).forEach(([k, v]) => {
      if (v) url.searchParams.set(k, v);
    });
    if (state.refCode) url.searchParams.set('ref', state.refCode);
    window.history.replaceState({}, '', url.toString());
  } catch {
    // Ignore history API errors in restricted contexts
  }
}

function bindGlobalEvents() {
  document.addEventListener('click', async (e) => {
    // Direct backdrop click dismisses open modal
    if (state?.modal && e.target && e.target.classList && e.target.classList.contains('modal-backdrop')) {
      state.modal = null;
      render();
      return;
    }

    const target = e.target.closest('[data-nav], [data-open-country], [data-close-country], [data-toggle-compare], [data-remove-compare], [data-wall-cover], [data-wall-region], [data-wall-bloc], [data-reset-wall-filters], [data-detail-subtab], [data-detail-visa-filter], [data-toggle-bookmark], [data-combo-with], [data-poster-country], [data-copy-country-link], [data-refresh-fx], [data-apply-compare-preset], [data-toggle-compare-diff], [data-save-current-compare], [data-poster-compare], [data-copy-compare-link], [data-remove-combo-extra], [data-apply-combo-preset], [data-save-current-combo], [data-poster-combo], [data-copy-combo-link], [data-welcome-focus], [data-welcome-region], [data-poster-mode], [data-download-poster], [data-copy-text], [data-load-saved-combo], [data-delete-saved-combo], [data-weight-preset], [data-open-money-modal], [data-open-weights-modal], [data-open-lead-modal], [data-close-modal-btn], [data-install-pwa]');
    if (!target) return;

    if (target.dataset.closeModalBtn) {
      state.modal = null;
      render();
      return;
    }

    if (target.dataset.nav) {
      state.activeTab = target.dataset.nav;
      state.selectedCountryCode = null;
      updateUrlQuery({ tab: state.activeTab === 'wall' ? null : state.activeTab });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      render();
      return;
    }

    if (target.dataset.openCountry) {
      const code = target.dataset.openCountry;
      if (state.countriesMap[code]) {
        state.selectedCountryCode = code;
        state.detailSubtab = 'visa';
        state.detailVisaFilter = 'ALL';
        updateUrlQuery({ country: code.toLowerCase() });
        window.scrollTo({ top: 0, behavior: 'smooth' });
        render();
      }
      return;
    }

    if (target.dataset.closeCountry) {
      state.selectedCountryCode = null;
      updateUrlQuery({ tab: state.activeTab === 'wall' ? null : state.activeTab });
      render();
      return;
    }

    if (target.dataset.toggleCompare) {
      const code = target.dataset.toggleCompare;
      if (state.compareCodes.includes(code)) {
        state.compareCodes = state.compareCodes.filter((c) => c !== code);
        showToast(`已从对比台移除 ${state.countriesMap[code]?.nameZh || code}`);
      } else {
        if (state.compareCodes.length >= 4) {
          showToast('对比台最多支持 4 国并排对比，请先移除一个');
          return;
        }
        state.compareCodes = [...state.compareCodes, code];
        showToast(`已将 ${state.countriesMap[code]?.nameZh || code} 加入对比台 (${state.compareCodes.length}/4)`);
      }
      persistNow();
      render();
      return;
    }

    if (target.dataset.removeCompare) {
      const code = target.dataset.removeCompare;
      state.compareCodes = state.compareCodes.filter((c) => c !== code);
      persistNow();
      render();
      return;
    }

    if (target.dataset.wallCover) {
      state.wallFilter.cover = target.dataset.wallCover;
      render();
      return;
    }
    if (target.dataset.wallRegion) {
      state.wallFilter.region = target.dataset.wallRegion;
      render();
      return;
    }
    if (target.dataset.wallBloc) {
      state.wallFilter.bloc = target.dataset.wallBloc;
      render();
      return;
    }
    if (target.dataset.resetWallFilters) {
      state.wallFilter = { search: '', cover: 'all', region: 'all', bloc: 'all', minMobility: 0, sort: 'overall' };
      render();
      return;
    }

    if (target.dataset.detailSubtab) {
      state.detailSubtab = target.dataset.detailSubtab;
      render();
      return;
    }
    if (target.dataset.detailVisaFilter) {
      state.detailVisaFilter = target.dataset.detailVisaFilter;
      render();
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
      render();
      return;
    }

    if (target.dataset.comboWith) {
      const code = target.dataset.comboWith;
      state.comboBase = code;
      state.comboExtras = state.comboExtras.filter((c) => c !== code);
      if (state.comboExtras.length === 0) {
        state.comboExtras = [code === 'PT' ? 'BR' : 'PT'];
      }
      state.selectedCountryCode = null;
      state.activeTab = 'combo';
      persistNow();
      updateUrlQuery({ tab: 'combo' });
      render();
      return;
    }

    if (target.dataset.posterCountry) {
      state.posterConfig = { mode: 'single', singleCode: target.dataset.posterCountry };
      state.selectedCountryCode = null;
      state.activeTab = 'pass';
      window.scrollTo({ top: 0, behavior: 'smooth' });
      render();
      return;
    }

    if (target.dataset.copyCountryLink) {
      const link = buildShareUrl({ country: target.dataset.copyCountryLink, ref: state.refCode });
      await copyToClipboard(link);
      showToast('已复制该国直达链接（含 ref 参数）');
      return;
    }

    if (target.dataset.refreshFx) {
      showToast('正在尝试刷新实时汇率…');
      const fxResult = await loadFxRates(state.fxFallback, { forceRefresh: true });
      state.fx = fxResult;
      render();
      showToast(fxResult.status === 'live' ? '实时汇率已更新并缓存 12 小时' : '离线模式：已使用内置快照兜底');
      return;
    }

    if (target.dataset.applyComparePreset) {
      const codes = target.dataset.applyComparePreset.split(',').filter((c) => state.countriesMap[c]).slice(0, 4);
      state.compareCodes = codes;
      state.selectedCountryCode = null;
      state.activeTab = 'compare';
      persistNow();
      updateUrlQuery({ tab: 'compare', preset: codes.map((c) => c.toLowerCase()).join('-vs-') });
      window.scrollTo({ top: 0, behavior: 'smooth' });
      render();
      return;
    }

    if (target.dataset.toggleCompareDiff) {
      state.compareFilter.diffOnly = !state.compareFilter.diffOnly;
      render();
      return;
    }

    if (target.dataset.saveCurrentCompare) {
      const names = state.compareCodes.map((c) => state.countriesMap[c]?.nameZh || c).join(' vs ');
      const entry = {
        id: `cmp_${Date.now()}`,
        title: `对比方案：${names}`,
        type: 'compare',
        codes: [...state.compareCodes],
        createdAt: new Date().toISOString().slice(0, 10),
      };
      state.savedCombos = [entry, ...state.savedCombos].slice(0, 12);
      persistNow();
      showToast('已保存到「我的身份档案」');
      render();
      return;
    }

    if (target.dataset.posterCompare) {
      state.posterConfig.mode = 'compare';
      state.activeTab = 'pass';
      window.scrollTo({ top: 0, behavior: 'smooth' });
      render();
      return;
    }

    if (target.dataset.copyCompareLink) {
      const link = buildShareUrl({ presetCodes: state.compareCodes, mode: 'compare', ref: state.refCode });
      await copyToClipboard(link);
      showToast('已复制对比矩阵分享链接');
      return;
    }

    if (target.dataset.removeComboExtra) {
      const code = target.dataset.removeComboExtra;
      state.comboExtras = state.comboExtras.filter((c) => c !== code);
      persistNow();
      render();
      return;
    }

    if (target.dataset.applyComboPreset) {
      const [base, exStr] = target.dataset.applyComboPreset.split('|');
      state.comboBase = base;
      state.comboExtras = (exStr || '').split(',').filter((c) => c && c !== base && state.countriesMap[c]);
      persistNow();
      render();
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
      showToast('叠加方案已存入「我的身份档案」');
      render();
      return;
    }

    if (target.dataset.posterCombo) {
      state.posterConfig.mode = 'combo';
      state.activeTab = 'pass';
      window.scrollTo({ top: 0, behavior: 'smooth' });
      render();
      return;
    }

    if (target.dataset.copyComboLink) {
      const link = buildShareUrl({
        presetCodes: [state.comboBase, ...state.comboExtras],
        mode: 'combo',
        ref: state.refCode,
      });
      await copyToClipboard(link);
      showToast('已复制双籍叠加链接');
      return;
    }

    if (target.dataset.welcomeFocus) {
      state.welcomingFocusCode = target.dataset.welcomeFocus;
      render();
      return;
    }

    if (target.dataset.welcomeRegion) {
      state.welcomingRegion = target.dataset.welcomeRegion;
      render();
      return;
    }

    if (target.dataset.posterMode) {
      state.posterConfig.mode = target.dataset.posterMode;
      render();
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
        showToast('高清 900×1350 雷达海报已开始下载 🎉');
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
          state.compareCodes = found.codes.slice(0, 4);
          state.activeTab = 'compare';
        }
        state.selectedCountryCode = null;
        persistNow();
        render();
      }
      return;
    }

    if (target.dataset.deleteSavedCombo) {
      state.savedCombos = state.savedCombos.filter((x) => x.id !== target.dataset.deleteSavedCombo);
      persistNow();
      showToast('已删除该保存方案');
      render();
      return;
    }

    if (target.dataset.weightPreset) {
      const p = state.meta.weightPresets.find((x) => x.id === target.dataset.weightPreset);
      if (p) {
        state.weights = { ...p.weights };
        recomputeRankings();
        persistNow();
        showToast(`已切换「${p.name}」权重并重算全站排名`);
        render();
      }
      return;
    }

    if (target.dataset.openMoneyModal) {
      state.modal = { type: 'money', code: target.dataset.openMoneyModal };
      render();
      return;
    }

    if (target.dataset.openWeightsModal) {
      state.modal = { type: 'weights' };
      render();
      return;
    }

    if (target.dataset.openLeadModal) {
      state.modal = { type: 'lead' };
      render();
      return;
    }

    if (target.dataset.installPwa && deferredInstallPrompt) {
      deferredInstallPrompt.prompt();
      await deferredInstallPrompt.userChoice;
      deferredInstallPrompt = null;
      render();
    }
  });

  // Inputs & Selects
  document.addEventListener('input', (e) => {
    const el = e.target;
    if (el.id === 'wall-search-input') {
      state.wallFilter.search = el.value;
      render();
      return;
    }
    if (el.id === 'wall-min-mob') {
      state.wallFilter.minMobility = Number(el.value);
      render();
      return;
    }
    if (el.id === 'compare-dest-search') {
      state.compareFilter.search = el.value;
      render();
      return;
    }
    if (el.id === 'fx-calc-usd') {
      state.fxCalcUsd = Math.max(1, Number(el.value) || 0);
      render();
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
    if (el.dataset.weightSlider) {
      const k = el.dataset.weightSlider;
      state.weights[k] = Number(el.value);
      recomputeRankings();
      persistNow();
      render();
    }
  });

  document.addEventListener('change', (e) => {
    const el = e.target;
    if (el.id === 'wall-sort-select') {
      state.wallFilter.sort = el.value;
      render();
      return;
    }
    if (el.id === 'compare-add-select' && el.value) {
      if (!state.compareCodes.includes(el.value) && state.compareCodes.length < 4) {
        state.compareCodes = [...state.compareCodes, el.value];
        persistNow();
        render();
      }
      return;
    }
    if (el.id === 'compare-region-select') {
      state.compareFilter.region = el.value;
      render();
      return;
    }
    if (el.id === 'combo-base-select') {
      state.comboBase = el.value;
      state.comboExtras = state.comboExtras.filter((c) => c !== el.value);
      persistNow();
      render();
      return;
    }
    if (el.id === 'combo-add-extra' && el.value) {
      if (!state.comboExtras.includes(el.value) && el.value !== state.comboBase && state.comboExtras.length < 2) {
        state.comboExtras = [...state.comboExtras, el.value];
        persistNow();
        render();
      }
      return;
    }
    if (el.id === 'poster-single-select') {
      state.posterConfig.singleCode = el.value;
      render();
    }
  });

  // Keyboard Escape closes modal
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && state?.modal) {
      state.modal = null;
      render();
    }
  });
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
    render();
  });

  if ('serviceWorker' in navigator) {
    navigator.serviceWorker.register('./sw.js').catch(() => {
      // Non-fatal in non-HTTPS local preview
    });
  }
}

bootstrap();
