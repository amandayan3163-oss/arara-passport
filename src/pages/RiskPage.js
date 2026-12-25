/**
 * Sub-Page 6 (under 探索): 全球风险 (5-Pillar Country Resilience, Policy Alerts & Global Timeline)
 * Bright Sky-Pastel Style
 */

import { esc } from '../components/PassportBook.js';
import { renderFlagSvg } from '../components/FlagIcon.js';
import { renderSkyHeroBanner } from '../components/AraraVisuals.js';
import { computeRiskProfile } from '../services/riskService.js';

export function renderRiskPage(state) {
  const shard = state.shards.risk;
  if (!shard) {
    return `<div class="white-card" style="padding:26px;text-align:center;color:#5B718F;font-weight:700;">正在加载全球风险与政策预警数据包…</div>`;
  }

  const riskRows = Object.keys(shard.countryRisks)
    .map((code) => ({
      country: state.profilesMap[code],
      risk: computeRiskProfile(code, shard.countryRisks),
    }))
    .filter((x) => x.country)
    .sort((a, b) => (b.risk.resilienceScore || 0) - (a.risk.resilienceScore || 0));

  return `
    ${renderSkyHeroBanner({
      titleHtml: '全球风险与政策动态',
      subtitle: '国家五维安全韧性 · 签证税制变更预警 · 官方来源时间线',
      mascot: 'arara_navigator_hd.png',
      backAction: 'explore',
      compact: true,
    })}

    <div class="white-card">
      <div class="section-head">
        <span class="section-title">⚠️ 重点政策与宏观预警 (${shard.alerts.length})</span>
        <span class="prov-badge prov-SECONDARY">公开来源核验</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;">
        ${shard.alerts
          .map(
            (al) => `
            <div class="alert-card ${al.severity === 'HIGH' ? 'alert-amber' : 'alert-blue'}">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:3px;">
                <strong>${esc(al.region)} · ${esc(al.title)}</strong>
                <span class="pill ${al.severity === 'HIGH' ? 'pill-rose' : 'pill-blue'}">${esc(al.severity)}</span>
              </div>
              <div style="font-size:12px;">${esc(al.detail)}</div>
              <div style="font-size:10.5px;opacity:0.78;margin-top:4px;">日期：${esc(al.date)} · 来源：${esc(al.source)}</div>
            </div>
          `
          )
          .join('')}
      </div>
    </div>

    <div class="white-card">
      <div class="section-head">
        <span class="section-title">🗓️ 全球移居与税制政策时间线</span>
      </div>
      <div style="display:flex;flex-direction:column;gap:8px;">
        ${shard.timeline
          .map(
            (t) => `
            <div style="background:#F6FAFF;border:1px solid #E2EFFC;border-radius:14px;padding:10px 12px;">
              <div style="display:flex;justify-content:space-between;gap:8px;">
                <strong style="font-size:13px;color:#0F1F38;">[${esc(t.tag || '动态')}] ${esc(state.profilesMap[t.country]?.nameZh || t.country)}</strong>
                <span class="mono" style="font-size:11px;color:#1379F0;font-weight:800;">${esc(t.date)}</span>
              </div>
              <div style="font-size:12px;color:#2C415E;margin-top:4px;line-height:1.45;">${esc(t.event || t.title || '')}</div>
              <div style="font-size:10.5px;color:#8297B2;margin-top:3px;">来源：${esc(t.source)}</div>
            </div>
          `
          )
          .join('')}
      </div>
    </div>

    <div class="white-card">
      <div class="section-head">
        <span class="section-title">🛡️ 14 个重点国家五维韧性评估</span>
        <span class="section-sub">分数越高代表稳定性越强</span>
      </div>
      <div class="pastel-table-wrap">
        <table class="pastel-table">
          <thead>
            <tr>
              <th>国家/地区</th>
              <th>综合韧性</th>
              <th>治安稳定</th>
              <th>政策连续</th>
              <th>汇率抗压</th>
              <th>银行可达</th>
            </tr>
          </thead>
          <tbody>
            ${riskRows
              .map(
                ({ country, risk }) => `
                <tr data-open-country="${esc(country.code)}" style="cursor:pointer;">
                  <td><div style="display:inline-flex;align-items:center;gap:6px;">${renderFlagSvg(country.code, 'xs')} <strong>${esc(country.nameZh)}</strong></div></td>
                  <td class="mono" style="font-weight:900;color:#0E67DC;">${risk.resilienceScore}/100</td>
                  <td class="mono">${risk.pillars.safetyInfra}</td>
                  <td class="mono">${risk.pillars.taxRegulatory}</td>
                  <td class="mono">${risk.pillars.fxInflation}</td>
                  <td class="mono">${risk.pillars.bankingAccess}</td>
                </tr>
              `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </div>
  `;
}
