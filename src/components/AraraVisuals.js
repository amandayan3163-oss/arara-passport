/**
 * Arara Passport Sky-Pastel Visual Suite
 * Replicates the exact reference visual language:
 * 1. Sky Hero Banner (pastel clouds, Eiffel/Pisa/BigBen/Airplane monochrome sky silhouettes, HD Arara mascot, optional pill search bar & back btn)
 * 2. 6 Glossy 3D-Cartoon Bento Module Icons (Passport, Residency, Tax, Lifestyle, Business, Risk)
 * 3. Scenic Country Cityscape Headers (Rio Christ Bay, Lisbon Coast, Singapore Marina Bay, China Skyline, Japan Fuji, Dubai, Alps, etc.)
 * 4. Cosmic Earth Horizon Insight Banner ("全球洞察 / 重要洞察")
 */

import { esc } from './PassportBook.js';
import { ASSET_VER } from '../services/scoreService.js';

export function renderSkyHeroBanner({
  titleHtml,
  subtitle = '',
  mascot = 'arara_navigator_hd.png',
  searchId = '',
  searchValue = '',
  searchPlaceholder = '',
  searchSubmitAction = '',
  backAction = '',
  compact = false,
}) {
  return `
    <section class="sky-hero ${compact ? 'is-compact' : ''}">
      <svg class="sky-hero-bg" viewBox="0 0 720 230" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="skyHeroGrad" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#C6E4FF"/>
            <stop offset="52%" stop-color="#DCEFFF"/>
            <stop offset="100%" stop-color="#CBE7FF"/>
          </linearGradient>
          <linearGradient id="cloudWhite" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stop-color="#FFFFFF" stop-opacity="0.82"/>
            <stop offset="100%" stop-color="#E6F4FF" stop-opacity="0.35"/>
          </linearGradient>
        </defs>
        <rect width="720" height="230" fill="url(#skyHeroGrad)"/>

        <!-- Soft fluffy clouds -->
        <g fill="url(#cloudWhite)">
          <circle cx="110" cy="48" r="36"/><circle cx="146" cy="54" r="28"/><circle cx="78" cy="58" r="24"/>
          <circle cx="385" cy="44" r="42"/><circle cx="428" cy="52" r="32"/><circle cx="344" cy="54" r="28"/>
          <circle cx="645" cy="40" r="44"/><circle cx="602" cy="50" r="30"/>
          <ellipse cx="220" cy="196" rx="160" ry="38"/>
          <ellipse cx="520" cy="202" rx="190" ry="42"/>
        </g>

        <!-- Flying airplane silhouette -->
        <g transform="translate(382, 34) rotate(-12)" fill="#4D9BE8" opacity="0.78">
          <path d="M0,10 L18,7 L28,0 L31,1 L25,7 L35,6 L38,3 L40,4 L37,9 L40,12 L38,13 L34,10 L24,11 L29,18 L26,19 L17,12 L0,12 Z"/>
        </g>

        <!-- Monochrome pastel-blue world landmark silhouettes (Eiffel Tower, Pisa, Big Ben) -->
        <g fill="#8EC4F7" opacity="0.46">
          <!-- Eiffel Tower -->
          <path d="M402,195 L414,195 L419,166 L433,166 L438,195 L450,195 L437,140 L433,102 L428,62 L426,48 L424,62 L419,102 L415,140 Z"/>
          <rect x="413" y="138" width="26" height="4" rx="1.5"/>
          <rect x="417" y="104" width="18" height="3.5" rx="1.5"/>
          <path d="M416,195 A10,13 0 0,1 436,195 Z" fill="#D6ECFF"/>

          <!-- Leaning Tower of Pisa -->
          <g transform="translate(466, 118) rotate(5)">
            <rect x="0" y="0" width="24" height="76" rx="3"/>
            <rect x="-2" y="14" width="28" height="3"/><rect x="-2" y="28" width="28" height="3"/>
            <rect x="-2" y="42" width="28" height="3"/><rect x="-2" y="56" width="28" height="3"/>
            <rect x="4" y="-8" width="16" height="9" rx="2"/>
          </g>

          <!-- Big Ben & Skyline -->
          <rect x="358" y="116" width="22" height="80" rx="2"/>
          <polygon points="358,116 369,92 380,116"/>
          <circle cx="369" cy="130" r="5.5" fill="#D8EEFF"/>
          <rect x="332" y="146" width="20" height="50" rx="2"/>
          <rect x="504" y="134" width="22" height="62" rx="2"/>
        </g>
      </svg>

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
        <div class="sky-hero-mascot">
          <img src="./src/assets/arara/${esc(mascot)}?v=${ASSET_VER}" alt="Arara 领航员" />
        </div>
      </div>

      ${
        searchId
          ? `
        <div class="sky-search-pill">
          <span class="sky-search-ico" aria-hidden="true">
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="#64748B" stroke-width="2.3" stroke-linecap="round"><circle cx="11" cy="11" r="7"/><line x1="16.5" y1="16.5" x2="21" y2="21"/></svg>
          </span>
          <input
            type="search"
            id="${esc(searchId)}"
            value="${esc(searchValue)}"
            placeholder="${esc(searchPlaceholder)}"
            autocomplete="off"
          />
          <button type="button" class="sky-search-go" ${searchSubmitAction ? `data-search-go="${esc(searchSubmitAction)}"` : ''} aria-label="立即搜索">
            →
          </button>
        </div>
      `
          : ''
      }
    </section>
  `;
}

