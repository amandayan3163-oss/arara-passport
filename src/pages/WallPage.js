/**
 * Tab 1: 护照墙与无边界世界地图 (Explore / Wall v2.0)
 * - Isolated inner slots: #slot-wall-map, #slot-visa-bar, #slot-wall-grid
 * - Pure click-only discrete VisaStepBar (ZERO range slider!)
 * - Borderless Color-Block World Map with small-island fallback bar (Maldives, Singapore, Caribbean, etc.)
 * - Gold / Commodity vs Local Currency macro benchmark hook
 */

import { esc, renderPassportBook } from '../components/PassportBook.js';
import { renderWorldMapSvg } from '../components/WorldMap.js';
import { renderVisaStepBar } from '../components/VisaStepBar.js';
import { REGION_LABELS, COVER_LABELS, ASSET_VER, isCustomWeights } from '../engine/scoring.js';
import { convertAmount, formatFxRate } from '../services/fx.js';

const BLOC_CHIPS = [
  { id: 'all', label: '全部联盟' },
  { id: 'EU', label: '欧盟 EU' },
  { id: 'Schengen', label: '申根区' },
  { id: 'ASEAN', label: '东盟 ASEAN' },
  { id: 'Mercosur', label: '南共市' },
  { id: 'GCC', label: '海合会 GCC' },
  { id: 'BRICS', label: '金砖 BRICS' },
  { id: 'Commonwealth', label: '英联邦' },
];

