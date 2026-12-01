/**
 * 《大航海折卡手札》V2 目的地双轨评估与分级引擎（L2A 定稿 v1.0 实现）
 *
 * 核心规则：
 * 1. 第一轨（假期品阶）：computedTier = max(calcDaysTier(minDays), calcTravelTimeTier(travelHours))
 *    - 彻底避免“时间投入错位”，预算 B 与星级 R 均不跨阶抬升品阶。
 * 2. 独立预算标尺：calcBudgetBand(budgetCNY) -> B1 | B2 | B3 | B4，仅作展示与池内筛选。
 * 3. 第二轨（资源星级）：顶层大牌色 domain = 'travel'，内部按 4 大一级形态 × 8 个二级子赛道评星（1–5★）；
 *    5★ 授予独立典藏身份（isCollectionTier = true），不篡改品阶与倒计时。
 * 4. 季节性限定（正交双维）：错季物理消失标为 isSeasonalExclusive = true，错季在常规四池默认隐藏。
 * 5. 三级覆写优先级：userTierOverride > manualTierOverride（官方≤5%） > computedTier。
 */

export const TIER_ORDER = ['stone', 'bronze', 'silver', 'gold'];

export const TIER_META = {
  stone: {
    key: 'stone',
    name: '岩石',
    poolName: '周末池',
    latin: 'PETRA',
    defaultDays: 14,
    defaultSlots: 2,
    daysHint: '1–2 天（双休日免请假）',
    timeHint: '门到门 ≤ 3.5h',
    desc: '纯周末即可启程的微旅行，以轻巧的仪式打破日常惯性，绝不占用长假份额。'
  },
  bronze: {
    key: 'bronze',
    name: '青铜',
    poolName: '短假池',
    latin: 'AES',
    defaultDays: 30,
    defaultSlots: 1,
    daysHint: '3–4 天（小长假 / 拼假 1–2 天）',
    timeHint: '门到门 3.5 ~ 8.0h',
    desc: '清明端午或拼假两天即可抵达的远方，足以换一片空气与风土。'
  },
  silver: {
    key: 'silver',
    name: '白银',
    poolName: '长假池',
    latin: 'ARGENTUM',
    defaultDays: 90,
    defaultSlots: 1,
    daysHint: '5–7 天（五一 / 国庆 / 标准年假）',
    timeHint: '门到门 8.0 ~ 13.0h',
    desc: '值得交出完整黄金周或标准年假的深度征途，跨越山海或国境。'
  },
  gold: {
    key: 'gold',
    name: '黄金',
    poolName: '超长假池',
    latin: 'AURUM',
    defaultDays: 365,
    defaultSlots: 1,
    daysHint: '≥ 8 天（长假拼年假 / 年度远征）',
    timeHint: '门到门 > 13.0h',
    desc: '以年为尺度守望的跨洲终极航标，一旦折断便成为一生铭记的坐标。'
  }
};

export const BUDGET_META = {
  B1: {
    key: 'B1',
    label: '轻装',
    rangeHint: '≤ ¥1,500',
    maxCNY: 1500
  },
  B2: {
    key: 'B2',
    label: '舒适',
    rangeHint: '¥1,500 ~ ¥5,000',
    maxCNY: 5000
  },
  B3: {
    key: 'B3',
    label: '丰盛',
    rangeHint: '¥5,000 ~ ¥15,000',
    maxCNY: 15000
  },
  B4: {
    key: 'B4',
    label: '奢远',
    rangeHint: '> ¥15,000',
    maxCNY: Infinity
  }
};

export const DOMAIN_META = {
  travel: {
    key: 'travel',
    name: '旅行',
    latin: 'PEREGRINATIO',
    desc: '跨越地理边界的空间移动与远方体验（V1 核心大牌色；未来可并列扩展其他非旅行 Domain）。'
  }
};

export const CATEGORY_META = {
  nature: {
    key: 'nature',
    domain: 'travel',
    name: '风光与探险',
    subTracks: ['N1', 'N2'],
    desc: '宏大自然地貌、野性生态与空间穿越。'
  },
  resort: {
    key: 'resort',
    domain: 'travel',
    name: '度假与疗愈',
    subTracks: ['R1', 'R2'],
    desc: '海岛放空、私汤山居、感官犒劳与慢节奏恢复。'
  },
  culture: {
    key: 'culture',
    domain: 'travel',
    name: '人文与遗迹',
    subTracks: ['C1', 'C2'],
    desc: '历史厚度、文明遗迹与异域风土切片。'
  },
  metropolis: {
    key: 'metropolis',
    domain: 'travel',
    name: '都市与艺文',
    subTracks: ['M1', 'M2'],
    desc: '超级都会脉搏、顶级美食密度与当代艺术设计。'
  }
};