export function renderBentoIconSvg(kind) {
  switch (kind) {
    case 'passport':
      return `
        <svg viewBox="0 0 64 64" width="52" height="52" aria-hidden="true">
          <defs>
            <linearGradient id="biPass" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#2894FF"/><stop offset="100%" stop-color="#0B5ED7"/>
            </linearGradient>
          </defs>
          <g transform="rotate(-10 32 32)">
            <rect x="15" y="9" width="35" height="46" rx="7" fill="#93C5FD" transform="translate(3,-2)"/>
            <rect x="13" y="10" width="35" height="46" rx="7" fill="url(#biPass)"/>
            <rect x="13" y="10" width="5" height="46" rx="2.5" fill="#084298" opacity="0.45"/>
            <circle cx="31.5" cy="30" r="9.5" fill="none" stroke="#BFDBFE" stroke-width="1.8"/>
            <ellipse cx="31.5" cy="30" rx="4.6" ry="9.5" fill="none" stroke="#BFDBFE" stroke-width="1.5"/>
            <line x1="22" y1="30" x2="41" y2="30" stroke="#BFDBFE" stroke-width="1.5"/>
            <rect x="25.5" y="44" width="12" height="3.2" rx="1.6" fill="#93C5FD"/>
          </g>
        </svg>
      `;
    case 'residency':
      return `
        <svg viewBox="0 0 64 64" width="52" height="52" aria-hidden="true">
          <defs>
            <linearGradient id="biHome" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#22C55E"/><stop offset="100%" stop-color="#0F9D58"/>
            </linearGradient>
          </defs>
          <rect x="41" y="15" width="6" height="13" rx="2" fill="#15803D"/>
          <path d="M14,30 L32,14 L50,30 V51 A4,4 0 0,1 46,55 H18 A4,4 0 0,1 14,51 Z" fill="url(#biHome)"/>
          <path d="M8,31 L32,10 L56,31" fill="none" stroke="#15803D" stroke-width="5.5" stroke-linecap="round" stroke-linejoin="round"/>
          <rect x="27" y="37" width="10" height="18" rx="3" fill="#BBF7D0"/>
        </svg>
      `;
    case 'tax':
      return `
        <svg viewBox="0 0 64 64" width="52" height="52" aria-hidden="true">
          <defs>
            <linearGradient id="biTax" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#9B7BFF"/><stop offset="100%" stop-color="#6D4AFF"/>
            </linearGradient>
          </defs>
          <polygon points="32,10 10,23 54,23" fill="url(#biTax)"/>
          <rect x="12" y="23" width="40" height="4.5" rx="2" fill="#5B37E8"/>
          <rect x="16" y="28" width="6" height="19" rx="2" fill="#8B68FF"/>
          <rect x="29" y="28" width="6" height="19" rx="2" fill="#8B68FF"/>
          <rect x="42" y="28" width="6" height="19" rx="2" fill="#8B68FF"/>
          <rect x="10" y="48" width="44" height="6" rx="3" fill="url(#biTax)"/>
        </svg>
      `;
    case 'lifestyle':
      return `
        <svg viewBox="0 0 64 64" width="52" height="52" aria-hidden="true">
          <circle cx="45" cy="18" r="7.5" fill="#FBBF24" opacity="0.85"/>
          <ellipse cx="32" cy="52" rx="20" ry="5.5" fill="#FCD34D"/>
          <path d="M29,51 Q31,36 26,24" fill="none" stroke="#D97706" stroke-width="5" stroke-linecap="round"/>
          <path d="M26,24 Q14,20 10,28 Q19,26 26,26 Z" fill="#F59E0B"/>
          <path d="M26,23 Q18,11 26,9 Q28,16 27,23 Z" fill="#FBBF24"/>
          <path d="M27,24 Q39,14 44,22 Q35,22 27,25 Z" fill="#F59E0B"/>
          <path d="M27,25 Q40,26 41,34 Q33,30 26,26 Z" fill="#D97706"/>
        </svg>
      `;
    case 'business':
      return `
        <svg viewBox="0 0 64 64" width="52" height="52" aria-hidden="true">
          <defs>
            <linearGradient id="biBiz" x1="0" y1="0" x2="0" y2="1">
              <stop offset="0%" stop-color="#14B8A6"/><stop offset="100%" stop-color="#0F766E"/>
            </linearGradient>
          </defs>
          <path d="M24,20 V15 A3,3 0 0,1 27,12 H37 A3,3 0 0,1 40,15 V20" fill="none" stroke="#0F766E" stroke-width="4.2"/>
          <rect x="10" y="19" width="44" height="33" rx="7" fill="url(#biBiz)"/>
          <path d="M10,32 Q32,38 54,32" fill="none" stroke="#0D5E57" stroke-width="2.4"/>
          <rect x="28" y="30" width="8" height="7" rx="2" fill="#99F6E4"/>
        </svg>
      `;
    case 'risk':
      return `
        <svg viewBox="0 0 64 64" width="52" height="52" aria-hidden="true">
          <defs>
            <linearGradient id="biRisk" x1="0" y1="0" x2="1" y2="1">
              <stop offset="0%" stop-color="#F43F5E"/><stop offset="100%" stop-color="#BE123C"/>
            </linearGradient>
          </defs>
          <path d="M32,8 L51,15 V30 C51,43 42,52 32,56 C22,52 13,43 13,30 V15 Z" fill="url(#biRisk)"/>
          <rect x="29.5" y="20" width="5" height="16" rx="2.5" fill="#FFFFFF"/>
          <circle cx="32" cy="43" r="3" fill="#FFFFFF"/>
        </svg>
      `;
    default:
      return '';
  }
}

