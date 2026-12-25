/**
 * Slide-Over Country Detail Drawer Content (Zero full-page reload / Zero flash!)
 * Shows Passport Cover, 4D 100-pt summary, Visa KPIs, and 5 clean sub-tabs.
 * Unified compliance phrasing: 合法税务筹划 & 属地税制友好度.
 */

import { esc, renderPassportBook } from '../components/PassportBook.js';
import { renderRadarSvg } from '../components/RadarChart.js';
import { VISA_META, computeMoneyVelocity, ASSET_VER } from '../engine/scoring.js';
import { convertAmount, formatFxRate } from '../services/fx.js';

const DETAIL_TABS = [
  { id: 'visa', label: '✈️ 签证矩阵' },
  { id: 'cities', label: '🏙️ 城市人口' },
  { id: 'fx', label: '💱 汇率物价' },
  { id: 'tax', label: '⚖️ 税务筹划' },
  { id: 'money', label: '💸 生活搞钱' },
];

export function renderCountryDrawerHtml(state) {
  const code = state.drawerCountryCode;
  if (!code || !state.rankedMap[code]) return '';
  const { country, metrics } = state.rankedMap[code];
  const subtab = state.detailSubtab || 'visa';
  const inCompare = state.compareCodes.includes(country.code);
  const isBookmarked = state.bookmarks.includes(country.code);
  const s4 = metrics.compare4D;

  let bodyHtml = '';
  if (subtab === 'visa') bodyHtml = renderVisaSection(country, state);
  else if (subtab === 'cities') bodyHtml = renderCitiesSection(country, state.meta);
  else if (subtab === 'fx') bodyHtml = renderFxSection(country, state);
  else if (subtab === 'tax') bodyHtml = renderTaxSection(country, metrics, state.meta);
  else bodyHtml = renderLivingMoneySection(country, metrics);

  return `
    <div class="drawer-header-bar">
      <div style="display:flex;align-items:center;gap:8px;min-width:0;">
        <span class="iso-mini-badge" style="background:${esc(country.coverHex)};">${esc(country.code)}</span>
        <strong style="font-size:16px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(country.nameZh)} · 深度档案抽屉</strong>
      </div>
      <div style="display:flex;align-items:center;gap:6px;">
        <button type="button" class="btn btn-amber btn-sm" data-set-fx-target="${esc(country.economy.currency)}">💱 换算 ${esc(country.economy.currency)}</button>
        <button type="button" class="close-x" data-close-drawer="1" aria-label="关闭抽屉">×</button>
      </div>
    </div>

    <div class="drawer-scroll">
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;">
        <button type="button" class="btn ${isBookmarked ? 'btn-amber' : 'btn-ghost'} btn-sm" data-toggle-bookmark="${esc(country.code)}">
          ${isBookmarked ? '★ 已收藏' : '☆ 收藏'}
        </button>
        <button type="button" class="btn ${inCompare ? 'btn-blue' : 'btn-ghost'} btn-sm" data-toggle-compare="${esc(country.code)}">
          ${inCompare ? '✓ 已入对比台' : '+ 加入对比台'}
        </button>
        <button type="button" class="btn btn-ghost btn-sm" data-combo-with="${esc(country.code)}">🧪 设为叠加主护照</button>
        <button type="button" class="btn btn-primary btn-sm" data-poster-country="${esc(country.code)}">🎨 生成雷达海报</button>
        <button type="button" class="btn btn-ghost btn-sm" data-copy-country-link="${esc(country.code)}">🔗 复制链接</button>
      </div>

      <section class="card-soft" style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-bottom:12px;">
        ${renderPassportBook(country, 'lg')}
        <div style="flex:1 1 220px;min-width:0;">
          <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
            <strong style="font-size:21px;">${esc(country.nameZh)}</strong>
            <span class="pill" style="background:${metrics.tier.bg};color:${metrics.tier.color};border-color:transparent;">
              ${esc(metrics.tier.grade)} · ${esc(metrics.tier.label)}
            </span>
          </div>
          <div style="font-size:12px;font-weight:800;color:#64748B;margin-top:3px;">
            ${esc(country.nameEn)} · 全球通行 #${metrics.powerRank} · 迎客 #${metrics.welcomingRank}
          </div>
          <p style="margin:6px 0 8px;font-size:12.5px;font-weight:700;color:#334155;line-height:1.5;">${esc(country.summary)}</p>
          <div class="pc-tags">
            ${country.highlights.map((h) => `<span class="pill pill-green" style="font-size:10.5px;">✦ ${esc(h)}</span>`).join('')}
          </div>
        </div>
        <div style="display:flex;flex-direction:column;align-items:center;background:#FFFFFF;border:2px solid #E2E8F0;border-radius:18px;padding:10px 12px;min-width:104px;">
          <img src="./src/assets/arara/${esc(metrics.tier.mascot)}?v=${ASSET_VER}" alt="${esc(metrics.tier.label)}" width="54" height="54" style="object-fit:contain;" />
          <div class="mono" style="font-size:24px;font-weight:900;color:#46A302;line-height:1.05;">${s4.total}</div>
          <div style="font-size:10.5px;font-weight:800;color:#64748B;">四维总分 /100</div>
        </div>
      </section>

      <div class="visa-kpi-grid">
        <div class="visa-kpi vf"><strong>${country.mobility.vf}</strong><span>免签直飞</span></div>
        <div class="visa-kpi voa"><strong>${country.mobility.voa}</strong><span>落地签</span></div>
        <div class="visa-kpi eta"><strong>${country.mobility.eta}</strong><span>电子签/eTA</span></div>
        <div class="visa-kpi vr"><strong>${country.mobility.vr}</strong><span>需提前签</span></div>
      </div>

      <nav class="subtab-bar" role="tablist" aria-label="国家抽屉分栏">
        ${DETAIL_TABS.map(
          (t) =>
            `<button type="button" class="subtab-btn ${subtab === t.id ? 'active' : ''}" data-detail-subtab="${t.id}" role="tab" aria-selected="${subtab === t.id}">${t.label}</button>`
        ).join('')}
      </nav>

      <div class="cross-fade">${bodyHtml}</div>

      <div class="disclaimer-box" style="margin-top:14px;">
        <strong>免责说明：</strong>${esc(state.meta.disclaimers.general)}
      </div>
    </div>
  `;
}

