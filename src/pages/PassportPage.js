/**
 * Center 2: Passport Intelligence & 2–5 Passport Combination Optimizer + Welcoming/WOS
 * - 199-territory classification with strict VERIFIED (50 core) vs UNVERIFIED (149 skeleton) provenance
 * - Strict visa type taxonomy (VF / VOA / ETA / EVISA / VR / UNVERIFIED)
 * - 2–5 Passport Combination Optimizer: deduplication, joint coverage, step-by-step marginal gain,
 *   dual-citizenship & entry-obligation alerts
 */

import { esc } from '../components/PassportBook.js';
import { renderWorldMapSvg } from '../components/WorldMap.js';
import { renderWosTrendSvg } from '../components/RadarChart.js';
import { optimizePassportCombo } from '../services/passportService.js';
import { VISA_META, computeWelcomingBreakdown, getVisaStatus } from '../services/visaService.js';
import { REGION_LABELS, COVER_LABELS, ASSET_VER } from '../services/scoreService.js';

export function renderPassportPage(state) {
  const sub = state.passportSubtab || 'optimizer';

  return `
    <section class="hero-banner">
      <div class="hero-copy">
        <span class="hero-eyebrow">PASSPORT INTELLIGENCE · 199 TERRITORIES & 2–5 COMBO OPTIMIZER</span>
        <h1 class="hero-title">199 区域护照情报库 & 2–5 本护照联合优化器</h1>
        <p class="hero-desc">
          严格区分 6 类签证状态（VF / VOA / eTA / e-Visa / VR / UNVERIFIED），50 核心国提供双边矩阵与 2–5 本去重叠加分析，其余 149 区域诚实标为 <code>UNVERIFIED</code>。
        </p>
      </div>
      <div class="hero-mascot-wrap">
        <div class="mascot-medallion lg">
          <img src="./src/assets/arara/arara_world_hd.png?v=${ASSET_VER}" alt="Arara 环球护照" />
        </div>
      </div>
    </section>

    <nav class="subtab-bar" role="tablist">
      <button type="button" class="subtab-btn ${sub === 'optimizer' ? 'active' : ''}" data-passport-sub="optimizer">🧪 2–5 护照组合优化器</button>
      <button type="button" class="subtab-btn ${sub === 'atlas199' ? 'active' : ''}" data-passport-sub="atlas199">🛂 199 区域全索引</button>
      <button type="button" class="subtab-btn ${sub === 'welcoming' ? 'active' : ''}" data-passport-sub="welcoming">🌍 迎客榜与 WOS 趋势</button>
    </nav>

    ${sub === 'optimizer' ? renderOptimizerTab(state) : sub === 'atlas199' ? renderAtlas199Tab(state) : renderWelcomingTab(state)}
  `;
}

