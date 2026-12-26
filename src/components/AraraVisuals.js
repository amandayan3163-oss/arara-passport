/**
 * Arara Passport — 1:1 Master Visual Components
 * Uses the literal 1:1 high-res Explorer Arara Sky Skyline Banner (banner_arara_1to1.png / banner_arara_compact.png)
 * and 1:1 Photorealistic Glowing City-Lights Earth Insight Banner (banner_earth_1to1.png) across ALL pages!
 */

import { esc } from './PassportBook.js';
import { ASSET_VER } from '../services/scoreService.js';

export const UI_ICONS = {
  compass: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="12" cy="12" r="9.5" stroke="#E68A00" stroke-width="2.2"/><polygon points="16.2,7.8 13.6,13.6 7.8,16.2 10.4,10.4" fill="#EF6C00"/></svg>`,
  bookmarkClip: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" aria-hidden="true"><rect x="5" y="4" width="14" height="17" rx="2.5" stroke="#1570EF" stroke-width="2.1"/><path d="M9 4V2.8a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1V4" stroke="#1570EF" stroke-width="2"/><path d="M9.5 10.5l2.5 2 2.5-2V6.5h-5v4z" fill="#1570EF"/></svg>`,
  globeBlue: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><circle cx="12" cy="12" r="9"/><ellipse cx="12" cy="12" rx="4.2" ry="9"/><line x1="3.4" y1="9" x2="20.6" y2="9"/><line x1="3.4" y1="15" x2="20.6" y2="15"/></svg>`,
  barsBlue: `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><rect x="4" y="13" width="3.8" height="7" rx="1.2"/><rect x="10.1" y="9" width="3.8" height="11" rx="1.2"/><rect x="16.2" y="5" width="3.8" height="15" rx="1.2"/></svg>`,
  starBlue: `<svg width="20" height="20" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><polygon points="12,3 14.8,8.7 21,9.6 16.5,14 17.6,20.2 12,17.3 6.4,20.2 7.5,14 3,9.6 9.2,8.7"/></svg>`,
  cartBlue: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="19.5" r="1.6" fill="currentColor"/><circle cx="17.5" cy="19.5" r="1.6" fill="currentColor"/><path d="M3 4h2.5l2.2 10.5a1.5 1.5 0 0 0 1.5 1.2h8.3a1.5 1.5 0 0 0 1.4-1.1L20.5 7H6"/></svg>`,
  idCardBlue: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><rect x="3" y="5" width="18" height="14" rx="2.5"/><circle cx="8.5" cy="11" r="2"/><path d="M6 16c.6-1.3 1.5-2 2.5-2s1.9.7 2.5 2"/><line x1="14" y1="10" x2="18" y2="10"/><line x1="14" y1="14" x2="17" y2="14"/></svg>`,
  comboBlue: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="3" width="10" height="14" rx="2"/><rect x="9" y="7" width="10" height="14" rx="2" fill="#E4F1FF"/></svg>`,
  homeRouteBlue: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 10.8L12 3.5l9 7.3"/><path d="M5.5 9.8V20h13V9.8"/><path d="M9.5 20v-5.5h5V20"/></svg>`,
  calcBlue: `<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><rect x="4" y="3" width="16" height="18" rx="2.5"/><line x1="8" y1="7.5" x2="16" y2="7.5"/><circle cx="8.5" cy="12" r="1" fill="currentColor"/><circle cx="12" cy="12" r="1" fill="currentColor"/><circle cx="15.5" cy="12" r="1" fill="currentColor"/><circle cx="8.5" cy="16" r="1" fill="currentColor"/><circle cx="12" cy="16" r="1" fill="currentColor"/><circle cx="15.5" cy="16" r="1" fill="currentColor"/></svg>`,
  dollarCircle: `<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5" fill="#1884F7"/><text x="12" y="16.2" text-anchor="middle" fill="#FFFFFF" font-size="13" font-weight="900" font-family="sans-serif">$</text></svg>`,
  cartMini: `<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#1884F7" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="19.5" r="1.5" fill="#1884F7"/><circle cx="17.5" cy="19.5" r="1.5" fill="#1884F7"/><path d="M2.5 4h2.5l2.2 10.2h9.6L19.5 7H6"/></svg>`,
  smileGreen: `<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5" fill="#22B356"/><circle cx="8.8" cy="10" r="1.3" fill="#FFF"/><circle cx="15.2" cy="10" r="1.3" fill="#FFF"/><path d="M8 14.2c1.1 1.8 2.5 2.6 4 2.6s2.9-.8 4-2.6" fill="none" stroke="#FFF" stroke-width="2" stroke-linecap="round"/></svg>`,
  smileAmber: `<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5" fill="#F6B92B"/><circle cx="8.8" cy="10" r="1.3" fill="#FFF"/><circle cx="15.2" cy="10" r="1.3" fill="#FFF"/><path d="M8 14.2c1.1 1.8 2.5 2.6 4 2.6s2.9-.8 4-2.6" fill="none" stroke="#FFF" stroke-width="2" stroke-linecap="round"/></svg>`,
  smileOrange: `<svg width="16" height="16" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10.5" fill="#F59E0B"/><circle cx="8.8" cy="10" r="1.3" fill="#FFF"/><circle cx="15.2" cy="10" r="1.3" fill="#FFF"/><path d="M8 14.2c1.1 1.8 2.5 2.6 4 2.6s2.9-.8 4-2.6" fill="none" stroke="#FFF" stroke-width="2" stroke-linecap="round"/></svg>`,
  houseBlue: `<svg width="16" height="16" viewBox="0 0 24 24" fill="#1884F7" aria-hidden="true"><path d="M12 3.5L3 11h2.6v8.5h4.8v-5.2h3.2v5.2h4.8V11H21L12 3.5z"/></svg>`,
  housePurple: `<svg width="16" height="16" viewBox="0 0 24 24" fill="#635BFF" aria-hidden="true"><path d="M12 3.5L3 11h2.6v8.5h4.8v-5.2h3.2v5.2h4.8V11H21L12 3.5z"/></svg>`,
  houseTeal: `<svg width="16" height="16" viewBox="0 0 24 24" fill="#0EA5E9" aria-hidden="true"><path d="M12 3.5L3 11h2.6v8.5h4.8v-5.2h3.2v5.2h4.8V11H21L12 3.5z"/></svg>`,
  cartOrange: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#EA7B20" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="19.5" r="1.5" fill="#EA7B20"/><circle cx="17.5" cy="19.5" r="1.5" fill="#EA7B20"/><path d="M2.5 4h2.5l2.2 10.2h9.6L19.5 7H6"/></svg>`,
  cartPurple: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#8B5CF6" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="19.5" r="1.5" fill="#8B5CF6"/><circle cx="17.5" cy="19.5" r="1.5" fill="#8B5CF6"/><path d="M2.5 4h2.5l2.2 10.2h9.6L19.5 7H6"/></svg>`,
  cartGreen: `<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="#22A947" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="19.5" r="1.5" fill="#22A947"/><circle cx="17.5" cy="19.5" r="1.5" fill="#22A947"/><path d="M2.5 4h2.5l2.2 10.2h9.6L19.5 7H6"/></svg>`,
  medalBlue: `<svg width="15" height="16" viewBox="0 0 20 22" aria-hidden="true"><path d="M5 1h4l1 6H6L5 1z" fill="#3B82F6"/><path d="M15 1h-4l-1 6h4l1-6z" fill="#60A5FA"/><circle cx="10" cy="13.5" r="6" fill="#FBBF24" stroke="#D97706" stroke-width="1.2"/><circle cx="10" cy="13.5" r="3.6" fill="#FEF08A"/></svg>`,
  medalGold: `<svg width="16" height="16" viewBox="0 0 22 22" aria-hidden="true"><path d="M7 14l-2 7 4.5-2.2L11 21l1.5-2.2L17 21l-2-7" fill="#EF4444"/><circle cx="11" cy="9.5" r="6.5" fill="#FBBF24" stroke="#D97706" stroke-width="1.3"/><polygon points="11,5.2 12.2,7.9 15.1,8.3 13,10.3 13.5,13.2 11,11.8 8.5,13.2 9,10.3 6.9,8.3 9.8,7.9" fill="#FFFBEB"/></svg>`,
  myRibbonRed: `<svg width="24" height="24" viewBox="0 0 28 28" aria-hidden="true"><defs><linearGradient id="mrRed" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#F87171"/><stop offset="100%" stop-color="#DC2626"/></linearGradient></defs><g transform="rotate(-32 14 14)"><path d="M8 4h12a2 2 0 0 1 2 2v17l-8-4.2L6 23V6a2 2 0 0 1 2-2z" fill="url(#mrRed)" stroke="#B91C1C" stroke-width="1.2"/><circle cx="14" cy="9.5" r="2.2" fill="#FEF2F2" opacity="0.9"/><path d="M12 14.5l2 1.8 2.8-3.2" fill="none" stroke="#FEE2E2" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></g></svg>`,
  myCompassGold: `<svg width="24" height="24" viewBox="0 0 28 28" aria-hidden="true"><defs><linearGradient id="mcGold" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#FDE047"/><stop offset="100%" stop-color="#D97706"/></linearGradient></defs><circle cx="14" cy="14" r="10.5" fill="#FFFBEB" stroke="url(#mcGold)" stroke-width="2.6"/><circle cx="14" cy="14" r="7.2" fill="none" stroke="#FCD34D" stroke-width="1" stroke-dasharray="2 2"/><polygon points="18.8,9.2 15.6,15.6 9.2,18.8 12.4,12.4" fill="#EF4444"/><polygon points="14,14 15.6,15.6 9.2,18.8 12.4,12.4" fill="#3B82F6"/><circle cx="14" cy="14" r="1.5" fill="#FEF9C3"/></svg>`,
  myPaletteArt: `<svg width="24" height="24" viewBox="0 0 28 28" aria-hidden="true"><defs><linearGradient id="mpWood" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#F6D5A0"/><stop offset="100%" stop-color="#D49B54"/></linearGradient></defs><path d="M14 4.2C8.3 4.2 4 8.4 4 13.7c0 4.8 3.6 8.3 7.6 8.3 1.4 0 2.3-.7 2.3-1.8 0-.6-.3-1.2-.3-1.7 0-1 .8-1.7 1.9-1.7h2.4c3.3 0 6.1-2.5 6.1-5.8C24 7.1 19.6 4.2 14 4.2z" fill="url(#mpWood)" stroke="#B67B35" stroke-width="1.2"/><circle cx="9.2" cy="12" r="2.1" fill="#EF4444"/><circle cx="13.2" cy="8.5" r="2.1" fill="#F59E0B"/><circle cx="18.2" cy="9.6" r="2.1" fill="#22C55E"/><circle cx="19.5" cy="14" r="2" fill="#3B82F6"/><circle cx="10.4" cy="16.5" r="1.8" fill="#8B5CF6"/></svg>`,
  myShieldSilver: `<svg width="24" height="24" viewBox="0 0 28 28" aria-hidden="true"><defs><linearGradient id="msSil" x1="0" y1="0" x2="1" y2="1"><stop offset="0%" stop-color="#E2EDF8"/><stop offset="50%" stop-color="#B9D0E8"/><stop offset="100%" stop-color="#87A6C8"/></linearGradient></defs><path d="M14 3.5L22.5 6.8V13.8C22.5 19 18.8 22.8 14 24.5C9.2 22.8 5.5 19 5.5 13.8V6.8L14 3.5z" fill="url(#msSil)" stroke="#6483A8" stroke-width="1.3"/><path d="M14 5.8L20.3 8.3V13.6C20.3 17.5 17.6 20.5 14 22V5.8z" fill="#FFFFFF" opacity="0.38"/></svg>`,
};

