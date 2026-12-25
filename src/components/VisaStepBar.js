/**
 * Pure Click-Only Discrete Visa-Free Threshold Bar (Section 3 & Acceptance #1)
 * Discrete capsule clicks only with local micro-bounce scale(0.96 -> 1.04 -> 1) + cross-fade strip.
 */

import { esc } from './PassportBook.js';

export const VISA_DISCRETE_STEPS = [
  { value: 0, label: '全部护照', sub: '0+' },
  { value: 60, label: '60+ 地', sub: '进阶' },
  { value: 100, label: '100+ 地', sub: '畅行' },
  { value: 130, label: '130+ 地', sub: '强旅' },
  { value: 150, label: '150+ 地', sub: '高自由' },
  { value: 165, label: '165+ 地', sub: '黄金档' },
  { value: 170, label: '170+ 地', sub: '顶尖' },
];

export function renderVisaStepBar({ activeValue = 0, matchedCount = 0, totalCount = 50 }) {
  const ratioPct = Math.round((matchedCount / Math.max(1, totalCount)) * 100);
  const activeIdx = Math.max(
    0,
    VISA_DISCRETE_STEPS.findIndex((s) => s.value === Number(activeValue))
  );

  return `
    <div class="visa-step-box" aria-label="免签流动度离散档位筛选（仅支持点击）">
      <div class="visa-step-head">
        <div>
          <span class="filter-label" style="font-size:12.5px;color:#0F172A;">🛂 免签/流动度门槛（仅点击分档 · 禁用拖动）</span>
        </div>
        <div class="visa-step-counter">
          <span>当前命中</span>
          <strong class="mono" id="visa-bar-matched-num" data-tween-num="${matchedCount}">${matchedCount}</strong>
          <span>/ ${totalCount} 国</span>
          <span class="pill pill-green mono" style="margin-left:4px;">≥ ${activeValue} 地</span>
        </div>
      </div>

      <div class="visa-step-pills" role="radiogroup" aria-label="免签国家数离散档位">
        ${VISA_DISCRETE_STEPS.map((s) => {
          const isActive = Number(activeValue) === s.value;
          return `
            <button
              type="button"
              role="radio"
              aria-checked="${isActive}"
              class="visa-step-pill ${isActive ? 'active' : ''}"
              data-visa-step="${s.value}"
            >
              <span>${esc(s.label)}</span>
            </button>
          `;
        }).join('')}
      </div>

      <div class="visa-step-visual" aria-hidden="true">
        ${VISA_DISCRETE_STEPS.map((s, idx) => {
          const lit = idx <= activeIdx;
          return `<span class="visa-seg ${lit ? 'lit' : ''}"></span>`;
        }).join('')}
      </div>
      <div class="visa-step-foot">
        <span>命中占比：<strong class="mono">${ratioPct}%</strong>（点击上方档位胶囊即刻切换，零闪屏、不重载）</span>
      </div>
    </div>
  `;
}
