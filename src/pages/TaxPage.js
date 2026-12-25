/**
 * Center 4: Global Tax Comparison & Multi-Rule Tax Residency Calculator
 * - Uses genuine country-specific statutory tests (US SPT weighted, UK SRT ties, Cyprus 60-day, CN 6-yr, PT abode, AE 90/183d, etc.)
 * - Zero non-compliant wording; strictly 合法税务筹划 & 属地规则说明.
 */

import { esc } from '../components/PassportBook.js';
import { evaluateTaxResidency } from '../services/taxService.js';
import { ASSET_VER } from '../services/scoreService.js';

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
    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:10px;">
      <strong style="font-size:15px;">📋 法定规则判定结果</strong>
      <span class="prov-badge prov-${esc(result.confidence)}">${esc(result.confidence)}</span>
    </div>

    <div class="synergy-card ${result.isTaxResident ? 'synergy-amber' : 'synergy-green'}" style="font-size:13.5px;">
      <strong>${result.isTaxResident ? '⚠️ ' : '✓ '}${esc(result.statusLabel)}</strong>
      <div style="margin-top:5px;font-size:12px;">判定明细：${esc(result.triggeredRule)}</div>
    </div>

    <div class="card-soft" style="margin-bottom:10px;font-size:12px;color:#CBD5E1;line-height:1.55;">
      <div><strong>该国法定门槛摘要：</strong>${esc(currentRule.headlineRule)}</div>
      <div style="margin-top:6px;"><strong>合法税务筹划与合规提示：</strong>${esc(result.planningNote)}</div>
      <div style="margin-top:6px;font-size:11px;color:#94A3B8;">法规来源：${esc(currentRule.source)}</div>
    </div>

    <div class="fx-hero-grid" style="margin-bottom:0;">
      <div class="fx-box"><div class="lbl">最高个税边际</div><div class="val" style="font-size:14px;">${esc(currentRule.pitTop)}</div></div>
      <div class="fx-box"><div class="lbl">企业所得税</div><div class="val" style="font-size:14px;">${esc(currentRule.cit)}</div></div>
      <div class="fx-box"><div class="lbl">属地友好分</div><div class="val" style="font-size:16px;color:#34D399;">${currentRule.territorialFriendly}/100</div></div>
    </div>
  `;
}

export function renderTaxPage(state) {
  const shard = state.shards.tax;
  if (!shard) {
    return `<div class="card shimmer" style="height:220px;display:flex;align-items:center;justify-content:center;">正在按需加载全球税务规则分片…</div>`;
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

  // 2–5 Country Legal Tax Comparison
  const cmpCodes = (state.taxCompareCodes || ['CN', 'SG', 'AE']).filter((c) => state.profilesMap[c]).slice(0, 5);
  const addable = shard.jurisdictions.filter((j) => !cmpCodes.includes(j.code));

  return `
    <section class="hero-banner">
      <div class="hero-copy">
        <span class="hero-eyebrow">GLOBAL TAX INTELLIGENCE · MULTI-RULE TAX RESIDENCY CALCULATOR</span>
        <h1 class="hero-title">全球合法税务筹划对比 & 多规则税务居民计算器</h1>
        <p class="hero-desc">
          按各国法定判定框架计算税务居民风险（美国 3 年加权 SPT、塞浦路斯 60 天、英国 SRT 联系数、中国 6 年宽限、葡萄牙惯常住所等），拒绝粗暴套用单一 183 天规则。
        </p>
      </div>
      <div class="hero-mascot-wrap">
        <div class="mascot-medallion lg">
          <img src="./src/assets/arara/arara_compare_hd.png?v=${ASSET_VER}" alt="Arara 税务天平" />
        </div>
      </div>
    </section>

    <div class="two-col-grid" style="margin-bottom:16px;align-items:start;">
      <div class="card">
        <strong style="font-size:15px;display:block;margin-bottom:10px;">🧮 各国法定税务居民计算器 (Tax Residency Calculator)</strong>

        <div class="form-field">
          <label for="tax-calc-code">选择评估司法管辖区（共 ${shard.jurisdictions.length} 个独立规则引擎）</label>
          <select id="tax-calc-code">
            ${shard.jurisdictions
              .map(
                (j) => `<option value="${esc(j.code)}" ${j.code === calc.jurisdictionCode ? 'selected' : ''}>${esc(j.nameZh)} (${esc(j.code)}) — ${esc(j.systemTag)}</option>`
              )
              .join('')}
          </select>
        </div>

        <div class="three-col-grid" style="gap:8px;margin-bottom:10px;">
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

        <div class="two-col-grid" style="gap:8px;margin-bottom:10px;">
          <div class="form-field" style="margin-bottom:0;">
            <label for="tax-consec-yrs">连续居留年数（中/日规则）</label>
            <input id="tax-consec-yrs" type="number" min="0" max="30" value="${calc.consecutiveResidenceYears}" />
          </div>
          <div class="form-field" style="margin-bottom:0;">
            <label for="tax-uk-ties">英国固定联系数 0–5（UK SRT）</label>
            <input id="tax-uk-ties" type="number" min="0" max="5" value="${calc.ukTiesCount}" />
          </div>
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:7px;">
          <label class="toggle-check"><input type="checkbox" id="tax-home" ${calc.hasPermanentHome ? 'checked' : ''} /><span>当地常住住所</span></label>
          <label class="toggle-check"><input type="checkbox" id="tax-vital" ${calc.hasCenterOfVitalInterests ? 'checked' : ''} /><span>核心利益/家庭中心</span></label>
          <label class="toggle-check"><input type="checkbox" id="tax-biz" ${calc.hasLocalEmploymentOrBusiness ? 'checked' : ''} /><span>本地受雇/董事/税号</span></label>
          <label class="toggle-check"><input type="checkbox" id="tax-perm" ${calc.isCitizenOrPermanentVisa ? 'checked' : ''} /><span>该国公民/绿卡/永居签</span></label>
          <label class="toggle-check"><input type="checkbox" id="tax-noother" ${calc.noOther183DayCountry ? 'checked' : ''} /><span>无任何他国住满 183 天</span></label>
        </div>
      </div>

      <div class="card" id="tax-result-panel">
        ${renderTaxResultInner(state)}
      </div>
    </div>

    <div class="card">
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
        <strong style="font-size:15px;">⚖️ 2–5 国合法税制横向对比 (${cmpCodes.length}/5)</strong>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          ${cmpCodes
            .map(
              (c) => `
              <span class="dock-pill">
                ${esc(state.profilesMap[c]?.nameZh || c)} (${esc(c)})
                ${cmpCodes.length > 2 ? `<button type="button" data-tax-cmp-remove="${esc(c)}">×</button>` : ''}
              </span>
            `
            )
            .join('')}
          ${
            cmpCodes.length < 5 && addable.length
              ? `
            <select id="tax-cmp-add" class="select-pill" aria-label="添加税务对比国">
              <option value="">+ 添加对比国…</option>
              ${addable.map((j) => `<option value="${esc(j.code)}">${esc(j.nameZh)} (${esc(j.code)})</option>`).join('')}
            </select>
          `
              : ''
          }
        </div>
      </div>

      <div class="cmp-table-wrap">
        <table class="cmp-table">
          <thead>
            <tr>
              <th>税制维度</th>
              ${cmpCodes.map((c) => `<th>${esc(state.profilesMap[c]?.nameZh || c)} (${esc(c)})</th>`).join('')}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>税制框架</td>
              ${cmpCodes.map((c) => `<td>${esc(state.profilesMap[c]?.tax.system || '—')}</td>`).join('')}
            </tr>
            <tr>
              <td>个税边际</td>
              ${cmpCodes.map((c) => `<td class="mono">${esc(state.profilesMap[c]?.tax.pitTop || '—')}</td>`).join('')}
            </tr>
            <tr>
              <td>企业所得税</td>
              ${cmpCodes.map((c) => `<td class="mono">${esc(state.profilesMap[c]?.tax.cit || '—')}</td>`).join('')}
            </tr>
            <tr>
              <td>资本利得税</td>
              ${cmpCodes.map((c) => `<td class="mono">${esc(state.profilesMap[c]?.tax.capGains || '—')}</td>`).join('')}
            </tr>
            <tr>
              <td>属地税制友好度</td>
              ${cmpCodes.map((c) => `<td class="mono" style="color:#34D399;font-weight:800;">${state.profilesMap[c]?.tax.scores.territorial ?? '—'} / 100</td>`).join('')}
            </tr>
            <tr>
              <td>国际合规强度</td>
              ${cmpCodes.map((c) => `<td>${esc(state.profilesMap[c]?.tax.cfcIntensity || '—')}</td>`).join('')}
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