const HERO_BANNER_MAP = {
  home: 'banner_arara_1to1.png',
  plan: 'banner_plan_arara.png',
  compare: 'banner_compare_arara.png',
  my: 'banner_my_arara.png',
};

/**
 * 1:1 Signature Arara Storybook Watercolor Hero Banner
 * Supports page-specific character illustrations: 'home' | 'plan' | 'compare' | 'my'
 */
export function renderSkyHeroBanner({
  titleHtml,
  subtitle = '',
  searchId = '',
  searchValue = '',
  searchPlaceholder = '',
  searchSubmitAction = '',
  backAction = '',
  compact = false,
  variant = 'home',
  searchBtnVariant = 'solid',
}) {
  const hasSearch = Boolean(searchId);
  const bgFile = hasSearch ? (HERO_BANNER_MAP[variant] || 'banner_arara_1to1.png') : 'banner_arara_compact.png';
  const variantCls = variant ? `hero-${variant}` : 'hero-home';
  const goBtnCls = searchBtnVariant === 'outline' ? 'sky-search-go is-outline' : 'sky-search-go';

  return `
    <section
      class="sky-hero ${variantCls} ${hasSearch ? 'has-search' : 'is-compact'} ${compact && !hasSearch ? 'is-compact' : ''}"
      style="background-image: url('./src/assets/arara/${bgFile}?v=${ASSET_VER}');"
    >
      <div class="sky-hero-body">
        <div class="sky-hero-text">
          ${
            backAction
              ? `<button type="button" class="sky-back-btn" data-hero-back="${esc(backAction)}" aria-label="返回上一页">←</button>`
              : ''
          }
          <h1 class="sky-hero-title">${titleHtml}</h1>
          ${subtitle ? `<p class="sky-hero-sub">${esc(subtitle)}</p>` : ''}
        </div>
      </div>

      ${
        hasSearch
          ? `
        <div class="sky-search-pill">
          <span class="sky-search-ico" aria-hidden="true">
            <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#475B78" stroke-width="2.3" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><line x1="16.5" y1="16.5" x2="21" y2="21"/></svg>
          </span>
          <input
            type="search"
            id="${esc(searchId)}"
            value="${esc(searchValue)}"
            placeholder="${esc(searchPlaceholder)}"
            autocomplete="off"
          />
          <button type="button" class="${goBtnCls}" ${searchSubmitAction ? `data-search-go="${esc(searchSubmitAction)}"` : ''} aria-label="立即搜索">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round"><line x1="5" y1="12" x2="19" y2="12"/><polyline points="13 6 19 12 13 18"/></svg>
          </button>
        </div>
      `
          : ''
      }
    </section>
  `;
}

