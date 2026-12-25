/**
 * Pure Click-Only Discrete Visa-Free Threshold Bar (Bright Pastel Style)
 * Discrete click capsules only — no slider or drag scrub!
 */

import { esc } from './PassportBook.js';

export const VISA_DISCRETE_STEPS = [
  { value: 0, label: '全部' },
  { value: 60, label: '60+ 地' },
  { value: 100, label: '100+ 地' },
  { value: 130, label: '130+ 地' },
  { value: 150, label: '150+ 地' },
  { value: 165, label: '165+ 地' },
  { value: 170, label: '170+ 地' },
];

export function renderVisaStepBar({ activeValue = 0, matchedCount = 0, totalCount = 50 }) {
  const activeIdx = Math.max(
    0,
    VISA_DISCRETE_STEPS.findIndex((s) => s.value === Number(activeValue))
  );

  return `
    <div class="visa-step-box" aria-label="免签目的地离散档位筛选（纯点击）">
      <div class="visa-step-head">
        <span class="visa-step-title">🛂 免签目的地数量筛选</span>
        <div class="visa-step-counter">
          <span>符合</span>
          <strong class="mono" id="visa-bar-matched-num">${matchedCount}</strong>
          <span>/ ${totalCount} 国</span>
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
    </div>
  `;
}
