/**
 * Slide-Over Country Detail Drawer (ARARA GLOBAL 2.0 Dark Intelligence Terminal)
 * Displays 5-Dimension Score (汇率/物价/幸福/气候/游玩体验), Provenance Confidence,
 * Strict Visa Matrix (VF/VOA/ETA/EVISA/VR), Cities & Demographics, FX, Legal Tax, and Money Velocity.
 */

import { esc, renderPassportBook } from '../components/PassportBook.js';
import { renderRadarSvg } from '../components/RadarChart.js';
import { computeMoneyVelocity, ASSET_VER } from '../services/scoreService.js';
import { VISA_META, getVisaStatus } from '../services/visaService.js';
import { convertAmount, formatFxRate } from '../services/fx.js';

const DETAIL_TABS = [
  { id: 'visa', label: '✈️ 签证' },
  { id: 'travel', label: '🎡 游玩/五维' },
  { id: 'cities', label: '🏙️ 城市人口' },
  { id: 'fx', label: '💱 汇率物价' },
  { id: 'tax', label: '⚖️ 税务筹划' },
  { id: 'money', label: '💸 搞钱速度' },
];

export function renderCountryDrawerHtml(state) {
  const code = state.drawerCountryCode;
  if (!code || !state.rankedMap[code]) return '';
  const { country, metrics } = state.rankedMap[code];
  const subtab = state.detailSubtab || 'visa';
  const inCompare = state.compareCodes.includes(country.code);
  const isBookmarked = state.bookmarks.includes(country.code);
  const s5 = metrics.compare5D;

  let bodyHtml = '';
  if (subtab === 'visa') bodyHtml = renderVisaSection(country, state);
  else if (subtab === 'travel') bodyHtml = renderFiveDAndTravelSection(country, s5);
  else if (subtab === 'cities') bodyHtml = renderCitiesSection(country, state.meta);
  else if (subtab === 'fx') bodyHtml = renderFxSection(country, state);
  else if (subtab === 'tax') bodyHtml = renderTaxSection(country, metrics, state.meta);
  else bodyHtml = renderLivingMoneySection(country);

  return `
    <div class="drawer-header-bar">
      <div style="display:flex;align-items:center;gap:8px;min-width:0;">
        <span class="iso-mini-badge" style="background:${esc(country.coverHex)};">${esc(country.code)}</span>
        <strong style="font-size:15.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${esc(country.nameZh)} (${esc(country.iso3)})</strong>
        <span class="prov-badge prov-${esc(metrics.confidence.level)}">${metrics.confidence.pct}% ${esc(metrics.confidence.level)}</span>
      </div>
      <div style="display:flex;align-items:center;gap:6px;">
        <button type="button" class="btn btn-amber btn-sm" data-set-fx-target="${esc(country.economy.currency)}">💱 ${esc(country.economy.currency)}</button>
        <button type="button" class="close-x" data-close-drawer="1" aria-label="关闭抽屉">×</button>
      </div>
    </div>

    <div class="drawer-scroll">
      <div style="display:flex;flex-wrap:wrap;gap:6px;margin-bottom:12px;">
        <button type="button" class="btn ${isBookmarked ? 'btn-amber' : 'btn-ghost'} btn-sm" data-toggle-bookmark="${esc(country.code)}">${isBookmarked ? '★ 已收藏' : '☆ 收藏'}</button>
        <button type="button" class="btn ${inCompare ? 'btn-blue' : 'btn-ghost'} btn-sm" data-toggle-compare="${esc(country.code)}">${inCompare ? '✓ 五维对比中' : '+ 五维对比'}</button>
        <button type="button" class="btn btn-ghost btn-sm" data-combo-add="${esc(country.code)}">🧪 加入护照组合</button>
        <button type="button" class="btn btn-primary btn-sm" data-poster-country="${esc(country.code)}">🎨 雷达海报</button>
      </div>

      <section class="card-soft" style="display:flex;align-items:center;gap:14px;flex-wrap:wrap;margin-bottom:12px;">
        ${renderPassportBook(country, 'lg')}
        <div style="flex:1 1 210px;min-width:0;">
          <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
            <strong style="font-size:20px;">${esc(country.nameZh)}</strong>
            <span class="pill" style="background:${metrics.tier.bg};color:${metrics.tier.color};border-color:transparent;">${esc(metrics.tier.grade)} · ${esc(metrics.tier.label)}</span>
          </div>
          <div style="font-size:11.5px;color:#94A3B8;margin-top:3px;">${esc(country.nameEn)} · 核验快照 ${esc(country.lastVerifiedAt)}</div>
          <p style="margin:6px 0 8px;font-size:12.5px;color:#CBD5E1;line-height:1.5;">${esc(country.summary)}</p>
          <div class="pc-tags">${country.highlights.map((h) => `<span class="pill pill-green" style="font-size:10px;">✦ ${esc(h)}</span>`).join('')}</div>
        </div>
        <div style="display:flex;flex-direction:column;align-items:center;background:#060D1A;border:1.5px solid #1E3557;border-radius:16px;padding:9px 12px;min-width:100px;">
          <div class="mascot-medallion" style="width:46px;height:46px;margin-bottom:4px;">
            <img src="./src/assets/arara/${esc(metrics.tier.mascot)}?v=${ASSET_VER}" alt="${esc(metrics.tier.label)}" />
          </div>
          <div class="mono" style="font-size:22px;font-weight:900;color:#34D399;line-height:1;">${s5.total ?? '—'}</div>
          <div style="font-size:10px;color:#94A3B8;">五维总分/100</div>
        </div>
      </section>

      <div class="visa-kpi-grid">
        <div class="visa-kpi vf"><strong>${country.mobility.vf}</strong><span>免签直飞</span></div>
        <div class="visa-kpi voa"><strong>${country.mobility.voa}</strong><span>落地签</span></div>
        <div class="visa-kpi eta"><strong>${country.mobility.eta}</strong><span>eTA/电子签</span></div>
        <div class="visa-kpi vr"><strong>${country.mobility.vr}</strong><span>使馆签</span></div>
      </div>

      <nav class="subtab-bar" role="tablist">
        ${DETAIL_TABS.map((t) => `<button type="button" class="subtab-btn ${subtab === t.id ? 'active' : ''}" data-detail-subtab="${t.id}">${t.label}</button>`).join('')}
      </nav>

      <div class="cross-fade">${bodyHtml}</div>
      <div class="disclaimer-box" style="margin-top:12px;"><strong>免责说明：</strong>${esc(state.meta.disclaimers.general)}</div>
    </div>
  `;
}

