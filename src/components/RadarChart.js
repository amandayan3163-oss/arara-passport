/**
 * Lightweight Pure SVG 5-Axis Radar Chart (single & multi-series overlay)
 */

import { esc } from './PassportBook.js';

const SERIES_COLORS = [
  { stroke: '#58CC02', fill: 'rgba(88, 204, 2, 0.22)' },
  { stroke: '#1CB0F6', fill: 'rgba(28, 176, 246, 0.20)' },
  { stroke: '#FF9600', fill: 'rgba(255, 150, 0, 0.18)' },
  { stroke: '#64748B', fill: 'rgba(100, 116, 139, 0.16)' },
];

export function renderRadarSvg({ axes, series, size = 250 }) {
  const cx = size / 2;
  const cy = size / 2 + 4;
  const rMax = size * 0.30;
  const n = axes.length;

  const angleAt = (i) => -Math.PI / 2 + (i * 2 * Math.PI) / n;
  const pointAt = (i, pct) => {
    const a = angleAt(i);
    const r = (Math.max(0, Math.min(100, pct)) / 100) * rMax;
    return [cx + r * Math.cos(a), cy + r * Math.sin(a)];
  };

  // Concentric pentagon grid rings
  const rings = [25, 50, 75, 100]
    .map((lvl) => {
      const pts = axes.map((_, i) => pointAt(i, lvl).map((v) => v.toFixed(1)).join(',')).join(' ');
      return `<polygon points="${pts}" fill="${lvl === 100 ? '#F8FAFC' : 'none'}" stroke="#E2E8F0" stroke-width="1.2" />`;
    })
    .join('');

  // Spokes & Labels
  const spokes = axes
    .map((ax, i) => {
      const [x, y] = pointAt(i, 100);
      const isTop = i === 0;
      const [lx, ly] = pointAt(i, isTop ? 132 : 126);
      const anchor = Math.abs(lx - cx) < 10 ? 'middle' : lx > cx ? 'start' : 'end';
      const dy = isTop ? -4 : 4;
      return `
        <line x1="${cx}" y1="${cy}" x2="${x.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#E2E8F0" stroke-width="1.1" />
        <text x="${lx.toFixed(1)}" y="${(ly + dy).toFixed(1)}" text-anchor="${anchor}" fill="#334155" font-size="11.5" font-weight="800">${esc(ax.label)}</text>
      `;
    })
    .join('');

  // Data Polygons
  const polygons = series
    .map((s, idx) => {
      const pal = s.color
        ? { stroke: s.color, fill: s.fill || 'rgba(28, 176, 246, 0.2)' }
        : SERIES_COLORS[idx % SERIES_COLORS.length];
      const pts = axes.map((ax, i) => pointAt(i, s.values[ax.key] ?? 0).map((v) => v.toFixed(1)).join(',')).join(' ');
      const dots = axes
        .map((ax, i) => {
          const [px, py] = pointAt(i, s.values[ax.key] ?? 0);
          return `<circle cx="${px.toFixed(1)}" cy="${py.toFixed(1)}" r="3.4" fill="#FFFFFF" stroke="${pal.stroke}" stroke-width="2.2" />`;
        })
        .join('');
      return `
        <polygon points="${pts}" fill="${pal.fill}" stroke="${pal.stroke}" stroke-width="2.4" stroke-linejoin="round" />
        ${dots}
      `;
    })
    .join('');

  return `
    <svg viewBox="0 0 ${size} ${size}" width="${size}" height="${size}" style="max-width:100%;height:auto;display:block;margin:0 auto;" role="img" aria-label="五维雷达图">
      ${rings}
      ${spokes}
      ${polygons}
    </svg>
  `;
}

export function renderWosTrendSvg(trend) {
  const w = 640;
  const h = 210;
  const padL = 46;
  const padR = 20;
  const padT = 22;
  const padB = 34;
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
        <line x1="${padL}" y1="${y.toFixed(1)}" x2="${w - padR}" y2="${y.toFixed(1)}" stroke="#E2E8F0" stroke-dasharray="4 4" />
        <text x="${padL - 8}" y="${(y + 4).toFixed(1)}" text-anchor="end" fill="#64748B" font-size="10.5" font-weight="800">${(v / 1000).toFixed(0)}k</text>
      `;
    })
    .join('');

  const points = trend
    .map((d, i) => {
      const x = xAt(i);
      const y = yAt(d.wos);
      const isLast = i === trend.length - 1;
      return `
        <circle cx="${x.toFixed(1)}" cy="${y.toFixed(1)}" r="${isLast ? 5.5 : 4}" fill="${isLast ? '#58CC02' : '#1CB0F6'}" stroke="#FFFFFF" stroke-width="2">
          <title>${d.year} 年：全球开放指数 ${d.wos.toLocaleString()}（免签占比 ${d.vfShare}%）— ${d.note}</title>
        </circle>
        <text x="${x.toFixed(1)}" y="${h - 10}" text-anchor="middle" fill="#475569" font-size="11" font-weight="800">${d.year}</text>
        ${isLast ? `<text x="${(x - 6).toFixed(1)}" y="${(y - 10).toFixed(1)}" text-anchor="end" fill="#166534" font-size="11.5" font-weight="900">${d.wos.toLocaleString()}</text>` : ''}
      `;
    })
    .join('');

  return `
    <svg viewBox="0 0 ${w} ${h}" style="width:100%;height:auto;display:block;" role="img" aria-label="全球开放度趋势图">
      <defs>
        <linearGradient id="wosGrad" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stop-color="#1CB0F6" stop-opacity="0.28" />
          <stop offset="100%" stop-color="#1CB0F6" stop-opacity="0.02" />
        </linearGradient>
      </defs>
      ${gridLines}
      <polygon points="${areaPts}" fill="url(#wosGrad)" />
      <polyline points="${linePts}" fill="none" stroke="#1CB0F6" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round" />
      ${points}
    </svg>
  `;
}