function renderOptimizerTab(state) {
  const { coreCountries, profilesMap, visaMatrix, citizenshipRules, weights, meta } = state;
  const codes = (state.comboCodes || ['CN', 'SG']).slice(0, 5);
  const res = optimizePassportCombo(codes, profilesMap, visaMatrix, citizenshipRules, weights, meta);
  const addable = coreCountries.filter((c) => !res.codes.includes(c.code));

  const mapSvg = !res.isEmpty
    ? renderWorldMapSvg({
        anchorCode: res.baseCode,
        selectedCode: state.drawerCountryCode,
        countries: coreCountries,
        statusResolver: (destCode) => res.combinedRow[destCode]?.status || 'UNVERIFIED',
        title: `联合护照集合（${res.codes.join(' + ')}）合并无边界覆盖图`,
        showIslandFallback: true,
      })
    : '';

  return `
    <div class="card" style="margin-bottom:14px;">
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
        <strong style="font-size:14.5px;">已选护照组合（支持 2–5 本自动去重 · 当前 ${res.codes.length}/5）</strong>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <button type="button" class="btn btn-primary btn-sm" data-save-current-combo="1">⭐ 保存组合</button>
          <button type="button" class="btn btn-blue btn-sm" data-poster-combo="1">🎨 导出组合海报</button>
          <button type="button" class="btn btn-ghost btn-sm" data-copy-combo-link="1">🔗 复制链接</button>
        </div>
      </div>

      <div style="display:flex;flex-wrap:wrap;gap:7px;align-items:center;margin-bottom:10px;">
        ${res.codes
          .map((code, idx) => {
            const c = profilesMap[code];
            return `
              <span class="dock-pill" style="${idx === 0 ? 'background:rgba(52,211,153,0.16);color:#34D399;' : ''}">
                ${idx === 0 ? '主本 ' : `+ #${idx + 1} `}${esc(c.nameZh)} (${esc(code)})
                ${res.codes.length > 1 ? `<button type="button" data-combo-remove="${esc(code)}" style="color:inherit;">×</button>` : ''}
              </span>
            `;
          })
          .join('')}
        ${
          res.codes.length < 5
            ? `
          <select id="combo-opt-add" class="select-pill" aria-label="添加护照到组合">
            <option value="">+ 添加第 ${res.codes.length + 1} 本护照…</option>
            ${addable
              .map((c) => `<option value="${esc(c.code)}">${esc(c.nameZh)} (${esc(c.code)}) · 流动度 ${c.mobility.vf + c.mobility.voa + c.mobility.eta}</option>`)
              .join('')}
          </select>
        `
            : `<span class="pill pill-green">已满 5 本上限</span>`
        }
      </div>

      <div class="filter-chip-row">
        <span class="filter-label">快捷配方</span>
        ${[
          ['CN,SG', '中国 + 新加坡'],
          ['CN,AE,PT', '中国 + 阿联酋 + 葡萄牙'],
          ['CN,HK,SG,GB', '中国 + 香港 + 新加坡 + 英国 (4本)'],
          ['BR,ES,US,JP,SG', '5 本顶级跨洲组合测试'],
        ]
          .map(([cs, lbl]) => `<button type="button" class="chip" data-combo-preset="${cs}">${lbl}</button>`)
          .join('')}
      </div>
    </div>

    ${
      res.isEmpty
        ? `<div class="card">请至少选择 1 本核验库护照开始优化。</div>`
        : `
      <div class="combo-kpi-strip">
        <div class="combo-kpi">
          <div class="delta">${res.estimatedGlobalMob} <span style="font-size:13px;">(+${res.marginalGlobalGain})</span></div>
          <div class="lbl">联合估算覆盖 <span class="prov-badge prov-${res.globalEstimateStatus}">${res.globalEstimateStatus}</span></div>
        </div>
        <div class="combo-kpi">
          <div class="delta" style="color:#38BDF8;">${res.comboCoreAccess} / 49 <span style="font-size:13px;">(+${res.coreDelta})</span></div>
          <div class="lbl">50核心精确联合覆盖</div>
        </div>
        <div class="combo-kpi">
          <div class="delta" style="color:#FBBF24;">${res.comboSub.tax} <span style="font-size:13px;">(${res.taxDelta >= 0 ? '+' : ''}${res.taxDelta})</span></div>
          <div class="lbl">最优合法税制友好</div>
        </div>
        <div class="combo-kpi">
          <div class="delta">${res.comboOverall} <span style="font-size:13px;">${esc(res.comboTier.grade)}</span></div>
          <div class="lbl">组合 WOS 综合分</div>
        </div>
      </div>

      ${mapSvg}

      <div class="two-col-grid" style="margin-bottom:14px;">
        <div class="card">
          <strong style="font-size:14px;display:block;margin-bottom:8px;">📊 逐本边际价值拆解（50 核心精确矩阵）</strong>
          <div class="cmp-table-wrap">
            <table class="cmp-table" style="min-width:340px;">
              <thead><tr><th>顺位</th><th>护照</th><th>边际新增</th><th>累计覆盖</th></tr></thead>
              <tbody>
                ${res.marginalSteps
                  .map(
                    (s, i) => `
                    <tr>
                      <td class="mono">${i === 0 ? '主本' : `+${i}`}</td>
                      <td>${esc(s.nameZh)} (${esc(s.code)})</td>
                      <td class="mono" style="color:${s.marginalCoreNew > 0 ? '#34D399' : '#94A3B8'};font-weight:800;">+${s.marginalCoreNew} 国</td>
                      <td class="mono">${s.cumulativeCore} / 49</td>
                    </tr>
                  `
                  )
                  .join('')}
              </tbody>
            </table>
          </div>
          <div style="margin-top:10px;">
            <strong style="font-size:13px;">🔓 新增解锁目的地 (${res.newlyUnlocked.length})</strong>
            <div class="dest-grid">
              ${
                res.newlyUnlocked.length
                  ? res.newlyUnlocked
                      .map(
                        (u) => `
                        <div class="dest-chip" data-open-drawer="${esc(u.destCode)}">
                          <span>${esc(u.destName)}</span>
                          <span class="status-badge status-${u.to}">${esc(VISA_META[u.to].short)} · ${esc(u.via)}</span>
                        </div>
                      `
                      )
                      .join('')
                  : `<div style="font-size:12px;color:#94A3B8;">当前组合在 50 核心库中无新增翻绿项。</div>`
              }
            </div>
          </div>
        </div>

        <div class="card">
          <strong style="font-size:14px;display:block;margin-bottom:8px;">⚠️ 双重国籍与法定入境证件义务提示</strong>
          ${
            res.warnings.length
              ? res.warnings
                  .map(
                    (w) => `
                    <div class="synergy-card ${w.severity === 'AMBER' ? 'synergy-amber' : 'synergy-blue'}">
                      <strong>${esc(w.title)}：</strong>${esc(w.text)}
                    </div>
                  `
                  )
                  .join('')
              : `<div class="synergy-card synergy-green">所选护照暂无特殊单一国籍冲突警示，行前仍须核对各国最新国籍法与入境证件要求。</div>`
          }
          <div class="disclaimer-box" style="margin-top:10px;">
            <strong>合规声明：</strong>组合模拟仅作数学并集分析，不构成双重国籍合规建议；不承认双籍国家请以「原护照 + 合规长居/永居卡」实操评估。
          </div>
        </div>
      </div>
    `
    }
  `;
}

