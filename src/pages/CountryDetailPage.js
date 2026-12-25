/**
 * Single Country Deep Profile (?country=br)
 * Clean sub-tabbed / collapsible architecture so mobile screens stay crisp and readable.
 */

import { esc, renderPassportBook } from '../components/PassportBook.js';
import { renderRadarSvg } from '../components/RadarChart.js';
import { renderWorldMapSvg } from '../components/WorldMap.js';
import { VISA_META, computeMoneyVelocity } from '../engine/scoring.js';
import { convertAmount, formatFxRate } from '../services/fx.js';

const DETAIL_TABS = [
  { id: 'visa', label: '✈️ 签证与地图' },
  { id: 'cities', label: '🏙️ 城市与人口' },
  { id: 'fx', label: '💱 汇率与物价' },
  { id: 'tax', label: '⚖️ 税制与筹划' },
  { id: 'money', label: '💸 生活与搞钱' },
];

export function renderCountryDetailPage(state) {
  const code = state.selectedCountryCode || 'BR';
  const entry = state.rankedMap[code] || state.ranked[0];
  const { country, metrics } = entry;
  const subtab = state.detailSubtab || 'visa';
  const inCompare = state.compareCodes.includes(country.code);
  const isBookmarked = state.bookmarks.includes(country.code);

  let bodyHtml = '';
  if (subtab === 'visa') bodyHtml = renderVisaSection(country, state);
  else if (subtab === 'cities') bodyHtml = renderCitiesSection(country, state.meta);
  else if (subtab === 'fx') bodyHtml = renderFxSection(country, state);
  else if (subtab === 'tax') bodyHtml = renderTaxSection(country, metrics, state.meta);
  else bodyHtml = renderLivingMoneySection(country, metrics);

  return `
    <div class="detail-topbar">
      <button class="btn btn-ghost btn-sm" data-close-country="1">← 返回护照墙</button>
      <div style="display:flex;flex-wrap:wrap;gap:7px;">
        <button class="btn ${isBookmarked ? 'btn-amber' : 'btn-ghost'} btn-sm" data-toggle-bookmark="${esc(country.code)}">
          ${isBookmarked ? '★ 已收藏' : '☆ 收藏'}
        </button>
        <button class="btn ${inCompare ? 'btn-blue' : 'btn-ghost'} btn-sm" data-toggle-compare="${esc(country.code)}">
          ${inCompare ? '✓ 已在对比台' : '+ 加入对比台'}
        </button>
        <button class="btn btn-ghost btn-sm" data-combo-with="${esc(country.code)}">🧪 设为叠加主护照</button>
        <button class="btn btn-primary btn-sm" data-poster-country="${esc(country.code)}">🎨 生成雷达海报</button>
      </div>
    </div>

    <section class="detail-hero">
      ${renderPassportBook(country, 'lg')}
      <div class="detail-hero-main">
        <h1>
          <span>${esc(country.nameZh)}</span>
          <span class="iso-mini-badge" style="background:${esc(country.coverHex)};">${esc(country.code)}</span>
          <span class="pill" style="background:${metrics.tier.bg};color:${metrics.tier.color};border-color:transparent;">
            ${esc(metrics.tier.grade)} · ${esc(metrics.tier.label)}
          </span>
        </h1>
        <div style="font-size:12.5px;font-weight:800;color:#64748B;">
          ${esc(country.nameEn)} · 全球通行第 <strong style="color:#0369A1;">#${metrics.powerRank}</strong> 档 · 迎客开放第 <strong style="color:#166534;">#${metrics.welcomingRank}</strong> 位 · 联盟：${esc(country.blocs.join(' / '))}
        </div>
        <p class="detail-summary">${esc(country.summary)}</p>
        <div class="pc-tags">
          ${country.highlights.map((h) => `<span class="pill pill-green">✦ ${esc(h)}</span>`).join('')}
        </div>
      </div>
      <div class="detail-hero-score">
        <img src="./src/assets/arara/${esc(metrics.tier.mascot)}" alt="${esc(metrics.tier.label)}" />
        <div class="big-num">${metrics.overall}</div>
        <div style="font-size:11px;font-weight:900;color:#64748B;">Arara 综合分</div>
        <button class="pill pill-blue" style="margin-top:2px;font-size:10.5px;" data-copy-country-link="${esc(country.code)}">🔗 复制 ?country=${country.code.toLowerCase()}</button>
      </div>
    </section>

    <div class="visa-kpi-grid">
      <div class="visa-kpi vf">
        <strong>${country.mobility.vf}</strong>
        <span>免签直飞 (VF)</span>
      </div>
      <div class="visa-kpi voa">
        <strong>${country.mobility.voa}</strong>
        <span>落地签 (VOA)</span>
      </div>
      <div class="visa-kpi eta">
        <strong>${country.mobility.eta}</strong>
        <span>电子签 / eTA</span>
      </div>
      <div class="visa-kpi vr">
        <strong>${country.mobility.vr}</strong>
        <span>需提前签证 (VR)</span>
      </div>
    </div>

    <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:12px;font-size:12px;font-weight:800;color:#64748B;">
      <span>全球流动度合计：<strong class="mono" style="color:#0F172A;">${metrics.mobilityTotal} / 198</strong>（口径：${esc(country.mobility.source)} · ${esc(country.mobility.asOf)}）</span>
      <span>欢迎全球护照：<strong class="mono" style="color:#166534;">${country.mobility.welcomingGlobal} / 198</strong></span>
    </div>

    <nav class="subtab-bar" role="tablist" aria-label="国家档案分栏">
      ${DETAIL_TABS.map(
        (t) =>
          `<button class="subtab-btn ${subtab === t.id ? 'active' : ''}" data-detail-subtab="${t.id}" role="tab" aria-selected="${subtab === t.id}">${t.label}</button>`
      ).join('')}
    </nav>

    ${bodyHtml}

    <div class="disclaimer-box">
      <strong>测算说明与免责声明：</strong>${esc(state.meta.disclaimers.general)}
    </div>
  `;
}

