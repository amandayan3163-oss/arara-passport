/**
 * Realistic 3D-Styled Passport Cover Book Renderer (Matches "护照对比台" Choosing Slots!)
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
  CN: ['#D11F26', '#9E141A'],
  PT: ['#7C1A32', '#561022'],
  SG: ['#DC2626', '#A51616'],
  BR: ['#174488', '#0E2C5C'],
  US: ['#1B3360', '#102040'],
  JP: ['#B91C24', '#881118'],
  CH: ['#DC2626', '#A61717'],
  AE: ['#16345F', '#0C203E'],
  HK: ['#192E5B', '#0F1D3D'],
};

export function renderPassportBook(country, size = 'md') {
  const code = String(country?.code || 'GL').toUpperCase();
  const baseHex = country?.coverHex || '#1B3B73';
  const [cTop, cBot] = COVER_PALETTES[code] || [baseHex, shadeHex(baseHex, -28)];
  const cls = size === 'lg' ? 'passport-book lg' : size === 'sm' ? 'passport-book sm' : 'passport-book';

  return `
    <div class="${cls}" style="background: linear-gradient(155deg, ${esc(cTop)} 0%, ${esc(cBot)} 100%);" aria-label="${esc(country?.nameZh || code)}护照封面">
      <div class="pb-top">PASSPORT</div>
      <div class="pb-crest" aria-hidden="true">
        <svg viewBox="0 0 28 28" width="24" height="24">
          <circle cx="14" cy="14" r="10.5" fill="none" stroke="#FDE68A" stroke-width="1.3"/>
          <circle cx="14" cy="14" r="7.2" fill="none" stroke="#FDE68A" stroke-width="0.9" stroke-dasharray="2 1.5"/>
          <ellipse cx="14" cy="14" rx="4.2" ry="10.2" fill="none" stroke="#FDE68A" stroke-width="1"/>
          <line x1="3.8" y1="14" x2="24.2" y2="14" stroke="#FDE68A" stroke-width="1"/>
        </svg>
      </div>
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
