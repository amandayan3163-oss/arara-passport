/**
 * Tab 2: 规划 (PlanPage = 全球身份与护照规划中心)
 * - 1:1 Explorer Arara Sky Banner + Search Box
 * - 4-Item Segmented Card: 身份概览 | 多籍叠加 | 居留方案 | 税籍自测
 */

import { esc, renderPassportBook } from '../components/PassportBook.js';
import { renderFlagSvg } from '../components/FlagIcon.js';
import {
  UI_ICONS,
  renderSkyHeroBanner,
  renderEarthInsightCard,
} from '../components/AraraVisuals.js';
import { renderWorldMapSvg } from '../components/WorldMap.js';
import { optimizePassportCombo } from '../services/passportService.js';
import { getVisaStatus } from '../services/visaService.js';
import { renderResidencyPage } from './ResidencyPage.js';
import { renderTaxPage } from './TaxPage.js';

function shortZh(country) {
  return country.code === 'CN' ? '中国' : country.nameZh;
}

function getPlanTierMeta(country, overall) {
  if (overall >= 84) {
    return {
      medal: UI_ICONS.medalGold,
      text: country.code === 'SG' ? 'S级 · 全球顶级' : 'S级 · 顶尖身份',
    };
  }
  if (overall >= 72) {
    return {
      medal: UI_ICONS.medalBlue,
      text: country.code === 'PT' ? 'A级 · 欧盟黄金' : 'A级 · 强效身份',
    };
  }
  if (overall >= 58) {
    return {
      medal: UI_ICONS.medalBlue,
      text: country.code === 'CN' ? 'B级 · 发展潜力' : 'B级 · 进阶潜力',
    };
  }
  return { medal: UI_ICONS.medalBlue, text: 'C级 · 探索起步' };
}

function getPlanTaxShort(taxScore) {
  if (taxScore >= 82) return '属地免税';
  if (taxScore >= 58) return '税制适中';
  return '综合征税';
}

function getPlanResidencyShort(country) {
  const m = Number(country.tax?.residencySpeedMonths || 12);
  if (country.code === 'PT') return '欧盟黄金通道';
  if (m <= 4) return '极速审理';
  if (m <= 9) return '快速通道';
  return '长期审理';
}

function getShortHighlight(country) {
  const map = {
    CN: '供应链中心',
    PT: '欧盟27国通行',
    SG: '免签中美欧日',
    AE: '0%个税黄金签',
    JP: '高度人才永住',
    BR: '南美游民友好',
  };
  return map[country.code] || String(country.highlights?.[0] || '核心身份样本').slice(0, 7);
}

function renderStarsSvg(mob) {
  const count = mob >= 175 ? 5 : mob >= 155 ? 4 : mob >= 120 ? 3 : mob >= 80 ? 2 : 1;
  let out = '';
  for (let i = 0; i < count; i += 1) {
    out += `<svg width="13" height="13" viewBox="0 0 24 24" fill="#F5A623" aria-hidden="true"><polygon points="12,2.4 15,8.6 21.8,9.6 16.9,14.3 18.1,21 12,17.8 5.9,21 7.1,14.3 2.2,9.6 9,8.6"/></svg>`;
  }
  return `<div class="ptrio-stars" aria-label="${count}星通达度">${out}</div>`;
}

function renderDonutRingSvg(score, color) {
  const r = 15;
  const circ = 2 * Math.PI * r;
  const pct = Math.max(0, Math.min(100, Number(score) || 0));
  const offset = (circ * (1 - pct / 100)).toFixed(2);
  return `
    <div class="ptrio-donut" style="--ring-color:${color};">
      <svg viewBox="0 0 40 40" width="38" height="38" aria-hidden="true">
        <circle cx="20" cy="20" r="${r}" fill="none" stroke="#E5ECF5" stroke-width="4" />
        <circle cx="20" cy="20" r="${r}" fill="none" stroke="${color}" stroke-width="4"
          stroke-linecap="round" stroke-dasharray="${circ.toFixed(2)}" stroke-dashoffset="${offset}"
          transform="rotate(-90 20 20)" class="ptrio-donut-arc" />
      </svg>
      <span class="ptrio-donut-num mono">${pct}</span>
    </div>
  `;
}

