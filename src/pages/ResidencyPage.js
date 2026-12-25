/**
 * Center 3: Global Residency & Route Planner (On-Demand /data/residency/programs.json)
 * Includes mandatory non-guarantee disclaimer.
 */

import { esc } from '../components/PassportBook.js';
import { filterResidencyPrograms, buildResidencyRoutePlan } from '../services/residencyService.js';
import { ASSET_VER } from '../services/scoreService.js';

export function renderResidencyPlanOutput(state) {
  const shard = state.shards.residency;
  if (!shard) return '';
  const f = state.residencyFilter || { category: 'ALL', maxBudgetUsd: 1000000, search: '' };
  const list = filterResidencyPrograms(shard.programs, f);
  const selectedId = state.residencySelectedId || (list[0] && list[0].id) || shard.programs[0].id;
  const selectedProg = shard.programs.find((p) => p.id === selectedId) || shard.programs[0];
  const plan = buildResidencyRoutePlan(selectedProg, {
    familyMembers: state.residencyFamily || 1,
    needCitizenshipPath: Boolean(state.residencyWantCit),
  });

  return `
    <div class="fx-hero-grid" style="grid-template-columns:repeat(2,1fr);margin-bottom:12px;">
      <div class="fx-box">
        <div class="lbl">预计准备+审核周期</div>
        <div class="val" style="color:#38BDF8;">~${plan.estTotalMonths} 个月</div>
        <div class="sub">随使领馆排期波动</div>
      </div>
      <div class="fx-box">
        <div class="lbl">行政/公证杂费估算</div>
        <div class="val" style="color:#FBBF24;">~$${plan.estExtraAdminUsd.toLocaleString()}</div>
        <div class="sub">不含房产/投资本金</div>
      </div>
    </div>

    ${plan.steps
      .map(
        (st) => `
        <div class="card-soft" style="margin-bottom:8px;">
          <div style="display:flex;justify-content:space-between;gap:6px;">
            <strong style="font-size:12.5px;color:#34D399;">${esc(st.phase)}</strong>
            <span class="mono" style="font-size:11px;color:#94A3B8;">${esc(st.months)}</span>
          </div>
          <div style="font-size:12px;color:#CBD5E1;margin-top:4px;line-height:1.45;">${esc(st.detail)}</div>
        </div>
      `
      )
      .join('')}
  `;
}

