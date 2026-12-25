/**
 * Clean Bright Sky-Pastel Country Detail Modal Sheet
 * Opens smoothly when tapping any country card, flag, passport cover, or map block!
 */

import { esc, renderPassportBook } from '../components/PassportBook.js';
import { renderFlagSvg } from '../components/FlagIcon.js';
import { renderScenicLandmarkSvg } from '../components/AraraVisuals.js';
import { VISA_META, getVisaStatus } from '../services/visaService.js';
import { convertAmount, formatFxRate } from '../services/fx.js';

export function renderCountryDetailModal(state) {
  const code = state.drawerCountryCode;
  const entry = code ? state.rankedMap[code] : null;
  if (!entry) return '';

  const { country, metrics } = entry;
  const sub = state.detailSubtab || 'overview';
  const isFav = (state.bookmarks || []).includes(country.code);
  const inCmp = (state.compareCodes || []).includes(country.code);
  const baseCur = state.fxBase || 'USD';
  const rate = formatFxRate(convertAmount(1, baseCur, country.economy.currency, state.fx.rates));

  let tabContent = '';
  if (sub === 'visa') {
    const vfFilter = state.detailVisaFilter || 'ALL';
    const dests = state.coreCountries.filter((d) => {
      if (d.code === country.code) return false;
      const st = getVisaStatus(country.code, d.code, state.visaMatrix);
      return vfFilter === 'ALL' || st === vfFilter;
    });

    tabContent = `
      <div class="kpi-4-card" style="margin-bottom:10px;">
        <div class="kpi-cell"><strong class="kpi-num mono" style="color:#16A34A;">${country.mobility.vf}</strong><span class="kpi-lbl">免签 VF</span></div>
        <div class="kpi-cell"><strong class="kpi-num mono" style="color:#1379F0;">${country.mobility.voa}</strong><span class="kpi-lbl">落地签 VOA</span></div>
        <div class="kpi-cell"><strong class="kpi-num mono" style="color:#D97706;">${country.mobility.eta}</strong><span class="kpi-lbl">电子授权 eTA</span></div>
        <div class="kpi-cell"><strong class="kpi-num mono" style="color:#64748B;">${country.mobility.vr}</strong><span class="kpi-lbl">需签证 VR</span></div>
      </div>

      <div class="chip-row" style="margin-bottom:10px;">
        ${['ALL', 'VF', 'VOA', 'ETA', 'VR']
          .map(
            (k) =>
              `<button type="button" class="chip ${vfFilter === k ? 'active' : ''}" data-detail-visa-filter="${k}">${
                k === 'ALL' ? '全部核心国' : VISA_META[k]?.label || k
              }</button>`
          )
          .join('')}
      </div>

      <div class="two-col-grid" style="max-height:240px;overflow-y:auto;">
        ${dests
          .map((d) => {
            const st = getVisaStatus(country.code, d.code, state.visaMatrix);
            const vm = VISA_META[st] || VISA_META.UNVERIFIED;
            return `
              <div class="qs-row" style="padding:6px 9px;" data-open-country="${esc(d.code)}">
                <span style="display:inline-flex;align-items:center;gap:6px;font-size:12.5px;font-weight:700;">
                  ${renderFlagSvg(d.code, 'xs')} ${esc(d.nameZh)}
                </span>
                <span class="pill status-${esc(st)}">${esc(vm.short || vm.label)}</span>
              </div>
            `;
          })
          .join('')}
      </div>
    `;
  } else if (sub === 'tax') {
    tabContent = `
      <div style="background:#F4F9FF;border:1px solid #DCEBFA;border-radius:16px;padding:12px;font-size:12.5px;line-height:1.6;color:#2C415E;">
        <div><strong>税制框架：</strong>${esc(country.tax.system)}</div>
        <div><strong>最高个税：</strong>${esc(country.tax.pitTop)} ｜ <strong>企业税：</strong>${esc(country.tax.cit)}</div>
        <div><strong>资本利得：</strong>${esc(country.tax.capGains)} ｜ <strong>属地友好分：</strong>${country.tax.scores.territorial}/100</div>
        <div style="margin-top:6px;"><strong>合法税务筹划要点：</strong>${esc(country.tax.planningSpace)}</div>
        <div style="margin-top:6px;"><strong>常见居留通道：</strong>${esc(country.livingAndMoney.immigrationPath)}</div>
      </div>
    `;
  } else {
    const c5 = metrics.compare5D;
    tabContent = `
      <div class="focus-2x2-grid" style="padding:0;margin-bottom:10px;">
        <div class="focus-tile" style="background:#F4F9FF;border-color:#DCEBFA;">
          <div class="ft-head"><span>💲 参考汇率</span><span class="prov-badge prov-SECONDARY">非实盘</span></div>
          <div class="ft-val mono" style="font-size:15.5px;">1 ${esc(baseCur)} = ${esc(rate)} ${esc(country.economy.currency)}</div>
          <div class="ft-sub-row"><span>汇率得分 ${c5.fx}/20</span></div>
        </div>
        <div class="focus-tile" style="background:#F4F9FF;border-color:#DCEBFA;">
          <div class="ft-head"><span>🛒 物价与月预算</span></div>
          <div class="ft-val mono" style="font-size:15.5px;">CPI ${country.economy.cpiIndex} · $${country.economy.monthlyNomadUsd}/月</div>
          <div class="ft-sub-row"><span>物价得分 ${c5.cost}/20</span></div>
        </div>
        <div class="focus-tile" style="background:#F4F9FF;border-color:#DCEBFA;">
          <div class="ft-head"><span>😊 幸福与气候</span></div>
          <div class="ft-val mono" style="font-size:15.5px;">${c5.raw.happiness.whrScore}/10 · ${c5.raw.climate.coldestC}~${c5.raw.climate.hottestC}°C</div>
          <div class="ft-sub-row"><span>幸福 ${c5.happiness}/20 · 气候 ${c5.climate}/20</span></div>
        </div>
        <div class="focus-tile" style="background:#F4F9FF;border-color:#DCEBFA;">
          <div class="ft-head"><span>🎡 游玩体验</span></div>
          <div class="ft-val mono" style="font-size:15.5px;color:#6D28D9;">${c5.travel} / 20 分</div>
          <div class="ft-sub-row"><span>📍 ${esc(c5.raw.travel.landmarks)}</span></div>
        </div>
      </div>

      <div class="alert-card alert-blue" style="margin-bottom:8px;">
        <strong>五维总评 ${c5.total}/100 · 综合护照分 ${metrics.overall}/100：</strong>${esc(country.summary)}
      </div>

      <div style="font-size:12px;color:#5B718F;">
        <strong>代表城市：</strong>${esc([...country.cities.business, ...country.cities.lifestyle].map((c) => c.name).join(' · '))} ｜ <strong>主要语言：</strong>${esc(country.demographics.languages.join(' / '))}
      </div>
    `;
  }

  return `
    <div class="modal-backdrop">
      <div class="modal-sheet" role="dialog" aria-label="${esc(country.nameZh)}国家详情">
        <div class="scenic-focus-card" style="margin-bottom:12px;">
          <div class="scenic-header" style="height:92px;">
            ${renderScenicLandmarkSvg(country.code, 'wide')}
            <div class="scenic-overlay">
              <div class="scenic-country-id">
                ${renderPassportBook(country, 'sm')}
                <div>
                  <div style="display:flex;align-items:center;gap:6px;">
                    ${renderFlagSvg(country.code, 'xs')}
                    <strong>${esc(country.nameZh)} (${esc(country.code)})</strong>
                  </div>
                  <span>${esc(country.nameEn)} · 免签 ${metrics.mobilityTotal} 地 · #${metrics.powerRank}</span>
                </div>
              </div>
              <button type="button" class="close-x" style="background:rgba(255,255,255,0.9);" data-close-modal-btn="1" aria-label="关闭">×</button>
            </div>
          </div>
        </div>

        <div style="display:flex;gap:7px;flex-wrap:wrap;margin-bottom:11px;">
          <button type="button" class="btn ${inCmp ? 'btn-green' : 'btn-primary'} btn-sm" style="flex:1;" data-toggle-compare="${esc(country.code)}">
            ${inCmp ? '✓ 已在护照对比台' : '⚖️ 加入护照对比台'}
          </button>
          <button type="button" class="btn ${isFav ? 'btn-amber' : 'btn-soft'} btn-sm" data-toggle-bookmark="${esc(country.code)}">
            ${isFav ? '★ 已收藏' : '☆ 收藏'}
          </button>
          <button type="button" class="btn btn-ghost btn-sm" data-combo-add="${esc(country.code)}">+ 身份叠加</button>
        </div>

        <div class="seg-4-card" style="grid-template-columns:repeat(3,1fr);margin-bottom:11px;">
          <button type="button" class="seg-tab ${sub === 'overview' ? 'active' : ''}" data-detail-subtab="overview"><span>🎡 生活与五维</span></button>
          <button type="button" class="seg-tab ${sub === 'visa' ? 'active' : ''}" data-detail-subtab="visa"><span>🛂 免签明细</span></button>
          <button type="button" class="seg-tab ${sub === 'tax' ? 'active' : ''}" data-detail-subtab="tax"><span>🏛️ 税务与居留</span></button>
        </div>

        ${tabContent}
      </div>
    </div>
  `;
}