function renderPlanSearchDropdown(state) {
  const q = (state.planSearch || '').trim().toLowerCase();
  if (!q) return '';

  const hits = state.ranked
    .filter(({ country }) => {
      const hay = `${country.code} ${country.iso3} ${country.nameZh} ${country.nameEn} ${country.highlights.join(' ')} ${country.livingAndMoney.immigrationPath}`.toLowerCase();
      return hay.includes(q);
    })
    .slice(0, 6);

  if (!hits.length) {
    return `
      <div class="quick-search-results">
        <div style="padding:8px 10px;font-size:12.5px;color:#5B718F;font-weight:700;">
          未在 50 核心身份库中找到“${esc(state.planSearch)}”，可前往「首页 → 护照地图」检索 199 区域全索引。
        </div>
      </div>
    `;
  }

  return `
    <div class="quick-search-results">
      ${hits
        .map(
          ({ country, metrics }) => `
          <div class="qs-row" data-open-country="${esc(country.code)}">
            <div style="display:flex;align-items:center;gap:9px;">
              ${renderFlagSvg(country.code, 'sm')}
              <div>
                <strong style="font-size:13.5px;">${esc(country.nameZh)} (${esc(country.code)})</strong>
                <div style="font-size:11px;color:#5B718F;">免签 ${metrics.mobilityTotal} 地 · 身份综合 ${metrics.overall}/100 · 税务效率 ${metrics.sub.tax}</div>
              </div>
            </div>
            <span class="pill pill-blue">查看档案 →</span>
          </div>
        `
        )
        .join('')}
    </div>
  `;
}

const PLAN_COL_THEMES = [
  {
    tint: 'tint-blue',
    cart: UI_ICONS.cartOrange,
    smile: UI_ICONS.smileGreen,
    taxColor: '#F58220',
    resColor: '#F58220',
    ringColor: '#F58220',
  },
  {
    tint: 'tint-lavender',
    cart: UI_ICONS.cartPurple,
    smile: UI_ICONS.smileAmber,
    taxColor: '#9362F7',
    resColor: '#8B5CF6',
    ringColor: '#8B5CF6',
  },
  {
    tint: 'tint-peach',
    cart: UI_ICONS.cartGreen,
    smile: UI_ICONS.smileOrange,
    taxColor: '#22C55E',
    resColor: '#EAB308',
    ringColor: '#DFB13B',
  },
];

