/**
 * Tab 1 (默认首页): 首页 (ExplorePage moved to Home!)
 * - 1:1 Explorer Arara Sky Skyline Banner + White Pill Search Box ("探索全球，规划更好的生活")
 * - 4-Column Global KPI Strip (199 / 177 / 核心均值 / 2026)
 * - Featured Full-Width Animated "护照地图" Hero Bento Card (sonar radar ping + orbiting plane + sheen sweep!)
 * - Clean 2x3 Symmetrical Pastel Bento Grid: 居留规划 / 全球税务 / 生活城市 / 商业机会 / 全球风险 / 多籍规划
 * - ⭐ 全球护照对比 Your Global Comparison + 📰 全球动态 Global News
 */

import { esc } from '../components/PassportBook.js';
import { renderFlagSvg } from '../components/FlagIcon.js';
import {
  UI_ICONS,
  renderSkyHeroBanner,
  renderBentoIconSvg,
  renderScenicLandmarkSvg,
} from '../components/AraraVisuals.js';
import { renderPassportPage } from './PassportPage.js';
import { renderResidencyPage } from './ResidencyPage.js';
import { renderTaxPage } from './TaxPage.js';
import { renderLifestylePage } from './LifestylePage.js';
import { renderBusinessPage } from './BusinessPage.js';
import { renderRiskPage } from './RiskPage.js';

const SECONDARY_BENTO_MODULES = [
  { id: 'residency', cls: 'bento-residency', title: '居留规划', line1: '居留路线与', line2: '入籍方案' },
  { id: 'tax', cls: 'bento-tax', title: '全球税务', line1: '各国税率比较', line2: '与税务模拟' },
  { id: 'lifestyle', cls: 'bento-lifestyle', title: '生活城市', line1: '全球城市生活成本', line2: '与宜居指数' },
  { id: 'business', cls: 'bento-business', title: '商业机会', line1: '全球商业环境', line2: '与市场机会' },
  { id: 'risk', cls: 'bento-risk', title: '全球风险', line1: '国家风险评估', line2: '与预警提醒' },
  { id: 'plan-combo', cls: 'bento-passport', title: '多籍叠加', line1: '2–5本护照去重', line2: '与双籍提示', navAction: 'plan-combo' },
];

const STATIC_NEWS_FALLBACK = [
  {
    country: 'CN',
    icon: '🌐',
    title: '全球流动性与免签互免协定持续扩容',
    desc: '多国推进电子旅行授权 (eTA) 与互免签证便利化，跨国商务与旅居通达效率稳步提升。',
    date: '2026-12-24',
  },
  {
    country: 'PT',
    icon: '🏡',
    title: '欧洲与亚太数字游民及高才居留政策年度盘点',
    desc: '葡萄牙 IFICI 科研优惠、西班牙游民居留、新加坡 ONE Pass 与日本高度人才通道维持高关注度。',
    date: '2026-12-18',
  },
];

