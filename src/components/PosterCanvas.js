/**
 * Arara HD Canvas Radar Poster Generator v2.0 (900 x 1350 vertical travel-journal card)
 * Uses bespoke HD transparent PNGs (?v=2.0.0) & displays 4D 100-pt comparison score + ref/startapp attribution.
 */

import { computeComboOverlay, ASSET_VER } from '../engine/scoring.js';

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
      const corner = (r < 3 && c < 3) || (r < 3 && c >= grid - 3) || (r >= grid - 3 && c < 3);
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
  const sa = (state.startAppParam || '').trim();

  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#F3FBF4');
  bg.addColorStop(0.45, '#FFFFFF');
  bg.addColorStop(1, '#EFF8FF');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#FFFFFF';
  roundRect(ctx, 36, 36, W - 72, H - 72, 42);
  ctx.fill();
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 4;
  ctx.stroke();

  const headGrad = ctx.createLinearGradient(56, 56, W - 56, 290);
  headGrad.addColorStop(0, '#EDF9E7');
  headGrad.addColorStop(0.55, '#E8F6FE');
  headGrad.addColorStop(1, '#FFF8DC');
  ctx.fillStyle = headGrad;
  roundRect(ctx, 60, 60, W - 120, 250, 32);
  ctx.fill();

  ctx.fillStyle = '#FFFFFF';
  roundRect(ctx, 90, 88, 315, 44, 22);
  ctx.fill();
  ctx.font = '900 20px "Nunito", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#46A302';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('🦜 ARARA PASSPORT v2.0', 112, 111);

  const axes = [
    { key: 'mobility', label: '出行自由' },
    { key: 'tax', label: '税务筹划' },
    { key: 'money', label: '赚钱速度' },
    { key: 'living', label: '物价体验' },
    { key: 'residency', label: '移居成长' },
  ];

  let mascotFile = 'arara_navigator_hd.png';
  let titleText = '';
  let subText = '';
  let seriesList = [];
  let kpiCards = [];
  let highlightLine = '';
  let presetSlug = '';

  if (mode === 'single') {
    const entry = state.rankedMap[cfg.singleCode] || state.rankedMap.CN || state.ranked[0];
    const { country, metrics } = entry;
    mascotFile = metrics.tier.mascot || 'arara_navigator_hd.png';
    titleText = `${country.nameZh} (${country.code}) 护照与四维档案`;
    subText = `${country.nameEn} · 四维 ${metrics.compare4D.total}/100 · ${metrics.tier.grade} ${metrics.tier.label}`;
    seriesList = [{ name: country.nameZh, values: metrics.sub }];
    kpiCards = [
      { label: '四维总分', val: `${metrics.compare4D.total}/100`, color: '#46A302' },
      { label: '全球流动度', val: `${metrics.mobilityTotal}/198`, color: '#0369A1' },
      { label: '属地税制友好', val: `${metrics.sub.tax}分`, color: '#B45309' },
      { label: '赚钱速度', val: `${metrics.sub.money}分`, color: '#166534' },
    ];
    highlightLine = `四维明细：汇率${metrics.compare4D.fx} · 物价${metrics.compare4D.cost} · 幸福${metrics.compare4D.happiness} · 气候${metrics.compare4D.climate}`;
    presetSlug = `?country=${country.code.toLowerCase()}&ref=${ref}${sa ? `&startapp=${sa}` : ''}`;
  } else if (mode === 'compare') {
    const codes = (state.compareCodes || ['CN']).slice(0, 3);
    const items = codes.map((c) => state.rankedMap[c]).filter(Boolean);
    mascotFile = 'arara_compare_hd.png';
    titleText = items.map((i) => i.country.nameZh).join(' vs ');
    subText = `汇率 · 物价 · 幸福 · 气候 四维 100 分同屏横评`;
    seriesList = items.map((i) => ({ name: i.country.nameZh, values: i.metrics.sub }));
    const top4d = [...items].sort((a, b) => b.metrics.compare4D.total - a.metrics.compare4D.total)[0];
    const topMob = [...items].sort((a, b) => b.metrics.mobilityTotal - a.metrics.mobilityTotal)[0];
    const topTax = [...items].sort((a, b) => b.metrics.sub.tax - a.metrics.sub.tax)[0];
    const topMoney = [...items].sort((a, b) => b.metrics.sub.money - a.metrics.sub.money)[0];
    kpiCards = [
      { label: '四维领先', val: `${top4d.country.nameZh} ${top4d.metrics.compare4D.total}`, color: '#46A302' },
      { label: '流动度领先', val: `${topMob.country.nameZh} ${topMob.metrics.mobilityTotal}`, color: '#0369A1' },
      { label: '税制友好', val: `${topTax.country.nameZh} ${topTax.metrics.sub.tax}`, color: '#B45309' },
      { label: '搞钱领先', val: `${topMoney.country.nameZh} ${topMoney.metrics.sub.money}`, color: '#166534' },
    ];
    highlightLine = items
      .map((i) => `${i.country.nameZh}(四维${i.metrics.compare4D.total}/流动${i.metrics.mobilityTotal})`)
      .join('  |  ');
    presetSlug = `?preset=${codes.map((c) => c.toLowerCase()).join('-vs-')}&ref=${ref}${sa ? `&startapp=${sa}` : ''}`;
  } else {
    const base = state.comboBase || 'CN';
    const extras = state.comboExtras && state.comboExtras.length ? state.comboExtras : ['SG'];
    const combo = computeComboOverlay(base, extras, state.countriesMap, state.visaMatrix, state.weights, state.meta);
    mascotFile = 'arara_world_hd.png';
    titleText = combo.allCodes.map((c) => state.countriesMap[c].nameZh).join(' + ');
    subText = `多身份叠加战报 · 边际解锁 +${combo.marginalGlobalGain} 全球目的地`;
    seriesList = [
      { name: '叠加组合', values: combo.comboSub },
      { name: `单持${state.countriesMap[base].nameZh}`, values: combo.baseMetrics.sub },
    ];
    kpiCards = [
      { label: '组合战力', val: `${combo.comboOverall} (${combo.comboTier.grade})`, color: '#46A302' },
      { label: '叠加流动度', val: `${combo.estimatedGlobalMob} (+${combo.marginalGlobalGain})`, color: '#0369A1' },
      { label: '税制跃升', val: `${combo.comboSub.tax} (+${Math.max(0, combo.taxDelta)})`, color: '#B45309' },
      { label: '搞钱速度', val: `${combo.comboSub.money}分`, color: '#166534' },
    ];
    const unlockedNames = combo.newlyUnlocked.slice(0, 5).map((u) => u.destName).join('、');
    highlightLine = unlockedNames
      ? `新解锁目的地：${unlockedNames}${combo.newlyUnlocked.length > 5 ? ' 等' : ''}`
      : `核心策略：属地税制友好与多币种收款互补`;
    presetSlug = `?preset=${combo.allCodes.map((c) => c.toLowerCase()).join('-plus-')}&ref=${ref}${sa ? `&startapp=${sa}` : ''}`;
  }

  ctx.font = '900 40px "Nunito", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#0F172A';
  ctx.textAlign = 'left';
  ctx.fillText(titleText, 92, 184, 540);

  ctx.font = '800 21px "Nunito", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#475569';
  ctx.fillText(subText, 92, 240, 540);

  const mascotImg = await loadImage(`./src/assets/arara/${mascotFile}?v=${ASSET_VER}`);
  if (mascotImg) {
    ctx.drawImage(mascotImg, W - 262, 92, 180, 180);
  }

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

    ctx.font = '900 26px "JetBrains Mono", "Nunito", sans-serif';
    ctx.fillStyle = k.color;
    ctx.fillText(k.val, tx + tileW / 2, ty + 78, tileW - 16);
  });

  ctx.fillStyle = '#FFFFFF';
  roundRect(ctx, 60, 474, W - 120, 480, 30);
  ctx.fill();
  ctx.strokeStyle = '#E2E8F0';
  ctx.lineWidth = 2.5;
  ctx.stroke();

  drawCanvasRadar(ctx, W / 2, 718, 152, axes, seriesList);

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

  ctx.fillStyle = '#EDF9E7';
  roundRect(ctx, 60, 976, W - 120, 74, 20);
  ctx.fill();
  ctx.font = '800 21px "Nunito", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#166534';
  ctx.textAlign = 'center';
  ctx.fillText(highlightLine, W / 2, 1014, W - 170);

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
  ctx.fillText(`制图：${nickname} · 渠道 ${ref}`, 90, 1118);

  ctx.font = '700 17px "JetBrains Mono", monospace';
  ctx.fillStyle = '#0369A1';
  ctx.fillText(`amandayan3163-oss.github.io/arara-passport/${presetSlug}`, 90, 1158, 560);

  ctx.font = '700 15.5px "Nunito", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#64748B';
  ctx.fillText('免责声明：参考报价非实盘，不构成投资、移民或法律税务建议。', 90, 1204, 570);

  ctx.textAlign = 'center';
  ctx.font = '800 16px "Nunito", sans-serif';
  ctx.fillStyle = '#94A3B8';
  ctx.fillText(`ARARA PASSPORT v${state.meta.version} · 数据快照 ${state.meta.snapshotDate}`, W / 2, 1278);
}
