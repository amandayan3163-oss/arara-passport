/**
 * ARARA GLOBAL 2.0 — Global Business (10 Industries) Transparent Rule-Based Scorer
 */

export function scoreBusinessHub(industry, countryCode, hubsMap) {
  const vec = hubsMap?.[countryCode]?.[industry?.id];
  if (!industry || !Array.isArray(vec) || vec.length !== 4) {
    return {
      total: null,
      market: null,
      taxReg: null,
      talent: null,
      payment: null,
      status: 'UNVERIFIED',
    };
  }
  const [market, taxReg, talent, payment] = vec;
  const w = industry.weights;
  const total = Math.round(market * w.market + taxReg * w.taxReg + talent * w.talent + payment * w.payment);
  return {
    total,
    market,
    taxReg,
    talent,
    payment,
    status: 'SECONDARY',
  };
}

export function rankHubsForIndustry(industry, hubsMap, profilesMap) {
  if (!industry || !hubsMap) return [];
  return Object.keys(hubsMap)
    .map((code) => ({
      code,
      country: profilesMap[code],
      score: scoreBusinessHub(industry, code, hubsMap),
    }))
    .filter((x) => x.country && x.score.total !== null)
    .sort((a, b) => b.score.total - a.score.total);
}
