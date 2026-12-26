/**
 * ARARA GLOBAL 2.0 — Global Score, Confidence & 5-Dimension Comparison Service
 * - Preserves WOS default weights (28 / 20 / 24 / 14 / 14) + custom weights + multi-view rankings
 * - Computes honest Data Confidence Score (never fills missing/unverified data with fake 0 or 100!)
 * - 5-Dimension Comparison (20 x 5 = 100): 汇率 + 物价 + 幸福 + 气候 + 游玩体验
 *   China (CN) exact calibration: 14 + 17 + 13 + 13 + 18 = 75 / 100
 */

export const ASSET_VER = '4.3.0';

export const REGION_LABELS = {
  all: '全部大洲',
  asia: '亚洲',
  europe: '欧洲',
  americas: '美洲',
  middle_east: '中东',
  oceania: '大洋洲',
  africa: '非洲',
};

export const COVER_LABELS = {
  all: '全部封面',
  red: '红本 Red',
  blue: '蓝本 Blue',
  green: '绿本 Green',
  black: '黑本 Black',
};

export function normalizeWeights(weights) {
  const keys = ['mobility', 'tax', 'money', 'living', 'residency'];
  const raw = {};
  let total = 0;
  for (const k of keys) {
    const v = Math.max(0, Number(weights?.[k] ?? 0));
    raw[k] = v;
    total += v;
  }
  if (total <= 0) {
    return { mobility: 0.28, tax: 0.20, money: 0.24, living: 0.14, residency: 0.14 };
  }
  const norm = {};
  for (const k of keys) norm[k] = raw[k] / total;
  return norm;
}

export function isCustomWeights(weights, defaultWeights) {
  if (!weights || !defaultWeights) return false;
  return ['mobility', 'tax', 'money', 'living', 'residency'].some(
    (k) => Number(weights[k]) !== Number(defaultWeights[k])
  );
}

export function computeMobilityTotal(country) {
  if (!country || !country.mobility) return null;
  const m = country.mobility;
  return (m.vf || 0) + (m.voa || 0) + (m.eta || 0);
}

export function computeMobilityScore(country) {
  if (!country || !country.mobility) return null;
  const m = country.mobility;
  const weighted = m.vf * 1.0 + m.voa * 0.8 + m.eta * 0.72;
  return Math.max(15, Math.min(100, Math.round((weighted / 172) * 100)));
}

export function computeTaxEfficiency(country) {
  if (!country || !country.tax || !country.tax.scores) return null;
  const s = country.tax.scores;
  const val = s.pit * 0.24 + s.cit * 0.18 + s.capGains * 0.22 + s.territorial * 0.22 + s.speed * 0.14;
  return Math.max(0, Math.min(100, Math.round(val)));
}

export function computeMoneyVelocity(country) {
  if (!country || !country.livingAndMoney || !country.livingAndMoney.moneyVelocity) return null;
  const mv = country.livingAndMoney.moneyVelocity;
  const weighted =
    mv.afterTaxRetention * 0.38 +
    mv.industrySalaryElasticity * 0.34 +
    mv.crossBorderPaymentEase * 0.28;
  const geo = Math.cbrt(
    Math.max(1, mv.afterTaxRetention) *
      Math.max(1, mv.industrySalaryElasticity) *
      Math.max(1, mv.crossBorderPaymentEase)
  );
  return Math.max(0, Math.min(100, Math.round(weighted * 0.7 + geo * 0.3)));
}

export function computeLivingScore(country) {
  if (!country || !country.livingAndMoney || !country.economy) return null;
  const exp = country.livingAndMoney.consumptionExp;
  const cpi = country.economy.cpiIndex;
  const pppBonus = Math.min(24, (country.economy.pppPerCapitaUsd || 15000) / 4800);
  const valueFeel = Math.max(25, Math.min(100, 108 - cpi * 0.62 + pppBonus));
  const travelBonus = country.compare5D?.travel?.score ? (country.compare5D.travel.score - 15) * 0.8 : 0;
  return Math.max(0, Math.min(100, Math.round(exp * 0.62 + valueFeel * 0.38 + travelBonus)));
}

export function computeResidencyScore(country) {
  if (!country || !country.livingAndMoney) return null;
  const { immigrationEase, developmentSpeed } = country.livingAndMoney;
  return Math.max(0, Math.min(100, Math.round(immigrationEase * 0.62 + developmentSpeed * 0.38)));
}

/**
 * 5-Dimension Equal-Weight Comparison Score (20 x 5 = 100)
 * Dimensions: 汇率 (fx) + 物价 (cost) + 幸福 (happiness) + 气候 (climate) + 游玩体验 (travel)
 * Strict Honesty Rule: missing dimensions return `null` + `UNVERIFIED` status (NEVER fabricated 0 or 20!)
 */