function renderAtlas199Tab(state) {
  const f = state.atlasFilter || { search: '', region: 'all', cover: 'all', status: 'all' };
  const q = (f.search || '').trim().toLowerCase();
  const filtered = state.countriesIndex.filter((item) => {
    if (f.region !== 'all' && item.region !== f.region) return false;
    if (f.cover !== 'all' && item.coverColor !== f.cover) return false;
    if (f.status === 'VERIFIED' && item.dataStatus !== 'VERIFIED') return false;
    if (f.status === 'UNVERIFIED' && item.dataStatus === 'VERIFIED') return false;
    if (q && !`${item.code} ${item.iso3} ${item.nameZh} ${item.nameEn}`.toLowerCase().includes(q)) return false;
    return true;
  });

  const verifiedCount = state.countriesIndex.filter((x) => x.dataStatus === 'VERIFIED').length;
  const unverifiedCount = state.countriesIndex.length - verifiedCount;

  return `
    <div class="card" style="margin-bottom:14px;">
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
        <strong style="font-size:15px;">🌐 全球 199 区域护照总索引（真实 provenance 拆离，绝不伪造数据）</strong>
        <div style="display:flex;gap:6px;flex-wrap:wrap;">
          <span class="prov-badge prov-VERIFIED">VERIFIED 核心库：${verifiedCount}</span>
          <span class="prov-badge prov-UNVERIFIED">UNVERIFIED 索引骨架：${unverifiedCount}</span>
        </div>
      </div>

      <div class="filter-top-row" style="margin-bottom:10px;">
        <div class="search-box">
          <span>🔍</span>
          <input type="search" id="atlas199-search" value="${esc(f.search)}" placeholder="检索全部 199 国/地区（中文、英文、ISO2/ISO3 如 CHN / BRA / MDV / NOR）…" />
        </div>
        <select id="atlas199-region" class="select-pill">
          ${Object.entries(REGION_LABELS).map(([k, lbl]) => `<option value="${k}" ${f.region === k ? 'selected' : ''}>${esc(lbl)}</option>`).join('')}
        </select>
        <select id="atlas199-cover" class="select-pill">
          ${Object.entries(COVER_LABELS).map(([k, lbl]) => `<option value="${k}" ${f.cover === k ? 'selected' : ''}>${esc(lbl)}</option>`).join('')}
        </select>
      </div>

      <div class="filter-chip-row" style="margin-bottom:12px;">
        <button type="button" class="chip ${f.status === 'all' ? 'active' : ''}" data-atlas-status="all">全部 (${state.countriesIndex.length})</button>
        <button type="button" class="chip ${f.status === 'VERIFIED' ? 'active' : ''}" data-atlas-status="VERIFIED">仅已核实完整档案 (${verifiedCount})</button>
        <button type="button" class="chip ${f.status === 'UNVERIFIED' ? 'active' : ''}" data-atlas-status="UNVERIFIED">仅待核实骨架 (${unverifiedCount})</button>
      </div>

      <div style="font-size:11.5px;color:#94A3B8;margin-bottom:10px;">
        严格 6 类签证定义：<span class="status-badge status-VF">VF 免签</span> <span class="status-badge status-VOA">VOA 落地签</span> <span class="status-badge status-ETA">eTA 电子授权</span> <span class="status-badge status-EVISA">e-Visa 电子签</span> <span class="status-badge status-VR">VR 使馆签</span> <span class="status-badge status-UNVERIFIED">UNVERIFIED 待核实</span>
      </div>

      <div class="cmp-table-wrap" style="max-height:520px;overflow-y:auto;">
        <table class="cmp-table">
          <thead>
            <tr>
              <th>代码 (ISO2/3)</th>
              <th>国家 / 地区</th>
              <th>大洲</th>
              <th>封面色</th>
              <th>流动度</th>
              <th>数据状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            ${filtered
              .map(
                (item) => `
                <tr>
                  <td class="mono">${esc(item.code)} / ${esc(item.iso3)}</td>
                  <td style="text-align:left;"><strong>${esc(item.nameZh)}</strong> <span style="font-size:11px;color:#64748B;">${esc(item.nameEn)}</span></td>
                  <td>${esc(REGION_LABELS[item.region] || item.region)}</td>
                  <td><i class="color-swatch swatch-${esc(item.coverColor)}"></i></td>
                  <td class="mono">${item.mobilityTotal !== null ? `${item.mobilityTotal} / 198` : '—'}</td>
                  <td><span class="prov-badge prov-${esc(item.dataStatus)}">${esc(item.dataStatus)}</span></td>
                  <td>
                    ${
                      item.hasFullProfile
                        ? `<button type="button" class="btn btn-blue btn-sm" data-open-drawer="${esc(item.code)}">详情抽屉</button>`
                        : `<span style="font-size:11px;color:#64748B;">待官方录入</span>`
                    }
                  </td>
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

function renderWelcomingTab(state) {
  const { ranked, coreCountries, profilesMap, visaMatrix, meta } = state;
  const focusCode = profilesMap[state.welcomingFocusCode] ? state.welcomingFocusCode : 'CN';
  const focusCountry = profilesMap[focusCode];
  const breakdown = computeWelcomingBreakdown(focusCode, coreCountries, visaMatrix);
  const trend = meta.worldOpennessTrend;
  const latest = trend[trend.length - 1];

  const mapSvg = renderWorldMapSvg({
    anchorCode: focusCode,
    selectedCode: state.drawerCountryCode || focusCode,
    countries: coreCountries,
    statusResolver: (orig) => getVisaStatus(orig, focusCode, visaMatrix),
    title: `反向迎客地图：哪些国家公民可便捷入境 ${focusCountry.nameZh} (${focusCode})？`,
    showIslandFallback: true,
  });

  const sorted = [...ranked].sort((a, b) => (b.metrics.welcomingGlobal || 0) - (a.metrics.welcomingGlobal || 0));

  return `
    <div class="two-col-grid" style="margin-bottom:14px;">
      <div class="card">
        <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px;">
          <strong style="font-size:14.5px;">📈 2018–2026 全球开放指数 (WOS)</strong>
          <span class="prov-badge prov-SECONDARY">WOS ${latest.wos.toLocaleString()}</span>
        </div>
        ${renderWosTrendSvg(trend)}
      </div>
      <div class="card">
        <strong style="font-size:14.5px;display:block;margin-bottom:8px;">🎯 当前反向迎客透视：${esc(focusCountry.nameZh)}</strong>
        <div class="visa-kpi-grid" style="grid-template-columns:repeat(2,1fr);">
          <div class="visa-kpi vf"><strong>${breakdown.groups.VF.length}</strong><span>50核免签入境</span></div>
          <div class="visa-kpi voa"><strong>${breakdown.groups.VOA.length}</strong><span>落地签入境</span></div>
          <div class="visa-kpi eta"><strong>${breakdown.groups.ETA.length + breakdown.groups.EVISA.length}</strong><span>eTA/电子签</span></div>
          <div class="visa-kpi vr"><strong>${breakdown.groups.VR.length}</strong><span>需提前签</span></div>
        </div>
        <div class="filter-chip-row">
          <button type="button" class="chip" data-welcome-focus="MV">马尔代夫 (198)</button>
          <button type="button" class="chip" data-welcome-focus="SC">塞舌尔 (198)</button>
          <button type="button" class="chip" data-welcome-focus="SG">新加坡 (162)</button>
          <button type="button" class="chip" data-welcome-focus="CN">中国大陆 (92)</button>
        </div>
      </div>
    </div>
    ${mapSvg}
    <div class="card">
      <strong style="font-size:14.5px;display:block;margin-bottom:10px;">🏆 50 核心国迎客开放度排行（点击切换上方反向地图）</strong>
      <div style="max-height:360px;overflow-y:auto;">
        ${sorted
          .map(
            ({ country, metrics }) => `
            <div class="fx-row" style="margin-bottom:6px;cursor:pointer;${country.code === focusCode ? 'border:1px solid #38BDF8;' : ''}" data-welcome-focus="${esc(country.code)}">
              <span><strong class="mono" style="color:#FBBF24;margin-right:8px;">#${metrics.welcomingRank}</strong>${esc(country.nameZh)} (${esc(country.code)})</span>
              <span class="mono" style="color:#34D399;">${metrics.welcomingGlobal} / 198</span>
            </div>
          `
          )
          .join('')}
      </div>
    </div>
  `;
}
