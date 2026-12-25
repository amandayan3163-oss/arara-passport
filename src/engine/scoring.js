/**
 * Arara Passport Index — Pure Functional Scoring & Overlay Engine
 * 100% side-effect free: weight normalization, 5-axis scoring,
 * 3-factor Money Velocity, multi-passport set-union overlay, welcoming index.
 */

export const VISA_PRIORITY = {
  SELF: 5,
  VF: 4,
  VOA: 3,
  ETA: 2,
  VR: 1,
};

export const VISA_META = {
  SELF: { label: '本国/居住地', short: '本国', tone: 'self', color: '#D97706', bg: '#FEF3C7' },
  VF: { label: '免签 (VF)', short: '免签', tone: 'vf', color: '#3F9A00', bg: '#EAF9DF' },
  VOA: { label: '落地签 (VOA)', short: '落地签', tone: 'voa', color: '#0284C7', bg: '#E0F2FE' },
  ETA: { label: '电子签 / eTA', short: '电子签', tone: 'eta', color: '#B45309', bg: '#FEF3C7' },
  VR: { label: '需提前签证', short: '需签', tone: 'vr', color: '#475569', bg: '#F1F5F9' },
};

export const REGION_LABELS = {
  all: '全部大洲',
  americas: '美洲',
  europe: '欧洲',
  asia: '亚洲',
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
  for (const k of keys) {
    norm[k] = raw[k] / total;
  }
  return norm;
}

export function computeMobilityTotal(country) {
  const m = country.mobility;
  return (m.vf || 0) + (m.voa || 0) + (m.eta || 0);
}

export function computeMobilityScore(country) {
  const m = country.mobility;
  // Weighted mobility index normalized against top ~182 benchmark
  const weighted = m.vf * 1.0 + m.voa * 0.8 + m.eta * 0.72;
  return Math.max(15, Math.min(100, Math.round((weighted / 172) * 100)));
}

export function computeTaxEfficiency(country) {
  const s = country.tax.scores;
  const val = s.pit * 0.24 + s.cit * 0.18 + s.capGains * 0.22 + s.territorial * 0.22 + s.speed * 0.14;
  return Math.max(0, Math.min(100, Math.round(val)));
}

export function computeMoneyVelocity(country) {
  const mv = country.livingAndMoney.moneyVelocity;
  // Multi-factor model: After-Tax Retention x Industry Salary Elasticity x Cross-Border Payment Ease
  const weighted =
    mv.afterTaxRetention * 0.38 +
    mv.industrySalaryElasticity * 0.34 +
    mv.crossBorderPaymentEase * 0.28;
  // Mild geometric synergy penalty when one pillar is severely weak
  const geo = Math.cbrt(
    Math.max(1, mv.afterTaxRetention) *
    Math.max(1, mv.industrySalaryElasticity) *
    Math.max(1, mv.crossBorderPaymentEase)
  );
  return Math.max(0, Math.min(100, Math.round(weighted * 0.7 + geo * 0.3)));
}

export function computeLivingScore(country) {
  const exp = country.livingAndMoney.consumptionExp;
  const cpi = country.economy.cpiIndex;
  const pppBonus = Math.min(24, (country.economy.pppPerCapitaUsd || 15000) / 4800);
  const valueFeel = Math.max(25, Math.min(100, 108 - cpi * 0.62 + pppBonus));
  return Math.max(0, Math.min(100, Math.round(exp * 0.64 + valueFeel * 0.36)));
}

export function computeResidencyScore(country) {
  const { immigrationEase, developmentSpeed } = country.livingAndMoney;
  return Math.max(0, Math.min(100, Math.round(immigrationEase * 0.62 + developmentSpeed * 0.38)));
}

export function getTierForScore(score, tiers) {
  for (const t of tiers) {
    if (score >= t.min) return t;
  }
  return tiers[tiers.length - 1];
}

export function scoreCountry(country, weights, meta) {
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
  const tier = getTierForScore(overall, meta.tiers);

  return {
    code: country.code,
    overall,
    mobilityTotal,
    sub,
    tier,
    welcomingGlobal: country.mobility.welcomingGlobal,
  };
}

