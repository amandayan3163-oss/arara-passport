/**
 * Crisp Rounded Vector SVG Country Flags (Zero reliance on missing Windows emoji flags!)
 * Supports bespoke vector flags for key/core countries + accurate tricolor/bicolor patterns across all 50 core profiles.
 */

import { esc } from './PassportBook.js';

const FLAG_PATTERNS = {
  // Bespoke iconic flags
  CN: () => `
    <rect width="36" height="24" fill="#DE2910"/>
    <polygon points="7,4.2 8.1,7.5 11.5,7.5 8.7,9.5 9.8,12.8 7,10.8 4.2,12.8 5.3,9.5 2.5,7.5 5.9,7.5" fill="#FFDE00"/>
    <circle cx="13.5" cy="3.8" r="1.1" fill="#FFDE00"/><circle cx="15.4" cy="6.2" r="1.1" fill="#FFDE00"/>
    <circle cx="15.3" cy="9.4" r="1.1" fill="#FFDE00"/><circle cx="13.3" cy="11.8" r="1.1" fill="#FFDE00"/>
  `,
  BR: () => `
    <rect width="36" height="24" fill="#009B3A"/>
    <polygon points="18,3 32.5,12 18,21 3.5,12" fill="#FEDF00"/>
    <circle cx="18" cy="12" r="5.4" fill="#002776"/>
    <path d="M12.8,11.2 Q18,9.2 23.2,13" fill="none" stroke="#FFFFFF" stroke-width="1.3"/>
  `,
  PT: () => `
    <rect width="14.4" height="24" fill="#006600"/>
    <rect x="14.4" width="21.6" height="24" fill="#FF0000"/>
    <circle cx="14.4" cy="12" r="4.8" fill="#FFCC00" stroke="#D4A000" stroke-width="0.6"/>
    <rect x="12.6" y="9.8" width="3.6" height="4.4" rx="1.2" fill="#FFFFFF" stroke="#CC0000" stroke-width="0.8"/>
  `,
  SG: () => `
    <rect width="36" height="12" fill="#EF3340"/>
    <rect y="12" width="36" height="12" fill="#FFFFFF"/>
    <circle cx="9.2" cy="6" r="3.8" fill="#FFFFFF"/>
    <circle cx="10.6" cy="6" r="3.4" fill="#EF3340"/>
    <circle cx="11.8" cy="4.4" r="0.7" fill="#FFFFFF"/><circle cx="13.4" cy="5.5" r="0.7" fill="#FFFFFF"/>
    <circle cx="12.8" cy="7.3" r="0.7" fill="#FFFFFF"/><circle cx="10.8" cy="7.3" r="0.7" fill="#FFFFFF"/>
    <circle cx="10.2" cy="5.5" r="0.7" fill="#FFFFFF"/>
  `,
  JP: () => `
    <rect width="36" height="24" fill="#FFFFFF"/>
    <circle cx="18" cy="12" r="6.5" fill="#BC002D"/>
  `,
  KR: () => `
    <rect width="36" height="24" fill="#FFFFFF"/>
    <circle cx="18" cy="12" r="5.6" fill="#CD2E3A"/>
    <path d="M12.4,12 A5.6,5.6 0 0,0 23.6,12 A2.8,2.8 0 0,0 18,12 A2.8,2.8 0 0,1 12.4,12 Z" fill="#0047A0"/>
    <rect x="7" y="5" width="4" height="1.2" transform="rotate(-35 9 5.6)" fill="#111827"/>
    <rect x="25" y="5" width="4" height="1.2" transform="rotate(35 27 5.6)" fill="#111827"/>
    <rect x="7" y="17.8" width="4" height="1.2" transform="rotate(35 9 18.4)" fill="#111827"/>
    <rect x="25" y="17.8" width="4" height="1.2" transform="rotate(-35 27 18.4)" fill="#111827"/>
  `,
  US: () => `
    <rect width="36" height="24" fill="#B22234"/>
    <path d="M0,3.7H36 M0,7.4H36 M0,11.1H36 M0,14.8H36 M0,18.5H36 M0,22.2H36" stroke="#FFFFFF" stroke-width="1.85"/>
    <rect width="15.5" height="12.8" fill="#3C3B6E"/>
    <circle cx="3.5" cy="3.2" r="0.8" fill="#FFF"/><circle cx="7.7" cy="3.2" r="0.8" fill="#FFF"/><circle cx="11.9" cy="3.2" r="0.8" fill="#FFF"/>
    <circle cx="5.6" cy="6.4" r="0.8" fill="#FFF"/><circle cx="9.8" cy="6.4" r="0.8" fill="#FFF"/>
    <circle cx="3.5" cy="9.6" r="0.8" fill="#FFF"/><circle cx="7.7" cy="9.6" r="0.8" fill="#FFF"/><circle cx="11.9" cy="9.6" r="0.8" fill="#FFF"/>
  `,
  GB: () => `
    <rect width="36" height="24" fill="#012169"/>
    <path d="M0,0 L36,24 M36,0 L0,24" stroke="#FFFFFF" stroke-width="4.2"/>
    <path d="M0,0 L36,24 M36,0 L0,24" stroke="#C8102E" stroke-width="2.2"/>
    <path d="M18,0 V24 M0,12 H36" stroke="#FFFFFF" stroke-width="6.6"/>
    <path d="M18,0 V24 M0,12 H36" stroke="#C8102E" stroke-width="3.8"/>
  `,
  AE: () => `
    <rect width="36" height="8" fill="#00732F"/>
    <rect y="8" width="36" height="8" fill="#FFFFFF"/>
    <rect y="16" width="36" height="8" fill="#000000"/>
    <rect width="9.5" height="24" fill="#FF0000"/>
  `,
  HK: () => `
    <rect width="36" height="24" fill="#DE2910"/>
    <circle cx="18" cy="12" r="5.5" fill="none" stroke="#FFFFFF" stroke-width="2.4" stroke-dasharray="4.2 2.7"/>
    <circle cx="18" cy="12" r="1.8" fill="#FFFFFF"/>
  `,
  TW: () => `
    <rect width="36" height="24" fill="#FE0000"/>
    <rect width="18" height="12" fill="#000095"/>
    <circle cx="9" cy="6" r="3.4" fill="#FFFFFF"/>
  `,
  MO: () => `
    <rect width="36" height="24" fill="#00785E"/>
    <circle cx="18" cy="11.5" r="4.8" fill="#FFFFFF" opacity="0.95"/>
    <rect x="11" y="16.8" width="14" height="1.8" rx="0.9" fill="#FFFFFF"/>
    <circle cx="18" cy="5.2" r="0.9" fill="#FFDE00"/>
  `,
  CH: () => `
    <rect width="36" height="24" fill="#DA291C"/>
    <rect x="15.4" y="5" width="5.2" height="14" fill="#FFFFFF"/>
    <rect x="11" y="9.4" width="14" height="5.2" fill="#FFFFFF"/>
  `,
  CA: () => `
    <rect width="9" height="24" fill="#FF0000"/>
    <rect x="9" width="18" height="24" fill="#FFFFFF"/>
    <rect x="27" width="9" height="24" fill="#FF0000"/>
    <polygon points="18,5 20,9.5 23,9 20.8,12.5 22,15 18,14 14,15 15.2,12.5 13,9 16,9.5" fill="#FF0000"/>
    <rect x="17.3" y="14" width="1.4" height="4.5" fill="#FF0000"/>
  `,
  ES: () => `
    <rect width="36" height="6" fill="#AA151B"/>
    <rect y="6" width="36" height="12" fill="#F1BF00"/>
    <rect y="18" width="36" height="6" fill="#AA151B"/>
    <rect x="8.5" y="9" width="3.8" height="6" rx="1.2" fill="#AA151B"/>
  `,
  TH: () => `
    <rect width="36" height="4" fill="#A51931"/>
    <rect y="4" width="36" height="4" fill="#F4F5F8"/>
    <rect y="8" width="36" height="8" fill="#2D2A4A"/>
    <rect y="16" width="36" height="4" fill="#F4F5F8"/>
    <rect y="20" width="36" height="4" fill="#A51931"/>
  `,
  MY: () => `
    <rect width="36" height="24" fill="#CC0001"/>
    <path d="M0,3.5H36 M0,8.5H36 M0,13.5H36 M0,18.5H36 M0,22.5H36" stroke="#FFFFFF" stroke-width="2.1"/>
    <rect width="18" height="13" fill="#010066"/>
    <circle cx="7.6" cy="6.5" r="3.6" fill="#FFCC00"/><circle cx="8.9" cy="6.5" r="3" fill="#010066"/>
    <circle cx="12.5" cy="6.5" r="1.9" fill="#FFCC00"/>
  `,
  AU: () => `
    <rect width="36" height="24" fill="#00008B"/>
    <path d="M0,0 L16,11 M16,0 L0,11" stroke="#FFFFFF" stroke-width="2.2"/>
    <path d="M8,0 V11 M0,5.5 H16" stroke="#FFFFFF" stroke-width="3.4"/>
    <path d="M8,0 V11 M0,5.5 H16" stroke="#FF0000" stroke-width="1.8"/>
    <circle cx="8" cy="17.5" r="2.1" fill="#FFFFFF"/>
    <circle cx="26" cy="7" r="1.2" fill="#FFFFFF"/><circle cx="29" cy="11" r="1.2" fill="#FFFFFF"/>
    <circle cx="26" cy="17" r="1.4" fill="#FFFFFF"/><circle cx="22.5" cy="11.5" r="1.1" fill="#FFFFFF"/>
  `,
  NZ: () => `
    <rect width="36" height="24" fill="#00247D"/>
    <path d="M0,0 L16,11 M16,0 L0,11" stroke="#FFFFFF" stroke-width="2.2"/>
    <path d="M8,0 V11 M0,5.5 H16" stroke="#CC142B" stroke-width="2"/>
    <circle cx="26" cy="6.5" r="1.3" fill="#CC142B" stroke="#FFF" stroke-width="0.6"/>
    <circle cx="29.5" cy="11.5" r="1.3" fill="#CC142B" stroke="#FFF" stroke-width="0.6"/>
    <circle cx="26" cy="17.5" r="1.4" fill="#CC142B" stroke="#FFF" stroke-width="0.6"/>
    <circle cx="22.5" cy="11.5" r="1.2" fill="#CC142B" stroke="#FFF" stroke-width="0.6"/>
  `,
  GR: () => `
    <rect width="36" height="24" fill="#0D5EAF"/>
    <path d="M0,4H36 M0,9.3H36 M0,14.6H36 M0,20H36" stroke="#FFFFFF" stroke-width="2.6"/>
    <rect width="13.5" height="13.5" fill="#0D5EAF"/>
    <path d="M6.75,0 V13.5 M0,6.75 H13.5" stroke="#FFFFFF" stroke-width="2.7"/>
  `,
  SE: () => `
    <rect width="36" height="24" fill="#006AA7"/>
    <rect x="10" width="4.5" height="24" fill="#FECC02"/>
    <rect y="9.8" width="36" height="4.5" fill="#FECC02"/>
  `,
  NO: () => `
    <rect width="36" height="24" fill="#BA0C2F"/>
    <rect x="9.5" width="5.2" height="24" fill="#FFFFFF"/>
    <rect y="9.4" width="36" height="5.2" fill="#FFFFFF"/>
    <rect x="10.8" width="2.6" height="24" fill="#00205B"/>
    <rect y="10.7" width="36" height="2.6" fill="#00205B"/>
  `,
  IS: () => `
    <rect width="36" height="24" fill="#02529C"/>
    <rect x="9.5" width="5.2" height="24" fill="#FFFFFF"/>
    <rect y="9.4" width="36" height="5.2" fill="#FFFFFF"/>
    <rect x="10.8" width="2.6" height="24" fill="#DC1E35"/>
    <rect y="10.7" width="36" height="2.6" fill="#DC1E35"/>
  `,
  TR: () => `
    <rect width="36" height="24" fill="#E30A17"/>
    <circle cx="14.5" cy="12" r="5.5" fill="#FFFFFF"/>
    <circle cx="16.1" cy="12" r="4.4" fill="#E30A17"/>
    <polygon points="22,9.5 23,12.5 20.4,10.7 23.6,10.7 21,12.5" fill="#FFFFFF"/>
  `,
  CY: () => `
    <rect width="36" height="24" fill="#FFFFFF"/>
    <path d="M11,13.5 L16,9.5 L23,9.5 L26,7.5 L24,13.5 L17,15 Z" fill="#D57800"/>
    <path d="M13,17.5 Q18,20 23,17.5" fill="none" stroke="#4E5B31" stroke-width="1.6"/>
  `,
  MT: () => `
    <rect width="18" height="24" fill="#FFFFFF"/>
    <rect x="18" width="18" height="24" fill="#CF142B"/>
    <path d="M5,3.5 V7.5 M3,5.5 H7" stroke="#9CA3AF" stroke-width="1.5"/>
  `,
  MV: () => `
    <rect width="36" height="24" fill="#D21034"/>
    <rect x="6" y="5" width="24" height="14" fill="#007E3A"/>
    <circle cx="19.2" cy="12" r="3.8" fill="#FFFFFF"/>
    <circle cx="20.6" cy="12" r="3.4" fill="#007E3A"/>
  `,
  VN: () => `
    <rect width="36" height="24" fill="#DA251D"/>
    <polygon points="18,5.5 19.8,10.8 25.2,10.8 20.8,14 22.4,19.2 18,16 13.6,19.2 15.2,14 10.8,10.8 16.2,10.8" fill="#FFFF00"/>
  `,
  SA: () => `
    <rect width="36" height="24" fill="#006C35"/>
    <rect x="9" y="8.5" width="18" height="3" rx="1.5" fill="#FFFFFF" opacity="0.9"/>
    <rect x="11" y="14.5" width="14" height="1.6" rx="0.8" fill="#FFFFFF"/>
  `,
  QA: () => `
    <rect width="36" height="24" fill="#8A1538"/>
    <polygon points="0,0 11,0 14,3 11,6 14,9 11,12 14,15 11,18 14,21 11,24 0,24" fill="#FFFFFF"/>
  `,
  ZA: () => `
    <rect width="36" height="12" fill="#E03C31"/>
    <rect y="12" width="36" height="12" fill="#001489"/>
    <path d="M0,0 L16,12 L0,24" fill="#000000" stroke="#FFB81C" stroke-width="2.5"/>
    <path d="M0,2 L15,12 L0,22 M14,12 H36" fill="none" stroke="#FFFFFF" stroke-width="5"/>
    <path d="M0,2 L15,12 L0,22 M14,12 H36" fill="none" stroke="#007749" stroke-width="3.2"/>
  `,
  IN: () => `
    <rect width="36" height="8" fill="#FF9933"/>
    <rect y="8" width="36" height="8" fill="#FFFFFF"/>
    <rect y="16" width="36" height="8" fill="#138808"/>
    <circle cx="18" cy="12" r="2.8" fill="none" stroke="#000080" stroke-width="1.2"/>
  `,
  PA: () => `
    <rect width="18" height="12" fill="#FFFFFF"/><rect x="18" width="18" height="12" fill="#DA121A"/>
    <rect y="12" width="18" height="12" fill="#072357"/><rect x="18" y="12" width="18" height="12" fill="#FFFFFF"/>
    <circle cx="9" cy="6" r="2" fill="#072357"/><circle cx="27" cy="18" r="2" fill="#DA121A"/>
  `,
  CL: () => `
    <rect width="36" height="12" fill="#FFFFFF"/>
    <rect y="12" width="36" height="12" fill="#D52B1E"/>
    <rect width="12" height="12" fill="#0039A6"/>
    <circle cx="6" cy="6" r="2.2" fill="#FFFFFF"/>
  `,
  PH: () => `
    <rect width="36" height="12" fill="#0038A8"/>
    <rect y="12" width="36" height="12" fill="#CE1126"/>
    <polygon points="0,0 16,12 0,24" fill="#FFFFFF"/>
    <circle cx="5.5" cy="12" r="2.4" fill="#FCD116"/>
  `,
  KN: () => `
    <polygon points="0,0 36,0 0,24" fill="#009E49"/>
    <polygon points="36,0 36,24 0,24" fill="#CE1126"/>
    <line x1="0" y1="24" x2="36" y2="0" stroke="#FCD116" stroke-width="7"/>
    <line x1="0" y1="24" x2="36" y2="0" stroke="#000000" stroke-width="4.6"/>
    <circle cx="13" cy="15.3" r="1.4" fill="#FFFFFF"/><circle cx="23" cy="8.7" r="1.4" fill="#FFFFFF"/>
  `,
  SC: () => `
    <polygon points="0,24 0,0 12,0" fill="#003F87"/>
    <polygon points="0,24 12,0 24,0" fill="#FCD856"/>
    <polygon points="0,24 24,0 36,0 36,8" fill="#D62828"/>
    <polygon points="0,24 36,8 36,16" fill="#FFFFFF"/>
    <polygon points="0,24 36,16 36,24" fill="#007A3D"/>
  `,
};

