/**
 * ARARA GLOBAL 2.0 — Global Residency & Route Planner Service
 * Strictly informational route estimation — NEVER promises approval or timelines.
 */

export function filterResidencyPrograms(programs, { category = 'ALL', maxBudgetUsd = 1000000, search = '' } = {}) {
  const q = String(search || '').trim().toLowerCase();
  return (programs || []).filter((p) => {
    if (category !== 'ALL' && !p.category.includes(category)) return false;
    if (Number.isFinite(maxBudgetUsd) && p.minFinancialUsd > maxBudgetUsd) return false;
    if (q) {
      const hay = `${p.countryName} ${p.countryCode} ${p.programName} ${p.category} ${p.taxFeature}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    return true;
  });
}

export function buildResidencyRoutePlan(program, { familyMembers = 1, needCitizenshipPath = false } = {}) {
  if (!program) return null;
  const members = Math.max(1, Math.min(8, Number(familyMembers) || 1));
  const prepMonths = 2;
  const reviewMonths = Math.max(1, Number(program.processingMonths) || 4);
  const estTotalMonths = prepMonths + reviewMonths;
  const estExtraAdminUsd = 2500 + (members - 1) * 900;

  return {
    program,
    steps: [
      { phase: '阶段 1 · 材料与背景合规准备', months: `约 ${prepMonths} 个月`, detail: '无犯罪证明双认证/海牙认证、收入或资产流水审计、医疗保险准备' },
      { phase: '阶段 2 · 官方递交与审核', months: `约 ${reviewMonths} 个月（参考）`, detail: `递交 ${program.programName}，审核周期随使领馆排期波动，不作获批保证` },
      { phase: '阶段 3 · 落地领卡与税务登记', months: '落地 1–2 个月', detail: `${program.physicalStayRule} · ${program.taxFeature}` },
      {
        phase: '阶段 4 · 长期续签 / 永居或归化衔接',
        months: needCitizenshipPath ? '视各国法定居住年限' : '按居留卡周期续签',
        detail: program.pathToPr,
      },
    ],
    estTotalMonths,
    estFinancialUsd: (program.minFinancialUsd || 0) + estExtraAdminUsd,
    estExtraAdminUsd,
    disclaimer: '路径推演仅基于公开法案框架与常见周期中位数，不构成法律意见或获批承诺。',
  };
}
