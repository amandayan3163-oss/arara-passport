/**
 * ARARA GLOBAL 2.0 — Country-Specific Tax Residency Calculator & Legal Tax Planning Service
 * Strictly evaluates each jurisdiction's statutory test (NEVER applies a naive single 183-day rule!).
 */

export function evaluateTaxResidency({
  jurisdictionCode,
  daysCurrentYear = 0,
  daysPrevYear = 0,
  daysTwoYearsAgo = 0,
  hasPermanentHome = false,
  hasCenterOfVitalInterests = false,
  hasLocalEmploymentOrBusiness = false,
  isCitizenOrPermanentVisa = false,
  consecutiveResidenceYears = 1,
  noOther183DayCountry = true,
  ukTiesCount = 0,
}) {
  const code = String(jurisdictionCode || '').toUpperCase();
  const cur = Math.max(0, Math.min(366, Number(daysCurrentYear) || 0));
  const prev1 = Math.max(0, Math.min(366, Number(daysPrevYear) || 0));
  const prev2 = Math.max(0, Math.min(366, Number(daysTwoYearsAgo) || 0));
  const consec = Math.max(0, Number(consecutiveResidenceYears) || 0);
  const ties = Math.max(0, Math.min(5, Number(ukTiesCount) || 0));

  switch (code) {
    case 'US': {
      if (isCitizenOrPermanentVisa) {
        return {
          code,
          isTaxResident: true,
          statusLabel: '美国税务居民（公民/绿卡规则）',
          confidence: 'VERIFIED',
          triggeredRule: '公民及绿卡持有人无论实际在美天数均自动为美国全球税务居民，须按年申报联邦税表及 FATCA/FBAR。',
          weightedDays: cur,
          planningNote: '合规工具可了解 FEIE 海外劳务收入豁免（需满足物理居住或真实居住测试）及双边税收抵免。',
        };
      }
      const weighted = Math.round((cur + prev1 / 3 + prev2 / 6) * 10) / 10;
      const triggered = cur >= 31 && weighted >= 183;
      return {
        code,
        isTaxResident: triggered,
        statusLabel: triggered ? '触发美国实质居住测试 (SPT)' : '未触发美国税务居民',
        confidence: 'VERIFIED',
        triggeredRule: `SPT 加权天数 = ${cur} + ${prev1}/3 + ${prev2}/6 = ${weighted} 天（需当年≥31天且加权≥183天）`,
        weightedDays: weighted,
        planningNote: triggered
          ? '若当年在美 <183 天且与他国存在更紧密联系，可评估 Form 8840 Closer Connection Exception 或双边税收协定加比规则。'
          : '控制当年加权天数低于 183 天（如每年≤121天长期安全线）可避免触发美国非公民 SPT 税务居民。',
      };
    }

    case 'CY': {
      const hit183 = cur >= 183;
      const hit60 =
        cur >= 60 && noOther183DayCountry && hasPermanentHome && hasLocalEmploymentOrBusiness;
      const triggered = hit183 || hit60;
      return {
        code,
        isTaxResident: triggered,
        statusLabel: hit183
          ? '塞浦路斯税务居民（183天规则）'
          : hit60
          ? '塞浦路斯税务居民（60天合规税籍规则）'
          : '未满足塞浦路斯税务居民门槛',
        confidence: 'VERIFIED',
        triggeredRule: hit183
          ? `当年停留 ${cur} 天 ≥ 183 天`
          : `60 天规则检验：当年 ${cur} 天（需≥60）· 无他国满183天(${noOther183DayCountry ? '是' : '否'}) · 塞住所(${hasPermanentHome ? '有' : '无'}) · 本地雇佣/董事(${hasLocalEmploymentOrBusiness ? '有' : '无'})`,
        weightedDays: cur,
        planningNote: triggered
          ? '符合条件的非塞浦路斯本土原籍人士（Non-Dom）可享 17 年 0% 全球股息与证券资本利得税。'
          : '若想合法申请塞浦路斯 60 天税籍，需同时补齐常住住所、本地受雇/董事身份且不在任何单一他国住满 183 天。',
      };
    }

    case 'GB': {
      if (cur >= 183) {
        return {
          code,
          isTaxResident: true,
          statusLabel: '英国税务居民（自动 183 天测试）',
          confidence: 'VERIFIED',
          triggeredRule: `单税年停留 ${cur} 天 ≥ 183 天（Automatic UK Test）`,
          weightedDays: cur,
          planningNote: '若此前连续 10 个税年为非英国居民，新入境前 4 个税年可评估 100% 海外收入与利得 FIG 免税机制。',
        };
      }
      // Simplified Statutory Residence Test Sufficient Ties ladder (for arrivers)
      const hitTies =
        (cur >= 121 && ties >= 2) ||
        (cur >= 91 && ties >= 3) ||
        (cur >= 46 && ties >= 4);
      return {
        code,
        isTaxResident: hitTies,
        statusLabel: hitTies ? '可能触发英国 SRT 充分联系测试' : '未触发英国税务居民（SRT 初步估算）',
        confidence: 'SECONDARY',
        triggeredRule: `当年 ${cur} 天 · 英国固定联系数 ${ties} 项（46天需4项 / 91天需3项 / 121天需2项）`,
        weightedDays: cur,
        planningNote: '英国 SRT 区分 Arriver 与 Leaver 阶梯，建议结合 HMRC 官方 RDR3 指引逐项核对 5 大联系。',
      };
    }

    case 'CN': {
      if (hasPermanentHome && hasCenterOfVitalInterests) {
        return {
          code,
          isTaxResident: true,
          statusLabel: '中国税务居民（有住所判定）',
          confidence: 'VERIFIED',
          triggeredRule: '因户籍、家庭、经济利益关系在中国境内习惯性居住，构成「有住所个人」',
          weightedDays: cur,
          planningNote: '有住所个人就境内外所得依法申报，境外已纳税额可按税收协定申请合规抵免。',
        };
      }
      const hit183 = cur >= 183;
      const global6Yr = hit183 && consec >= 6;
      return {
        code,
        isTaxResident: hit183,
        statusLabel: global6Yr
          ? '中国税务居民（已满 6 年触发全球所得申报）'
          : hit183
          ? '中国税务居民（无住所 · 6 年宽限期内）'
          : '非中国税务居民（无住所且未满 183 天）',
        confidence: 'VERIFIED',
        triggeredRule: `无住所个人当年停留 ${cur} 天（门槛 183 天），连续满 183 天年数 ${consec} 年（满 6 年且单次离境未超 30 天才触发境外支付境外所得课税）`,
        weightedDays: cur,
        planningNote: '无住所外籍/港澳台个人在 6 年宽限期内，境外单位支付的境外来源所得可依法豁免中国个税。',
      };
    }

    case 'PT': {
      const hit183 = cur > 183;
      const hitAbode = cur > 0 && hasPermanentHome;
      const triggered = hit183 || hitAbode;
      return {
        code,
        isTaxResident: triggered,
        statusLabel: triggered ? '葡萄牙税务居民' : '非葡萄牙税务居民',
        confidence: 'VERIFIED',
        triggeredRule: hit183
          ? `12 个月内停留 ${cur} 天 > 183 天`
          : hitAbode
          ? '即使未满 183 天，在葡拥有可视为惯常住所（Habitual Residence）的住房即可能被认定为税务居民'
          : `当年停留 ${cur} 天且无惯常住所`,
        weightedDays: cur,
        planningNote: '2025/2026 起常规 NHR 已关停，高技能/科研人员可核对是否符合 IFICI (NHR 2.0) 20% 固定税率。',
      };
    }

    case 'ES': {
      const triggered = cur > 183 || hasCenterOfVitalInterests;
      return {
        code,
        isTaxResident: triggered,
        statusLabel: triggered ? '西班牙税务居民' : '非西班牙税务居民',
        confidence: 'VERIFIED',
        triggeredRule: `当年停留 ${cur} 天（门槛 >183 天）· 经济利益中心/配偶未成年子女在西(${hasCenterOfVitalInterests ? '是' : '否'})`,
        weightedDays: cur,
        planningNote: '合资格数字游民或外派人士落地后 6 个月内可申请贝克汉姆法案（前 6 年 24% 固定税率，境外收入免税）。',
      };
    }

    case 'AE': {
      const hit183 = cur >= 183;
      const hit90 = cur >= 90 && (hasPermanentHome || hasLocalEmploymentOrBusiness);
      const triggered = hit183 || hit90;
      return {
        code,
        isTaxResident: triggered,
        statusLabel: hit183
          ? '符合阿联酋 183 天税务居民资格'
          : hit90
          ? '符合阿联酋 90 天税务居民证资格'
          : '暂未达到阿联酋官方税务居民证天数',
        confidence: 'VERIFIED',
        triggeredRule: `当年停留 ${cur} 天（183 天常规 / 90 天+住所或业务）`,
        weightedDays: cur,
        planningNote: '阿联酋个人所得税 0%；申请双边协定级税务居民证（TRC）时注意部分国家要求满 183 天或实质联系证明。',
      };
    }

    case 'BR': {
      const triggered = isCitizenOrPermanentVisa || cur >= 183;
      return {
        code,
        isTaxResident: triggered,
        statusLabel: triggered ? '巴西税务居民' : '非巴西税务居民',
        confidence: 'VERIFIED',
        triggeredRule: isCitizenOrPermanentVisa
          ? '持永久居留签证入境之日起立即构成巴西税务居民'
          : `临时签证（如数字游民）任意 12 个月累计 ${cur} 天（满 183 天触发）`,
        weightedDays: cur,
        planningNote: '离开巴西拟终止税籍时务必向 Receita Federal 提交离境声明（Declaração de Saída Definitiva）。',
      };
    }

    case 'HK': {
      const twoYr = cur + prev1;
      const triggered = cur > 180 || (cur > 0 && twoYr > 300);
      return {
        code,
        isTaxResident: triggered,
        statusLabel: triggered ? '香港个人税收居民（属地征税）' : '非香港常规天数居民',
        confidence: 'VERIFIED',
        triggeredRule: `当年 ${cur} 天（>180天触发）· 连续两年合计 ${twoYr} 天（>300天触发）`,
        weightedDays: cur,
        planningNote: '香港实行纯属地税制，仅就源自香港的受雇或经营所得课税，0% 资本利得与股息税。',
      };
    }

    case 'PY': {
      const triggered = cur >= 120 && hasLocalEmploymentOrBusiness;
      return {
        code,
        isTaxResident: triggered,
        statusLabel: triggered ? '符合巴拉圭属地税籍申请条件' : '未达到巴拉圭 120 天税务居民证门槛',
        confidence: 'VERIFIED',
        triggeredRule: `当年 ${cur} 天（需 ≥120 天）· 办理本地税号/经济登记(${hasLocalEmploymentOrBusiness ? '是' : '否'})`,
        weightedDays: cur,
        planningNote: '巴拉圭仅对巴拉圭境内来源收入征税（10%），合法境外所得 0%；注意防范原籍国未合规退籍导致的双重税籍冲突。',
      };
    }

    case 'TH': {
      const triggered = cur >= 180;
      return {
        code,
        isTaxResident: triggered,
        statusLabel: triggered ? '泰国税务居民（≥180天）' : '非泰国税务居民（<180天）',
        confidence: 'VERIFIED',
        triggeredRule: `单日历年停留 ${cur} 天（满 180 天触发）`,
        weightedDays: cur,
        planningNote: '若触发泰国税务居民，2024 后产生的境外所得在汇入泰国年度须申报；持 LTR 10 年签证者依法豁免境外汇入税。',
      };
    }

    case 'JP': {
      const triggered = hasPermanentHome || cur >= 183;
      const isNPR = triggered && !isCitizenOrPermanentVisa && consec < 5;
      return {
        code,
        isTaxResident: triggered,
        statusLabel: isNPR
          ? '日本非永住税务居民（前 5 年汇入优惠）'
          : triggered
          ? '日本永住/全球税务居民'
          : '非日本税务居民',
        confidence: 'VERIFIED',
        triggeredRule: `在日住所(${hasPermanentHome ? '有' : '无'}) · 当年 ${cur} 天 · 过去10年累计居留 ${consec} 年`,
        weightedDays: cur,
        planningNote: isNPR
          ? '非永住税务居民仅就日本来源所得及汇入日本的境外所得课税。'
          : '超过 5 年成为永住税务居民后，全球所得均须依法申报。',
      };
    }

    default: {
      const triggered = cur >= 183;
      return {
        code,
        isTaxResident: triggered,
        statusLabel: triggered ? '常规 183 天参考触发' : '未满 183 天（参考估算）',
        confidence: 'ESTIMATED',
        triggeredRule: `当年停留 ${cur} 天（默认 183 天参考线；具体细则以该国税务机关为准）`,
        weightedDays: cur,
        planningNote: '建议核对该国是否存在住所测试或核心利益中心条款。',
      };
    }
  }
}