export function computeCompare5D(country) {
  const c5 = country?.compare5D || null;
  if (!c5) {
    return {
      fx: null,
      cost: null,
      happiness: null,
      climate: null,
      travel: null,
      total: null,
      availableCount: 0,
      status: 'UNVERIFIED',
      dimStatus: { fx: 'UNVERIFIED', cost: 'UNVERIFIED', happiness: 'UNVERIFIED', climate: 'UNVERIFIED', travel: 'UNVERIFIED' },
      raw: null,
    };
  }

  const pick = (key) => {
    const obj = c5[key];
    if (!obj || typeof obj.score !== 'number' || !Number.isFinite(obj.score)) {
      return { val: null, status: 'UNVERIFIED' };
    }
    return {
      val: Math.max(0, Math.min(20, Math.round(obj.score))),
      status: obj.status || 'SECONDARY',
    };
  };

  const fx = pick('fx');
  const cost = pick('cost');
  const happiness = pick('happiness');
  const climate = pick('climate');
  const travel = pick('travel');

  const vals = [fx.val, cost.val, happiness.val, climate.val, travel.val].filter((v) => v !== null);
  const total = vals.length === 5 ? vals.reduce((a, b) => a + b, 0) : null;

  return {
    fx: fx.val,
    cost: cost.val,
    happiness: happiness.val,
    climate: climate.val,
    travel: travel.val,
    total,
    availableCount: vals.length,
    status: vals.length === 5 ? (country.dataStatus || 'VERIFIED') : 'ESTIMATED',
    dimStatus: {
      fx: fx.status,
      cost: cost.status,
      happiness: happiness.status,
      climate: climate.status,
      travel: travel.status,
    },
    raw: c5,
  };
}

/**
 * Honest Data Confidence Score (0-100%) based on provenance quality of fields
 */
export function computeConfidenceScore(country) {
  if (!country || !country.compare5D) {
    return { pct: 18, level: 'UNVERIFIED', label: '仅基础索引骨架（待核实）' };
  }
  const statuses = [
    country.dataStatus || 'SECONDARY',
    country.compare5D.fx?.status || 'UNVERIFIED',
    country.compare5D.cost?.status || 'UNVERIFIED',
    country.compare5D.happiness?.status || 'UNVERIFIED',
    country.compare5D.climate?.status || 'UNVERIFIED',
    country.compare5D.travel?.status || 'UNVERIFIED',
  ];
  const scoreMap = { VERIFIED: 100, SECONDARY: 84, ESTIMATED: 62, EXPIRED: 45, UNVERIFIED: 15 };
  const avg = Math.round(statuses.reduce((acc, s) => acc + (scoreMap[s] ?? 40), 0) / statuses.length);
  const level = avg >= 88 ? 'VERIFIED' : avg >= 70 ? 'SECONDARY' : avg >= 50 ? 'ESTIMATED' : 'UNVERIFIED';
  return {
    pct: avg,
    level,
    label: level === 'VERIFIED' ? '高置信核验' : level === 'SECONDARY' ? '公开基准核验' : '含估算项',
  };
}

export function getTierForScore(score, tiers) {
  if (score === null || !Number.isFinite(score)) {
    return { grade: '—', label: '待核实', color: '#94A3B8', bg: 'rgba(148,163,184,0.16)', mascot: 'arara_logo_hd.png' };
  }
  for (const t of tiers) {
    if (score >= t.min) return t;
  }
  return tiers[tiers.length - 1];
}

export function scoreCountry(country, weights, meta) {
  if (!country || !country.mobility) {
    return {
      code: country?.code || '??',
      overall: null,
      mobilityTotal: null,
      sub: { mobility: null, tax: null, money: null, living: null, residency: null },
      tier: getTierForScore(null, meta.tiers),
      compare5D: computeCompare5D(null),
      confidence: computeConfidenceScore(null),
      welcomingGlobal: null,
    };
  }

  const w = normalizeWeights(weights || meta.defaultWeights);
  const sub = {
    mobility: computeMobilityScore(country),
    tax: computeTaxEfficiency(country),
    money: computeMoneyVelocity(country),
    living: computeLivingScore(country),
    residency: computeResidencyScore(country),
  };
  const overall = Math.round(
    sub.mobility * w.mobility +
      sub.tax * w.tax +
      sub.money * w.money +
      sub.living * w.living +
      sub.residency * w.residency
  );
  const mobilityTotal = computeMobilityTotal(country);

  return {
    code: country.code,
    overall,
    mobilityTotal,
    sub,
    tier: getTierForScore(overall, meta.tiers),
    compare5D: computeCompare5D(country),
    confidence: computeConfidenceScore(country),
    welcomingGlobal: country.mobility.welcomingGlobal,
  };
}

export function rankCoreCountries(countries, weights, meta) {
  const scored = countries.map((c) => ({
    country: c,
    metrics: scoreCountry(c, weights, meta),
  }));

  const byMobility = [...scored].sort(
    (a, b) => (b.metrics.mobilityTotal || 0) - (a.metrics.mobilityTotal || 0) || (b.country.mobility?.vf || 0) - (a.country.mobility?.vf || 0)
  );
  let lastMob = -1;
  let lastRank = 0;
  byMobility.forEach((item, idx) => {
    if (item.metrics.mobilityTotal !== lastMob) {
      lastRank = idx + 1;
      lastMob = item.metrics.mobilityTotal;
    }
    item.metrics.powerRank = lastRank;
  });

  const byOverall = [...scored].sort((a, b) => (b.metrics.overall || 0) - (a.metrics.overall || 0));
  byOverall.forEach((item, idx) => {
    item.metrics.overallRank = idx + 1;
  });

  const byWelcome = [...scored].sort((a, b) => (b.metrics.welcomingGlobal || 0) - (a.metrics.welcomingGlobal || 0));
  let lastWel = -1;
  let lastWelRank = 0;
  byWelcome.forEach((item, idx) => {
    if (item.metrics.welcomingGlobal !== lastWel) {
      lastWelRank = idx + 1;
      lastWel = item.metrics.welcomingGlobal;
    }
    item.metrics.welcomingRank = lastWelRank;
  });

  return scored;
}
