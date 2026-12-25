/**
 * Center 6: Global Business — 10 Major Industries + 2–5 Country Rule-Based Comparison
 */

import { esc } from '../components/PassportBook.js';
import { scoreBusinessHub, rankHubsForIndustry } from '../services/businessService.js';
import { ASSET_VER } from '../services/scoreService.js';

export function renderBusinessPage(state) {
  const shard = state.shards.business;
  if (!shard) {
    return `<div class="card shimmer" style="height:220px;display:flex;align-items:center;justify-content:center;">正在按需加载 10 大行业商业分片…</div>`;
  }

  const indId = state.businessIndustryId || shard.industries[0].id;
  const industry = shard.industries.find((x) => x.id === indId) || shard.industries[0];
  const hubCodes = Object.keys(shard.hubs);
  const cmpCodes = (state.businessCompareCodes || ['CN', 'SG', 'AE']).filter((c) => shard.hubs[c]).slice(0, 5);
  const addable = hubCodes.filter((c) => !cmpCodes.includes(c));
  const rankedHubs = rankHubsForIndustry(industry, shard.hubs, state.profilesMap);

  return `
    <section class="hero-banner">
      <div class="hero-copy">
        <span class="hero-eyebrow">GLOBAL BUSINESS · 10 INDUSTRIES & RULE-BASED HUB SCORING</span>
        <h1 class="hero-title">10 大行业全球商业落地与 2–5 国规则对比</h1>
        <p class="hero-desc">
          完全公开可验证的四因子规则打分（市场生态 · 合法税制与监管 · 人才基建 · 跨境收款便利），支持 2–5 个商业枢纽同屏评估。
        </p>
      </div>
      <div class="hero-mascot-wrap">
        <div class="mascot-medallion lg">
          <img src="./src/assets/arara/arara_compare_hd.png?v=${ASSET_VER}" alt="Arara 商业评估" />
        </div>
      </div>
    </section>

    <div class="card" style="margin-bottom:14px;">
      <strong style="font-size:14px;display:block;margin-bottom:8px;">🏭 选择核心赛道（共 10 大行业）</strong>
      <div class="filter-chip-row" style="margin-bottom:10px;">
        ${shard.industries
          .map(
            (ind) =>
              `<button type="button" class="chip ${ind.id === industry.id ? 'active' : ''}" data-biz-ind="${esc(ind.id)}">${ind.icon} ${esc(ind.nameZh)}</button>`
          )
          .join('')}
      </div>
      <div style="font-size:11.5px;color:#94A3B8;">
        当前赛道透明权重：市场生态 <strong class="mono">${Math.round(industry.weights.market * 100)}%</strong> · 监管税制 <strong class="mono">${Math.round(industry.weights.taxReg * 100)}%</strong> · 人才基建 <strong class="mono">${Math.round(industry.weights.talent * 100)}%</strong> · 跨境收款 <strong class="mono">${Math.round(industry.weights.payment * 100)}%</strong>
      </div>
    </div>

    <div class="card" style="margin-bottom:14px;">
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
        <strong style="font-size:15px;">⚖️ ${industry.icon} ${esc(industry.nameZh)} · 2–5 国并排对比 (${cmpCodes.length}/5)</strong>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          ${cmpCodes
            .map(
              (c) => `
              <span class="dock-pill">
                ${esc(state.profilesMap[c]?.nameZh || c)} (${esc(c)})
                ${cmpCodes.length > 2 ? `<button type="button" data-biz-remove="${esc(c)}">×</button>` : ''}
              </span>
            `
            )
            .join('')}
          ${
            cmpCodes.length < 5 && addable.length
              ? `
            <select id="biz-add-select" class="select-pill" aria-label="添加商业对比国">
              <option value="">+ 添加枢纽国…</option>
              ${addable.map((c) => `<option value="${esc(c)}">${esc(state.profilesMap[c]?.nameZh || c)} (${esc(c)})</option>`).join('')}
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
              <th>规则打分因子</th>
              ${cmpCodes.map((c) => `<th>${esc(state.profilesMap[c]?.nameZh || c)} (${esc(c)})</th>`).join('')}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>赛道规则总分</td>
              ${cmpCodes
                .map((c) => {
                  const s = scoreBusinessHub(industry, c, shard.hubs);
                  return `<td class="mono" style="color:#34D399;font-size:15px;font-weight:900;">${s.total ?? '—'} / 100</td>`;
                })
                .join('')}
            </tr>
            <tr>
              <td>市场规模与生态</td>
              ${cmpCodes.map((c) => `<td class="mono">${scoreBusinessHub(industry, c, shard.hubs).market ?? '—'}</td>`).join('')}
            </tr>
            <tr>
              <td>监管与合法税制效率</td>
              ${cmpCodes.map((c) => `<td class="mono">${scoreBusinessHub(industry, c, shard.hubs).taxReg ?? '—'}</td>`).join('')}
            </tr>
            <tr>
              <td>人才密度与基建</td>
              ${cmpCodes.map((c) => `<td class="mono">${scoreBusinessHub(industry, c, shard.hubs).talent ?? '—'}</td>`).join('')}
            </tr>
            <tr>
              <td>跨境收款与结汇便利</td>
              ${cmpCodes.map((c) => `<td class="mono">${scoreBusinessHub(industry, c, shard.hubs).payment ?? '—'}</td>`).join('')}
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="card">
      <strong style="font-size:14.5px;display:block;margin-bottom:10px;">🏆 ${esc(industry.nameZh)} · 12 大商业枢纽全排行</strong>
      ${rankedHubs
        .map(
          (item, idx) => `
          <div class="fx-row" style="margin-bottom:6px;cursor:pointer;" data-open-drawer="${esc(item.code)}">
            <span><strong class="mono" style="color:${idx < 3 ? '#FBBF24' : '#94A3B8'};margin-right:8px;">#${idx + 1}</strong>${esc(item.country.nameZh)} (${esc(item.code)})</span>
            <span class="mono" style="color:#38BDF8;font-weight:800;">${item.score.total} / 100 <span style="font-size:10.5px;color:#64748B;">(市场${item.score.market}·税制${item.score.taxReg}·收款${item.score.payment})</span></span>
          </div>
        `
        )
        .join('')}
    </div>

    <div class="disclaimer-box"><strong>计算规则：</strong>${esc(shard.scoringFormula)}；当前口径为 <code>SECONDARY</code> 宏观参考，不构成商业投资建议。</div>
  `;
}
