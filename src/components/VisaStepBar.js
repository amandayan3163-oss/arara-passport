/**
 * Pure Click-Only Discrete Visa-Free Threshold Bar (ARARA GLOBAL 2.0)
 * Discrete capsule clicks only with local micro-bounce scale(0.96 -> 1.04 -> 1) + cross-fade strip.
 */

import { esc } from './PassportBook.js';

export const VISA_DISCRETE_STEPS = [
  { value: 0, label: '全部 50 核心' },
  { value: 60, label: '60+ 地' },
  { value: 100, label: '100+ 地' },
  { value: 130, label: '130+ 地' },
  { value: 150, label: '150+ 地' },
  { value: 165, label: '165+ 地' },
  { value: 170, label: '170+ 地' },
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
        <span class="filter-label" style="font-size:12px;color:#F1F5F9;">🛂 免签/流动度分档（纯点击 · 禁拖动）</span>
        <div class="visa-step-counter">
          <span>命中</span>
          <strong class="mono" id="visa-bar-matched-num">${matchedCount}</strong>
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
            >${esc(s.label)}</button>
          `;
        }).join('')}
      </div>

      <div class="visa-step-visual" aria-hidden="true">
        ${VISA_DISCRETE_STEPS.map((_, idx) => `<span class="visa-seg ${idx <= activeIdx ? 'lit' : ''}"></span>`).join('')}
      </div>
      <div class="visa-step-foot">
        命中占比：<strong class="mono" style="color:#CBD5E1;">${ratioPct}%</strong>（点击即刻切换，零重载不闪屏）
      </div>
    </div>
  `;
}
