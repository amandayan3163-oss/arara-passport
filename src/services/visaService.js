/**
 * ARARA GLOBAL 2.0 — Strict Visa Matrix Service
 * Strictly separates VF / VOA / ETA / EVISA / VR / SELF / UNVERIFIED.
 * NEVER fabricates visa-free access for unverified territory pairs!
 */

export const VISA_PRIORITY = {
  SELF: 6,
  VF: 5,
  VOA: 4,
  ETA: 3,
  EVISA: 2,
  VR: 1,
  UNVERIFIED: 0,
};

export const VISA_META = {
  SELF: { label: '本国 / 锚点', short: '锚点', tone: 'self', color: '#FBBF24' },
  VF: { label: '免签直飞 (VF)', short: '免签', tone: 'vf', color: '#34D399' },
  VOA: { label: '落地签 (VOA)', short: '落地签', tone: 'voa', color: '#38BDF8' },
  ETA: { label: '电子旅行授权 (eTA)', short: 'eTA', tone: 'eta', color: '#F59E0B' },
  EVISA: { label: '电子签证 (e-Visa)', short: '电子签', tone: 'evisa', color: '#A78BFA' },
  VR: { label: '使馆贴纸签 (VR)', short: '需签', tone: 'vr', color: '#64748B' },
  UNVERIFIED: { label: '待核实 (UNVERIFIED)', short: '待核实', tone: 'unverified', color: '#475569' },
};

export function getVisaStatus(originCode, destCode, visaMatrix) {
  if (!originCode || !destCode) return 'UNVERIFIED';
  if (originCode === destCode) return 'SELF';
  const row = visaMatrix?.[originCode];
  if (!row || !(destCode in row)) return 'UNVERIFIED';
  return row[destCode] || 'UNVERIFIED';
}

export function isAccessibleStatus(status) {
  return status === 'SELF' || status === 'VF' || status === 'VOA' || status === 'ETA' || status === 'EVISA';
}

export function computeWelcomingBreakdown(targetCode, coreCountries, visaMatrix) {
  const groups = { VF: [], VOA: [], ETA: [], EVISA: [], VR: [], UNVERIFIED: [] };
  for (const orig of coreCountries) {
    if (orig.code === targetCode) continue;
    const status = getVisaStatus(orig.code, targetCode, visaMatrix);
    if (groups[status]) groups[status].push(orig);
  }
  const coreWelcoming = groups.VF.length + groups.VOA.length + groups.ETA.length + groups.EVISA.length;
  const coreTotal = Math.max(1, coreCountries.length - 1);
  return {
    groups,
    coreWelcoming,
    coreTotal,
    openPct: Math.round((coreWelcoming / coreTotal) * 100),
  };
}
