/**
 * Tab 4: 比较 (ComparePage — "护照对比台")
 * v4.2 Highlights:
 * - Prominent inline animated "🎚️ 自选权重实验室" right inside the page (live proportion bar, 4 presets, 5 smooth sliders)
 * - Large, full-width, high-legibility 5-Axis Radar Chart (16px bold #0F1F38 labels + live weight % + animated morphing!)
 * - Live partial DOM patching helpers (renderCompareRadarAndLegendInner / renderCompareWeightBarInner) so dragging sliders never flickers or loses focus!
 */

import { esc, renderPassportBook, getPassportGlowTone } from '../components/PassportBook.js';
import { renderFlagSvg } from '../components/FlagIcon.js';
import { renderSkyHeroBanner } from '../components/AraraVisuals.js';
import { renderRadarSvg, COMPARE_SERIES_PALETTE } from '../components/RadarChart.js';
import { VISA_META, getVisaStatus } from '../services/visaService.js';
import { normalizeWeights, isCustomWeights } from '../services/scoreService.js';
import { convertAmount, formatFxRate } from '../services/fx.js';

const WEIGHT_DIMS = [
  { key: 'mobility', label: '✈️ 出行自由', color: '#1992FF' },
  { key: 'tax', label: '🏛️ 税务效率', color: '#2FB344' },
  { key: 'money', label: '💼 赚钱速度', color: '#F59E0B' },
  { key: 'living', label: '🏠 生活质量', color: '#8B5CF6' },
  { key: 'residency', label: '🌱 移居成长', color: '#EC4899' },
];

function shortZh(country) {
  return country.code === 'CN' ? '中国' : country.nameZh;
}

function getCompareItems(state) {
  const codes = (state.compareCodes || ['CN', 'PT', 'SG']).filter((c) => state.rankedMap[c]).slice(0, 4);
  if (!codes.length && state.rankedMap.CN) codes.push('CN');
  return codes.map((c) => state.rankedMap[c]);
}

export function renderCompareWeightBarInner(state) {
  const norm = normalizeWeights(state.weights);
  return WEIGHT_DIMS.map((d) => {
    const pct = Math.round((norm[d.key] || 0) * 100);
    return `<span class="wp-seg" style="width:${pct}%;background:${d.color};" title="${d.label} ${pct}%"></span>`;
  }).join('');
}

export function renderCompareRadarAndLegendInner(state) {
  const items = getCompareItems(state);
  const radarMode = state.compareRadarMode || 'wos';
  const norm = normalizeWeights(state.weights);

  const axes =
    radarMode === 'life5d'
      ? [
          { key: 'fx', label: '汇率表现' },
          { key: 'cost', label: '物价性价比' },
          { key: 'happiness', label: '幸福指数' },
          { key: 'climate', label: '气候舒适' },
          { key: 'travel', label: '游玩体验' },
        ]
      : [
          { key: 'mobility', label: '出行自由', weightPct: Math.round(norm.mobility * 100) },
          { key: 'tax', label: '税务效率', weightPct: Math.round(norm.tax * 100) },
          { key: 'money', label: '赚钱速度', weightPct: Math.round(norm.money * 100) },
          { key: 'living', label: '生活质量', weightPct: Math.round(norm.living * 100) },
          { key: 'residency', label: '移居成长', weightPct: Math.round(norm.residency * 100) },
        ];

  const series = items.map(({ country, metrics }, idx) => {
    const pal = COMPARE_SERIES_PALETTE[idx % COMPARE_SERIES_PALETTE.length];
    const values =
      radarMode === 'life5d'
        ? {
            fx: (metrics.compare5D.fx || 0) * 5,
            cost: (metrics.compare5D.cost || 0) * 5,
            happiness: (metrics.compare5D.happiness || 0) * 5,
            climate: (metrics.compare5D.climate || 0) * 5,
            travel: (metrics.compare5D.travel || 0) * 5,
          }
        : metrics.sub;
    return {
      code: country.code,
      name: shortZh(country),
      color: pal.stroke,
      fill: pal.fill,
      values,
      displayScore: radarMode === 'life5d' ? metrics.compare5D.total : metrics.overall,
      subBadge: radarMode === 'life5d' ? `游玩 ${metrics.compare5D.travel}/20` : `五维 ${metrics.compare5D.total}`,
    };
  });

  return `
    <div class="radar-hero-stack">
      ${renderRadarSvg({ axes, series, size: 300 })}
      <div class="radar-legend-grid">
        ${series
          .map(
            (s) => `
            <div class="rl-card" data-open-country="${esc(s.code)}" style="cursor:pointer;">
              <span class="rl-name">
                <i class="rl-dot" style="background:${s.color};width:11px;height:11px;"></i>
                <span style="font-size:14px;">${esc(s.name)}</span>
              </span>
              <div class="rl-score-box">
                <div class="rl-score mono" style="font-size:18px;color:${s.color};">${s.displayScore ?? '—'} <small>/100</small></div>
                <div class="rl-delta">▲ ${esc(s.subBadge)}</div>
              </div>
            </div>
          `
          )
          .join('')}
      </div>
    </div>
  `;
}

