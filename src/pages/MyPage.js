/**
 * Tab 5: 我的 (MyPage) — Favorites, 30s Lifestyle & Identity Quiz, Share Poster Studio & Data Privacy
 * Linked directly from both the bottom "我的" tab and top header "🧭 测验" / "🔖 收藏" pills!
 */

import { esc } from '../components/PassportBook.js';
import { renderFlagSvg } from '../components/FlagIcon.js';
import { UI_ICONS, renderSkyHeroBanner } from '../components/AraraVisuals.js';
import { buildExternalPortalUrl } from '../services/storage.js';

const QUIZ_QUESTIONS = [
  {
    key: 'goal',
    title: '1. 你当前最优先关注的全球生活目标？',
    options: [
      { id: 'mobility', label: '✈️ 免签通行自由（高免签目的地）' },
      { id: 'cost', label: '🛒 高购买力与低生活成本' },
      { id: 'tax', label: '🏛️ 合法属地税制与高收入留存' },
      { id: 'travel', label: '🎡 高幸福感与优质游玩体验' },
    ],
  },
  {
    key: 'climate',
    title: '2. 你偏好的常住或旅居气候？',
    options: [
      { id: 'warm', label: '🌴 温暖海岸 / 热带阳光' },
      { id: 'mild', label: '☀️ 地中海暖冬 / 四季温和' },
      { id: 'any', label: '🌏 四季分明或都市室内便利均可' },
    ],
  },
  {
    key: 'budget',
    title: '3. 单人舒适月度生活预算区间？',
    options: [
      { id: 'low', label: '💚 $1,800/月以内（高性价比）' },
      { id: 'mid', label: '💙 $1,800 – $3,000/月（均衡品质）' },
      { id: 'high', label: '🧡 $3,000/月以上（国际金融都会）' },
    ],
  },
];

function computeQuizRecommendations(state) {
  const ans = state.quizAnswers || { goal: 'cost', climate: 'mild', budget: 'mid' };
  const scored = state.ranked.map(({ country, metrics }) => {
    let pts = metrics.overall * 0.4 + (metrics.compare5D.total || 70) * 0.4;
    if (ans.goal === 'mobility') pts += (metrics.sub.mobility || 0) * 0.45;
    if (ans.goal === 'cost') pts += (metrics.compare5D.cost || 0) * 2.4;
    if (ans.goal === 'tax') pts += (metrics.sub.tax || 0) * 0.45;
    if (ans.goal === 'travel') pts += ((metrics.compare5D.travel || 15) + (metrics.compare5D.happiness || 14)) * 1.4;

    const cold = metrics.compare5D.raw?.climate?.coldestC ?? 10;
    if (ans.climate === 'warm' && cold >= 15) pts += 12;
    if (ans.climate === 'mild' && cold >= 7 && cold <= 18) pts += 12;

    const mUsd = country.economy.monthlyNomadUsd || 2200;
    if (ans.budget === 'low' && mUsd <= 1850) pts += 14;
    if (ans.budget === 'mid' && mUsd > 1600 && mUsd <= 3100) pts += 12;
    if (ans.budget === 'high' && mUsd >= 2800) pts += 12;

    return { country, metrics, matchScore: Math.min(99, Math.round(pts)) };
  });

  scored.sort((a, b) => b.matchScore - a.matchScore);
  return scored.slice(0, 4);
}

