/**
 * Arara Passport Index v2.0 — Pure Functional Scoring, 4D Compare, Combo & Quiz Engine
 */

export const ASSET_VER = '2.0.0';

export const VISA_PRIORITY = {
  SELF: 5,
  VF: 4,
  VOA: 3,
  ETA: 2,
  VR: 1,
};

export const VISA_META = {
  SELF: { label: '本国 / 锚点', short: '锚点', tone: 'self', color: '#D97706', bg: '#FEF3C7' },
  VF: { label: '免签 (VF)', short: '免签', tone: 'vf', color: '#3F9A00', bg: '#EAF9DF' },
  VOA: { label: '落地签 (VOA)', short: '落地签', tone: 'voa', color: '#0284C7', bg: '#E0F2FE' },
  ETA: { label: '电子签 / eTA', short: '电子签', tone: 'eta', color: '#B45309', bg: '#FEF3C7' },
  VR: { label: '需签（不免签）', short: '需签', tone: 'vr', color: '#475569', bg: '#F1F5F9' },
};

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
  const m = country.mobility;
  return (m.vf || 0) + (m.voa || 0) + (m.eta || 0);
}

export function computeMobilityScore(country) {
  const m = country.mobility;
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

/**
 * 4-Dimension Equal-Weight Comparison Score (25 x 4 = 100)
 * China (CN) calibrated strictly to: FX 18 + Cost 21 + Happiness 16 + Climate 16 = 71 / 100
 */
export function computeCompare4D(country) {
  const c4 = country.compare4D || {};
  const fxMissing = !c4.fx || typeof c4.fx.score !== 'number';
  const costMissing = !c4.cost || typeof c4.cost.score !== 'number';
  const happyMissing = !c4.happiness || typeof c4.happiness.score !== 'number';
  const climMissing = !c4.climate || typeof c4.climate.score !== 'number';

  const fx = fxMissing ? 16 : Math.max(0, Math.min(25, Math.round(c4.fx.score)));
  const cost = costMissing ? 16 : Math.max(0, Math.min(25, Math.round(c4.cost.score)));
  const happiness = happyMissing ? 16 : Math.max(0, Math.min(25, Math.round(c4.happiness.score)));
  const climate = climMissing ? 16 : Math.max(0, Math.min(25, Math.round(c4.climate.score)));

  return {
    fx,
    cost,
    happiness,
    climate,
    total: fx + cost + happiness + climate,
    estimatedFlags: {
      fx: fxMissing,
      cost: costMissing,
      happiness: happyMissing || String(c4.happiness?.rankRange || '').includes('估算'),
      climate: climMissing,
    },
    raw: {
      fx: c4.fx || {
        change30dPct: 0,
        changeYtdPct: 0,
        sparkline: [99.5, 99.8, 100, 99.9, 100.1, 100],
        purchasingTip: '估算/待补充：以当地官方中间价为准',
      },
      cost: c4.cost || {
        basketTag: '估算/待补充',
        statYear: 2026,
        localNote: '估算/待补充',
        remoteNote: '估算/待补充',
      },
      happiness: c4.happiness || {
        whrScore: 6.0,
        rankRange: '估算/待补充',
        statYear: 2025,
      },
      climate: c4.climate || {
        type: '估算/待补充',
        coldestC: 10,
        hottestC: 26,
        humidityTag: '温和',
        decTip: '12月提示：请出行前核对当地实时气象',
        monthlyTempC: [12, 13, 15, 18, 21, 24, 26, 26, 23, 19, 15, 13],
        monthlyRainMm: [50, 48, 52, 60, 75, 90, 95, 90, 70, 60, 55, 50],
      },
    },
  };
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
  const compare4D = computeCompare4D(country);

  return {
    code: country.code,
    overall,
    mobilityTotal,
    sub,
    tier,
    compare4D,
    welcomingGlobal: country.mobility.welcomingGlobal,
  };
}

export function rankAllCountries(countries, weights, meta) {
  const scored = countries.map((c) => ({
    country: c,
    metrics: scoreCountry(c, weights, meta),
  }));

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

  const byOverall = [...scored].sort((a, b) => b.metrics.overall - a.metrics.overall);
  byOverall.forEach((item, idx) => {
    item.metrics.overallRank = idx + 1;
  });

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

export function computeComboOverlay(baseCode, extraCodes, countriesMap, visaMatrix, weights, meta) {
  const cleanExtras = [...new Set((extraCodes || []).filter((c) => c && c !== baseCode && countriesMap[c]))];
  const allCodes = [baseCode, ...cleanExtras].filter((c) => countriesMap[c]);
  if (!allCodes.length) return null;

  const baseCountry = countriesMap[baseCode];
  const baseMetrics = scoreCountry(baseCountry, weights, meta);
  const allDestCodes = Object.keys(countriesMap);

  const combinedRow = {};
  const newlyUnlocked = [];
  const upgraded = [];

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

  const baseGlobalMob = baseMetrics.mobilityTotal;
  const maxSingleMob = Math.max(...allCodes.map((c) => computeMobilityTotal(countriesMap[c])));
  const coreGapBase = Math.max(1, allDestCodes.length - 1 - baseCoreAccess);
  const coreGapClosedRatio = (comboCoreAccess - baseCoreAccess) / coreGapBase;
  const globalRemainingGap = Math.max(0, 190 - baseGlobalMob);
  const rawEstimatedGlobal = Math.round(baseGlobalMob + globalRemainingGap * coreGapClosedRatio * 0.88);
  const estimatedGlobalMob = Math.min(194, Math.max(maxSingleMob, rawEstimatedGlobal));
  const marginalGlobalGain = Math.max(0, estimatedGlobalMob - baseGlobalMob);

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

  const synergies = [];
  const hasEU = allCodes.some((c) => countriesMap[c].blocs.includes('EU'));
  const hasMercosur = allCodes.some((c) => countriesMap[c].blocs.includes('Mercosur'));
  const hasZeroTax = allCodes.some((c) => countriesMap[c].tax.scores.territorial >= 90);
  const hasUS = allCodes.includes('US');

  if (hasMercosur && hasEU) {
    synergies.push({
      tag: '跨大西洋双联盟',
      tone: 'green',
      text: '同时打通欧盟 27 国与南共市居留/出行圈；伊比利亚-美洲籍居留西班牙满 2 年还可衔接欧盟快速归化通道。',
    });
  }
  if (hasZeroTax && bestTaxHolder.country.code !== baseCode) {
    synergies.push({
      tag: '合法税务筹划跃升',
      tone: 'blue',
      text: `叠加 ${bestTaxHolder.country.nameZh} 后，属地税制友好度由 ${baseMetrics.sub.tax} 升至 ${bestTaxHolder.metrics.sub.tax} 分（+${bestTaxHolder.metrics.sub.tax - baseMetrics.sub.tax}），便于合法合规规划属地/低税居留。`,
    });
  }
  if (hasUS) {
    synergies.push({
      tag: '合规申报提示',
      tone: 'amber',
      text: '组合包含美国身份：美国实行公民全球征税与 FATCA 申报，移居低税国仍须履行年度联邦报税。',
    });
  }
  if (allCodes.includes('CN') && cleanExtras.length > 0) {
    synergies.push({
      tag: '国籍法合规提醒',
      tone: 'amber',
      text: '中国大陆不承认双重国籍；常见合规路径为「中国护照 + 海外长期居留/永居（如阿联酋黄金签、香港高才、马来/泰国长居、欧洲居留卡）」组合叠加。',
    });
  }
  if (synergies.length === 0 && cleanExtras.length > 0) {
    synergies.push({
      tag: '多元身份冗余',
      tone: 'blue',
      text: `组合覆盖 ${allCodes.map((c) => countriesMap[c].nameZh).join(' + ')}，在出行通达、多币种结算与居住地选择上形成互补。`,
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

/**
 * 4-Question Identity & Legal Tax Scenario Mini-Quiz Evaluator
 */
export const QUIZ_QUESTIONS = [
  {
    id: 'goal',
    title: '1. 你当前最核心的诉求是什么？',
    options: [
      { id: 'tax', label: '⚖️ 合法税务筹划与属地税制友好' },
      { id: 'travel', label: '✈️ 全球高免签与跨境通行自由' },
      { id: 'nomad', label: '🌴 低物价温暖气候 + 慢生活旅居' },
      { id: 'earn', label: '💸 高薪产业与多币种跨境搞钱' },
    ],
  },
  {
    id: 'budget',
    title: '2. 偏好的月均生活成本区间（折合美元）？',
    options: [
      { id: 'low', label: '💵 $1,500 以内（高性价比优先）' },
      { id: 'mid', label: '💶 $1,500–$2,600（品质均衡）' },
      { id: 'high', label: '💎 $2,600+（一线国际金融都市）' },
    ],
  },
  {
    id: 'climate',
    title: '3. 偏爱的气候体感？',
    options: [
      { id: 'warm', label: '☀️ 阳光暖冬 / 地中海或热带海岛' },
      { id: 'four', label: '🍂 四季分明 / 温带都会' },
      { id: 'any', label: '🌍 无所谓，优先看效率与通行' },
    ],
  },
  {
    id: 'speed',
    title: '4. 对居留/落地的节奏期待？',
    options: [
      { id: 'fast', label: '⚡ 6 个月内快速落地（游民签/黄金签/属地税籍）' },
      { id: 'steady', label: '🛡️ 稳扎稳打（换取顶级强国永居/长期身份）' },
    ],
  },
];

export function evaluateQuizMatches(answers, ranked) {
  const scored = ranked
    .filter((item) => item.country.code !== 'CN')
    .map(({ country, metrics }) => {
      let pts = 0;
      const goal = answers.goal || 'tax';
      if (goal === 'tax') pts += metrics.sub.tax * 0.55 + metrics.sub.money * 0.25 + metrics.compare4D.total * 0.2;
      else if (goal === 'travel') pts += metrics.sub.mobility * 0.65 + metrics.compare4D.total * 0.35;
      else if (goal === 'nomad') pts += metrics.compare4D.cost * 2.2 + metrics.compare4D.climate * 2.0 + country.livingAndMoney.immigrationEase * 0.3;
      else pts += metrics.sub.money * 0.6 + metrics.sub.tax * 0.25 + metrics.compare4D.fx * 0.8;

      const cost = country.economy.monthlyNomadUsd;
      if (answers.budget === 'low' && cost <= 1650) pts += 18;
      if (answers.budget === 'mid' && cost > 1500 && cost <= 2750) pts += 15;
      if (answers.budget === 'high' && cost >= 2400) pts += 12;

      const coldest = metrics.compare4D.raw.climate.coldestC;
      if (answers.climate === 'warm' && coldest >= 11) pts += 14;
      if (answers.climate === 'four' && coldest >= -2 && coldest <= 12) pts += 12;

      if (answers.speed === 'fast' && country.tax.residencySpeedMonths <= 6) pts += 14;
      if (answers.speed === 'steady' && metrics.mobilityTotal >= 165) pts += 12;

      return { country, metrics, matchScore: Math.min(99, Math.round(pts)) };
    })
    .sort((a, b) => b.matchScore - a.matchScore);

  return scored.slice(0, 3);
}