export function renderCompareConclusionInner(state) {
  const items = getCompareItems(state);
  const sortedOverall = [...items].sort((a, b) => (b.metrics.overall || 0) - (a.metrics.overall || 0));
  const sortedMob = [...items].sort((a, b) => (b.metrics.mobilityTotal || 0) - (a.metrics.mobilityTotal || 0));
  const bestAll = sortedOverall[0];
  const secondAll = sortedOverall[1];
  const bestMob = sortedMob[0];
  const bestMobPct = ((bestMob.metrics.mobilityTotal / 198) * 100).toFixed(1);
  const customFlag = isCustomWeights(state.weights, state.meta.defaultWeights);

  const headline = secondAll
    ? `${shortZh(bestAll.country)}综合表现领先（${bestAll.metrics.overall}分），${shortZh(secondAll.country)}次之（${secondAll.metrics.overall}分）`
    : `${shortZh(bestAll.country)}综合评分 ${bestAll.metrics.overall}/100，生活游玩五维 ${bestAll.metrics.compare5D.total}/100`;
  const subline = `${customFlag ? '【按你的自选权重实时测算】' : ''}${shortZh(bestMob.country)}免签/落地签通达 ${bestMob.metrics.mobilityTotal} 地（覆盖率 ${bestMobPct}%）。`;

  return `
    <div class="cc-left">
      <div class="cc-head"><span>💡</span><span>对比结论</span></div>
      <div class="cc-main">⭐ ${esc(headline)}</div>
      <div class="cc-sub">${esc(subline)}</div>
    </div>
    <button type="button" class="btn btn-primary btn-sm" data-toggle-compare-detail="1">
      ${state.compareShowDetail ? '收起分析 ↑' : '查看详细分析 →'}
    </button>
  `;
}