function renderVisaSection(country, state) {
  const row = state.visaMatrix[country.code] || {};
  const filter = state.detailVisaFilter || 'ALL';
  const others = state.countries.filter((c) => c.code !== country.code);
  const counts = { ALL: others.length, VF: 0, VOA: 0, ETA: 0, VR: 0 };
  others.forEach((c) => {
    const st = row[c.code] || 'VR';
    if (counts[st] !== undefined) counts[st] += 1;
  });
  const filtered = others.filter((c) => filter === 'ALL' || (row[c.code] || 'VR') === filter);

  return `
    <div class="card" style="padding:13px;">
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:8px;">
        <strong style="font-size:13.5px;">核心 49 目的国双边状态（含小岛国）</strong>
        <button type="button" class="pill pill-blue" data-map-anchor="${esc(country.code)}">🗺️ 在主地图以此国着色</button>
      </div>
      <div class="filter-chip-row" style="margin-bottom:8px;">
        ${[
          ['ALL', `全部 ${counts.ALL}`],
          ['VF', `免签 ${counts.VF}`],
          ['VOA', `落地签 ${counts.VOA}`],
          ['ETA', `电子签 ${counts.ETA}`],
          ['VR', `需签 ${counts.VR}`],
        ]
          .map(
            ([k, lbl]) =>
              `<button type="button" class="chip ${filter === k ? 'active' : ''}" data-detail-visa-filter="${k}">${lbl}</button>`
          )
          .join('')}
      </div>
      <div class="dest-grid">
        ${filtered
          .map((dest) => {
            const st = row[dest.code] || 'VR';
            const vm = VISA_META[st] || VISA_META.VR;
            return `
              <div class="dest-chip" data-open-drawer="${esc(dest.code)}" role="button" tabindex="0">
                <span>${esc(dest.nameZh)}</span>
                <span class="status-badge status-${st}">${esc(vm.short)}</span>
              </div>
            `;
          })
          .join('')}
      </div>
    </div>
  `;
}

