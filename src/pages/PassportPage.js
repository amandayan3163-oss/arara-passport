/**
 * Featured Sub-Page (under 首页): 护照地图 (Interactive Animated Passport Flight-Arc Map)
 * - Quick 1-tap Passport Anchor Switcher pills (CN / SG / PT / JP / BR / AE + all 50 selector)
 * - Live KPI Roll-up Bar (免签 / 落地签 / eTA / 总通达)
 * - Animated Borderless World Map with Curved Flight Arcs & Sonar Pulse Rings
 * - Pure Click-Only Visa Step Bar + 50 Core Passports Grid + 199 Territory Index + Welcoming Trend
 */

import { esc, renderPassportBook } from '../components/PassportBook.js';
import { renderFlagSvg } from '../components/FlagIcon.js';
import { renderSkyHeroBanner } from '../components/AraraVisuals.js';
import { renderWorldMapSvg } from '../components/WorldMap.js';
import { renderVisaStepBar } from '../components/VisaStepBar.js';
import { renderWosTrendSvg } from '../components/RadarChart.js';
import { getVisaStatus, computeWelcomingBreakdown } from '../services/visaService.js';
import { REGION_LABELS, COVER_LABELS } from '../services/scoreService.js';

const QUICK_ANCHOR_CODES = ['CN', 'SG', 'PT', 'JP', 'BR', 'AE'];