function renderVisaSection(country, state) {
  const row = state.visaMatrix[country.code] || {};
  const filter = state.detailVisaFilter || 'ALL';

  const mapSvg = renderWorldMapSvg({
    focusCode: country.code,
    countries: state.countries,
    statusResolver: (destCode) => (destCode === country.code ? 'SELF' : row[destCode] || 'VR'),
    title: `持 ${country.nameZh} (${country.code}) 护照全球 48 核心国通达地图`,
  });

  const others = state.countries.filter((c) => c.code !== country.code);
  const counts = { ALL: others.length, VF: 0, VOA: 0, ETA: 0, VR: 0 };
  others.forEach((c) => {
    const st = row[c.code] || 'VR';
    if (counts[st] !== undefined) counts[st] += 1;
  });

  const filtered = others.filter((c) => filter === 'ALL' || (row[c.code] || 'VR') === filter);

  return `
    ${mapSvg}
    <div class="card">
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
        <strong style="font-size:14.5px;">核心 47 目的国精确双边状态</strong>
        <div class="filter-chip-row">
          ${[
            ['ALL', `全部 ${counts.ALL}`],
            ['VF', `免签 ${counts.VF}`],
            ['VOA', `落地签 ${counts.VOA}`],
            ['ETA', `电子签/eTA ${counts.ETA}`],
            ['VR', `需签 ${counts.VR}`],
          ]
            .map(
              ([k, lbl]) =>
                `<button class="chip ${filter === k ? 'active' : ''}" data-detail-visa-filter="${k}">${lbl}</button>`
            )
            .join('')}
        </div>
      </div>
      <div class="dest-grid">
        ${filtered
          .map((dest) => {
            const st = row[dest.code] || 'VR';
            const vm = VISA_META[st] || VISA_META.VR;
            return `
              <div class="dest-chip" data-open-country="${esc(dest.code)}" role="button" tabindex="0">
                <span>${esc(dest.flag)} ${esc(dest.nameZh)}</span>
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
    <div class="two-col-grid" style="margin-bottom:14px;">
      <div class="city-card">
        <h4>🏢 商业 / 金融核心城市</h4>
        ${country.cities.business
          .map(
            (c) => `
            <div class="city-entry">
              <strong>${esc(c.name)}</strong><small>${esc(c.nameEn)}</small>
              <p>${esc(c.note)}</p>
            </div>
          `
          )
          .join('')}
      </div>
      <div class="city-card">
        <h4>🌴 生活 / 数字游民中心</h4>
        ${country.cities.lifestyle
          .map(
            (c) => `
            <div class="city-entry">
              <strong>${esc(c.name)}</strong><small>${esc(c.nameEn)}</small>
              <p>${esc(c.note)}</p>
            </div>
          `
          )
          .join('')}
      </div>
    </div>

    <div class="card">
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
        <strong style="font-size:15px;">👥 官方人口结构统计与语言概览</strong>
        <span class="pill pill-slate">统计口径：${esc(d.censusSource)}</span>
      </div>

      <div class="fx-hero-grid" style="margin-bottom:14px;">
        <div class="fx-box">
          <div class="lbl">总人口规模</div>
          <div class="val">${d.populationM >= 1 ? `${d.populationM.toFixed(1)} 百万` : `${Math.round(d.populationM * 1000)} 千人`}</div>
          <div class="sub">${d.populationM >= 100 ? '亿级超大消费市场' : d.populationM >= 10 ? '中大型成熟市场' : '精巧型经济体'}</div>
        </div>
        <div class="fx-box">
          <div class="lbl">主要官方 / 通用语言</div>
          <div class="val" style="font-size:15px;line-height:1.35;">${esc(d.languages.join(' · '))}</div>
          <div class="sub">跨文化融入参考</div>
        </div>
        <div class="fx-box">
          <div class="lbl">英语普及程度</div>
          <div class="val" style="font-size:15px;line-height:1.35;">${esc(d.englishLevel)}</div>
          <div class="sub">国际商旅与游民沟通体感</div>
        </div>
      </div>

      <div style="font-size:13px;font-weight:900;color:#334155;">官方人口结构 / 族裔构成标签（%）</div>
      <div class="stacked-bar" role="img" aria-label="官方人口结构比例条">
        ${d.ethnicComposition
          .map(
            (seg) =>
              `<div class="stacked-seg" style="width:${seg.pct}%;background:${seg.color};" title="${esc(seg.label)} ${seg.pct}%"></div>`
          )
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
      <p style="margin:12px 0 0;font-size:11.5px;font-weight:700;color:#64748B;line-height:1.5;">
        📌 ${esc(meta.disclaimers.demographics)}
      </p>
    </div>
  `;
}

function renderFxSection(country, state) {
  const eco = country.economy;
  const rates = state.fx.rates;
  const perUsd = rates[eco.currency] || 1;
  const cnyPerUnit = convertAmount(1, eco.currency, 'CNY', rates);
  const unitPerCny = convertAmount(1, 'CNY', eco.currency, rates);
  const amountUsd = Number(state.fxCalcUsd ?? 1000);
  const convertedLocal = convertAmount(amountUsd, 'USD', eco.currency, rates);
  const convertedCny = convertAmount(amountUsd, 'USD', 'CNY', rates);
  const cpiPos = Math.max(4, Math.min(96, ((eco.cpiIndex - 20) / 100) * 100));

  return `
    <div class="card" style="margin-bottom:14px;">
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:12px;">
        <strong style="font-size:15px;">💱 实时 / 缓存汇率看板（${esc(eco.currencyName)} · ${esc(eco.currency)}）</strong>
        <div style="display:flex;align-items:center;gap:7px;">
          <span class="pill ${state.fx.status === 'live' ? 'pill-green' : 'pill-amber'} mono">${esc(state.fx.label)}</span>
          <button class="btn btn-ghost btn-sm" data-refresh-fx="1">↻ 刷新汇率</button>
        </div>
      </div>

      <div class="fx-hero-grid">
        <div class="fx-box">
          <div class="lbl">1 USD 兑换本币</div>
          <div class="val">${formatFxRate(perUsd)} ${esc(eco.currency)}</div>
          <div class="sub">美元基准汇率</div>
        </div>
        <div class="fx-box">
          <div class="lbl">1 CNY 兑换本币</div>
          <div class="val">${formatFxRate(unitPerCny)} ${esc(eco.currency)}</div>
          <div class="sub">1 ${esc(eco.currency)} ≈ ${formatFxRate(cnyPerUnit)} CNY</div>
        </div>
        <div class="fx-box">
          <div class="lbl">舒适游民月均预算</div>
          <div class="val">$${eco.monthlyNomadUsd.toLocaleString()} / 月</div>
          <div class="sub">约合 ¥${Math.round(convertAmount(eco.monthlyNomadUsd, 'USD', 'CNY', rates)).toLocaleString()} CNY</div>
        </div>
      </div>

      <div class="card-soft" style="display:flex;flex-wrap:wrap;align-items:center;gap:10px;">
        <span style="font-size:12.5px;font-weight:900;color:#334155;">⚡ 预算折算器：</span>
        <input
          type="number"
          id="fx-calc-usd"
          value="${amountUsd}"
          min="1"
          step="100"
          style="width:110px;padding:6px 10px;border-radius:10px;border:2px solid #E5E7EB;font-family:var(--mono);font-weight:800;"
          aria-label="输入美元金额"
        />
        <span class="mono" style="font-size:13px;font-weight:800;">USD ≈ <strong style="color:#0369A1;">${formatFxRate(convertedLocal)} ${esc(eco.currency)}</strong> ≈ <strong style="color:#166534;">¥${Math.round(convertedCny).toLocaleString()} CNY</strong></span>
      </div>
    </div>

    <div class="card">
      <strong style="font-size:15px;">🛒 物价指数（CPI）与真实购买力标尺</strong>
      <p style="margin:6px 0 4px;font-size:13px;font-weight:700;color:#475569;">${esc(eco.purchasingPowerFeel)}</p>
      <div class="ppp-ruler">
        <div class="ppp-marker" style="left:${cpiPos.toFixed(1)}%;" title="CPI 指数 ${eco.cpiIndex}"></div>
      </div>
      <div style="display:flex;justify-content:space-between;font-size:11.5px;font-weight:800;color:#64748B;">
        <span>低物价高性价比 (CPI ~25)</span>
        <span class="mono" style="color:#0F172A;">当前 CPI：${eco.cpiIndex}（纽约=100）</span>
        <span>高消费高收入 (CPI ~115)</span>
      </div>

      <div class="fx-hero-grid" style="margin-top:14px;margin-bottom:0;">
        <div class="fx-box">
          <div class="lbl">名义人均 GDP</div>
          <div class="val">$${eco.gdpPerCapitaUsd.toLocaleString()}</div>
          <div class="sub">美元口径</div>
        </div>
        <div class="fx-box">
          <div class="lbl">购买力平价人均 (PPP)</div>
          <div class="val">$${eco.pppPerCapitaUsd.toLocaleString()}</div>
          <div class="sub">剔除物价差异后的真实体感</div>
        </div>
        <div class="fx-box">
          <div class="lbl">年度实际经济增速</div>
          <div class="val" style="color:${eco.gdpGrowthPct >= 3 ? '#166534' : '#0369A1'};">${eco.gdpGrowthPct > 0 ? '+' : ''}${eco.gdpGrowthPct}%</div>
          <div class="sub">宏观成长动能</div>
        </div>
      </div>
    </div>
  `;
}

function renderTaxSection(country, metrics, meta) {
  const t = country.tax;
  const taxRadar = renderRadarSvg({
    size: 255,
    axes: [
      { key: 'pit', label: '个税友好' },
      { key: 'cit', label: '企税效率' },
      { key: 'capGains', label: '资本利得' },
      { key: 'territorial', label: '属地弹性' },
      { key: 'speed', label: '落地速度' },
    ],
    series: [{ name: country.nameZh, values: t.scores, color: '#1CB0F6', fill: 'rgba(28, 176, 246, 0.22)' }],
  });

  const cfcTone = t.cfcIntensity === '低' ? 'pill-green' : t.cfcIntensity === '中' ? 'pill-amber' : 'pill-slate';

  return `
    <div class="two-col-grid">
      <div class="card" style="text-align:center;">
        <div style="display:flex;align-items:center;justify-content:space-between;margin-bottom:6px;">
          <strong style="font-size:14.5px;">⚖️ 税制效率五维雷达</strong>
          <span class="pill pill-blue mono">税制效率 ${metrics.sub.tax} 分</span>
        </div>
        ${taxRadar}
        <div style="font-size:12px;font-weight:800;color:#64748B;">
          税制类型：<strong style="color:#0F172A;">${esc(t.system)}</strong>
        </div>
      </div>

      <div class="card">
        <strong style="font-size:14.5px;display:block;margin-bottom:10px;">📋 核心税目与合规落地节奏</strong>
        <div style="display:flex;flex-direction:column;gap:8px;font-size:13px;font-weight:800;">
          <div class="fx-row"><span>个人所得税边际</span><span class="fx-val">${esc(t.pitTop)}</span></div>
          <div class="fx-row"><span>企业所得税口径</span><span class="fx-val">${esc(t.cit)}</span></div>
          <div class="fx-row"><span>资本利得税</span><span class="fx-val">${esc(t.capGains)}</span></div>
          <div class="fx-row">
            <span>CFC / 反避税合规强度</span>
            <span class="pill ${cfcTone}">${esc(t.cfcIntensity)}强度</span>
          </div>
          <div class="fx-row"><span>居留/税籍落地参考</span><span class="fx-val">约 ${t.residencySpeedMonths} 个月</span></div>
        </div>
        <div class="synergy-card synergy-blue" style="margin-top:12px;margin-bottom:0;">
          <strong>合法税务筹划空间：</strong>${esc(t.planningSpace)}
          <div style="margin-top:5px;font-size:12px;opacity:0.9;">⏱️ 办理节奏：${esc(t.residencySpeedLabel)}</div>
        </div>
      </div>
    </div>
    <p style="margin:10px 2px 0;font-size:11.5px;font-weight:700;color:#64748B;line-height:1.5;">
      ⚖️ ${esc(meta.disclaimers.tax)}
    </p>
  `;
}

function renderLivingMoneySection(country, metrics) {
  const lm = country.livingAndMoney;
  const mv = lm.moneyVelocity;
  const moneyScore = computeMoneyVelocity(country);

  const bars = [
    { label: '💸 赚钱速度综合分（三因子）', val: moneyScore, color: '#58CC02' },
    { label: '🍽️ 消费与城市生活体验', val: lm.consumptionExp, color: '#1CB0F6' },
    { label: '🏡 移居与居留友好程度', val: lm.immigrationEase, color: '#FF9600' },
    { label: '🚀 宏观发展与产业动能', val: lm.developmentSpeed, color: '#0EA5E9' },
  ];

  return `
    <div class="two-col-grid">
      <div class="card">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px;">
          <strong style="font-size:15px;">🎮 生活体验与成长进度条</strong>
          <img src="./src/assets/arara/parrot_cash.png" alt="Arara 搞钱鹦鹉" width="44" height="44" style="object-fit:contain;" />
        </div>
        ${bars
          .map(
            (b) => `
            <div class="arara-bar-item">
              <div class="arara-bar-head">
                <span>${b.label}</span>
                <span class="mono" style="color:${b.color};">${b.val} / 100</span>
              </div>
              <div class="arara-bar-track">
                <div class="arara-bar-fill" style="width:${b.val}%;background:${b.color};"></div>
              </div>
            </div>
          `
          )
          .join('')}
        <div class="card-soft" style="margin-top:12px;font-size:12.5px;font-weight:700;color:#334155;line-height:1.5;">
          <strong>🏡 常见合法居留 / 移居路径：</strong>${esc(lm.immigrationPath)}
        </div>
      </div>

      <div class="card">
        <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:10px;">
          <strong style="font-size:15px;">⚡ 「赚钱速度」三因子拆解</strong>
          <button class="btn btn-amber btn-sm" data-open-money-modal="${esc(country.code)}">🔍 弹窗深度拆解</button>
        </div>
        <p style="margin:0 0 12px;font-size:12.5px;font-weight:700;color:#64748B;">
          拒绝单一 GDP 误导：拆解为<strong>「税后可支配留存 × 产业薪资弹性 × 跨境收款便利度」</strong>三维联动。
        </p>

        <div class="arara-bar-item">
          <div class="arara-bar-head">
            <span>1. 税后可支配留存 (38%)</span>
            <span class="mono" style="color:#46A302;">${mv.afterTaxRetention}</span>
          </div>
          <div class="arara-bar-track">
            <div class="arara-bar-fill" style="width:${mv.afterTaxRetention}%;background:#58CC02;"></div>
          </div>
        </div>

        <div class="arara-bar-item">
          <div class="arara-bar-head">
            <span>2. 产业薪资弹性 (34%)</span>
            <span class="mono" style="color:#0284C7;">${mv.industrySalaryElasticity}</span>
          </div>
          <div class="arara-bar-track">
            <div class="arara-bar-fill" style="width:${mv.industrySalaryElasticity}%;background:#1CB0F6;"></div>
          </div>
        </div>

        <div class="arara-bar-item">
          <div class="arara-bar-head">
            <span>3. 跨境收款便利度 (28%)</span>
            <span class="mono" style="color:#D97706;">${mv.crossBorderPaymentEase}</span>
          </div>
          <div class="arara-bar-track">
            <div class="arara-bar-fill" style="width:${mv.crossBorderPaymentEase}%;background:#FF9600;"></div>
          </div>
        </div>

        <div class="synergy-card synergy-green" style="margin-top:12px;margin-bottom:0;">
          <strong>Arara 搞钱观察：</strong>${esc(mv.note)}
        </div>
      </div>
    </div>
  `;
}
