/**
 * ARARA GLOBAL 2.0 — Passport Intelligence & 2-5 Passport Combination Optimizer
 * - Supports 2–5 passports with exact deduplication, joint coverage, marginal gain per added passport,
 *   and dual-citizenship / entry-obligation legal warnings.
 * - Handles edge cases (0/1/duplicate/missing/unverified passports) safely without crashing or faking data.
 */

import { VISA_PRIORITY, getVisaStatus, isAccessibleStatus } from './visaService.js';
import { scoreCountry, computeMobilityTotal, normalizeWeights, getTierForScore } from './scoreService.js';

export function optimizePassportCombo(inputCodes, profilesMap, visaMatrix, citizenshipRules, weights, meta) {
  // Strict deduplication & boundary cap (1..5 passports)
  const rawList = Array.isArray(inputCodes) ? inputCodes : [];
  const validUnique = [];
  const unverifiedSkipped = [];

  for (const raw of rawList) {
    const code = String(raw || '').toUpperCase().trim();
    if (!code || validUnique.includes(code)) continue;
    if (profilesMap[code] && visaMatrix[code]) {
      validUnique.push(code);
    } else {
      unverifiedSkipped.push(code);
    }
    if (validUnique.length >= 5) break;
  }

  if (validUnique.length === 0) {
    return {
      isEmpty: true,
      codes: [],
      unverifiedSkipped,
      warnings: [],
      marginalSteps: [],
      newlyUnlocked: [],
      upgraded: [],
      combinedRow: {},
    };
  }

  const baseCode = validUnique[0];
  const baseCountry = profilesMap[baseCode];
  const baseMetrics = scoreCountry(baseCountry, weights, meta);
  const allDestCodes = Object.keys(profilesMap);

  // Step-by-step marginal value calculation across 2..5 passports
  const marginalSteps = [];
  const coveredSoFar = new Set([baseCode]);

  for (const dest of allDestCodes) {
    if (dest !== baseCode && isAccessibleStatus(getVisaStatus(baseCode, dest, visaMatrix))) {
      coveredSoFar.add(dest);
    }
  }
  marginalSteps.push({
    code: baseCode,
    nameZh: baseCountry.nameZh,
    role: 'BASE',
    marginalCoreNew: coveredSoFar.size - 1,
    cumulativeCore: coveredSoFar.size - 1,
  });

  for (let i = 1; i < validUnique.length; i++) {
    const c = validUnique[i];
    let added = 0;
    for (const dest of allDestCodes) {
      if (!coveredSoFar.has(dest) && isAccessibleStatus(getVisaStatus(c, dest, visaMatrix))) {
        coveredSoFar.add(dest);
        added += 1;
      }
    }
    marginalSteps.push({
      code: c,
      nameZh: profilesMap[c].nameZh,
      role: `OVERLAY_${i}`,
      marginalCoreNew: added,
      cumulativeCore: coveredSoFar.size - 1,
    });
  }

  // Full combined union row across verified 50 core destinations
  const combinedRow = {};
  const newlyUnlocked = [];
  const upgraded = [];
  let baseCoreAccess = 0;
  let comboCoreAccess = 0;

  for (const dest of allDestCodes) {
    const baseSt = getVisaStatus(baseCode, dest, visaMatrix);
    let bestSt = baseSt;
    let provider = baseCode;

    for (let i = 1; i < validUnique.length; i++) {
      const candidateCode = validUnique[i];
      const candSt = getVisaStatus(candidateCode, dest, visaMatrix);
      if ((VISA_PRIORITY[candSt] || 0) > (VISA_PRIORITY[bestSt] || 0)) {
        bestSt = candSt;
        provider = candidateCode;
      }
    }

    combinedRow[dest] = { status: bestSt, provider, baseStatus: baseSt };

    if (dest !== baseCode) {
      const baseOk = isAccessibleStatus(baseSt);
      const comboOk = isAccessibleStatus(bestSt);
      if (baseOk) baseCoreAccess += 1;
      if (comboOk) comboCoreAccess += 1;

      if (!baseOk && comboOk) {
        newlyUnlocked.push({
          destCode: dest,
          destName: profilesMap[dest].nameZh,
          from: baseSt,
          to: bestSt,
          via: provider,
          viaName: profilesMap[provider].nameZh,
        });
      } else if (baseOk && (VISA_PRIORITY[bestSt] || 0) > (VISA_PRIORITY[baseSt] || 0) && bestSt !== 'SELF') {
        upgraded.push({
          destCode: dest,
          destName: profilesMap[dest].nameZh,
          from: baseSt,
          to: bestSt,
          via: provider,
          viaName: profilesMap[provider].nameZh,
        });
      }
    }
  }

  // Estimate global 198 combined coverage transparently marked ESTIMATED
  const baseGlobalMob = baseMetrics.mobilityTotal || 0;
  const maxSingleMob = Math.max(...validUnique.map((c) => computeMobilityTotal(profilesMap[c]) || 0));
  const coreGapBase = Math.max(1, allDestCodes.length - 1 - baseCoreAccess);
  const gapRatio = (comboCoreAccess - baseCoreAccess) / coreGapBase;
  const estimatedGlobalMob =
    validUnique.length === 1
      ? baseGlobalMob
      : Math.min(195, Math.max(maxSingleMob, Math.round(baseGlobalMob + Math.max(0, 192 - baseGlobalMob) * gapRatio * 0.88)));

  // Dual citizenship & entry obligation warnings from citizenship/rules.json
  const warnings = [];
  const rulesMap = citizenshipRules?.rules || {};

  for (const code of validUnique) {
    const r = rulesMap[code];
    if (!r) continue;
    if (validUnique.length > 1 && (r.dualCitizenship === 'NOT_ALLOWED' || r.dualCitizenship === 'RESTRICTED')) {
      warnings.push({
        code,
        severity: 'AMBER',
        title: `${profilesMap[code].nameZh} (${code}) · ${r.label}`,
        text: r.entryObligation,
      });
    } else if (r.citizenshipTax) {
      warnings.push({
        code,
        severity: 'AMBER',
        title: `${profilesMap[code].nameZh} (${code}) · 公民全球申报与入境证件义务`,
        text: r.entryObligation,
      });
    } else if (validUnique.length > 1 && r.entryObligation) {
      warnings.push({
        code,
        severity: 'INFO',
        title: `${profilesMap[code].nameZh} (${code}) · 入境与合规提示`,
        text: r.entryObligation,
      });
    }
  }

  // Optimal tax & money velocity members
  const memberMetrics = validUnique.map((c) => ({
    country: profilesMap[c],
    metrics: scoreCountry(profilesMap[c], weights, meta),
  }));
  const bestTaxHolder = [...memberMetrics].sort((a, b) => (b.metrics.sub.tax || 0) - (a.metrics.sub.tax || 0))[0];
  const bestMoneyHolder = [...memberMetrics].sort((a, b) => (b.metrics.sub.money || 0) - (a.metrics.sub.money || 0))[0];

  const comboSub = {
    mobility: Math.min(100, Math.round((estimatedGlobalMob / 184) * 100)),
    tax: bestTaxHolder.metrics.sub.tax,
    money: bestMoneyHolder.metrics.sub.money,
    living: Math.max(...memberMetrics.map((m) => m.metrics.sub.living || 0)),
    residency: Math.max(...memberMetrics.map((m) => m.metrics.sub.residency || 0)),
  };
  const w = normalizeWeights(weights || meta.defaultWeights);
  const comboOverall = Math.round(
    comboSub.mobility * w.mobility +
      comboSub.tax * w.tax +
      comboSub.money * w.money +
      comboSub.living * w.living +
      comboSub.residency * w.residency
  );

  return {
    isEmpty: false,
    codes: validUnique,
    unverifiedSkipped,
    baseCode,
    baseMetrics,
    baseCoreAccess,
    comboCoreAccess,
    coreDelta: comboCoreAccess - baseCoreAccess,
    baseGlobalMob,
    estimatedGlobalMob,
    marginalGlobalGain: Math.max(0, estimatedGlobalMob - baseGlobalMob),
    globalEstimateStatus: validUnique.length > 1 ? 'ESTIMATED' : 'VERIFIED',
    marginalSteps,
    newlyUnlocked,
    upgraded,
    combinedRow,
    bestTaxHolder,
    bestMoneyHolder,
    taxDelta: (bestTaxHolder.metrics.sub.tax || 0) - (baseMetrics.sub.tax || 0),
    comboSub,
    comboOverall,
    comboTier: getTierForScore(comboOverall, meta.tiers),
    warnings,
  };
}
