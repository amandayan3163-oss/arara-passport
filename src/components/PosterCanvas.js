/**
 * Arara HD Canvas Radar Poster Generator (900 x 1350 social-ready vertical card)
 * Supports Single Country, Multi Compare, and Multi-Passport Combo posters
 * Includes Arara mascot cutout, 5-axis radar, Money Velocity / Delta KPIs, and ref/preset attribution badge.
 */

import { computeComboOverlay } from '../engine/scoring.js';

const imageCache = new Map();

function loadImage(src) {
  if (imageCache.has(src)) return imageCache.get(src);
  const p = new Promise((resolve) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = src;
  });
  imageCache.set(src, p);
  return p;
}

function roundRect(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function drawStylizedQr(ctx, x, y, size, seedStr) {
  // Deterministic crisp visual matrix badge representing share parameter hash
  let hash = 2166136261;
  for (let i = 0; i < seedStr.length; i++) {
    hash ^= seedStr.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  const grid = 9;
  const cell = size / grid;
  ctx.fillStyle = '#FFFFFF';
  roundRect(ctx, x - 6, y - 6, size + 12, size + 12, 12);
  ctx.fill();
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.stroke();

  for (let r = 0; r < grid; r++) {
    for (let c = 0; c < grid; c++) {
      const corner =
        (r < 3 && c < 3) ||
        (r < 3 && c >= grid - 3) ||
        (r >= grid - 3 && c < 3);
      let on = false;
      if (corner) {
        const rr = r >= grid - 3 ? r - (grid - 3) : r;
        const cc = c >= grid - 3 ? c - (grid - 3) : c;
        on = rr === 0 || rr === 2 || cc === 0 || cc === 2 || (rr === 1 && cc === 1);
      } else {
        const bit = (hash >>> ((r * grid + c) % 24)) ^ (r * 7 + c * 13);
        on = (bit & 1) === 1;
      }
      if (on) {
        ctx.fillStyle = corner ? '#166534' : '#1E293B';
        roundRect(ctx, x + c * cell + 1, y + r * cell + 1, cell - 2, cell - 2, 2);
        ctx.fill();
      }
    }
  }
}

function drawCanvasRadar(ctx, cx, cy, rMax, axes, seriesList) {
  const n = axes.length;
  const angleAt = (i) => -Math.PI / 2 + (i * 2 * Math.PI) / n;
  const pt = (i, pct) => {
    const a = angleAt(i);
    const r = (Math.max(0, Math.min(100, pct)) / 100) * rMax;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  };

  // Rings
  [25, 50, 75, 100].forEach((lvl) => {
    ctx.beginPath();
    axes.forEach((_, i) => {
      const [x, y] = pt(i, lvl);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    if (lvl === 100) {
      ctx.fillStyle = '#F8FAFC';
      ctx.fill();
    }
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.stroke();
  });

  // Spokes & Labels
  ctx.font = '800 22px "Nunito", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#334155';
  axes.forEach((ax, i) => {
    const [x, y] = pt(i, 100);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(x, y);
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    const isTop = i === 0;
    const [lx, ly] = pt(i, isTop ? 132 : 126);
    ctx.textAlign = Math.abs(lx - cx) < 15 ? 'center' : lx > cx ? 'left' : 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(ax.label, lx, isTop ? ly - 6 : ly);
  });

  // Polygons
  const strokes = ['#58CC02', '#1CB0F6', '#FF9600'];
  const fills = ['rgba(88, 204, 2, 0.24)', 'rgba(28, 176, 246, 0.22)', 'rgba(255, 150, 0, 0.20)'];
  seriesList.forEach((s, idx) => {
    ctx.beginPath();
    axes.forEach((ax, i) => {
      const [x, y] = pt(i, s.values[ax.key] ?? 0);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    ctx.fillStyle = fills[idx % fills.length];
    ctx.fill();
    ctx.strokeStyle = strokes[idx % strokes.length];
    ctx.lineWidth = 4;
    ctx.stroke();

    axes.forEach((ax, i) => {
      const [x, y] = pt(i, s.values[ax.key] ?? 0);
      ctx.beginPath();
      ctx.arc(x, y, 6, 0, Math.PI * 2);
      ctx.fillStyle = '#FFFFFF';
      ctx.fill();
      ctx.strokeStyle = strokes[idx % strokes.length];
      ctx.lineWidth = 3.5;
      ctx.stroke();
    });
  });
}

export async function renderPosterToCanvas(canvas, state) {
  if (!canvas) return;
  const W = 900;
  const H = 1350;
  canvas.width = W;
  canvas.height = H;
  const ctx = canvas.getContext('2d');

  const cfg = state.posterConfig;
  const mode = cfg.mode || 'single';
  const nickname = (state.userNickname || 'Arara 探索家').slice(0, 18);
  const ref = (state.refCode || 'arara_vip').slice(0, 22);

  // Soft white + pastel sky/mint canvas background
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#F3FBF4');
  bg.addColorStop(0.45, '#FFFFFF');
  bg.addColorStop(1, '#EFF8FF');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  // Outer card frame
  ctx.fillStyle = '#FFFFFF';
  roundRect(ctx, 36, 36, W - 72, H - 72, 42);
  ctx.fill();
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 4;
  ctx.stroke();

  // Header gradient banner inside card
  const headGrad = ctx.createLinearGradient(56, 56, W - 56, 290);
  headGrad.addColorStop(0, '#EDF9E7');
  headGrad.addColorStop(0.55, '#E8F6FE');
  headGrad.addColorStop(1, '#FFF8DC');
  ctx.fillStyle = headGrad;
  roundRect(ctx, 60, 60, W - 120, 250, 32);
  ctx.fill();

  // Brand tag
  ctx.fillStyle = '#FFFFFF';
  roundRect(ctx, 90, 88, 300, 44, 22);
  ctx.fill();
  ctx.font = '900 20px "Nunito", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#46A302';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('🦜 ARARA PASSPORT INDEX', 112, 111);

  const axes = [
    { key: 'mobility', label: '出行自由' },
    { key: 'tax', label: '税制效率' },
    { key: 'money', label: '赚钱速度' },
    { key: 'living', label: '消费体验' },
    { key: 'residency', label: '移居成长' },
  ];

  let mascotFile = 'parrot_trophy.png';
  let titleText = '';
  let subText = '';
  let seriesList = [];
  let kpiCards = [];
  let highlightLine = '';
  let presetSlug = '';

  if (mode === 'single') {
    const entry = state.rankedMap[cfg.singleCode] || state.rankedMap.BR;
    const { country, metrics } = entry;
    mascotFile = metrics.tier.mascot || 'parrot_s3_travel.png';
    titleText = `${country.nameZh} (${country.code}) 全维护照档案`;
    subText = `${country.nameEn} · 全球通行 #${metrics.powerRank} · ${metrics.tier.grade} ${metrics.tier.label}`;
    seriesList = [{ name: country.nameZh, values: metrics.sub }];
    kpiCards = [
      { label: 'Arara 综合分', val: `${metrics.overall}`, color: '#46A302' },
      { label: '全球流动度', val: `${metrics.mobilityTotal}/198`, color: '#0369A1' },
      { label: '合法税制效率', val: `${metrics.sub.tax}分`, color: '#B45309' },
      { label: '赚钱速度', val: `${metrics.sub.money}分`, color: '#166534' },
    ];
    highlightLine = `核心标签：${country.highlights.join('  ·  ')}`;
    presetSlug = `?country=${country.code.toLowerCase()}&ref=${ref}`;
  } else if (mode === 'compare') {
    const codes = (state.compareCodes || ['BR', 'AE']).slice(0, 3);
    const items = codes.map((c) => state.rankedMap[c]).filter(Boolean);
    mascotFile = 'parrot_scale.png';
    titleText = items.map((i) => i.country.nameZh).join(' vs ');
    subText = `多护照五维能力 & 税制赚钱速度横评`;
    seriesList = items.map((i) => ({ name: i.country.nameZh, values: i.metrics.sub }));
    const topItem = [...items].sort((a, b) => b.metrics.overall - a.metrics.overall)[0];
    const topMoney = [...items].sort((a, b) => b.metrics.sub.money - a.metrics.sub.money)[0];
    const topMob = [...items].sort((a, b) => b.metrics.mobilityTotal - a.metrics.mobilityTotal)[0];
    const topTax = [...items].sort((a, b) => b.metrics.sub.tax - a.metrics.sub.tax)[0];
    kpiCards = [
      { label: '综合胜出', val: `${topItem.country.nameZh} ${topItem.metrics.overall}`, color: '#46A302' },
      { label: '免签领先', val: `${topMob.country.nameZh} ${topMob.metrics.mobilityTotal}`, color: '#0369A1' },
      { label: '税制领先', val: `${topTax.country.nameZh} ${topTax.metrics.sub.tax}`, color: '#B45309' },
      { label: '搞钱领先', val: `${topMoney.country.nameZh} ${topMoney.metrics.sub.money}`, color: '#166534' },
    ];
    highlightLine = items
      .map((i) => `${i.country.nameZh}(综合${i.metrics.overall}/流动${i.metrics.mobilityTotal})`)
      .join('  |  ');
    presetSlug = `?preset=${codes.map((c) => c.toLowerCase()).join('-vs-')}&ref=${ref}`;
  } else {
    const base = state.comboBase || 'BR';
    const extras = state.comboExtras && state.comboExtras.length ? state.comboExtras : ['PT'];
    const combo = computeComboOverlay(base, extras, state.countriesMap, state.visaMatrix, state.weights, state.meta);
    mascotFile = 'parrot_wand.png';
    titleText = combo.allCodes.map((c) => state.countriesMap[c].nameZh).join(' + ');
    subText = `双/多籍叠加战报 · 边际解锁 +${combo.marginalGlobalGain} 全球目的地`;
    seriesList = [
      { name: '叠加组合', values: combo.comboSub },
      { name: `单持${state.countriesMap[base].nameZh}`, values: combo.baseMetrics.sub },
    ];
    kpiCards = [
      { label: '组合综合战力', val: `${combo.comboOverall} (${combo.comboTier.grade})`, color: '#46A302' },
      { label: '叠加流动度', val: `${combo.estimatedGlobalMob} (+${combo.marginalGlobalGain})`, color: '#0369A1' },
      { label: '税制跃升', val: `${combo.comboSub.tax} (+${Math.max(0, combo.taxDelta)})`, color: '#B45309' },
      { label: '搞钱速度', val: `${combo.comboSub.money}分`, color: '#166534' },
    ];
    const unlockedNames = combo.newlyUnlocked.slice(0, 5).map((u) => u.destName).join('、');
    highlightLine = unlockedNames
      ? `新解锁关键目的地：${unlockedNames}${combo.newlyUnlocked.length > 5 ? ' 等' : ''}`
      : `核心策略：税籍与居留弹性互补（最优税籍：${combo.bestTaxHolder.country.nameZh}）`;
    presetSlug = `?preset=${combo.allCodes.map((c) => c.toLowerCase()).join('-plus-')}&ref=${ref}`;
  }

  // Title & Subtitle in header
  ctx.font = '900 42px "Nunito", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#0F172A';
  ctx.textAlign = 'left';
  ctx.fillText(titleText, 92, 184, 540);

  ctx.font = '800 22px "Nunito", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#475569';
  ctx.fillText(subText, 92, 240, 540);

  // Mascot image on right of header
  const mascotImg = await loadImage(`./src/assets/arara/${mascotFile}`);
  if (mascotImg) {
    ctx.drawImage(mascotImg, W - 265, 92, 180, 180);
  }

  // 4 KPI tiles
  const tileW = (W - 120 - 36) / 4;
  kpiCards.forEach((k, idx) => {
    const tx = 60 + idx * (tileW + 12);
    const ty = 336;
    ctx.fillStyle = '#F8FAFC';
    roundRect(ctx, tx, ty, tileW, 114, 22);
    ctx.fill();
    ctx.strokeStyle = '#E2E8F0';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.font = '800 18px "Nunito", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#64748B';
    ctx.textAlign = 'center';
    ctx.fillText(k.label, tx + tileW / 2, ty + 34);

    ctx.font = '900 28px "JetBrains Mono", "Nunito", sans-serif';
    ctx.fillStyle = k.color;
    ctx.fillText(k.val, tx + tileW / 2, ty + 78, tileW - 16);
  });

  // Center Radar Panel
  ctx.fillStyle = '#FFFFFF';
  roundRect(ctx, 60, 474, W - 120, 480, 30);
  ctx.fill();
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  drawCanvasRadar(ctx, W / 2, 718, 152, axes, seriesList);

  // Radar legend strip
  const legendColors = ['#58CC02', '#1CB0F6', '#FF9600'];
  const totalLegW = seriesList.length * 195;
  const legStartX = (W - totalLegW) / 2;
  seriesList.forEach((s, i) => {
    const lx = legStartX + i * 195 + 18;
    ctx.fillStyle = legendColors[i % legendColors.length];
    roundRect(ctx, lx, 908, 18, 18, 5);
    ctx.fill();
    ctx.font = '800 20px "Nunito", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#334155';
    ctx.textAlign = 'left';
    ctx.fillText(s.name, lx + 26, 918);
  });

  // Highlight strip
  ctx.fillStyle = '#EDF9E7';
  roundRect(ctx, 60, 976, W - 120, 74, 20);
  ctx.fill();
  ctx.font = '800 21px "Nunito", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#166534';
  ctx.textAlign = 'center';
  ctx.fillText(highlightLine, W / 2, 1014, W - 170);

  // Footer attribution + stylized QR
  ctx.fillStyle = '#F8FAFC';
  roundRect(ctx, 60, 1072, W - 120, 168, 26);
  ctx.fill();
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2;
  ctx.stroke();

  drawStylizedQr(ctx, W - 210, 1098, 114, `${presetSlug}|${nickname}`);

  ctx.textAlign = 'left';
  ctx.font = '900 24px "Nunito", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#0F172A';
  ctx.fillText(`制图：${nickname} · 专属通道 ${ref}`, 90, 1118);

  ctx.font = '700 18px "JetBrains Mono", monospace';
  ctx.fillStyle = '#0369A1';
  ctx.fillText(`arara-passport.app/${presetSlug}`, 90, 1158, 560);

  ctx.font = '700 16px "Nunito", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#64748B';
  ctx.fillText('免责声明：签证与税制数据仅供研究对比科普参考，不构成法律或税务建议。', 90, 1204, 570);

  // Bottom tiny brand mark
  ctx.textAlign = 'center';
  ctx.font = '800 16px "Nunito", sans-serif';
  ctx.fillStyle = '#94A3B8';
  ctx.fillText(`ARARA PASSPORT V1.0 · 快照 ${state.meta.snapshotDate}`, W / 2, 1278);
}