export function filterWallList(state) {
  const { ranked, wallFilter } = state;
  const q = (wallFilter.search || '').trim().toLowerCase();

  const list = ranked.filter(({ country, metrics }) => {
    if (wallFilter.cover !== 'all' && country.coverColor !== wallFilter.cover) return false;
    if (wallFilter.region !== 'all' && country.region !== wallFilter.region) return false;
    if ((metrics.mobilityTotal || 0) < (wallFilter.minMobility || 0)) return false;
    if (q) {
      const hay = `${country.code} ${country.iso3} ${country.nameZh} ${country.nameEn} ${country.highlights.join(' ')}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  list.sort((a, b) => (b.metrics.mobilityTotal || 0) - (a.metrics.mobilityTotal || 0));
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
    title: `持 ${anchorCountry.nameZh} (${anchorCountry.code}) 护照全球航线与免签分布`,
    showIslandFallback: true,
    showFlightArcs: true,
  });
}

export function renderWallGridInner(state) {
  const list = filterWallList(state);
  if (!list.length) {
    return `<div class="white-card" style="grid-column:1/-1;text-align:center;color:#5B718F;">当前筛选条件下无匹配护照，<button type="button" class="section-link" data-reset-wall-filters="1">一键重置</button></div>`;
  }

  return list
    .map(({ country, metrics }) => {
      const inCompare = state.compareCodes.includes(country.code);
      return `
        <article class="white-card" style="padding:12px;display:flex;flex-direction:column;gap:9px;">
          <div style="display:flex;align-items:center;gap:10px;cursor:pointer;" data-open-country="${esc(country.code)}">
            ${renderPassportBook(country, 'sm')}
            <div style="min-width:0;flex:1;">
              <div style="display:flex;align-items:center;gap:6px;">
                ${renderFlagSvg(country.code, 'xs')}
                <strong style="font-size:14.5px;">${esc(country.nameZh)}</strong>
                <span class="prov-badge prov-VERIFIED" style="margin-left:auto;">#${metrics.powerRank}</span>
              </div>
              <div style="font-size:11px;color:#5B718F;margin-top:2px;">${esc(country.nameEn)} · 综合 ${metrics.overall}/100</div>
              <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:5px;">
                <span class="pill pill-blue mono">免签 ${metrics.mobilityTotal} 地</span>
                <span class="pill pill-purple mono">五维 ${metrics.compare5D.total}/100</span>
              </div>
            </div>
          </div>
          <div style="display:flex;gap:6px;margin-top:auto;">
            <button type="button" class="btn btn-ghost btn-sm" style="flex:1;" data-map-anchor="${esc(country.code)}">✈️ 切至航线地图</button>
            <button type="button" class="btn ${inCompare ? 'btn-green' : 'btn-soft'} btn-sm" style="flex:1;" data-toggle-compare="${esc(country.code)}">
              ${inCompare ? '✓ 已在对比台' : '+ 加入对比'}
            </button>
          </div>
        </article>
      `;
    })
    .join('');
}

function renderAtlas199Section(state) {
  const f = state.atlasFilter || { search: '', region: 'all', status: 'ALL' };
  const q = (f.search || '').trim().toLowerCase();

  const verCount = state.countriesIndex.filter((x) => x.dataStatus === 'VERIFIED').length;
  const unverCount = state.countriesIndex.length - verCount;

  const filtered = state.countriesIndex.filter((item) => {
    if (f.region !== 'all' && item.region !== f.region) return false;
    if (f.status !== 'ALL' && item.dataStatus !== f.status) return false;
    if (q) {
      const hay = `${item.code} ${item.iso3} ${item.nameZh} ${item.nameEn}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });

  return `
    <div class="white-card">
      <div class="section-head">
        <span class="section-title">🌐 199 国家与地区全索引</span>
        <div style="display:flex;gap:5px;flex-wrap:wrap;">
          <span class="prov-badge prov-VERIFIED">已核验核心：${verCount}</span>
          <span class="prov-badge prov-UNVERIFIED">待录入骨架：${unverCount}</span>
        </div>
      </div>

      <div class="two-col-grid" style="margin-bottom:10px;">
        <div class="form-field" style="margin-bottom:0;">
          <input type="search" id="atlas199-search" value="${esc(f.search)}" placeholder="搜索 199 区域中文名、英文或 ISO 代码（如 CN / NOR / 挪威）…" />
        </div>
        <div class="chip-row">
          ${['ALL', 'VERIFIED', 'UNVERIFIED']
            .map(
              (st) =>
                `<button type="button" class="chip ${f.status === st ? 'active' : ''}" data-atlas-status="${st}">${
                  st === 'ALL' ? '全部 199' : st === 'VERIFIED' ? '50 已核验' : '149 待核实'
                }</button>`
            )
            .join('')}
        </div>
      </div>

      <div class="pastel-table-wrap" style="max-height:380px;overflow-y:auto;">
        <table class="pastel-table">
          <thead>
            <tr>
              <th>国家 / 地区</th>
              <th>大洲</th>
              <th>免签通达</th>
              <th>数据状态</th>
            </tr>
          </thead>
          <tbody>
            ${filtered
              .map((item) => {
                const isVer = item.dataStatus === 'VERIFIED';
                return `
                  <tr ${isVer ? `data-open-country="${esc(item.code)}" style="cursor:pointer;"` : ''}>
                    <td>
                      <div style="display:flex;align-items:center;gap:7px;">
                        ${renderFlagSvg(item.code, 'xs')}
                        <div>
                          <strong>${esc(item.nameZh)}</strong>
                          <span style="font-size:11px;color:#5B718F;"> · ${esc(item.code)} / ${esc(item.iso3)}</span>
                        </div>
                      </div>
                    </td>
                    <td>${esc(REGION_LABELS[item.region] || item.region)}</td>
                    <td class="mono">${isVer && item.mobilityTotal !== null ? `${item.mobilityTotal} 地` : '—（未编造）'}</td>
                    <td><span class="prov-badge prov-${esc(item.dataStatus)}">${isVer ? 'VERIFIED · 可查看' : 'UNVERIFIED · 待录入'}</span></td>
                  </tr>
                `;
              })
              .join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}

function renderWelcomingSection(state) {
  const focusCode = state.welcomingFocusCode || 'CN';
  const focusCountry = state.profilesMap[focusCode] || state.coreCountries[0];
  const wb = computeWelcomingBreakdown(focusCode, state.coreCountries, state.visaMatrix);
  const trend = state.shards.visaSummary?.wosTrend || [
    { year: 2021, wos: 16240, vfShare: 41 },
    { year: 2022, wos: 19810, vfShare: 50 },
    { year: 2023, wos: 21390, vfShare: 54 },
    { year: 2024, wos: 21980, vfShare: 55 },
    { year: 2025, wos: 22410, vfShare: 56 },
    { year: 2026, wos: 22760, vfShare: 57 },
  ];

  return `
    <div class="white-card">
      <div class="section-head">
        <span class="section-title">🤝 全球迎客开放度与趋势</span>
        <select class="select-pill" id="welcoming-select">
          ${state.coreCountries
            .map(
              (c) => `<option value="${esc(c.code)}" ${c.code === focusCode ? 'selected' : ''}>查看 ${esc(c.nameZh)} 对外开放度</option>`
            )
            .join('')}
        </select>
      </div>
      <div class="alert-card alert-blue" style="margin-bottom:10px;">
        <strong>${esc(focusCountry.nameZh)}</strong> 全球迎客开放度覆盖 <strong>${focusCountry.mobility.welcomingGlobal}</strong> 个国家/地区；在 50 核心护照样本中对 <strong>${wb.openCoreCount}</strong> 本护照提供免签/落地签/电子签便利。
      </div>
      ${renderWosTrendSvg(trend)}
    </div>
  `;
}

export function renderPassportPage(state) {
  const sub = state.passportSubtab || 'wall';
  const list = filterWallList(state);
  const anchor = state.mapAnchorCode || 'CN';
  const anchorObj = state.profilesMap[anchor] || state.coreCountries[0];
  const m = anchorObj.mobility;
  const totalMob = m.vf + m.voa + m.eta;

  return `
    ${renderSkyHeroBanner({
      titleHtml: '护照地图',
      subtitle: '实时免签航线动效 · 50 核心矩阵 · 199 区域索引',
      backAction: 'home',
      compact: true,
    })}

    <div class="seg-4-card" style="grid-template-columns:repeat(3,1fr);">
      <button type="button" class="seg-tab ${sub === 'wall' ? 'active' : ''}" data-passport-sub="wall">
        <span class="seg-ico">🗺️</span><span>航线护照地图</span>
      </button>
      <button type="button" class="seg-tab ${sub === 'atlas199' ? 'active' : ''}" data-passport-sub="atlas199">
        <span class="seg-ico">🌐</span><span>199 区域全索引</span>
      </button>
      <button type="button" class="seg-tab ${sub === 'welcoming' ? 'active' : ''}" data-passport-sub="welcoming">
        <span class="seg-ico">🤝</span><span>迎客开放度</span>
      </button>
    </div>

    ${
      sub === 'atlas199'
        ? renderAtlas199Section(state)
        : sub === 'welcoming'
        ? renderWelcomingSection(state)
        : `
          <!-- Quick 1-Tap Anchor Pills + Live KPI Strip -->
          <div class="white-card" style="padding:12px;">
            <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:9px;">
              <strong style="font-size:13.5px;">✈️ 一键切换出发护照（查看实时航线与免签色块）</strong>
              <select id="wall-map-anchor-select" class="select-pill" style="padding:5px 9px;font-size:12px;">
                ${state.coreCountries
                  .map(
                    (c) => `<option value="${esc(c.code)}" ${c.code === anchor ? 'selected' : ''}>${esc(c.nameZh)} (${esc(c.code)}) · ${c.mobility.vf + c.mobility.voa + c.mobility.eta} 地</option>`
                  )
                  .join('')}
              </select>
            </div>
            <div class="country-pill-row" style="margin-bottom:10px;">
              ${QUICK_ANCHOR_CODES.filter((c) => state.profilesMap[c])
                .map((c) => {
                  const co = state.profilesMap[c];
                  return `
                    <button type="button" class="cpill ${c === anchor ? 'active' : ''}" style="padding:5px 11px;" data-map-anchor="${esc(c)}">
                      ${renderFlagSvg(c, 'xs')}
                      <span class="cp-zh" style="font-size:12.5px;">${esc(c === 'CN' ? '中国' : co.nameZh)}</span>
                    </button>
                  `;
                })
                .join('')}
            </div>

            <div class="kpi-4-card" id="map-anchor-kpi" style="box-shadow:none;background:#F6FAFF;">
              <div class="kpi-cell"><strong class="kpi-num mono" style="color:#16A34A;">${m.vf}</strong><span class="kpi-lbl">直接免签</span></div>
              <div class="kpi-cell"><strong class="kpi-num mono" style="color:#1379F0;">${m.voa}</strong><span class="kpi-lbl">落地签</span></div>
              <div class="kpi-cell"><strong class="kpi-num mono" style="color:#D97706;">${m.eta}</strong><span class="kpi-lbl">电子授权</span></div>
              <div class="kpi-cell"><strong class="kpi-num mono" style="color:#0F1F38;">${totalMob}</strong><span class="kpi-lbl">总通达/198</span></div>
            </div>
          </div>

          <div id="slot-wall-map">${renderWallMapInner(state)}</div>

          <div id="slot-visa-bar">
            ${renderVisaStepBar({
              activeValue: state.wallFilter.minMobility || 0,
              matchedCount: list.length,
              totalCount: state.ranked.length,
            })}
          </div>

          <div class="white-card" style="padding:12px;">
            <div class="form-field" style="margin-bottom:8px;">
              <input type="search" id="wall-search-input" value="${esc(state.wallFilter.search || '')}" placeholder="搜索护照名称、城市或标签…" />
            </div>
            <div class="chip-row" style="margin-bottom:6px;">
              ${Object.entries(COVER_LABELS)
                .map(
                  ([k, lbl]) =>
                    `<button type="button" class="chip ${state.wallFilter.cover === k ? 'active' : ''}" data-wall-cover="${k}">${esc(lbl)}</button>`
                )
                .join('')}
            </div>
            <div class="chip-row">
              ${Object.entries(REGION_LABELS)
                .map(
                  ([k, lbl]) =>
                    `<button type="button" class="chip ${state.wallFilter.region === k ? 'active' : ''}" data-wall-region="${k}">${esc(lbl)}</button>`
                )
                .join('')}
            </div>
          </div>

          <div id="slot-wall-grid" class="two-col-grid">
            ${renderWallGridInner(state)}
          </div>
        `
    }
  `;
}