const BENTO_ART_FILES = {
  passport: 'bento_map.png',
  map: 'bento_map.png',
  residency: 'bento_residency.png',
  tax: 'bento_tax.png',
  lifestyle: 'bento_lifestyle.png',
  business: 'bento_business.png',
  risk: 'bento_risk.png',
  combo: 'bento_combo.png',
  'plan-combo': 'bento_combo.png',
};

export function renderBentoIconSvg(kind) {
  const file = BENTO_ART_FILES[kind];
  if (file) {
    const isFeatured = kind === 'passport' || kind === 'map';
    const cls = isFeatured ? 'bento-art-img is-featured' : 'bento-art-img';
    return `<img class="${cls}" src="./src/assets/arara/${file}?v=${ASSET_VER}" alt="" loading="eager" decoding="async" />`;
  }
  return '';
}

export function renderScenicLandmarkSvg(code, variant = 'wide') {
  const c = String(code || 'BR').toUpperCase();
  const h = variant === 'mini' ? 68 : 112;

  let scene = '';
  if (c === 'BR') {
    scene = `
      <defs>
        <linearGradient id="scBr" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#6DB3F8"/><stop offset="100%" stop-color="#BBE0FF"/></linearGradient>
      </defs>
      <rect width="400" height="120" fill="url(#scBr)"/>
      <path d="M0,92 Q90,62 180,86 T360,72 L400,82 V120 H0 Z" fill="#5A9EE0" opacity="0.55"/>
      <path d="M180,120 L230,78 Q255,58 282,84 L320,120 Z" fill="#2F7A4D"/>
      <path d="M295,120 L338,52 L382,120 Z" fill="#1F5F3B"/>
      <rect x="335.5" y="31" width="5" height="22" rx="1" fill="#E2E8F0"/>
      <rect x="326" y="36" width="24" height="3.8" rx="1.5" fill="#E2E8F0"/>
      <circle cx="338" cy="29" r="2.8" fill="#E2E8F0"/>
      <rect y="98" width="400" height="22" fill="#2B7EC9" opacity="0.72"/>
      <path d="M40,104 H165 M210,109 H310" stroke="#BAE6FD" stroke-width="1.6" stroke-linecap="round"/>
    `;
  } else if (c === 'PT' || c === 'ES' || c === 'IT' || c === 'GR' || c === 'MT') {
    scene = `
      <defs>
        <linearGradient id="scPt" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#7CC2FF"/><stop offset="100%" stop-color="#D4EEFF"/></linearGradient>
      </defs>
      <rect width="400" height="120" fill="url(#scPt)"/>
      <circle cx="330" cy="30" r="15" fill="#FEF08A" opacity="0.8"/>
      <path d="M140,120 Q230,58 400,66 V120 Z" fill="#FDE68A"/>
      <g fill="#EA580C">
        <polygon points="220,88 238,75 256,88"/><polygon points="254,84 274,70 294,84"/>
        <polygon points="292,80 315,65 338,80"/><polygon points="334,86 358,71 382,86"/>
      </g>
      <g fill="#FFF7ED">
        <rect x="223" y="88" width="30" height="20"/><rect x="257" y="84" width="34" height="24"/>
        <rect x="295" y="80" width="38" height="28"/><rect x="337" y="86" width="40" height="22"/>
      </g>
      <rect y="100" width="400" height="20" fill="#1D78C8" opacity="0.78"/>
    `;
  } else if (c === 'SG' || c === 'HK' || c === 'AE' || c === 'US') {
    scene = `
      <defs>
        <linearGradient id="scSg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#6EB6FA"/><stop offset="100%" stop-color="#CBE7FF"/></linearGradient>
      </defs>
      <rect width="400" height="120" fill="url(#scSg)"/>
      <g fill="#3B82C4" opacity="0.5">
        <rect x="190" y="54" width="18" height="50"/><rect x="214" y="44" width="22" height="60"/>
        <rect x="242" y="58" width="16" height="46"/>
      </g>
      <g fill="#1E4E8C">
        <rect x="304" y="44" width="12" height="56" rx="1"/>
        <rect x="326" y="44" width="12" height="56" rx="1"/>
        <rect x="348" y="44" width="12" height="56" rx="1"/>
        <path d="M294,44 Q332,37 368,43 L362,48 H300 Z" fill="#0F3568"/>
      </g>
      <rect y="98" width="400" height="22" fill="#1565B8" opacity="0.8"/>
      <path d="M90,106 H240 M275,112 H375" stroke="#BAE6FD" stroke-width="1.6"/>
    `;
  } else if (c === 'CN' || c === 'JP' || c === 'KR' || c === 'TW') {
    scene = `
      <defs>
        <linearGradient id="scCn" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#6FB5F9"/><stop offset="100%" stop-color="#D2ECFF"/></linearGradient>
      </defs>
      <rect width="400" height="120" fill="url(#scCn)"/>
      <path d="M160,105 L235,54 L300,105 Z" fill="#7FB8F2" opacity="0.65"/>
      <path d="M217,66 L235,54 L253,66 L245,70 L235,65 L225,70 Z" fill="#FFFFFF" opacity="0.85"/>
      <g fill="#1E4F8F">
        <rect x="326" y="32" width="6" height="70"/><circle cx="329" cy="54" r="8"/><circle cx="329" cy="78" r="10"/>
        <rect x="348" y="46" width="18" height="56" rx="2"/>
        <rect x="298" y="58" width="18" height="44" rx="2"/>
      </g>
      <rect y="100" width="400" height="20" fill="#1B6EC2" opacity="0.78"/>
    `;
  } else {
    scene = `
      <defs>
        <linearGradient id="scGl" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#70B7FA"/><stop offset="100%" stop-color="#D5EEFF"/></linearGradient>
      </defs>
      <rect width="400" height="120" fill="url(#scGl)"/>
      <polygon points="180,104 245,46 310,104" fill="#5D9CE0"/>
      <polygon points="265,104 330,38 395,104" fill="#3677BE"/>
      <polygon points="314,55 330,38 346,55 338,59 330,53 322,59" fill="#FFFFFF"/>
      <rect y="100" width="400" height="20" fill="#1E6EC0" opacity="0.76"/>
    `;
  }

  return `
    <svg class="scenic-svg" viewBox="0 0 400 120" height="${h}" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      ${scene}
    </svg>
  `;
}

