/**
 * Tab 3: 双/多籍叠加模拟器 (Combo Lab v2.0)
 * Uses Borderless WorldMap, HD cartoon art, and opens slide-over Country Drawer with zero reload.
 */

import { esc, renderPassportBook } from '../components/PassportBook.js';
import { renderWorldMapSvg } from '../components/WorldMap.js';
import { computeComboOverlay, VISA_META, ASSET_VER } from '../engine/scoring.js';

const GOLDEN_COMBOS = [
  { label: '🇨🇳 中国 + 🇸🇬 新加坡（免签+低税）', base: 'CN', extras: ['SG'] },
  { label: '🇨🇳 中国 + 🇦🇪 阿联酋（出海+零个税）', base: 'CN', extras: ['AE'] },
  { label: '🇨🇳 中国 + 🇭🇰 香港 + 🇲🇾 马来（华语圈）', base: 'CN', extras: ['HK', 'MY'] },
  { label: '🇨🇳 中国 + 🇯🇵 日本 + 🇵🇹 葡萄牙', base: 'CN', extras: ['JP', 'PT'] },
  { label: '🇧🇷 巴西 + 🇪🇸 西班牙（跨大西洋双栖）', base: 'BR', extras: ['ES'] },
];

export function renderComboPage(state) {
  const { countries, countriesMap, visaMatrix, weights, meta } = state;
  const baseCode = countriesMap[state.comboBase] ? state.comboBase : 'CN';
  const extraCodes = (state.comboExtras || []).filter((c) => c !== baseCode && countriesMap[c]).slice(0, 2);

  const result = computeComboOverlay(baseCode, extraCodes, countriesMap, visaMatrix, weights, meta);
  const baseCountry = countriesMap[baseCode];
  const availableExtras = countries.filter((c) => c.code !== baseCode && !extraCodes.includes(c.code));

  const mapSvg = renderWorldMapSvg({
    anchorCode: baseCode,
    selectedCode: state.drawerCountryCode,
    countries,
    statusResolver: (destCode) => result.combinedRow[destCode]?.status || 'VR',
    title: `叠加组合（${result.allCodes.join(' + ')}）合并无边界色块地图`,
    showIslandFallback: true,
  });

  return `
    <section class="hero-banner">
      <div class="hero-copy">
        <span class="hero-eyebrow">🧪 Combo Lab · 双/多籍叠加模拟器</span>
        <h1 class="hero-title">算清叠加第二身份的真实边际增量</h1>
        <p class="hero-desc">
          精确计算集合并集后的新增解锁目的地、通行体验升级与合法税务筹划跃升（默认以中国 CN 为主护照起算）。
        </p>
        <div class="hero-actions">
          <button type="button" class="btn btn-primary btn-sm" data-save-current-combo="1">⭐ 存入身份档案</button>
          <button type="button" class="btn btn-blue btn-sm" data-poster-combo="1">🎨 生成叠加战报海报</button>
          <button type="button" class="btn btn-ghost btn-sm" data-copy-combo-link="1">🔗 复制叠加链接</button>
        </div>
      </div>
      <img class="hero-mascot" src="./src/assets/arara/arara_navigator_hd.png?v=${ASSET_VER}" alt="Arara 护照叠加领航员" />
    </section>

    <div class="card" style="margin-bottom:14px;">
      <div class="combo-picker-grid" style="margin-bottom:8px;">
        <div class="card-soft">
          <label for="combo-base-select" style="display:block;font-size:12px;font-weight:900;color:#475569;margin-bottom:6px;">
            1. 选择基础主护照（Base）
          </label>
          <select id="combo-base-select" class="select-pill" style="width:100%;background:#FFFFFF;">
            ${countries
              .map(
                (c) =>
                  `<option value="${esc(c.code)}" ${c.code === baseCode ? 'selected' : ''}>${esc(c.nameZh)} (${esc(c.code)}) · 流动度 ${c.mobility.vf + c.mobility.voa + c.mobility.eta}</option>`
              )
              .join('')}
          </select>
          <div style="display:flex;align-items:center;gap:12px;margin-top:10px;">
            ${renderPassportBook(baseCountry, 'sm')}
            <div style="font-size:12.5px;font-weight:800;color:#334155;">
              <div>主护照综合分：<strong class="mono">${result.baseMetrics.overall}</strong></div>
              <div>基础流动度：<strong class="mono">${result.baseGlobalMob} / 198</strong></div>
              <div>属地税制友好：<strong class="mono">${result.baseMetrics.sub.tax} 分</strong></div>
            </div>
          </div>
        </div>

        <div class="card-soft">
          <div style="font-size:12px;font-weight:900;color:#475569;margin-bottom:6px;">
            2. 叠加第 2 / 第 3 本护照或居留身份（最多再选 2 个）
          </div>
          <div style="display:flex;flex-wrap:wrap;gap:7px;margin-bottom:10px;">
            ${
              extraCodes.length
                ? extraCodes
                    .map((ec) => {
                      const c = countriesMap[ec];
                      return `
                      <span class="dock-pill" style="background:#EDF9E7;color:#166534;border:1.5px solid #BBF7D0;">
                        + ${esc(c.nameZh)} (${esc(c.code)})
                        <button type="button" data-remove-combo-extra="${esc(ec)}" style="color:#166534;">×</button>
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
                    `<option value="${esc(c.code)}">${esc(c.nameZh)} (${esc(c.code)}) · 流动度 ${c.mobility.vf + c.mobility.voa + c.mobility.eta}</option>`
                )
                .join('')}
            </select>
          `
              : `<div class="pill pill-green">✓ 已选满 3 重身份组合</div>`
          }
          <div class="filter-chip-row" style="margin-top:10px;">
            <span class="filter-label">参考组合</span>
            ${GOLDEN_COMBOS.map(
              (g) =>
                `<button type="button" class="chip" data-apply-combo-preset="${g.base}|${g.extras.join(',')}">${esc(g.label)}</button>`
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
        <div class="lbl">50国矩阵新解锁目的地</div>
      </div>
      <div class="combo-kpi">
        <div class="delta" style="color:#B45309;">${result.comboSub.tax} <span style="font-size:14px;">(${result.taxDelta >= 0 ? '+' : ''}${result.taxDelta})</span></div>
        <div class="lbl">最优合法税务筹划友好度</div>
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
                <div class="dest-chip" data-open-drawer="${esc(u.destCode)}" role="button" tabindex="0">
                  <span>${esc(u.destName)}</span>
                  <span class="status-badge status-${u.to}">${esc(VISA_META[u.to].short)} · 靠${esc(u.via)}</span>
                </div>
              `
              )
              .join('')}
          </div>
        `
            : `<p style="font-size:13px;font-weight:700;color:#64748B;margin:6px 0 0;">当前组合暂无从「需签」翻绿的新增国，可尝试叠加欧盟、新加坡或阿联酋等高通达护照。</p>`
        }
      </div>

      <div class="card">
        <strong style="font-size:14.5px;display:block;margin-bottom:10px;">🧠 合法税务筹划与协同分析</strong>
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
            <span>⚖️ 属地税制最友好锚点</span>
            <span style="color:#0369A1;">${esc(result.bestTaxHolder.country.nameZh)}（${result.bestTaxHolder.metrics.sub.tax} 分）</span>
          </div>
          <div style="display:flex;justify-content:space-between;">
            <span>💸 最强搞钱效率引擎</span>
            <span style="color:#166534;">${esc(result.bestMoneyHolder.country.nameZh)}（${result.bestMoneyHolder.metrics.sub.money} 分）</span>
          </div>
          <div style="display:flex;justify-content:space-between;">
            <span>⏱️ 最快居留落地参考</span>
            <span style="color:#B45309;">${esc(result.fastestResidency.country.nameZh)}（约 ${result.fastestResidency.country.tax.residencySpeedMonths} 个月）</span>
          </div>
        </div>
      </div>
    </div>

    <div class="disclaimer-box">
      <strong>合规与测算声明：</strong>${esc(meta.disclaimers.tax)}
    </div>
  `;
}
