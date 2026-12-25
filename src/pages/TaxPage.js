/**
 * Sub-Page 3 (under 探索): 全球税务 (Legal Tax Comparison & Multi-Rule Statutory Tax Residency Calculator)
 * Bright Sky-Pastel Style · Preserves #tax-result-panel partial DOM patching · Zero non-compliant wording!
 */

import { esc } from '../components/PassportBook.js';
import { renderFlagSvg } from '../components/FlagIcon.js';
import { renderSkyHeroBanner } from '../components/AraraVisuals.js';
import { evaluateTaxResidency } from '../services/taxService.js';

export function renderTaxResultInner(state) {
  const shard = state.shards.tax;
  if (!shard) return '';
  const calc = state.taxCalc || {
    jurisdictionCode: 'US',
    daysCurrentYear: 120,
    daysPrevYear: 150,
    daysTwoYearsAgo: 120,
    hasPermanentHome: false,
    hasCenterOfVitalInterests: false,
    hasLocalEmploymentOrBusiness: false,
    isCitizenOrPermanentVisa: false,
    consecutiveResidenceYears: 2,
    noOther183DayCountry: true,
    ukTiesCount: 2,
  };
  const result = evaluateTaxResidency(calc);
  const currentRule = shard.jurisdictions.find((j) => j.code === calc.jurisdictionCode) || shard.jurisdictions[0];

  return `
    <div class="section-head">
      <span class="section-title">📋 法定规则判定结果</span>
      <span class="prov-badge prov-${esc(result.confidence)}">${esc(result.confidence)}</span>
    </div>

    <div class="alert-card ${result.isTaxResident ? 'alert-amber' : 'alert-green'}" style="margin-bottom:10px;">
      <strong>${result.isTaxResident ? '⚠️ ' : '✓ '}${esc(result.statusLabel)}</strong>
      <div style="margin-top:4px;font-size:12px;">判定明细：${esc(result.triggeredRule)}</div>
    </div>

    <div style="background:#F6FAFF;border:1px solid #E1EEFC;border-radius:14px;padding:11px 12px;font-size:12px;color:#2C415E;line-height:1.55;margin-bottom:10px;">
      <div><strong>法定门槛摘要：</strong>${esc(currentRule.headlineRule)}</div>
      <div style="margin-top:5px;"><strong>合法税务筹划提示：</strong>${esc(result.planningNote)}</div>
      <div style="margin-top:4px;font-size:11px;color:#8297B2;">法规依据：${esc(currentRule.source)}</div>
    </div>

    <div class="three-col-grid">
      <div style="background:#EFF7FF;border-radius:12px;padding:9px;text-align:center;">
        <div style="font-size:10.5px;color:#5B718F;font-weight:700;">最高个税边际</div>
        <strong class="mono" style="font-size:13.5px;color:#0F1F38;">${esc(currentRule.pitTop)}</strong>
      </div>
      <div style="background:#EFF7FF;border-radius:12px;padding:9px;text-align:center;">
        <div style="font-size:10.5px;color:#5B718F;font-weight:700;">企业所得税</div>
        <strong class="mono" style="font-size:13.5px;color:#0F1F38;">${esc(currentRule.cit)}</strong>
      </div>
      <div style="background:#E6FAEE;border-radius:12px;padding:9px;text-align:center;">
        <div style="font-size:10.5px;color:#15803D;font-weight:700;">属地友好度</div>
        <strong class="mono" style="font-size:15px;color:#15803D;">${currentRule.territorialFriendly}/100</strong>
      </div>
    </div>
  `;
}