export function renderScenicLandmarkSvg(code, variant = 'wide') {
  const c = String(code || 'BR').toUpperCase();
  const h = variant === 'mini' ? 68 : 112;

  let scene = '';
  if (c === 'BR') {
    // Rio Christ the Redeemer, Sugarloaf & Guanabara Bay
    scene = `
      <defs>
        <linearGradient id="scBr" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#6DB3F8"/><stop offset="100%" stop-color="#BBE0FF"/></linearGradient>
      </defs>
      <rect width="400" height="120" fill="url(#scBr)"/>
      <path d="M0,92 Q90,62 180,86 T360,72 L400,82 V120 H0 Z" fill="#5A9EE0" opacity="0.55"/>
      <path d="M180,120 L230,78 Q255,58 282,84 L320,120 Z" fill="#2F7A4D"/>
      <path d="M295,120 L338,52 L382,120 Z" fill="#1F5F3B"/>
      <!-- Christ the Redeemer silhouette on Corcovado -->
      <rect x="335.5" y="31" width="5" height="22" rx="1" fill="#E2E8F0"/>
      <rect x="326" y="36" width="24" height="3.8" rx="1.5" fill="#E2E8F0"/>
      <circle cx="338" cy="29" r="2.8" fill="#E2E8F0"/>
      <rect y="98" width="400" height="22" fill="#2B7EC9" opacity="0.72"/>
      <path d="M40,104 H165 M210,109 H310" stroke="#BAE6FD" stroke-width="1.6" stroke-linecap="round"/>
    `;
  } else if (c === 'PT' || c === 'ES' || c === 'IT' || c === 'GR' || c === 'MT') {
    // Lisbon / Mediterranean sunny terracotta rooftops & Atlantic bay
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
    // Marina Bay Sands / Modern waterfront skyline
    scene = `
      <defs>
        <linearGradient id="scSg" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="#6EB6FA"/><stop offset="100%" stop-color="#CBE7FF"/></linearGradient>
      </defs>
      <rect width="400" height="120" fill="url(#scSg)"/>
      <g fill="#3B82C4" opacity="0.5">
        <rect x="190" y="54" width="18" height="50"/><rect x="214" y="44" width="22" height="60"/>
        <rect x="242" y="58" width="16" height="46"/>
      </g>
      <!-- Iconic 3-tower SkyPark silhouette -->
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
    // East Asia mountain silhouette + iconic tower/pagoda skyline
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
    // Alpine / Global scenic coastline & peaks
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

export function renderEarthInsightCard({ title = '全球洞察', bullets = [], moreLabel = '查看更多 →', moreAction = 'go-compare' }) {
  return `
    <section class="earth-insight-card">
      <svg class="earth-bg-svg" viewBox="0 0 680 185" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
        <defs>
          <linearGradient id="spaceNavy" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#07193C"/>
            <stop offset="58%" stop-color="#0B285E"/>
            <stop offset="100%" stop-color="#13428C"/>
          </linearGradient>
          <radialGradient id="earthRim" cx="78%" cy="128%" r="62%">
            <stop offset="0%" stop-color="#38BDF8" stop-opacity="0.95"/>
            <stop offset="52%" stop-color="#1E6AD4" stop-opacity="0.75"/>
            <stop offset="76%" stop-color="#60A5FA" stop-opacity="0.38"/>
            <stop offset="100%" stop-color="#0B285E" stop-opacity="0"/>
          </radialGradient>
          <linearGradient id="earthBody" x1="0" y1="0" x2="1" y2="1">
            <stop offset="0%" stop-color="#1D6FE2"/>
            <stop offset="55%" stop-color="#0D3C84"/>
            <stop offset="100%" stop-color="#061A3E"/>
          </linearGradient>
        </defs>
        <rect width="680" height="185" fill="url(#spaceNavy)"/>
        <circle cx="430" cy="34" r="1" fill="#BAE6FD" opacity="0.7"/>
        <circle cx="520" cy="24" r="1.3" fill="#FFFFFF" opacity="0.8"/>
        <circle cx="610" cy="42" r="1" fill="#BAE6FD" opacity="0.65"/>
        <circle cx="545" cy="265" r="190" fill="url(#earthRim)"/>
        <circle cx="552" cy="268" r="168" fill="url(#earthBody)" stroke="#7DD3FC" stroke-width="2.5" stroke-opacity="0.85"/>
        <!-- City lights & clouds along curved Earth -->
        <path d="M430,175 Q490,136 575,134 Q630,134 672,152" fill="none" stroke="#E0F2FE" stroke-width="3" opacity="0.55"/>
        <g fill="#FDE68A" opacity="0.75">
          <circle cx="496" cy="154" r="1.8"/><circle cx="508" cy="149" r="2.2"/><circle cx="522" cy="152" r="1.5"/>
          <circle cx="548" cy="143" r="2.4"/><circle cx="562" cy="147" r="1.8"/><circle cx="585" cy="156" r="2.1"/>
          <circle cx="604" cy="150" r="1.6"/><circle cx="622" cy="160" r="2.2"/>
        </g>
      </svg>

      <div class="earth-insight-content">
        <div class="earth-insight-head">
          <div class="earth-insight-title">
            <span class="bulb-badge" aria-hidden="true">💡</span>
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
