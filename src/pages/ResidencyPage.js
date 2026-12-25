/**
 * Sub-Page 2 (under 探索): 居留规划 (Residency & Route Planner) — Bright Sky-Pastel Style
 * Preserves #residency-plan-output partial live DOM patching & mandatory non-guarantee disclaimer.
 */

import { esc } from '../components/PassportBook.js';
import { renderFlagSvg } from '../components/FlagIcon.js';
import { renderSkyHeroBanner } from '../components/AraraVisuals.js';
import { filterResidencyPrograms, buildResidencyRoutePlan } from '../services/residencyService.js';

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
    <div class="two-col-grid" style="margin-bottom:10px;">
      <div style="background:#EFF7FF;border:1px solid #CFE3FA;border-radius:14px;padding:10px;text-align:center;">
        <div style="font-size:11px;color:#5B718F;font-weight:700;">预计准备 + 审核周期</div>
        <strong class="mono" style="font-size:18px;color:#0E67DC;">~${plan.estTotalMonths} 个月</strong>
      </div>
      <div style="background:#FFF8E7;border:1px solid #F7DC9C;border-radius:14px;padding:10px;text-align:center;">
        <div style="font-size:11px;color:#5B718F;font-weight:700;">行政 / 公证杂费估算</div>
        <strong class="mono" style="font-size:18px;color:#B45309;">~$${plan.estExtraAdminUsd.toLocaleString()}</strong>
      </div>
    </div>

    <div style="display:flex;flex-direction:column;gap:7px;">
      ${plan.steps
        .map(
          (st) => `
          <div style="background:#F6FAFF;border:1px solid #E1EEFC;border-radius:13px;padding:10px 12px;">
            <div style="display:flex;justify-content:space-between;gap:6px;">
              <strong style="font-size:12.5px;color:#0E67DC;">${esc(st.phase)}</strong>
              <span class="mono" style="font-size:11px;color:#5B718F;font-weight:700;">${esc(st.months)}</span>
            </div>
            <div style="font-size:12px;color:#2C415E;margin-top:3px;line-height:1.45;">${esc(st.detail)}</div>
          </div>
        `
        )
        .join('')}
    </div>
  `;
}

export function renderResidencyPage(state, { hideHero = false } = {}) {
  const shard = state.shards.residency;
  if (!shard) {
    return `<div class="white-card" style="padding:26px;text-align:center;color:#5B718F;font-weight:700;">正在加载全球合规居留项目数据包…</div>`;
  }

  const f = state.residencyFilter || { category: 'ALL', maxBudgetUsd: 1000000, search: '' };
  const list = filterResidencyPrograms(shard.programs, f);
  const selectedId = state.residencySelectedId || (list[0] && list[0].id) || shard.programs[0].id;
  const selectedProg = shard.programs.find((p) => p.id === selectedId) || shard.programs[0];

  return `
    ${
      hideHero
        ? ''
        : renderSkyHeroBanner({
            titleHtml: '全球居留规划',
            subtitle: '游民 · 高才 · 投资居留路线与办理时间线推演',
            mascot: 'arara_navigator_hd.png',
            backAction: 'explore',
            compact: true,
          })
    }

    <div class="white-card">
      <div class="two-col-grid" style="margin-bottom:10px;">
        <div class="form-field" style="margin-bottom:0;">
          <input type="search" id="residency-search" value="${esc(f.search)}" placeholder="搜索国家或项目（如 葡萄牙 / 游民 / 高才 / 黄金签）…" />
        </div>
        <div class="form-field" style="margin-bottom:0;">
          <select id="residency-budget">
            <option value="1000000" ${f.maxBudgetUsd >= 1000000 ? 'selected' : ''}>全部资金门槛</option>
            <option value="0" ${f.maxBudgetUsd === 0 ? 'selected' : ''}>零强制投资（仅收入或学历门槛）</option>
            <option value="200000" ${f.maxBudgetUsd === 200000 ? 'selected' : ''}>$20 万美元以内</option>
            <option value="350000" ${f.maxBudgetUsd === 350000 ? 'selected' : ''}>$35 万美元以内</option>
          </select>
        </div>
      </div>
      <div class="chip-row">
        ${['ALL', '游民', '投资', '人才', '属地']
          .map(
            (cat) =>
              `<button type="button" class="chip ${f.category === cat ? 'active' : ''}" data-res-cat="${cat}">${cat === 'ALL' ? '全部类型' : cat}</button>`
          )
          .join('')}
      </div>
    </div>

    <!-- Route Planner Card -->
    <section class="white-card">
      <div class="section-head">
        <span class="section-title">🧭 路径时间线推演 · ${esc(selectedProg.countryName)} ${esc(selectedProg.programName)}</span>
        <span class="prov-badge prov-${esc(selectedProg.dataStatus)}">${esc(selectedProg.dataStatus)}</span>
      </div>

      <div class="two-col-grid" style="margin-bottom:10px;">
        <div class="form-field" style="margin-bottom:0;">
          <label for="res-family-input">随行家庭人数（含主申请人）</label>
          <input id="res-family-input" type="number" min="1" max="8" value="${state.residencyFamily || 1}" />
        </div>
        <div style="display:flex;align-items:flex-end;">
          <label class="toggle-check" style="width:100%;">
            <input type="checkbox" id="res-want-cit" ${state.residencyWantCit ? 'checked' : ''} />
            <span>关注长期入籍衔接条件</span>
          </label>
        </div>
      </div>

      <div id="residency-plan-output">
        ${renderResidencyPlanOutput(state)}
      </div>
    </section>

    <!-- Program List -->
    <div style="display:flex;flex-direction:column;gap:10px;">
      ${
        list.length
          ? list
              .map((p) => {
                const isSel = p.id === selectedProg.id;
                return `
                  <article class="white-card" style="cursor:pointer;${isSel ? 'border:2px solid #1379F0;background:#F4F9FF;' : ''}" data-res-select="${esc(p.id)}">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;flex-wrap:wrap;margin-bottom:6px;">
                      <div style="display:inline-flex;align-items:center;gap:7px;">
                        ${renderFlagSvg(p.countryCode, 'sm')}
                        <strong style="font-size:14.5px;">${esc(p.countryName)} · ${esc(p.programName)}</strong>
                      </div>
                      <span class="pill pill-green mono">~${p.processingMonths} 个月</span>
                    </div>
                    <div style="display:flex;gap:6px;flex-wrap:wrap;margin-bottom:7px;">
                      <span class="pill pill-blue">${esc(p.category)}</span>
                      ${
                        p.minFinancialUsd === 0
                          ? '<span class="pill pill-amber">无强制大额投资</span>'
                          : `<span class="pill pill-purple mono">参考门槛 ~$${p.minFinancialUsd.toLocaleString()}</span>`
                      }
                    </div>
                    <div style="font-size:12px;color:#2C415E;line-height:1.55;">
                      <div><strong>申请条件：</strong>${esc(p.financialLabel)}</div>
                      <div><strong>维持居住：</strong>${esc(p.physicalStayRule)}</div>
                      <div><strong>税制衔接：</strong>${esc(p.taxFeature)}</div>
                      <div style="font-size:11px;color:#8297B2;margin-top:3px;">法规来源：${esc(p.source)}</div>
                    </div>
                  </article>
                `;
              })
              .join('')
          : `<div class="white-card" style="text-align:center;color:#5B718F;">无匹配居留方案，请调整筛选条件。</div>`
      }
    </div>

    <div class="disclaimer-box">
      <strong>非获批承诺声明：</strong>${esc(shard.disclaimer)}
    </div>
  `;
}
