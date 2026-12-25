/**
 * Tab 5: 我的身份档案与海报工坊 (Passport Pass & Poster Studio)
 * Saved combos & bookmarked passports + Live HD Canvas Radar Poster exporter + ref/UTM share loop
 */

import { esc } from '../components/PassportBook.js';
import { buildShareUrl } from '../services/storage.js';

export function renderPassPage(state) {
  const { countries, countriesMap, bookmarks, savedCombos, posterConfig, userNickname, refCode, meta } = state;
  const mode = posterConfig.mode || 'single';

  const currentShareUrl =
    mode === 'single'
      ? buildShareUrl({ country: posterConfig.singleCode || 'BR', ref: refCode })
      : mode === 'compare'
      ? buildShareUrl({ presetCodes: state.compareCodes, mode: 'compare', ref: refCode })
      : buildShareUrl({
          presetCodes: [state.comboBase, ...(state.comboExtras || [])],
          mode: 'combo',
          ref: refCode,
        });

  return `
    <section class="hero-banner">
      <div class="hero-copy">
        <span class="hero-eyebrow">🎨 Passport Pass · 身份档案与海报工坊</span>
        <h1 class="hero-title">一键导出 Arara 卡通雷达战报海报</h1>
        <p class="hero-desc">
          管理你的收藏国家与对比/叠加组合，自动注入渠道码（<code>ref</code>）与预设参数（<code>preset</code>），一键保存高清分享图用于社媒引流。
        </p>
      </div>
      <img class="hero-mascot" src="./src/assets/arara/parrot_champ_leap.png" alt="Arara 冠军鹦鹉" />
    </section>

    <div class="poster-layout" style="margin-bottom:18px;">
      <div class="card">
        <strong style="font-size:15.5px;display:block;margin-bottom:12px;">🛠️ 海报参数与渠道埋点配置</strong>

        <div class="form-field">
          <label>海报主题模式</label>
          <div class="filter-chip-row">
            <button class="chip ${mode === 'single' ? 'active' : ''}" data-poster-mode="single">🇧🇷 单国深度雷达卡</button>
            <button class="chip ${mode === 'compare' ? 'active' : ''}" data-poster-mode="compare">⚖️ 多国对比战报</button>
            <button class="chip ${mode === 'combo' ? 'active' : ''}" data-poster-mode="combo">🧪 双籍叠加战报</button>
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
                    `<option value="${esc(c.code)}" ${c.code === (posterConfig.singleCode || 'BR') ? 'selected' : ''}>${esc(c.nameZh)} (${esc(c.code)}) · ${esc(c.nameEn)}</option>`
                )
                .join('')}
            </select>
          </div>
        `
            : mode === 'compare'
            ? `
          <div class="card-soft" style="margin-bottom:11px;font-size:12.5px;font-weight:800;">
            当前对比台组合：${state.compareCodes.map((c) => `${countriesMap[c]?.flag || ''} ${countriesMap[c]?.nameZh || c}`).join(' vs ')}
            <div style="margin-top:6px;"><button class="btn btn-ghost btn-sm" data-nav="compare">去对比台调整国家 →</button></div>
          </div>
        `
            : `
          <div class="card-soft" style="margin-bottom:11px;font-size:12.5px;font-weight:800;">
            当前叠加组合：${[state.comboBase, ...(state.comboExtras || [])].map((c) => `${countriesMap[c]?.flag || ''} ${countriesMap[c]?.nameZh || c}`).join(' + ')}
            <div style="margin-top:6px;"><button class="btn btn-ghost btn-sm" data-nav="combo">去叠加实验室调整配方 →</button></div>
          </div>
        `
        }

        <div class="form-field">
          <label for="poster-nickname">制图人昵称（印在海报底部）</label>
          <input id="poster-nickname" type="text" value="${esc(userNickname)}" placeholder="例如：巴西探路官 / Arara" maxlength="18" />
        </div>

        <div class="form-field">
          <label for="poster-ref">渠道码 / 邀请参数（<code>ref=</code>）</label>
          <input id="poster-ref" type="text" value="${esc(refCode)}" placeholder="例如：xhs_br01 / arara_vip" maxlength="24" />
        </div>

          <div class="card-soft" style="margin-bottom:12px;">
          <div style="font-size:11.5px;font-weight:900;color:#475569;margin-bottom:4px;">🔗 自动生成裂变直达链接（支持回显预设）</div>
          <div class="mono" style="font-size:11.5px;white-space:nowrap;overflow-x:auto;padding-bottom:2px;color:#0369A1;">${esc(currentShareUrl)}</div>
        </div>

        <div style="display:flex;flex-wrap:wrap;gap:8px;">
          <button class="btn btn-primary" data-download-poster="1">⬇️ 导出高清 PNG 海报 (900×1350)</button>
          <button class="btn btn-blue" data-copy-text="${esc(currentShareUrl)}">📋 复制带参分享链接</button>
        </div>
      </div>

      <div class="poster-preview-box">
        <div style="font-size:12.5px;font-weight:900;color:#475569;">📱 实时高清预览（Canvas 本地渲染，零水印）</div>
        <canvas id="arara-poster-canvas" width="900" height="1350" aria-label="Arara 雷达海报预览"></canvas>
      </div>
    </div>

    <div class="two-col-grid">
      <div class="card">
        <strong style="font-size:15px;display:block;margin-bottom:10px;">⭐ 我收藏的目标护照 (${bookmarks.length})</strong>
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
                  <div class="dest-chip" data-open-country="${esc(c)}" role="button" tabindex="0">
                    <span>${esc(co.flag)} ${esc(co.nameZh)}</span>
                    <span class="pill pill-green mono" style="padding:2px 7px;font-size:11px;">${m?.overall ?? ''}分</span>
                  </div>
                `;
              })
              .join('')}
          </div>
        `
            : `<p style="font-size:13px;font-weight:700;color:#64748B;margin:0;">在任意国家详情页点 ☆ 收藏，即可在这里快速回看。</p>`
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
                    <div style="font-size:11px;font-weight:700;color:#64748B;">${item.type === 'combo' ? '🧪 双籍叠加' : '⚖️ 对比矩阵'} · ${item.codes.join(' / ')}</div>
                  </div>
                  <div style="display:flex;gap:6px;margin-left:auto;">
                    <button class="btn btn-blue btn-sm" data-load-saved-combo="${esc(item.id)}">打开</button>
                    <button class="btn btn-ghost btn-sm" data-delete-saved-combo="${esc(item.id)}">删</button>
                  </div>
                </div>
              `
                )
                .join('')
            : `<p style="font-size:13px;font-weight:700;color:#64748B;margin:0;">还没有保存方案，去对比台或叠加实验室点「保存」吧！</p>`
        }
      </div>
    </div>

    <div class="lead-cta-card">
      <div style="display:flex;align-items:center;gap:12px;">
        <img src="./src/assets/arara/arara_logo_head.png" alt="Arara 品牌头像" width="52" height="52" style="object-fit:contain;" />
        <div>
          <strong style="font-size:15px;color:#0F172A;">想要定制巴西 / 欧盟 / 中东身份与语言落地路线？</strong>
          <div style="font-size:12.5px;font-weight:700;color:#475569;">可对接你的 Arara 葡语学习与身份规划主阵地或高意向表单（自动携带 ref=${esc(refCode)}）。</div>
        </div>
      </div>
      <button class="btn btn-primary btn-sm" data-open-lead-modal="1">🚀 预约 / 导出咨询清单</button>
    </div>

    <div class="disclaimer-box">
      <strong>测算说明与合规免责声明：</strong>${esc(meta.disclaimers.general)}
    </div>
  `;
}
