/**
 * ARARA GLOBAL 2.0 — Borderless Color-Block World Map (Deep Navy Terminal + Zero Country Strokes!)
 * Strictly distinguishes VF / VOA / ETA / EVISA / VR / SELF / UNVERIFIED.
 */

import { esc } from './PassportBook.js';
import { VISA_META } from '../services/visaService.js';
import { BACKDROP_LANDMASSES, COUNTRY_SHAPES } from '../data/world_map_shapes.js';

const FILL_MAP = {
  SELF: '#FBBF24',
  VF: '#34D399',
  VOA: '#38BDF8',
  ETA: '#F59E0B',
  EVISA: '#A78BFA',
  VR: '#334155',
  UNVERIFIED: '#1E293B',
};

export function renderWorldMapSvg({
  anchorCode = 'CN',
  selectedCode = null,
  countries,
  statusResolver,
  title = '无边界色块世界地图（点击任意国家呼出侧滑抽屉）',
  showIslandFallback = true,
}) {
  const activeSel = selectedCode || anchorCode;
  const selShape = COUNTRY_SHAPES[activeSel];

  const backdropPaths = BACKDROP_LANDMASSES.map(
    (d) => `<path d="${d}" fill="#13233E" stroke="none" stroke-width="0" />`
  ).join('');

  const countryPaths = countries
    .map((c) => {
      const shape = COUNTRY_SHAPES[c.code];
      if (!shape) return '';
      const st = statusResolver(c.code);
      const fill = FILL_MAP[st] || FILL_MAP.VR;
      const vm = VISA_META[st] || VISA_META.UNVERIFIED;
      const isSelected = c.code === selectedCode;
      return `
        <path
          class="map-country-block ${isSelected ? 'is-selected' : ''}"
          d="${shape.d}"
          fill="${fill}"
          stroke="none"
          stroke-width="0"
          data-map-select="${esc(c.code)}"
          tabindex="0"
          role="button"
          aria-label="${esc(c.nameZh)}（${esc(vm.label)}）"
        >
          <title>${esc(c.nameZh)} (${esc(c.code)}) · ${esc(vm.label)}</title>
        </path>
      `;
    })
    .join('');

  let pulseOverlay = '';
  if (selShape && selectedCode) {
    const [cx, cy] = selShape.c;
    const selCountry = countries.find((x) => x.code === selectedCode);
    pulseOverlay = `
      <g class="map-selection-fx" transform="translate(${cx}, ${cy})" pointer-events="none">
        <circle class="map-pulse-ring" cx="0" cy="0" r="14" fill="none" stroke="#38BDF8" stroke-width="2.5" />
        <circle class="map-pulse-ring delay" cx="0" cy="0" r="14" fill="none" stroke="#FBBF24" stroke-width="2.5" />
        <circle cx="0" cy="0" r="4.8" fill="#FBBF24" stroke="#060D1A" stroke-width="2" />
        <g class="map-plane-badge">
          <rect x="10" y="-22" width="80" height="22" rx="11" fill="#060D1A" stroke="#38BDF8" stroke-width="1.2" />
          <text x="50" y="-8" text-anchor="middle" fill="#F1F5F9" font-size="10.5" font-weight="800">✈ ${esc(selCountry ? selCountry.nameZh : selectedCode)}</text>
        </g>
      </g>
    `;
  }

  const islands = countries.filter((c) => c.isIslandHub);
  const islandStrip = showIslandFallback
    ? `
      <div class="island-fallback-bar">
        <span class="island-lbl">🏝️ 小岛国 / 微缩枢纽兜底点击：</span>
        <div class="island-pills">
          ${islands
            .map((c) => {
              const st = statusResolver(c.code);
              const fill = FILL_MAP[st] || FILL_MAP.VR;
              const isSel = c.code === selectedCode;
              return `
                <button type="button" class="island-chip ${isSel ? 'active' : ''}" data-map-select="${esc(c.code)}">
                  <i class="island-dot" style="background:${fill};"></i>
                  <span>${esc(c.nameZh)}</span>
                </button>
              `;
            })
            .join('')}
        </div>
      </div>
    `
    : '';

  return `
    <div class="world-map-wrap">
      <div class="world-map-head">
        <strong style="font-size:13px;color:#F1F5F9;">🗺️ ${esc(title)}</strong>
        <div class="world-map-legend">
          <span class="legend-dot"><i style="background:#34D399"></i>免签</span>
          <span class="legend-dot"><i style="background:#38BDF8"></i>落地签</span>
          <span class="legend-dot"><i style="background:#F59E0B"></i>eTA</span>
          <span class="legend-dot"><i style="background:#A78BFA"></i>电子签</span>
          <span class="legend-dot"><i style="background:#334155"></i>需签</span>
          <span class="legend-dot"><i style="background:#FBBF24"></i>锚点</span>
        </div>
      </div>
      <svg class="world-map-svg" viewBox="0 0 1000 470" role="img" aria-label="无边界色块签证地图">
        <rect x="0" y="0" width="1000" height="470" rx="16" fill="#071222" />
        <g class="map-backdrop-layer">${backdropPaths}</g>
        <g class="map-countries-layer">${countryPaths}</g>
        ${pulseOverlay}
      </svg>
      ${islandStrip}
    </div>
  `;
}
