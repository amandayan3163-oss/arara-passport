/**
 * Tab 1 (默认首页): 首页 (HomePage = 全球身份与护照规划主页)
 * - 1:1 Replicated Explorer Arara Sky Banner + White Pill Search Box
 * - 4-Item Segmented Card: 身份概览 | 多籍叠加 | 居留方案 | 税籍自测
 * - 身份概览: 3-column pastel Identity cards (Blue / Lavender / Peach) + Borderless Visa World Map + 1:1 Glowing Earth 身份洞察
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

function getTaxTagMeta(taxScore) {
  if (taxScore >= 82) return { label: '属地 / 高税效', cls: 'cost-low' };
  if (taxScore >= 60) return { label: '税制均衡适中', cls: 'cost-mid' };
  return { label: '全球综合征税', cls: 'cost-high' };
}

function renderIdentitySearchDropdown(state) {
  const q = (state.homeIdentitySearch || '').trim().toLowerCase();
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
          未在 50 核心身份库中找到“${esc(state.homeIdentitySearch)}”，可前往「探索 → 护照智能」检索 199 国家与地区全索引。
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
            <span class="pill pill-blue">查看身份卡 →</span>
          </div>
        `
        )
        .join('')}
    </div>
  `;
}

function renderIdentityOverviewTab(state) {
  const codes = (state.identityTrioCodes || ['CN', 'PT', 'SG']).filter((c) => state.rankedMap[c]).slice(0, 3);
  while (codes.length < 3) {
    const fb = ['CN', 'PT', 'SG', 'BR', 'AE'].find((c) => !codes.includes(c) && state.rankedMap[c]);
    if (!fb) break;
    codes.push(fb);
  }

  const tints = ['tint-blue', 'tint-lavender', 'tint-peach'];
  const smiles = [UI_ICONS.smileGreen, UI_ICONS.smileAmber, UI_ICONS.smileOrange];
  const houses = [UI_ICONS.houseBlue, UI_ICONS.housePurple, UI_ICONS.houseTeal];
  const entries = codes.map((c) => state.rankedMap[c]);

  const trioHtml = entries
    .map(({ country, metrics }, idx) => {
      const m = country.mobility;
      const taxMeta = getTaxTagMeta(metrics.sub.tax || 60);
      return `
        <article class="trio-col ${tints[idx % 3]}">
          <div class="trio-country-head" data-open-country="${esc(country.code)}" role="button" tabindex="0">
            ${renderFlagSvg(country.code, 'lg')}
            <div class="trio-zh">${esc(shortZh(country))}</div>
            <div class="trio-en">${esc(country.nameEn)}</div>
          </div>

          <div class="trio-metric-box">
            <div class="tm-label">${UI_ICONS.dollarCircle}<span>免签通达度</span></div>
            <div class="tm-big mono">${metrics.mobilityTotal} 地</div>
            <div class="tm-caption">(免签${m.vf} · 落地${m.voa})</div>
            <span class="cost-tag cost-mid">通行第 ${metrics.powerRank} 档</span>
          </div>

          <div class="trio-metric-box">
            <div class="tm-label">${UI_ICONS.cartMini}<span>税务效率分</span></div>
            <div class="tm-big mono">${metrics.sub.tax} <small style="font-size:10.5px;font-weight:700;color:#5B718F;">/100</small></div>
            <div class="tm-caption">(个税最高 ${esc(country.tax.pitTop)})</div>
            <span class="cost-tag ${taxMeta.cls}">${taxMeta.label}</span>
          </div>

          <div class="trio-metric-box">
            <div class="tm-label">${smiles[idx % 3]}<span>居留友好度</span></div>
            <div class="tm-big mono">${metrics.sub.residency} <small style="font-size:10.5px;font-weight:700;color:#5B718F;">/100</small></div>
            <div class="tm-caption">落地周期 ~${country.tax.residencySpeedMonths}个月</div>
          </div>

          <div class="trio-metric-box">
            <div class="tm-label">${houses[idx % 3]}<span>综合身份分</span></div>
            <div class="tm-big mono" style="color:#0E2954;">${metrics.overall} / 100</div>
            <div class="tm-caption">${esc(country.highlights[0] || '核心身份样本')}</div>
          </div>
        </article>
      `;
    })
    .join('');

  const topMob = [...entries].sort((a, b) => (b.metrics.mobilityTotal || 0) - (a.metrics.mobilityTotal || 0))[0];
  const topTax = [...entries].sort((a, b) => (b.metrics.sub.tax || 0) - (a.metrics.sub.tax || 0))[0];
  const topRes = [...entries].sort((a, b) => (b.metrics.sub.residency || 0) - (a.metrics.sub.residency || 0))[0];

  const bullets = [
    `${shortZh(topMob.country)}护照免签/落地签覆盖 ${topMob.metrics.mobilityTotal} 个目的地，全球商务与旅居通行自由度最高`,
    `${shortZh(topRes.country)}居留与入籍路径友好度达 ${topRes.metrics.sub.residency}/100，适合作为中长期海外身份支点`,
    `${shortZh(topTax.country)}合法税制效率评分 ${topTax.metrics.sub.tax}/100（资本利得 ${topTax.country.tax.capGains}），跨境留存优势显著`,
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
        <span class="section-title">🗺️ 全球免签分布图</span>
        <select id="wall-map-anchor-select" class="select-pill" style="padding:5px 9px;font-size:12px;">
          ${state.coreCountries
            .map(
              (c) =>
                `<option value="${esc(c.code)}" ${c.code === anchor ? 'selected' : ''}>持 ${esc(c.nameZh)} (${esc(c.code)}) 护照 · ${c.mobility.vf + c.mobility.voa + c.mobility.eta} 地</option>`
            )
            .join('')}
        </select>
      </div>
      <div id="slot-wall-map">
        ${renderWorldMapSvg({
          anchorCode: anchor,
          selectedCode: state.drawerCountryCode,
          countries: state.coreCountries,
          statusResolver: (destCode) => getVisaStatus(anchor, destCode, state.visaMatrix),
          title: `${anchorCountry.nameZh} (${anchorCountry.code}) 护照全球通达色块`,
          showIslandFallback: true,
        })}
      </div>
    </section>

    ${renderEarthInsightCard({
      title: '身份洞察',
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
      title: `组合护照 (${res.codes.join(' + ')}) 联合通达色块图`,
      showIslandFallback: true,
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

export function renderHomePage(state) {
  const sub = state.identitySubtab || 'overview';

  let bodyHtml = '';
  if (sub === 'combo') bodyHtml = renderComboOptimizerBody(state);
  else if (sub === 'residency') bodyHtml = renderResidencyPage(state, { hideHero: true });
  else if (sub === 'tax') bodyHtml = renderTaxPage(state, { hideHero: true });
  else bodyHtml = renderIdentityOverviewTab(state);

  return `
    ${renderSkyHeroBanner({
      titleHtml: '全球身份<br/>与护照规划',
      subtitle: '护照 · 免签 · 叠加 · 居留，一目了然',
      searchId: 'home-identity-search',
      searchValue: state.homeIdentitySearch || '',
      searchPlaceholder: '搜索国家、护照、免签地或居留方案...',
      searchSubmitAction: 'home',
    })}

    ${renderIdentitySearchDropdown(state)}

    <div class="seg-4-card" role="tablist" aria-label="身份首页功能切换">
      <button type="button" class="seg-tab ${sub === 'overview' ? 'active' : ''}" data-identity-sub="overview">
        <span class="seg-ico">${UI_ICONS.idCardBlue}</span><span>身份概览</span>
      </button>
      <button type="button" class="seg-tab ${sub === 'combo' ? 'active' : ''}" data-identity-sub="combo">
        <span class="seg-ico">${UI_ICONS.comboBlue}</span><span>多籍叠加</span>
      </button>
      <button type="button" class="seg-tab ${sub === 'residency' ? 'active' : ''}" data-identity-sub="residency">
        <span class="seg-ico">${UI_ICONS.homeRouteBlue}</span><span>居留方案</span>
      </button>
      <button type="button" class="seg-tab ${sub === 'tax' ? 'active' : ''}" data-identity-sub="tax">
        <span class="seg-ico">${UI_ICONS.calcBlue}</span><span>税籍自测</span>
      </button>
    </div>

    ${bodyHtml}
  `;
}