function renderVisaSection(country, state) {
  const filter = state.detailVisaFilter || 'ALL';
  const others = state.coreCountries.filter((c) => c.code !== country.code);
  const counts = { ALL: others.length, VF: 0, VOA: 0, ETA: 0, EVISA: 0, VR: 0 };
  others.forEach((c) => {
    const st = getVisaStatus(country.code, c.code, state.visaMatrix);
    if (counts[st] !== undefined) counts[st] += 1;
  });
  const filtered = others.filter((c) => filter === 'ALL' || getVisaStatus(country.code, c.code, state.visaMatrix) === filter);

  return `
    <div class="card" style="padding:13px;">
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:6px;margin-bottom:8px;">
        <strong style="font-size:13px;">核心 49 目的国严格双边签证状态</strong>
        <button type="button" class="pill pill-blue" data-map-anchor="${esc(country.code)}">🗺️ 在主地图以此国着色</button>
      </div>
      <div class="filter-chip-row" style="margin-bottom:8px;">
        ${[
          ['ALL', `全部 ${counts.ALL}`],
          ['VF', `免签 ${counts.VF}`],
          ['VOA', `落地 ${counts.VOA}`],
          ['ETA', `eTA ${counts.ETA}`],
          ['EVISA', `电子签 ${counts.EVISA}`],
          ['VR', `需签 ${counts.VR}`],
        ]
          .map(([k, lbl]) => `<button type="button" class="chip ${filter === k ? 'active' : ''}" data-detail-visa-filter="${k}">${lbl}</button>`)
          .join('')}
      </div>
      <div class="dest-grid">
        ${filtered
          .map((dest) => {
            const st = getVisaStatus(country.code, dest.code, state.visaMatrix);
            const vm = VISA_META[st] || VISA_META.UNVERIFIED;
            return `<div class="dest-chip" data-open-drawer="${esc(dest.code)}"><span>${esc(dest.nameZh)}</span><span class="status-badge status-${st}">${esc(vm.short)}</span></div>`;
          })
          .join('')}
      </div>
    </div>
  `;
}

