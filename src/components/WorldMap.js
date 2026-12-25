/**
 * Offline Arara Cartoon Stylized Interactive World Map (SVG)
 * Supports outbound visa coloring (passport mobility) & inbound welcoming coloring.
 */

import { esc } from './PassportBook.js';
import { VISA_META } from '../engine/scoring.js';

const NODE_COLORS = {
  SELF: { fill: '#FFC800', stroke: '#92400E' },
  VF: { fill: '#58CC02', stroke: '#2E7D00' },
  VOA: { fill: '#1CB0F6', stroke: '#0369A1' },
  ETA: { fill: '#FF9600', stroke: '#B45309' },
  VR: { fill: '#94A3B8', stroke: '#475569' },
};

export function renderWorldMapSvg({
  focusCode,
  countries,
  statusResolver,
  title = '全球 48 核心节点签证着色图（点击国家节点跳转）',
}) {
  const nodes = countries
    .map((c) => {
      const st = statusResolver(c.code);
      const pal = NODE_COLORS[st] || NODE_COLORS.VR;
      const [x, y] = c.mapPos || [500, 250];
      const isFocus = c.code === focusCode;
      const r = isFocus ? 10 : 6.5;
      const meta = VISA_META[st] || VISA_META.VR;
      return `
        <g class="map-node" data-open-country="${esc(c.code)}" tabindex="0" role="button" aria-label="${esc(c.nameZh)} ${esc(meta.label)}">
          ${isFocus ? `<circle cx="${x}" cy="${y}" r="16" fill="rgba(255, 200, 0, 0.28)" />` : ''}
          <circle cx="${x}" cy="${y}" r="${r}" fill="${pal.fill}" stroke="#FFFFFF" stroke-width="2" />
          <text x="${x}" y="${y - (isFocus ? 13 : 9)}" text-anchor="middle" font-size="${isFocus ? 11 : 8.5}" font-weight="900" fill="${isFocus ? '#92400E' : '#334155'}">${esc(c.code)}</text>
          <title>${esc(c.flag)} ${esc(c.nameZh)} (${esc(c.nameEn)}) · ${esc(meta.label)}</title>
        </g>
      `;
    })
    .join('');

  return `
    <div class="world-map-wrap">
      <div class="world-map-head">
        <strong style="font-size:13px;color:#0F172A;">🗺️ ${esc(title)}</strong>
        <div class="world-map-legend">
          <span class="legend-dot"><i style="background:#58CC02"></i>免签</span>
          <span class="legend-dot"><i style="background:#1CB0F6"></i>落地签</span>
          <span class="legend-dot"><i style="background:#FF9600"></i>电子签/eTA</span>
          <span class="legend-dot"><i style="background:#94A3B8"></i>需签</span>
          <span class="legend-dot"><i style="background:#FFC800"></i>当前锚点</span>
        </div>
      </div>
      <svg class="world-map-svg" viewBox="0 0 1000 470" role="img" aria-label="世界签证分布地图">
        <!-- Soft ocean grid -->
        <rect x="0" y="0" width="1000" height="470" rx="16" fill="#EDF7FF" />
        <line x1="0" y1="235" x2="1000" y2="235" stroke="#DBEAFE" stroke-dasharray="6 6" />
        <line x1="500" y1="0" x2="500" y2="470" stroke="#DBEAFE" stroke-dasharray="6 6" />

        <!-- Stylized Arara Cartoon Continents -->
        <g fill="#FFFFFF" stroke="#CBE3F7" stroke-width="2.2" stroke-linejoin="round">
          <!-- North & Central America -->
          <path d="M90,95 C140,65 250,62 308,95 C325,118 302,155 270,185 C255,212 248,242 252,272 L226,274 C210,248 186,236 168,215 C146,192 126,158 96,136 Z" />
          <!-- South America -->
          <path d="M262,278 C295,274 342,296 364,330 C374,358 348,402 316,435 C295,442 280,418 274,388 C264,350 250,316 262,278 Z" />
          <!-- Europe -->
          <path d="M446,118 C472,88 538,76 584,96 C606,118 594,162 566,184 C534,196 492,196 454,186 C440,164 438,136 446,118 Z" />
          <!-- Africa -->
          <path d="M456,214 C502,202 562,212 590,244 C612,282 598,352 562,412 C536,426 510,404 494,368 C476,326 444,268 456,214 Z" />
          <!-- Middle East + Asia -->
          <path d="M582,112 C666,86 798,94 878,138 C908,166 894,218 854,244 C824,274 794,308 756,304 C724,292 698,278 674,254 C642,248 606,246 582,226 C570,192 568,144 582,112 Z" />
          <!-- Indonesia / Maritime SE Asia -->
          <path d="M766,312 C798,308 830,312 848,324 C832,334 796,334 764,324 Z" />
          <!-- Australia & NZ -->
          <path d="M806,348 C846,338 892,350 904,382 C904,408 872,424 836,418 C806,410 792,374 806,348 Z" />
          <path d="M922,396 C936,392 950,406 944,424 C934,432 918,422 922,396 Z" />
        </g>

        <!-- Interactive 48 Country Nodes -->
        ${nodes}
      </svg>
    </div>
  `;
}
