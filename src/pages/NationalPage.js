/**
 * Tab 3: 国情 (NationalPage — "全球购买力与生活质量", placed at 3rd position in bottom navigation!)
 * 1:1 Pixel-Faithful Replica of user's high-res reference image (media_1798235874692_20bce768.jpg):
 * - 1:1 Explorer Arara Sky Skyline Banner + White Pill Search Box
 * - 4-Item Segmented Tab Card (全球概览 | 对比分析 | 幸福排名 | 生活成本) with crisp blue vector icons
 * - 3-Column Pastel Cards (巴西 / 葡萄牙 / 新加坡, customizable) + 1:1 Photorealistic Glowing Earth 全球洞察
 */

import { esc } from '../components/PassportBook.js';
import { renderFlagSvg } from '../components/FlagIcon.js';
import {
  UI_ICONS,
  renderSkyHeroBanner,
  renderScenicLandmarkSvg,
  renderEarthInsightCard,
} from '../components/AraraVisuals.js';
import { convertAmount, formatFxRate } from '../services/fx.js';
import { calculateCityMonthlyCost } from '../services/lifestyleService.js';
import { REGION_LABELS } from '../services/scoreService.js';

const BASE_LABELS = {
  USD: { title: '实际美元价值', unitZh: '1美元' },
  CNY: { title: '实际人民币价值', unitZh: '1人民币' },
  EUR: { title: '实际欧元价值', unitZh: '1欧元' },
};

function shortZhName(country) {
  return country.code === 'CN' ? '中国' : country.nameZh;
}

function shortCurrencyZh(currencyName) {
  return String(currencyName || '')
    .replace(/^巴西/, '')
    .replace(/^新加坡/, '新')
    .replace(/^阿联酋/, '')
    .replace(/^澳大利亚/, '澳')
    .replace(/^加拿大/, '加')
    .replace(/^新西兰/, '纽');
}

function getCostTagMeta(cpi) {
  if (cpi <= 48) return { label: '生活成本低', cls: 'cost-low' };
  if (cpi <= 68) return { label: '生活成本适中', cls: 'cost-mid' };
  return { label: '生活成本较高', cls: 'cost-high' };
}

function renderQuickSearchDropdown(state) {
  const q = (state.nationalSearch || '').trim().toLowerCase();
  if (!q) return '';

  const hits = state.ranked
    .filter(({ country }) => {
      const hay = [
        country.code,
        country.iso3,
        country.nameZh,
        country.nameEn,
        ...country.cities.business.map((c) => c.name),
        ...country.cities.lifestyle.map((c) => c.name),
      ]
        .join(' ')
        .toLowerCase();
      return hay.includes(q);
    })
    .slice(0, 6);

  if (!hits.length) {
    return `
      <div class="quick-search-results">
        <div style="padding:8px 10px;font-size:12.5px;color:#5B718F;font-weight:700;">
          未在 50 核心国情库中找到“${esc(state.nationalSearch)}”，可前往「探索 → 护照智能」查询 199 区域全索引。
        </div>
      </div>
    `;
  }

  return `
    <div class="quick-search-results">
      ${hits
        .map(
          ({ country, metrics }) => `
          <div class="qs-row" data-open-country="${esc(country.code)}">
            <div style="display:flex;align-items:center;gap:9px;">
              ${renderFlagSvg(country.code, 'sm')}
              <div>
                <strong style="font-size:13.5px;">${esc(country.nameZh)} (${esc(country.code)})</strong>
                <div style="font-size:11px;color:#5B718F;">物价 ${country.economy.cpiIndex} · 幸福 ${metrics.compare5D.raw.happiness.whrScore} · 游玩 ${metrics.compare5D.travel}/20</div>
              </div>
            </div>
            <span class="pill pill-blue">查看国情卡 →</span>
          </div>
        `
        )
        .join('')}
    </div>
  `;
}