function renderFiveDAndTravelSection(country, s5) {
  const tr = s5.raw.travel;
  const dims = [
    { label: '汇率表现', val: s5.fx, color: '#38BDF8' },
    { label: '物价水平', val: s5.cost, color: '#34D399' },
    { label: '幸福指数', val: s5.happiness, color: '#FBBF24' },
    { label: '气候体感', val: s5.climate, color: '#F59E0B' },
    { label: '游玩体验', val: s5.travel, color: '#A78BFA' },
  ];
  return `
    <div class="card" style="padding:14px;margin-bottom:12px;">
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
        <strong style="font-size:14px;">🎡 游玩体验深度档案（${s5.travel}/20）</strong>
        <span class="prov-badge prov-${esc(s5.dimStatus.travel)}">${esc(s5.dimStatus.travel)}</span>
      </div>
      <div style="font-size:13px;font-weight:800;color:#F1F5F9;margin-bottom:6px;">${esc(tr.vibeTag)}</div>
      <div style="margin-bottom:8px;"><span class="pill pill-violet">📍 标志性地标：${esc(tr.landmarks)}</span></div>
      <div class="synergy-card synergy-blue" style="margin-bottom:10px;">${esc(tr.seasonTip)}</div>

      <strong style="font-size:13px;display:block;margin-bottom:6px;">📊 五维等权总分拆解（${s5.total}/100）</strong>
      ${dims
        .map(
          (d) => `
          <div class="score4d-bar-row">
            <span style="width:60px;">${d.label}</span>
            <div class="score4d-bar-track"><div class="score4d-bar-fill" style="width:${((d.val || 0) / 20) * 100}%;background:${d.color};"></div></div>
            <span class="mono" style="width:42px;text-align:right;">${d.val}/20</span>
          </div>
        `
        )
        .join('')}
    </div>
  `;
}

function renderCitiesSection(country, meta) {
  const d = country.demographics;
  return `
    <div class="two-col-grid" style="margin-bottom:12px;">
      <div class="city-card">
        <h4>🏢 商业 / 金融中心</h4>
        ${country.cities.business.map((c) => `<div class="city-entry"><strong>${esc(c.name)}</strong> <small style="color:#64748B;">${esc(c.nameEn)}</small><p>${esc(c.note)}</p></div>`).join('')}
      </div>
      <div class="city-card">
        <h4>🌴 生活 / 游牧中心</h4>
        ${country.cities.lifestyle.map((c) => `<div class="city-entry"><strong>${esc(c.name)}</strong> <small style="color:#64748B;">${esc(c.nameEn)}</small><p>${esc(c.note)}</p></div>`).join('')}
      </div>
    </div>
    <div class="card" style="padding:14px;">
      <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;margin-bottom:6px;">
        <strong style="font-size:13.5px;">👥 官方人口结构统计</strong>
        <span class="pill pill-slate" style="font-size:10px;">${esc(d.censusSource)}</span>
      </div>
      <div style="font-size:12px;color:#CBD5E1;margin-bottom:8px;">
        人口：<strong>${d.populationM >= 1 ? `${d.populationM.toFixed(1)} 百万` : `${Math.round(d.populationM * 1000)} 千人`}</strong> · 语言：${esc(d.languages.join(' / '))} · 英语：${esc(d.englishLevel)}
      </div>
      <div class="stacked-bar">${d.ethnicComposition.map((s) => `<div class="stacked-seg" style="width:${s.pct}%;background:${s.color};"></div>`).join('')}</div>
      <div class="demo-legend">${d.ethnicComposition.map((s) => `<div class="demo-item"><i class="demo-dot" style="background:${s.color};"></i><span>${esc(s.label)}</span><strong class="mono" style="margin-left:auto;">${s.pct.toFixed(1)}%</strong></div>`).join('')}</div>
      <p style="margin:8px 0 0;font-size:11px;color:#64748B;">${esc(meta.disclaimers.demographics)}</p>
    </div>
  `;
}

