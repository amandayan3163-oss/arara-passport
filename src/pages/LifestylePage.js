/**
 * Sub-Page 4 (under 探索): 生活城市 (18 Global Cities + 2-5 City Comparison + Cost of Living Calculator)
 * Bright Sky-Pastel Style
 */

import { esc } from '../components/PassportBook.js';
import { renderFlagSvg } from '../components/FlagIcon.js';
import { renderSkyHeroBanner } from '../components/AraraVisuals.js';
import { calculateCityMonthlyCost } from '../services/lifestyleService.js';
import { convertAmount, formatMoneyShort } from '../services/fx.js';

export function renderLifestylePage(state) {
  const shard = state.shards.cities;
  if (!shard) {
    return `<div class="white-card" style="padding:26px;text-align:center;color:#5B718F;font-weight:700;">正在加载全球 18 城生活成本数据包…</div>`;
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
    ${renderSkyHeroBanner({
      titleHtml: '全球生活城市成本',
      subtitle: '首批 18 座全球标杆城市 · 2-5 城并排对比与分项计算器',
      mascot: 'arara_world_hd.png',
      backAction: 'explore',
      compact: true,
    })}

    <div class="white-card">
      <div class="section-head">
        <span class="section-title">🧮 生活成本计算器参数</span>
        <span class="prov-badge prov-SECONDARY">18 城月度样本</span>
      </div>

      <div class="three-col-grid">
        <div class="form-field" style="margin-bottom:0;">
          <label for="city-household">家庭规模</label>
          <select id="city-household">
            <option value="single" ${calcCfg.household === 'single' ? 'selected' : ''}>单人旅居 / 职场（1居）</option>
            <option value="couple" ${calcCfg.household === 'couple' ? 'selected' : ''}>双人伴侣（1-2居）</option>
            <option value="family" ${calcCfg.household === 'family' ? 'selected' : ''}>三口及以上家庭（3居）</option>
          </select>
        </div>

        <div class="form-field" style="margin-bottom:0;">
          <label for="city-tier">消费与地段档位</label>
          <select id="city-tier">
            <option value="lean" ${calcCfg.tier === 'lean' ? 'selected' : ''}>精打细算 / 非核心区 (0.78×)</option>
            <option value="comfort" ${calcCfg.tier === 'comfort' ? 'selected' : ''}>品质舒适 / 便捷生活圈 (1.0×)</option>
            <option value="luxury" ${calcCfg.tier === 'luxury' ? 'selected' : ''}>高端核心地段 (1.48×)</option>
          </select>
        </div>

        <div style="display:flex;align-items:flex-end;">
          <label class="toggle-check" style="width:100%;">
            <input type="checkbox" id="city-cowork" ${calcCfg.includeCoworking ? 'checked' : ''} />
            <span>计入共享办公工位</span>
          </label>
        </div>
      </div>
    </div>

    <div class="white-card">
      <div class="section-head" style="flex-wrap:wrap;">
        <span class="section-title">🏙️ 2–5 城分项预算对比 (${selectedCities.length}/5)</span>
        <div style="display:flex;gap:6px;flex-wrap:wrap;align-items:center;">
          ${selectedCities
            .map(
              (c) => `
              <span class="pill pill-blue">
                ${esc(c.nameZh)}
                ${selectedCities.length > 2 ? `<button type="button" style="font-weight:900;margin-left:3px;" data-city-remove="${esc(c.id)}">×</button>` : ''}
              </span>
            `
            )
            .join('')}
          ${
            selectedCities.length < 5 && addable.length
              ? `
              <select id="city-add-select" class="select-pill" aria-label="添加对比城市">
                <option value="">+ 添加城市</option>
                ${addable.map((c) => `<option value="${esc(c.id)}">${esc(c.nameZh)} · ${esc(state.profilesMap[c.countryCode]?.nameZh || c.countryCode)}</option>`).join('')}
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
              <th>月度项目</th>
              ${calcs
                .map(
                  ({ city }) => `<th><div style="display:inline-flex;align-items:center;gap:5px;">${renderFlagSvg(city.countryCode, 'xs')} ${esc(city.nameZh)}</div></th>`
                )
                .join('')}
            </tr>
          </thead>
          <tbody>
            <tr>
              <td><strong>月度合计 (USD)</strong></td>
              ${calcs
                .map(
                  ({ cost }) => `<td class="mono" style="font-size:15px;font-weight:900;color:#0E67DC;">$${cost.totalUsd.toLocaleString()}</td>`
                )
                .join('')}
            </tr>
            <tr>
              <td><strong>折合 ${esc(baseCur)}</strong></td>
              ${calcs
                .map(({ cost }) => {
                  const localAmt = convertAmount(cost.totalUsd, 'USD', baseCur, state.fx.rates);
                  return `<td class="mono" style="font-weight:800;color:#15803D;">${formatMoneyShort(localAmt)} ${esc(baseCur)}</td>`;
                })
                .join('')}
            </tr>
            <tr><td>公寓月租</td>${calcs.map(({ cost }) => `<td class="mono">$${cost.rent.toLocaleString()}</td>`).join('')}</tr>
            <tr><td>餐饮与生鲜</td>${calcs.map(({ cost }) => `<td class="mono">$${cost.food.toLocaleString()}</td>`).join('')}</tr>
            <tr><td>市内交通</td>${calcs.map(({ cost }) => `<td class="mono">$${cost.transit.toLocaleString()}</td>`).join('')}</tr>
            <tr><td>水电网通讯</td>${calcs.map(({ cost }) => `<td class="mono">$${cost.utilities.toLocaleString()}</td>`).join('')}</tr>
            <tr><td>基础医疗保险</td>${calcs.map(({ cost }) => `<td class="mono">$${cost.health.toLocaleString()}</td>`).join('')}</tr>
            <tr><td>安全 / 网速</td>${calcs.map(({ city }) => `<td>安全 ${city.safetyScore} · ${city.internetMbps}M</td>`).join('')}</tr>
          </tbody>
        </table>
      </div>
    </div>

    <div class="white-card">
      <div class="section-head">
        <span class="section-title">🌍 全部 18 座全球城市名录 <span class="section-sub">点击加入或移出对比</span></span>
      </div>
      <div class="two-col-grid">
        ${cities
          .map((c) => {
            const active = selectedIds.includes(c.id);
            const est = calculateCityMonthlyCost(c, calcCfg);
            return `
              <button type="button" class="qs-row" style="text-align:left;border:1.5px solid ${active ? '#1379F0' : '#E2EFFC'};background:${active ? '#EDF6FF' : '#F8FBFF'};" data-city-toggle="${esc(c.id)}">
                <div style="display:flex;align-items:center;gap:8px;min-width:0;">
                  ${renderFlagSvg(c.countryCode, 'sm')}
                  <div style="min-width:0;">
                    <strong style="font-size:13.5px;display:block;">${esc(c.nameZh)} · ${esc(state.profilesMap[c.countryCode]?.nameZh || c.countryCode)}</strong>
                    <span style="font-size:11px;color:#5B718F;">${esc(c.vibe || '国际化生活圈')}</span>
                  </div>
                </div>
                <div style="text-align:right;flex-shrink:0;">
                  <strong class="mono" style="color:#0E67DC;font-size:14px;">$${est.totalUsd.toLocaleString()}</strong>
                  <div style="font-size:10px;color:${active ? '#1379F0' : '#8297B2'};font-weight:800;">${active ? '✓ 对比中' : '+ 对比'}</div>
                </div>
              </button>
            `;
          })
          .join('')}
      </div>
    </div>
  `;
}
