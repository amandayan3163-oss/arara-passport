/**
 * Tab 3: 身份 (IdentityPage) — Multi-Passport Combination Lab (2-5 Passports) + Residency & Tax Quick Tools
 * Designed in 100% matching bright sky-pastel Arara Passport style!
 */

import { esc, renderPassportBook } from '../components/PassportBook.js';
import { renderFlagSvg } from '../components/FlagIcon.js';
import { renderSkyHeroBanner } from '../components/AraraVisuals.js';
import { renderWorldMapSvg } from '../components/WorldMap.js';
import { optimizePassportCombo } from '../services/passportService.js';
import { renderResidencyPage } from './ResidencyPage.js';
import { renderTaxPage } from './TaxPage.js';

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
            <div class="pslot-zh">${esc(co.code === 'CN' ? '中国' : co.nameZh)}</div>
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

    <!-- KPI Strip -->
    <section class="kpi-4-card">
      <div class="kpi-cell">
        <span class="kpi-ico">🌍</span>
        <strong class="kpi-num mono" style="color:#0E67DC;">${res.estimatedGlobalMob}</strong>
        <span class="kpi-lbl">联合推算免签 (EST)</span>
      </div>
      <div class="kpi-cell">
        <span class="kpi-ico">📈</span>
        <strong class="kpi-num mono" style="color:#16A34A;">+${res.marginalGlobalGain}</strong>
        <span class="kpi-lbl">边际新增目的地</span>
      </div>
      <div class="kpi-cell">
        <span class="kpi-ico">🎯</span>
        <strong class="kpi-num mono">${res.comboCoreAccess}/49</strong>
        <span class="kpi-lbl">50核心精确覆盖</span>
      </div>
      <div class="kpi-cell">
        <span class="kpi-ico">⭐</span>
        <strong class="kpi-num mono">${res.comboOverall}</strong>
        <span class="kpi-lbl">组合综合评分</span>
      </div>
    </section>

    <!-- Combined Coverage Map -->
    ${renderWorldMapSvg({
      anchorCode: res.baseCode,
      selectedCode: state.drawerCountryCode,
      countries: state.coreCountries,
      statusResolver: (destCode) => res.combinedRow[destCode]?.status || 'UNVERIFIED',
      title: `组合护照 (${res.codes.join(' + ')}) 联合通达色块图`,
      showIslandFallback: true,
    })}

    <!-- Marginal Steps -->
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

    <!-- Dual Citizenship & Statutory Obligation Warnings -->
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

export function renderIdentityPage(state) {
  const sub = state.identitySubtab || 'combo';

  return `
    ${renderSkyHeroBanner({
      titleHtml: '全球身份规划台',
      subtitle: '多护照去重叠加 · 合规居留路线 · 税务居民天数自测',
      mascot: 'arara_world_hd.png',
      compact: true,
    })}

    <div class="seg-4-card" style="grid-template-columns:repeat(3,1fr);">
      <button type="button" class="seg-tab ${sub === 'combo' ? 'active' : ''}" data-identity-sub="combo">
        <span class="seg-ico">🛂</span><span>多护照叠加</span>
      </button>
      <button type="button" class="seg-tab ${sub === 'residency' ? 'active' : ''}" data-identity-sub="residency">
        <span class="seg-ico">🏡</span><span>居留路径</span>
      </button>
      <button type="button" class="seg-tab ${sub === 'tax' ? 'active' : ''}" data-identity-sub="tax">
        <span class="seg-ico">🧮</span><span>税籍自测</span>
      </button>
    </div>

    ${
      sub === 'residency'
        ? renderResidencyPage(state, { hideHero: true })
        : sub === 'tax'
        ? renderTaxPage(state, { hideHero: true })
        : renderComboOptimizerBody(state)
    }
  `;
}
