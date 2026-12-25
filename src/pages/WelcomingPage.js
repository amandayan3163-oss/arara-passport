/**
 * Tab 4: 迎客榜与全球开放度 (Welcoming & World Openness v2.0)
 * Uses Borderless WorldMap, HD Arara World Mascot, and zero-reload focus updates.
 */

import { esc } from '../components/PassportBook.js';
import { renderWosTrendSvg } from '../components/RadarChart.js';
import { renderWorldMapSvg } from '../components/WorldMap.js';
import { computeWelcomingBreakdown, REGION_LABELS, ASSET_VER } from '../engine/scoring.js';

export function renderWelcomingPage(state) {
  const { ranked, countries, countriesMap, visaMatrix, meta } = state;
  const focusCode = countriesMap[state.welcomingFocusCode] ? state.welcomingFocusCode : 'CN';
  const focusEntry = state.rankedMap[focusCode];
  const focusCountry = focusEntry.country;
  const breakdown = computeWelcomingBreakdown(focusCode, countries, visaMatrix);
  const regionFilter = state.welcomingRegion || 'all';

  const trend = meta.worldOpennessTrend;
  const latest = trend[trend.length - 1];
  const prev = trend[trend.length - 2];
  const wosDeltaPct = (((latest.wos - prev.wos) / prev.wos) * 100).toFixed(1);

  const sortedWelcome = [...ranked]
    .filter(({ country }) => regionFilter === 'all' || country.region === regionFilter)
    .sort((a, b) => b.metrics.welcomingGlobal - a.metrics.welcomingGlobal);

  const inboundMapSvg = renderWorldMapSvg({
    anchorCode: focusCode,
    selectedCode: state.drawerCountryCode || focusCode,
    countries,
    statusResolver: (origCode) => (origCode === focusCode ? 'SELF' : visaMatrix[origCode]?.[focusCode] || 'VR'),
    title: `反向迎客无边界地图：哪些护照可轻松入境 ${focusCountry.nameZh} (${focusCode})？`,
    showIslandFallback: true,
  });

  const regionAvgs = ['asia', 'africa', 'middle_east', 'americas', 'europe', 'oceania'].map((reg) => {
    const members = countries.filter((c) => c.region === reg);
    const avg = members.length
      ? Math.round(members.reduce((acc, c) => acc + c.mobility.welcomingGlobal, 0) / members.length)
      : 0;
    return { reg, label: REGION_LABELS[reg], avg, pct: Math.round((avg / 198) * 100) };
  });

  return `
    <section class="hero-banner">
      <div class="hero-copy">
        <span class="hero-eyebrow">🌍 Welcoming Rank & WOS · 反向迎客榜与全球开放度</span>
        <h1 class="hero-title">谁最欢迎全球旅人？一键看透边境开放度</h1>
        <p class="hero-desc">
          反向查看各国对全球 198 本护照的入境友好度（含马尔代夫、塞舌尔等满分迎客岛国），附 2018–2026 全球开放指数（WOS）趋势。
        </p>
        <div class="hero-actions">
          <button type="button" class="btn btn-primary btn-sm" data-welcome-focus="MV">🏝️ 马尔代夫（198 满分落地签）</button>
          <button type="button" class="btn btn-blue btn-sm" data-welcome-focus="SC">🇸🇨 塞舌尔（198 全员免签）</button>
          <button type="button" class="btn btn-ghost btn-sm" data-welcome-focus="CN">🇨🇳 中国大陆（免签扩容）</button>
        </div>
      </div>
      <img class="hero-mascot" src="./src/assets/arara/arara_world_hd.png?v=${ASSET_VER}" alt="Arara 拥抱地球领航员" />
    </section>

    <div class="two-col-grid" style="margin-bottom:16px;">
      <div class="card">
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;margin-bottom:8px;">
          <strong style="font-size:15px;">📈 全球开放指数趋势 (WOS)</strong>
          <span class="pill pill-green mono">2026 同比 +${wosDeltaPct}%</span>
        </div>
        ${renderWosTrendSvg(trend)}
        <div style="display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-top:8px;">
          <div class="pc-stat accent"><strong>${latest.wos.toLocaleString()}</strong><span>2026 WOS 指数</span></div>
          <div class="pc-stat blue"><strong>${latest.vfShare}%</strong><span>全球免签占比</span></div>
          <div class="pc-stat"><strong>${latest.evisaShare}%</strong><span>电子签占比</span></div>
        </div>
      </div>

      <div class="card">
        <strong style="font-size:15px;display:block;margin-bottom:10px;">🌐 六大区域平均迎客开放度</strong>
        ${regionAvgs
          .sort((a, b) => b.avg - a.avg)
          .map(
            (r) => `
            <div class="arara-bar-item">
              <div class="arara-bar-head">
                <span>${esc(r.label)}</span>
                <span class="mono" style="color:#0369A1;">平均 ${r.avg} / 198 (${r.pct}%)</span>
              </div>
              <div class="arara-bar-track">
                <div class="arara-bar-fill" style="width:${r.pct}%;background:linear-gradient(90deg,#58CC02,#1CB0F6);"></div>
              </div>
            </div>
          `
          )
          .join('')}
      </div>
    </div>

    <div class="card" style="margin-bottom:16px;">
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
        <div>
          <strong style="font-size:15px;">🎯 当前反向透视：${esc(focusCountry.nameZh)} (${esc(focusCode)}) · 迎客 ${focusCountry.mobility.welcomingGlobal} / 198（第 #${focusEntry.metrics.welcomingRank} 位）</strong>
          <div style="font-size:12px;font-weight:700;color:#64748B;">50 核心护照中共有 <strong>${breakdown.coreWelcoming} / ${breakdown.coreTotal}</strong>（${breakdown.openPct}%）免签/落地签/电子签入境</div>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" data-open-drawer="${esc(focusCode)}">打开 ${esc(focusCountry.nameZh)} 侧滑档案 →</button>
      </div>
      ${inboundMapSvg}
      <div class="visa-kpi-grid" style="margin-bottom:0;">
        <div class="visa-kpi vf"><strong>${breakdown.groups.VF.length}</strong><span>免签入境</span></div>
        <div class="visa-kpi voa"><strong>${breakdown.groups.VOA.length}</strong><span>落地签入境</span></div>
        <div class="visa-kpi eta"><strong>${breakdown.groups.ETA.length}</strong><span>电子签/eTA</span></div>
        <div class="visa-kpi vr"><strong>${breakdown.groups.VR.length}</strong><span>需提前签</span></div>
      </div>
    </div>

    <div class="card">
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
        <strong style="font-size:15px;">🏆 50 国迎客排行榜（点选切换上方反向地图）</strong>
        <div class="filter-chip-row">
          ${Object.entries(REGION_LABELS)
            .map(
              ([k, lbl]) =>
                `<button type="button" class="chip ${regionFilter === k ? 'active' : ''}" data-welcome-region="${k}">${esc(lbl)}</button>`
            )
            .join('')}
        </div>
      </div>
      <div>
        ${sortedWelcome
          .map(({ country, metrics }) => {
            const pct = Math.round((metrics.welcomingGlobal / 198) * 100);
            const active = country.code === focusCode;
            return `
              <div class="welcome-row" data-welcome-focus="${esc(country.code)}" style="${active ? 'border-color:#1CB0F6;background:#F0FAFF;' : ''}">
                <div class="welcome-rank-num ${metrics.welcomingRank <= 5 ? 'top' : ''}">#${metrics.welcomingRank}</div>
                <div style="min-width:130px;">
                  <div style="font-size:14.5px;font-weight:900;">${esc(country.nameZh)} (${esc(country.code)})</div>
                  <div style="font-size:11.5px;font-weight:700;color:#64748B;">${esc(country.nameEn)}</div>
                </div>
                <div style="flex:1;min-width:90px;">
                  <div class="arara-bar-track">
                    <div class="arara-bar-fill" style="width:${pct}%;background:${pct >= 75 ? '#58CC02' : pct >= 50 ? '#1CB0F6' : '#FF9600'};"></div>
                  </div>
                </div>
                <div class="mono" style="font-size:13.5px;font-weight:900;color:#0F172A;min-width:74px;text-align:right;">
                  ${metrics.welcomingGlobal} / 198
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    </div>
  `;
}