function renderExploreSearchHits(state) {
  const q = (state.exploreSearch || '').trim().toLowerCase();
  if (!q) return '';

  const countryHits = state.ranked
    .filter(({ country }) =>
      `${country.code} ${country.iso3} ${country.nameZh} ${country.nameEn} ${country.highlights.join(' ')}`
        .toLowerCase()
        .includes(q)
    )
    .slice(0, 5);

  const allModules = [
    { id: 'passport', title: '护照地图', line1: '交互式免签地图与航线动效', line2: '' },
    ...SECONDARY_BENTO_MODULES,
  ];
  const moduleHits = allModules.filter((m) => `${m.title} ${m.line1} ${m.line2}`.toLowerCase().includes(q));

  if (!countryHits.length && !moduleHits.length) {
    return `
      <div class="quick-search-results">
        <div style="padding:8px 10px;font-size:12.5px;color:#5B718F;font-weight:700;">
          未找到“${esc(state.exploreSearch)}”匹配的核心档案，可点击下方「护照地图」检索 199 国家与地区全索引。
        </div>
      </div>
    `;
  }

  return `
    <div class="quick-search-results">
      ${moduleHits
        .map(
          (m) => `
          <div class="qs-row" ${m.navAction ? `data-go-plan-combo="1"` : `data-go-explore-sub="${esc(m.id)}"`}>
            <div>
              <strong style="font-size:13.5px;">进入专题：${esc(m.title)}</strong>
              <div style="font-size:11px;color:#5B718F;">${esc(m.line1)}${esc(m.line2)}</div>
            </div>
            <span class="pill pill-blue">打开模块 →</span>
          </div>
        `
        )
        .join('')}
      ${countryHits
        .map(
          ({ country, metrics }) => `
          <div class="qs-row" data-open-country="${esc(country.code)}">
            <div style="display:flex;align-items:center;gap:9px;">
              ${renderFlagSvg(country.code, 'sm')}
              <div>
                <strong style="font-size:13.5px;">${esc(country.nameZh)} (${esc(country.code)})</strong>
                <div style="font-size:11px;color:#5B718F;">综合 ${metrics.overall}/100 · 免签 ${metrics.mobilityTotal} 地 · 五维 ${metrics.compare5D.total}/100</div>
              </div>
            </div>
            <span class="pill pill-green">详情 →</span>
          </div>
        `
        )
        .join('')}
    </div>
  `;
}