function renderCitiesSection(country, meta) {
  const d = country.demographics;
  return `
    <div class="two-col-grid" style="margin-bottom:12px;">
      <div class="city-card">
        <h4>🏢 商业 / 金融中心</h4>
        ${country.cities.business
          .map(
            (c) => `
            <div class="city-entry">
              <strong>${esc(c.name)}</strong> <small style="color:#94A3B8;">${esc(c.nameEn)}</small>
              <p>${esc(c.note)}</p>
            </div>
          `
          )
          .join('')}
      </div>
      <div class="city-card">
        <h4>🌴 生活 / 游牧中心</h4>
        ${country.cities.lifestyle
          .map(
            (c) => `
            <div class="city-entry">
              <strong>${esc(c.name)}</strong> <small style="color:#94A3B8;">${esc(c.nameEn)}</small>
              <p>${esc(c.note)}</p>
            </div>
          `
          )
          .join('')}
      </div>
    </div>

    <div class="card" style="padding:14px;">
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;margin-bottom:8px;">
        <strong style="font-size:14px;">👥 官方人口结构统计与语言</strong>
        <span class="pill pill-slate" style="font-size:10.5px;">${esc(d.censusSource)}</span>
      </div>
      <div style="font-size:12.5px;font-weight:800;color:#334155;margin-bottom:8px;">
        人口：<strong>${d.populationM >= 1 ? `${d.populationM.toFixed(1)} 百万` : `${Math.round(d.populationM * 1000)} 千人`}</strong> · 语言：${esc(d.languages.join(' / '))} · 英语：${esc(d.englishLevel)}
      </div>
      <div class="stacked-bar">
        ${d.ethnicComposition
          .map((seg) => `<div class="stacked-seg" style="width:${seg.pct}%;background:${seg.color};" title="${esc(seg.label)} ${seg.pct}%"></div>`)
          .join('')}
      </div>
      <div class="demo-legend">
        ${d.ethnicComposition
          .map(
            (seg) => `
            <div class="demo-item">
              <i class="demo-dot" style="background:${seg.color};"></i>
              <span>${esc(seg.label)}</span>
              <strong class="mono" style="margin-left:auto;">${seg.pct.toFixed(1)}%</strong>
            </div>
          `
          )
          .join('')}
      </div>
      <p style="margin:10px 0 0;font-size:11px;font-weight:700;color:#64748B;">${esc(meta.disclaimers.demographics)}</p>
    </div>
  `;
}

function renderFxSection(country, state) {
  const eco = country.economy;
  const rates = state.fx.rates;
  const base = state.fxBase || 'CNY';
  const perBase = convertAmount(1, base, eco.currency, rates);
  const basePerUnit = convertAmount(1, eco.currency, base, rates);
  const c4 = state.rankedMap[country.code].metrics.compare4D;

  return `
    <div class="card" style="padding:14px;margin-bottom:12px;">
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;margin-bottom:10px;">
        <strong style="font-size:14px;">💱 ${esc(eco.currencyName)} (${esc(eco.currency)}) 汇率与物价</strong>
        <span class="pill pill-amber" style="font-size:10.5px;">参考报价 / 非实盘</span>
      </div>
      <div class="fx-hero-grid" style="margin-bottom:8px;">
        <div class="fx-box">
          <div class="lbl">1 ${esc(base)} 兑换</div>
          <div class="val">${formatFxRate(perBase)}</div>
          <div class="sub">${esc(eco.currency)}</div>
        </div>
        <div class="fx-box">
          <div class="lbl">1 ${esc(eco.currency)} 兑换</div>
          <div class="val">${formatFxRate(basePerUnit)}</div>
          <div class="sub">${esc(base)}</div>
        </div>
        <div class="fx-box">
          <div class="lbl">生活成本 CPI</div>
          <div class="val">${eco.cpiIndex}</div>
          <div class="sub">${esc(c4.raw.cost.basketTag)}</div>
        </div>
      </div>
      <div class="card-soft" style="font-size:12px;font-weight:700;color:#334155;line-height:1.5;">
        <div><strong>购买力体感：</strong>${esc(eco.purchasingPowerFeel)}</div>
        <div style="margin-top:4px;"><strong>幸福与气候：</strong>WHR ${c4.raw.happiness.whrScore.toFixed(2)}（${esc(c4.raw.happiness.rankRange)}） · ${esc(c4.raw.climate.type)}（${c4.raw.climate.coldestC}°C ~ ${c4.raw.climate.hottestC}°C）</div>
      </div>
    </div>
  `;
}