function renderOverviewSubView(state) {
  const baseCur = state.fxBase || 'USD';
  const baseInfo = BASE_LABELS[baseCur] || BASE_LABELS.USD;
  const codes = (state.nationalCodes || ['BR', 'PT', 'SG']).filter((c) => state.rankedMap[c]).slice(0, 3);
  while (codes.length < 3) {
    const fallback = ['BR', 'PT', 'SG', 'CN', 'JP'].find((c) => !codes.includes(c) && state.rankedMap[c]);
    if (!fallback) break;
    codes.push(fallback);
  }

  const tints = ['tint-blue', 'tint-lavender', 'tint-peach'];
  const smiles = [UI_ICONS.smileGreen, UI_ICONS.smileAmber, UI_ICONS.smileOrange];
  const houses = [UI_ICONS.houseBlue, UI_ICONS.housePurple, UI_ICONS.houseTeal];
  const entries = codes.map((c) => state.rankedMap[c]);

  const cardsHtml = entries
    .map(({ country, metrics }, idx) => {
      const cur = country.economy.currency;
      const rate = convertAmount(1, baseCur, cur, state.fx.rates);
      const rateStr = formatFxRate(rate);
      const cpi = Number(country.economy.cpiIndex || 50);
      const costMeta = getCostTagMeta(cpi);
      const whr = Number(metrics.compare5D.raw.happiness.whrScore || 6.0);
      const rankTxt = metrics.compare5D.raw.happiness.rankRange || '全球前 60';
      const monthlyUsd = country.economy.monthlyNomadUsd || 2000;

      return `
        <article class="trio-col ${tints[idx % 3]}">
          <div class="trio-country-head" data-open-country="${esc(country.code)}" role="button" tabindex="0">
            ${renderFlagSvg(country.code, 'lg')}
            <div class="trio-zh">${esc(shortZhName(country))}</div>
            <div class="trio-en">${esc(country.nameEn)}</div>
          </div>

          <div class="trio-metric-box">
            <div class="tm-label">${UI_ICONS.dollarCircle}<span>${esc(baseInfo.title)}</span></div>
            <div class="tm-sub-top mono">1 ${esc(baseCur)} =</div>
            <div class="tm-big mono">${esc(rateStr)} ${esc(cur)}</div>
            <div class="tm-caption">(${esc(baseInfo.unitZh)}≈${esc(rateStr)}${esc(shortCurrencyZh(country.economy.currencyName))})</div>
          </div>

          <div class="trio-metric-box">
            <div class="tm-label">${UI_ICONS.cartMini}<span>物价指数</span></div>
            <div class="tm-big mono">${cpi.toFixed(1)}</div>
            <div class="tm-caption">(全球=100)</div>
            <span class="cost-tag ${costMeta.cls}">${costMeta.label}</span>
          </div>

          <div class="trio-metric-box">
            <div class="tm-label">${smiles[idx % 3]}<span>幸福指数</span></div>
            <div class="tm-big mono">${whr.toFixed(2)} <small style="font-size:10.5px;font-weight:700;color:#5B718F;">/ 10</small></div>
            <div class="tm-caption">${esc(rankTxt)}</div>
          </div>

          <div class="trio-metric-box">
            <div class="tm-label">${houses[idx % 3]}<span>生活购买力</span></div>
            <div class="tm-big mono" style="color:#0E2954;">$${monthlyUsd.toLocaleString()}/月</div>
            <div class="tm-caption">在${esc(shortZhName(country))}的生活水平</div>
          </div>
        </article>
      `;
    })
    .join('');

  const lowestCpi = [...entries].sort((a, b) => a.country.economy.cpiIndex - b.country.economy.cpiIndex)[0];
  const highestHappy = [...entries].sort(
    (a, b) => b.metrics.compare5D.raw.happiness.whrScore - a.metrics.compare5D.raw.happiness.whrScore
  )[0];
  const midEntry =
    entries.find((e) => e.country.code !== lowestCpi.country.code && e.country.code !== highestHappy.country.code) ||
    entries[1] ||
    entries[0];
  const lowRate = formatFxRate(convertAmount(1, baseCur, lowestCpi.country.economy.currency, state.fx.rates));

  const bullets = [
    `${shortZhName(lowestCpi.country)}生活成本最低，1 ${baseCur} 可兑换 ${lowRate} ${lowestCpi.country.economy.currency}`,
    `${shortZhName(midEntry.country)}物价适中，游玩体验 ${midEntry.metrics.compare5D.travel}/20，生活更平衡`,
    `${shortZhName(highestHappy.country)}购买力强劲，幸福指数达 ${highestHappy.metrics.compare5D.raw.happiness.whrScore.toFixed(2)}/10`,
  ];

  return `
    <div class="home-toolbar-row">
      <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
        <div class="cur-switch-pills" role="group" aria-label="切换汇率基准">
          ${['USD', 'CNY', 'EUR']
            .map(
              (c) =>
                `<button type="button" class="cur-pill ${baseCur === c ? 'active' : ''}" data-fx-base="${c}">${c}</button>`
            )
            .join('')}
        </div>
        <span class="pill pill-slate">参考报价 · 非实盘</span>
      </div>
      <div style="display:flex;gap:5px;">
        <button type="button" class="btn btn-ghost btn-sm" data-national-preset="BR,PT,SG">巴/葡/新</button>
        <button type="button" class="btn btn-ghost btn-sm" data-national-preset="CN,JP,SG">中/日/新</button>
        <button type="button" class="btn btn-soft btn-sm" data-open-picker="national">+ 更换</button>
      </div>
    </div>

    <div class="home-trio-grid">
      ${cardsHtml}
    </div>

    ${renderEarthInsightCard({
      title: '全球洞察',
      bullets,
      moreLabel: '查看更多 →',
      moreAction: 'go-national-analysis',
    })}
  `;
}

