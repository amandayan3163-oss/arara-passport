/**
 * Arara Passport — Bright Sky-Pastel HD Share Poster Generator (900 x 1350)
 * Matches the bright pastel travel app aesthetic with Arara mascot, 5-axis radar, KPIs & attribution.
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
  ctx.fillStyle = '#FFFFFF';
  roundRect(ctx, x - 6, y - 6, size + 12, size + 12, 12);
  ctx.fill();
  ctx.strokeStyle = '#BFDBFE';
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
        ctx.fillStyle = corner ? '#1E8E3E' : '#1570EF';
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

  [100, 75, 50, 25].forEach((lvl) => {
    ctx.beginPath();
    axes.forEach((_, i) => {
      const [x, y] = pt(i, lvl);
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    });
    ctx.closePath();
    if (lvl === 100) {
      ctx.fillStyle = '#F2F8FF';
      ctx.fill();
    }
    ctx.strokeStyle = '#CFE2F6';
    ctx.lineWidth = 2;
    ctx.stroke();
  });

  ctx.font = '800 22px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#334155';
  axes.forEach((ax, i) => {
    const [x, y] = pt(i, 100);
    ctx.beginPath();
    ctx.moveTo(cx, cy);
    ctx.lineTo(x, y);
    ctx.strokeStyle = '#CFE2F6';
    ctx.lineWidth = 1.6;
    ctx.stroke();

    const isTop = i === 0;
    const [lx, ly] = pt(i, isTop ? 130 : 126);
    ctx.textAlign = Math.abs(lx - cx) < 15 ? 'center' : lx > cx ? 'left' : 'right';
    ctx.textBaseline = 'middle';
    ctx.fillText(ax.label, lx, isTop ? ly - 6 : ly);
  });

  const strokes = ['#1992FF', '#2FB344', '#F59E0B', '#8B5CF6'];
  const fills = [
    'rgba(25, 146, 255, 0.17)',
    'rgba(47, 179, 68, 0.16)',
    'rgba(245, 158, 11, 0.17)',
    'rgba(139, 92, 246, 0.15)',
  ];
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

  const cfg = state.posterConfig || { mode: 'compare', singleCode: 'CN' };
  const mode = cfg.mode || 'compare';
  const nickname = (state.userNickname || 'Arara Explorer').slice(0, 18);
  const ref = (state.refCode || 'arara_vip').slice(0, 22);
  const sa = (state.startAppParam || '').trim();

  // Bright Sky-Pastel Canvas
  const bg = ctx.createLinearGradient(0, 0, W, H);
  bg.addColorStop(0, '#E1F0FF');
  bg.addColorStop(0.5, '#EEF6FF');
  bg.addColorStop(1, '#E5F2FF');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, W, H);

  ctx.fillStyle = '#FFFFFF';
  roundRect(ctx, 34, 34, W - 68, H - 68, 38);
  ctx.fill();
  ctx.strokeStyle = '#CCE2FA';
  ctx.lineWidth = 3;
  ctx.stroke();

  const bannerImg = await loadImage(`./src/assets/arara/banner_arara_compact.png?v=${ASSET_VER}`);
  if (bannerImg) {
    ctx.save();
    roundRect(ctx, 60, 60, W - 120, 250, 28);
    ctx.clip();
    ctx.drawImage(bannerImg, 60, 60, W - 120, 250);
    ctx.restore();
  } else {
    const headGrad = ctx.createLinearGradient(60, 60, W - 60, 290);
    headGrad.addColorStop(0, '#C7E5FF');
    headGrad.addColorStop(1, '#E2F2FF');
    ctx.fillStyle = headGrad;
    roundRect(ctx, 60, 60, W - 120, 250, 28);
    ctx.fill();
  }

  ctx.fillStyle = 'rgba(255, 255, 255, 0.92)';
  roundRect(ctx, 86, 82, 236, 40, 20);
  ctx.fill();
  ctx.font = '900 21px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#1E8E3E';
  ctx.textAlign = 'left';
  ctx.textBaseline = 'middle';
  ctx.fillText('🦜 Arara Passport', 102, 102);

  const axes = [
    { key: 'mobility', label: '出行自由' },
    { key: 'tax', label: '税务效率' },
    { key: 'money', label: '赚钱速度' },
    { key: 'living', label: '生活质量' },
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
    mascotFile = 'arara_navigator_hd.png';
    titleText = `${country.nameZh} (${country.code}) 护照与生活卡`;
    subText = `${country.nameEn} · 综合评分 ${metrics.overall}/100 · 五维生活 ${metrics.compare5D.total}/100`;
    seriesList = [{ name: country.nameZh, values: metrics.sub }];
    kpiCards = [
      { label: '综合评分', val: `${metrics.overall}/100`, color: '#1570EF' },
      { label: '免签目的地', val: `${metrics.mobilityTotal} 个`, color: '#1E8E3E' },
      { label: '幸福指数', val: `${metrics.compare5D.raw.happiness.whrScore}/10`, color: '#D97706' },
      { label: '月度参考成本', val: `$${country.economy.monthlyNomadUsd}`, color: '#7C3AED' },
    ];
    highlightLine = `${country.highlights.join(' · ')} ｜ 游玩体验 ${metrics.compare5D.travel}/20`;
    presetSlug = `?country=${country.code.toLowerCase()}&ref=${ref}${sa ? `&startapp=${sa}` : ''}`;
  } else if (mode === 'combo') {
    const combo = optimizePassportCombo(
      state.comboCodes || ['CN', 'PT', 'SG'],
      state.profilesMap,
      state.visaMatrix,
      state.citizenshipRules,
      state.weights,
      state.meta
    );
    mascotFile = 'arara_world_hd.png';
    titleText = combo.codes.map((c) => state.profilesMap[c].nameZh).join(' + ');
    subText = `多护照叠加实验 · 联合估算免签 ${combo.estimatedGlobalMob} 地 (+${combo.marginalGlobalGain})`;
    seriesList = [{ name: '联合组合', values: combo.comboSub }];
    kpiCards = [
      { label: '联合覆盖', val: `${combo.estimatedGlobalMob} 地`, color: '#1570EF' },
      { label: '核心新解锁', val: `+${combo.newlyUnlocked.length} 国`, color: '#1E8E3E' },
      { label: '最优税务', val: `${combo.comboSub.tax} 分`, color: '#D97706' },
      { label: '组合总分', val: `${combo.comboOverall}/100`, color: '#7C3AED' },
    ];
    highlightLine = `多籍互补组合：${combo.codes.join(' + ')}（核心 50 国覆盖 ${combo.comboCoreAccess}/49）`;
    presetSlug = `?preset=${combo.codes.map((c) => c.toLowerCase()).join('-plus-')}&ref=${ref}${sa ? `&startapp=${sa}` : ''}`;
  } else {
    const codes = (state.compareCodes || ['CN', 'PT', 'SG']).slice(0, 4);
    const items = codes.map((c) => state.rankedMap[c]).filter(Boolean);
    mascotFile = 'arara_navigator_hd.png';
    titleText = items.map((i) => i.country.nameZh).join(' vs ');
    subText = `多国护照与生活质量对比 · 发现更优选择`;
    seriesList = items.map((i) => ({ name: i.country.nameZh, values: i.metrics.sub }));
    const topAll = [...items].sort((a, b) => (b.metrics.overall || 0) - (a.metrics.overall || 0))[0];
    const topMob = [...items].sort((a, b) => (b.metrics.mobilityTotal || 0) - (a.metrics.mobilityTotal || 0))[0];
    const top5d = [...items].sort((a, b) => (b.metrics.compare5D.total || 0) - (a.metrics.compare5D.total || 0))[0];
    const lowCost = [...items].sort((a, b) => (a.country.economy.cpiIndex || 999) - (b.country.economy.cpiIndex || 999))[0];
    kpiCards = [
      { label: '综合最强', val: `${topAll.country.nameZh} ${topAll.metrics.overall}`, color: '#1570EF' },
      { label: '免签最多', val: `${topMob.country.nameZh} ${topMob.metrics.mobilityTotal}`, color: '#1E8E3E' },
      { label: '五维生活', val: `${top5d.country.nameZh} ${top5d.metrics.compare5D.total}`, color: '#D97706' },
      { label: '性价比高', val: `${lowCost.country.nameZh} CPI ${lowCost.country.economy.cpiIndex}`, color: '#7C3AED' },
    ];
    highlightLine = items.map((i) => `${i.country.nameZh} ${i.metrics.overall}分 (${i.metrics.mobilityTotal}免签)`).join(' ｜ ');
    presetSlug = `?preset=${codes.map((c) => c.toLowerCase()).join('-vs-')}&ref=${ref}${sa ? `&startapp=${sa}` : ''}`;
  }

  ctx.font = '900 36px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#0F172A';
  ctx.textAlign = 'left';
  ctx.fillText(titleText, 88, 178, 415);

  ctx.font = '700 19.5px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#1E3A5F';
  ctx.fillText(subText, 88, 228, 415);

  if (!bannerImg) {
    const mascotImg = await loadImage(`./src/assets/arara/${mascotFile}?v=${ASSET_VER}`);
    if (mascotImg) ctx.drawImage(mascotImg, W - 262, 86, 184, 184);
  }

  const tileW = (W - 120 - 36) / 4;
  const tileBgs = ['#EDF6FF', '#ECFBF1', '#FFF7E6', '#F3EEFF'];
  kpiCards.forEach((k, idx) => {
    const tx = 60 + idx * (tileW + 12);
    const ty = 334;
    ctx.fillStyle = tileBgs[idx % tileBgs.length];
    roundRect(ctx, tx, ty, tileW, 114, 20);
    ctx.fill();

    ctx.font = '700 18px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#475569';
    ctx.textAlign = 'center';
    ctx.fillText(k.label, tx + tileW / 2, ty + 34);

    ctx.font = '900 25px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = k.color;
    ctx.fillText(k.val, tx + tileW / 2, ty + 78, tileW - 16);
  });

  ctx.fillStyle = '#F8FBFF';
  roundRect(ctx, 60, 472, W - 120, 480, 26);
  ctx.fill();
  ctx.strokeStyle = '#DCEBFA';
  ctx.lineWidth = 2;
  ctx.stroke();

  drawCanvasRadar(ctx, W / 2, 712, 150, axes, seriesList);

  const legendColors = ['#1992FF', '#2FB344', '#F59E0B', '#8B5CF6'];
  const totalLegW = seriesList.length * 175;
  const legStartX = (W - totalLegW) / 2;
  seriesList.forEach((s, i) => {
    const lx = legStartX + i * 175 + 16;
    ctx.fillStyle = legendColors[i % legendColors.length];
    roundRect(ctx, lx, 908, 18, 18, 9);
    ctx.fill();
    ctx.font = '800 20px "PingFang SC", "Microsoft YaHei", sans-serif';
    ctx.fillStyle = '#0F172A';
    ctx.textAlign = 'left';
    ctx.fillText(s.name, lx + 26, 918);
  });

  ctx.fillStyle = '#EAF4FF';
  roundRect(ctx, 60, 974, W - 120, 72, 18);
  ctx.fill();
  ctx.font = '800 20px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#1570EF';
  ctx.textAlign = 'center';
  ctx.fillText(highlightLine, W / 2, 1011, W - 160);

  ctx.fillStyle = '#F8FBFF';
  roundRect(ctx, 60, 1068, W - 120, 172, 22);
  ctx.fill();
  ctx.strokeStyle = '#DCEBFA';
  ctx.lineWidth = 2;
  ctx.stroke();

  drawStylizedQr(ctx, W - 210, 1096, 114, `${presetSlug}|${nickname}`);

  ctx.textAlign = 'left';
  ctx.font = '800 23px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#0F172A';
  ctx.fillText(`分享自：${nickname} · 邀请码 ${ref}`, 90, 1116);

  ctx.font = '700 16px ui-monospace, monospace';
  ctx.fillStyle = '#1570EF';
  ctx.fillText(`amandayan3163-oss.github.io/arara-passport/${presetSlug}`, 90, 1156, 560);

  ctx.font = '600 15.5px "PingFang SC", "Microsoft YaHei", sans-serif';
  ctx.fillStyle = '#64748B';
  ctx.fillText('免责声明：参考报价与公开指数非实盘，不构成投资、移民或税务法律意见。', 90, 1202, 570);

  ctx.textAlign = 'center';
  ctx.font = '700 15px ui-monospace, monospace';
  ctx.fillStyle = '#94A3B8';
  ctx.fillText(`Arara Passport · v4.1.0 · 数据更新 ${state.meta.snapshotDate}`, W / 2, 1278);
}
