/**
 * Sticky Top FX Quote Bar (ARARA GLOBAL 2.0 Dark Intelligence Terminal)
 * Default base CNY, switchable CNY / USD / EUR, bidirectional 10,000 converter,
 * explicit provenance badge (VERIFIED / SECONDARY / ESTIMATED / EXPIRED) & "参考报价 / 非实盘".
 */

import { esc } from './PassportBook.js';
import { convertAmount, formatFxRate, formatMoneyShort } from '../services/fx.js';

const BASE_CURRENCIES = ['CNY', 'USD', 'EUR'];

export function renderFxTopBar(state) {
  const { fx, fxBase, fxTarget, fxAmount, coreCountries } = state;
  const rates = fx.rates;
  const base = BASE_CURRENCIES.includes(fxBase) ? fxBase : 'CNY';
  const target = rates[fxTarget] ? fxTarget : base === 'USD' ? 'CNY' : 'USD';
  const amount = Number.isFinite(Number(fxAmount)) && Number(fxAmount) >= 0 ? Number(fxAmount) : 10000;

  const forwardRate = convertAmount(1, base, target, rates);
  const reverseRate = convertAmount(1, target, base, rates);
  const converted = convertAmount(amount, base, target, rates);

  const curSeen = new Map();
  coreCountries.forEach((c) => {
    if (!curSeen.has(c.economy.currency)) {
      curSeen.set(c.economy.currency, `${c.economy.currency} · ${c.economy.currencyName} (${c.nameZh})`);
    }
  });
  const targetOptions = [...curSeen.entries()]
    .map(([code, label]) => `<option value="${esc(code)}" ${code === target ? 'selected' : ''}>${esc(label)}</option>`)
    .join('');

  return `
    <div class="fx-topbar-inner">
      <div class="fx-tb-left">
        <div class="fx-tb-title-row">
          <span class="fx-tb-tag">💱 置顶换汇报价</span>
          <span class="pill pill-amber" style="font-size:10px;padding:2px 7px;">参考报价 / 非实盘</span>
          <span class="prov-badge prov-${esc(fx.provenance || 'ESTIMATED')}">${esc(fx.provenance || 'ESTIMATED')} · ${esc(fx.label)}</span>
        </div>
        <div class="fx-tb-rates mono">
          <span>1 ${esc(base)} = <strong id="fx-fwd-num">${formatFxRate(forwardRate)}</strong> ${esc(target)}</span>
          <span class="fx-sep">·</span>
          <span>1 ${esc(target)} = <strong>${formatFxRate(reverseRate)}</strong> ${esc(base)}</span>
        </div>
      </div>

      <div class="fx-tb-controls">
        <div class="fx-base-group" role="group" aria-label="切换基准币种">
          ${BASE_CURRENCIES.map(
            (b) => `<button type="button" class="fx-base-btn ${base === b ? 'active' : ''}" data-fx-base="${b}">${b}</button>`
          ).join('')}
        </div>

        <div class="fx-conv-box">
          <input
            type="number"
            id="fx-topbar-amount"
            class="fx-amt-input mono"
            value="${amount}"
            min="0"
            step="1000"
            aria-label="基准换算金额"
          />
          <span class="mono fx-cur-code">${esc(base)}</span>
          <button type="button" class="fx-swap-btn" data-fx-swap="1" title="对调币种" aria-label="对调币种">⇄</button>
          <span class="mono fx-result-val" id="fx-converted-num">${formatMoneyShort(converted)}</span>
          <select id="fx-topbar-target" class="fx-target-select" aria-label="目标币种">${targetOptions}</select>
        </div>

        <button type="button" class="btn btn-ghost btn-sm" data-refresh-fx="1" title="刷新汇率">↻</button>
      </div>
    </div>
  `;
}