export function renderResidencyPage(state) {
  const shard = state.shards.residency;
  if (!shard) {
    return `<div class="card shimmer" style="height:220px;display:flex;align-items:center;justify-content:center;">正在按需加载全球居留分片数据包…</div>`;
  }

  const f = state.residencyFilter || { category: 'ALL', maxBudgetUsd: 1000000, search: '' };
  const list = filterResidencyPrograms(shard.programs, f);
  const selectedId = state.residencySelectedId || (list[0] && list[0].id) || shard.programs[0].id;
  const selectedProg = shard.programs.find((p) => p.id === selectedId) || shard.programs[0];
  const plan = buildResidencyRoutePlan(selectedProg, {
    familyMembers: state.residencyFamily || 1,
    needCitizenshipPath: Boolean(state.residencyWantCit),
  });

  return `
    <section class="hero-banner">
      <div class="hero-copy">
        <span class="hero-eyebrow">GLOBAL RESIDENCY & ROUTE PLANNER · SHARDED DATA</span>
        <h1 class="hero-title">全球合规居留项目库与路径时间线推演</h1>
        <p class="hero-desc">
          覆盖高才、数字游民、房产/存款长居与属地税籍路线。所有周期与门槛均基于各国公开移民局框架整理，<strong>绝不承诺获批或替代持牌移民律师</strong>。
        </p>
      </div>
      <div class="hero-mascot-wrap">
        <div class="mascot-medallion lg">
          <img src="./src/assets/arara/arara_navigator_hd.png?v=${ASSET_VER}" alt="Arara 居留路线" />
        </div>
      </div>
    </section>

    <div class="filter-panel">
      <div class="filter-top-row">
        <div class="search-box">
          <span>🔍</span>
          <input type="search" id="residency-search" value="${esc(f.search)}" placeholder="搜国家、签证名或特征（如 游民 / 黄金签 / 高才 / 零个税）…" />
        </div>
        <select id="residency-budget" class="select-pill">
          <option value="1000000" ${f.maxBudgetUsd >= 1000000 ? 'selected' : ''}>全部资金门槛</option>
          <option value="0" ${f.maxBudgetUsd === 0 ? 'selected' : ''}>零投资 / 仅收入或学历门槛</option>
          <option value="200000" ${f.maxBudgetUsd === 200000 ? 'selected' : ''}>$20 万美元以内</option>
          <option value="350000" ${f.maxBudgetUsd === 350000 ? 'selected' : ''}>$35 万美元以内</option>
        </select>
      </div>
      <div class="filter-chip-row">
        ${['ALL', '游民', '投资', '人才', '属地']
          .map(
            (cat) =>
              `<button type="button" class="chip ${f.category === cat ? 'active' : ''}" data-res-cat="${cat}">${cat === 'ALL' ? '全部类型' : cat}</button>`
          )
          .join('')}
      </div>
    </div>

    <div class="two-col-grid" style="align-items:start;">
      <div style="display:flex;flex-direction:column;gap:10px;">
        ${
          list.length
            ? list
                .map(
                  (p) => `
                  <article class="card" style="cursor:pointer;${p.id === selectedProg.id ? 'border-color:#38BDF8;background:#0F223D;' : ''}" data-res-select="${esc(p.id)}">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;margin-bottom:6px;">
                      <strong style="font-size:15px;">${esc(p.countryName)} (${esc(p.countryCode)}) · ${esc(p.programName)}</strong>
                      <span class="prov-badge prov-${esc(p.dataStatus)}">${esc(p.dataStatus)}</span>
                    </div>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:7px;">
                      <span class="pill pill-blue">${esc(p.category)}</span>
                      <span class="pill pill-green mono">参考周期 ~${p.processingMonths} 个月</span>
                      ${p.minFinancialUsd === 0 ? '<span class="pill pill-gold">无强制大额投资</span>' : `<span class="pill pill-amber mono">门槛 ~$${p.minFinancialUsd.toLocaleString()}</span>`}
                    </div>
                    <div style="font-size:12px;color:#CBD5E1;line-height:1.5;">
                      <div><strong>资格框架：</strong>${esc(p.financialLabel)}</div>
                      <div><strong>居住维持：</strong>${esc(p.physicalStayRule)}</div>
                      <div><strong>税务特征：</strong>${esc(p.taxFeature)}</div>
                      <div style="font-size:11px;color:#64748B;margin-top:4px;">来源：${esc(p.source)}</div>
                    </div>
                  </article>
                `
                )
                .join('')
            : `<div class="card">当前条件下无匹配居留项目，请放宽预算或关键词。</div>`
        }
      </div>

      <div class="card" style="position:sticky;top:76px;">
        <strong style="font-size:15.5px;display:block;margin-bottom:6px;">🧭 Route Planner · 路线时间线推演器</strong>
        <div style="font-size:12.5px;color:#38BDF8;font-weight:800;margin-bottom:10px;">
          当前推演：${esc(plan.program.countryName)} · ${esc(plan.program.programName)}
        </div>

        <div class="two-col-grid" style="margin-bottom:12px;">
          <div class="form-field" style="margin-bottom:0;">
            <label for="res-family-input">随行家庭人数（含主申）</label>
            <input id="res-family-input" type="number" min="1" max="8" value="${state.residencyFamily || 1}" />
          </div>
          <div style="display:flex;align-items:flex-end;">
            <label class="toggle-check" style="width:100%;">
              <input type="checkbox" id="res-want-cit" ${state.residencyWantCit ? 'checked' : ''} />
              <span>关注长期入籍衔接</span>
            </label>
          </div>
        </div>

        <div id="residency-plan-output">
          ${renderResidencyPlanOutput(state)}
        </div>

        <button type="button" class="btn btn-blue btn-sm" style="width:100%;margin-top:4px;" data-open-drawer="${esc(plan.program.countryCode)}">
          打开 ${esc(plan.program.countryName)} 完整国家抽屉 →
        </button>

        <div class="disclaimer-box" style="margin-top:12px;">
          <strong>非获批承诺声明：</strong>${esc(shard.disclaimer)}
        </div>
      </div>
    </div>
  `;
}
