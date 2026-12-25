/**
 * GPU-Friendly Numeric Rollup Tween + Reduced-Motion Detection (Section 5)
 * Ease-out cubic 450–600ms; respects prefers-reduced-motion & Save-Data mode.
 */

export function prefersReducedMotion() {
  if (typeof window === 'undefined') return false;
  const mq = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const saveData = Boolean(navigator.connection && navigator.connection.saveData);
  return mq || saveData;
}

export function tweenNumber(el, fromVal, toVal, { duration = 520, decimals = 0, formatter = null } = {}) {
  if (!el) return;
  const fmt = formatter || ((v) => (decimals > 0 ? v.toFixed(decimals) : Math.round(v).toLocaleString('en-US')));
  if (prefersReducedMotion() || !Number.isFinite(fromVal) || !Number.isFinite(toVal) || fromVal === toVal) {
    el.textContent = fmt(toVal);
    return;
  }
  const start = performance.now();
  function frame(now) {
    const t = Math.min(1, (now - start) / duration);
    // Ease-out cubic
    const eased = 1 - Math.pow(1 - t, 3);
    const cur = fromVal + (toVal - fromVal) * eased;
    el.textContent = fmt(cur);
    if (t < 1) requestAnimationFrame(frame);
    else el.textContent = fmt(toVal);
  }
  requestAnimationFrame(frame);
}
