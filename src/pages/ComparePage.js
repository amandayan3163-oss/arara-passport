/**
 * Tab 2: 矩阵与对比台 (Compare Matrix)
 * Supports 2–4 passports side-by-side, overlaid 5-axis radar, key indicator diff,
 * and Passport Index style color-blocked destination matrix with "Show Differences Only".
 */

import { esc, renderPassportBook } from '../components/PassportBook.js';
import { renderRadarSvg } from '../components/RadarChart.js';
import { VISA_META, REGION_LABELS } from '../engine/scoring.js';

const COMPARE_PRESETS = [
  { label: '🇧🇷 巴西 vs 🇦🇪 阿联酋 vs 🇵🇹 葡萄牙', codes: ['BR', 'AE', 'PT'] },
  { label: '🇧🇷 巴西 vs 🇪🇸 西班牙 vs 🇵🇹 葡萄牙', codes: ['BR', 'ES', 'PT'] },
  { label: '🇸🇬 新加坡 vs 🇦🇪 阿联酋 vs 🇨🇭 瑞士', codes: ['SG', 'AE', 'CH'] },
  { label: '🇧🇷 巴西 vs 🇵🇾 巴拉圭 vs 🇺🇾 乌拉圭', codes: ['BR', 'PY', 'UY'] },
  { label: '🇨🇳 中国大陆 vs 🇭🇰 香港 vs 🇸🇬 新加坡', codes: ['CN', 'HK', 'SG'] },
];

const RADAR_PAL = ['#58CC02', '#1CB0F6', '#FF9600', '#64748B'];
const RADAR_FILLS = [
  'rgba(88, 204, 2, 0.22)',
  'rgba(28, 176, 246, 0.20)',
  'rgba(255, 150, 0, 0.18)',
  'rgba(100, 116, 139, 0.16)',
];