function renderPlanOverviewTab(state) {
  const codes = (state.identityTrioCodes || ['CN', 'PT', 'SG']).filter((c) => state.rankedMap[c]).slice(0, 3);
  while (codes.length < 3) {
    const fb = ['CN', 'PT', 'SG', 'BR', 'AE'].find((c) => !codes.includes(c) && state.rankedMap[c]);
    if (!fb) break;
    codes.push(fb);
  }

  const entries = codes.map((c) => state.rankedMap[c]);

  const trioHtml = entries
    .map(({ country, metrics }, idx) => {
      const theme = PLAN_COL_THEMES[idx % 3];
      const tier = getPlanTierMeta(country, metrics.overall || 0);
      const mobPct = Math.min(98, Math.max(15, Math.round(((metrics.mobilityTotal || 0) / 198) * 100)));
      const taxPct = Math.max(18, Math.min(96, metrics.sub.tax || 55));
      const resPct = Math.max(16, Math.min(92, metrics.sub.residency || 50));

      return `
        <article class="trio-col plan-trio-col ${theme.tint}">
          <div class="ptrio-head" data-open-country="${esc(country.code)}" role="button" tabindex="0">
            ${renderFlagSvg(country.code, 'md')}
            <div class="ptrio-names">
              <div class="ptrio-zh">${esc(shortZh(country))}</div>
              <div class="ptrio-en">${esc(country.nameEn)}</div>
            </div>
          </div>

          <div class="ptrio-tier-line">
            ${tier.medal}
            <span>${esc(tier.text)}</span>
          </div>

          <div class="ptrio-box ptrio-mob-box" data-open-country="${esc(country.code)}">
            ${renderStarsSvg(metrics.mobilityTotal || 0)}
            <div class="ptrio-mob-big mono">${metrics.mobilityTotal}地免签</div>
            <div class="ptrio-mob-foot">
              <span>全球第${metrics.powerRank}档</span>
              <span class="mono">${mobPct}%</span>
            </div>
          </div>

          <div class="ptrio-box">
            <div class="ptrio-lbl">${theme.cart}<span>税务效率</span></div>
            <div class="ptrio-bar-track">
              <div class="ptrio-bar-fill" style="width:${taxPct}%;background:${theme.taxColor};"></div>
            </div>
            <div class="ptrio-cap">${esc(getPlanTaxShort(metrics.sub.tax || 60))}</div>
          </div>

          <div class="ptrio-box">
            <div class="ptrio-lbl">${theme.smile}<span>居留友好</span></div>
            <div class="ptrio-dot-track">
              <div class="ptrio-dot-fill" style="width:${resPct}%;background:${theme.resColor};"></div>
              <span class="ptrio-dot-knob" style="left:${resPct}%;border-color:${theme.resColor};"></span>
            </div>
            <div class="ptrio-cap">${esc(getPlanResidencyShort(country))}</div>
          </div>

          <div class="ptrio-box ptrio-score-box" data-open-country="${esc(country.code)}">
            ${renderDonutRingSvg(metrics.overall || 0, theme.ringColor)}
            <div class="ptrio-score-copy">
              <div class="ptrio-score-val mono"><strong>${metrics.overall}</strong><small>/100</small></div>
              <div class="ptrio-score-tag">${esc(getShortHighlight(country))}</div>
            </div>
          </div>
        </article>
      `;
    })
    .join('');

  const topMob = [...entries].sort((a, b) => (b.metrics.mobilityTotal || 0) - (a.metrics.mobilityTotal || 0))[0];
  const topTax = [...entries].sort((a, b) => (b.metrics.sub.tax || 0) - (a.metrics.sub.tax || 0))[0];
  const topRes = [...entries].sort((a, b) => (b.metrics.sub.residency || 0) - (a.metrics.sub.residency || 0))[0];

  const bullets = [
    `${shortZh(topMob.country)}护照免签/落地签覆盖 ${topMob.metrics.mobilityTotal} 个目的地，全球通行自由度最高`,
    `${shortZh(topRes.country)}居留与入籍路径友好度达 ${topRes.metrics.sub.residency}/100，适合作为长期海外支点`,
    `${shortZh(topTax.country)}合法税制效率评分 ${topTax.metrics.sub.tax}/100（资本利得 ${topTax.country.tax.capGains}），留存优势突出`,
  ];

  const anchor = state.mapAnchorCode || codes[0] || 'CN';
  const anchorCountry = state.profilesMap[anchor] || state.coreCountries[0];

  return `
    <div class="home-toolbar-row">
      <div class="chip-row">
        <button type="button" class="chip ${codes.join(',') === 'CN,PT,SG' ? 'active' : ''}" data-identity-trio="CN,PT,SG">中 / 葡 / 新</button>
        <button type="button" class="chip ${codes.join(',') === 'BR,PT,SG' ? 'active' : ''}" data-identity-trio="BR,PT,SG">巴 / 葡 / 新</button>
        <button type="button" class="chip ${codes.join(',') === 'CN,AE,JP' ? 'active' : ''}" data-identity-trio="CN,AE,JP">中 / 阿 / 日</button>
      </div>
      <button type="button" class="btn btn-soft btn-sm" data-open-picker="identityTrio">+ 更换国家</button>
    </div>

    <div class="home-trio-grid">
      ${trioHtml}
    </div>

    <section class="white-card" style="padding:12px;">
      <div class="section-head" style="margin-bottom:8px;flex-wrap:wrap;">
        <span class="section-title">🗺️ 航线免签地图预览</span>
        <button type="button" class="section-link" data-go-explore-sub="passport">进入完整护照地图 →</button>
      </div>
      <div id="slot-wall-map">
        ${renderWorldMapSvg({
          anchorCode: anchor,
          selectedCode: state.drawerCountryCode,
          countries: state.coreCountries,
          statusResolver: (destCode) => getVisaStatus(anchor, destCode, state.visaMatrix),
          title: `${anchorCountry.nameZh} (${anchorCountry.code}) 护照航线与免签分布`,
          showIslandFallback: true,
          showFlightArcs: true,
        })}
      </div>
    </section>

    ${renderEarthInsightCard({
      title: '身份规划洞察',
      bullets,
      moreLabel: '多籍叠加模拟 →',
      moreAction: 'go-combo',
    })}
  `;
}