export function filterWallList(state) {
  const { ranked, wallFilter } = state;
  const q = (wallFilter.search || '').trim().toLowerCase();

  let list = ranked.filter(({ country, metrics }) => {
    if (wallFilter.cover !== 'all' && country.coverColor !== wallFilter.cover) return false;
    if (wallFilter.region !== 'all' && country.region !== wallFilter.region) return false;
    if (wallFilter.bloc !== 'all' && !country.blocs.includes(wallFilter.bloc)) return false;
    if (metrics.mobilityTotal < (wallFilter.minMobility || 0)) return false;
    if (q) {
      const hay = [
        country.code,
        country.nameZh,
        country.nameEn,
        ...country.highlights,
        ...country.cities.business.map((c) => c.name),
        ...country.cities.lifestyle.map((c) => c.name),
      ]
        .join(' ')
        .toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  const sorters = {
    overall: (a, b) => b.metrics.overall - a.metrics.overall || b.metrics.mobilityTotal - a.metrics.mobilityTotal,
    mobility: (a, b) => b.metrics.mobilityTotal - a.metrics.mobilityTotal || b.country.mobility.vf - a.country.mobility.vf,
    compare4d: (a, b) => b.metrics.compare4D.total - a.metrics.compare4D.total,
    money: (a, b) => b.metrics.sub.money - a.metrics.sub.money,
    tax: (a, b) => b.metrics.sub.tax - a.metrics.sub.tax,
    welcoming: (a, b) => b.metrics.welcomingGlobal - a.metrics.welcomingGlobal,
  };
  list.sort(sorters[wallFilter.sort] || sorters.overall);
  return list;
}

export function renderWallMapInner(state) {
  const anchor = state.mapAnchorCode || 'CN';
  const anchorCountry = state.countriesMap[anchor] || state.countries[0];
  const row = state.visaMatrix[anchor] || {};
  return renderWorldMapSvg({
    anchorCode: anchor,
    selectedCode: state.drawerCountryCode,
    countries: state.countries,
    statusResolver: (destCode) => (destCode === anchor ? 'SELF' : row[destCode] || 'VR'),
    title: `无边界色块地图 · 持 ${anchorCountry.nameZh} (${anchorCountry.code}) 护照全球通达分布`,
    showIslandFallback: true,
  });
}

export function renderWallGridInner(state, animateStagger = false) {
  const list = filterWallList(state);
  const { compareCodes } = state;

  if (!list.length) {
    return `
      <div class="card" style="grid-column:1/-1;text-align:center;padding:30px 16px;">
        <img src="./src/assets/arara/arara_logo_hd.png?v=${ASSET_VER}" alt="Arara 提示" width="76" height="76" style="object-fit:contain;margin-bottom:8px;" />
        <div style="font-size:16px;font-weight:900;margin-bottom:6px;">当前筛选条件下暂无匹配护照</div>
        <div style="font-size:13px;font-weight:700;color:#64748B;margin-bottom:14px;">点选较低的免签档位或清空筛选条件即可查看全部 50 国。</div>
        <button type="button" class="btn btn-blue btn-sm" data-reset-wall-filters="1">一键重置全部筛选</button>
      </div>
    `;
  }

  return list
    .map(({ country, metrics }, idx) => {
      const inCompare = compareCodes.includes(country.code);
      const staggerMs = Math.min(idx, 8) * 40;
      return `
        <article class="passport-card ${inCompare ? 'in-compare' : ''} ${animateStagger ? 'stagger-in' : 'cross-fade'}" style="--stagger:${staggerMs}ms;">
          <div class="pc-head" data-open-drawer="${esc(country.code)}" role="button" tabindex="0">
            ${renderPassportBook(country, 'sm')}
            <div class="pc-info">
              <div class="pc-title-row">
                <span class="pc-name">${esc(country.nameZh)}</span>
                <span class="tier-badge" style="background:${metrics.tier.bg};color:${metrics.tier.color};">
                  ${esc(metrics.tier.grade)} · ${metrics.compare4D.total}分
                </span>
              </div>
              <div class="pc-en">${esc(country.nameEn)} · #${metrics.powerRank} 全球通行</div>
              <div class="pc-score-strip">
                <div class="pc-stat accent">
                  <strong>${metrics.overall}</strong>
                  <span>综合分</span>
                </div>
                <div class="pc-stat blue">
                  <strong>${metrics.mobilityTotal}</strong>
                  <span>流动度</span>
                </div>
                <div class="pc-stat">
                  <strong>${metrics.sub.tax}</strong>
                  <span>税制友好</span>
                </div>
              </div>
            </div>
          </div>
          <div class="pc-tags">
            ${country.highlights.map((tag) => `<span class="pc-tag">${esc(tag)}</span>`).join('')}
          </div>
          <div class="pc-actions">
            <button type="button" class="btn btn-primary btn-sm" data-open-drawer="${esc(country.code)}">
              展开档案 →
            </button>
            <button type="button" class="btn ${inCompare ? 'btn-blue' : 'btn-ghost'} btn-sm" data-toggle-compare="${esc(country.code)}">
              ${inCompare ? '✓ 已入对比' : '+ 对比'}
            </button>
          </div>
        </article>
      `;
    })
    .join('');
}

export function renderWallPage(state) {
  const { wallFilter, ranked, meta, fx, countries } = state;
  const list = filterWallList(state);
  const customW = isCustomWeights(state.weights, meta.defaultWeights);
  const anchor = state.mapAnchorCode || 'CN';

  // Gold & Commodity vs Local Currency Macro Extension Hook
  const gold = fx.goldBenchmark || { xauUsdPerOz: 2665, xauChangeYtdPct: 24.8, asOf: '2026-12-25', note: '' };
  const goldCnyPerGram = convertAmount(gold.xauUsdPerOz / 31.1035, 'USD', 'CNY', fx.rates);

  return `
    <section class="hero-banner stagger-in" style="--stagger:0ms;">
      <div class="hero-copy">
        <span class="hero-eyebrow">🦜 Arara Passport v${esc(meta.version)} · 卡通手账全球护照指数</span>
        <h1 class="hero-title">点图看免签，同屏比汇率·物价·幸福·气候</h1>
        <p class="hero-desc">
          无边界签证色块世界地图 + 纯点击免签分档 + 置顶换汇报价。点击任意国家平滑呼出侧滑抽屉，全程零刷新、不闪屏。
        </p>
        <div class="hero-actions">
          <button type="button" class="btn btn-primary btn-sm" data-nav="compare">⚖️ 进入四维对比台（默认中国）</button>
          <button type="button" class="btn btn-blue btn-sm" data-open-quiz="1">🧭 4 题测适合我的国家</button>
          <button type="button" class="btn btn-ghost btn-sm" data-open-drawer="CN">🇨🇳 查看中国 (CN) 档案</button>
        </div>
      </div>
      <img class="hero-mascot" src="./src/assets/arara/arara_navigator_hd.png?v=${ASSET_VER}" alt="Arara 护照领航员" />
    </section>

    <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
      <span style="font-size:12.5px;font-weight:900;color:#334155;">🌍 切换地图锚点护照（着色即刻更新）：</span>
      <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
        ${['CN', 'SG', 'AE', 'JP', 'US', 'BR']
          .map((code) => {
            const c = state.countriesMap[code];
            if (!c) return '';
            return `<button type="button" class="chip ${anchor === code ? 'active' : ''}" data-map-anchor="${code}">${esc(c.nameZh)} (${code})</button>`;
          })
          .join('')}
        <select id="wall-map-anchor-select" class="select-pill" style="padding:5px 10px;font-size:12px;" aria-label="选择地图锚点护照">
          ${countries
            .map(
              (c) => `<option value="${esc(c.code)}" ${c.code === anchor ? 'selected' : ''}>锚点：${esc(c.nameZh)} (${esc(c.code)})</option>`
            )
            .join('')}
        </select>
      </div>
    </div>

    <!-- Memo-isolated Borderless World Map Container -->
    <div id="slot-wall-map">
      ${renderWallMapInner(state)}
    </div>

    <div class="filter-panel">
      <div class="filter-top-row">
        <div class="search-box">
          <span aria-hidden="true">🔍</span>
          <input
            type="search"
            id="wall-search-input"
            value="${esc(wallFilter.search)}"
            placeholder="搜国家、ISO 代码、城市或标签（如 中国 / 新加坡 / 马尔代夫 / 属地）…"
            aria-label="搜索国家或城市"
          />
        </div>
        <select class="select-pill" id="wall-sort-select" aria-label="排序方式">
          <option value="overall" ${wallFilter.sort === 'overall' ? 'selected' : ''}>按 Arara 综合分排序</option>
          <option value="compare4d" ${wallFilter.sort === 'compare4d' ? 'selected' : ''}>按四维对比总分 (100分) 排序</option>
          <option value="mobility" ${wallFilter.sort === 'mobility' ? 'selected' : ''}>按免签/流动度排序</option>
          <option value="tax" ${wallFilter.sort === 'tax' ? 'selected' : ''}>按合法税务筹划友好度排序</option>
          <option value="money" ${wallFilter.sort === 'money' ? 'selected' : ''}>按赚钱速度排序</option>
          <option value="welcoming" ${wallFilter.sort === 'welcoming' ? 'selected' : ''}>按迎客开放度排序</option>
        </select>
      </div>

      <div class="filter-chip-row">
        <span class="filter-label">护照封面</span>
        ${Object.entries(COVER_LABELS)
          .map(([k, lbl]) => {
            const swatch = k === 'all' ? '' : `<i class="color-swatch swatch-${k}"></i>`;
            return `<button type="button" class="chip ${wallFilter.cover === k ? 'active' : ''}" data-wall-cover="${k}">${swatch}${esc(lbl)}</button>`;
          })
          .join('')}
      </div>

      <div class="filter-chip-row">
        <span class="filter-label">大洲区域</span>
        ${Object.entries(REGION_LABELS)
          .map(
            ([k, lbl]) =>
              `<button type="button" class="chip ${wallFilter.region === k ? 'active' : ''}" data-wall-region="${k}">${esc(lbl)}</button>`
          )
          .join('')}
      </div>

      <div class="filter-chip-row">
        <span class="filter-label">国际联盟</span>
        ${BLOC_CHIPS.map(
          (b) =>
            `<button type="button" class="chip ${wallFilter.bloc === b.id ? 'active' : ''}" data-wall-bloc="${b.id}">${esc(b.label)}</button>`
        ).join('')}
      </div>

      <!-- Memo-isolated Pure Click-Only Visa Step Bar (ZERO range slider!) -->
      <div id="slot-visa-bar">
        ${renderVisaStepBar({
          activeValue: wallFilter.minMobility || 0,
          matchedCount: list.length,
          totalCount: ranked.length,
        })}
      </div>
    </div>

    <div class="wall-stats-bar">
      <span>
        已筛选 <strong id="wall-hit-count" style="color:#0F172A;">${list.length}</strong> / ${ranked.length} 本护照 · 数据包 v${esc(meta.version)}
        ${customW ? '<span class="pill pill-amber" style="margin-left:6px;">🎚️ 自定义权重生效中</span>' : ''}
      </span>
      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        <button type="button" class="pill pill-blue" data-open-weights-modal="1">🎚️ 调节权重${customW ? '（自定义）' : ''}</button>
        ${
          wallFilter.cover !== 'all' ||
          wallFilter.region !== 'all' ||
          wallFilter.bloc !== 'all' ||
          wallFilter.minMobility > 0 ||
          wallFilter.search
            ? `<button type="button" class="pill pill-slate" data-reset-wall-filters="1">清空筛选</button>`
            : ''
        }
      </div>
    </div>

    <!-- Memo-isolated Passport Grid -->
    <div id="slot-wall-grid" class="passport-grid">
      ${renderWallGridInner(state, true)}
    </div>

    <!-- Section 7 Extension Hook: Gold / Commodity vs Local Currency Macro Benchmark -->
    <div class="card-soft" style="margin-top:16px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
      <div>
        <strong style="font-size:13.5px;color:#0F172A;">🪙 黄金与本币购买力宏观对照位（参考 / 非实盘）</strong>
        <div style="font-size:12px;font-weight:700;color:#64748B;margin-top:2px;">
          XAU 现货参考：<strong class="mono" style="color:#B45309;">$${gold.xauUsdPerOz.toLocaleString()}/oz</strong>（约 <strong class="mono">¥${formatFxRate(goldCnyPerGram)}/克</strong> · 年内 ${gold.xauChangeYtdPct >= 0 ? '+' : ''}${gold.xauChangeYtdPct}%）· 用于直观评估各币种跨周期购买力。
        </div>
      </div>
      <button type="button" class="btn btn-ghost btn-sm" data-nav="compare">去对比台看各国汇率涨跌 →</button>
    </div>

    <div class="disclaimer-box">
      <strong>测算口径与免责声明：</strong>${esc(meta.disclaimers.general)}
    </div>
  `;
}