function renderFxSection(country, state) {
  const eco = country.economy;
  const base = state.fxBase || 'CNY';
  const perBase = convertAmount(1, base, eco.currency, state.fx.rates);
  const basePerUnit = convertAmount(1, eco.currency, base, state.fx.rates);
  return `
    <div class="card" style="padding:14px;">
      <div style="display:flex;justify-content:space-between;flex-wrap:wrap;gap:6px;margin-bottom:10px;">
        <strong style="font-size:14px;">💱 ${esc(eco.currencyName)} (${esc(eco.currency)})</strong>
        <span class="pill pill-amber" style="font-size:10px;">参考报价 / 非实盘</span>
      </div>
      <div class="fx-hero-grid" style="margin-bottom:8px;">
        <div class="fx-box"><div class="lbl">1 ${esc(base)} 兑换</div><div class="val">${formatFxRate(perBase)}</div><div class="sub">${esc(eco.currency)}</div></div>
        <div class="fx-box"><div class="lbl">1 ${esc(eco.currency)} 兑换</div><div class="val">${formatFxRate(basePerUnit)}</div><div class="sub">${esc(base)}</div></div>
        <div class="fx-box"><div class="lbl">生活成本 CPI</div><div class="val">${eco.cpiIndex}</div><div class="sub">月均参考 $${eco.monthlyNomadUsd}</div></div>
      </div>
      <div class="card-soft" style="font-size:12px;color:#CBD5E1;line-height:1.5;">${esc(eco.purchasingPowerFeel)}</div>
    </div>
  `;
}

function renderTaxSection(country, metrics, meta) {
  const t = country.tax;
  const taxRadar = renderRadarSvg({
    size: 225,
    axes: [
      { key: 'pit', label: '个税友好' },
      { key: 'cit', label: '企税效率' },
      { key: 'capGains', label: '资本利得' },
      { key: 'territorial', label: '属地友好' },
      { key: 'speed', label: '落地速度' },
    ],
    series: [{ name: country.nameZh, values: t.scores, color: '#38BDF8', fill: 'rgba(56, 189, 248, 0.22)' }],
  });
  return `
    <div class="card" style="padding:14px;">
      <div style="display:flex;justify-content:space-between;margin-bottom:6px;">
        <strong style="font-size:13.5px;">⚖️ 合法税务筹划 & 属地规则</strong>
        <span class="pill pill-blue mono">${metrics.sub.tax} 分</span>
      </div>
      ${taxRadar}
      <div style="display:flex;flex-direction:column;gap:6px;margin-top:8px;">
        <div class="fx-row"><span>税制类型</span><span class="fx-val">${esc(t.system)}</span></div>
        <div class="fx-row"><span>最高个税</span><span class="fx-val">${esc(t.pitTop)}</span></div>
        <div class="fx-row"><span>企税口径</span><span class="fx-val">${esc(t.cit)}</span></div>
        <div class="fx-row"><span>资本利得</span><span class="fx-val">${esc(t.capGains)}</span></div>
      </div>
      <div class="synergy-card synergy-blue" style="margin-top:10px;margin-bottom:0;"><strong>合法税务筹划空间：</strong>${esc(t.planningSpace)}</div>
      <p style="margin:8px 0 0;font-size:11px;color:#64748B;">${esc(meta.disclaimers.tax)}</p>
    </div>
  `;
}

function renderLivingMoneySection(country) {
  const lm = country.livingAndMoney;
  const mv = lm.moneyVelocity;
  const score = computeMoneyVelocity(country);
  return `
    <div class="card" style="padding:14px;">
      <strong style="font-size:14px;display:block;margin-bottom:10px;">💸 赚钱速度三因子拆解（${score}/100）</strong>
      <div class="arara-bar-item"><div class="arara-bar-head"><span>1. 税后可支配留存 (38%)</span><span class="mono">${mv.afterTaxRetention}</span></div><div class="arara-bar-track"><div class="arara-bar-fill" style="width:${mv.afterTaxRetention}%;background:#34D399;"></div></div></div>
      <div class="arara-bar-item"><div class="arara-bar-head"><span>2. 产业薪资弹性 (34%)</span><span class="mono">${mv.industrySalaryElasticity}</span></div><div class="arara-bar-track"><div class="arara-bar-fill" style="width:${mv.industrySalaryElasticity}%;background:#38BDF8;"></div></div></div>
      <div class="arara-bar-item"><div class="arara-bar-head"><span>3. 跨境收款便利度 (28%)</span><span class="mono">${mv.crossBorderPaymentEase}</span></div><div class="arara-bar-track"><div class="arara-bar-fill" style="width:${mv.crossBorderPaymentEase}%;background:#F59E0B;"></div></div></div>
      <div class="synergy-card synergy-green" style="margin-top:10px;margin-bottom:8px;">${esc(mv.note)}</div>
      <div class="card-soft" style="font-size:12px;color:#CBD5E1;"><strong>合规居留路径：</strong>${esc(lm.immigrationPath)}</div>
    </div>
  `;
}
