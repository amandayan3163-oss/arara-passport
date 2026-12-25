/**
 * Tab 5: 我的身份档案、小测验与高清海报工坊 (Passport Pass v2.0)
 * - HD Canvas Radar Poster exporter with ref & Telegram Mini App `startapp` hook
 * - Cross-site isolated referral link to `portuguese-250` (plain external link, zero shared runtime state)
 * - 4-question Identity/Tax Scenario Quiz launcher
 */

import { esc } from '../components/PassportBook.js';
import { buildShareUrl, buildExternalPortalUrl } from '../services/storage.js';
import { ASSET_VER } from '../engine/scoring.js';

export function renderPassPage(state) {
  const { countries, countriesMap, bookmarks, savedCombos, posterConfig, userNickname, refCode, startAppParam, meta } = state;
  const mode = posterConfig.mode || 'single';
  const singleCode = posterConfig.singleCode || 'CN';

  const currentShareUrl =
    mode === 'single'
      ? buildShareUrl({ country: singleCode, ref: refCode, startapp: startAppParam })
      : mode === 'compare'
      ? buildShareUrl({ presetCodes: state.compareCodes, mode: 'compare', ref: refCode, startapp: startAppParam })
      : buildShareUrl({
          presetCodes: [state.comboBase, ...(state.comboExtras || [])],
          mode: 'combo',
          ref: refCode,
          startapp: startAppParam,
        });

  const ptPortalUrl = buildExternalPortalUrl('https://amandayan3163-oss.github.io/portuguese-250/', {
    ref: refCode,
    startapp: startAppParam || 'arara_passport',
  });

  return `
    <section class="hero-banner">
      <div class="hero-copy">
        <span class="hero-eyebrow">🎨 Passport Pass · 档案、场景测验与海报工坊</span>
        <h1 class="hero-title">导出高清 Arara 手账雷达战报海报</h1>
        <p class="hero-desc">
          管理你的收藏国家与对比组合，支持 <code>ref</code> 邀请码与 Telegram Mini App <code>startapp</code> 导流参数；跨站跳转完全隔离、不共享缓存。
        </p>
        <div class="hero-actions">
          <button type="button" class="btn btn-amber btn-sm" data-open-quiz="1">🧭 做 4 题身份/税务场景小测验</button>
        </div>
      </div>
      <img class="hero-mascot" src="./src/assets/arara/arara_world_hd.png?v=${ASSET_VER}" alt="Arara 环球手账领航员" />
    </section>

    <div class="poster-layout" style="margin-bottom:18px;">
      <div class="card">
        <strong style="font-size:15.5px;display:block;margin-bottom:12px;">🛠️ 海报参数与渠道埋点配置</strong>

        <div class="form-field">
          <label>海报主题模式</label>
          <div class="filter-chip-row">
            <button type="button" class="chip ${mode === 'single' ? 'active' : ''}" data-poster-mode="single">🛂 单国四维雷达卡</button>
            <button type="button" class="chip ${mode === 'compare' ? 'active' : ''}" data-poster-mode="compare">⚖️ 多国对比战报</button>
            <button type="button" class="chip ${mode === 'combo' ? 'active' : ''}" data-poster-mode="combo">🧪 双籍叠加战报</button>
          </div>
        </div>

        ${
          mode === 'single'
            ? `
          <div class="form-field">
            <label for="poster-single-select">选择海报主角国家</label>
            <select id="poster-single-select">
              ${countries
                .map(
                  (c) =>
                    `<option value="${esc(c.code)}" ${c.code === singleCode ? 'selected' : ''}>${esc(c.nameZh)} (${esc(c.code)}) · ${esc(c.nameEn)}</option>`
                )
                .join('')}
            </select>
          </div>
        `
            : mode === 'compare'
            ? `
          <div class="card-soft" style="margin-bottom:11px;font-size:12.5px;font-weight:800;">
            当前对比台组合：${state.compareCodes.map((c) => `${countriesMap[c]?.nameZh || c} (${c})`).join(' vs ')}
            <div style="margin-top:6px;"><button type="button" class="btn btn-ghost btn-sm" data-nav="compare">去对比台调整国家 →</button></div>
          </div>
        `
            : `
          <div class="card-soft" style="margin-bottom:11px;font-size:12.5px;font-weight:800;">
            当前叠加组合：${[state.comboBase, ...(state.comboExtras || [])].map((c) => `${countriesMap[c]?.nameZh || c} (${c})`).join(' + ')}
            <div style="margin-top:6px;"><button type="button" class="btn btn-ghost btn-sm" data-nav="combo">去叠加实验室调整 →</button></div>
          </div>
        `
        }

        <div class="form-field">
          <label for="poster-nickname">制图人昵称（印在海报底部）</label>
          <input id="poster-nickname" type="text" value="${esc(userNickname)}" placeholder="例如：Arara 探索家" maxlength="18" />
        </div>

        <div class="two-col-grid" style="gap:8px;">
          <div class="form-field">
            <label for="poster-ref">渠道码（<code>ref=</code>）</label>
            <input id="poster-ref" type="text" value="${esc(refCode)}" placeholder="arara_vip" maxlength="24" />
          </div>
          <div class="form-field">
            <label for="poster-startapp">TG Mini App 参数（<code>startapp=</code>）</label>
            <input id="poster-startapp" type="text" value="${esc(startAppParam)}" placeholder="可选，如 cmp_cn_sg" maxlength="28" />
          </div>
        </div>

        <div class="card-soft" style="margin-bottom:12px;">
          <div style="font-size:11.5px;font-weight:900;color:#475569;margin-bottom:4px;">🔗 裂变直达链接（支持回显与 TG Mini App 参数）</div>
          <div class="mono" style="font-size:11.5px;white-space:nowrap;overflow-x:auto;padding-bottom:2px;color:#0369A1;">${esc(currentShareUrl)}</div>
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:8px;">
          <button type="button" class="btn btn-primary" data-download-poster="1">⬇️ 导出高清 PNG 海报 (900×1350)</button>
          <button type="button" class="btn btn-blue" data-copy-text="${esc(currentShareUrl)}">📋 复制分享链接</button>
        </div>
      </div>

      <div class="poster-preview-box">
        <div style="font-size:12.5px;font-weight:900;color:#475569;">📱 实时高清预览（Canvas 本地渲染）</div>
        <canvas id="arara-poster-canvas" width="900" height="1350" aria-label="Arara 雷达海报预览"></canvas>
      </div>
    </div>

    <div class="two-col-grid">
      <div class="card">
        <strong style="font-size:15px;display:block;margin-bottom:10px;">⭐ 我收藏的目标国家 (${bookmarks.length})</strong>
        ${
          bookmarks.length
            ? `
          <div class="dest-grid" style="margin-top:0;">
            ${bookmarks
              .filter((c) => countriesMap[c])
              .map((c) => {
                const co = countriesMap[c];
                const m = state.rankedMap[c]?.metrics;
                return `
                  <div class="dest-chip" data-open-drawer="${esc(c)}" role="button" tabindex="0">
                    <span>${esc(co.nameZh)} (${esc(c)})</span>
                    <span class="pill pill-green mono" style="padding:2px 7px;font-size:11px;">${m?.compare4D.total ?? ''}分</span>
                  </div>
                `;
              })
              .join('')}
          </div>
        `
            : `<p style="font-size:13px;font-weight:700;color:#64748B;margin:0;">在国家抽屉点 ☆ 收藏，即可在这里快速回看。</p>`
        }
      </div>

      <div class="card">
        <strong style="font-size:15px;display:block;margin-bottom:10px;">🗂️ 已保存的对比与叠加方案 (${savedCombos.length})</strong>
        ${
          savedCombos.length
            ? savedCombos
                .map(
                  (item) => `
                <div class="fx-row" style="margin-bottom:8px;padding:10px 12px;flex-wrap:wrap;gap:8px;">
                  <div>
                    <div style="font-size:13px;font-weight:900;color:#0F172A;">${esc(item.title)}</div>
                    <div style="font-size:11px;font-weight:700;color:#64748B;">${item.type === 'combo' ? '🧪 双籍叠加' : '⚖️ 对比台'} · ${item.codes.join(' / ')}</div>
                  </div>
                  <div style="display:flex;gap:6px;margin-left:auto;">
                    <button type="button" class="btn btn-blue btn-sm" data-load-saved-combo="${esc(item.id)}">打开</button>
                    <button type="button" class="btn btn-ghost btn-sm" data-delete-saved-combo="${esc(item.id)}">删</button>
                  </div>
                </div>
              `
                )
                .join('')
            : `<p style="font-size:13px;font-weight:700;color:#64748B;margin:0;">去对比台或叠加实验室点「保存」吧！</p>`
        }
      </div>
    </div>

    <!-- Section 0 & 7: Cross-site isolated referral + non-custodial / signed redirect hook -->
    <div class="lead-cta-card">
      <div style="display:flex;align-items:center;gap:12px;">
        <img src="./src/assets/arara/arara_logo_hd.png?v=${ASSET_VER}" alt="Arara 徽章" width="54" height="54" style="object-fit:contain;" />
        <div>
          <strong style="font-size:15px;color:#0F172A;">跨站生态与出海扩展钩子（强隔离纯外链）</strong>
          <div style="font-size:12px;font-weight:700;color:#475569;">外语学习站与护照站仓库/缓存完全独立；红包/推广激励仅走独立非托管签名跳转，静态页不存账本。</div>
        </div>
      </div>
      <div style="display:flex;gap:8px;flex-wrap:wrap;">
        <a class="btn btn-blue btn-sm" href="${esc(ptPortalUrl)}" target="_blank" rel="noopener noreferrer" style="text-decoration:none;">🦜 前往 Arara 葡语站 ↗</a>
        <button type="button" class="btn btn-primary btn-sm" data-open-lead-modal="1">🚀 导出评估清单</button>
      </div>
    </div>

    <div class="disclaimer-box">
      <strong>合规与测算声明：</strong>${esc(meta.disclaimers.general)}
    </div>
  `;
}