function renderFavsSection(state) {
  const favCountries = (state.bookmarks || ['CN', 'SG', 'AE', 'JP'])
    .map((c) => state.rankedMap[c])
    .filter(Boolean);
  const saved = state.savedCombos || [];

  return `
    <section class="white-card my-section-card">
      <div class="section-head">
        <span class="section-title"><span class="my-head-ico">${UI_ICONS.myRibbonRed}</span>收藏的国家与地区 (${favCountries.length})</span>
        <button type="button" class="section-link" data-open-picker="bookmark">+ 添加收藏</button>
      </div>

      ${
        favCountries.length
          ? `
          <div class="fav-list-stack">
            ${favCountries
              .map(
                ({ country, metrics }) => `
                <div class="fav-item-card">
                  <div class="fav-item-main" data-open-country="${esc(country.code)}" role="button" tabindex="0">
                    <span class="fav-flag-frame">${renderFlagSvg(country.code, 'md')}</span>
                    <div class="fav-item-copy">
                      <strong class="fav-item-title">${esc(country.nameZh)} (${esc(country.code)})</strong>
                      <div class="fav-item-sub">综合 ${metrics.overall} · 五维 ${metrics.compare5D.total} · 免签 ${metrics.mobilityTotal}</div>
                    </div>
                  </div>
                  <button type="button" class="fav-clean-x" data-toggle-bookmark="${esc(country.code)}" title="取消收藏" aria-label="取消收藏 ${esc(country.nameZh)}">×</button>
                </div>
              `
              )
              .join('')}
          </div>
        `
          : `<div style="font-size:12.5px;color:#5B718F;text-align:center;padding:14px;">暂无收藏国家，可在国家详情页点击「收藏」保存。</div>`
      }
    </section>

    <section class="white-card my-section-card">
      <div class="section-head">
        <span class="section-title">⭐ 保存的对比与叠加组合 (${saved.length})</span>
        <button type="button" class="section-link" data-nav="compare">前往对比台 →</button>
      </div>

      ${
        saved.length
          ? `
          <div class="fav-list-stack">
            ${saved
              .map(
                (item) => `
                <div class="fav-item-card">
                  <div class="fav-item-copy" style="cursor:pointer;" data-load-saved-combo="${esc(item.id)}">
                    <strong class="fav-item-title">${esc(item.title)}</strong>
                    <div class="fav-item-sub">包含：${esc(item.codes.join(' / '))} · 保存于 ${esc(item.createdAt)}</div>
                  </div>
                  <div class="fav-combo-actions">
                    <button type="button" class="fav-load-btn" data-load-saved-combo="${esc(item.id)}">载入</button>
                    <button type="button" class="fav-clean-x" data-delete-saved-combo="${esc(item.id)}" aria-label="删除组合">×</button>
                  </div>
                </div>
              `
              )
              .join('')}
          </div>
        `
          : `<div style="font-size:12.5px;color:#5B718F;text-align:center;padding:14px;">在「比较」或「规划」页点击「保存组合」即可在此快速复盘。</div>`
      }
    </section>
  `;
}

function renderQuizSection(state) {
  const ans = state.quizAnswers || { goal: 'cost', climate: 'mild', budget: 'mid' };
  const recs = computeQuizRecommendations(state);

  return `
    <section class="white-card">
      <div class="section-head">
        <span class="section-title">🧭 30 秒全球生活与护照偏好测验</span>
        <span class="pill pill-amber">纯规则匹配 · 非投资建议</span>
      </div>

      <div style="display:flex;flex-direction:column;gap:12px;">
        ${QUIZ_QUESTIONS.map(
          (q) => `
          <div style="background:#F6FAFF;border:1px solid #E2EFFC;border-radius:15px;padding:11px 12px;">
            <strong style="font-size:13px;display:block;margin-bottom:8px;color:#0F1F38;">${esc(q.title)}</strong>
            <div class="chip-row">
              ${q.options
                .map(
                  (opt) => `
                  <button
                    type="button"
                    class="chip ${ans[q.key] === opt.id ? 'active' : ''}"
                    data-quiz-q="${esc(q.key)}"
                    data-quiz-v="${esc(opt.id)}"
                  >${esc(opt.label)}</button>
                `
                )
                .join('')}
            </div>
          </div>
        `
        ).join('')}
      </div>
    </section>

    <section class="white-card">
      <div class="section-head">
        <span class="section-title">🎯 匹配度最高的已核验目的地</span>
      </div>
      <div class="two-col-grid">
        ${recs
          .map(({ country, metrics, matchScore }) => {
            const inCmp = state.compareCodes.includes(country.code);
            return `
              <article style="background:#F4F9FF;border:1px solid #D3E6FC;border-radius:16px;padding:12px;display:flex;flex-direction:column;gap:7px;">
                <div style="display:flex;align-items:center;justify-content:space-between;gap:6px;cursor:pointer;" data-open-country="${esc(country.code)}">
                  <div style="display:inline-flex;align-items:center;gap:7px;">
                    ${renderFlagSvg(country.code, 'sm')}
                    <strong>${esc(country.nameZh)}</strong>
                  </div>
                  <span class="pill pill-green mono">匹配 ${matchScore}%</span>
                </div>
                <div style="font-size:11.5px;color:#5B718F;">
                  免签 ${metrics.mobilityTotal} 地 · 月预算 $${country.economy.monthlyNomadUsd} · 游玩 ${metrics.compare5D.travel}/20
                </div>
                <div style="display:flex;gap:6px;margin-top:auto;">
                  <button type="button" class="btn btn-ghost btn-sm" style="flex:1;" data-open-country="${esc(country.code)}">详情</button>
                  <button type="button" class="btn ${inCmp ? 'btn-green' : 'btn-primary'} btn-sm" style="flex:1;" data-toggle-compare="${esc(country.code)}">
                    ${inCmp ? '✓ 已在对比' : '+ 加入对比'}
                  </button>
                </div>
              </article>
            `;
          })
          .join('')}
      </div>
    </section>
  `;
}