function renderDetailedAnalysisSection(state, items) {
  const baseCur = state.fxBase || 'CNY';
  const diffOnly = Boolean(state.compareFilter?.diffOnly);

  const coreDests = state.coreCountries.filter((dest) => {
    const statuses = items.map((it) => getVisaStatus(it.country.code, dest.code, state.visaMatrix));
    if (diffOnly && new Set(statuses).size <= 1) return false;
    return true;
  });

  return `
    <section class="white-card" id="compare-detail-panel">
      <div class="section-head">
        <span class="section-title">🎡 五维生活与游玩体验横评 <span class="section-sub">每项 20 分 · 满分 100</span></span>
        <div style="display:flex;gap:5px;">
          <button type="button" class="btn btn-soft btn-sm" data-copy-compare-link="1">🔗 复制链接</button>
          <button type="button" class="btn btn-ghost btn-sm" data-poster-compare="1">🎨 海报</button>
        </div>
      </div>

      <div class="pastel-table-wrap">
        <table class="pastel-table">
          <thead>
            <tr>
              <th>五维指标</th>
              ${items
                .map(
                  ({ country, metrics }) => `
                  <th>
                    <div style="display:flex;align-items:center;gap:6px;">
                      ${renderFlagSvg(country.code, 'xs')}
                      <span>${esc(shortZh(country))} (${metrics.compare5D.total}/100)</span>
                    </div>
                  </th>
                `
                )
                .join('')}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>1. 汇率表现</strong><div style="font-size:10.5px;color:#5B718F;">对 ${esc(baseCur)} 参考报价</div></td>
              ${items
                .map(({ country, metrics }) => {
                  const cur = country.economy.currency;
                  const r = formatFxRate(convertAmount(1, baseCur, cur, state.fx.rates));
                  return `
                    <td>
                      <strong class="mono" style="color:#0E67DC;">${metrics.compare5D.fx}/20 分</strong>
                      <div class="mono" style="font-size:11.5px;margin-top:2px;">1 ${esc(baseCur)} = ${esc(r)} ${esc(cur)}</div>
                      <div style="font-size:11px;color:#5B718F;margin-top:2px;">${esc(metrics.compare5D.raw.fx.purchasingTip)}</div>
                    </td>
                  `;
                })
                .join('')}
            </tr>
            <tr>
              <td><strong>2. 物价水平</strong><div style="font-size:10.5px;color:#5B718F;">CPI 与月度预算</div></td>
              ${items
                .map(
                  ({ country, metrics }) => `
                  <td>
                    <strong class="mono" style="color:#16803C;">${metrics.compare5D.cost}/20 分</strong>
                    <div style="font-size:11.5px;margin-top:2px;">CPI <strong>${country.economy.cpiIndex}</strong> · 约 $${country.economy.monthlyNomadUsd}/月</div>
                    <div style="font-size:11px;color:#5B718F;margin-top:2px;">${esc(metrics.compare5D.raw.cost.basketTag)}</div>
                  </td>
                `
                )
                .join('')}
            </tr>
            <tr>
              <td><strong>3. 幸福指数</strong><div style="font-size:10.5px;color:#5B718F;">WHR 报告口径</div></td>
              ${items
                .map(
                  ({ metrics }) => `
                  <td>
                    <strong class="mono" style="color:#D97706;">${metrics.compare5D.happiness}/20 分</strong>
                    <div style="font-size:11.5px;margin-top:2px;">WHR <strong>${metrics.compare5D.raw.happiness.whrScore.toFixed(2)}</strong> / 10</div>
                    <div style="font-size:11px;color:#5B718F;margin-top:2px;">${esc(metrics.compare5D.raw.happiness.rankRange)}</div>
                  </td>
                `
                )
                .join('')}
            </tr>
            <tr>
              <td><strong>4. 气候体感</strong><div style="font-size:10.5px;color:#5B718F;">温区与舒适度</div></td>
              ${items
                .map(
                  ({ metrics }) => `
                  <td>
                    <strong class="mono" style="color:#0369A1;">${metrics.compare5D.climate}/20 分</strong>
                    <div style="font-size:11.5px;margin-top:2px;">${esc(metrics.compare5D.raw.climate.type)}</div>
                    <div style="font-size:11px;color:#5B718F;margin-top:2px;">${metrics.compare5D.raw.climate.coldestC}°C ~ ${metrics.compare5D.raw.climate.hottestC}°C</div>
                  </td>
                `
                )
                .join('')}
            </tr>
            <tr>
              <td><strong>5. 游玩体验 ✨</strong><div style="font-size:10.5px;color:#6D28D9;">遗产·地标·旅居感</div></td>
              ${items
                .map(
                  ({ metrics }) => `
                  <td>
                    <strong class="mono" style="color:#6D28D9;">${metrics.compare5D.travel}/20 分</strong>
                    <div style="font-size:11.5px;font-weight:700;margin-top:2px;">${esc(metrics.compare5D.raw.travel.vibeTag)}</div>
                    <div style="font-size:11px;color:#5B718F;margin-top:2px;">📍 ${esc(metrics.compare5D.raw.travel.landmarks)}</div>
                  </td>
                `
                )
                .join('')}
            </tr>
          </tbody>
        </table>
      </div>
    </section>

    <section class="white-card">
      <div class="section-head">
        <span class="section-title">🛂 核心目的地签证差异矩阵 <span class="section-sub">共 ${coreDests.length} 项</span></span>
        <button type="button" class="chip ${diffOnly ? 'active' : ''}" data-toggle-compare-diff="1">
          ${diffOnly ? '✓ 仅看差异目的地' : '显示全部 50 核心目的地'}
        </button>
      </div>

      <div class="pastel-table-wrap" style="max-height:340px;overflow-y:auto;">
        <table class="pastel-table">
          <thead>
            <tr>
              <th>目的地</th>
              ${items.map(({ country }) => `<th>${esc(shortZh(country))}</th>`).join('')}
            </tr>
          </thead>
          <tbody>
            ${coreDests
              .map((dest) => {
                return `
                  <tr>
                    <td>
                      <div style="display:inline-flex;align-items:center;gap:6px;cursor:pointer;" data-open-country="${esc(dest.code)}">
                        ${renderFlagSvg(dest.code, 'xs')}
                        <strong>${esc(dest.nameZh)}</strong>
                      </div>
                    </td>
                    ${items
                      .map((it) => {
                        const st = getVisaStatus(it.country.code, dest.code, state.visaMatrix);
                        const vm = VISA_META[st] || VISA_META.UNVERIFIED;
                        return `<td><span class="pill status-${esc(st)}">${esc(vm.short || vm.label)}</span></td>`;
                      })
                      .join('')}
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    </section>
  `;
}

export function renderComparePage(state) {
  const items = getCompareItems(state);
  const codes = items.map((x) => x.country.code);
  const radarMode = state.compareRadarMode || 'wos';
  const norm = normalizeWeights(state.weights);
  const customFlag = isCustomWeights(state.weights, state.meta.defaultWeights);

  const slotsHtml = [];
  items.forEach(({ country }) => {
    const glow = getPassportGlowTone(country);
    slotsHtml.push(`
      <div class="pslot-card glow-${glow}">
        ${
          items.length > 1
            ? `<button type="button" class="pslot-remove" data-remove-compare="${esc(country.code)}" aria-label="移除 ${esc(country.nameZh)}">×</button>`
            : ''
        }
        <div data-open-country="${esc(country.code)}" class="pslot-body">
          ${renderPassportBook(country, 'md')}
          <div class="pslot-zh">${esc(shortZh(country))}</div>
          <div class="pslot-en">${esc(country.nameEn)}</div>
        </div>
      </div>
    `);
  });

  if (items.length < 4) {
    slotsHtml.push(`
      <button type="button" class="pslot-add" data-open-picker="compare">
        <span class="pslot-add-plus">＋</span>
        <span class="pslot-add-lbl">添加国家</span>
      </button>
    `);
  }

  const qCmp = (state.compareSearch || '').trim().toLowerCase();
  const cmpHits = qCmp
    ? state.ranked
        .filter(({ country }) =>
          `${country.code} ${country.iso3} ${country.nameZh} ${country.nameEn}`.toLowerCase().includes(qCmp)
        )
        .slice(0, 5)
    : [];

  const presetTones = ['tone-blue', 'tone-green', 'tone-sky', 'tone-amber'];

  return `
    ${renderSkyHeroBanner({
      variant: 'compare',
      titleHtml: '护照对比台',
      subtitle: '多国护照对比 · 自选权重实时重算',
      searchId: 'compare-search-input',
      searchValue: state.compareSearch || '',
      searchPlaceholder: '搜索国家名称或代码，一键加入对比台...',
      searchSubmitAction: 'compare',
      backAction: 'home',
    })}

    ${
      cmpHits.length
        ? `
      <div class="quick-search-results">
        ${cmpHits
          .map(({ country, metrics }) => {
            const inCmp = codes.includes(country.code);
            return `
              <div class="qs-row" data-toggle-compare="${esc(country.code)}">
                <div style="display:flex;align-items:center;gap:9px;">
                  ${renderFlagSvg(country.code, 'sm')}
                  <div>
                    <strong style="font-size:13.5px;">${esc(country.nameZh)} (${esc(country.code)})</strong>
                    <div style="font-size:11px;color:#5B718F;">免签 ${metrics.mobilityTotal} 地 · 综合 ${metrics.overall}/100</div>
                  </div>
                </div>
                <span class="pill ${inCmp ? 'pill-green' : 'pill-blue'}">${inCmp ? '✓ 已在对比' : '+ 加入对比'}</span>
              </div>
            `;
          })
          .join('')}
      </div>
    `
        : ''
    }

    <!-- 1. 选择国家 (2-4 个) -->
    <section class="white-card">
      <div class="section-head">
        <span class="section-title">选择国家 <span class="section-sub">(2-4 个 · 已选 ${items.length})</span></span>
        <div style="display:flex;gap:10px;align-items:center;">
          <button type="button" class="section-link" data-save-current-compare="1">⭐ 保存组合</button>
          <button type="button" class="section-link" style="color:#5B718F;" data-clear-compare="1">清空选择 🗑️</button>
        </div>
      </div>
      <div class="passport-slots-4">
        ${slotsHtml.join('')}
      </div>
    </section>

    <!-- 2. CLEAN HIGH-FIDELITY "自选权重" CARD -->
    <section class="weight-lab-card is-clean" aria-label="自选评分权重调节器">
      <div class="weight-lab-head">
        <div class="weight-lab-title">
          <span aria-hidden="true">⚖️</span>
          <span>自选权重</span>
          <span class="wl-status-pill" id="wl-status-pill"><i class="wl-dot"></i>${customFlag ? '自定义生效中' : '实时重算'}</span>
        </div>
        <button type="button" class="wl-reset-btn" data-weight-preset="balanced">重置默认</button>
      </div>

      <div class="weight-preset-grid">
        ${state.meta.weightPresets
          .map((p, idx) => {
            const isAct = Object.keys(p.weights).every((k) => Number(state.weights[k]) === Number(p.weights[k]));
            const shortName = String(p.name || p.label || p.id).replace(/\s*\([^)]*\)/, '');
            const tone = presetTones[idx % presetTones.length];
            return `<button type="button" class="wp-chip ${tone} ${isAct ? 'active' : ''}" data-weight-preset="${esc(p.id)}"><span class="wp-ico">${esc(p.emoji || p.icon || '✨')}</span><span>${esc(shortName)}</span></button>`;
          })
          .join('')}
      </div>

      <div class="weight-proportion-bar" id="compare-weight-bar" aria-label="五维权重占比条">
        ${renderCompareWeightBarInner(state)}
      </div>

      <div class="weight-sliders-grid">
        ${WEIGHT_DIMS.map((d) => {
          const pct = Math.round((norm[d.key] || 0) * 100);
          const sliderFill = Math.round((Math.min(60, Math.max(0, Number(state.weights[d.key] || 0))) / 60) * 100);
          return `
            <div class="ws-item">
              <div class="ws-row">
                <span class="ws-label">${d.label}</span>
                <span class="ws-pct mono" id="ws-pct-${d.key}" style="background:${d.color};">${pct}%</span>
              </div>
              <input
                type="range"
                class="ws-range"
                id="ws-range-${d.key}"
                min="0"
                max="60"
                step="1"
                value="${state.weights[d.key]}"
                style="--slider-color:${d.color};--slider-val:${sliderFill}%;"
                data-weight-slider="${d.key}"
                aria-label="${d.label} 权重"
              />
            </div>
          `;
        }).join('')}
      </div>
    </section>

    <!-- 3. 综合评分对比 (大字高清正五边形五维雷达 + 彩色得分卡) -->
    <section class="white-card">
      <div class="section-head" style="margin-bottom:8px;">
        <span class="section-title">📊 五维雷达与综合评分对比</span>
        <span class="pill pill-blue">${radarMode === 'life5d' ? '生活游玩五维' : '自选权重驱动'}</span>
      </div>

      <div class="chip-row" style="margin-bottom:10px;">
        <button type="button" class="chip ${radarMode === 'wos' ? 'active' : ''}" data-compare-radar="wos">护照综合五维 (随权重变化)</button>
        <button type="button" class="chip ${radarMode === 'life5d' ? 'active' : ''}" data-compare-radar="life5d">生活游玩五维 (含游玩体验)</button>
      </div>

      <div id="compare-radar-wrap">
        ${renderCompareRadarAndLegendInner(state)}
      </div>
    </section>

    <!-- 4. 免签目的地对比 -->
    <section class="white-card">
      <div class="section-head">
        <span class="section-title">🌍 免签目的地对比</span>
        <button type="button" class="section-link" data-toggle-compare-detail="1">
          ${state.compareShowDetail ? '收起详情 ↑' : '更多详情 →'}
        </button>
      </div>

      <div class="vf-compare-grid">
        ${items
          .map(({ country, metrics }, idx) => {
            const pal = COMPARE_SERIES_PALETTE[idx % COMPARE_SERIES_PALETTE.length];
            const covPct = Math.min(100, (metrics.mobilityTotal / 198) * 100).toFixed(1);
            return `
              <div class="vf-mini-card" data-open-country="${esc(country.code)}" style="cursor:pointer;">
                <div class="vf-country-line">
                  ${renderFlagSvg(country.code, 'xs')}
                  <span>${esc(shortZh(country))}</span>
                </div>
                <div class="vf-count-big mono">${metrics.mobilityTotal} <small>个</small></div>
                <div class="vf-bar-track">
                  <div class="vf-bar-fill" style="width:${covPct}%;background:${pal.bar};"></div>
                </div>
                <div class="vf-cov-txt">覆盖率 ${covPct}%</div>
              </div>
            `;
          })
          .join('')}
      </div>
    </section>

    <!-- 5. 对比结论 -->
    <section class="compare-conclusion-card" id="compare-conclusion-box">
      ${renderCompareConclusionInner(state)}
    </section>

    ${state.compareShowDetail ? renderDetailedAnalysisSection(state, items) : ''}
  `;
}