function renderAnalysisSubView(state) {
  const baseCur = state.fxBase || 'USD';
  const baseInfo = BASE_LABELS[baseCur] || BASE_LABELS.USD;
  const pillCodes = (state.nationalCodes || ['BR', 'PT', 'SG']).filter((c) => state.rankedMap[c]);
  const focusCode = pillCodes.includes(state.nationalFocusCode) ? state.nationalFocusCode : pillCodes[0] || 'BR';
  const { country, metrics } = state.rankedMap[focusCode];

  const cur = country.economy.currency;
  const rate = convertAmount(1, baseCur, cur, state.fx.rates);
  const rateStr = formatFxRate(rate);
  const cpi = Number(country.economy.cpiIndex || 50);
  const costMeta = getCostTagMeta(cpi);
  const whr = Number(metrics.compare5D.raw.happiness.whrScore || 6.0);
  const monthlyUsd = country.economy.monthlyNomadUsd || 2000;
  const travelScore = metrics.compare5D.travel || 16;

  const bars = [
    {
      val: rateStr,
      pct: Math.max(28, Math.min(92, (metrics.compare5D.fx || 14) * 4.5)),
      color: '#2994FF',
      lbl: '汇率',
      unit: `(${cur}/${baseCur})`,
    },
    {
      val: cpi.toFixed(1),
      pct: Math.max(28, Math.min(94, cpi * 0.85)),
      color: '#63C897',
      lbl: '物价指数',
      unit: '(全球=100)',
    },
    {
      val: whr.toFixed(2),
      pct: Math.max(26, Math.min(94, whr * 10)),
      color: '#9B8AFB',
      lbl: '幸福指数',
      unit: '(满分10)',
    },
    {
      val: `$${monthlyUsd.toLocaleString()}`,
      pct: Math.max(30, Math.min(95, (monthlyUsd / 4500) * 95)),
      color: '#F6B73C',
      lbl: '购买力',
      unit: '(美元/月)',
    },
    {
      val: `${travelScore}/20`,
      pct: Math.max(30, Math.min(96, travelScore * 4.8)),
      color: '#F472B6',
      lbl: '游玩体验',
      unit: '(满分20)',
    },
  ];

  const bullets = [
    `${shortZhName(country)}当前参考汇率 1 ${baseCur} ≈ ${rateStr} ${cur}（${metrics.compare5D.raw.fx.purchasingTip}）`,
    `物价指数仅 ${cpi.toFixed(1)}（${costMeta.label}），当地舒适旅居预算约 $${monthlyUsd.toLocaleString()}/月`,
    `幸福指数 ${whr.toFixed(2)}/10（${metrics.compare5D.raw.happiness.rankRange}），游玩体验得分 ${travelScore}/20`,
  ];

  return `
    <div class="country-pill-row" role="tablist" aria-label="切换重点国情分析国家">
      ${pillCodes
        .map((c) => {
          const co = state.profilesMap[c];
          const active = c === focusCode;
          return `
            <button type="button" class="cpill ${active ? 'active' : ''}" data-national-focus="${esc(c)}">
              ${renderFlagSvg(c, 'sm')}
              <span>
                <strong class="cp-zh">${esc(shortZhName(co))}</strong>
                <span class="cp-en">${esc(co.nameEn)}</span>
              </span>
            </button>
          `;
        })
        .join('')}
      <button type="button" class="cpill-add" data-open-picker="national">
        <span style="font-size:16px;line-height:1;">＋</span>
        <span>添加国家</span>
      </button>
    </div>

    <section class="scenic-focus-card">
      <div class="scenic-header">
        ${renderScenicLandmarkSvg(country.code, 'wide')}
        <div class="scenic-overlay">
          <button type="button" class="scenic-country-id" data-open-country="${esc(country.code)}">
            ${renderFlagSvg(country.code, 'lg')}
            <span>
              <strong>${esc(shortZhName(country))} ▾</strong>
              <span>${esc(country.nameEn)} · 五维 ${metrics.compare5D.total}/100</span>
            </span>
          </button>
          <button type="button" class="btn btn-soft btn-sm" style="background:rgba(255,255,255,0.88);" data-open-country="${esc(country.code)}">
            详情卡 →
          </button>
        </div>
      </div>

      <div class="focus-2x2-grid">
        <div class="focus-tile">
          <div class="ft-head"><span style="display:inline-flex;align-items:center;gap:4px;">${UI_ICONS.dollarCircle} ${esc(baseInfo.title)}</span><span class="ft-trend">↗</span></div>
          <div class="ft-val mono">1 ${esc(baseCur)} = ${esc(rateStr)} ${esc(cur)}</div>
          <div class="ft-sub-row"><span>(${esc(baseInfo.unitZh)}≈${esc(rateStr)}${esc(shortCurrencyZh(country.economy.currencyName))})</span></div>
        </div>

        <div class="focus-tile">
          <div class="ft-head"><span style="display:inline-flex;align-items:center;gap:4px;">${UI_ICONS.cartMini} 物价指数</span><span class="ft-trend">↗</span></div>
          <div class="ft-val mono">${cpi.toFixed(1)}</div>
          <div class="ft-sub-row">
            <span>(全球=100)</span>
            <span class="cost-tag ${costMeta.cls}" style="margin-top:0;">${costMeta.label}</span>
          </div>
        </div>

        <div class="focus-tile">
          <div class="ft-head"><span style="display:inline-flex;align-items:center;gap:4px;">${UI_ICONS.smileGreen} 幸福指数</span><span class="ft-trend">↗</span></div>
          <div class="ft-val mono">${whr.toFixed(2)} <small style="font-size:12px;font-weight:700;color:#5B718F;">/ 10</small></div>
          <div class="ft-sub-row"><span>${esc(metrics.compare5D.raw.happiness.rankRange)}</span></div>
        </div>

        <div class="focus-tile">
          <div class="ft-head"><span style="display:inline-flex;align-items:center;gap:4px;">${UI_ICONS.housePurple} 生活购买力</span><span class="ft-trend">↗</span></div>
          <div class="ft-val mono">$${monthlyUsd.toLocaleString()}/月</div>
          <div class="ft-sub-row">
            <span>在${esc(shortZhName(country))}的生活水平</span>
          </div>
        </div>
      </div>
    </section>

    <section class="white-card">
      <div class="section-head" style="margin-bottom:4px;">
        <span class="section-title"><span style="color:#1379F0;">${UI_ICONS.barsBlue}</span> 全球对比</span>
        <button type="button" class="section-link" data-nav="compare">查看完整对比 →</button>
      </div>

      <div class="bar-chart-grid">
        ${bars
          .map(
            (b) => `
            <div class="vbar-col">
              <div class="vbar-val mono">${esc(b.val)}</div>
              <div class="vbar-track">
                <div class="vbar-fill" style="height:${Math.round((b.pct / 100) * 70)}px;background:${b.color};"></div>
              </div>
              <div class="vbar-lbl">${esc(b.lbl)}</div>
              <div class="vbar-unit">${esc(b.unit)}</div>
            </div>
          `
          )
          .join('')}
      </div>
    </section>

    ${renderEarthInsightCard({
      title: '重要洞察',
      bullets,
      moreLabel: '查看更多 →',
      moreAction: 'go-compare',
    })}
  `;
}

