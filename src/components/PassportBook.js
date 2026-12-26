/**
 * Realistic 3D-Styled Leather Passport Cover Renderer
 * Authentic embossed gold national emblems for major passports + soft glow tone helper for Compare slots.
 */

export function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

const COVER_PALETTES = {
  CN: ['#B82026', '#7F1218'],
  PT: ['#7B1A31', '#4E0E1E'],
  SG: ['#C92528', '#8F1316'],
  BR: ['#184282', '#0D2650'],
  US: ['#1E3762', '#102242'],
  JP: ['#A91D26', '#720F16'],
  CH: ['#CF2027', '#961217'],
  AE: ['#193862', '#0E2240'],
  HK: ['#1D345E', '#102140'],
  GB: ['#172B4D', '#0C1A33'],
  CA: ['#1B3461', '#102040'],
  AU: ['#19335E', '#0E1F3D'],
  NZ: ['#1E2430', '#0F131B'],
  DE: ['#7D1E32', '#4F101E'],
  FR: ['#7D1E32', '#4F101E'],
  ES: ['#7D1E32', '#4F101E'],
  IT: ['#7D1E32', '#4F101E'],
  MY: ['#B61E27', '#7E1218'],
  KR: ['#193A72', '#0E244C'],
  TH: ['#7B2231', '#4F131E'],
  MX: ['#18533B', '#0E3626'],
  SA: ['#145335', '#0B3521'],
  ID: ['#18564B', '#0E3830'],
};

export function getPassportGlowTone(country) {
  const code = String(country?.code || '').toUpperCase();
  const cover = String(country?.coverColor || '').toLowerCase();
  if (['CN', 'SG', 'JP', 'CH', 'MY'].includes(code) || cover === 'red') return 'red';
  if (['PT', 'DE', 'FR', 'ES', 'IT', 'TH'].includes(code)) return 'burgundy';
  if (['MX', 'SA', 'ID'].includes(code) || cover === 'green') return 'green';
  return 'navy';
}