function renderTaxSection(country, metrics, meta) {
  const t = country.tax;
  const taxRadar = renderRadarSvg({
    size: 230,
    axes: [
      { key: 'pit', label: '个税友好' },
      { key: 'cit', label: '企税效率' },
      { key: 'capGains', label: '资本利得' },
      { key: 'territorial', label: '属地友好' },
      { key: 'speed', label: '落地速度' },
    ],
    series: [{ name: country.nameZh, values: t.scores, color: '#1CB0F6', fill: 'rgba(28, 176, 246, 0.22)' }],
  });
  const cfcTone = t.cfcIntensity === '低' ? 'pill-green' : t.cfcIntensity === '中' ? 'pill-amber' : 'pill-slate';

  return `
    <div class="card" style="padding:14px;">
      <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
        <strong style="font-size:14px;">⚖️ 合法税务筹划 & 属地税制友好度</strong>
        <span class="pill pill-blue mono">${metrics.sub.tax} 分</span>
      </div>
      ${taxRadar}
      <div style="display:flex;flex-direction:column;gap:7px;margin-top:8px;">
        <div class="fx-row"><span>税制框架</span><span class="fx-val">${esc(t.system)}</span></div>
        <div class="fx-row"><span>个人所得税边际</span><span class="fx-val">${esc(t.pitTop)}</span></div>
        <div class="fx-row"><span>企业所得税</span><span class="fx-val">${esc(t.cit)}</span></div>
        <div class="fx-row"><span>资本利得税</span><span class="fx-val">${esc(t.capGains)}</span></div>
        <div class="fx-row"><span>国际税务合规强度</span><span class="pill ${cfcTone}">${esc(t.cfcIntensity)}强度</span></div>
      </div>
      <div class="synergy-card synergy-blue" style="margin-top:10px;margin-bottom:0;">
        <strong>合法税务筹划空间：</strong>${esc(t.planningSpace)}
      </div>
      <p style="margin:8px 0 0;font-size:11px;font-weight:700;color:#64748B;">${esc(meta.disclaimers.tax)}</p>
    </div>
  `;
}

function renderLivingMoneySection(country) {
  const lm = country.livingAndMoney;
  const mv = lm.moneyVelocity;
  const moneyScore = computeMoneyVelocity(country);
  return `
    <div class="card" style="padding:14px;">
      <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">
        <strong style="font-size:14.5px;">💸 赚钱速度三因子拆解（${moneyScore}/100）</strong>
        <button type="button" class="btn btn-amber btn-sm" data-open-money-modal="${esc(country.code)}">🔍 详细弹窗</button>
      </div>
      <div class="arara-bar-item">
        <div class="arara-bar-head"><span>1. 税后可支配留存 (38%)</span><span class="mono">${mv.afterTaxRetention}</span></div>
        <div class="arara-bar-track"><div class="arara-bar-fill" style="width:${mv.afterTaxRetention}%;background:#58CC02;"></div></div>
      </div>
      <div class="arara-bar-item">
        <div class="arara-bar-head"><span>2. 产业薪资弹性 (34%)</span><span class="mono">${mv.industrySalaryElasticity}</span></div>
        <div class="arara-bar-track"><div class="arara-bar-fill" style="width:${mv.industrySalaryElasticity}%;background:#1CB0F6;"></div></div>
      </div>
      <div class="arara-bar-item">
        <div class="arara-bar-head"><span>3. 跨境收款便利度 (28%)</span><span class="mono">${mv.crossBorderPaymentEase}</span></div>
        <div class="arara-bar-track"><div class="arara-bar-fill" style="width:${mv.crossBorderPaymentEase}%;background:#FF9600;"></div></div>
      </div>
      <div class="synergy-card synergy-green" style="margin-top:10px;margin-bottom:8px;">
        <strong>观察摘要：</strong>${esc(mv.note)}
      </div>
      <div class="card-soft" style="font-size:12px;font-weight:700;color:#334155;">
        <strong>🏡 合规移居路径（友好度 ${lm.immigrationEase}/100）：</strong>${esc(lm.immigrationPath)}
      </div>
    </div>
  `;
}