function renderHappinessSubView(state) {
  const reg = state.nationalRegion || 'all';
  const sorted = [...state.ranked]
    .filter(({ country }) => reg === 'all' || country.region === reg)
    .sort(
      (a, b) =>
        b.metrics.compare5D.raw.happiness.whrScore - a.metrics.compare5D.raw.happiness.whrScore ||
        (b.metrics.compare5D.total || 0) - (a.metrics.compare5D.total || 0)
    );

  return `
    <div class="white-card">
      <div class="section-head">
        <span class="section-title">⭐ 全球幸福与游玩体验榜 <span class="section-sub">50 已核验国家</span></span>
        <span class="prov-badge prov-VERIFIED">WHR 公开口径</span>
      </div>

      <div class="chip-row" style="margin-bottom:12px;">
        ${Object.entries(REGION_LABELS)
          .map(
            ([k, lbl]) =>
              `<button type="button" class="chip ${reg === k ? 'active' : ''}" data-national-region="${k}">${esc(lbl)}</button>`
          )
          .join('')}
      </div>

      <div style="display:flex;flex-direction:column;gap:8px;">
        ${sorted
          .slice(0, 20)
          .map(({ country, metrics }, idx) => {
            const whr = metrics.compare5D.raw.happiness.whrScore;
            const inCmp = state.compareCodes.includes(country.code);
            return `
              <div class="qs-row" style="background:#F6FAFF;border:1px solid #E3EFFC;">
                <div style="display:flex;align-items:center;gap:10px;min-width:0;flex:1;" data-open-country="${esc(country.code)}">
                  <span class="mono" style="width:24px;font-size:13px;font-weight:900;color:${idx < 3 ? '#D97706' : '#5B718F'};">#${idx + 1}</span>
                  ${renderFlagSvg(country.code, 'sm')}
                  <div style="min-width:0;">
                    <strong style="font-size:13.5px;">${esc(country.nameZh)}</strong>
                    <div style="font-size:11px;color:#5B718F;">${esc(metrics.compare5D.raw.happiness.rankRange)} · 游玩 ${metrics.compare5D.travel}/20 · 五维 ${metrics.compare5D.total}/100</div>
                  </div>
                </div>
                <div style="display:flex;align-items:center;gap:8px;">
                  <strong class="mono" style="font-size:15px;color:#0E67DC;">${whr.toFixed(2)}</strong>
                  <button type="button" class="btn ${inCmp ? 'btn-green' : 'btn-soft'} btn-sm" data-toggle-compare="${esc(country.code)}">
                    ${inCmp ? '✓ 已选' : '+ 对比'}
                  </button>
                </div>
              </div>
            `;
          })
          .join('')}
      </div>
    </div>
  `;
}