function renderCountryEmblemSvg(code) {
  switch (code) {
    case 'CN':
      return `
        <svg viewBox="0 0 36 36" width="28" height="28" aria-hidden="true">
          <circle cx="18" cy="18" r="13.5" fill="none" stroke="#F4D37A" stroke-width="1.4" stroke-dasharray="2.2 1.2"/>
          <circle cx="18" cy="18" r="10.2" fill="rgba(244,211,122,0.12)" stroke="#F4D37A" stroke-width="1.1"/>
          <polygon points="18,9.5 19,12 21.6,12 19.5,13.5 20.3,16 18,14.5 15.7,16 16.5,13.5 14.4,12 17,12" fill="#FDE68A"/>
          <circle cx="13.2" cy="14.2" r="1" fill="#FDE68A"/>
          <circle cx="22.8" cy="14.2" r="1" fill="#FDE68A"/>
          <circle cx="11.5" cy="17.5" r="0.9" fill="#FDE68A"/>
          <circle cx="24.5" cy="17.5" r="0.9" fill="#FDE68A"/>
          <path d="M11.5 23h13v-3.2h-13V23zm1.5-4.2h10l-1.2-2h-7.6l-1.2 2z" fill="#F4D37A"/>
          <path d="M13 26.5c2.2 1.3 7.8 1.3 10 0" fill="none" stroke="#F4D37A" stroke-width="1.8" stroke-linecap="round"/>
        </svg>
      `;
    case 'US':
      return `
        <svg viewBox="0 0 36 36" width="28" height="28" aria-hidden="true">
          <path d="M5 13c4-1.5 8-1 13 2 5-3 9-3.5 13-2-2 3.5-4.5 5.5-8 6.5l-5 2.5-5-2.5c-3.5-1-6-3-8-6.5z" fill="rgba(244,211,122,0.88)"/>
          <circle cx="18" cy="10.5" r="2.2" fill="#FDE68A"/>
          <path d="M14.2 15h7.6v6.2c0 2.6-1.8 4.4-3.8 5.2-2-.8-3.8-2.6-3.8-5.2V15z" fill="#1E3762" stroke="#FDE68A" stroke-width="1.1"/>
          <line x1="16.2" y1="17.8" x2="16.2" y2="23.5" stroke="#FDE68A" stroke-width="0.9"/>
          <line x1="18" y1="17.8" x2="18" y2="24.4" stroke="#FDE68A" stroke-width="0.9"/>
          <line x1="19.8" y1="17.8" x2="19.8" y2="23.5" stroke="#FDE68A" stroke-width="0.9"/>
          <path d="M11 25.5l4-2M25 25.5l-4-2M15 28.5h6" stroke="#F4D37A" stroke-width="1.1" stroke-linecap="round"/>
          <circle cx="18" cy="5.8" r="0.8" fill="#FDE68A"/>
          <circle cx="15" cy="6.6" r="0.7" fill="#FDE68A"/>
          <circle cx="21" cy="6.6" r="0.7" fill="#FDE68A"/>
        </svg>
      `;
    case 'HK':
      return `
        <svg viewBox="0 0 36 36" width="28" height="28" aria-hidden="true">
          <circle cx="18" cy="18" r="13" fill="none" stroke="#F4D37A" stroke-width="1.3"/>
          <circle cx="18" cy="18" r="10.2" fill="none" stroke="#F4D37A" stroke-width="0.8" stroke-dasharray="1.8 1.4"/>
          <g fill="#FDE68A" transform="translate(18 18)">
            <path d="M0,-8.2 C2.8,-6.5 3.4,-3 0.6,-0.6 C-1.4,-2.4 -2,-5.6 0,-8.2 Z" transform="rotate(0)"/>
            <path d="M0,-8.2 C2.8,-6.5 3.4,-3 0.6,-0.6 C-1.4,-2.4 -2,-5.6 0,-8.2 Z" transform="rotate(72)"/>
            <path d="M0,-8.2 C2.8,-6.5 3.4,-3 0.6,-0.6 C-1.4,-2.4 -2,-5.6 0,-8.2 Z" transform="rotate(144)"/>
            <path d="M0,-8.2 C2.8,-6.5 3.4,-3 0.6,-0.6 C-1.4,-2.4 -2,-5.6 0,-8.2 Z" transform="rotate(216)"/>
            <path d="M0,-8.2 C2.8,-6.5 3.4,-3 0.6,-0.6 C-1.4,-2.4 -2,-5.6 0,-8.2 Z" transform="rotate(288)"/>
          </g>
          <circle cx="18" cy="18" r="1.5" fill="#1D345E"/>
        </svg>
      `;
    case 'JP':
      return `
        <svg viewBox="0 0 36 36" width="28" height="28" aria-hidden="true">
          <g transform="translate(18 18)" stroke="#FDE68A" stroke-width="2" stroke-linecap="round">
            <line y1="-11" y2="11"/><line x1="-11" x2="11"/>
            <line x1="-7.8" y1="-7.8" x2="7.8" y2="7.8"/><line x1="7.8" y1="-7.8" x2="-7.8" y2="7.8"/>
            <line x1="-4.2" y1="-10.1" x2="4.2" y2="10.1"/><line x1="4.2" y1="-10.1" x2="-4.2" y2="10.1"/>
            <line x1="-10.1" y1="-4.2" x2="10.1" y2="4.2"/><line x1="10.1" y1="-4.2" x2="-10.1" y2="4.2"/>
          </g>
          <circle cx="18" cy="18" r="3.4" fill="#FDE68A" stroke="#8F1316" stroke-width="1"/>
        </svg>
      `;
    case 'PT':
      return `
        <svg viewBox="0 0 36 36" width="28" height="28" aria-hidden="true">
          <circle cx="18" cy="18" r="12" fill="none" stroke="#F4D37A" stroke-width="1.3"/>
          <ellipse cx="18" cy="18" rx="6" ry="12" fill="none" stroke="#F4D37A" stroke-width="1"/>
          <line x1="7.5" y1="12" x2="28.5" y2="24" stroke="#F4D37A" stroke-width="1.2"/>
          <path d="M13.5 12h9v8c0 3-2 5-4.5 6-2.5-1-4.5-3-4.5-6v-8z" fill="#7B1A31" stroke="#FDE68A" stroke-width="1.3"/>
          <circle cx="18" cy="17.5" r="1.4" fill="#FDE68A"/>
        </svg>
      `;
    case 'SG':
      return `
        <svg viewBox="0 0 36 36" width="28" height="28" aria-hidden="true">
          <path d="M12.5 10.5h11v9.5c0 4-2.5 6.8-5.5 8-3-1.2-5.5-4-5.5-8v-9.5z" fill="rgba(244,211,122,0.16)" stroke="#FDE68A" stroke-width="1.4"/>
          <path d="M17.5 14a3.6 3.6 0 1 0 0 7.2 2.8 2.8 0 1 1 0-7.2z" fill="#FDE68A"/>
          <circle cx="19.8" cy="16.2" r="0.9" fill="#FDE68A"/>
          <circle cx="21.4" cy="17.7" r="0.9" fill="#FDE68A"/>
          <circle cx="19.8" cy="19.4" r="0.9" fill="#FDE68A"/>
          <path d="M7 15c1.5 3.5 2 7 4 9M29 15c-1.5 3.5-2 7-4 9" fill="none" stroke="#F4D37A" stroke-width="1.3" stroke-linecap="round"/>
        </svg>
      `;
    default:
      return `
        <svg viewBox="0 0 36 36" width="26" height="26" aria-hidden="true">
          <circle cx="18" cy="18" r="12" fill="none" stroke="#F4D37A" stroke-width="1.3"/>
          <circle cx="18" cy="18" r="8.6" fill="none" stroke="#F4D37A" stroke-width="0.9" stroke-dasharray="2 1.6"/>
          <ellipse cx="18" cy="18" rx="4.8" ry="11.6" fill="none" stroke="#F4D37A" stroke-width="1"/>
          <line x1="6.4" y1="18" x2="29.6" y2="18" stroke="#F4D37A" stroke-width="1"/>
          <line x1="8.5" y1="12.5" x2="27.5" y2="12.5" stroke="#F4D37A" stroke-width="0.8"/>
          <line x1="8.5" y1="23.5" x2="27.5" y2="23.5" stroke="#F4D37A" stroke-width="0.8"/>
        </svg>
      `;
  }
}

