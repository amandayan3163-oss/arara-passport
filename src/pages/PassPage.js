/**
 * Center 8: Pass · 档案、高清雷达海报、权限分层占位（FREE/PRO/PREMIUM/BUSINESS）与 LGPD/GDPR 隐私清除
 */

import { esc } from '../components/PassportBook.js';
import { buildShareUrl, buildExternalPortalUrl } from '../services/storage.js';
import { ASSET_VER } from '../services/scoreService.js';

export function renderPassPage(state) {
  const { coreCountries, profilesMap, bookmarks, savedCombos, posterConfig, userNickname, refCode, startAppParam, meta } = state;
  const mode = posterConfig.mode || 'single';
  const singleCode = posterConfig.singleCode || 'CN';

  const currentShareUrl =
    mode === 'single'
      ? buildShareUrl({ country: singleCode, ref: refCode, startapp: startAppParam })
      : mode === 'compare'
      ? buildShareUrl({ presetCodes: state.compareCodes, mode: 'compare', ref: refCode, startapp: startAppParam })
      : buildShareUrl({ presetCodes: state.comboCodes, mode: 'combo', ref: refCode, startapp: startAppParam });

  const ptPortalUrl = buildExternalPortalUrl('https://amandayan3163-oss.github.io/portuguese-250/', {
    ref: refCode,
    startapp: startAppParam || 'arara_global',
  });

  return `
    <section class="hero-banner">
      <div class="hero-copy">
        <span class="hero-eyebrow">PASS · POSTER STUDIO, PLAN ENTITLEMENTS & LGPD/GDPR PRIVACY</span>
        <h1 class="hero-title">档案海报工坊 · 权限架构占位与隐私管理</h1>
        <p class="hero-desc">
          本地导出 900×1350 高清雷达战报海报；透明展示 FREE / PRO / PREMIUM / BUSINESS 权限分层占位（未接入真实支付，当前功能全免费体验），支持一键清除全部本机数据。
        </p>
      </div>
      <div class="hero-mascot-wrap">
        <div class="mascot-medallion lg">
          <img src="./src/assets/arara/arara_logo_hd.png?v=${ASSET_VER}" alt="Arara Pass" />
        </div>
      </div>
    </section>

    <div class="poster-layout" style="margin-bottom:16px;">
      <div class="card">
        <strong style="font-size:15px;display:block;margin-bottom:12px;">🎨 高清雷达战报海报配置</strong>
        <div class="form-field">
          <label>海报主题模式</label>
          <div class="filter-chip-row">
            <button type="button" class="chip ${mode === 'single' ? 'active' : ''}" data-poster-mode="single">🛂 单国五维雷达</button>
            <button type="button" class="chip ${mode === 'compare' ? 'active' : ''}" data-poster-mode="compare">⚖️ 五维对比战报</button>
            <button type="button" class="chip ${mode === 'combo' ? 'active' : ''}" data-poster-mode="combo">🧪 多护照组合战报</button>
          </div>
        </div>

        ${
          mode === 'single'
            ? `
          <div class="form-field">
            <label for="poster-single-select">选择海报主角国家（50 核心核验国）</label>
            <select id="poster-single-select">
              ${coreCountries
                .map((c) => `<option value="${esc(c.code)}" ${c.code === singleCode ? 'selected' : ''}>${esc(c.nameZh)} (${esc(c.code)}) · 五维 ${state.rankedMap[c.code]?.metrics.compare5D.total}/100</option>`)
                .join('')}
            </select>
          </div>
        `
            : `<div class="card-soft" style="margin-bottom:10px;font-size:12px;">当前数据源：${(mode === 'compare' ? state.compareCodes : state.comboCodes).map((c) => profilesMap[c]?.nameZh || c).join(mode === 'compare' ? ' vs ' : ' + ')}</div>`
        }

        <div class="form-field">
          <label for="poster-nickname">制图署名</label>
          <input id="poster-nickname" type="text" value="${esc(userNickname)}" maxlength="18" />
        </div>

        <div class="two-col-grid" style="gap:8px;">
          <div class="form-field">
            <label for="poster-ref">来源参数 (<code>ref</code>)</label>
            <input id="poster-ref" type="text" value="${esc(refCode)}" maxlength="24" />
          </div>
          <div class="form-field">
            <label for="poster-startapp">TG Mini App (<code>startapp</code>)</label>
            <input id="poster-startapp" type="text" value="${esc(startAppParam)}" placeholder="可选" maxlength="28" />
          </div>
        </div>

        <div class="card-soft" style="margin-bottom:12px;">
          <div style="font-size:11px;color:#94A3B8;margin-bottom:4px;">🔗 分享直达链接</div>
          <div class="mono" style="font-size:11px;white-space:nowrap;overflow-x:auto;color:#38BDF8;">${esc(currentShareUrl)}</div>
        </div>

        <div style="display:flex;gap:8px;flex-wrap:wrap;">
          <button type="button" class="btn btn-primary" data-download-poster="1">⬇️ 导出 PNG 海报</button>
          <button type="button" class="btn btn-blue" data-copy-text="${esc(currentShareUrl)}">📋 复制链接</button>
        </div>
      </div>

      <div class="poster-preview-box">
        <div style="font-size:12px;color:#94A3B8;">📱 实时高清预览 (900×1350)</div>
        <canvas id="arara-poster-canvas" width="900" height="1350" aria-label="ARARA GLOBAL 2.0 雷达海报预览"></canvas>
      </div>
    </div>

    <!-- Entitlement & Payment Placeholder Architecture (Honest: No live billing claimed) -->
    <div class="card" style="margin-bottom:16px;">
      <div style="display:flex;align-items:center;justify-content:space-between;flex-wrap:wrap;gap:8px;margin-bottom:10px;">
        <strong style="font-size:15px;">🪪 权限分级与支付接口占位（FREE / PRO / PREMIUM / BUSINESS）</strong>
        <span class="prov-badge prov-ESTIMATED">NOT IMPLEMENTED · 尚未接入真实支付</span>
      </div>
      <div style="font-size:12px;color:#94A3B8;margin-bottom:12px;">
        诚实说明：当前为纯静态前端版本，所有已上线的数据、对比台与计算器均为 <strong>FREE 免费体验</strong>；以下 PRO / PREMIUM / BUSINESS 仅预留前端权限边界与未来支付回调接口位，绝不误导付费。
      </div>
      <div style="display:grid;grid-template-columns:repeat(auto-fit,minmax(215px,1fr));gap:10px;">
        ${meta.planTiers
          .map(
            (tier) => `
            <div class="card-soft" style="${tier.id === 'FREE' ? 'border-color:#34D399;' : ''}">
              <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:6px;">
                <strong style="font-size:13.5px;color:${tier.id === 'FREE' ? '#34D399' : '#CBD5E1'};">${esc(tier.name)}</strong>
              </div>
              <div style="margin-bottom:8px;">
                <span class="pill ${tier.status === 'ACTIVE' ? 'pill-green' : 'pill-slate'}" style="font-size:10px;">${esc(tier.priceLabel)}</span>
              </div>
              <ul style="margin:0;padding-left:16px;font-size:11.5px;color:#94A3B8;line-height:1.55;">
                ${tier.features.map((ft) => `<li>${esc(ft)}</li>`).join('')}
              </ul>
            </div>
          `
          )
          .join('')}
      </div>
    </div>

    <div class="two-col-grid" style="margin-bottom:16px;">
      <div class="card">
        <strong style="font-size:14.5px;display:block;margin-bottom:8px;">⭐ 已收藏国家 (${bookmarks.length})</strong>
        <div class="dest-grid" style="margin-top:0;">
          ${bookmarks
            .filter((c) => profilesMap[c])
            .map(
              (c) => `
              <div class="dest-chip" data-open-drawer="${esc(c)}">
                <span>${esc(profilesMap[c].nameZh)} (${esc(c)})</span>
                <span class="mono" style="color:#34D399;">${state.rankedMap[c]?.metrics.compare5D.total ?? '—'}分</span>
              </div>
            `
            )
            .join('')}
        </div>
      </div>

      <div class="card">
        <strong style="font-size:14.5px;display:block;margin-bottom:8px;">🗂️ 已保存方案 (${savedCombos.length})</strong>
        ${savedCombos
          .map(
            (item) => `
            <div class="fx-row" style="margin-bottom:6px;flex-wrap:wrap;gap:6px;">
              <div>
                <div style="font-size:12.5px;font-weight:800;">${esc(item.title)}</div>
                <div style="font-size:10.5px;color:#64748B;">${item.codes.join(' / ')}</div>
              </div>
              <div style="display:flex;gap:5px;margin-left:auto;">
                <button type="button" class="btn btn-blue btn-sm" data-load-saved-combo="${esc(item.id)}">打开</button>
                <button type="button" class="btn btn-ghost btn-sm" data-delete-saved-combo="${esc(item.id)}">删</button>
              </div>
            </div>
          `
          )
          .join('')}
      </div>
    </div>

    <!-- LGPD / GDPR Privacy & Clear Local Storage + Isolated Cross-Site Link -->
    <div class="card" style="border-color:rgba(245,158,11,0.4);">
      <strong style="font-size:14.5px;display:block;margin-bottom:6px;">🔐 LGPD / GDPR 本地数据隐私与缓存清理</strong>
      <p style="margin:0 0 12px;font-size:12px;color:#CBD5E1;line-height:1.55;">${esc(meta.disclaimers.privacy)}</p>
      <div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;">
        <button type="button" class="btn btn-danger btn-sm" data-clear-local-data="1">🧹 一键清除全部本机数据（仅限 arara_passport_*）</button>
        <a class="btn btn-ghost btn-sm" href="${esc(ptPortalUrl)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">🦜 前往独立外语站 portuguese-250 ↗</a>
      </div>
    </div>
  `;
}
