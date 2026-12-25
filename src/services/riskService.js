/**
 * ARARA GLOBAL 2.0 — Global Risk Assessment Service
 * Higher pillar score = safer/stronger resilience (0-100); returns UNVERIFIED when missing.
 */

export function computeRiskProfile(code, countryRisksMap) {
  const r = countryRisksMap?.[code];
  if (!r) {
    return {
      code,
      resilienceScore: null,
      riskLevel: 'UNVERIFIED',
      pillars: null,
      dataStatus: 'UNVERIFIED',
    };
  }
  const avg = Math.round(
    r.geopolitical * 0.22 +
      r.fxInflation * 0.22 +
      r.taxRegulatory * 0.20 +
      r.safetyInfra * 0.20 +
      r.bankingAccess * 0.16
  );
  const riskLevel = avg >= 85 ? '低风险 · 高韧性' : avg >= 70 ? '中低风险 · 稳健' : avg >= 58 ? '中等风险 · 需关注波动' : '偏高波动 · 强对冲';
  return {
    code,
    resilienceScore: avg,
    riskLevel,
    pillars: r,
    dataStatus: r.dataStatus || 'SECONDARY',
  };
}