// Horizontal & vertical tricolors / bicolors
const H_TRICOLORS = {
  DE: ['#000000', '#DD0000', '#FFCE00'],
  NL: ['#AE1C28', '#FFFFFF', '#21468B'],
  AT: ['#ED2939', '#FFFFFF', '#ED2939'],
  RU: ['#FFFFFF', '#0039A6', '#D52B1E'],
  AR: ['#74ACDF', '#FFFFFF', '#74ACDF'],
  PY: ['#D52B1E', '#FFFFFF', '#0038A8'],
  CR: ['#002B7F', '#CE1126', '#002B7F'],
  CO: ['#FCD116', '#003893', '#CE1126'],
  HU: ['#CD2A3E', '#FFFFFF', '#436F4D'],
  BG: ['#FFFFFF', '#00966E', '#D62612'],
};

const V_TRICOLORS = {
  FR: ['#002395', '#FFFFFF', '#ED2939'],
  IT: ['#009246', '#FFFFFF', '#CE2B37'],
  IE: ['#169B62', '#FFFFFF', '#FF883E'],
  MX: ['#006847', '#FFFFFF', '#CE1126'],
  BE: ['#000000', '#FDDA24', '#EF3340'],
  PE: ['#D91023', '#FFFFFF', '#D91023'],
  NG: ['#008751', '#FFFFFF', '#008751'],
};

