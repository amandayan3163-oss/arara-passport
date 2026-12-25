/**
 * Center 5: Global Lifestyle — First Batch 18 Global Cities + 2–5 City Comparison + Cost of Living Calculator
 */

import { esc } from '../components/PassportBook.js';
import { calculateCityMonthlyCost } from '../services/lifestyleService.js';
import { convertAmount, formatMoneyShort } from '../services/fx.js';
import { ASSET_VER } from '../services/scoreService.js';

export function renderLifestylePage(state) {
  const shard = state.shards.cities;
  if (!shard) {
    return `<div class="card shimmer" style="height:220px;display:flex;align-items:center;justify-content:center;">正在按需加载 18 城生活成本分片…</div>`;
  }

  const cities = shard.cities;
  const citiesMap = {};
  cities.forEach((c) => (citiesMap[c.id] = c));

  const calcCfg = state.cityCalc || { household: 'single', tier: 'comfort', includeCoworking: true };
  const selectedIds = (state.lifestyleCityIds || ['shanghai', 'tokyo', 'singapore'])
    .filter((id) => citiesMap[id])
    .slice(0, 5);
  const selectedCities = selectedIds.map((id) => citiesMap[id]);
  const addable = cities.filter((c) => !selectedIds.includes(c.id));
  const baseCur = state.fxBase || 'CNY';

  const calcs = selectedCities.map((city) => ({
    city,
    cost: calculateCityMonthlyCost(city, calcCfg),
  }));

  return `
    <section class="hero-banner">
      <div class="hero-copy">
        <span class="hero-eyebrow">GLOBAL LIFESTYLE · 18 CITIES & COST OF LIVING CALCULATOR</span>
        <h1 class="hero-title">首批 18 城生活情报 · 2–5 城并排对比 & 成本计算器</h1>
        <p class="hero-desc">
          按家庭规模、居住档位与办公需求实时拆分房租、餐饮、交通、水电网与医疗预算，并同步按置顶基准币种（${esc(baseCur)}）折算。
        </p>
      </div>
      <div class="hero-mascot-wrap">
        <div class="mascot-medallion lg">
          <img src="./src/assets/arara/arara_world_hd.png?v=${ASSET_VER}" alt="Arara 18城生活" />
        </div>
      </div>
    </section>

    <div class="card" style="margin-bottom:14px;">
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
        <strong style="font-size:15px;">🧮 Cost of Living Calculator · 生活成本参数</strong>
        <span class="prov-badge prov-SECONDARY">SECONDARY · 18 城中位月度参考</span>
      </div>

      <div class="three-col-grid" style="margin-bottom:12px;">
        <div class="form-field" style="margin-bottom:0;">
          <label for="city-household">居住规模</label>
          <select id="city-household">
            <option value="single" ${calcCfg.household === 'single' ? 'selected' : ''}>单人游民 / 职场（1居）</option>
            <option value="couple" ${calcCfg.household === 'couple' ? 'selected' : ''}>两人伴侣（宽敞1–2居）</option>
            <option value="family" ${calcCfg.household === 'family' ? 'selected' : ''}>三口及以上家庭（3居）</option>
          </select>
        </div>
        <div class="form-field" style="margin-bottom:0;">
          <label for="city-tier">生活品质档位</label>
          <select id="city-tier">
            <option value="lean" ${calcCfg.tier === 'lean' ? 'selected' : ''}>精简本地性价比 (0.78×)</option>
            <option value="comfort" ${calcCfg.tier === 'comfort' ? 'selected' : ''}>品质舒适标准 (1.00×)</option>
            <option value="luxury" ${calcCfg.tier === 'luxury' ? 'selected' : ''}>高端核心地段 (1.48×)</option>
          </select>
        </div>
        <div style="display:flex;align-items:flex-end;">
          <label class="toggle-check" style="width:100%;">
            <input type="checkbox" id="city-cowork" ${calcCfg.includeCoworking ? 'checked' : ''} />
            <span>计入共享办公 / 商业空间</span>
          </label>
        </div>
      </div>

      <div style="display:flex;flex-wrap:wrap;gap:7px;align-items:center;">
        <span class="filter-label">已选对比城市 (${selectedCities.length}/5)：</span>
        ${selectedCities
          .map(
            (c) => `
            <span class="dock-pill">
              ${esc(c.nameZh)} (${esc(c.countryCode)})
              ${selectedCities.length > 2 ? `<button type="button" data-city-remove="${esc(c.id)}">×</button>` : ''}
            </span>
          `
          )
          .join('')}
        ${
          selectedCities.length < 5 && addable.length
            ? `
          <select id="city-add-select" class="select-pill" aria-label="添加对比城市">
            <option value="">+ 添加城市（最多 5 城）…</option>
            ${addable.map((c) => `<option value="${esc(c.id)}">${esc(c.nameZh)} (${esc(c.nameEn)})</option>`).join('')}
          </select>
        `
            : ''
        }
      </div>
    </div>

    <div class="cmp-table-wrap" style="margin-bottom:16px;">
      <table class="cmp-table">
        <thead>
          <tr>
            <th>月度分项 / 城市体验</th>
            ${calcs
              .map(
                ({ city }) =>
                  `<th><button type="button" style="font-weight:800;" data-open-drawer="${esc(city.countryCode)}">${esc(city.nameZh)} <span style="color:#64748B;">${esc(city.countryCode)}</span></button></th>`
              )
              .join('')}
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>月度估算总计 (USD)</td>
            ${calcs.map(({ cost }) => `<td class="mono" style="color:#34D399;font-size:15px;font-weight:900;">$${cost.totalUsd.toLocaleString()}</td>`).join('')}
          </tr>
          <tr>
            <td>折合 ${esc(baseCur)} / 月</td>
            ${calcs
              .map(({ cost }) => {
                const v = convertAmount(cost.totalUsd, 'USD', baseCur, state.fx.rates);
                return `<td class="mono" style="color:#38BDF8;font-weight:800;">${formatMoneyShort(v)} ${esc(baseCur)}</td>`;
              })
              .join('')}
          </tr>
          <tr><td>房租预算</td>${calcs.map(({ cost }) => `<td class="mono">$${cost.rent.toLocaleString()}</td>`).join('')}</tr>
          <tr><td>餐饮日常</td>${calcs.map(({ cost }) => `<td class="mono">$${cost.food.toLocaleString()}</td>`).join('')}</tr>
          <tr><td>通勤交通</td>${calcs.map(({ cost }) => `<td class="mono">$${cost.transit.toLocaleString()}</td>`).join('')}</tr>
          <tr><td>水电网账单</td>${calcs.map(({ cost }) => `<td class="mono">$${cost.utilities.toLocaleString()}</td>`).join('')}</tr>
          <tr><td>共享办公</td>${calcs.map(({ cost }) => `<td class="mono">$${cost.coworking.toLocaleString()}</td>`).join('')}</tr>
          <tr><td>医疗保险参考</td>${calcs.map(({ cost }) => `<td class="mono">$${cost.health.toLocaleString()}</td>`).join('')}</tr>
          <tr><td>宽带均值</td>${calcs.map(({ city }) => `<td class="mono">${city.internetMbps} Mbps</td>`).join('')}</tr>
          <tr><td>安全 / 气候 / 游玩</td>${calcs.map(({ city }) => `<td class="mono">${city.safetyScore} / ${city.climateScore} / ${city.travelScore}</td>`).join('')}</tr>
        </tbody>
      </table>
    </div>

    <div class="card">
      <strong style="font-size:15px;display:block;margin-bottom:10px;">🏙️ 首批 18 城全览（点击一键加入上方对比）</strong>
      <div class="three-col-grid">
        ${cities
          .map((city) => {
            const c = calculateCityMonthlyCost(city, calcCfg);
            const active = selectedIds.includes(city.id);
            return `
              <div class="card-soft" style="${active ? 'border-color:#38BDF8;' : ''}">
                <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                  <strong style="font-size:14px;">${esc(city.nameZh)} <span style="font-size:11px;color:#64748B;">${esc(city.countryCode)}</span></strong>
                  <span class="mono" style="color:#34D399;font-weight:900;">$${c.totalUsd.toLocaleString()}/月</span>
                </div>
                <p style="margin:5px 0 8px;font-size:11.5px;color:#94A3B8;line-height:1.45;">${esc(city.vibe)}</p>
                <div style="display:flex;justify-content:space-between;align-items:center;">
                  <span class="mono" style="font-size:10.5px;color:#CBD5E1;">安全${city.safetyScore} · 游玩${city.travelScore} · ${city.internetMbps}M</span>
                  <button type="button" class="btn ${active ? 'btn-blue' : 'btn-ghost'} btn-sm" data-city-toggle="${esc(city.id)}">
                    ${active ? '✓ 对比中' : '+ 对比'}
                  </button>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    </div>

    <div class="disclaimer-box"><strong>口径说明：</strong>${esc(shard.note)}</div>
  `;
}
