/**
 * Borderless Color-Block Interactive World Map (Zero Country Strokes!)
 * - Pure flat color blocks filled by Visa Status (VF / VOA / ETA / VR / SELF)
 * - stroke="none" stroke-width="0" on every country block
 * - GPU-composited hover lift + selection centroid pulse ring + mini paper-plane badge
 * - Dedicated small-island / micro-hub quick-click fallback strip (Maldives, Singapore, Caribbean, etc.)
 */

import { esc } from './PassportBook.js';
import { VISA_META } from '../engine/scoring.js';
import { BACKDROP_LANDMASSES, COUNTRY_SHAPES } from '../data/world_map_shapes.js';

const FILL_MAP = {
  SELF: '#FFC800',
  VF: '#58CC02',
  VOA: '#1CB0F6',
  ETA: '#FF9600',
  VR: '#CBD5E1',
};

export function renderWorldMapSvg({
  anchorCode = 'CN',
  selectedCode = null,
  countries,
  statusResolver,
  title = '全球无边界签证色块地图（点击任意国家打开侧滑档案）',
  showIslandFallback = true,
}) {
  const activeSel = selectedCode || anchorCode;
  const selShape = COUNTRY_SHAPES[activeSel];

  const backdropPaths = BACKDROP_LANDMASSES.map(
    (d) => `<path d="${d}" fill="#E6EEF7" stroke="none" stroke-width="0" />`
  ).join('');

  const countryPaths = countries
    .map((c) => {
      const shape = COUNTRY_SHAPES[c.code];
      if (!shape) return '';
      const st = statusResolver(c.code);
      const fill = FILL_MAP[st] || FILL_MAP.VR;
      const vm = VISA_META[st] || VISA_META.VR;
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

  // Selected centroid GPU pulse halo (2 pulses then settles) + flying mini paper plane stamp
  let pulseOverlay = '';
  if (selShape && selectedCode) {
    const [cx, cy] = selShape.c;
    const selCountry = countries.find((x) => x.code === selectedCode);
    pulseOverlay = `
      <g class="map-selection-fx" transform="translate(${cx}, ${cy})" pointer-events="none">
        <circle class="map-pulse-ring" cx="0" cy="0" r="14" fill="none" stroke="#1E293B" stroke-width="2.5" />
        <circle class="map-pulse-ring delay" cx="0" cy="0" r="14" fill="none" stroke="#FFC800" stroke-width="2.5" />
        <circle cx="0" cy="0" r="5" fill="#1E293B" stroke="#FFFFFF" stroke-width="2" />
        <g class="map-plane-badge">
          <rect x="10" y="-22" width="76" height="22" rx="11" fill="#1E293B" />
          <text x="48" y="-8" text-anchor="middle" fill="#FFFFFF" font-size="10.5" font-weight="900">✈ ${esc(selCountry ? selCountry.nameZh : selectedCode)}</text>
        </g>
      </g>
    `;
  }

  // Island & micro-hub fallback strip (Maldives, Singapore, Caribbean, HK, Malta, etc.)
  const islands = countries.filter((c) => c.isIslandHub);
  const islandStrip = showIslandFallback
    ? `
      <div class="island-fallback-bar">
        <span class="island-lbl">🏝️ 小岛国 / 枢纽兜底直达：</span>
        <div class="island-pills">
          ${islands
            .map((c) => {
              const st = statusResolver(c.code);
              const fill = FILL_MAP[st] || FILL_MAP.VR;
              const isSel = c.code === selectedCode;
              return `
                <button
                  type="button"
                  class="island-chip ${isSel ? 'active' : ''}"
                  data-map-select="${esc(c.code)}"
                >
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
        <strong style="font-size:13.5px;color:#0F172A;">🗺️ ${esc(title)}</strong>
        <div class="world-map-legend">
          <span class="legend-dot"><i style="background:#58CC02"></i>免签</span>
          <span class="legend-dot"><i style="background:#1CB0F6"></i>落地签</span>
          <span class="legend-dot"><i style="background:#FF9600"></i>电子签/eTA</span>
          <span class="legend-dot"><i style="background:#CBD5E1"></i>需签</span>
          <span class="legend-dot"><i style="background:#FFC800"></i>锚点</span>
        </div>
      </div>
      <svg class="world-map-svg" viewBox="0 0 1000 470" role="img" aria-label="无边界签证色块世界地图">
        <rect x="0" y="0" width="1000" height="470" rx="18" fill="#F0F8FF" />
        <g class="map-backdrop-layer">${backdropPaths}</g>
        <g class="map-countries-layer">${countryPaths}</g>
        ${pulseOverlay}
      </svg>
      ${islandStrip}
    </div>
  `;
}
