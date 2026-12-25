/**
 * Sub-Page 5 (under 探索): 商业机会 (10 Major Industries x 12 Global Business Hubs)
 * Bright Sky-Pastel Style
 */

import { esc } from '../components/PassportBook.js';
import { renderFlagSvg } from '../components/FlagIcon.js';
import { renderSkyHeroBanner } from '../components/AraraVisuals.js';
import { scoreBusinessHub, rankHubsForIndustry } from '../services/businessService.js';

export function renderBusinessPage(state) {
  const shard = state.shards.business;
  if (!shard) {
    return `<div class="white-card" style="padding:26px;text-align:center;color:#5B718F;font-weight:700;">正在加载全球 10 大行业商业评估数据包…</div>`;
  }

  const indId = state.businessIndustryId || shard.industries[0].id;
  const industry = shard.industries.find((x) => x.id === indId) || shard.industries[0];
  const hubCodes = Object.keys(shard.hubs);
  const cmpCodes = (state.businessCompareCodes || ['CN', 'SG', 'AE']).filter((c) => shard.hubs[c]).slice(0, 5);
  const addable = hubCodes.filter((c) => !cmpCodes.includes(c));
  const rankedHubs = rankHubsForIndustry(industry, shard.hubs, state.profilesMap);

  return `
    ${renderSkyHeroBanner({
      titleHtml: '全球商业机会评估',
      subtitle: '10 大重点赛道 · 12 大全球商业枢纽透明规则评分',
      mascot: 'arara_compare_hd.png',
      backAction: 'explore',
      compact: true,
    })}

    <div class="white-card">
      <div class="section-head">
        <span class="section-title">🏭 选择评估行业（共 10 大赛道）</span>
        <span class="prov-badge prov-SECONDARY">透明规则引擎</span>
      </div>
      <div class="chip-row" style="margin-bottom:8px;">
        ${shard.industries
          .map(
            (ind) =>
              `<button type="button" class="chip ${ind.id === industry.id ? 'active' : ''}" data-biz-ind="${esc(ind.id)}">${ind.icon} ${esc(ind.nameZh)}</button>`
          )
          .join('')}
      </div>
      <div style="font-size:11.5px;color:#5B718F;font-weight:600;">
        当前权重：市场生态 <strong class="mono">${Math.round(industry.weights.market * 100)}%</strong> · 监管与合法税制 <strong class="mono">${Math.round(industry.weights.taxReg * 100)}%</strong> · 人才基建 <strong class="mono">${Math.round(industry.weights.talent * 100)}%</strong> · 跨境收款 <strong class="mono">${Math.round(industry.weights.payment * 100)}%</strong>
      </div>
    </div>

    <div class="white-card">
      <div class="section-head" style="flex-wrap:wrap;">
        <span class="section-title">⚖️ ${industry.icon} ${esc(industry.nameZh)} · 2–5 国对比 (${cmpCodes.length}/5)</span>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          ${cmpCodes
            .map(
              (c) => `
              <span class="pill pill-blue">
                ${esc(state.profilesMap[c]?.nameZh || c)}
                ${cmpCodes.length > 2 ? `<button type="button" style="font-weight:900;margin-left:3px;" data-biz-remove="${esc(c)}">×</button>` : ''}
              </span>
            `
            )
            .join('')}
          ${
            cmpCodes.length < 5 && addable.length
              ? `
              <select id="biz-add-select" class="select-pill" aria-label="添加商业对比国">
                <option value="">+ 添加枢纽</option>
                ${addable.map((c) => `<option value="${esc(c)}">${esc(state.profilesMap[c]?.nameZh || c)} (${esc(c)})</option>`).join('')}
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
              <th>评分维度</th>
              ${cmpCodes
                .map(
                  (c) => `<th><div style="display:inline-flex;align-items:center;gap:5px;">${renderFlagSvg(c, 'xs')} ${esc(state.profilesMap[c]?.nameZh || c)}</div></th>`
                )
                .join('')}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>赛道综合得分</strong></td>
              ${cmpCodes
                .map((c) => {
                  const sc = scoreBusinessHub(industry, c, shard.hubs);
                  return `<td class="mono" style="font-size:16px;font-weight:900;color:#0E67DC;">${sc.total} / 100</td>`;
                })
                .join('')}
            </tr>
            <tr><td>市场与供应链</td>${cmpCodes.map((c) => `<td class="mono">${scoreBusinessHub(industry, c, shard.hubs).market}</td>`).join('')}</tr>
            <tr><td>监管与合法税率</td>${cmpCodes.map((c) => `<td class="mono">${scoreBusinessHub(industry, c, shard.hubs).taxReg}</td>`).join('')}</tr>
            <tr><td>人才与数字基建</td>${cmpCodes.map((c) => `<td class="mono">${scoreBusinessHub(industry, c, shard.hubs).talent}</td>`).join('')}</tr>
            <tr><td>跨境结算便利度</td>${cmpCodes.map((c) => `<td class="mono">${scoreBusinessHub(industry, c, shard.hubs).payment}</td>`).join('')}</tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="white-card">
      <div class="section-head">
        <span class="section-title">🏆 12 大全球商业枢纽排名 · ${esc(industry.nameZh)}</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:7px;">
        ${rankedHubs
          .map(
            (row, idx) => `
            <div class="qs-row" style="background:#F6FAFF;border:1px solid #E2EFFC;" data-open-country="${esc(row.code)}">
              <div style="display:flex;align-items:center;gap:9px;">
                <span class="mono" style="width:24px;font-weight:900;color:${idx < 3 ? '#D97706' : '#5B718F'};">#${idx + 1}</span>
                ${renderFlagSvg(row.code, 'sm')}
                <div>
                  <strong style="font-size:13.5px;">${esc(row.country.nameZh)} (${esc(row.code)})</strong>
                  <div style="font-size:11px;color:#5B718F;">${esc((row.country.highlights || []).join(' · '))}</div>
                </div>
              </div>
              <strong class="mono" style="font-size:15.5px;color:#0E67DC;">${row.score.total} 分</strong>
            </div>
          `
          )
          .join('')}
      </div>
    </div>
  `;
}