export function renderTaxPage(state, { hideHero = false } = {}) {
  const shard = state.shards.tax;
  if (!shard) {
    return `<div class="white-card" style="padding:26px;text-align:center;color:#5B718F;font-weight:700;">正在加载全球税务规则数据包…</div>`;
  }

  const calc = state.taxCalc || {
    jurisdictionCode: 'US',
    daysCurrentYear: 120,
    daysPrevYear: 150,
    daysTwoYearsAgo: 120,
    hasPermanentHome: false,
    hasCenterOfVitalInterests: false,
    hasLocalEmploymentOrBusiness: false,
    isCitizenOrPermanentVisa: false,
    consecutiveResidenceYears: 2,
    noOther183DayCountry: true,
    ukTiesCount: 2,
  };

  const cmpCodes = (state.taxCompareCodes || ['CN', 'SG', 'AE']).filter((c) => state.profilesMap[c]).slice(0, 5);
  const addable = shard.jurisdictions.filter((j) => !cmpCodes.includes(j.code));

  return `
    ${
      hideHero
        ? ''
        : renderSkyHeroBanner({
            titleHtml: '全球税务与居民模拟',
            subtitle: '13 国独立法定税务居民规则计算 · 2-5 国合法税制对比',
            mascot: 'arara_compare_hd.png',
            backAction: 'explore',
            compact: true,
          })
    }

    <div class="white-card">
      <div class="section-head">
        <span class="section-title">🧮 多规则法定税务居民计算器</span>
        <span class="pill pill-purple">非单一 183 天</span>
      </div>

      <div class="form-field">
        <label for="tax-calc-code">评估司法管辖区（${shard.jurisdictions.length} 套独立规则）</label>
        <select id="tax-calc-code">
          ${shard.jurisdictions
            .map(
              (j) => `<option value="${esc(j.code)}" ${j.code === calc.jurisdictionCode ? 'selected' : ''}>${esc(j.nameZh)} (${esc(j.code)}) — ${esc(j.systemTag)}</option>`
            )
            .join('')}
        </select>
      </div>

      <div class="three-col-grid" style="margin-bottom:10px;">
        <div class="form-field" style="margin-bottom:0;">
          <label for="tax-days-cur">当年停留天数</label>
          <input id="tax-days-cur" type="number" min="0" max="366" value="${calc.daysCurrentYear}" />
        </div>
        <div class="form-field" style="margin-bottom:0;">
          <label for="tax-days-p1">去年停留天数</label>
          <input id="tax-days-p1" type="number" min="0" max="366" value="${calc.daysPrevYear}" />
        </div>
        <div class="form-field" style="margin-bottom:0;">
          <label for="tax-days-p2">前年停留天数</label>
          <input id="tax-days-p2" type="number" min="0" max="366" value="${calc.daysTwoYearsAgo}" />
        </div>
      </div>

      <div class="two-col-grid" style="margin-bottom:10px;">
        <div class="form-field" style="margin-bottom:0;">
          <label for="tax-consec-yrs">连续居留年数（中/日规则）</label>
          <input id="tax-consec-yrs" type="number" min="0" max="30" value="${calc.consecutiveResidenceYears}" />
        </div>
        <div class="form-field" style="margin-bottom:0;">
          <label for="tax-uk-ties">英国固定联系数 0–5 (UK SRT)</label>
          <input id="tax-uk-ties" type="number" min="0" max="5" value="${calc.ukTiesCount}" />
        </div>
      </div>

      <div class="chip-row">
        <label class="toggle-check"><input type="checkbox" id="tax-home" ${calc.hasPermanentHome ? 'checked' : ''} /><span>当地常住住所</span></label>
        <label class="toggle-check"><input type="checkbox" id="tax-vital" ${calc.hasCenterOfVitalInterests ? 'checked' : ''} /><span>核心利益中心</span></label>
        <label class="toggle-check"><input type="checkbox" id="tax-biz" ${calc.hasLocalEmploymentOrBusiness ? 'checked' : ''} /><span>本地受雇/董事</span></label>
        <label class="toggle-check"><input type="checkbox" id="tax-perm" ${calc.isCitizenOrPermanentVisa ? 'checked' : ''} /><span>该国公民/绿卡</span></label>
        <label class="toggle-check"><input type="checkbox" id="tax-noother" ${calc.noOther183DayCountry ? 'checked' : ''} /><span>无他国满 183 天</span></label>
      </div>
    </div>

    <div class="white-card" id="tax-result-panel">
      ${renderTaxResultInner(state)}
    </div>

    <div class="white-card">
      <div class="section-head" style="flex-wrap:wrap;">
        <span class="section-title">⚖️ 2–5 国合法税制横向对比 (${cmpCodes.length}/5)</span>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          ${cmpCodes
            .map(
              (c) => `
              <span class="pill pill-blue">
                ${esc(state.profilesMap[c]?.nameZh || c)}
                ${cmpCodes.length > 2 ? `<button type="button" style="font-weight:900;margin-left:3px;" data-tax-cmp-remove="${esc(c)}">×</button>` : ''}
              </span>
            `
            )
            .join('')}
          ${
            cmpCodes.length < 5 && addable.length
              ? `
              <select id="tax-cmp-add" class="select-pill" aria-label="添加税务对比国">
                <option value="">+ 添加对比国</option>
                ${addable.map((j) => `<option value="${esc(j.code)}">${esc(j.nameZh)} (${esc(j.code)})</option>`).join('')}
              </select>
            `
              : ''
          }
        </div>
      </div>

      <div class="pastel-table-wrap">
        <table class="pastel-table">
          <thead>
            <tr>
              <th>税制维度</th>
              ${cmpCodes
                .map(
                  (c) => `<th><div style="display:inline-flex;align-items:center;gap:5px;">${renderFlagSvg(c, 'xs')} ${esc(state.profilesMap[c]?.nameZh || c)}</div></th>`
                )
                .join('')}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>税制框架</strong></td>
              ${cmpCodes.map((c) => `<td>${esc(state.profilesMap[c]?.tax.system || '—')}</td>`).join('')}
            </tr>
            <tr>
              <td><strong>最高个税</strong></td>
              ${cmpCodes.map((c) => `<td class="mono">${esc(state.profilesMap[c]?.tax.pitTop || '—')}</td>`).join('')}
            </tr>
            <tr>
              <td><strong>企业所得税</strong></td>
              ${cmpCodes.map((c) => `<td class="mono">${esc(state.profilesMap[c]?.tax.cit || '—')}</td>`).join('')}
            </tr>
            <tr>
              <td><strong>资本利得税</strong></td>
              ${cmpCodes.map((c) => `<td class="mono">${esc(state.profilesMap[c]?.tax.capGains || '—')}</td>`).join('')}
            </tr>
            <tr>
              <td><strong>属地税制友好度</strong></td>
              ${cmpCodes.map((c) => `<td class="mono" style="color:#15803D;font-weight:900;">${state.profilesMap[c]?.tax.scores.territorial ?? '—'} / 100</td>`).join('')}
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="disclaimer-box">
      <strong>税务合规免责声明：</strong>${esc(shard.disclaimer)}
    </div>
  `;
}
