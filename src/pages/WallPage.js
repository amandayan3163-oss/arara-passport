/**
 * Tab 1: 护照墙 (Explore / Wall)
 * Filters: search, cover color (red/blue/green/black), region/bloc, min mobility, sort
 * Stratified card fronts: Passport Book + Overall/Mobility/Money + 3 core tags + Detail/Compare buttons
 */

import { esc, renderPassportBook } from '../components/PassportBook.js';
import { REGION_LABELS, COVER_LABELS } from '../engine/scoring.js';

const BLOC_CHIPS = [
  { id: 'all', label: '全部联盟' },
  { id: 'EU', label: '欧盟 EU' },
  { id: 'Schengen', label: '申根区' },
  { id: 'Mercosur', label: '南共市' },
  { id: 'ASEAN', label: '东盟 ASEAN' },
  { id: 'GCC', label: '海合会 GCC' },
  { id: 'BRICS', label: '金砖 BRICS' },
  { id: 'Commonwealth', label: '英联邦' },
];

export function renderWallPage(state) {
  const { ranked, wallFilter, compareCodes, meta } = state;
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

  // Sort
  const sorters = {
    overall: (a, b) => b.metrics.overall - a.metrics.overall || b.metrics.mobilityTotal - a.metrics.mobilityTotal,
    mobility: (a, b) => b.metrics.mobilityTotal - a.metrics.mobilityTotal || b.country.mobility.vf - a.country.mobility.vf,
    money: (a, b) => b.metrics.sub.money - a.metrics.sub.money,
    tax: (a, b) => b.metrics.sub.tax - a.metrics.sub.tax,
    residency: (a, b) => b.metrics.sub.residency - a.metrics.sub.residency,
    welcoming: (a, b) => b.metrics.welcomingGlobal - a.metrics.welcomingGlobal,
  };
  list.sort(sorters[wallFilter.sort] || sorters.overall);

  const cardsHtml = list.length
    ? list
        .map(({ country, metrics }) => {
          const inCompare = compareCodes.includes(country.code);
          return `
            <article class="passport-card ${inCompare ? 'in-compare' : ''}">
              <div class="pc-head" data-open-country="${esc(country.code)}" role="button" tabindex="0">
                ${renderPassportBook(country, 'sm')}
                <div class="pc-info">
                  <div class="pc-title-row">
                    <span class="pc-name">${esc(country.nameZh)}</span>
                    <span class="tier-badge" style="background:${metrics.tier.bg};color:${metrics.tier.color};">
                      ${esc(metrics.tier.grade)} · ${esc(metrics.tier.label)}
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
                      <strong>${metrics.sub.money}</strong>
                      <span>搞钱速</span>
                    </div>
                  </div>
                </div>
              </div>
              <div class="pc-tags">
                ${country.highlights.map((tag) => `<span class="pc-tag">${esc(tag)}</span>`).join('')}
              </div>
              <div class="pc-actions">
                <button class="btn btn-primary btn-sm" data-open-country="${esc(country.code)}">
                  查看档案 →
                </button>
                <button class="btn ${inCompare ? 'btn-blue' : 'btn-ghost'} btn-sm" data-toggle-compare="${esc(country.code)}">
                  ${inCompare ? '✓ 已加对比' : '+ 对比'}
                </button>
              </div>
            </article>
          `;
        })
        .join('')
    : `
      <div class="card" style="grid-column:1/-1;text-align:center;padding:34px 16px;">
        <img src="./src/assets/arara/parrot_point.png" alt="Arara 提示" width="76" height="76" style="object-fit:contain;margin-bottom:8px;" />
        <div style="font-size:16px;font-weight:900;margin-bottom:6px;">当前筛选条件下暂无匹配护照</div>
        <div style="font-size:13px;font-weight:700;color:#64748B;margin-bottom:14px;">试试放宽免签门槛、切换封面颜色或清空关键词。</div>
        <button class="btn btn-blue btn-sm" data-reset-wall-filters="1">一键重置全部筛选</button>
      </div>
    `;

  return `
    <section class="hero-banner">
      <div class="hero-copy">
        <span class="hero-eyebrow">🦜 Arara Passport Index · 2026 离线静态引擎</span>
        <h1 class="hero-title">把全球护照墙装进 Arara 口袋</h1>
        <p class="hero-desc">
          全量复刻 Passport Index 核心筛选、多国矩阵与双籍叠加，新增城市人口、实时汇率、合法税制效率与「赚钱速度」可调权重算分。
        </p>
        <div class="hero-actions">
          <button class="btn btn-primary btn-sm" data-open-country="BR">🇧🇷 直达巴西 BR 样本档案</button>
          <button class="btn btn-blue btn-sm" data-apply-compare-preset="BR,AE,PT">⚖️ 巴西 vs 阿联酋 vs 葡萄牙</button>
          <button class="btn btn-ghost btn-sm" data-nav="combo">🧪 试算双籍叠加增量</button>
        </div>
      </div>
      <img class="hero-mascot" src="./src/assets/arara/parrot_s3_travel.png" alt="Arara 飞行员鹦鹉" />
    </section>

    <div class="filter-panel">
      <div class="filter-top-row">
        <div class="search-box">
          <span aria-hidden="true">🔍</span>
          <input
            type="search"
            id="wall-search-input"
            value="${esc(wallFilter.search)}"
            placeholder="搜国家、ISO 代码、城市或标签（如 巴西 / BR / 圣保罗 / 零个税）…"
            aria-label="搜索国家或城市"
          />
        </div>
        <select class="select-pill" id="wall-sort-select" aria-label="排序方式">
          <option value="overall" ${wallFilter.sort === 'overall' ? 'selected' : ''}>按 Arara 综合分排序</option>
          <option value="mobility" ${wallFilter.sort === 'mobility' ? 'selected' : ''}>按免签/流动度排序</option>
          <option value="money" ${wallFilter.sort === 'money' ? 'selected' : ''}>按赚钱速度排序</option>
          <option value="tax" ${wallFilter.sort === 'tax' ? 'selected' : ''}>按合法税制效率排序</option>
          <option value="residency" ${wallFilter.sort === 'residency' ? 'selected' : ''}>按移居与发展排序</option>
          <option value="welcoming" ${wallFilter.sort === 'welcoming' ? 'selected' : ''}>按迎客开放度排序</option>
        </select>
      </div>

      <div class="filter-chip-row">
        <span class="filter-label">护照封面</span>
        ${Object.entries(COVER_LABELS)
          .map(([k, lbl]) => {
            const swatch = k === 'all' ? '' : `<i class="color-swatch swatch-${k}"></i>`;
            return `<button class="chip ${wallFilter.cover === k ? 'active' : ''}" data-wall-cover="${k}">${swatch}${esc(lbl)}</button>`;
          })
          .join('')}
      </div>

      <div class="filter-chip-row">
        <span class="filter-label">大洲区域</span>
        ${Object.entries(REGION_LABELS)
          .map(
            ([k, lbl]) =>
              `<button class="chip ${wallFilter.region === k ? 'active' : ''}" data-wall-region="${k}">${esc(lbl)}</button>`
          )
          .join('')}
      </div>

      <div class="filter-chip-row">
        <span class="filter-label">国际联盟</span>
        ${BLOC_CHIPS.map(
          (b) =>
            `<button class="chip ${wallFilter.bloc === b.id ? 'active' : ''}" data-wall-bloc="${b.id}">${esc(b.label)}</button>`
        ).join('')}
      </div>

      <div class="min-mob-row">
        <span class="filter-label">最低免签/流动度门槛</span>
        <input type="range" id="wall-min-mob" min="0" max="175" step="5" value="${wallFilter.minMobility || 0}" />
        <span class="pill pill-blue mono">≥ ${wallFilter.minMobility || 0} 地</span>
        ${
          wallFilter.cover !== 'all' ||
          wallFilter.region !== 'all' ||
          wallFilter.bloc !== 'all' ||
          wallFilter.minMobility > 0 ||
          wallFilter.search
            ? `<button class="btn btn-ghost btn-sm" style="margin-left:auto;" data-reset-wall-filters="1">清空筛选</button>`
            : ''
        }
      </div>
    </div>

    <div class="wall-stats-bar">
      <span>共命中 <strong style="color:#0F172A;">${list.length}</strong> / ${ranked.length} 本核心护照 · 数据口径：${esc(meta.snapshotDate)}</span>
      <button class="pill pill-amber" data-open-weights-modal="1">🎚️ 自定义 5 维权重实时重算</button>
    </div>

    <div class="passport-grid">
      ${cardsHtml}
    </div>

    <div class="disclaimer-box">
      <strong>测算口径与合规说明：</strong>${esc(meta.disclaimers.general)}
    </div>
  `;
}
