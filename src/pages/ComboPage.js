/**
 * Tab 3: 双/多籍叠加模拟器 (Combo Lab)
 * Exact set-union mobility overlay + newly unlocked destinations + tax residency switching delta
 */

import { esc, renderPassportBook } from '../components/PassportBook.js';
import { renderWorldMapSvg } from '../components/WorldMap.js';
import { computeComboOverlay, VISA_META } from '../engine/scoring.js';

const GOLDEN_COMBOS = [
  { label: '🇧🇷 巴西 + 🇵🇹 葡萄牙（南共市+欧盟）', base: 'BR', extras: ['PT'] },
  { label: '🇧🇷 巴西 + 🇦🇪 阿联酋（出海+零税）', base: 'BR', extras: ['AE'] },
  { label: '🇨🇳 中国 + 🇧🇷 巴西 + 🇵🇹 葡萄牙', base: 'CN', extras: ['BR', 'PT'] },
  { label: '🇨🇳 中国 + 🇵🇾 巴拉圭 + 🇦🇪 阿联酋', base: 'CN', extras: ['PY', 'AE'] },
  { label: '🇧🇷 巴西 + 🇪🇸 西班牙 + 🇺🇾 乌拉圭', base: 'BR', extras: ['ES', 'UY'] },
];

export function renderComboPage(state) {
  const { countries, countriesMap, visaMatrix, weights, meta } = state;
  const baseCode = countriesMap[state.comboBase] ? state.comboBase : 'BR';
  const extraCodes = (state.comboExtras || []).filter((c) => c !== baseCode && countriesMap[c]).slice(0, 2);

  const result = computeComboOverlay(baseCode, extraCodes, countriesMap, visaMatrix, weights, meta);
  const baseCountry = countriesMap[baseCode];
  const availableExtras = countries.filter((c) => c.code !== baseCode && !extraCodes.includes(c.code));

  const mapSvg = renderWorldMapSvg({
    focusCode: baseCode,
    countries,
    statusResolver: (destCode) => result.combinedRow[destCode]?.status || 'VR',
    title: `叠加组合（${result.allCodes.join(' + ')}）合并通达世界地图`,
  });

  return `
    <section class="hero-banner">
      <div class="hero-copy">
        <span class="hero-eyebrow">🧪 Combo Lab · 双/多籍叠加模拟器</span>
        <h1 class="hero-title">算清叠加第二本护照的真实边际增量</h1>
        <p class="hero-desc">
          通过集合并集精确计算「新增解锁国家」「签证升级项」以及切换合法税籍后的税制效率与赚钱速度跃升。
        </p>
        <div class="hero-actions">
          <button class="btn btn-primary btn-sm" data-save-current-combo="1">⭐ 存入我的身份档案</button>
          <button class="btn btn-blue btn-sm" data-poster-combo="1">🎨 生成叠加战报海报</button>
          <button class="btn btn-ghost btn-sm" data-copy-combo-link="1">🔗 复制叠加组合链接</button>
        </div>
      </div>
      <img class="hero-mascot" src="./src/assets/arara/parrot_wand.png" alt="Arara 魔杖组合鹦鹉" />
    </section>

    <div class="card" style="margin-bottom:14px;">
      <div class="combo-picker-grid" style="margin-bottom:12px;">
        <div class="card-soft">
          <label for="combo-base-select" style="display:block;font-size:12px;font-weight:900;color:#475569;margin-bottom:6px;">
            1. 选择你的主护照 / 基础身份（Base）
          </label>
          <select id="combo-base-select" class="select-pill" style="width:100%;background:#FFFFFF;">
            ${countries
              .map(
                (c) =>
                  `<option value="${esc(c.code)}" ${c.code === baseCode ? 'selected' : ''}>${esc(c.flag)} ${esc(c.nameZh)} (${esc(c.code)}) · 流动度 ${c.mobility.vf + c.mobility.voa + c.mobility.eta}</option>`
              )
              .join('')}
          </select>
          <div style="display:flex;align-items:center;gap:12px;margin-top:10px;">
            ${renderPassportBook(baseCountry, 'sm')}
            <div style="font-size:12.5px;font-weight:800;color:#334155;">
              <div>主护照综合分：<strong class="mono">${result.baseMetrics.overall}</strong></div>
              <div>基础流动度：<strong class="mono">${result.baseGlobalMob} / 198</strong></div>
              <div>基础税制效率：<strong class="mono">${result.baseMetrics.sub.tax} 分</strong></div>
            </div>
          </div>
        </div>

        <div class="card-soft">
          <div style="font-size:12px;font-weight:900;color:#475569;margin-bottom:6px;">
            2. 叠加第 2 / 第 3 本护照或长居身份（最多再加 2 个）
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:7px;margin-bottom:10px;">
            ${
              extraCodes.length
                ? extraCodes
                    .map((ec) => {
                      const c = countriesMap[ec];
                      return `
                      <span class="dock-pill" style="background:#EDF9E7;color:#166534;border:1.5px solid #BBF7D0;">
                        + ${esc(c.flag)} ${esc(c.nameZh)} (${esc(c.code)})
                        <button data-remove-combo-extra="${esc(ec)}" style="color:#166534;">×</button>
                      </span>
                    `;
                    })
                    .join('')
                : `<span class="pill pill-slate">暂未叠加第二身份，请从下方选择</span>`
            }
          </div>
          ${
            extraCodes.length < 2
              ? `
            <select id="combo-add-extra" class="select-pill" style="width:100%;background:#FFFFFF;">
              <option value="">+ 选择要叠加的护照 / 税籍国…</option>
              ${availableExtras
                .map(
                  (c) =>
                    `<option value="${esc(c.code)}">${esc(c.flag)} ${esc(c.nameZh)} (${esc(c.code)}) · 流动度 ${c.mobility.vf + c.mobility.voa + c.mobility.eta}</option>`
                )
                .join('')}
            </select>
          `
              : `<div class="pill pill-green">✓ 已选满 3 重身份组合（1 主 + 2 叠加）</div>`
          }
          <div class="filter-chip-row" style="margin-top:10px;">
            <span class="filter-label">黄金配方</span>
            ${GOLDEN_COMBOS.map(
              (g) =>
                `<button class="chip" data-apply-combo-preset="${g.base}|${g.extras.join(',')}">${esc(g.label)}</button>`
            ).join('')}
          </div>
        </div>
      </div>
    </div>

    <div class="combo-kpi-strip">
      <div class="combo-kpi">
        <div class="delta">${result.estimatedGlobalMob} <span style="font-size:14px;">(+${result.marginalGlobalGain})</span></div>
        <div class="lbl">叠加估算全球流动度</div>
      </div>
      <div class="combo-kpi">
        <div class="delta" style="color:#0369A1;">+${result.newlyUnlocked.length} <span style="font-size:13px;">核心国</span></div>
        <div class="lbl">48国矩阵新解锁目的地</div>
      </div>
      <div class="combo-kpi">
        <div class="delta" style="color:#B45309;">${result.comboSub.tax} <span style="font-size:14px;">(${result.taxDelta >= 0 ? '+' : ''}${result.taxDelta})</span></div>
        <div class="lbl">最优税籍切换效率</div>
      </div>
      <div class="combo-kpi">
        <div class="delta" style="color:#166534;">${result.comboOverall} <span style="font-size:14px;">${esc(result.comboTier.grade)}</span></div>
        <div class="lbl">组合 Arara 综合战力</div>
      </div>
    </div>

    ${mapSvg}

    <div class="two-col-grid" style="margin-bottom:14px;">
      <div class="card">
        <strong style="font-size:14.5px;display:block;margin-bottom:8px;">
          🔓 边际新解锁目的地（需签 → 免签/电子签，共 ${result.newlyUnlocked.length} 地）
        </strong>
        ${
          result.newlyUnlocked.length
            ? `
          <div class="dest-grid" style="margin-top:6px;">
            ${result.newlyUnlocked
              .map(
                (u) => `
                <div class="dest-chip" data-open-country="${esc(u.destCode)}" role="button" tabindex="0">
                  <span>${esc(u.flag)} ${esc(u.destName)}</span>
                  <span class="status-badge status-${u.to}">${esc(VISA_META[u.to].short)} · 靠${esc(u.via)}</span>
                </div>
              `
              )
              .join('')}
          </div>
        `
            : `<p style="font-size:13px;font-weight:700;color:#64748B;margin:6px 0 0;">当前叠加在 48 核心国中没有从「需签」翻绿的新增国，可尝试叠加美国、欧盟或亚洲强护照查看边际突破。</p>`
        }

        ${
          result.upgraded.length
            ? `
          <div style="margin-top:14px;padding-top:12px;border-top:1.5px solid #F1F5F9;">
            <strong style="font-size:13.5px;display:block;margin-bottom:8px;">⚡ 通行体验升级（电子签/落地签 → 直接免签，${result.upgraded.length} 地）</strong>
            <div class="dest-grid" style="margin-top:4px;">
              ${result.upgraded
                .map(
                  (u) => `
                  <div class="dest-chip" data-open-country="${esc(u.destCode)}">
                    <span>${esc(u.flag)} ${esc(u.destName)}</span>
                    <span class="status-badge status-VF">升免签 · ${esc(u.via)}</span>
                  </div>
                `
                )
                .join('')}
            </div>
          </div>
        `
            : ''
        }
      </div>

      <div class="card">
        <strong style="font-size:14.5px;display:block;margin-bottom:10px;">🧠 税籍切换与策略协同分析</strong>
        ${result.synergies
          .map(
            (s) => `
            <div class="synergy-card synergy-${s.tone}">
              <strong>${esc(s.tag)}：</strong>${esc(s.text)}
            </div>
          `
          )
          .join('')}

        <div class="card-soft" style="margin-top:10px;font-size:12.5px;font-weight:800;display:flex;flex-direction:column;gap:6px;">
          <div style="display:flex;justify-content:space-between;">
            <span>⚖️ 最优合规税籍锚点</span>
            <span style="color:#0369A1;">${esc(result.bestTaxHolder.country.flag)} ${esc(result.bestTaxHolder.country.nameZh)}（${result.bestTaxHolder.metrics.sub.tax} 分）</span>
          </div>
          <div style="display:flex;justify-content:space-between;">
            <span>💸 最强搞钱效率引擎</span>
            <span style="color:#166534;">${esc(result.bestMoneyHolder.country.flag)} ${esc(result.bestMoneyHolder.country.nameZh)}（${result.bestMoneyHolder.metrics.sub.money} 分）</span>
          </div>
          <div style="display:flex;justify-content:space-between;">
            <span>⏱️ 最快居留落地节点</span>
            <span style="color:#B45309;">${esc(result.fastestResidency.country.flag)} ${esc(result.fastestResidency.country.nameZh)}（约 ${result.fastestResidency.country.tax.residencySpeedMonths} 个月）</span>
          </div>
        </div>
      </div>
    </div>

    <div class="disclaimer-box">
      <strong>合规与测算说明：</strong>${esc(meta.disclaimers.tax)}
    </div>
  `;
}