function renderPosterSection(state) {
  const cfg = state.posterConfig || { mode: 'compare', singleCode: 'CN' };
  return `
    <section class="white-card">
      <div class="section-head">
        <span class="section-title">🎨 Arara 分享海报工坊 <span class="section-sub">900×1350 高清导出</span></span>
      </div>

      <div class="chip-row" style="margin-bottom:10px;">
        <button type="button" class="chip ${cfg.mode === 'compare' ? 'active' : ''}" data-poster-mode="compare">⚖️ 当前护照对比台</button>
        <button type="button" class="chip ${cfg.mode === 'single' ? 'active' : ''}" data-poster-mode="single">🛂 单国生活卡片</button>
        <button type="button" class="chip ${cfg.mode === 'combo' ? 'active' : ''}" data-poster-mode="combo">🧪 多护照叠加卡</button>
      </div>

      <div class="two-col-grid" style="margin-bottom:12px;">
        ${
          cfg.mode === 'single'
            ? `
          <div class="form-field" style="margin-bottom:0;">
            <label for="poster-single-select">选择展示国家</label>
            <select id="poster-single-select">
              ${state.coreCountries
                .map((c) => `<option value="${esc(c.code)}" ${c.code === cfg.singleCode ? 'selected' : ''}>${esc(c.nameZh)} (${esc(c.code)})</option>`)
                .join('')}
            </select>
          </div>
        `
            : ''
        }
        <div class="form-field" style="margin-bottom:0;">
          <label for="poster-nickname">分享署名</label>
          <input id="poster-nickname" type="text" maxlength="18" value="${esc(state.userNickname || 'Arara Explorer')}" />
        </div>
        <div class="form-field" style="margin-bottom:0;">
          <label for="poster-ref">渠道 / 邀请参数 (ref)</label>
          <input id="poster-ref" class="mono" type="text" maxlength="22" value="${esc(state.refCode || 'arara_vip')}" />
        </div>
      </div>

      <div class="poster-preview-box">
        <canvas id="arara-poster-canvas" width="900" height="1350"></canvas>
        <div style="display:flex;gap:8px;flex-wrap:wrap;justify-content:center;">
          <button type="button" class="btn btn-primary" data-download-poster="1">⬇️ 下载高清 PNG 海报</button>
          <button type="button" class="btn btn-soft" data-copy-compare-link="1">🔗 复制分享链接</button>
        </div>
      </div>
    </section>
  `;
}