export function rankAllCountries(countries, weights, meta) {
  const scored = countries.map((c) => ({
    country: c,
    metrics: scoreCountry(c, weights, meta),
  }));

  // Compute mobility power rank (dense competition ranking)
  const byMobility = [...scored].sort(
    (a, b) => b.metrics.mobilityTotal - a.metrics.mobilityTotal || b.country.mobility.vf - a.country.mobility.vf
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

  // Compute overall rank
  const byOverall = [...scored].sort((a, b) => b.metrics.overall - a.metrics.overall);
  byOverall.forEach((item, idx) => {
    item.metrics.overallRank = idx + 1;
  });

  // Compute welcoming rank
  const byWelcome = [...scored].sort((a, b) => b.metrics.welcomingGlobal - a.metrics.welcomingGlobal);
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

/**
 * Multi-passport set-union overlay simulator (Combo Lab)
 */
export function computeComboOverlay(baseCode, extraCodes, countriesMap, visaMatrix, weights, meta) {
  const cleanExtras = [...new Set((extraCodes || []).filter((c) => c && c !== baseCode && countriesMap[c]))];
  const allCodes = [baseCode, ...cleanExtras].filter((c) => countriesMap[c]);
  if (!allCodes.length) return null;

  const baseCountry = countriesMap[baseCode];
  const baseMetrics = scoreCountry(baseCountry, weights, meta);
  const allDestCodes = Object.keys(countriesMap);

  const combinedRow = {};
  const newlyUnlocked = []; // VR -> VF/VOA/ETA
  const upgraded = [];      // ETA/VOA -> VF

  let baseCoreAccess = 0;
  let comboCoreAccess = 0;
  let baseCoreVF = 0;
  let comboCoreVF = 0;

  for (const dest of allDestCodes) {
    const baseStatus = visaMatrix[baseCode]?.[dest] || 'VR';
    let bestStatus = baseStatus;
    let providerCode = baseCode;

    for (const ec of cleanExtras) {
      const candidate = visaMatrix[ec]?.[dest] || 'VR';
      if ((VISA_PRIORITY[candidate] || 0) > (VISA_PRIORITY[bestStatus] || 0)) {
        bestStatus = candidate;
        providerCode = ec;
      }
    }

    combinedRow[dest] = { status: bestStatus, provider: providerCode, baseStatus };

    if (dest !== baseCode) {
      const baseAccessible = baseStatus !== 'VR';
      const comboAccessible = bestStatus !== 'VR';
      if (baseAccessible) baseCoreAccess += 1;
      if (comboAccessible) comboCoreAccess += 1;
      if (baseStatus === 'VF' || baseStatus === 'SELF') baseCoreVF += 1;
      if (bestStatus === 'VF' || bestStatus === 'SELF') comboCoreVF += 1;

      if (!baseAccessible && comboAccessible) {
        newlyUnlocked.push({
          destCode: dest,
          destName: countriesMap[dest].nameZh,
          flag: countriesMap[dest].flag,
          from: baseStatus,
          to: bestStatus,
          via: providerCode,
          viaName: countriesMap[providerCode].nameZh,
        });
      } else if (
        baseAccessible &&
        (VISA_PRIORITY[bestStatus] || 0) > (VISA_PRIORITY[baseStatus] || 0) &&
        bestStatus !== 'SELF'
      ) {
        upgraded.push({
          destCode: dest,
          destName: countriesMap[dest].nameZh,
          flag: countriesMap[dest].flag,
          from: baseStatus,
          to: bestStatus,
          via: providerCode,
          viaName: countriesMap[providerCode].nameZh,
        });
      }
    }
  }

  // Estimate global 198-destination combined mobility using exact core-matrix coverage gain
  const baseGlobalMob = baseMetrics.mobilityTotal;
  const maxSingleMob = Math.max(...allCodes.map((c) => computeMobilityTotal(countriesMap[c])));
  const coreGapBase = Math.max(1, allDestCodes.length - 1 - baseCoreAccess);
  const coreGapClosedRatio = (comboCoreAccess - baseCoreAccess) / coreGapBase;
  const globalRemainingGap = Math.max(0, 190 - baseGlobalMob);
  const rawEstimatedGlobal = Math.round(baseGlobalMob + globalRemainingGap * coreGapClosedRatio * 0.88);
  const estimatedGlobalMob = Math.min(194, Math.max(maxSingleMob, rawEstimatedGlobal));
  const marginalGlobalGain = Math.max(0, estimatedGlobalMob - baseGlobalMob);

  // Tax & Money Residency Switching Synergy (can choose optimal legal tax residency among held statuses)
  const memberMetrics = allCodes.map((c) => ({
    country: countriesMap[c],
    metrics: scoreCountry(countriesMap[c], weights, meta),
  }));

  const bestTaxHolder = [...memberMetrics].sort((a, b) => b.metrics.sub.tax - a.metrics.sub.tax)[0];
  const bestMoneyHolder = [...memberMetrics].sort((a, b) => b.metrics.sub.money - a.metrics.sub.money)[0];
  const bestLivingHolder = [...memberMetrics].sort((a, b) => b.metrics.sub.living - a.metrics.sub.living)[0];
  const fastestResidency = [...memberMetrics].sort(
    (a, b) => a.country.tax.residencySpeedMonths - b.country.tax.residencySpeedMonths
  )[0];

  const comboSub = {
    mobility: Math.min(100, Math.round((estimatedGlobalMob / 184) * 100)),
    tax: bestTaxHolder.metrics.sub.tax,
    money: bestMoneyHolder.metrics.sub.money,
    living: bestLivingHolder.metrics.sub.living,
    residency: Math.max(...memberMetrics.map((m) => m.metrics.sub.residency)),
  };

  const w = normalizeWeights(weights || meta.defaultWeights);
  const comboOverall = Math.round(
    comboSub.mobility * w.mobility +
    comboSub.tax * w.tax +
    comboSub.money * w.money +
    comboSub.living * w.living +
    comboSub.residency * w.residency
  );

  // Build strategic synergy insights
  const synergies = [];
  const hasEU = allCodes.some((c) => countriesMap[c].blocs.includes('EU'));
  const hasMercosur = allCodes.some((c) => countriesMap[c].blocs.includes('Mercosur'));
  const hasZeroTax = allCodes.some((c) => countriesMap[c].tax.scores.territorial >= 90);
  const hasUS = allCodes.includes('US');

  if (hasMercosur && hasEU) {
    synergies.push({
      tag: '跨大西洋双联盟',
      tone: 'green',
      text: '同时打通欧盟 27 国与南共市居留/出行圈；若以巴西/阿根廷籍居留西班牙满 2 年，还可走西语-伊比利亚快速归化通道。',
    });
  }
  if (hasZeroTax && bestTaxHolder.country.code !== baseCode) {
    synergies.push({
      tag: '合法税籍优化跃升',
      tone: 'blue',
      text: `叠加 ${bestTaxHolder.country.nameZh} 后，税制效率由 ${baseMetrics.sub.tax} 分提升至 ${bestTaxHolder.metrics.sub.tax} 分（+${bestTaxHolder.metrics.sub.tax - baseMetrics.sub.tax}），可合规规划属地/低税居留。`,
    });
  }
  if (hasUS) {
    synergies.push({
      tag: '合规税务提示',
      tone: 'amber',
      text: '组合中包含美国身份：美国实行公民全球征税与 FATCA 申报，即使移居低税国仍须履行年度联邦报税义务。',
    });
  }
  if (allCodes.includes('CN') && cleanExtras.length > 0) {
    synergies.push({
      tag: '国籍法合规提醒',
      tone: 'amber',
      text: '中国大陆不承认双重国籍；常见实操路径为「中国护照 + 长期居留卡/永居（如巴西/葡萄牙/阿联酋黄金签/香港高才）」组合叠加。',
    });
  }
  if (synergies.length === 0 && cleanExtras.length > 0) {
    synergies.push({
      tag: '多元身份冗余',
      tone: 'blue',
      text: `组合覆盖 ${allCodes.map((c) => countriesMap[c].nameZh).join(' + ')}，在出行通达、多币种结算与居住地弹性上形成互补。`,
    });
  }

  return {
    baseCode,
    extraCodes: cleanExtras,
    allCodes,
    baseMetrics,
    baseCoreAccess,
    comboCoreAccess,
    coreDelta: comboCoreAccess - baseCoreAccess,
    baseCoreVF,
    comboCoreVF,
    baseGlobalMob,
    estimatedGlobalMob,
    marginalGlobalGain,
    newlyUnlocked,
    upgraded,
    combinedRow,
    bestTaxHolder,
    bestMoneyHolder,
    bestLivingHolder,
    fastestResidency,
    taxDelta: bestTaxHolder.metrics.sub.tax - baseMetrics.sub.tax,
    moneyDelta: bestMoneyHolder.metrics.sub.money - baseMetrics.sub.money,
    comboSub,
    comboOverall,
    comboTier: getTierForScore(comboOverall, meta.tiers),
    synergies,
  };
}

/**
 * Reverse welcoming analysis: who can enter `targetCode` easily?
 */
export function computeWelcomingBreakdown(targetCode, countries, visaMatrix) {
  const groups = { VF: [], VOA: [], ETA: [], VR: [] };
  for (const orig of countries) {
    if (orig.code === targetCode) continue;
    const status = visaMatrix[orig.code]?.[targetCode] || 'VR';
    if (groups[status]) groups[status].push(orig);
  }
  const coreWelcoming = groups.VF.length + groups.VOA.length + groups.ETA.length;
  const coreTotal = countries.length - 1;
  return {
    groups,
    coreWelcoming,
    coreTotal,
    openPct: Math.round((coreWelcoming / Math.max(1, coreTotal)) * 100),
  };
}
