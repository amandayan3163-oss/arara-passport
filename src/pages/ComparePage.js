/**
 * Tab 2: 对比矩阵与四维打分台 (Compare Matrix v2.0 — Section 6 Full Compliance)
 * - Default Slot 1 locked to CN (China); Slot 2 & Slot 3 default EMPTY ("+ 添加国家"), max 3 countries!
 * - Zero BR/PT default residue!
 * - Every column header has "设为换算目标" wired to the sticky top FX bar
 * - 首屏锁定四行对比: ① 汇率比较 (+sparkline) ② 物价水平 ③ 幸福指数 ④ 气候比较 (+12月迷你柱图)
 * - Immediate 4-Dimension Equal-Weight 100-Point Scoring (25 x 4 = 100, China = 18+21+16+16 = 71/100)
 */

import { esc } from '../components/PassportBook.js';
import { VISA_META, REGION_LABELS, ASSET_VER } from '../engine/scoring.js';
import { convertAmount, formatFxRate } from '../services/fx.js';

function renderFxSparklineSvg(points, isUp) {
  if (!Array.isArray(points) || points.length < 2) return '';
  const w = 156;
  const h = 42;
  const min = Math.min(...points) - 0.5;
  const max = Math.max(...points) + 0.5;
  const span = Math.max(0.5, max - min);
  const coords = points
    .map((v, i) => {
      const x = 6 + (i / (points.length - 1)) * (w - 12);
      const y = h - 6 - ((v - min) / span) * (h - 12);
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');
  const stroke = isUp ? '#46A302' : '#0369A1';
  return `
    <svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="display:block;margin-top:6px;" aria-label="汇率近半年参考走势">
      <rect x="0" y="0" width="${w}" height="${h}" rx="8" fill="#F8FAFC" />
      <polyline points="${coords}" fill="none" stroke="${stroke}" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  `;
}

function renderClimate12MonthSvg(temps, rains) {
  if (!Array.isArray(temps) || temps.length !== 12) return '';
  const w = 188;
  const h = 68;
  const maxRain = Math.max(120, ...(rains || [100]));
  const minT = Math.min(-5, ...temps);
  const maxT = Math.max(35, ...temps);
  const spanT = Math.max(10, maxT - minT);

  const bars = temps
    .map((_, i) => {
      const x = 8 + i * 14.5;
      const rh = Math.max(3, ((rains?.[i] || 30) / maxRain) * 34);
      const isDec = i === 11;
      return `
        <rect x="${x.toFixed(1)}" y="${(52 - rh).toFixed(1)}" width="9" height="${rh.toFixed(1)}" rx="3" fill="${isDec ? '#FF9600' : '#BAE6FD'}" />
        <text x="${(x + 4.5).toFixed(1)}" y="64" text-anchor="middle" font-size="7.5" font-weight="800" fill="${isDec ? '#B45309' : '#64748B'}">${i + 1}</text>
      `;
    })
    .join('');

  const tempLine = temps
    .map((t, i) => {
      const x = 12.5 + i * 14.5;
      const y = 46 - ((t - minT) / spanT) * 36;
      return `${x.toFixed(1)},${y.toFixed(1)}`;
    })
    .join(' ');

  return `
    <svg viewBox="0 0 ${w} ${h}" width="${w}" height="${h}" style="display:block;margin-top:6px;" aria-label="12个月气温与降水分布">
      <rect x="0" y="0" width="${w}" height="${h}" rx="8" fill="#F8FAFC" />
      ${bars}
      <polyline points="${tempLine}" fill="none" stroke="#58CC02" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" />
    </svg>
  `;
}

export function renderComparePage(state) {
  const { countries, rankedMap, fx, fxBase, visaMatrix } = state;
  const codes = state.compareCodes.filter((c) => rankedMap[c]).slice(0, 3);
  if (!codes.length && rankedMap.CN) codes.push('CN');
  const items = codes.map((c) => rankedMap[c]);
  const addable = countries.filter((c) => !codes.includes(c.code));
  const baseCur = fxBase || 'CNY';

  // Render 3 fixed slots (Slot 1 locked CN if CN is first, Slots 2 & 3 empty "+ 添加国家" when unset)
  const slotsHtml = [0, 1, 2]
    .map((slotIdx) => {
      const entry = items[slotIdx];
      if (!entry) {
        return `
          <div class="cmp-slot-card empty stagger-in" style="--stagger:${slotIdx * 40}ms;">
            <div style="font-size:13px;font-weight:900;color:#64748B;">对比槽位 ${slotIdx + 1}（空闲）</div>
            <select class="select-pill" data-compare-slot-add="${slotIdx}" aria-label="添加第 ${slotIdx + 1} 个对比国家" style="width:100%;background:#FFFFFF;">
              <option value="">+ 添加国家（最多 3 国同屏）…</option>
              ${addable
                .map(
                  (c) =>
                    `<option value="${esc(c.code)}">${esc(c.nameZh)} (${esc(c.code)}) · 4维 ${rankedMap[c.code]?.metrics.compare4D.total}分</option>`
                )
                .join('')}
            </select>
            <div style="font-size:11px;font-weight:700;color:#94A3B8;">选择后即时横向对比汇率、物价、幸福与气候</div>
          </div>
        `;
      }

      const { country, metrics } = entry;
      const isLockedSlot = slotIdx === 0 && country.code === 'CN';
      return `
        <div class="cmp-slot-card ${isLockedSlot ? 'locked' : ''} stagger-in" style="--stagger:${slotIdx * 40}ms;">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;">
            <span class="pill ${isLockedSlot ? 'pill-green' : 'pill-blue'}" style="font-size:11px;">
              ${isLockedSlot ? '🔒 槽位 1 · 默认基准' : `槽位 ${slotIdx + 1}`}
            </span>
            ${
              isLockedSlot
                ? `<span class="pill pill-slate mono" style="font-size:10.5px;">4维基准 71分</span>`
                : `<button type="button" class="close-x" style="width:26px;height:26px;font-size:14px;" data-remove-compare="${esc(country.code)}" title="移出槽位">×</button>`
            }
          </div>

          <div style="display:flex;align-items:center;gap:10px;cursor:pointer;" data-open-drawer="${esc(country.code)}">
            <span class="iso-mini-badge" style="background:${esc(country.coverHex)};height:30px;min-width:36px;font-size:12px;">${esc(country.code)}</span>
            <div style="min-width:0;flex:1;">
              <div style="font-size:16.5px;font-weight:900;color:#0F172A;">${esc(country.nameZh)}</div>
              <div style="font-size:11.5px;font-weight:700;color:#64748B;">${esc(country.economy.currency)} · 流动度 ${metrics.mobilityTotal}</div>
            </div>
            <div style="text-align:right;">
              <div class="mono" style="font-size:20px;font-weight:900;color:#46A302;">${metrics.compare4D.total}</div>
              <div style="font-size:10px;font-weight:800;color:#64748B;">四维总分</div>
            </div>
          </div>

          <div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:auto;">
            <button type="button" class="btn btn-amber btn-sm" style="flex:1;" data-set-fx-target="${esc(country.economy.currency)}">
              💱 设为换算目标 (${esc(country.economy.currency)})
            </button>
            <button type="button" class="btn btn-ghost btn-sm" data-open-drawer="${esc(country.code)}">详情</button>
          </div>
        </div>
      `;
    })
    .join('');

  // Locked 4-Row Comparison Body
  const rowFx = items
    .map(({ country, metrics }) => {
      const cur = country.economy.currency;
      const rateVsBase = convertAmount(1, baseCur, cur, fx.rates);
      const revRate = convertAmount(1, cur, baseCur, fx.rates);
      const f = metrics.compare4D.raw.fx;
      const est = metrics.compare4D.estimatedFlags.fx ? '<span class="pill pill-slate" style="font-size:10px;">估算/待补充</span>' : '';
      return `
        <td>
          <div class="mono" style="font-size:14.5px;font-weight:900;color:#0369A1;">
            1 ${esc(baseCur)} = ${formatFxRate(rateVsBase)} ${esc(cur)}
          </div>
          <div class="mono" style="font-size:11px;font-weight:700;color:#64748B;margin-top:2px;">
            1 ${esc(cur)} = ${formatFxRate(revRate)} ${esc(baseCur)}
          </div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:6px;">
            <span class="pill ${f.change30dPct >= 0 ? 'pill-green' : 'pill-amber'} mono" style="font-size:10.5px;">近30日 ${f.change30dPct >= 0 ? '+' : ''}${f.change30dPct}%</span>
            <span class="pill ${f.changeYtdPct >= 0 ? 'pill-blue' : 'pill-slate'} mono" style="font-size:10.5px;">年内 ${f.changeYtdPct >= 0 ? '+' : ''}${f.changeYtdPct}%</span>
            ${est}
          </div>
          <p style="margin:6px 0 0;font-size:11.5px;font-weight:700;color:#475569;line-height:1.45;">${esc(f.purchasingTip)}</p>
          <details class="mini-chart-details">
            <summary>▾ 展开走势迷你图</summary>
            ${renderFxSparklineSvg(f.sparkline, f.changeYtdPct >= 0)}
          </details>
        </td>
      `;
    })
    .join('');

  const rowCost = items
    .map(({ country, metrics }) => {
      const c = metrics.compare4D.raw.cost;
      const est = metrics.compare4D.estimatedFlags.cost ? '<span class="pill pill-slate" style="font-size:10px;">估算/待补充</span>' : '';
      return `
        <td>
          <div style="display:flex;align-items:center;gap:6px;flex-wrap:wrap;">
            <strong class="mono" style="font-size:16px;color:#0F172A;">CPI ${country.economy.cpiIndex}</strong>
            <span class="pill ${country.economy.cpiIndex <= 45 ? 'pill-green' : country.economy.cpiIndex <= 70 ? 'pill-blue' : 'pill-amber'}" style="font-size:10.5px;">${esc(c.basketTag)}</span>
            ${est}
          </div>
          <div style="font-size:11px;font-weight:800;color:#64748B;margin-top:3px;">统计年份：${esc(c.statYear)}（纽约=100）</div>
          <p style="margin:6px 0 0;font-size:11.5px;font-weight:700;color:#334155;line-height:1.45;">${esc(c.localNote)}</p>
          <p style="margin:4px 0 0;font-size:11.5px;font-weight:700;color:#0369A1;line-height:1.45;">${esc(c.remoteNote)}</p>
        </td>
      `;
    })
    .join('');

  const rowHappy = items
    .map(({ metrics }) => {
      const h = metrics.compare4D.raw.happiness;
      const est = metrics.compare4D.estimatedFlags.happiness ? '<span class="pill pill-amber" style="font-size:10px;">估算/参考</span>' : '';
      return `
        <td>
          <div style="display:flex;align-items:center;gap:7px;flex-wrap:wrap;">
            <strong class="mono" style="font-size:18px;color:#B45309;">${Number(h.whrScore).toFixed(2)}</strong>
            <span style="font-size:11px;font-weight:800;color:#64748B;">/ 10</span>
            ${est}
          </div>
          <div style="margin-top:5px;display:flex;gap:5px;flex-wrap:wrap;">
            <span class="pill pill-gold" style="font-size:11px;">${esc(h.rankRange)}</span>
            <span class="pill pill-slate" style="font-size:10.5px;">WHR ${esc(h.statYear)}</span>
          </div>
        </td>
      `;
    })
    .join('');

  const rowClimate = items
    .map(({ metrics }) => {
      const cl = metrics.compare4D.raw.climate;
      return `
        <td>
          <div style="font-size:13px;font-weight:900;color:#0F172A;">${esc(cl.type)}</div>
          <div style="display:flex;gap:5px;flex-wrap:wrap;margin-top:5px;">
            <span class="pill pill-blue mono" style="font-size:10.5px;">${cl.coldestC}°C ~ ${cl.hottestC}°C</span>
            <span class="pill pill-green" style="font-size:10.5px;">${esc(cl.humidityTag)}</span>
          </div>
          <p style="margin:6px 0 0;font-size:11.5px;font-weight:800;color:#92400E;background:#FFFBEB;padding:5px 8px;border-radius:9px;line-height:1.45;">
            🗓️ ${esc(cl.decTip)}
          </p>
          <details class="mini-chart-details">
            <summary>▾ 展开 12 个月气温/降水迷你图</summary>
            ${renderClimate12MonthSvg(cl.monthlyTempC, cl.monthlyRainMm)}
          </details>
        </td>
      `;
    })
    .join('');

  // 4-Dimension 100-Point Equal-Weight Scorecards (25 x 4 = 100)
  const score4DCardsHtml = items
    .map(({ country, metrics }) => {
      const s = metrics.compare4D;
      const dims = [
        { label: '汇率表现', val: s.fx, color: '#1CB0F6' },
        { label: '物价水平', val: s.cost, color: '#58CC02' },
        { label: '幸福指数', val: s.happiness, color: '#FFC800' },
        { label: '气候体感', val: s.climate, color: '#FF9600' },
      ];
      return `
        <div class="score4d-card">
          <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px;">
            <div>
              <div style="font-size:15.5px;font-weight:900;">${esc(country.nameZh)} (${esc(country.code)})</div>
              <div style="font-size:11px;font-weight:800;color:#64748B;">四项等权（各 25 分 · 满分 100）</div>
            </div>
            <div style="text-align:right;">
              <div class="score4d-total">${s.total}<span style="font-size:13px;color:#64748B;">/100</span></div>
            </div>
          </div>
          ${dims
            .map(
              (d) => `
              <div class="score4d-bar-row">
                <span style="width:58px;color:#334155;">${d.label}</span>
                <div class="score4d-bar-track">
                  <div class="score4d-bar-fill" style="width:${(d.val / 25) * 100}%;background:${d.color};"></div>
                </div>
                <span class="mono" style="width:42px;text-align:right;color:#0F172A;">${d.val}/25</span>
              </div>
            `
            )
            .join('')}
        </div>
      `;
    })
    .join('');

  // Visa Destination Matrix (below 4D scoring)
  const mq = (state.compareFilter.search || '').trim().toLowerCase();
  const destList = countries.filter((dest) => {
    if (state.compareFilter.region !== 'all' && dest.region !== state.compareFilter.region) return false;
    if (mq && !`${dest.nameZh} ${dest.nameEn} ${dest.code}`.toLowerCase().includes(mq)) return false;
    if (state.compareFilter.diffOnly && items.length >= 2) {
      const sts = new Set(items.map((it) => visaMatrix[it.country.code]?.[dest.code] || 'VR'));
      if (sts.size <= 1) return false;
    }
    return true;
  });

  return `
    <section class="hero-banner">
      <div class="hero-copy">
        <span class="hero-eyebrow">⚖️ 四维对比台 · 槽位 1 默认中国 (CN)</span>
        <h1 class="hero-title">汇率 · 物价 · 幸福 · 气候 四维 100 分同屏横评</h1>
        <p class="hero-desc">
          默认锁定中国（CN）为基准槽位，可自由添加至多 3 国并排比较；上方置顶换汇报价条支持一键设为换算目标。
        </p>
        <div class="hero-actions">
          <button type="button" class="btn btn-primary btn-sm" data-copy-compare-link="1">🔗 一键复制对比链接</button>
          <button type="button" class="btn btn-blue btn-sm" data-save-current-compare="1">⭐ 保存当前组合</button>
          <button type="button" class="btn btn-ghost btn-sm" data-poster-compare="1">🎨 生成对比雷达海报</button>
        </div>
      </div>
      <img class="hero-mascot" src="./src/assets/arara/arara_compare_hd.png?v=${ASSET_VER}" alt="Arara 对比天平领航员" />
    </section>

    <div class="compare-slots-grid">
      ${slotsHtml}
    </div>

    <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
      <strong style="font-size:15.5px;">📋 首屏锁定四行核心比较（当前基准币种：${esc(baseCur)}）</strong>
      <span class="pill pill-slate" style="font-size:11px;">缺省字段自动兜底并标注「估算/待补充」</span>
    </div>

    <div class="cmp-4row-table-wrap">
      <table class="cmp-4row-table">
        <thead>
          <tr>
            <th>核心对比维度</th>
            ${items
              .map(
                ({ country }) => `
                <th>
                  <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;flex-wrap:wrap;">
                    <span>${esc(country.nameZh)} (${esc(country.code)})</span>
                    <button type="button" class="pill pill-amber" style="font-size:10.5px;" data-set-fx-target="${esc(country.economy.currency)}">设为换算目标</button>
                  </div>
                </th>
              `
              )
              .join('')}
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>
              <div>1. 汇率比较</div>
              <div style="font-size:11px;font-weight:700;color:#64748B;margin-top:3px;">对 ${esc(baseCur)} 汇率 · 涨跌 · 购买力</div>
            </td>
            ${rowFx}
          </tr>
          <tr>
            <td>
              <div>2. 物价水平</div>
              <div style="font-size:11px;font-weight:700;color:#64748B;margin-top:3px;">生活成本指数 · 普通/远程双口径</div>
            </td>
            ${rowCost}
          </tr>
          <tr>
            <td>
              <div>3. 幸福指数</div>
              <div style="font-size:11px;font-weight:700;color:#64748B;margin-top:3px;">WHR 报告分值 · 全球排名区间</div>
            </td>
            ${rowHappy}
          </tr>
          <tr>
            <td>
              <div>4. 气候比较</div>
              <div style="font-size:11px;font-weight:700;color:#64748B;margin-top:3px;">主型 · 温区 · 12月体感提示</div>
            </td>
            ${rowClimate}
          </tr>
        </tbody>
      </table>
    </div>

    <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
      <strong style="font-size:15.5px;">🏆 四维直接打分（汇率 25 + 物价 25 + 幸福 25 + 气候 25 = 100 分）</strong>
      <span class="pill pill-green mono" style="font-size:11px;">中国默认参考：18 + 21 + 16 + 16 = 71 / 100</span>
    </div>
    <div class="score4d-grid">
      ${score4DCardsHtml}
    </div>

    <div class="card">
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:10px;margin-bottom:12px;">
        <div>
          <strong style="font-size:15px;">🧩 50 国目的地签证差异矩阵（显示 ${destList.length} 国）</strong>
          <div style="font-size:12px;font-weight:700;color:#64748B;">点击任意目的国直接呼出右侧国家详情抽屉，零重载不闪屏</div>
        </div>
        <div style="display:flex;flex-wrap:wrap;gap:8px;align-items:center;">
          <input
            type="search"
            id="compare-dest-search"
            value="${esc(state.compareFilter.search)}"
            placeholder="搜目的国（如 日本 / 马尔代夫）"
            class="select-pill"
            style="width:185px;"
          />
          <select class="select-pill" id="compare-region-select" aria-label="按大洲筛选目的国">
            ${Object.entries(REGION_LABELS)
              .map(
                ([k, lbl]) =>
                  `<option value="${k}" ${state.compareFilter.region === k ? 'selected' : ''}>${esc(lbl)}</option>`
              )
              .join('')}
          </select>
          <button type="button" class="chip ${state.compareFilter.diffOnly ? 'active' : ''}" data-toggle-compare-diff="1">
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
                    `<th><button type="button" style="font-weight:900;" data-open-drawer="${esc(it.country.code)}">${esc(it.country.nameZh)} (${esc(it.country.code)})</button></th>`
                )
                .join('')}
            </tr>
          </thead>
          <tbody>
            ${destList
              .map(
                (dest) => `
                <tr>
                  <td>
                    <button type="button" style="font-weight:800;text-align:left;" data-open-drawer="${esc(dest.code)}">
                      ${esc(dest.nameZh)} <span style="font-size:11px;color:#94A3B8;">${esc(dest.code)}</span>
                    </button>
                  </td>
                  ${items
                    .map((it) => {
                      const st = visaMatrix[it.country.code]?.[dest.code] || 'VR';
                      const vm = VISA_META[st] || VISA_META.VR;
                      return `<td><span class="matrix-cell-pill status-${st}">${esc(vm.short)}</span></td>`;
                    })
                    .join('')}
                </tr>
              `
              )
              .join('')}
          </tbody>
        </table>
      </div>
    </div>

    <div class="disclaimer-box">
      <strong>数据与合规声明：</strong>${esc(state.meta.disclaimers.general)}
    </div>
  `;
}
