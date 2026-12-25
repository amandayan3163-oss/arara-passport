/**
 * Arara Passport v4.2 — Featured Animated Borderless Color-Block World Map ("护照地图")
 * - Zero country strokes (stroke="none")
 * - Animated curved flight arcs (stroke-dashoffset flow) radiating from anchor passport to key accessible hubs
 * - Expanding sonar pulse rings on anchor & selected destination + floating plane label
 */

import { esc } from './PassportBook.js';
import { VISA_META, isAccessibleStatus } from '../services/visaService.js';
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

const FLIGHT_HUB_CANDIDATES = ['SG', 'JP', 'AE', 'PT', 'BR', 'US', 'AU', 'GB', 'CH', 'TH', 'MV', 'CA'];

export function renderWorldMapSvg({
  anchorCode = 'CN',
  selectedCode = null,
  countries,
  statusResolver,
  title = '全球免签色块地图（点击国家查看档案）',
  showIslandFallback = true,
  showFlightArcs = true,
}) {
  const anchorShape = COUNTRY_SHAPES[anchorCode];
  const selShape = selectedCode ? COUNTRY_SHAPES[selectedCode] : null;

  const backdropPaths = BACKDROP_LANDMASSES.map(
    (d) => `<path d="${d}" fill="#D0E4F7" stroke="none" stroke-width="0" />`
  ).join('');

  const countryPaths = countries
    .map((c) => {
      const shape = COUNTRY_SHAPES[c.code];
      if (!shape) return '';
      const st = statusResolver(c.code);
      const fill = FILL_MAP[st] || FILL_MAP.VR;
      const vm = VISA_META[st] || VISA_META.UNVERIFIED;
      const isSelected = c.code === selectedCode;
      const isAnchor = c.code === anchorCode;
      return `
        <path
          class="map-country-block ${isSelected ? 'is-selected' : ''} ${isAnchor ? 'is-anchor' : ''}"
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

  // Animated curved flight arcs from anchor passport to top accessible hubs
  let flightArcsLayer = '';
  if (showFlightArcs && anchorShape) {
    const [ax, ay] = anchorShape.c;
    const targets = FLIGHT_HUB_CANDIDATES.filter((code) => {
      if (code === anchorCode || !COUNTRY_SHAPES[code]) return false;
      return isAccessibleStatus(statusResolver(code));
    }).slice(0, 6);

    const arcs = targets
      .map((code, idx) => {
        const [tx, ty] = COUNTRY_SHAPES[code].c;
        const mx = (ax + tx) / 2;
        const dist = Math.hypot(tx - ax, ty - ay);
        const lift = Math.min(95, Math.max(28, dist * 0.24));
        const my = Math.max(18, Math.min(ay, ty) - lift);
        const d = `M ${ax.toFixed(1)},${ay.toFixed(1)} Q ${mx.toFixed(1)},${my.toFixed(1)} ${tx.toFixed(1)},${ty.toFixed(1)}`;
        return `
          <path class="map-flight-arc" style="--arc-delay:${idx * 0.28}s;" d="${d}" fill="none" stroke="#1570EF" stroke-width="2" stroke-dasharray="6 6" stroke-linecap="round" opacity="0.72" />
          <circle class="map-hub-dot" cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="3.2" fill="#22C55E" stroke="#FFFFFF" stroke-width="1.4" />
        `;
      })
      .join('');

    flightArcsLayer = `
      <g class="map-flight-layer" pointer-events="none">
        ${arcs}
        <g transform="translate(${ax.toFixed(1)}, ${ay.toFixed(1)})">
          <circle class="map-sonar-ring" cx="0" cy="0" r="14" fill="none" stroke="#1570EF" stroke-width="2.2" />
          <circle class="map-sonar-ring delay" cx="0" cy="0" r="14" fill="none" stroke="#38BDF8" stroke-width="2" />
          <circle cx="0" cy="0" r="5" fill="#1570EF" stroke="#FFFFFF" stroke-width="2" />
        </g>
      </g>
    `;
  }

  let pulseOverlay = '';
  if (selShape && selectedCode) {
    const [cx, cy] = selShape.c;
    const selCountry = countries.find((x) => x.code === selectedCode);
    pulseOverlay = `
      <g class="map-selection-fx" transform="translate(${cx}, ${cy})" pointer-events="none">
        <circle class="map-sonar-ring" cx="0" cy="0" r="16" fill="none" stroke="#F59E0B" stroke-width="2.6" />
        <circle cx="0" cy="0" r="5.2" fill="#F59E0B" stroke="#FFFFFF" stroke-width="2" />
        <g class="map-plane-badge">
          <rect x="10" y="-22" width="84" height="22" rx="11" fill="#FFFFFF" stroke="#1570EF" stroke-width="1.4" />
          <text x="52" y="-8" text-anchor="middle" fill="#0F172A" font-size="10.5" font-weight="800">✈ ${esc(selCountry ? selCountry.nameZh : selectedCode)}</text>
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
          <span class="legend-dot"><i style="background:#1570EF"></i>出发国</span>
        </div>
      </div>
      <svg class="world-map-svg" viewBox="0 0 1000 470" role="img" aria-label="无边界色块护照地图">
        <defs>
          <linearGradient id="mapOceanGrad" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#E1F0FF" />
            <stop offset="100%" stop-color="#EEF7FF" />
          </linearGradient>
        </defs>
        <rect x="0" y="0" width="1000" height="470" rx="16" fill="url(#mapOceanGrad)" />
        <g class="map-backdrop-layer">${backdropPaths}</g>
        <g class="map-countries-layer">${countryPaths}</g>
        ${flightArcsLayer}
        ${pulseOverlay}
      </svg>
      ${islandStrip}
    </div>
  `;
}
