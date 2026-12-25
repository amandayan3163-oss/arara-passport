/**
 * ARARA GLOBAL 2.0 — HD Dark-Terminal Canvas Radar Poster Generator (900 x 1350)
 * Showcases 5-Dimension 100-pt scores (incl. 游玩体验), provenance status, HD Arara mascot & ref/startapp attribution.
 */

import { ASSET_VER } from '../services/scoreService.js';
import { optimizePassportCombo } from '../services/passportService.js';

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
  ctx.fillStyle = '#0B1526';
  roundRect(ctx, x - 6, y - 6, size + 12, size + 12, 12);
  ctx.fill();
  ctx.strokeStyle = '#2C4A76';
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
        ctx.fillStyle = corner ? '#34D399' : '#38BDF8';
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
      ctx.fillStyle = 'rgba(19, 35, 62, 0.72)';
      ctx.fill();
    }
    ctx.strokeStyle = '#1E3557';
    ctx.lineWidth = 2;
    ctx.stroke();
  });

  ctx.font = '800 22px "Inter", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#CBD5E1';
  axes.forEach((ax, i) => {
    const [x, y] = pt(i, 100);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(x, y);
    ctx.strokeStyle = '#1E3557';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    const isTop = i === 0;
    const [lx, ly] = pt(i, isTop ? 132 : 126);
    ctx.textAlign = Math.abs(lx - cx) < 15 ? 'center' : lx > cx ? 'left' : 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(ax.label, lx, isTop ? ly - 6 : ly);
  });

  const strokes = ['#34D399', '#38BDF8', '#F59E0B'];
  const fills = ['rgba(52, 211, 153, 0.24)', 'rgba(56, 189, 248, 0.22)', 'rgba(245, 158, 11, 0.20)'];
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
      ctx.fillStyle = '#060D1A';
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

  const cfg = state.posterConfig || { mode: 'single', singleCode: 'CN' };
  const mode = cfg.mode || 'single';
  const nickname = (state.userNickname || 'Arara Terminal').slice(0, 18);
  const ref = (state.refCode || 'arara_vip').slice(0, 22);
  const sa = (state.startAppParam || '').trim();

  // Deep Navy Intelligence Terminal Backdrop
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#060D1A');
  bg.addColorStop(0.5, '#0B172B');
  bg.addColorStop(1, '#071B26');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#0E1B31';
  roundRect(ctx, 36, 36, W - 72, H - 72, 38);
  ctx.fill();
  ctx.strokeStyle = '#2C4A76';
  ctx.lineWidth = 3;
  ctx.stroke();

  const headGrad = ctx.createLinearGradient(60, 60, W - 60, 290);
  headGrad.addColorStop(0, '#0E2440');
  headGrad.addColorStop(1, '#0A2C38');
  ctx.fillStyle = headGrad;
  roundRect(ctx, 60, 60, W - 120, 250, 28);
  ctx.fill();
  ctx.strokeStyle = '#2C4A76';
  ctx.lineWidth = 2;
  ctx.stroke();

  ctx.fillStyle = 'rgba(56, 189, 248, 0.16)';
  roundRect(ctx, 90, 88, 330, 42, 21);
  ctx.fill();
  ctx.font = '800 19px "JetBrains Mono", monospace';
  ctx.fillStyle = '#38BDF8';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('ARARA GLOBAL 2.0 TERMINAL', 110, 109);

  const axes = [
    { key: 'fx', label: '汇率表现' },
    { key: 'cost', label: '物价水平' },
    { key: 'happiness', label: '幸福指数' },
    { key: 'climate', label: '气候体感' },
    { key: 'travel', label: '游玩体验' },
  ];

  let mascotFile = 'arara_navigator_hd.png';
  let titleText = '';
  let subText = '';
  let seriesList = [];
  let kpiCards = [];
  let highlightLine = '';
  let presetSlug = '';

  const to100 = (s5) => ({
    fx: (s5.fx || 0) * 5,
    cost: (s5.cost || 0) * 5,
    happiness: (s5.happiness || 0) * 5,
    climate: (s5.climate || 0) * 5,
    travel: (s5.travel || 0) * 5,
  });

  if (mode === 'single') {
    const entry = state.rankedMap[cfg.singleCode] || state.rankedMap.CN || state.ranked[0];
    const { country, metrics } = entry;
    mascotFile = metrics.tier.mascot || 'arara_navigator_hd.png';
    titleText = `${country.nameZh} (${country.code}) 五维档案`;
    subText = `${country.nameEn} · 置信度 ${metrics.confidence.pct}% (${metrics.confidence.level})`;
    seriesList = [{ name: country.nameZh, values: to100(metrics.compare5D) }];
    kpiCards = [
      { label: '五维总分', val: `${metrics.compare5D.total}/100`, color: '#34D399' },
      { label: '游玩体验', val: `${metrics.compare5D.travel}/20`, color: '#A78BFA' },
      { label: '全球流动度', val: `${metrics.mobilityTotal}/198`, color: '#38BDF8' },
      { label: '税务友好', val: `${metrics.sub.tax}分`, color: '#FBBF24' },
    ];
    highlightLine = `汇率${metrics.compare5D.fx} · 物价${metrics.compare5D.cost} · 幸福${metrics.compare5D.happiness} · 气候${metrics.compare5D.climate} · 游玩${metrics.compare5D.travel}`;
    presetSlug = `?country=${country.code.toLowerCase()}&ref=${ref}${sa ? `&startapp=${sa}` : ''}`;
  } else if (mode === 'compare') {
    const codes = (state.compareCodes || ['CN']).slice(0, 3);
    const items = codes.map((c) => state.rankedMap[c]).filter(Boolean);
    mascotFile = 'arara_compare_hd.png';
    titleText = items.map((i) => i.country.nameZh).join(' vs ');
    subText = `汇率 · 物价 · 幸福 · 气候 · 游玩体验 五维横评`;
    seriesList = items.map((i) => ({ name: i.country.nameZh, values: to100(i.metrics.compare5D) }));
    const top5d = [...items].sort((a, b) => (b.metrics.compare5D.total || 0) - (a.metrics.compare5D.total || 0))[0];
    const topTr = [...items].sort((a, b) => (b.metrics.compare5D.travel || 0) - (a.metrics.compare5D.travel || 0))[0];
    const topMob = [...items].sort((a, b) => (b.metrics.mobilityTotal || 0) - (a.metrics.mobilityTotal || 0))[0];
    const topTax = [...items].sort((a, b) => (b.metrics.sub.tax || 0) - (a.metrics.sub.tax || 0))[0];
    kpiCards = [
      { label: '五维领先', val: `${top5d.country.nameZh} ${top5d.metrics.compare5D.total}`, color: '#34D399' },
      { label: '游玩领先', val: `${topTr.country.nameZh} ${topTr.metrics.compare5D.travel}/20`, color: '#A78BFA' },
      { label: '流动领先', val: `${topMob.country.nameZh} ${topMob.metrics.mobilityTotal}`, color: '#38BDF8' },
      { label: '税制友好', val: `${topTax.country.nameZh} ${topTax.metrics.sub.tax}`, color: '#FBBF24' },
    ];
    highlightLine = items.map((i) => `${i.country.nameZh}(五维${i.metrics.compare5D.total}/游玩${i.metrics.compare5D.travel})`).join(' | ');
    presetSlug = `?preset=${codes.map((c) => c.toLowerCase()).join('-vs-')}&ref=${ref}${sa ? `&startapp=${sa}` : ''}`;
  } else {
    const combo = optimizePassportCombo(
      state.comboCodes || ['CN', 'SG'],
      state.profilesMap,
      state.visaMatrix,
      state.citizenshipRules,
      state.weights,
      state.meta
    );
    mascotFile = 'arara_world_hd.png';
    titleText = combo.codes.map((c) => state.profilesMap[c].nameZh).join(' + ');
    subText = `多护照联合优化 · 估算联合覆盖 ${combo.estimatedGlobalMob} (+${combo.marginalGlobalGain})`;
    seriesList = [{ name: '联合组合', values: to100(state.rankedMap[combo.baseCode].metrics.compare5D) }];
    kpiCards = [
      { label: '联合覆盖', val: `${combo.estimatedGlobalMob}`, color: '#34D399' },
      { label: '核心新解锁', val: `+${combo.newlyUnlocked.length} 国`, color: '#38BDF8' },
      { label: '最优税务', val: `${combo.comboSub.tax}分`, color: '#FBBF24' },
      { label: '组合WOS', val: `${combo.comboOverall}`, color: '#A78BFA' },
    ];
    highlightLine = `护照组合：${combo.codes.join(' + ')}（边际新增 +${combo.coreDelta} 个 50 核心目的地）`;
    presetSlug = `?preset=${combo.codes.map((c) => c.toLowerCase()).join('-plus-')}&ref=${ref}${sa ? `&startapp=${sa}` : ''}`;
  }

  ctx.font = '900 40px "Inter", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#F1F5F9';
  ctx.textAlign = 'left';
  ctx.fillText(titleText, 92, 182, 540);

  ctx.font = '700 21px "Inter", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#94A3B8';
  ctx.fillText(subText, 92, 238, 540);

  const mascotImg = await loadImage(`./src/assets/arara/${mascotFile}?v=${ASSET_VER}`);
  if (mascotImg) ctx.drawImage(mascotImg, W - 262, 92, 178, 178);

  const tileW = (W - 120 - 36) / 4;
  kpiCards.forEach((k, idx) => {
    const tx = 60 + idx * (tileW + 12);
    const ty = 336;
    ctx.fillStyle = '#13233E';
    roundRect(ctx, tx, ty, tileW, 114, 20);
    ctx.fill();
    ctx.strokeStyle = '#1E3557';
    ctx.lineWidth = 2;
    ctx.stroke();

    ctx.font = '700 18px "Inter", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#94A3B8';
    ctx.textAlign = 'center';
    ctx.fillText(k.label, tx + tileW / 2, ty + 34);

    ctx.font = '800 26px "JetBrains Mono", monospace';
    ctx.fillStyle = k.color;
    ctx.fillText(k.val, tx + tileW / 2, ty + 78, tileW - 16);
  });

  ctx.fillStyle = '#0B1526';
  roundRect(ctx, 60, 474, W - 120, 480, 26);
  ctx.fill();
  ctx.strokeStyle = '#1E3557';
  ctx.lineWidth = 2;
  ctx.stroke();

  drawCanvasRadar(ctx, W / 2, 718, 150, axes, seriesList);

  const legendColors = ['#34D399', '#38BDF8', '#F59E0B'];
  const totalLegW = seriesList.length * 190;
  const legStartX = (W - totalLegW) / 2;
  seriesList.forEach((s, i) => {
    const lx = legStartX + i * 190 + 18;
    ctx.fillStyle = legendColors[i % legendColors.length];
    roundRect(ctx, lx, 908, 18, 18, 5);
    ctx.fill();
    ctx.font = '800 20px "Inter", "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#F1F5F9';
    ctx.textAlign = 'left';
    ctx.fillText(s.name, lx + 26, 918);
  });

  ctx.fillStyle = 'rgba(20, 184, 166, 0.16)';
  roundRect(ctx, 60, 976, W - 120, 74, 18);
  ctx.fill();
  ctx.font = '800 21px "Inter", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#34D399';
  ctx.textAlign = 'center';
  ctx.fillText(highlightLine, W / 2, 1014, W - 170);

  ctx.fillStyle = '#0B1526';
  roundRect(ctx, 60, 1072, W - 120, 168, 22);
  ctx.fill();
  ctx.strokeStyle = '#1E3557';
  ctx.lineWidth = 2;
  ctx.stroke();

  drawStylizedQr(ctx, W - 210, 1098, 114, `${presetSlug}|${nickname}`);

  ctx.textAlign = 'left';
  ctx.font = '800 23px "Inter", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#F1F5F9';
  ctx.fillText(`制图：${nickname} · 渠道 ${ref}`, 90, 1118);

  ctx.font = '700 16px "JetBrains Mono", monospace';
  ctx.fillStyle = '#38BDF8';
  ctx.fillText(`amandayan3163-oss.github.io/arara-passport/${presetSlug}`, 90, 1158, 560);

  ctx.font = '600 15.5px "Inter", "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#94A3B8';
  ctx.fillText('免责声明：参考数据与报价非实盘，不构成投资、移民或税务法律建议。', 90, 1204, 570);

  ctx.textAlign = 'center';
  ctx.font = '700 15px "JetBrains Mono", monospace';
  ctx.fillStyle = '#64748B';
  ctx.fillText(`ARARA GLOBAL 2.0 · v${state.meta.version} · SNAPSHOT ${state.meta.snapshotDate}`, W / 2, 1278);
}