export const SUBTRACK_META = {
  N1: {
    key: 'N1',
    category: 'nature',
    name: '山川荒野与生态',
    desc: '雪山峡谷、草原湖泊、戈壁沙漠、高海拔徒步与野生动物迁徙。'
  },
  N2: {
    key: 'N2',
    category: 'nature',
    name: '极地奇观与异星地貌',
    desc: '极光、活火山地热、极地冰原、盐湖与非日常奇异地质。'
  },
  R1: {
    key: 'R1',
    category: 'resort',
    name: '海岛海岸与蔚蓝水域',
    desc: '珊瑚度假海岛、悬崖海岸、跳岛潜水与海滨放空。'
  },
  R2: {
    key: 'R2',
    category: 'resort',
    name: '山居私汤与奢华居停',
    desc: '温泉私汤、隐世酒店、顶奢度假村与山林慢疗愈（按真实奢享体验计价）。'
  },
  C1: {
    key: 'C1',
    category: 'culture',
    name: '世界遗产与古建遗迹',
    desc: '石窟、神庙、古典园林、文明废墟与历史建筑群。'
  },
  C2: {
    key: 'C2',
    category: 'culture',
    name: '古城风土与小众秘境',
    desc: '烟火古城、非遗手作、异域村落与独特民俗风土。'
  },
  M1: {
    key: 'M1',
    category: 'metropolis',
    name: '超级都会与美食烟火',
    desc: '国际大都会、米其林与街头美食及多元城市感官。'
  },
  M2: {
    key: 'M2',
    category: 'metropolis',
    name: '当代艺术与设计街区',
    desc: '美术馆群落、建筑朝圣、设计之都与先锋文艺小城。'
  }
};

function isValidTier(tier) {
  return typeof tier === 'string' && TIER_ORDER.includes(tier);
}

/**
 * 按最低合理游玩天数 D（含往返完整天数）映射假期品阶
 * 1-2天 -> stone | 3-4天 -> bronze | 5-7天 -> silver | >=8天 -> gold
 */
export function calcDaysTier(minDays) {
  const days = Number(minDays);
  if (!Number.isFinite(days) || days <= 2) return 'stone';
  if (days <= 4) return 'bronze';
  if (days <= 7) return 'silver';
  return 'gold';
}

/**
 * 按单程门到门耗时 T（小时）映射假期品阶
 * <=3.5h -> stone | <=8.0h -> bronze | <=13.0h -> silver | >13.0h -> gold
 */
export function calcTravelTimeTier(doorToDoorHours) {
  const hours = Number(doorToDoorHours);
  if (!Number.isFinite(hours) || hours <= 3.5) return 'stone';
  if (hours <= 8.0) return 'bronze';
  if (hours <= 13.0) return 'silver';
  return 'gold';
}

/**
 * 按平季双人平摊标准舒适人均预算 B（元）映射独立预算标尺
 * <=1500 -> B1 | <=5000 -> B2 | <=15000 -> B3 | >15000 -> B4
 */
export function calcBudgetBand(budgetCNY) {
  const budget = Number(budgetCNY);
  if (!Number.isFinite(budget) || budget <= 1500) return 'B1';
  if (budget <= 5000) return 'B2';
  if (budget <= 15000) return 'B3';
  return 'B4';
}

/**
 * 解析季节模式（兼容旧字段 isSeasonalExclusive 与新三态 seasonalMode）
 * - 'none'           : 纯四季常驻
 * - 'rune_boost'     : 全年常驻 + 限定月份点亮「季节强化符文」并进入当季限定池（一城一卡不占坑）
 * - 'exclusive_only' : 错季物理消失/不可达，错季常规池隐藏，当季解锁并点亮限定符文
 */
export function resolveSeasonalState(card, month = new Date().getMonth() + 1) {
  const sw = card?.seasonalWindow || {};
  const normalizedMonth = Number(month);
  const validMonth =
    Number.isInteger(normalizedMonth) && normalizedMonth >= 1 && normalizedMonth <= 12;

  const mode =
    sw.mode ||
    (sw.isSeasonalExclusive ? 'exclusive_only' : Array.isArray(sw.runes) && sw.runes.length > 0 ? 'rune_boost' : 'none');

  // 支持单卡多个季节符文窗（例如京都同时拥有 3-4月樱花符文 与 11-12月红叶符文）
  const runes = Array.isArray(sw.runes)
    ? sw.runes
    : Array.isArray(sw.activeMonths) && sw.activeMonths.length > 0
      ? [{ id: sw.runeId || 'seasonal', label: sw.runeLabel || '当季限定', activeMonths: sw.activeMonths }]
      : [];

  const activeRunes = validMonth
    ? runes.filter((r) => Array.isArray(r.activeMonths) && r.activeMonths.includes(normalizedMonth))
    : [];

  const isRuneLit = activeRunes.length > 0;
  const isAvailableInStandardPool = mode !== 'exclusive_only' || isRuneLit;

  return {
    mode,
    isSeasonalExclusive: mode === 'exclusive_only',
    hasSeasonalRune: runes.length > 0,
    runes,
    activeRunes,
    isRuneLit,
    isInSeason: isAvailableInStandardPool,
    isEligibleForSeasonalPool: isRuneLit,
    shouldHideInStandardPool: mode === 'exclusive_only' && !isRuneLit
  };
}