function renderCostSubView(state) {
  const baseCur = state.fxBase || 'USD';
  const targetCur = state.fxTarget || 'BRL';
  const amt = state.fxAmount ?? 10000;
  const converted = convertAmount(amt, baseCur, targetCur, state.fx.rates);
  const unitRate = convertAmount(1, baseCur, targetCur, state.fx.rates);

  const currencies = [];
  const seen = new Set();
  state.coreCountries.forEach((c) => {
    if (!seen.has(c.economy.currency)) {
      seen.add(c.economy.currency);
      currencies.push({ code: c.economy.currency, label: `${c.economy.currency} · ${c.economy.currencyName} (${c.nameZh})` });
    }
  });

  const citiesShard = state.shards.cities;
  const cityListHtml = citiesShard
    ? `
      <div class="two-col-grid" style="margin-top:10px;">
        ${citiesShard.cities
          .slice(0, 8)
          .map((city) => {
            const calc = calculateCityMonthlyCost(city, state.cityCalc || { household: 'single', tier: 'comfort', includeCoworking: true });
            const cnyVal = Math.round(convertAmount(calc.totalUsd, 'USD', 'CNY', state.fx.rates) || calc.totalUsd * 6.8);
            return `
              <div class="qs-row" style="background:#F6FAFF;border:1px solid #E2EFFC;align-items:flex-start;flex-direction:column;gap:5px;" data-go-explore-sub="lifestyle">
                <div style="display:flex;align-items:center;justify-content:space-between;width:100%;">
                  <span style="display:inline-flex;align-items:center;gap:6px;font-weight:900;font-size:13.5px;">
                    ${renderFlagSvg(city.countryCode, 'xs')} ${esc(city.nameZh)} · ${esc(state.profilesMap[city.countryCode]?.nameZh || city.countryCode)}
                  </span>
                  <strong class="mono" style="color:#0E67DC;font-size:14.5px;">$${calc.totalUsd.toLocaleString()}/月</strong>
                </div>
                <div style="font-size:11px;color:#5B718F;">约 ${cnyVal.toLocaleString()} CNY/月 · 安全 ${city.safetyScore} · 网速 ${city.internetMbps}M</div>
              </div>
            `;
          })
          .join('')}
      </div>
    `
    : `<div style="padding:14px;text-align:center;color:#5B718F;font-size:12.5px;">正在加载 18 城生活成本分片…</div>`;

  return `
    <div class="white-card">
      <div class="section-head">
        <span class="section-title">💱 汇率与当地购买力换算</span>
        <span class="pill pill-amber">参考报价 · 非实盘</span>
      </div>

      <div class="two-col-grid">
        <div class="form-field" style="margin-bottom:0;">
          <label for="fx-home-amount">换算本金 (${esc(baseCur)})</label>
          <div style="display:flex;gap:6px;">
            <input id="fx-home-amount" class="mono" type="number" min="0" step="100" value="${amt}" />
            <div class="cur-switch-pills">
              ${['USD', 'CNY', 'EUR']
                .map(
                  (c) => `<button type="button" class="cur-pill ${baseCur === c ? 'active' : ''}" data-fx-base="${c}">${c}</button>`
                )
                .join('')}
            </div>
          </div>
        </div>

        <div class="form-field" style="margin-bottom:0;">
          <label for="fx-home-target">目标货币（1 ${esc(baseCur)} = ${formatFxRate(unitRate)} ${esc(targetCur)}）</label>
          <select id="fx-home-target">
            ${currencies
              .map(
                (c) => `<option value="${esc(c.code)}" ${c.code === targetCur ? 'selected' : ''}>${esc(c.label)}</option>`
              )
              .join('')}
          </select>
        </div>
      </div>

      <div id="fx-home-live-out" style="margin-top:10px;padding:11px 14px;border-radius:14px;background:#EAF4FF;display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;">
        <span style="font-size:12.5px;font-weight:700;color:#2C415E;">折合目标货币金额：</span>
        <strong class="mono" style="font-size:19px;font-weight:900;color:#0E67DC;">${converted ? converted.toLocaleString('en-US', { maximumFractionDigits: 2 }) : '—'} ${esc(targetCur)}</strong>
      </div>
    </div>

    <div class="white-card">
      <div class="section-head">
        <span class="section-title">🏙️ 热门城市月度生活成本 <span class="section-sub">舒适单身参考</span></span>
        <button type="button" class="section-link" data-go-explore-sub="lifestyle">全部 18 城计算器 →</button>
      </div>
      ${cityListHtml}
    </div>
  `;
}

