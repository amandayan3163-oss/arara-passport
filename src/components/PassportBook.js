/**
 * Reusable HTML escaper and Arara cartoon Passport Book cover renderer
 */

export function esc(str) {
  return String(str ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

export function renderPassportBook(country, size = 'sm') {
  const cls = size === 'lg' ? 'passport-book lg' : 'passport-book';
  return `
    <div class="${cls}" style="background: linear-gradient(155deg, ${esc(country.coverHex)} 0%, ${shadeHex(country.coverHex, -22)} 100%);" aria-label="${esc(country.nameZh)}护照封面">
      <div class="pb-top">PASSPORT</div>
      <div class="pb-emblem">${esc(country.flag)}</div>
      <div class="pb-code">${esc(country.code)}</div>
      <div class="pb-chip-ico" aria-hidden="true"></div>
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