function renderPrivacySection(state) {
  const verCount = state.countriesIndex.filter((x) => x.dataStatus === 'VERIFIED').length;
  const unverCount = state.countriesIndex.length - verCount;
  const portalUrl = buildExternalPortalUrl('https://amandayan3163-oss.github.io/portuguese-250/', {
    ref: state.refCode,
    startapp: state.startAppParam,
  });

  return `
    <section class="white-card">
      <div class="section-head">
        <span class="section-title">📊 数据真实性台账与隔离说明</span>
        <span class="prov-badge prov-VERIFIED">v4.3.0</span>
      </div>
      <div style="font-size:12.5px;color:#2C415E;line-height:1.6;">
        <p style="margin:0 0 8px;">
          • <strong>诚实分片披露</strong>：全球共索引 <strong>${state.countriesIndex.length}</strong> 个国家和地区，其中 <strong>${verCount}</strong> 个核心国家提供完整双边签证矩阵与五维生活档案（<code>VERIFIED</code> / <code>SECONDARY</code>），其余 <strong>${unverCount}</strong> 个区域诚实标为 <code>UNVERIFIED</code> 索引骨架，绝不编造免签数。
        </p>
        <p style="margin:0 0 8px;">
          • <strong>会员档位占位说明</strong>：<code>FREE / PRO / PREMIUM / BUSINESS</code> 权益接口仅作架构预留，<strong>尚未接入真实支付</strong>，当前全站功能免费开放。
        </p>
        <p style="margin:0;">
          • <strong>独立仓库与缓存隔离</strong>：本站仅使用 <code>arara_passport_*</code> 本地存储与 <code>arara-passport-*</code> 离线缓存，与姊妹语言学习站互不干扰：
          <a href="${esc(portalUrl)}" target="_blank" rel="noopener noreferrer" style="color:#1379F0;font-weight:800;">访问 portuguese-250 ↗</a>
        </p>
      </div>
    </section>

    <section class="white-card">
      <div class="section-head">
        <span class="section-title">🛡️ 本机隐私与存储管理 (LGPD / GDPR)</span>
      </div>
      <p style="margin:0 0 10px;font-size:12px;color:#5B718F;line-height:1.55;">
        你的收藏国家、对比组合、自定义评分权重与 12 小时汇率缓存仅保存在当前浏览器本地，不上传任何个人身份信息。
      </p>
      <button type="button" class="btn btn-amber" data-clear-local-data="1">🗑️ 一键清除全部本机缓存数据</button>
    </section>
  `;
}

export function renderMyPage(state) {
  const sub = state.mySubtab || 'favs';

  return `
    ${renderSkyHeroBanner({
      variant: 'my',
      titleHtml: '我的身份<br/>与偏好档案',
      subtitle: '收藏夹 · 测验 · 海报 · 隐私管理',
      searchId: 'my-search-input',
      searchValue: state.mySearch || '',
      searchPlaceholder: '搜索任意国家，快速添加至我的收藏...',
      searchSubmitAction: 'my',
    })}
    ${
      (state.mySearch || '').trim()
        ? `<div class="quick-search-results">${state.ranked
            .filter(({ country }) =>
              `${country.code} ${country.iso3} ${country.nameZh} ${country.nameEn}`
                .toLowerCase()
                .includes(state.mySearch.trim().toLowerCase())
            )
            .slice(0, 5)
            .map(({ country }) => {
              const isFav = (state.bookmarks || []).includes(country.code);
              return `<div class="qs-row" data-toggle-bookmark="${esc(country.code)}"><div style="display:flex;align-items:center;gap:8px;">${renderFlagSvg(country.code, 'sm')}<strong>${esc(country.nameZh)} (${esc(country.code)})</strong></div><span class="pill ${isFav ? 'pill-green' : 'pill-blue'}">${isFav ? '★ 已收藏' : '☆ 收藏'}</span></div>`;
            })
            .join('')}</div>`
        : ''
    }

    <div class="seg-4-card my-seg-card" role="tablist" aria-label="我的档案导航">
      <button type="button" class="seg-tab ${sub === 'favs' ? 'active' : ''}" data-my-sub="favs">
        <span class="seg-ico">${UI_ICONS.myRibbonRed}</span><span>我的收藏</span>
      </button>
      <button type="button" class="seg-tab ${sub === 'quiz' ? 'active' : ''}" data-my-sub="quiz">
        <span class="seg-ico">${UI_ICONS.myCompassGold}</span><span>偏好测验</span>
      </button>
      <button type="button" class="seg-tab ${sub === 'poster' ? 'active' : ''}" data-my-sub="poster">
        <span class="seg-ico">${UI_ICONS.myPaletteArt}</span><span>分享海报</span>
      </button>
      <button type="button" class="seg-tab ${sub === 'privacy' ? 'active' : ''}" data-my-sub="privacy">
        <span class="seg-ico">${UI_ICONS.myShieldSilver}</span><span>数据隐私</span>
      </button>
    </div>

    ${
      sub === 'quiz'
        ? renderQuizSection(state)
        : sub === 'poster'
        ? renderPosterSection(state)
        : sub === 'privacy'
        ? renderPrivacySection(state)
        : renderFavsSection(state)
    }
  `;
}