function renderComboOptimizerBody(state) {
  const codes = (state.comboCodes || ['CN', 'PT']).filter((c) => state.profilesMap[c]).slice(0, 5);
  if (!codes.length && state.profilesMap.CN) codes.push('CN');

  const res = optimizePassportCombo(
    codes,
    state.profilesMap,
    state.visaMatrix,
    state.citizenshipRules,
    state.weights,
    state.meta
  );

  const slotsHtml = res.codes
    .map((c) => {
      const co = state.profilesMap[c];
      return `
        <div class="pslot-card">
          ${
            res.codes.length > 1
              ? `<button type="button" class="pslot-remove" data-combo-remove="${esc(c)}" aria-label="移除 ${esc(co.nameZh)}">×</button>`
              : ''
          }
          <div data-open-country="${esc(c)}" style="cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:6px;">
            ${renderPassportBook(co, 'md')}
            <div class="pslot-zh">${esc(shortZh(co))}</div>
            <div class="pslot-en">+${res.marginalSteps.find((m) => m.code === c)?.marginalCoreNew ?? 0} 核心增量</div>
          </div>
        </div>
      `;
    })
    .join('');

  const addSlot =
    res.codes.length < 5
      ? `
      <button type="button" class="pslot-add" data-open-picker="combo">
        <span class="pslot-add-plus">＋</span>
        <span style="font-size:12px;font-weight:800;">叠加护照</span>
      </button>
    `
      : '';

  return `
    <section class="white-card">
      <div class="section-head" style="flex-wrap:wrap;">
        <span class="section-title">🛂 多护照叠加模拟 <span class="section-sub">(2–5 本去重计算)</span></span>
        <div class="chip-row">
          <button type="button" class="chip" data-combo-preset="CN,PT">中+葡</button>
          <button type="button" class="chip" data-combo-preset="CN,BR,ES">中+巴+西</button>
          <button type="button" class="chip" data-combo-preset="CN,SG,AE">中+新+阿</button>
        </div>
      </div>

      <div class="passport-slots-4" style="grid-template-columns:repeat(${Math.min(5, Math.max(3, res.codes.length + (res.codes.length < 5 ? 1 : 0)))}, minmax(0,1fr));">
        ${slotsHtml}
        ${addSlot}
      </div>
    </section>

    <section class="kpi-4-card">
      <div class="kpi-cell">
        <span class="kpi-ico" style="color:#1379F0;">${UI_ICONS.globeBlue}</span>
        <strong class="kpi-num mono" style="color:#0E67DC;">${res.estimatedGlobalMob}</strong>
        <span class="kpi-lbl">联合推算免签</span>
      </div>
      <div class="kpi-cell">
        <span class="kpi-ico" style="color:#16A34A;">${UI_ICONS.barsBlue}</span>
        <strong class="kpi-num mono" style="color:#16A34A;">+${res.marginalGlobalGain}</strong>
        <span class="kpi-lbl">边际新增目的地</span>
      </div>
      <div class="kpi-cell">
        <span class="kpi-ico" style="color:#1379F0;">${UI_ICONS.idCardBlue}</span>
        <strong class="kpi-num mono">${res.comboCoreAccess}/49</strong>
        <span class="kpi-lbl">50核心精确覆盖</span>
      </div>
      <div class="kpi-cell">
        <span class="kpi-ico" style="color:#1379F0;">${UI_ICONS.starBlue}</span>
        <strong class="kpi-num mono">${res.comboOverall}</strong>
        <span class="kpi-lbl">组合综合评分</span>
      </div>
    </section>

    ${renderWorldMapSvg({
      anchorCode: res.baseCode,
      selectedCode: state.drawerCountryCode,
      countries: state.coreCountries,
      statusResolver: (destCode) => res.combinedRow[destCode]?.status || 'UNVERIFIED',
      title: `组合护照 (${res.codes.join(' + ')}) 联合通达航线图`,
      showIslandFallback: true,
      showFlightArcs: true,
    })}

    <section class="white-card">
      <div class="section-head">
        <span class="section-title">📊 逐本叠加边际增益拆解</span>
        <button type="button" class="section-link" data-save-current-combo="1">⭐ 保存此组合</button>
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;">
        ${res.marginalSteps
          .map(
            (st, i) => `
            <div class="qs-row" style="background:#F6FAFF;border:1px solid #E1EEFC;">
              <div style="display:flex;align-items:center;gap:9px;">
                <span class="pill pill-blue mono">第 ${i + 1} 本</span>
                ${renderFlagSvg(st.code, 'sm')}
                <div>
                  <strong style="font-size:13.5px;">${esc(st.nameZh)} (${esc(st.code)})</strong>
                  <div style="font-size:11px;color:#5B718F;">单本免签 ${state.rankedMap[st.code]?.metrics.mobilityTotal ?? '—'} 地 · 累计核心覆盖 ${st.cumulativeCore}/49</div>
                </div>
              </div>
              <span class="pill ${st.marginalCoreNew > 0 ? 'pill-green' : 'pill-slate'} mono">
                +${st.marginalCoreNew} 核心新解锁
              </span>
            </div>
          `
          )
          .join('')}
      </div>
    </section>

    ${
      res.warnings.length
        ? `
      <section class="white-card">
        <div class="section-head">
          <span class="section-title">⚠️ 双重国籍法规与法定出入境证件提示</span>
        </div>
        <div style="display:flex;flex-direction:column;gap:8px;">
          ${res.warnings
            .map(
              (w) => `
              <div class="alert-card ${w.severity === 'AMBER' ? 'alert-amber' : 'alert-blue'}">
                <strong>${esc(w.title)}</strong>
                <div style="font-size:12px;margin-top:3px;">${esc(w.text)}</div>
              </div>
            `
            )
            .join('')}
        </div>
      </section>
    `
        : ''
    }
  `;
}

