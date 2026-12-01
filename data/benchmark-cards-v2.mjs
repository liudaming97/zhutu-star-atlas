/**
 * 《大航海星图 / 折卡手札》v2.0 四张新版标杆样卡数据（1石 / 1铜 / 1银 / 1金）
 *
 * 严格遵循：
 * - L2A v1.0 双轨定级契约（data/grading.mjs）
 * - L2B P2 岩石池定稿参数（S09 莫干山）
 * - L3A / L3B 四态演化与季节炫彩皮肤数据字段
 * - L4 冷峻诗意判词与软建议微仪式规范
 */
import { evaluateCard } from './grading.mjs';

export const BENCHMARK_CARDS_V2 = [
  {
    id: 'CN-ZJ-S09',
    code: 'S09',
    packId: 'global-travel-v2',
    domain: 'travel',
    title: '莫干山',
    fullTitle: '莫干山 · 民国洋房与竹海山居',
    subtitle: '万顷竹涛藏匿的石砌避世所',
    region: '中国浙江 · 湖州',
    minDays: 2,
    originMetrics: {
      上海: {
        travelHours: 2.4,
        budgetCNY: 5500
      }
    },
    category: 'resort',
    subTrack: 'R2',
    resourceStars: 4,
    seasonalWindow: {
      mode: 'rune_boost',
      bestSeason: '4–6月 · 9–11月',
      runes: [
        {
          id: 'firefly',
          label: '竹海萤火',
          seasonLabel: '6–8月 · 仲夏限定',
          activeMonths: [6, 7, 8],
          chromaType: 'lightweight',
          palette: {
            accent: '#a8f070',
            glow: 'rgba(148, 240, 108, 0.45)',
            tint: 'hue-rotate(-14deg) saturate(1.22) brightness(1.04) contrast(1.06)',
            particleType: 'firefly'
          },
          desc: '仲夏山谷湿度与夜温交汇，竹林深处浮起流动的冷绿星火。'
        }
      ]
    },
    prepTags: ['R2顶奢计价', '推荐自驾/高铁接驳', '旺季提前订房'],
    manualTierOverride: null,
    overrideReason: null,
    flavorText:
      '水泥森林把时间切得粉碎，唯有盘山雾气与万顷竹浪能替你按下暂停。推开百年石屋的木窗，山风会收走所有未读消息。',
    ritualTask:
      '在无手机信号的竹林古道独行半小时；傍晚于山居露台听竹海起风，喝完一整杯热茶不看屏幕。',
    art: {
      base: './assets/moganshan_art.jpg',
      alt: '莫干山暮色竹海与民国石砌洋房'
    },
    verificationStatus: 'self',
    benchmarkNote: '验证：粗岩石立体雕塑框 · 4★ 精细雕纹边 · 度假微章 · R2高预算不越阶 · 轻量萤火炫彩'
  },
  {
    id: 'B04',
    code: 'B04',
    packId: 'global-travel-v2',
    domain: 'travel',
    title: '东京',
    fullTitle: '东京 · 浅草古刹与霓虹都会',
    subtitle: '江户木构与赛博灯火的精密折叠',
    region: '日本 · 关东',
    minDays: 4,
    originMetrics: {
      上海: {
        travelHours: 6.5,
        budgetCNY: 9000
      }
    },
    category: 'metropolis',
    subTrack: 'M1',
    resourceStars: 5,
    seasonalWindow: {
      mode: 'rune_boost',
      bestSeason: '3–5月 · 10–11月',
      runes: [
        {
          id: 'sakura',
          label: '夜樱吹雪',
          seasonLabel: '3–4月 · 春限炫彩',
          activeMonths: [3, 4],
          chromaType: 'repaint',
          chromaArt: './assets/tokyo_chroma_sakura.jpg',
          palette: {
            accent: '#f7a8c4',
            glow: 'rgba(247, 158, 194, 0.52)',
            tint: 'hue-rotate(316deg) saturate(1.24) brightness(1.07)',
            particleType: 'sakura'
          },
          desc: '目黑川与隅田川两岸在夜灯下化作粉白河道，花期短促如一场约定好的盛大雪崩。'
        }
      ]
    },
    prepTags: ['需日本签证', '高预算短假标杆'],
    manualTierOverride: null,
    overrideReason: null,
    flavorText:
      '千万盏霓虹在此昼夜不息，偏偏在巷尾留了一座替旧时光守夜的木构茶屋。这座城从不催促旅人，只把最锋利的烟火藏在午夜的门帘后。',
    ritualTask:
      '深夜独坐一间不足十席的街头小馆吃一碗热食；在黄昏至入夜的十五分钟里，俯瞰一次整座东京次第亮灯。',
    art: {
      base: './assets/tokyo_art.jpg',
      alt: '东京浅草五重塔与暮夜东京塔霓虹'
    },
    verificationStatus: 'self',
    benchmarkNote: '验证：纯青铜浮雕框 · 5★ 顶部星冠与棱彩光 · 都市微章 · 春樱「重绘原画 vs 轻量滤镜」同卡对照'
  },
  {
    id: 'V01',
    code: 'V01',
    packId: 'global-travel-v2',
    domain: 'travel',
    title: '敦煌',
    fullTitle: '敦煌 · 莫高窟与鸣沙山',
    subtitle: '丝路尽头的青金石神殿',
    region: '中国西北 · 甘肃',
    minDays: 5,
    originMetrics: {
      上海: {
        travelHours: 8.5,
        budgetCNY: 6500
      }
    },
    category: 'culture',
    subTrack: 'C1',
    resourceStars: 5,
    seasonalWindow: {
      mode: 'none',
      bestSeason: '5月 · 9–10月',
      runes: []
    },
    prepTags: ['旺季需提前30天抢A类票', '大漠昼夜温差大'],
    manualTierOverride: null,
    overrideReason: null,
    flavorText:
      '风沙吞没了商队、王朝与驿道，只在断崖壁间留下一盏千年不熄的青金石灯火。你若推辞无暇，它便再等一个世纪。',
    ritualTask:
      '亲眼凝视至少一窟盛唐彩塑；在鸣沙山日落时听一次风过沙脊，留下一张不带滤镜的现场照片。',
    art: {
      base: './assets/dunhuang_art.jpg',
      alt: '敦煌莫高窟九层楼与鸣沙山月牙泉星夜'
    },
    verificationStatus: 'self',
    benchmarkNote: '验证：纯白银精工浮雕框 · 5★ 典藏星冠 · 人文微章 · 纯常驻无符文态 · 复用旧原画实现 V1→V2 直出对照'
  },
  {
    id: 'IS-RING-G01',
    code: 'G01',
    packId: 'global-travel-v2',
    domain: 'travel',
    title: '冰岛',
    fullTitle: '冰岛 · 冰川黑滩与极夜欧若拉',
    subtitle: '北大西洋尽头的玄武岩创世原稿',
    region: '北欧 · 北大西洋',
    minDays: 9,
    originMetrics: {
      上海: {
        travelHours: 18.0,
        budgetCNY: 28000
      }
    },
    category: 'nature',
    subTrack: 'N2',
    resourceStars: 5,
    seasonalWindow: {
      mode: 'rune_boost',
      bestSeason: '6–8月(高地) · 9–3月(极光)',
      runes: [
        {
          id: 'aurora',
          label: '极夜欧若拉',
          seasonLabel: '9–3月 · 极光炫彩',
          activeMonths: [9, 10, 11, 12, 1, 2, 3],
          chromaType: 'lightweight',
          palette: {
            accent: '#59f2c8',
            glow: 'rgba(72, 240, 198, 0.52)',
            tint: 'hue-rotate(-8deg) saturate(1.28) contrast(1.08) brightness(1.05)',
            particleType: 'aurora'
          },
          desc: '太阳风撞击北极圈高空磁场，深蓝极夜被撕开流动的翡翠与紫罗兰天幕。'
        }
      ]
    },
    prepTags: ['需申根签证', '强建议自驾', '极寒防风装备'],
    manualTierOverride: null,
    overrideReason: null,
    flavorText:
      '世界在这里还保留着尚未冷却的草稿——黑沙、蓝冰、裂谷与终年不歇的北大西洋狂风。当你站在极夜之下，所有关于“明年再去”的借口都会失重。',
    ritualTask:
      '在黑沙滩听一次北大西洋巨浪拍击玄武岩；关掉车灯在荒原静候夜空，记下亲眼所见冰原或极光的第一行字。',
    art: {
      base: './assets/iceland_art.jpg',
      alt: '冰岛玄武岩黑沙滩与极夜蓝冰河湖'
    },
    verificationStatus: 'self',
    benchmarkNote: '验证：厚重纯金浮雕框 · 5★ 星冠全息棱彩 · 风光微章 · 跨洲年度远征 · 轻量动态极光幕炫彩'
  }
];

export const BENCHMARK_EVALS_V2 = BENCHMARK_CARDS_V2.map((card) => ({
  id: card.id,
  title: card.fullTitle,
  eval: evaluateCard(card, '上海', { currentMonth: 11 })
}));