export function renderExplorePage(state) {
  if (state.exploreSub === 'passport') return renderPassportPage(state);
  if (state.exploreSub === 'residency') return renderResidencyPage(state);
  if (state.exploreSub === 'tax') return renderTaxPage(state);
  if (state.exploreSub === 'lifestyle') return renderLifestylePage(state);
  if (state.exploreSub === 'business') return renderBusinessPage(state);
  if (state.exploreSub === 'risk') return renderRiskPage(state);

  const topMobility = Math.max(...state.ranked.map((r) => r.metrics.mobilityTotal || 0));
  const avgFreedom = (
    state.ranked.reduce((acc, r) => acc + (r.metrics.overall || 0), 0) / Math.max(1, state.ranked.length)
  ).toFixed(1);

  const showcaseCodes = ['BR', 'PT', 'SG'].filter((c) => state.rankedMap[c]);

  const riskShard = state.shards.risk;
  const newsItems = riskShard?.timeline
    ? riskShard.timeline.slice(0, 2).map((t) => ({
        country: t.country,
        icon: '🌐',
        title: `${state.profilesMap[t.country]?.nameZh || t.country} · ${t.tag || '全球动态'}`,
        desc: t.event || t.title || '',
        date: t.date,
      }))
    : STATIC_NEWS_FALLBACK;

  return `
    ${renderSkyHeroBanner({
      variant: 'home',
      searchBtnVariant: 'outline',
      titleHtml: '探索全球，<br/>规划更好的生活',
      subtitle: '地图 · 居留 · 税务 · 生活 · 商业 · 风险',
      searchId: 'explore-search-input',
      searchValue: state.exploreSearch || '',
      searchPlaceholder: '搜索国家、城市、护照地图或居留方案...',
      searchSubmitAction: 'explore',
    })}

    ${renderExploreSearchHits(state)}

    <!-- 4-Column KPI Strip -->
    <section class="kpi-4-card" aria-label="全球核心数据概览">
      <div class="kpi-cell">
        <span class="kpi-ico" style="color:#1379F0;">${UI_ICONS.globeBlue}</span>
        <strong class="kpi-num mono">${state.countriesIndex.length}</strong>
        <span class="kpi-lbl">国家和地区</span>
      </div>
      <div class="kpi-cell">
        <span class="kpi-ico" style="color:#1379F0;">${UI_ICONS.starBlue}</span>
        <strong class="kpi-num mono">${topMobility}</strong>
        <span class="kpi-lbl">最高免签地</span>
      </div>
      <div class="kpi-cell">
        <span class="kpi-ico" style="color:#1379F0;">${UI_ICONS.barsBlue}</span>
        <strong class="kpi-num mono">${avgFreedom}</strong>
        <span class="kpi-lbl">核心综合均值</span>
      </div>
      <div class="kpi-cell">
        <span class="kpi-ico" style="color:#1379F0;">${UI_ICONS.idCardBlue}</span>
        <strong class="kpi-num mono">2026</strong>
        <span class="kpi-lbl">数据快照年份</span>
      </div>
    </section>

    <!-- Featured "护照地图" White Spotlight + 2x3 Watercolor Pastel Bento Grid -->
    <section class="bento-6-grid" aria-label="全球智能模块">
      <button type="button" class="bento-card bento-map-hero is-featured" data-go-explore-sub="passport">
        <div class="bento-ico">${renderBentoIconSvg('map')}</div>
        <div class="bento-copy">
          <strong class="bento-featured-title">护照地图</strong>
          <div class="map-featured-pill-bar">
            <span class="map-live-dot" aria-hidden="true"></span>
            <span>航线动效 · 主推</span>
          </div>
          <span class="bento-featured-desc">交互式无边界免签世界地图 · 实时航线光弧 · 199 区域全索引</span>
        </div>
        <span class="bento-go-cta" aria-hidden="true">
          <span class="go-ripple"></span>
          <span class="go-ripple go-ripple-2"></span>
          <span class="go-core">
            <span class="go-txt">GO</span>
            <svg class="go-chev" width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="9 6 15 12 9 18"/></svg>
          </span>
        </span>
      </button>

      ${SECONDARY_BENTO_MODULES.map(
        (m) => `
        <button type="button" class="bento-card ${m.cls}" ${m.navAction ? `data-go-plan-combo="1"` : `data-go-explore-sub="${esc(m.id)}"`}>
          <div class="bento-ico">${renderBentoIconSvg(m.id)}</div>
          <div class="bento-copy">
            <strong>${esc(m.title)}</strong>
            <span>${esc(m.line1)}<br/>${esc(m.line2)}</span>
          </div>
          <span class="bento-go bento-go-outline" aria-hidden="true">→</span>
        </button>
      `
      ).join('')}
    </section>

    <!-- ⭐ 全球护照对比 Your Global Comparison -->
    <section class="white-card">
      <div class="section-head">
        <span class="section-title">⭐ 全球护照对比 <span class="section-sub">Your Global Comparison</span></span>
        <button type="button" class="section-link" data-nav="compare">查看全部 →</button>
      </div>

      <div class="scenic-mini-trio">
        ${showcaseCodes
          .map((code) => {
            const { country, metrics } = state.rankedMap[code];
            return `
              <article class="scenic-mini-card" data-open-country="${esc(country.code)}">
                <div class="smc-top">
                  <div class="smc-head">
                    ${renderFlagSvg(country.code, 'sm')}
                    <div>
                      <strong>${esc(country.nameZh)}</strong>
                      <span>${esc(country.nameEn)}</span>
                    </div>
                  </div>
                  <div class="smc-score mono">${metrics.overall} <small>/100</small></div>
                  <div class="smc-delta">▲ 五维 ${metrics.compare5D.total} · ${metrics.mobilityTotal}免签</div>
                </div>
                <div class="smc-art">
                  ${renderScenicLandmarkSvg(country.code, 'mini')}
                </div>
              </article>
            `;
          })
          .join('')}
      </div>
    </section>

    <!-- 📰 全球动态 Global News -->
    <section class="white-card">
      <div class="section-head">
        <span class="section-title">📰 全球动态 <span class="section-sub">Global Policy & Mobility</span></span>
        <button type="button" class="section-link" data-go-explore-sub="risk">更多 →</button>
      </div>

      ${newsItems
        .map(
          (n) => `
          <div class="news-row" data-go-explore-sub="risk">
            <div class="news-thumb ${n.country ? 'is-flag' : ''}" aria-hidden="true">${n.country ? renderFlagSvg(n.country, 'lg') : n.icon}</div>
            <div class="news-body">
              <div class="news-title-line">
                <strong>${esc(n.title)}</strong>
                <span class="news-date">● ${esc(n.date)}</span>
              </div>
              <div class="news-desc">${esc(n.desc)}</div>
            </div>
          </div>
        `
        )
        .join('')}
    </section>
  `;
}