/**
 * 1:1 Photorealistic Glowing City-Lights Earth Insight Card
 */
export function renderEarthInsightCard({ title = '全球洞察', bullets = [], moreLabel = '查看更多 →', moreAction = 'go-compare' }) {
  return `
    <section
      class="earth-insight-card"
      style="background-image: url('./src/assets/arara/banner_earth_1to1.png?v=${ASSET_VER}');"
    >
      <div class="earth-insight-content">
        <div class="earth-insight-head">
          <div class="earth-insight-title">
            <span class="bulb-svg" aria-hidden="true">
              <svg width="20" height="20" viewBox="0 0 24 24"><path d="M12 2a7 7 0 0 0-4.6 12.3c.7.6 1.1 1.4 1.2 2.2h6.8c.1-.8.5-1.6 1.2-2.2A7 7 0 0 0 12 2z" fill="#FACC15"/><rect x="9.5" y="18" width="5" height="2" rx="1" fill="#94A3B8"/><rect x="10.3" y="20.5" width="3.4" height="1.5" rx="0.7" fill="#94A3B8"/></svg>
            </span>
            <strong>${esc(title)}</strong>
          </div>
          <button type="button" class="earth-more-btn" data-insight-more="${esc(moreAction)}">${esc(moreLabel)}</button>
        </div>
        <ul class="earth-bullet-list">
          ${bullets
            .map(
              (b) => `
              <li>
                <span class="earth-check" aria-hidden="true">✓</span>
                <span>${esc(b)}</span>
              </li>
            `
            )
            .join('')}
        </ul>
      </div>
    </section>
  `;
}
