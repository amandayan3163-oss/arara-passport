/**
 * Arara Passport — Bright Sky-Pastel Borderless Color-Block World Map (Zero Country Strokes!)
 * Strictly distinguishes VF / VOA / ETA / EVISA / VR / SELF / UNVERIFIED.
 */

import { esc } from './PassportBook.js';
import { VISA_META } from '../services/visaService.js';
import { BACKDROP_LANDMASSES, COUNTRY_SHAPES } from '../data/world_map_shapes.js';

const FILL_MAP = {
  SELF: '#1570EF',
  VF: '#2FB344',
  VOA: '#2394FF',
  ETA: '#F59E0B',
  EVISA: '#8B5CF6',
  VR: '#B9CCE2',
  UNVERIFIED: '#D5E3F2',
};

export function renderWorldMapSvg({
  anchorCode = 'CN',
  selectedCode = null,
  countries,
  statusResolver,
  title = '全球免签色块地图（点击国家查看档案）',
  showIslandFallback = true,
}) {
  const activeSel = selectedCode || anchorCode;
  const selShape = COUNTRY_SHAPES[activeSel];

  const backdropPaths = BACKDROP_LANDMASSES.map(
    (d) => `<path d="${d}" fill="#D2E4F6" stroke="none" stroke-width="0" />`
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
        <circle class="map-pulse-ring" cx="0" cy="0" r="14" fill="none" stroke="#1570EF" stroke-width="2.4" />
        <circle class="map-pulse-ring delay" cx="0" cy="0" r="14" fill="none" stroke="#F59E0B" stroke-width="2.4" />
        <circle cx="0" cy="0" r="4.8" fill="#1570EF" stroke="#FFFFFF" stroke-width="2" />
        <g class="map-plane-badge">
          <rect x="10" y="-22" width="82" height="22" rx="11" fill="#FFFFFF" stroke="#1570EF" stroke-width="1.4" />
          <text x="51" y="-8" text-anchor="middle" fill="#0F172A" font-size="10.5" font-weight="800">✈ ${esc(selCountry ? selCountry.nameZh : selectedCode)}</text>
        </g>
      </g>
    `;
  }

  const islands = countries.filter((c) => c.isIslandHub);
  const islandStrip = showIslandFallback
    ? `
      <div class="island-fallback-bar">
        <span class="island-lbl">🏝️ 岛国与枢纽直达：</span>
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
        <strong class="map-title-txt">🗺️ ${esc(title)}</strong>
        <div class="world-map-legend">
          <span class="legend-dot"><i style="background:#2FB344"></i>免签</span>
          <span class="legend-dot"><i style="background:#2394FF"></i>落地签</span>
          <span class="legend-dot"><i style="background:#F59E0B"></i>eTA</span>
          <span class="legend-dot"><i style="background:#8B5CF6"></i>电子签</span>
          <span class="legend-dot"><i style="background:#B9CCE2"></i>需签</span>
          <span class="legend-dot"><i style="background:#1570EF"></i>本国</span>
        </div>
      </div>
      <svg class="world-map-svg" viewBox="0 0 1000 470" role="img" aria-label="无边界色块签证地图">
        <rect x="0" y="0" width="1000" height="470" rx="16" fill="#E6F3FF" />
        <g class="map-backdrop-layer">${backdropPaths}</g>
        <g class="map-countries-layer">${countryPaths}</g>
        ${pulseOverlay}
      </svg>
      ${islandStrip}
    </div>
  `;
}