const H_BICOLORS = {
  ID: ['#FF0000', '#FFFFFF'],
  PL: ['#FFFFFF', '#DC143C'],
  MC: ['#CE1126', '#FFFFFF'],
  UA: ['#0057B7', '#FFD700'],
};

export function renderFlagSvg(code, size = 'md') {
  const c = String(code || '').toUpperCase();
  const dims =
    size === 'lg'
      ? { w: 48, h: 32, r: 8 }
      : size === 'sm'
      ? { w: 24, h: 16, r: 4.5 }
      : size === 'xs'
      ? { w: 20, h: 14, r: 3.5 }
      : { w: 38, h: 26, r: 6.5 };

  let inner = '';
  if (FLAG_PATTERNS[c]) {
    inner = FLAG_PATTERNS[c]();
  } else if (c === 'MU') {
    inner = `
      <rect width="36" height="6" fill="#EA2839"/><rect y="6" width="36" height="6" fill="#1A206D"/>
      <rect y="12" width="36" height="6" fill="#FFD500"/><rect y="18" width="36" height="6" fill="#00A551"/>
    `;
  } else if (c === 'UY') {
    inner = `
      <rect width="36" height="24" fill="#FFFFFF"/>
      <path d="M0,4H36 M0,9.5H36 M0,15H36 M0,20.5H36" stroke="#0038A8" stroke-width="2.4"/>
      <rect width="13" height="12" fill="#FFFFFF"/>
      <circle cx="6.5" cy="6" r="3" fill="#FCD116"/>
    `;
  } else if (H_TRICOLORS[c]) {
    const [c1, c2, c3] = H_TRICOLORS[c];
    inner = `
      <rect width="36" height="8" fill="${c1}"/>
      <rect y="8" width="36" height="8" fill="${c2}"/>
      <rect y="16" width="36" height="8" fill="${c3}"/>
      ${c === 'AR' ? '<circle cx="18" cy="12" r="2.2" fill="#F6B40E"/>' : ''}
      ${c === 'PY' ? '<circle cx="18" cy="12" r="2" fill="#FCD116" stroke="#009B3A" stroke-width="0.7"/>' : ''}
    `;
  } else if (V_TRICOLORS[c]) {
    const [c1, c2, c3] = V_TRICOLORS[c];
    inner = `
      <rect width="12" height="24" fill="${c1}"/>
      <rect x="12" width="12" height="24" fill="${c2}"/>
      <rect x="24" width="12" height="24" fill="${c3}"/>
      ${c === 'MX' ? '<circle cx="18" cy="12" r="2.3" fill="#784F21"/>' : ''}
    `;
  } else if (H_BICOLORS[c]) {
    const [c1, c2] = H_BICOLORS[c];
    inner = `<rect width="36" height="12" fill="${c1}"/><rect y="12" width="36" height="12" fill="${c2}"/>`;
  } else {
    inner = `
      <rect width="36" height="24" fill="#1E6AD4"/>
      <rect y="16" width="36" height="8" fill="#0F4FA8"/>
      <text x="18" y="15.5" text-anchor="middle" fill="#FFFFFF" font-family="ui-monospace,sans-serif" font-size="11" font-weight="800">${esc(c.slice(0, 2) || 'GL')}</text>
    `;
  }

  return `
    <span class="flag-svg-wrap flag-${size}" style="width:${dims.w}px;height:${dims.h}px;border-radius:${dims.r}px;" aria-hidden="true">
      <svg viewBox="0 0 36 24" width="${dims.w}" height="${dims.h}" preserveAspectRatio="none" style="display:block;border-radius:${dims.r}px;">
        ${inner}
      </svg>
    </span>
  `;
}
