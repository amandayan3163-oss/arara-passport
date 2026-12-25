/**
 * Center 7: Global Risk — 5-Pillar Resilience Ratings, Chronological Policy Timeline, Alerts & Sources
 */

import { esc } from '../components/PassportBook.js';
import { computeRiskProfile } from '../services/riskService.js';
import { ASSET_VER } from '../services/scoreService.js';

export function renderRiskPage(state) {
  const shard = state.shards.risk;
  if (!shard) {
    return `<div class="card shimmer" style="height:220px;display:flex;align-items:center;justify-content:center;">正在按需加载全球风险监控分片…</div>`;
  }

  const riskRows = Object.keys(shard.countryRisks)
    .map((code) => ({
      country: state.profilesMap[code],
      risk: computeRiskProfile(code, shard.countryRisks),
    }))
    .filter((x) => x.country)
    .sort((a, b) => (b.risk.resilienceScore || 0) - (a.risk.resilienceScore || 0));

  return `
    <section class="hero-banner">
      <div class="hero-copy">
        <span class="hero-eyebrow">GLOBAL RISK MONITOR · PILLARS, TIMELINE & POLICY ALERTS</span>
        <h1 class="hero-title">全球风险分项、政策时间线与官方来源预警</h1>
        <p class="hero-desc">
          聚焦签证收紧、税制切换、新兴市场汇率波动与跨境银行可达性，每条预警均附公开官方或机构来源。
        </p>
      </div>
      <div class="hero-mascot-wrap">
        <div class="mascot-medallion lg">
          <img src="./src/assets/arara/arara_logo_hd.png?v=${ASSET_VER}" alt="Arara 风险监控" />
        </div>
      </div>
    </section>

    <div class="two-col-grid" style="margin-bottom:16px;align-items:start;">
      <div class="card">
        <strong style="font-size:15px;display:block;margin-bottom:10px;">⚠️ 重点政策与宏观预警 (${shard.alerts.length})</strong>
        ${shard.alerts
          .map(
            (al) => `
            <div class="synergy-card ${al.severity === 'HIGH' ? 'synergy-amber' : 'synergy-blue'}">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;flex-wrap:wrap;margin-bottom:4px;">
                <strong>${esc(al.region)} · ${esc(al.title)}</strong>
                <span class="prov-badge prov-${esc(al.dataStatus)}">${esc(al.severity)} · ${esc(al.dataStatus)}</span>
              </div>
              <div style="font-size:12px;opacity:0.94;">${esc(al.detail)}</div>
              <div style="font-size:10.5px;opacity:0.75;margin-top:4px;">时间：${esc(al.date)} · 来源：${esc(al.source)}</div>
            </div>
          `
          )
          .join('')}
      </div>

      <div class="card">
        <strong style="font-size:15px;display:block;margin-bottom:10px;">🗓️ 全球身份与税制变更时间线</strong>
        ${shard.timeline
          .map(
            (ev) => `
            <div class="card-soft" style="margin-bottom:8px;">
              <div style="display:flex;justify-content:space-between;align-items:center;gap:6px;">
                <span class="pill pill-blue mono">${esc(ev.date)} · ${esc(ev.country)}</span>
                <span class="pill pill-green">${esc(ev.tag)}</span>
              </div>
              <div style="font-size:12.5px;color:#F1F5F9;margin-top:6px;line-height:1.5;">${esc(ev.event)}</div>
              <div style="font-size:10.5px;color:#64748B;margin-top:4px;">来源：${esc(ev.source)}</div>
            </div>
          `
          )
          .join('')}
      </div>
    </div>

    <div class="card">
      <strong style="font-size:15px;display:block;margin-bottom:10px;">🛡️ 14 大热门国五维抗风险韧性分项（越高越稳健）</strong>
      <div class="cmp-table-wrap">
        <table class="cmp-table">
          <thead>
            <tr>
              <th>国家</th>
              <th>综合韧性</th>
              <th>风险等级</th>
              <th>地缘稳定</th>
              <th>汇率通胀</th>
              <th>税政可预期</th>
              <th>治安基建</th>
              <th>银行可达</th>
              <th>状态</th>
            </tr>
          </thead>
          <tbody>
            ${riskRows
              .map(
                ({ country, risk }) => `
                <tr>
                  <td><button type="button" style="font-weight:800;" data-open-drawer="${esc(country.code)}">${esc(country.nameZh)} (${esc(country.code)})</button></td>
                  <td class="mono" style="color:${risk.resilienceScore >= 80 ? '#34D399' : risk.resilienceScore >= 65 ? '#38BDF8' : '#F59E0B'};font-weight:900;">${risk.resilienceScore}</td>
                  <td>${esc(risk.riskLevel)}</td>
                  <td class="mono">${risk.pillars.geopolitical}</td>
                  <td class="mono">${risk.pillars.fxInflation}</td>
                  <td class="mono">${risk.pillars.taxRegulatory}</td>
                  <td class="mono">${risk.pillars.safetyInfra}</td>
                  <td class="mono">${risk.pillars.bankingAccess}</td>
                  <td><span class="prov-badge prov-${esc(risk.dataStatus)}">${esc(risk.dataStatus)}</span></td>
                </tr>
              `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </div>

    <div class="disclaimer-box"><strong>风险数据声明：</strong>${esc(shard.disclaimer)}</div>
  `;
}
