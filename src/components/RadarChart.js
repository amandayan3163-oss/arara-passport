/**
 * Bright Sky-Pastel Pentagon 5-Axis Radar Chart (Matches "护照对比台 · 综合评分对比"!)
 */

import { esc } from './PassportBook.js';

export const COMPARE_SERIES_PALETTE = [
  { stroke: '#1992FF', fill: 'rgba(25, 146, 255, 0.16)', bar: '#2596FF' },
  { stroke: '#2FB344', fill: 'rgba(47, 179, 68, 0.15)', bar: '#34B752' },
  { stroke: '#F59E0B', fill: 'rgba(245, 158, 11, 0.16)', bar: '#F59F0B' },
  { stroke: '#8B5CF6', fill: 'rgba(139, 92, 246, 0.15)', bar: '#8B5CF6' },
];

export function renderRadarSvg({ axes, series, size = 250 }) {
  const padX = 34;
  const vbW = size + padX * 2;
  const vbH = size + 16;
  const cx = vbW / 2;
  const cy = vbH / 2 + 4;
  const rMax = size * 0.33;
  const n = axes.length;
  const angleAt = (i) => -Math.PI / 2 + (i * 2 * Math.PI) / n;
  const pointAt = (i, pct) => {
    const a = angleAt(i);
    const r = (Math.max(0, Math.min(100, pct)) / 100) * rMax;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  };

  const rings = [100, 75, 50, 25]
    .map((lvl) => {
      const pts = axes.map((_, i) => pointAt(i, lvl).map((v) => v.toFixed(1)).join(',')).join(' ');
      return `<polygon points="${pts}" fill="${lvl === 100 ? '#F2F8FF' : 'none'}" stroke="#CFE2F6" stroke-width="1.2" />`;
    })
    .join('');

  const spokes = axes
    .map((ax, i) => {
      const [x, y] = pointAt(i, 100);
      const isTop = i === 0;
      const [lx, ly] = pointAt(i, isTop ? 124 : 122);
      const anchor = Math.abs(lx - cx) < 12 ? 'middle' : lx > cx ? 'start' : 'end';
      const dy = isTop ? -3 : ly > cy + 16 ? 10 : 4;
      return `
        <line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#CFE2F6" stroke-width="1.1" />
        <text x="${lx.toFixed(1)}" y="${(ly + dy).toFixed(1)}" text-anchor="${anchor}" fill="#334155" font-size="11.5" font-weight="700">${esc(ax.label)}</text>
      `;
    })
    .join('');

  const polygons = series
    .map((s, idx) => {
      const pal = s.color
        ? { stroke: s.color, fill: s.fill || 'rgba(25, 146, 255, 0.16)' }
        : COMPARE_SERIES_PALETTE[idx % COMPARE_SERIES_PALETTE.length];
      const pts = axes.map((ax, i) => pointAt(i, s.values[ax.key] ?? 0).map((v) => v.toFixed(1)).join(',')).join(' ');
      const dots = axes
        .map((ax, i) => {
          const [px, py] = pointAt(i, s.values[ax.key] ?? 0);
          return `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="3.4" fill="#FFFFFF" stroke="${pal.stroke}" stroke-width="2.1" />`;
        })
        .join('');
      return `
        <polygon points="${pts}" fill="${pal.fill}" stroke="${pal.stroke}" stroke-width="2.2" stroke-linejoin="round" />
        ${dots}
      `;
    })
    .join('');

  return `
    <svg viewBox="0 0 ${vbW} ${vbH}" style="width:100%;max-width:${vbW}px;height:auto;display:block;margin:0 auto;" role="img" aria-label="综合五维雷达图">
      ${rings}
      ${spokes}
      ${polygons}
    </svg>
  `;
}

export function renderWosTrendSvg(trend) {
  const w = 600;
  const h = 190;
  const padL = 44;
  const padR = 20;
  const padT = 20;
  const padB = 30;
  const innerW = w - padL - padR;
  const innerH = h - padT - padB;
  const minV = 8000;
  const maxV = 24000;

  const xAt = (i) => padL + (i / Math.max(1, trend.length - 1)) * innerW;
  const yAt = (v) => padT + innerH - ((v - minV) / (maxV - minV)) * innerH;

  const linePts = trend.map((d, i) => `${xAt(i).toFixed(1)},${yAt(d.wos).toFixed(1)}`).join(' ');
  const areaPts = `${padL},${padT + innerH} ${linePts} ${xAt(trend.length - 1).toFixed(1)},${padT + innerH}`;

  const gridLines = [10000, 14000, 18000, 22000]
    .map((v) => {
      const y = yAt(v);
      return `
        <line x1="${padL}" y1="${y.toFixed(1)}" x2="${w - padR}" y2="${y.toFixed(1)}" stroke="#DCEBFA" stroke-dasharray="4 4" />
        <text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="#64748B" font-size="10.5" font-weight="700">${(v / 1000).toFixed(0)}k</text>
      `;
    })
    .join('');

  const points = trend
    .map((d, i) => {
      const x = xAt(i);
      const y = yAt(d.wos);
      const isLast = i === trend.length - 1;
      return `
        <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${isLast ? 5.2 : 3.6}" fill="${isLast ? '#16A34A' : '#1992FF'}" stroke="#FFFFFF" stroke-width="2"/>
        <text x="${x.toFixed(1)}" y="${h - 9}" text-anchor="middle" fill="#64748B" font-size="10.5" font-weight="700">${d.year}</text>
      `;
    })
    .join('');

  return `
    <svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block;" role="img" aria-label="全球开放度趋势">
      <defs>
        <linearGradient id="wosGradLight" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#1992FF" stop-opacity="0.24" />
          <stop offset="100%" stop-color="#1992FF" stop-opacity="0.02" />
        </linearGradient>
      </defs>
      ${gridLines}
      <polygon points="${areaPts}" fill="url(#wosGradLight)" />
      <polyline points="${linePts}" fill="none" stroke="#1992FF" stroke-width="2.8" stroke-linecap="round" stroke-linejoin="round" />
      ${points}
    </svg>
  `;
}
