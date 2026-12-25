/**
 * Center 1: Discover · 发现、无边界地图、五维对比台（汇率/物价/幸福/气候/游玩体验）与多视角 Global Score
 * - Zero AI chat/advisor; pure data, calculators, borderless map, click-only visa bar, 5D 100-pt compare!
 * - Default compare slot 1 locked to CN (China: 14+17+13+13+18 = 75/100); Slots 2 & 3 empty!
 */

import { esc, renderPassportBook } from '../components/PassportBook.js';
import { renderWorldMapSvg } from '../components/WorldMap.js';
import { renderVisaStepBar } from '../components/VisaStepBar.js';
import { REGION_LABELS, COVER_LABELS, ASSET_VER, isCustomWeights } from '../services/scoreService.js';
import { VISA_META, getVisaStatus } from '../services/visaService.js';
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

  const list = ranked.filter(({ country, metrics }) => {
    if (wallFilter.cover !== 'all' && country.coverColor !== wallFilter.cover) return false;
    if (wallFilter.region !== 'all' && country.region !== wallFilter.region) return false;
    if (wallFilter.bloc !== 'all' && !country.blocs.includes(wallFilter.bloc)) return false;
    if ((metrics.mobilityTotal || 0) < (wallFilter.minMobility || 0)) return false;
    if (q) {
      const hay = [
        country.code,
        country.iso3,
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
    overall: (a, b) => (b.metrics.overall || 0) - (a.metrics.overall || 0),
    compare5d: (a, b) => (b.metrics.compare5D.total || 0) - (a.metrics.compare5D.total || 0),
    travel: (a, b) => (b.metrics.compare5D.travel || 0) - (a.metrics.compare5D.travel || 0),
    mobility: (a, b) => (b.metrics.mobilityTotal || 0) - (a.metrics.mobilityTotal || 0),
    tax: (a, b) => (b.metrics.sub.tax || 0) - (a.metrics.sub.tax || 0),
    money: (a, b) => (b.metrics.sub.money || 0) - (a.metrics.sub.money || 0),
  };
  list.sort(sorters[wallFilter.sort] || sorters.overall);
  return list;
}

export function renderWallMapInner(state) {
  const anchor = state.mapAnchorCode || 'CN';
  const anchorCountry = state.profilesMap[anchor] || state.coreCountries[0];
  return renderWorldMapSvg({
    anchorCode: anchor,
    selectedCode: state.drawerCountryCode,
    countries: state.coreCountries,
    statusResolver: (destCode) => getVisaStatus(anchor, destCode, state.visaMatrix),
    title: `无边界色块世界地图 · 持 ${anchorCountry.nameZh} (${anchorCountry.code}) 护照通达分布`,
    showIslandFallback: true,
  });
}

export function renderWallGridInner(state, animateStagger = false) {
  const list = filterWallList(state);
  const { compareCodes } = state;

  if (!list.length) {
    return `
      <div class="card" style="grid-column:1/-1;text-align:center;padding:28px 16px;">
        <div class="mascot-medallion" style="margin:0 auto 10px;width:68px;height:68px;">
          <img src="./src/assets/arara/arara_logo_hd.png?v=${ASSET_VER}" alt="Arara 提示" />
        </div>
        <div style="font-size:15.5px;font-weight:900;margin-bottom:6px;">当前筛选条件下暂无匹配护照</div>
        <button type="button" class="btn btn-blue btn-sm" data-reset-wall-filters="1">一键重置筛选</button>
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
                <span class="prov-badge prov-${esc(metrics.confidence.level)}" style="margin-left:auto;">${esc(metrics.confidence.pct)}%</span>
              </div>
              <div class="pc-en">${esc(country.nameEn)} · #${metrics.powerRank} 通行 · ${esc(metrics.tier.grade)}</div>
              <div class="pc-score-strip">
                <div class="pc-stat accent"><strong>${metrics.compare5D.total ?? '—'}</strong><span>五维/100</span></div>
                <div class="pc-stat blue"><strong>${metrics.mobilityTotal ?? '—'}</strong><span>流动度</span></div>
                <div class="pc-stat"><strong>${metrics.compare5D.travel ?? '—'}/20</strong><span>游玩体验</span></div>
              </div>
            </div>
          </div>
          <div class="pc-tags">
            ${country.highlights.map((t) => `<span class="pc-tag">${esc(t)}</span>`).join('')}
          </div>
          <div class="pc-actions">
            <button type="button" class="btn btn-primary btn-sm" data-open-drawer="${esc(country.code)}">展开档案 →</button>
            <button type="button" class="btn ${inCompare ? 'btn-blue' : 'btn-ghost'} btn-sm" data-toggle-compare="${esc(country.code)}">
              ${inCompare ? '✓ 已入对比' : '+ 五维对比'}
            </button>
          </div>
        </article>
      `;
    })
    .join('');
}

function renderFxSparklineSvg(points, isUp) {
  if (!Array.isArray(points) || points.length < 2) return '';
  const w = 152;
  const h = 40;
  const min = Math.min(...points) - 0.5;
  const max = Math.max(...points) + 0.5;
  const span = Math.max(0.5, max - min);
  const coords = points
    .map((v, i) => `${(6 + (i / (points.length - 1)) * (w - 12)).toFixed(1)},${(h - 6 - ((v - min) / span) * (h - 12)).toFixed(1)}`)
    .join(' ');
  return `
    <svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="display:block;margin-top:6px;" aria-label="汇率参考走势">
      <rect x="0" y="0" width="${w}" height="${h}" rx="8" fill="#060D1A" />
      <polyline points="${coords}" fill="none" stroke="${isUp ? '#34D399' : '#38BDF8'}" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  `;
}

function renderClimate12MonthSvg(temps, rains) {
  if (!Array.isArray(temps) || temps.length !== 12) return '';
  const w = 188;
  const h = 66;
  const maxRain = Math.max(120, ...(rains || [100]));
  const minT = Math.min(-5, ...temps);
  const maxT = Math.max(35, ...temps);
  const spanT = Math.max(10, maxT - minT);

  const bars = temps
    .map((_, i) => {
      const x = 8 + i * 14.5;
      const rh = Math.max(3, ((rains?.[i] || 30) / maxRain) * 32);
      const isDec = i === 11;
      return `
        <rect x="${x.toFixed(1)}" y="${(50 - rh).toFixed(1)}" width="9" height="${rh.toFixed(1)}" rx="3" fill="${isDec ? '#F59E0B' : '#1E3A5F'}" />
        <text x="${(x + 4.5).toFixed(1)}" y="62" text-anchor="middle" font-size="7.5" font-weight="700" fill="${isDec ? '#FBBF24' : '#94A3B8'}">${i + 1}</text>
      `;
    })
    .join('');

  const tempLine = temps
    .map((t, i) => `${(12.5 + i * 14.5).toFixed(1)},${(44 - ((t - minT) / spanT) * 34).toFixed(1)}`)
    .join(' ');

  return `
    <svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="display:block;margin-top:6px;" aria-label="12个月气温与降水分布">
      <rect x="0" y="0" width="${w}" height="${h}" rx="8" fill="#060D1A" />
      ${bars}
      <polyline points="${tempLine}" fill="none" stroke="#34D399" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  `;
}

function renderFiveDCompareSection(state) {
  const { coreCountries, rankedMap, fx, fxBase, visaMatrix } = state;
  const codes = state.compareCodes.filter((c) => rankedMap[c]).slice(0, 3);
  if (!codes.length && rankedMap.CN) codes.push('CN');
  const items = codes.map((c) => rankedMap[c]);
  const addable = coreCountries.filter((c) => !codes.includes(c.code));
  const baseCur = fxBase || 'CNY';

  const slotsHtml = [0, 1, 2]
    .map((slotIdx) => {
      const entry = items[slotIdx];
      if (!entry) {
        return `
          <div class="cmp-slot-card empty">
            <div style="font-size:12.5px;font-weight:800;color:#94A3B8;">对比槽位 ${slotIdx + 1}（空闲）</div>
            <select class="select-pill" data-compare-slot-add="${slotIdx}" aria-label="添加第 ${slotIdx + 1} 个对比国家" style="width:100%;">
              <option value="">+ 添加对比国家（最多 3 国同屏）…</option>
              ${addable
                .map(
                  (c) =>
                    `<option value="${esc(c.code)}">${esc(c.nameZh)} (${esc(c.code)}) · 五维 ${rankedMap[c.code]?.metrics.compare5D.total ?? '—'}分</option>`
                )
                .join('')}
            </select>
            <div style="font-size:11px;color:#64748B;">默认不预填无关国家，按需对比五维得分</div>
          </div>
        `;
      }
      const { country, metrics } = entry;
      const isLockedSlot = slotIdx === 0 && country.code === 'CN';
      return `
        <div class="cmp-slot-card ${isLockedSlot ? 'locked' : ''}">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:5px;flex-wrap:wrap;">
            <span class="pill ${isLockedSlot ? 'pill-green' : 'pill-blue'}" style="font-size:10px;padding:2px 7px;">
              ${isLockedSlot ? '🔒 槽位1 · 中国基准' : `槽位 ${slotIdx + 1}`}
            </span>
            ${
              isLockedSlot
                ? `<span class="prov-badge prov-VERIFIED">五维 75/100</span>`
                : `<button type="button" class="close-x" style="width:24px;height:24px;font-size:13px;" data-remove-compare="${esc(country.code)}" title="移出">×</button>`
            }
          </div>
          <div style="display:flex;align-items:center;gap:10px;cursor:pointer;" data-open-drawer="${esc(country.code)}">
            <span class="iso-mini-badge" style="background:${esc(country.coverHex)};height:30px;min-width:34px;font-size:12px;">${esc(country.code)}</span>
            <div style="min-width:0;flex:1;">
              <div style="font-size:16px;font-weight:900;">${esc(country.nameZh)}</div>
              <div style="font-size:11px;color:#94A3B8;">${esc(country.economy.currency)} · 流动度 ${metrics.mobilityTotal}</div>
            </div>
            <div style="text-align:right;">
              <div class="mono" style="font-size:21px;font-weight:900;color:#34D399;">${metrics.compare5D.total ?? '—'}</div>
              <div style="font-size:10px;color:#94A3B8;">五维总分</div>
            </div>
          </div>
          <div style="display:flex;gap:6px;margin-top:auto;">
            <button type="button" class="btn btn-amber btn-sm" style="flex:1;" data-set-fx-target="${esc(country.economy.currency)}">
              💱 设为换算目标 (${esc(country.economy.currency)})
            </button>
            <button type="button" class="btn btn-ghost btn-sm" data-open-drawer="${esc(country.code)}">抽屉</button>
          </div>
        </div>
      `;
    })
    .join('');

  const rowFx = items
    .map(({ country, metrics }) => {
      const cur = country.economy.currency;
      const rateVsBase = convertAmount(1, baseCur, cur, fx.rates);
      const revRate = convertAmount(1, cur, baseCur, fx.rates);
      const f = metrics.compare5D.raw.fx;
      return `
        <td>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <strong class="mono" style="font-size:13.5px;color:#38BDF8;">1 ${esc(baseCur)} = ${formatFxRate(rateVsBase)} ${esc(cur)}</strong>
            <span class="prov-badge prov-${esc(metrics.compare5D.dimStatus.fx)}">${esc(metrics.compare5D.dimStatus.fx)}</span>
          </div>
          <div class="mono" style="font-size:11px;color:#94A3B8;margin-top:2px;">1 ${esc(cur)} = ${formatFxRate(revRate)} ${esc(baseCur)}</div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px;">
            <span class="pill ${f.change30dPct >= 0 ? 'pill-green' : 'pill-amber'} mono" style="font-size:10px;">30日 ${f.change30dPct >= 0 ? '+' : ''}${f.change30dPct}%</span>
            <span class="pill ${f.changeYtdPct >= 0 ? 'pill-blue' : 'pill-slate'} mono" style="font-size:10px;">年内 ${f.changeYtdPct >= 0 ? '+' : ''}${f.changeYtdPct}%</span>
          </div>
          <p style="margin:6px 0 0;font-size:11.5px;color:#CBD5E1;line-height:1.45;">${esc(f.purchasingTip)}</p>
          <details class="mini-chart-details"><summary>▾ 展开参考走势图</summary>${renderFxSparklineSvg(f.sparkline, f.changeYtdPct >= 0)}</details>
        </td>
      `;
    })
    .join('');

  const rowCost = items
    .map(({ country, metrics }) => {
      const c = metrics.compare5D.raw.cost;
      return `
        <td>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <strong class="mono" style="font-size:15px;">CPI ${country.economy.cpiIndex}</strong>
            <span class="pill ${country.economy.cpiIndex <= 45 ? 'pill-green' : country.economy.cpiIndex <= 70 ? 'pill-blue' : 'pill-amber'}" style="font-size:10px;">${esc(c.basketTag)}</span>
            <span class="prov-badge prov-${esc(metrics.compare5D.dimStatus.cost)}">${esc(metrics.compare5D.dimStatus.cost)}</span>
          </div>
          <div style="font-size:10.5px;color:#94A3B8;margin-top:3px;">统计年份：${esc(c.statYear)}（纽约=100）</div>
          <p style="margin:5px 0 0;font-size:11.5px;color:#CBD5E1;line-height:1.45;">${esc(c.localNote)}</p>
          <p style="margin:4px 0 0;font-size:11px;color:#38BDF8;line-height:1.45;">${esc(c.remoteNote)}</p>
        </td>
      `;
    })
    .join('');

  const rowHappy = items
    .map(({ metrics }) => {
      const h = metrics.compare5D.raw.happiness;
      return `
        <td>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <strong class="mono" style="font-size:17px;color:#FBBF24;">${Number(h.whrScore).toFixed(2)}</strong>
            <span style="font-size:11px;color:#94A3B8;">/ 10</span>
            <span class="prov-badge prov-${esc(metrics.compare5D.dimStatus.happiness)}">${esc(metrics.compare5D.dimStatus.happiness)}</span>
          </div>
          <div style="margin-top:6px;display:flex;gap:5px;flex-wrap:wrap;">
            <span class="pill pill-gold" style="font-size:10.5px;">${esc(h.rankRange)}</span>
            <span class="pill pill-slate" style="font-size:10px;">WHR ${esc(h.statYear)}</span>
          </div>
        </td>
      `;
    })
    .join('');

  const rowClimate = items
    .map(({ metrics }) => {
      const cl = metrics.compare5D.raw.climate;
      return `
        <td>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <strong style="font-size:12.5px;">${esc(cl.type)}</strong>
            <span class="prov-badge prov-${esc(metrics.compare5D.dimStatus.climate)}">${esc(metrics.compare5D.dimStatus.climate)}</span>
          </div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:5px;">
            <span class="pill pill-blue mono" style="font-size:10px;">${cl.coldestC}°C ~ ${cl.hottestC}°C</span>
            <span class="pill pill-green" style="font-size:10px;">${esc(cl.humidityTag)}</span>
          </div>
          <p style="margin:6px 0 0;font-size:11px;color:#FDE68A;background:rgba(245,158,11,0.12);padding:5px 8px;border-radius:8px;line-height:1.45;">🗓️ ${esc(cl.decTip)}</p>
          <details class="mini-chart-details"><summary>▾ 展开 12 个月气温/降水柱图</summary>${renderClimate12MonthSvg(cl.monthlyTempC, cl.monthlyRainMm)}</details>
        </td>
      `;
    })
    .join('');

  const rowTravel = items
    .map(({ metrics }) => {
      const tr = metrics.compare5D.raw.travel;
      return `
        <td>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <strong class="mono" style="font-size:15px;color:#A78BFA;">${metrics.compare5D.travel ?? '—'} / 20</strong>
            <span class="prov-badge prov-${esc(metrics.compare5D.dimStatus.travel)}">${esc(metrics.compare5D.dimStatus.travel)}</span>
          </div>
          <div style="font-size:12px;font-weight:800;color:#F1F5F9;margin-top:4px;">${esc(tr.vibeTag)}</div>
          <div style="margin-top:5px;"><span class="pill pill-violet" style="font-size:10.5px;">📍 ${esc(tr.landmarks)}</span></div>
          <p style="margin:5px 0 0;font-size:11.5px;color:#CBD5E1;line-height:1.45;">${esc(tr.seasonTip)}</p>
        </td>
      `;
    })
    .join('');

  const scoreCardsHtml = items
    .map(({ country, metrics }) => {
      const s = metrics.compare5D;
      const dims = [
        { label: '汇率表现', val: s.fx, color: '#38BDF8' },
        { label: '物价水平', val: s.cost, color: '#34D399' },
        { label: '幸福指数', val: s.happiness, color: '#FBBF24' },
        { label: '气候体感', val: s.climate, color: '#F59E0B' },
        { label: '游玩体验', val: s.travel, color: '#A78BFA' },
      ];
      return `
        <div class="score4d-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">
            <div>
              <div style="font-size:15px;font-weight:900;">${esc(country.nameZh)} (${esc(country.code)})</div>
              <div style="font-size:10.5px;color:#94A3B8;">五项等权（各 20 分 · 满分 100）</div>
            </div>
            <div class="score4d-total">${s.total ?? '—'}<span style="font-size:12px;color:#94A3B8;">/100</span></div>
          </div>
          ${dims
            .map(
              (d) => `
              <div class="score4d-bar-row">
                <span style="width:58px;">${d.label}</span>
                <div class="score4d-bar-track"><div class="score4d-bar-fill" style="width:${((d.val || 0) / 20) * 100}%;background:${d.color};"></div></div>
                <span class="mono" style="width:40px;text-align:right;color:#F1F5F9;">${d.val ?? '—'}/20</span>
              </div>
            `
            )
            .join('')}
        </div>
      `;
    })
    .join('');

  // Visa destination matrix
  const mq = (state.compareFilter.search || '').trim().toLowerCase();
  const destList = coreCountries.filter((dest) => {
    if (state.compareFilter.region !== 'all' && dest.region !== state.compareFilter.region) return false;
    if (mq && !`${dest.nameZh} ${dest.nameEn} ${dest.code}`.toLowerCase().includes(mq)) return false;
    if (state.compareFilter.diffOnly && items.length >= 2) {
      const sts = new Set(items.map((it) => getVisaStatus(it.country.code, dest.code, visaMatrix)));
      if (sts.size <= 1) return false;
    }
    return true;
  });

  return `
    <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
      <div>
        <strong style="font-size:15.5px;">⚖️ 五维对比台（汇率 · 物价 · 幸福 · 气候 · 游玩体验）</strong>
        <span class="pill pill-green mono" style="margin-left:6px;font-size:10.5px;">中国基准：14+17+13+13+18 = 75/100</span>
      </div>
      <div style="display:flex;gap:6px;flex-wrap:wrap;">
        <button type="button" class="btn btn-primary btn-sm" data-copy-compare-link="1">🔗 复制对比链接</button>
        <button type="button" class="btn btn-blue btn-sm" data-save-current-compare="1">⭐ 保存组合</button>
        <button type="button" class="btn btn-ghost btn-sm" data-poster-compare="1">🎨 导出海报</button>
      </div>
    </div>

    <div class="compare-slots-grid">${slotsHtml}</div>

    <div class="cmp-4row-table-wrap">
      <table class="cmp-4row-table">
        <thead>
          <tr>
            <th>五维对比项（各 20 分）</th>
            ${items
              .map(
                ({ country }) => `
                <th>
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">
                    <span>${esc(country.nameZh)} (${esc(country.code)})</span>
                    <button type="button" class="pill pill-amber" style="font-size:10px;" data-set-fx-target="${esc(country.economy.currency)}">设为换算目标</button>
                  </div>
                </th>
              `
              )
              .join('')}
          </tr>
        </thead>
        <tbody>
          <tr><td><div>1. 汇率比较</div><div style="font-size:10.5px;color:#94A3B8;margin-top:3px;">对 ${esc(baseCur)} 汇率 · 涨跌 · 走势</div></td>${rowFx}</tr>
          <tr><td><div>2. 物价水平</div><div style="font-size:10.5px;color:#94A3B8;margin-top:3px;">CPI 指数 · 普通/远程双口径</div></td>${rowCost}</tr>
          <tr><td><div>3. 幸福指数</div><div style="font-size:10.5px;color:#94A3B8;margin-top:3px;">WHR 报告分值 · 排名区间</div></td>${rowHappy}</tr>
          <tr><td><div>4. 气候比较</div><div style="font-size:10.5px;color:#94A3B8;margin-top:3px;">主型 · 温区 · 12月体感</div></td>${rowClimate}</tr>
          <tr><td><div>5. 游玩体验 ✨</div><div style="font-size:10.5px;color:#A78BFA;margin-top:3px;">景观遗产 · 地标 · 旅拍舒适度</div></td>${rowTravel}</tr>
        </tbody>
      </table>
    </div>

    <div class="score4d-grid">${scoreCardsHtml}</div>

    <div class="card">
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
        <strong style="font-size:14.5px;">🧩 核心 50 国严格双边签证差异矩阵（${destList.length} 国）</strong>
        <div style="display:flex;gap:7px;flex-wrap:wrap;align-items:center;">
          <input type="search" id="compare-dest-search" value="${esc(state.compareFilter.search)}" placeholder="搜目的国…" class="select-pill" style="width:155px;" />
          <select class="select-pill" id="compare-region-select" aria-label="按大洲筛选目的国">
            ${Object.entries(REGION_LABELS).map(([k, lbl]) => `<option value="${k}" ${state.compareFilter.region === k ? 'selected' : ''}>${esc(lbl)}</option>`).join('')}
          </select>
          <button type="button" class="chip ${state.compareFilter.diffOnly ? 'active' : ''}" data-toggle-compare-diff="1">
            ${state.compareFilter.diffOnly ? '✓ 仅看差异' : '仅看差异'}
          </button>
        </div>
      </div>
      <div class="cmp-table-wrap">
        <table class="cmp-table">
          <thead>
            <tr>
              <th>目的国</th>
              ${items.map((it) => `<th>${esc(it.country.nameZh)} (${esc(it.country.code)})</th>`).join('')}
            </tr>
          </thead>
          <tbody>
            ${destList
              .map(
                (dest) => `
                <tr>
                  <td><button type="button" style="font-weight:700;text-align:left;" data-open-drawer="${esc(dest.code)}">${esc(dest.nameZh)} <span style="font-size:10.5px;color:#64748B;">${esc(dest.code)}</span></button></td>
                  ${items
                    .map((it) => {
                      const st = getVisaStatus(it.country.code, dest.code, visaMatrix);
                      const vm = VISA_META[st] || VISA_META.UNVERIFIED;
                      return `<td><span class="matrix-cell-pill status-${st}">${esc(vm.short)}</span></td>`;
                    })
                    .join('')}
                </tr>
              `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderGlobalScoreRankings(state) {
  const view = state.globalScoreView || 'overall';
  const sorters = {
    overall: (a, b) => (b.metrics.overall || 0) - (a.metrics.overall || 0),
    compare5d: (a, b) => (b.metrics.compare5D.total || 0) - (a.metrics.compare5D.total || 0),
    travel: (a, b) => (b.metrics.compare5D.travel || 0) - (a.metrics.compare5D.travel || 0),
    tax: (a, b) => (b.metrics.sub.tax || 0) - (a.metrics.sub.tax || 0),
    money: (a, b) => (b.metrics.sub.money || 0) - (a.metrics.sub.money || 0),
    mobility: (a, b) => (b.metrics.mobilityTotal || 0) - (a.metrics.mobilityTotal || 0),
  };
  const sorted = [...state.ranked].sort(sorters[view] || sorters.overall);
  const customW = isCustomWeights(state.weights, state.meta.defaultWeights);

  return `
    <div class="card">
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
        <div>
          <strong style="font-size:15.5px;">🏆 Global Score 多视角总榜（WOS 28/20/24/14/14 + 五维 + 置信度）</strong>
          <div style="font-size:11.5px;color:#94A3B8;margin-top:2px;">仅展示 50 个已核实核心国；其余 149 个区域因双边与宏观字段待核实（UNVERIFIED）不参与强行排名。</div>
        </div>
        ${customW ? '<span class="pill pill-amber">🎚️ 自定义权重生效中</span>' : '<span class="pill pill-green">WOS 默认权重 28/20/24/14/14</span>'}
      </div>

      <div class="filter-chip-row" style="margin-bottom:12px;">
        ${[
          ['overall', 'WOS 综合排名'],
          ['compare5d', '五维 100 分排名'],
          ['travel', '游玩体验排名'],
          ['mobility', '全球流动度'],
          ['tax', '合法税务友好'],
          ['money', '赚钱速度'],
        ]
          .map(
            ([k, lbl]) =>
              `<button type="button" class="chip ${view === k ? 'active' : ''}" data-score-view="${k}">${lbl}</button>`
          )
          .join('')}
      </div>

      <div class="cmp-table-wrap">
        <table class="cmp-table">
          <thead>
            <tr>
              <th>#</th>
              <th>国家</th>
              <th>WOS 综合</th>
              <th>五维/100</th>
              <th>游玩/20</th>
              <th>流动度</th>
              <th>税务友好</th>
              <th>赚钱速</th>
              <th>数据置信度</th>
            </tr>
          </thead>
          <tbody>
            ${sorted
              .map(
                ({ country, metrics }, idx) => `
                <tr>
                  <td class="mono" style="color:${idx < 5 ? '#FBBF24' : '#94A3B8'};font-weight:800;">#${idx + 1}</td>
                  <td><button type="button" style="font-weight:800;" data-open-drawer="${esc(country.code)}">${esc(country.nameZh)} (${esc(country.code)})</button></td>
                  <td class="mono" style="color:#34D399;font-weight:800;">${metrics.overall}</td>
                  <td class="mono" style="color:#38BDF8;font-weight:800;">${metrics.compare5D.total}</td>
                  <td class="mono" style="color:#A78BFA;font-weight:800;">${metrics.compare5D.travel}</td>
                  <td class="mono">${metrics.mobilityTotal}</td>
                  <td class="mono">${metrics.sub.tax}</td>
                  <td class="mono">${metrics.sub.money}</td>
                  <td><span class="prov-badge prov-${esc(metrics.confidence.level)}">${metrics.confidence.pct}% · ${esc(metrics.confidence.level)}</span></td>
                </tr>
              `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

export function renderDiscoverPage(state) {
  const mode = state.discoverMode || 'compare';
  const { wallFilter, ranked, meta, fx, coreCountries } = state;
  const list = filterWallList(state);
  const anchor = state.mapAnchorCode || 'CN';
  const gold = fx.goldBenchmark || { xauUsdPerOz: 2665, xauChangeYtdPct: 24.8 };
  const goldCnyPerGram = convertAmount(gold.xauUsdPerOz / 31.1035, 'USD', 'CNY', fx.rates);

  return `
    <section class="hero-banner stagger-in" style="--stagger:0ms;">
      <div class="hero-copy">
        <span class="hero-eyebrow">ARARA GLOBAL 2.0 · DATA & CALCULATOR INTELLIGENCE TERMINAL</span>
        <h1 class="hero-title">全球身份、护照矩阵与五维生活情报终端</h1>
        <p class="hero-desc">
          纯数据、计算器、比较系统与无边界地图驱动（不含 AI 聊天顾问）。支持 199 区域分片索引、50 核心国精确双边矩阵与五维 100 分（汇率·物价·幸福·气候·游玩体验）透明横评。
        </p>
        <div class="hero-actions">
          <button type="button" class="btn ${mode === 'compare' ? 'btn-primary' : 'btn-blue'} btn-sm" data-discover-mode="compare">⚖️ 五维对比台（默认中国）</button>
          <button type="button" class="btn ${mode === 'explore' ? 'btn-primary' : 'btn-ghost'} btn-sm" data-discover-mode="explore">🗺️ 无边界地图与护照墙</button>
          <button type="button" class="btn ${mode === 'rankings' ? 'btn-primary' : 'btn-ghost'} btn-sm" data-discover-mode="rankings">🏆 Global Score 多视角总榜</button>
        </div>
      </div>
      <div class="hero-mascot-wrap">
        <div class="mascot-medallion lg">
          <img src="./src/assets/arara/${mode === 'compare' ? 'arara_compare_hd.png' : 'arara_navigator_hd.png'}?v=${ASSET_VER}" alt="Arara 领航徽章" />
        </div>
      </div>
    </section>

    ${
      mode === 'compare'
        ? renderFiveDCompareSection(state)
        : mode === 'rankings'
        ? renderGlobalScoreRankings(state)
        : `
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
        <span style="font-size:12px;font-weight:800;color:#CBD5E1;">🌍 地图锚点护照：</span>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          ${['CN', 'SG', 'AE', 'JP', 'US', 'BR']
            .map((code) => {
              const c = state.profilesMap[code];
              return c ? `<button type="button" class="chip ${anchor === code ? 'active' : ''}" data-map-anchor="${code}">${esc(c.nameZh)} (${code})</button>` : '';
            })
            .join('')}
          <select id="wall-map-anchor-select" class="select-pill" style="padding:5px 9px;font-size:11.5px;" aria-label="地图锚点护照">
            ${coreCountries.map((c) => `<option value="${esc(c.code)}" ${c.code === anchor ? 'selected' : ''}>锚点：${esc(c.nameZh)} (${esc(c.code)})</option>`).join('')}
          </select>
        </div>
      </div>

      <div id="slot-wall-map">${renderWallMapInner(state)}</div>

      <div class="filter-panel">
        <div class="filter-top-row">
          <div class="search-box">
            <span aria-hidden="true">🔍</span>
            <input type="search" id="wall-search-input" value="${esc(wallFilter.search)}" placeholder="搜 50 核心国、ISO 代码、城市或标签…" aria-label="搜索国家" />
          </div>
          <select class="select-pill" id="wall-sort-select" aria-label="排序方式">
            <option value="overall" ${wallFilter.sort === 'overall' ? 'selected' : ''}>WOS 综合分排序</option>
            <option value="compare5d" ${wallFilter.sort === 'compare5d' ? 'selected' : ''}>五维 100 分排序</option>
            <option value="travel" ${wallFilter.sort === 'travel' ? 'selected' : ''}>游玩体验排序</option>
            <option value="mobility" ${wallFilter.sort === 'mobility' ? 'selected' : ''}>全球流动度排序</option>
            <option value="tax" ${wallFilter.sort === 'tax' ? 'selected' : ''}>合法税务友好度</option>
            <option value="money" ${wallFilter.sort === 'money' ? 'selected' : ''}>赚钱速度排序</option>
          </select>
        </div>

        <div class="filter-chip-row">
          <span class="filter-label">封面色</span>
          ${Object.entries(COVER_LABELS)
            .map(([k, lbl]) => `<button type="button" class="chip ${wallFilter.cover === k ? 'active' : ''}" data-wall-cover="${k}">${k === 'all' ? '' : `<i class="color-swatch swatch-${k}"></i>`}${esc(lbl)}</button>`)
            .join('')}
        </div>
        <div class="filter-chip-row">
          <span class="filter-label">大洲</span>
          ${Object.entries(REGION_LABELS)
            .map(([k, lbl]) => `<button type="button" class="chip ${wallFilter.region === k ? 'active' : ''}" data-wall-region="${k}">${esc(lbl)}</button>`)
            .join('')}
        </div>
        <div class="filter-chip-row">
          <span class="filter-label">联盟</span>
          ${BLOC_CHIPS.map((b) => `<button type="button" class="chip ${wallFilter.bloc === b.id ? 'active' : ''}" data-wall-bloc="${b.id}">${esc(b.label)}</button>`).join('')}
        </div>

        <div id="slot-visa-bar">
          ${renderVisaStepBar({ activeValue: wallFilter.minMobility || 0, matchedCount: list.length, totalCount: ranked.length })}
        </div>
      </div>

      <div class="wall-stats-bar">
        <span>核心核验库命中 <strong id="wall-hit-count" style="color:#F1F5F9;">${list.length}</strong> / ${ranked.length} 国（全部 199 区域请前往「Passport 中心」）</span>
        <button type="button" class="pill pill-blue" data-nav="passport">查看全部 199 区域分类 →</button>
      </div>

      <div id="slot-wall-grid" class="passport-grid">${renderWallGridInner(state, true)}</div>
    `
    }

    <div class="card-soft" style="margin-top:16px;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;">
      <div>
        <strong style="font-size:13px;">🪙 黄金 (XAU) 与本币购买力宏观对照位</strong>
        <span class="prov-badge prov-SECONDARY" style="margin-left:6px;">参考 / 非实盘</span>
        <div style="font-size:11.5px;color:#94A3B8;margin-top:3px;">
          XAU 现货参考：<strong class="mono" style="color:#FBBF24;">$${gold.xauUsdPerOz.toLocaleString()}/oz</strong>（约 <strong class="mono">¥${formatFxRate(goldCnyPerGram)}/克</strong> · 年内 +${gold.xauChangeYtdPct}%）
        </div>
      </div>
      <button type="button" class="btn btn-ghost btn-sm" data-nav="risk">查看全球风险与汇率波动监控 →</button>
    </div>

    <div class="disclaimer-box">
      <strong>数据口径与免责声明：</strong>${esc(meta.disclaimers.general)}
    </div>
  `;
}