export function renderPlanPage(state) {
  const sub = state.planSubtab || 'overview';

  let bodyHtml = '';
  if (sub === 'combo') bodyHtml = renderComboOptimizerBody(state);
  else if (sub === 'residency') bodyHtml = renderResidencyPage(state, { hideHero: true });
  else if (sub === 'tax') bodyHtml = renderTaxPage(state, { hideHero: true });
  else bodyHtml = renderPlanOverviewTab(state);

  return `
    ${renderSkyHeroBanner({
      variant: 'plan',
      titleHtml: '全球身份<br/>与路线规划',
      subtitle: '身份 · 叠加 · 居留 · 税籍，一站规划',
      searchId: 'plan-search-input',
      searchValue: state.planSearch || '',
      searchPlaceholder: '搜索国家、护照、免签地或居留方案...',
      searchSubmitAction: 'plan',
    })}

    ${renderPlanSearchDropdown(state)}

    <div class="seg-4-card" role="tablist" aria-label="规划页功能切换">
      <button type="button" class="seg-tab ${sub === 'overview' ? 'active' : ''}" data-plan-sub="overview">
        <span class="seg-ico">${UI_ICONS.idCardBlue}</span><span>身份概览</span>
      </button>
      <button type="button" class="seg-tab ${sub === 'combo' ? 'active' : ''}" data-plan-sub="combo">
        <span class="seg-ico">${UI_ICONS.comboBlue}</span><span>多籍叠加</span>
      </button>
      <button type="button" class="seg-tab ${sub === 'residency' ? 'active' : ''}" data-plan-sub="residency">
        <span class="seg-ico">${UI_ICONS.homeRouteBlue}</span><span>居留方案</span>
      </button>
      <button type="button" class="seg-tab ${sub === 'tax' ? 'active' : ''}" data-plan-sub="tax">
        <span class="seg-ico">${UI_ICONS.calcBlue}</span><span>税籍自测</span>
      </button>
    </div>

    ${bodyHtml}
  `;
}