export function renderPassportBook(country, size = 'md') {
  const code = String(country?.code || 'GL').toUpperCase();
  const baseHex = country?.coverHex || '#1B3B73';
  const [cTop, cBot] = COVER_PALETTES[code] || [baseHex, shadeHex(baseHex, -32)];
  const cls = size === 'lg' ? 'passport-book lg' : size === 'sm' ? 'passport-book sm' : 'passport-book';

  return `
    <div class="${cls}" style="background: linear-gradient(155deg, ${esc(cTop)} 0%, ${esc(cBot)} 100%);" aria-label="${esc(country?.nameZh || code)}护照封面">
      <div class="pb-top">PASSPORT</div>
      <div class="pb-crest">${renderCountryEmblemSvg(code)}</div>
      <div class="pb-chip-row">
        <span class="pb-code">${esc(code)}</span>
        <span class="pb-chip-ico" aria-hidden="true"></span>
      </div>
    </div>
  `;
}

export function shadeHex(hex, amount) {
  const clean = String(hex || '#163A70').replace('#', '');
  if (clean.length !== 6) return '#0F172A';
  const num = parseInt(clean, 16);
  const r = Math.max(0, Math.min(255, ((num >> 16) & 255) + amount));
  const g = Math.max(0, Math.min(255, ((num >> 8) & 255) + amount));
  const b = Math.max(0, Math.min(255, (num & 255) + amount));
  return `#${((1 << 24) + (r << 16) + (g << 8) + b).toString(16).slice(1)}`;
}