export function renderNationalPage(state) {
  const sub = state.nationalSubtab || 'overview';

  let subBody = '';
  if (sub === 'analysis') subBody = renderAnalysisSubView(state);
  else if (sub === 'happiness') subBody = renderHappinessSubView(state);
  else if (sub === 'cost') subBody = renderCostSubView(state);
  else subBody = renderOverviewSubView(state);

  return `
    ${renderSkyHeroBanner({
      titleHtml: '全球购买力<br/>与生活质量',
      subtitle: '汇率 · 物价 · 幸福 · 购买力，一目了然',
      searchId: 'national-search-input',
      searchValue: state.nationalSearch || '',
      searchPlaceholder: '搜索国家、城市，了解当地生活水平...',
      searchSubmitAction: 'national',
    })}

    ${renderQuickSearchDropdown(state)}

    <div class="seg-4-card" role="tablist" aria-label="国情页功能切换">
      <button type="button" class="seg-tab ${sub === 'overview' ? 'active' : ''}" data-national-sub="overview">
        <span class="seg-ico">${UI_ICONS.globeBlue}</span><span>全球概览</span>
      </button>
      <button type="button" class="seg-tab ${sub === 'analysis' ? 'active' : ''}" data-national-sub="analysis">
        <span class="seg-ico">${UI_ICONS.barsBlue}</span><span>对比分析</span>
      </button>
      <button type="button" class="seg-tab ${sub === 'happiness' ? 'active' : ''}" data-national-sub="happiness">
        <span class="seg-ico">${UI_ICONS.starBlue}</span><span>幸福排名</span>
      </button>
      <button type="button" class="seg-tab ${sub === 'cost' ? 'active' : ''}" data-national-sub="cost">
        <span class="seg-ico">${UI_ICONS.cartBlue}</span><span>生活成本</span>
      </button>
    </div>

    ${subBody}
  `;
}