/**
 * 判断卡片在目标月份是否允许在常规假期池出现
 */
export function isCardInSeason(card, month = new Date().getMonth() + 1) {
  return resolveSeasonalState(card, month).isInSeason;
}

/**
 * 核心评估入口：计算卡片双轨分级、独立预算标尺、季节状态与三级覆写结果
 *
 * @param {object} card 卡片数据（遵循 L2A v1.0 CardGradingInput 契约）
 * @param {string} [origin='上海'] 出发城市（读取 card.originMetrics[origin]）
 * @param {object} [options={}] 可选参数
 * @param {number} [options.currentMonth] 目标评估月份 1..12（默认当前系统月份）
 * @param {string|null} [options.userTierOverride] 玩家个人覆写品阶（最高优先级）
 */
export function evaluateCard(card, origin = '上海', options = {}) {
  // 兼容 evaluateCard(card, { origin, currentMonth, userTierOverride }) 对象传参方式
  let resolvedOrigin = origin;
  let resolvedOptions = options;
  if (origin && typeof origin === 'object') {
    resolvedOptions = origin;
    resolvedOrigin = origin.origin || '上海';
  }

  const currentMonth = Number.isInteger(resolvedOptions?.currentMonth)
    ? resolvedOptions.currentMonth
    : new Date().getMonth() + 1;
  const rawUserOverride = resolvedOptions?.userTierOverride ?? null;

  const metricsRaw = card?.originMetrics?.[resolvedOrigin] || { travelHours: 0, budgetCNY: 0 };
  const travelHours = Number(metricsRaw.travelHours ?? 0);
  const budgetCNY = Number(metricsRaw.budgetCNY ?? 0);
  const minDays = Number(card?.minDays ?? 1);

  const daysTier = calcDaysTier(minDays);
  const timeTier = calcTravelTimeTier(travelHours);
  const computedTierIndex = Math.max(
    TIER_ORDER.indexOf(daysTier),
    TIER_ORDER.indexOf(timeTier)
  );
  const computedTier = TIER_ORDER[computedTierIndex];

  // 三级覆写优先级：userTierOverride > manualTierOverride > computedTier
  const validUserOverride = isValidTier(rawUserOverride) ? rawUserOverride : null;
  const validOfficialOverride = isValidTier(card?.manualTierOverride) ? card.manualTierOverride : null;

  let finalTier = computedTier;
  let overrideSource = 'formula';
  if (validUserOverride) {
    finalTier = validUserOverride;
    overrideSource = 'user';
  } else if (validOfficialOverride) {
    finalTier = validOfficialOverride;
    overrideSource = 'official';
  }

  const budgetBand = calcBudgetBand(budgetCNY);
  const budgetInfo = BUDGET_META[budgetBand];

  const subTrack = card?.subTrack ?? card?.subtrack ?? null;
  const category = card?.category || SUBTRACK_META[subTrack]?.category || null;
  const resourceStars = Number(card?.resourceStars ?? 3);

  const sw = card?.seasonalWindow || {};
  const seasonalState = resolveSeasonalState(card, currentMonth);

  return {
    origin: resolvedOrigin,
    domain: card?.domain || 'travel',
    metrics: {
      travelHours,
      minDays,
      budgetCNY
    },
    tier: {
      daysTier,
      timeTier,
      computedTier,
      finalTier,
      countdownDays: TIER_META[finalTier].defaultDays
    },
    budget: {
      band: budgetBand,
      label: budgetInfo.label,
      rangeHint: budgetInfo.rangeHint
    },
    prestige: {
      category,
      subTrack,
      resourceStars,
      isCollectionTier: resourceStars === 5
    },
    seasonal: {
      mode: seasonalState.mode,
      isSeasonalExclusive: seasonalState.isSeasonalExclusive,
      hasSeasonalRune: seasonalState.hasSeasonalRune,
      activeRunes: seasonalState.activeRunes,
      isRuneLit: seasonalState.isRuneLit,
      bestSeason: sw.bestSeason || card?.bestSeason || '',
      currentMonth,
      isInSeason: seasonalState.isInSeason,
      isEligibleForSeasonalPool: seasonalState.isEligibleForSeasonalPool,
      shouldHideInStandardPool: seasonalState.shouldHideInStandardPool
    },
    override: {
      source: overrideSource,
      isOfficialOverride: overrideSource === 'official',
      isUserOverride: overrideSource === 'user',
      officialReason: validOfficialOverride ? card?.overrideReason || null : null
    }
  };
}