export function renderComparePage(state) {
  const codes = state.compareCodes.filter((c) => state.rankedMap[c]).slice(0, 4);
  const items = codes.map((c) => state.rankedMap[c]);
  const addable = state.countries.filter((c) => !codes.includes(c.code));

  const radarSvg =
    items.length >= 2
      ? renderRadarSvg({
          size: 270,
          axes: [
            { key: 'mobility', label: '出行自由' },
            { key: 'tax', label: '税制效率' },
            { key: 'money', label: '赚钱速度' },
            { key: 'living', label: '消费体验' },
            { key: 'residency', label: '移居成长' },
          ],
          series: items.map((it, idx) => ({
            name: it.country.nameZh,
            values: it.metrics.sub,
            color: RADAR_PAL[idx % RADAR_PAL.length],
            fill: RADAR_FILLS[idx % RADAR_FILLS.length],
          })),
        })
      : '';

  // Filter destinations for matrix table
  const mq = (state.compareFilter.search || '').trim().toLowerCase();
  const destList = state.countries.filter((dest) => {
    if (state.compareFilter.region !== 'all' && dest.region !== state.compareFilter.region) return false;
    if (mq && !`${dest.nameZh} ${dest.nameEn} ${dest.code}`.toLowerCase().includes(mq)) return false;
    if (state.compareFilter.diffOnly && items.length >= 2) {
      const statuses = new Set(items.map((it) => state.visaMatrix[it.country.code]?.[dest.code] || 'VR'));
      if (statuses.size <= 1) return false;
    }
    return true;
  });

  const bestOverall = items.length ? Math.max(...items.map((i) => i.metrics.overall)) : 0;
  const bestMob = items.length ? Math.max(...items.map((i) => i.metrics.mobilityTotal)) : 0;
  const bestMoney = items.length ? Math.max(...items.map((i) => i.metrics.sub.money)) : 0;

  return `
    <section class="hero-banner">
      <div class="hero-copy">
        <span class="hero-eyebrow">⚖️ Compare Matrix · 2–4 国并排对比台</span>
        <h1 class="hero-title">护照签证矩阵 & 搞钱税制同屏横评</h1>
        <p class="hero-desc">
          对齐 Passport Index 多护照色块对比逻辑，一键筛出「仅看差异目的地」，同时横向对比税制效率、月均开销与赚钱速度。
        </p>
        <div class="hero-actions">
          ${
            items.length >= 2
              ? `
            <button class="btn btn-primary btn-sm" data-save-current-compare="1">⭐ 保存此对比组合</button>
            <button class="btn btn-blue btn-sm" data-poster-compare="1">🎨 导出对比雷达海报</button>
            <button class="btn btn-ghost btn-sm" data-copy-compare-link="1">🔗 复制分享链接</button>
          `
              : ''
          }
        </div>
      </div>
      <img class="hero-mascot" src="./src/assets/arara/parrot_scale.png" alt="Arara 天平鹦鹉" />
    </section>

    <div class="card" style="margin-bottom:14px;">
      <div class="compare-selector-bar">
        <strong style="font-size:13.5px;">已选护照 (${items.length}/4)：</strong>
        ${items
          .map(
            (it, idx) => `
            <span class="dock-pill" style="background:#F8FAFC;border:2px solid ${RADAR_PAL[idx % RADAR_PAL.length]};color:#0F172A;">
              <i style="width:9px;height:9px;border-radius:50%;background:${RADAR_PAL[idx % RADAR_PAL.length]};display:inline-block;"></i>
              ${esc(it.country.flag)} ${esc(it.country.nameZh)}
              <button data-remove-compare="${esc(it.country.code)}" title="移除">×</button>
            </span>
          `
          )
          .join('')}
        ${
          items.length < 4
            ? `
          <select class="select-pill" id="compare-add-select" aria-label="添加对比护照">
            <option value="">+ 添加第 ${items.length + 1} 本护照…</option>
            ${addable.map((c) => `<option value="${esc(c.code)}">${esc(c.flag)} ${esc(c.nameZh)} (${esc(c.code)})</option>`).join('')}
          </select>
        `
            : `<span class="pill pill-green">已满 4 国对比槽位</span>`
        }
      </div>

      <div class="filter-chip-row">
        <span class="filter-label">热门预设</span>
        ${COMPARE_PRESETS.map(
          (p) =>
            `<button class="chip" data-apply-compare-preset="${p.codes.join(',')}">${esc(p.label)}</button>`
        ).join('')}
      </div>
    </div>

    ${
      items.length < 2
        ? `
      <div class="card" style="text-align:center;padding:34px 16px;">
        <div style="font-size:16px;font-weight:900;margin-bottom:8px;">请至少选择 2 本护照开始对比</div>
        <button class="btn btn-primary btn-sm" data-apply-compare-preset="BR,AE,PT">一键加载 巴西 vs 阿联酋 vs 葡萄牙</button>
      </div>
    `
        : `
      <div class="two-col-grid" style="margin-bottom:16px;align-items:stretch;">
        <div class="card" style="display:flex;flex-direction:column;justify-content:center;">
          <strong style="font-size:14.5px;margin-bottom:6px;text-align:center;">🕸️ 五维综合能力叠加雷达</strong>
          ${radarSvg}
          <div style="display:flex;justify-content:center;flex-wrap:wrap;gap:10px;margin-top:4px;font-size:12px;font-weight:800;">
            ${items
              .map(
                (it, idx) =>
                  `<span style="display:inline-flex;align-items:center;gap:5px;"><i style="width:10px;height:10px;border-radius:3px;background:${RADAR_PAL[idx % RADAR_PAL.length]};display:inline-block;"></i>${esc(it.country.flag)} ${esc(it.country.nameZh)} (${it.metrics.overall})</span>`
              )
              .join('')}
          </div>
        </div>

        <div class="card">
          <strong style="font-size:14.5px;display:block;margin-bottom:10px;">📊 核心指标同屏横评</strong>
          <div class="cmp-table-wrap" style="border-width:1.5px;">
            <table class="cmp-table" style="min-width:340px;">
              <thead>
                <tr>
                  <th>指标</th>
                  ${items.map((it) => `<th>${esc(it.country.nameZh)} (${esc(it.country.code)})</th>`).join('')}
                </tr>
              </thead>
              <tbody>
                <tr>
                  <td>Arara 综合分</td>
                  ${items
                    .map(
                      (it) =>
                        `<td class="mono" style="font-weight:900;color:${it.metrics.overall === bestOverall ? '#166534' : '#0F172A'};">${it.metrics.overall} ${it.metrics.overall === bestOverall ? '👑' : ''}</td>`
                    )
                    .join('')}
                </tr>
                <tr>
                  <td>流动度 (VF+VOA+eTA)</td>
                  ${items
                    .map(
                      (it) =>
                        `<td class="mono" style="font-weight:900;color:${it.metrics.mobilityTotal === bestMob ? '#0369A1' : '#0F172A'};">${it.metrics.mobilityTotal}</td>`
                    )
                    .join('')}
                </tr>
                <tr>
                  <td>合法税制效率</td>
                  ${items.map((it) => `<td class="mono">${it.metrics.sub.tax} 分<div style="font-size:10.5px;color:#64748B;">${esc(it.country.tax.pitTop)}</div></td>`).join('')}
                </tr>
                <tr>
                  <td>赚钱速度</td>
                  ${items
                    .map(
                      (it) =>
                        `<td class="mono" style="font-weight:900;color:${it.metrics.sub.money === bestMoney ? '#166534' : '#0F172A'};">${it.metrics.sub.money} 分</td>`
                    )
                    .join('')}
                </tr>
                <tr>
                  <td>游民月均开销</td>
                  ${items.map((it) => `<td class="mono">$${it.country.economy.monthlyNomadUsd.toLocaleString()}</td>`).join('')}
                </tr>
                <tr>
                  <td>移居友好度</td>
                  ${items.map((it) => `<td class="mono">${it.country.livingAndMoney.immigrationEase} / 100</td>`).join('')}
                </tr>
                <tr>
                  <td>核心商/游城市</td>
                  ${items
                    .map(
                      (it) =>
                        `<td class="wrap-ok" style="font-size:11.5px;font-weight:800;">${esc(it.country.cities.business[0].name)}<br/><span style="color:#64748B;">${esc(it.country.cities.lifestyle[0].name)}</span></td>`
                    )
                    .join('')}
                </tr>
              </tbody>
            </table>
          </div>
        </div>
      </div>

      <div class="card">
        <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
          <div>
            <strong style="font-size:15.5px;">🧩 目的地签证差异矩阵（共显示 ${destList.length} 国）</strong>
            <div style="font-size:12px;font-weight:700;color:#64748B;">点击任意目的国行即可跳转到该国完整档案</div>
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
            <input
              type="search"
              id="compare-dest-search"
              value="${esc(state.compareFilter.search)}"
              placeholder="筛选目的国（如 美国 / 日本）"
              class="select-pill"
              style="width:180px;"
            />
            <select class="select-pill" id="compare-region-select" aria-label="按大洲筛选目的国">
              ${Object.entries(REGION_LABELS)
                .map(
                  ([k, lbl]) =>
                    `<option value="${k}" ${state.compareFilter.region === k ? 'selected' : ''}>${esc(lbl)}</option>`
                )
                .join('')}
            </select>
            <button class="chip ${state.compareFilter.diffOnly ? 'active' : ''}" data-toggle-compare-diff="1">
              ${state.compareFilter.diffOnly ? '✓ 仅看差异目的地' : '仅看差异目的地'}
            </button>
          </div>
        </div>

        <div class="cmp-table-wrap">
          <table class="cmp-table">
            <thead>
              <tr>
                <th>目的国家 / 地区</th>
                ${items
                  .map(
                    (it) =>
                      `<th><button style="font-weight:900;" data-open-country="${esc(it.country.code)}">${esc(it.country.nameZh)} (${esc(it.country.code)})</button></th>`
                  )
                  .join('')}
              </tr>
            </thead>
            <tbody>
              ${destList
                .map((dest) => {
                  return `
                    <tr>
                      <td>
                        <button style="font-weight:800;text-align:left;" data-open-country="${esc(dest.code)}">
                          ${esc(dest.flag)} ${esc(dest.nameZh)} <span style="font-size:11px;color:#94A3B8;">${esc(dest.code)}</span>
                        </button>
                      </td>
                      ${items
                        .map((it) => {
                          const st = state.visaMatrix[it.country.code]?.[dest.code] || 'VR';
                          const vm = VISA_META[st] || VISA_META.VR;
                          return `<td><span class="matrix-cell-pill status-${st}">${esc(vm.short)}</span></td>`;
                        })
                        .join('')}
                    </tr>
                  `;
                })
                .join('')}
            </tbody>
          </table>
        </div>
      </div>
    `
    }
  `;
}
