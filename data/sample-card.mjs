/**
 * 《大航海折卡手札》001号标杆样卡数据（用于验证卡池数据结构、双层定级公式与判词气质）
 */
import { evaluateCard } from './grading.mjs';

export const SAMPLE_CARD_001 = {
  id: 'CN-NW-001',
  code: 'NO.001',
  packId: 'global-travel-v1',
  title: '敦煌 · 莫高窟与鸣沙山',
  subtitle: '丝路尽头的青金石神殿',
  region: '中国西北',
  suit: 'immersion', // 沉浸：松弛与人文
  tags: ['世界遗产', '石窟壁画', '大漠星夜'],
  bestSeason: '5月 · 9–10月',
  originMetrics: {
    上海: {
      travelHours: 6.0,   // 上海飞敦煌（含中转/接驳合理估算）→ 时间分 36
      budgetCNY: 6500     // 5日深度往返大交通 + 食宿 + 门票 → 预算分 36
    }
  },
  resourceStars: 5,       // 5★同类天花板 → 触发白银至黄金「稀缺跃迁」
  manualTierOverride: null,
  flavorText:
    '风沙吞没了商队、王朝与驿道，只在断崖壁间留下一盏千年不熄的青金石灯火。你若推辞无暇，它便再等一个世纪。',
  ritualTask:
    '亲眼凝视至少一窟盛唐彩塑；在鸣沙山日落时听一次风过沙脊，留下一张不带滤镜的现场照片。',
  isCustom: false,
  isExcluded: false
};

export const SAMPLE_EVAL = evaluateCard(SAMPLE_CARD_001, '上海');
