/**
 * 《大航海星图》V1 全球 250 城目的地母库（L2B 定稿 v1.0 自动导出）
 * 由 scripts/build_destinations_db.py 基于 design/02b-p2~p5*.md 生成并全量校验。
 */

export const POOL_SUMMARY = {
  "version": "1.0.0",
  "origin": "上海",
  "totalCards": 250,
  "defaultActiveCount": 113,
  "reserveTier3Count": 137,
  "star5Count": 26,
  "star5RatioInActive": 0.2301,
  "star5RatioInMaster": 0.104,
  "byTier": {
    "stone": {
      "total": 44,
      "active": 25,
      "star5": 2,
      "reserve": 19
    },
    "bronze": {
      "total": 68,
      "active": 30,
      "star5": 7,
      "reserve": 38
    },
    "silver": {
      "total": 68,
      "active": 30,
      "star5": 8,
      "reserve": 38
    },
    "gold": {
      "total": 70,
      "active": 28,
      "star5": 9,
      "reserve": 42
    }
  },
  "byCategoryMaster": {
    "culture": 67,
    "nature": 75,
    "resort": 62,
    "metropolis": 46
  },
  "byCategoryActive": {
    "culture": 31,
    "nature": 36,
    "resort": 26,
    "metropolis": 20
  },
  "bySubTrackMaster": {
    "C1": 32,
    "N1": 56,
    "R2": 23,
    "R1": 39,
    "C2": 35,
    "M2": 17,
    "M1": 29,
    "N2": 19
  },
  "bySeasonalModeActive": {
    "rune_boost": 64,
    "exclusive_only": 8,
    "none": 41
  },
  "monthlyRuneCoverageActive": {
    "1": 30,
    "2": 30,
    "3": 26,
    "4": 23,
    "5": 10,
    "6": 18,
    "7": 19,
    "8": 17,
    "9": 18,
    "10": 20,
    "11": 29,
    "12": 30
  }
};

export const DESTINATIONS = [
  {
    "id": "S01",
    "domain": "travel",
    "title": "苏州",
    "subtitle": "古典园林与平江夜游",
    "fullName": "苏州 · 古典园林与平江夜游",
    "tier": "stone",
    "category": "culture",
    "subTrack": "C1",
    "minDays": 2,
    "resourceStars": 5,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 1.6,
        "transportNote": "高铁",
        "budgetCNY": 1800,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "天平红枫",
          "activeMonths": [
            11
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "世界私家园林唯一极值（拙政园/留园/网师园夜游），同赛道全球无平替",
    "softTags": [
      "旺季须提前预约苏博",
      "园林"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "S02",
    "domain": "travel",
    "title": "杭州",
    "subtitle": "西湖宋韵与良渚隐山",
    "fullName": "杭州 · 西湖宋韵与良渚隐山",
    "tier": "stone",
    "category": "culture",
    "subTrack": "C1",
    "minDays": 2,
    "resourceStars": 5,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 2.1,
        "transportNote": "高铁",
        "budgetCNY": 2200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "春茶花事",
          "activeMonths": [
            3,
            4
          ]
        },
        {
          "id": "rune_2",
          "label": "满陇桂雨",
          "activeMonths": [
            9,
            10
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "双世界遗产（西湖景观+良渚古城）叠加灵隐茶山与法云宋韵，东方山水人文顶峰",
    "softTags": [],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "S03",
    "domain": "travel",
    "title": "兴化",
    "subtitle": "千垛水上油菜花田",
    "fullName": "兴化 · 千垛水上油菜花田",
    "tier": "stone",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 2,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 3.0,
        "transportNote": "自驾",
        "budgetCNY": 1200,
        "budgetBand": "B1"
      }
    },
    "seasonalWindow": {
      "mode": "exclusive_only",
      "runes": [
        {
          "id": "rune_1",
          "label": "水上垛田花海",
          "activeMonths": [
            3,
            4
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "全球重要农业文化遗产，摇橹穿行万亩水上金色垛田，错季物理消失的华东春限奇观",
    "softTags": [
      "强建议自驾"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "S04",
    "domain": "travel",
    "title": "千岛湖",
    "subtitle": "环湖骑行与千岛碧水",
    "fullName": "千岛湖 · 环湖骑行与千岛碧水",
    "tier": "stone",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 2,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 3.4,
        "transportNote": "高铁",
        "budgetCNY": 2400,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": "4–6月 · 9–11月"
    },
    "highlight": "1078 座翠岛叠加国内顶级环湖绿道骑行与一线湖景酒店集群，华东湖泊风光标杆",
    "softTags": [],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "S05",
    "domain": "travel",
    "title": "台州天台山",
    "subtitle": "隋代国清寺与华东大瀑",
    "fullName": "台州天台山 · 隋代国清寺与华东大瀑",
    "tier": "stone",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 2,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 3.3,
        "transportNote": "高铁",
        "budgetCNY": 1400,
        "budgetBand": "B1"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "华顶云锦杜鹃",
          "activeMonths": [
            4,
            5
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "浙东唐诗之路核心，免票千年隋刹国清寺与 325 米大瀑布同框，山水佛宗底蕴深厚",
    "softTags": [],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "S06",
    "domain": "travel",
    "title": "盐城黄海湿地",
    "subtitle": "麋鹿滩涂与丹顶鹤越冬",
    "fullName": "盐城黄海湿地 · 麋鹿滩涂与丹顶鹤越冬",
    "tier": "stone",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 2,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 3.4,
        "transportNote": "高铁+车",
        "budgetCNY": 1500,
        "budgetBand": "B1"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "丹顶鹤越冬观鸟",
          "activeMonths": [
            1,
            2,
            11,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "中国首处滨海湿地世界自然遗产，长三角罕见的荒野潮汐滩涂与野生麋鹿群生态秘境",
    "softTags": [],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "S07",
    "domain": "travel",
    "title": "新昌十九峰",
    "subtitle": "丹霞孤峰与唐诗古道",
    "fullName": "新昌十九峰 · 丹霞孤峰与唐诗古道",
    "tier": "stone",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 2,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 3.2,
        "transportNote": "高铁+车",
        "budgetCNY": 1400,
        "budgetBand": "B1"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": "3–5月 · 10–11月"
    },
    "highlight": "险峻浙东丹霞孤峰、大佛寺石窟与武侠实景崖壁栈道，华东轻徒步辨识度独一档",
    "softTags": [],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "S08",
    "domain": "travel",
    "title": "宁波四明山",
    "subtitle": "盘山红枫公路与云海",
    "fullName": "宁波四明山 · 盘山红枫公路与云海",
    "tier": "stone",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 2,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 3.3,
        "transportNote": "自驾/车",
        "budgetCNY": 1400,
        "budgetBand": "B1"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "水杉红枫柿林炫彩",
          "activeMonths": [
            11
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "华东最美盘山秋色公路，四明湖红杉、柿林古村与山脊云海构成顶级自驾奇观",
    "softTags": [
      "强建议自驾"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "S09",
    "domain": "travel",
    "title": "莫干山",
    "subtitle": "民国洋房与竹海顶奢山居",
    "fullName": "莫干山 · 民国洋房与竹海顶奢山居",
    "tier": "stone",
    "category": "resort",
    "subTrack": "R2",
    "minDays": 2,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 2.4,
        "transportNote": "高铁/自驾",
        "budgetCNY": 5500,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "竹海避暑萤火谷",
          "activeMonths": [
            6,
            7,
            8
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "中国顶奢山居民宿发源地（裸心堡/大乐之野等）与民国别墅群，上海头号逃离水泥森林标杆",
    "softTags": [],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "S10",
    "domain": "travel",
    "title": "安吉",
    "subtitle": "万亩竹海与山野奢华隐居",
    "fullName": "安吉 · 万亩竹海与山野奢华隐居",
    "tier": "stone",
    "category": "resort",
    "subTrack": "R2",
    "minDays": 2,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 2.5,
        "transportNote": "高铁/自驾",
        "budgetCNY": 5200,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "高山私汤雾凇",
          "activeMonths": [
            1,
            2,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "沪苏湖高铁 1h 直达，阿丽拉/悦榕庄等顶奢酒店集群+茶山竹海咖啡露营高地",
    "softTags": [],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "S11",
    "domain": "travel",
    "title": "桐庐",
    "subtitle": "富春江野奢与先锋乡村宿集",
    "fullName": "桐庐 · 富春江野奢与先锋乡村宿集",
    "tier": "stone",
    "category": "resort",
    "subTrack": "R2",
    "minDays": 2,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 3.0,
        "transportNote": "高铁+车",
        "budgetCNY": 4800,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": "4–6月 · 9–11月"
    },
    "highlight": "《富春山居图》实景江岸叠加先锋云夕书店与建筑美学野奢宿集，江南慢疗愈质感拉满",
    "softTags": [],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "S12",
    "domain": "travel",
    "title": "溧阳天目湖",
    "subtitle": "南山竹海与御水温泉",
    "fullName": "溧阳天目湖 · 南山竹海与御水温泉",
    "tier": "stone",
    "category": "resort",
    "subTrack": "R2",
    "minDays": 2,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 2.7,
        "transportNote": "高铁+车",
        "budgetCNY": 2800,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "竹林露天温泉",
          "activeMonths": [
            1,
            2,
            11,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "长三角稀缺天然碳酸氢钙竹尖温泉+万亩南山竹海+天目湖砂锅鱼头，秋冬微度假王牌闭环",
    "softTags": [],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "S13",
    "domain": "travel",
    "title": "上海佘山广富林",
    "subtitle": "水下遗址与深坑隐奢",
    "fullName": "上海佘山广富林 · 水下遗址与深坑隐奢",
    "tier": "stone",
    "category": "resort",
    "subTrack": "R2",
    "minDays": 2,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 1.2,
        "transportNote": "市内/自驾",
        "budgetCNY": 4200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": "3–5月 · 9–11月"
    },
    "highlight": "广富林水下文化遗址、辰山植物园叠加世茂深坑洲际地质奇观，不出市界的硬核微度假",
    "softTags": [],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "S14",
    "domain": "travel",
    "title": "舟山朱家尖",
    "subtitle": "东沙冲浪与大青山海路",
    "fullName": "舟山朱家尖 · 东沙冲浪与大青山海路",
    "tier": "stone",
    "category": "resort",
    "subTrack": "R1",
    "minDays": 2,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 3.4,
        "transportNote": "自驾",
        "budgetCNY": 2200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "东海蓝海开渔季",
          "activeMonths": [
            6,
            7,
            8,
            9
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "上海唯一 3.5h 跨海自驾直达（免轮渡）的悬崖环海公路、东沙冲浪与观音法界建筑群",
    "softTags": [
      "强建议自驾"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "S15",
    "domain": "travel",
    "title": "南京",
    "subtitle": "六朝古都与钟山梧桐秋韵",
    "fullName": "南京 · 六朝古都与钟山梧桐秋韵",
    "tier": "stone",
    "category": "culture",
    "subTrack": "C1",
    "minDays": 2,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 2.4,
        "transportNote": "高铁",
        "budgetCNY": 1800,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "鸡鸣寺樱花",
          "activeMonths": [
            3,
            4
          ]
        },
        {
          "id": "rune_2",
          "label": "钟山栖霞秋色",
          "activeMonths": [
            11
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "明孝陵世遗、古城垣、南博馆藏与民国公馆群，华东历史纵深第一城",
    "softTags": [
      "南博须提前抢票"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "S16",
    "domain": "travel",
    "title": "扬州",
    "subtitle": "瘦西湖早茶与运河盐商园林",
    "fullName": "扬州 · 瘦西湖早茶与运河盐商园林",
    "tier": "stone",
    "category": "culture",
    "subTrack": "C1",
    "minDays": 2,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 3.0,
        "transportNote": "高铁",
        "budgetCNY": 1800,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "烟花三月琼花季",
          "activeMonths": [
            3,
            4
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "大运河核心名城，个园/何园盐商宅邸叠加世界美食之都淮扬早茶与皮包水慢生活",
    "softTags": [],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "S17",
    "domain": "travel",
    "title": "无锡",
    "subtitle": "太湖鼋头渚与惠山古韵",
    "fullName": "无锡 · 太湖鼋头渚与惠山古韵",
    "tier": "stone",
    "category": "culture",
    "subTrack": "C2",
    "minDays": 2,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 1.8,
        "transportNote": "高铁",
        "budgetCNY": 1600,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "鼋头渚世界级樱花",
          "activeMonths": [
            3,
            4
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "世界三大赏樱胜地叠加惠山古镇祠堂群、太湖落日与甜鲜苏锡美食，春限含金量极高",
    "softTags": [],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "S18",
    "domain": "travel",
    "title": "绍兴",
    "subtitle": "乌篷水巷、兰亭与黄酒慢城",
    "fullName": "绍兴 · 乌篷水巷、兰亭与黄酒慢城",
    "tier": "stone",
    "category": "culture",
    "subTrack": "C2",
    "minDays": 2,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 2.4,
        "transportNote": "高铁",
        "budgetCNY": 1400,
        "budgetBand": "B1"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": "3–5月 · 9–11月"
    },
    "highlight": "未过度景区化的活态江南水城，兰亭书法圣地、安昌腊味与老街黄酒构筑强地域风土",
    "softTags": [],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "S19",
    "domain": "travel",
    "title": "台州临海",
    "subtitle": "江南长城与紫阳古街烟火",
    "fullName": "台州临海 · 江南长城与紫阳古街烟火",
    "tier": "stone",
    "category": "culture",
    "subTrack": "C2",
    "minDays": 2,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 3.5,
        "transportNote": "高铁压线",
        "budgetCNY": 1400,
        "budgetBand": "B1"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": "3–5月 · 10–12月"
    },
    "highlight": "千年台州府城墙与烟火鼎盛的紫阳街，糯叽叽小吃与台州海鲜铸就长三角碳水海味高地",
    "softTags": [],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "S20",
    "domain": "travel",
    "title": "湖州南浔",
    "subtitle": "百年丝商古镇与百间楼",
    "fullName": "湖州南浔 · 百年丝商古镇与百间楼",
    "tier": "stone",
    "category": "culture",
    "subTrack": "C2",
    "minDays": 1,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 1.8,
        "transportNote": "高铁/自驾",
        "budgetCNY": 1300,
        "budgetBand": "B1"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": "3–5月 · 9–11月"
    },
    "highlight": "江南六大古镇中最雅致克制、中西合璧豪宅（小莲庄/百间楼/张石铭旧宅）保存最完整的高雅样本",
    "softTags": [],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "S21",
    "domain": "travel",
    "title": "嘉兴乌镇",
    "subtitle": "西栅夜色与水乡戏剧空间",
    "fullName": "嘉兴乌镇 · 西栅夜色与水乡戏剧空间",
    "tier": "stone",
    "category": "culture",
    "subTrack": "C2",
    "minDays": 2,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 1.8,
        "transportNote": "高铁/自驾",
        "budgetCNY": 2200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "乌镇戏剧节炫彩",
          "activeMonths": [
            10
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "运营水准全国标杆的西栅静谧夜景、木心美术馆叠加十月全球先锋戏剧节狂欢",
    "softTags": [
      "戏剧节需提前抢票"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "S22",
    "domain": "travel",
    "title": "宁波",
    "subtitle": "天一阁、王澍建筑与东海鲜味",
    "fullName": "宁波 · 天一阁、王澍建筑与东海鲜味",
    "tier": "stone",
    "category": "metropolis",
    "subTrack": "M2",
    "minDays": 2,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 2.9,
        "transportNote": "高铁",
        "budgetCNY": 1900,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": "4–6月 · 9–11月"
    },
    "highlight": "亚洲最古私家藏书楼天一阁 + 普利兹克奖王澍宁波博物馆 + 东钱湖建筑群与顶尖小海鲜",
    "softTags": [],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "S23",
    "domain": "travel",
    "title": "宜兴",
    "subtitle": "紫砂陶都与 UCCA 当代陶艺",
    "fullName": "宜兴 · 紫砂陶都与 UCCA 当代陶艺",
    "tier": "stone",
    "category": "metropolis",
    "subTrack": "M2",
    "minDays": 2,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 2.5,
        "transportNote": "高铁",
        "budgetCNY": 2200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": "3–5月 · 9–11月"
    },
    "highlight": "千年丁蜀紫砂古街 + 隈研吾设计 UCCA 陶美术馆 + 窑湖当代器物复兴，稀缺设计手工艺朝圣地",
    "softTags": [],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "S24",
    "domain": "travel",
    "title": "上海衡复西岸",
    "subtitle": "老洋房梧桐与滨江美术馆",
    "fullName": "上海衡复西岸 · 老洋房梧桐与滨江美术馆",
    "tier": "stone",
    "category": "metropolis",
    "subTrack": "M2",
    "minDays": 1,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 0.6,
        "transportNote": "市内",
        "budgetCNY": 1200,
        "budgetBand": "B1"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "梧桐落叶与西岸艺博周",
          "activeMonths": [
            11,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "梧桐历史保护区洋房漫步叠加龙美术馆/西岸美术馆/油罐艺术中心，本地最高质感艺文 Staycation",
    "softTags": [],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "S25",
    "domain": "travel",
    "title": "徐州",
    "subtitle": "两汉奇观与炭火烧烤夜宵",
    "fullName": "徐州 · 两汉奇观与炭火烧烤夜宵",
    "tier": "stone",
    "category": "metropolis",
    "subTrack": "M1",
    "minDays": 2,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 3.4,
        "transportNote": "高铁",
        "budgetCNY": 1400,
        "budgetBand": "B1"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": "3–5月 · 9–11月"
    },
    "highlight": "龟山汉墓/金缕玉衣叠加顶流苏北地锅鸡与碳水羊肉烧烤，上海周末画风反差最强的硬核烟火城",
    "softTags": [],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "S26",
    "domain": "travel",
    "title": "嘉兴西塘",
    "subtitle": "烟雨长廊与水乡慢游",
    "fullName": "嘉兴西塘 · 烟雨长廊与水乡慢游",
    "tier": "stone",
    "category": "culture",
    "subTrack": "C2",
    "minDays": 1,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 1.5,
        "transportNote": "",
        "budgetCNY": 1200,
        "budgetBand": "B1"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "离沪最近的水乡古镇之一，但商业与酒吧同质化偏重，对比南浔/乌镇/绍兴辨识度次一档",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "S27",
    "domain": "travel",
    "title": "昆山周庄与锦溪",
    "subtitle": "水乡双镇漫步",
    "fullName": "昆山周庄与锦溪 · 水乡双镇漫步",
    "tier": "stone",
    "category": "culture",
    "subTrack": "C2",
    "minDays": 1,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 1.5,
        "transportNote": "",
        "budgetCNY": 1200,
        "budgetBand": "B1"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "老牌水乡代表叠加安静冷门锦溪，属高便利度成熟水乡平替",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "S28",
    "domain": "travel",
    "title": "常熟",
    "subtitle": "虞山轻徒步、尚湖森林与早茶",
    "fullName": "常熟 · 虞山轻徒步、尚湖森林与早茶",
    "tier": "stone",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 1,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 1.8,
        "transportNote": "",
        "budgetCNY": 1200,
        "budgetBand": "B1"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "尚湖红杉林",
          "activeMonths": [
            11,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "沪郊轻徒步与蕈油面早茶极舒适，但山水尺度属城市近郊级，对比千岛湖/天台山偏轻",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "S29",
    "domain": "travel",
    "title": "嵊泗泗礁",
    "subtitle": "东海离岛海滩与海鲜",
    "fullName": "嵊泗泗礁 · 东海离岛海滩与海鲜",
    "tier": "stone",
    "category": "resort",
    "subTrack": "R1",
    "minDays": 2,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 3.3,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "海岛蓝海开渔",
          "activeMonths": [
            6,
            7,
            8,
            9
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "离沪最近的正经外海离岛，但受航渡天气制约大、海水清澈度平替感明显",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "S30",
    "domain": "travel",
    "title": "宁波象山",
    "subtitle": "石浦渔港与东海半边山",
    "fullName": "宁波象山 · 石浦渔港与东海半边山",
    "tier": "stone",
    "category": "resort",
    "subTrack": "R1",
    "minDays": 2,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 3.4,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "东海开渔节",
          "activeMonths": [
            9
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "渔港风情与海鲜性价比出色，但海岸线精致度与度假设施逊于朱家尖",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "S31",
    "domain": "travel",
    "title": "舟山岱山",
    "subtitle": "鹿栏晴沙与东海盐田小岛",
    "fullName": "舟山岱山 · 鹿栏晴沙与东海盐田小岛",
    "tier": "stone",
    "category": "resort",
    "subTrack": "R1",
    "minDays": 2,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 3.5,
        "transportNote": "",
        "budgetCNY": 1200,
        "budgetBand": "B1"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "海岸落日赶海",
          "activeMonths": [
            6,
            7,
            8,
            9
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "比朱家尖更安静小众的海岛，但需渡轮衔接且压线 3.5h、度假配套偏朴素",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "S32",
    "domain": "travel",
    "title": "镇江",
    "subtitle": "三山一渡与锅盖面早茶",
    "fullName": "镇江 · 三山一渡与锅盖面早茶",
    "tier": "stone",
    "category": "culture",
    "subTrack": "C2",
    "minDays": 2,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 2.3,
        "transportNote": "",
        "budgetCNY": 1200,
        "budgetBand": "B1"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "金山焦山与西津渡质感扎实，但整体辨识度在宁镇扬走廊中被南京/扬州压制",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "S33",
    "domain": "travel",
    "title": "建德",
    "subtitle": "严州古城与 17℃ 新安江奇雾",
    "fullName": "建德 · 严州古城与 17℃ 新安江奇雾",
    "tier": "stone",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 2,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 3.0,
        "transportNote": "",
        "budgetCNY": 1200,
        "budgetBand": "B1"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "江雾避暑",
          "activeMonths": [
            7,
            8
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "夏日江雾清凉人少、严州古城松弛，但综合旅游厚度与宿集质感略逊相邻的桐庐/千岛湖",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "S34",
    "domain": "travel",
    "title": "常州",
    "subtitle": "恐龙园狂欢与青果巷老街",
    "fullName": "常州 · 恐龙园狂欢与青果巷老街",
    "tier": "stone",
    "category": "metropolis",
    "subTrack": "M1",
    "minDays": 2,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 1.9,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "强亲子乐园属性叠加清爽老街，但面向成年综合旅行者的独特性偏常规",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "S35",
    "domain": "travel",
    "title": "南通",
    "subtitle": "狼山江景、濠河夜色与江鲜",
    "fullName": "南通 · 狼山江景、濠河夜色与江鲜",
    "tier": "stone",
    "category": "culture",
    "subTrack": "C2",
    "minDays": 2,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 2.0,
        "transportNote": "",
        "budgetCNY": 1200,
        "budgetBand": "B1"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "近代博物苑与顶级长江江鲜不俗，但核心旅游记忆点偏散，适合轻松换空气",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "S36",
    "domain": "travel",
    "title": "泰州",
    "subtitle": "凤城河早茶与水城慢调",
    "fullName": "泰州 · 凤城河早茶与水城慢调",
    "tier": "stone",
    "category": "culture",
    "subTrack": "C2",
    "minDays": 2,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 3.1,
        "transportNote": "",
        "budgetCNY": 1200,
        "budgetBand": "B1"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "早茶慢生活性价比极高，但园林与历史体量明显属扬州平替",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "S37",
    "domain": "travel",
    "title": "嘉兴海宁盐官",
    "subtitle": "钱塘大潮与古城",
    "fullName": "嘉兴海宁盐官 · 钱塘大潮与古城",
    "tier": "stone",
    "category": "nature",
    "subTrack": "N2",
    "minDays": 1,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 1.6,
        "transportNote": "",
        "budgetCNY": 1200,
        "budgetBand": "B1"
      }
    },
    "seasonalWindow": {
      "mode": "exclusive_only",
      "runes": [
        {
          "id": "rune_1",
          "label": "钱塘大潮",
          "activeMonths": [
            9,
            10
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "天下奇观钱塘潮具有唯一性，但核心高潮仅半小时，周末完整体验偏薄故沉 3★",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "S38",
    "domain": "travel",
    "title": "湖州太湖",
    "subtitle": "月亮湾落日与衣裳街",
    "fullName": "湖州太湖 · 月亮湾落日与衣裳街",
    "tier": "stone",
    "category": "resort",
    "subTrack": "R2",
    "minDays": 2,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 2.0,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "湖景酒店与湖鲜宵夜舒适安逸，但同市锋芒被莫干山/安吉/南浔盖过",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "S39",
    "domain": "travel",
    "title": "宣城泾县",
    "subtitle": "宣纸文化与查济古村",
    "fullName": "宣城泾县 · 宣纸文化与查济古村",
    "tier": "stone",
    "category": "culture",
    "subTrack": "C2",
    "minDays": 2,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 3.1,
        "transportNote": "",
        "budgetCNY": 1200,
        "budgetBand": "B1"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "皖南落羽杉",
          "activeMonths": [
            11
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "查济古村原生态、宣纸非遗独特，但知名度与古建群完整度次于徽州核心区",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "S40",
    "domain": "travel",
    "title": "安徽芜湖",
    "subtitle": "长江古城与滨江碳水",
    "fullName": "安徽芜湖 · 长江古城与滨江碳水",
    "tier": "stone",
    "category": "metropolis",
    "subTrack": "M1",
    "minDays": 2,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 3.0,
        "transportNote": "",
        "budgetCNY": 1200,
        "budgetBand": "B1"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "高铁直达、古城铁画与渣肉蒸饭小吃烟火足，但城市级地标厚度逊于南京/徐州",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "S41",
    "domain": "travel",
    "title": "上海崇明东滩",
    "subtitle": "湿地骑行与岛居放空",
    "fullName": "上海崇明东滩 · 湿地骑行与岛居放空",
    "tier": "stone",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 2,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 1.5,
        "transportNote": "",
        "budgetCNY": 1200,
        "budgetBand": "B1"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "东滩候鸟",
          "activeMonths": [
            1,
            2,
            11,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "不出沪的田园骑行与生态慢居，便利极佳但综合质感逊于增补的衡复西岸/佘山深坑",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "S42",
    "domain": "travel",
    "title": "嘉兴海盐南北湖",
    "subtitle": "山海湖一体慢游",
    "fullName": "嘉兴海盐南北湖 · 山海湖一体慢游",
    "tier": "stone",
    "category": "resort",
    "subTrack": "R2",
    "minDays": 2,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 1.7,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "离沪极近的山海湖小众度假地，清静松弛但景观冲击力属轻量级",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "S43",
    "domain": "travel",
    "title": "绍兴诸暨",
    "subtitle": "五泄禅瀑与珍珠寻宝",
    "fullName": "绍兴诸暨 · 五泄禅瀑与珍珠寻宝",
    "tier": "stone",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 2,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 2.7,
        "transportNote": "",
        "budgetCNY": 1200,
        "budgetBand": "B1"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "五泄瀑布与山下湖开蚌淘珍珠趣味独特，但整体成熟度与体量属绍兴外围补充",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "S44",
    "domain": "travel",
    "title": "杭州临安",
    "subtitle": "天目古树禅山与避暑",
    "fullName": "杭州临安 · 天目古树禅山与避暑",
    "tier": "stone",
    "category": "resort",
    "subTrack": "R2",
    "minDays": 2,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 2.8,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "高山避暑",
          "activeMonths": [
            7,
            8
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "世界生物圈保护区古柳杉群与清凉山谷，但山居设计感对比莫干山/安吉偏朴素",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B01",
    "domain": "travel",
    "title": "张家界",
    "subtitle": "武陵源砂岩峰林",
    "fullName": "张家界 · 武陵源砂岩峰林",
    "tier": "bronze",
    "category": "nature",
    "subTrack": "N2",
    "minDays": 4,
    "resourceStars": 5,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 5.6,
        "transportNote": "直飞",
        "budgetCNY": 3400,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "天门冰雪",
          "activeMonths": [
            1,
            2,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "三千石英砂岩奇峰、全球异星地貌极值",
    "softTags": [
      "需体能"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B02",
    "domain": "travel",
    "title": "西安",
    "subtitle": "兵马俑与盛唐长安",
    "fullName": "西安 · 兵马俑与盛唐长安",
    "tier": "bronze",
    "category": "culture",
    "subTrack": "C1",
    "minDays": 4,
    "resourceStars": 5,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 5.8,
        "transportNote": "直飞",
        "budgetCNY": 3800,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": "3–5/9–11月"
    },
    "highlight": "十三朝古都、兵马俑与碳水之都",
    "softTags": [
      "须抢陕历博票"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B03",
    "domain": "travel",
    "title": "京都",
    "subtitle": "千年古寺与岚山竹径",
    "fullName": "京都 · 千年古寺与岚山竹径",
    "tier": "bronze",
    "category": "culture",
    "subTrack": "C1",
    "minDays": 4,
    "resourceStars": 5,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 6.5,
        "transportNote": "飞+车",
        "budgetCNY": 8500,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "樱",
          "activeMonths": [
            3,
            4
          ]
        },
        {
          "id": "rune_2",
          "label": "枫",
          "activeMonths": [
            11,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "17 处世遗密集度亚洲孤品",
    "softTags": [
      "需日签"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B04",
    "domain": "travel",
    "title": "东京",
    "subtitle": "赛博银座与米其林都会",
    "fullName": "东京 · 赛博银座与米其林都会",
    "tier": "bronze",
    "category": "metropolis",
    "subTrack": "M1",
    "minDays": 4,
    "resourceStars": 5,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 6.5,
        "transportNote": "直飞",
        "budgetCNY": 9000,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "全城樱花",
          "activeMonths": [
            3,
            4
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "全球顶级超级都会与米其林生态",
    "softTags": [
      "需日签"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B05",
    "domain": "travel",
    "title": "香港",
    "subtitle": "维港摩天与离岛行山",
    "fullName": "香港 · 维港摩天与离岛行山",
    "tier": "bronze",
    "category": "metropolis",
    "subTrack": "M1",
    "minDays": 3,
    "resourceStars": 5,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 5.5,
        "transportNote": "直飞",
        "budgetCNY": 5800,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": "10–2月"
    },
    "highlight": "赛博霓虹天际、山海徒步与茶餐厅",
    "softTags": [
      "需签注"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B06",
    "domain": "travel",
    "title": "黄山",
    "subtitle": "奇松怪石与光明顶云海",
    "fullName": "黄山 · 奇松怪石与光明顶云海",
    "tier": "bronze",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 3,
    "resourceStars": 5,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 3.9,
        "transportNote": "铁+车",
        "budgetCNY": 2400,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "雪凇云海",
          "activeMonths": [
            1,
            2,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "双世遗花岗岩峰林、东方山水原型",
    "softTags": [
      "需登山体能"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B07",
    "domain": "travel",
    "title": "桂林阳朔",
    "subtitle": "漓江喀斯特峰林",
    "fullName": "桂林阳朔 · 漓江喀斯特峰林",
    "tier": "bronze",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 4,
    "resourceStars": 5,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 6.0,
        "transportNote": "飞+车",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "烟雨漓江",
          "activeMonths": [
            4,
            5,
            6
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "全球峰林喀斯特极值与遇龙河奢野田园",
    "softTags": [],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B08",
    "domain": "travel",
    "title": "北京",
    "subtitle": "故宫中轴与万里长城",
    "fullName": "北京 · 故宫中轴与万里长城",
    "tier": "bronze",
    "category": "culture",
    "subTrack": "C1",
    "minDays": 4,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 5.5,
        "transportNote": "铁/飞",
        "budgetCNY": 4500,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "银杏红叶",
          "activeMonths": [
            10,
            11
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "皇城宫殿群与长城（用户裁决调4★）",
    "softTags": [
      "须抢故宫票"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B09",
    "domain": "travel",
    "title": "哈尔滨",
    "subtitle": "冰雪大世界与中央大街",
    "fullName": "哈尔滨 · 冰雪大世界与中央大街",
    "tier": "bronze",
    "category": "nature",
    "subTrack": "N2",
    "minDays": 4,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 6.3,
        "transportNote": "直飞",
        "budgetCNY": 4500,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "exclusive_only",
      "runes": [
        {
          "id": "rune_1",
          "label": "冰雪奇观",
          "activeMonths": [
            1,
            2,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "全球最大冰雪雕狂欢与俄式老街",
    "softTags": [
      "需极寒装备"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B10",
    "domain": "travel",
    "title": "长白山",
    "subtitle": "天池火山湖与粉雪",
    "fullName": "长白山 · 天池火山湖与粉雪",
    "tier": "bronze",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 4,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 6.0,
        "transportNote": "飞+车",
        "budgetCNY": 5600,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "粉雪",
          "activeMonths": [
            1,
            2,
            3,
            12
          ]
        },
        {
          "id": "rune_2",
          "label": "避暑",
          "activeMonths": [
            7,
            8
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "火山天池叠加顶配粉雪滑雪与天然火山温泉",
    "softTags": [],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B11",
    "domain": "travel",
    "title": "大理",
    "subtitle": "苍山洱海环骑与白族慢居",
    "fullName": "大理 · 苍山洱海环骑与白族慢居",
    "tier": "bronze",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 4,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 6.7,
        "transportNote": "直飞",
        "budgetCNY": 3800,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": "3–5/9–11月"
    },
    "highlight": "苍山洱海绝美风貌叠加松弛旅居咖啡生态",
    "softTags": [],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B12",
    "domain": "travel",
    "title": "大同",
    "subtitle": "云冈石窟与应县木塔",
    "fullName": "大同 · 云冈石窟与应县木塔",
    "tier": "bronze",
    "category": "culture",
    "subTrack": "C1",
    "minDays": 3,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 5.6,
        "transportNote": "直飞",
        "budgetCNY": 2600,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": "5–10月"
    },
    "highlight": "北魏皇家石窟、悬空寺与千年纯木高塔",
    "softTags": [
      "宜包车"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B13",
    "domain": "travel",
    "title": "徽州宏村西递",
    "subtitle": "水墨马头墙",
    "fullName": "徽州宏村西递 · 水墨马头墙",
    "tier": "bronze",
    "category": "culture",
    "subTrack": "C1",
    "minDays": 3,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 4.2,
        "transportNote": "铁+车",
        "budgetCNY": 2200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "塔川红叶晨雾",
          "activeMonths": [
            11
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "世遗徽派古村双璧，粉墙黛瓦木雕宗祠标杆",
    "softTags": [],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B14",
    "domain": "travel",
    "title": "泉州",
    "subtitle": "宋元海丝与闽南古早味",
    "fullName": "泉州 · 宋元海丝与闽南古早味",
    "tier": "bronze",
    "category": "culture",
    "subTrack": "C2",
    "minDays": 3,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 4.7,
        "transportNote": "直飞",
        "budgetCNY": 2200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": "10–4月"
    },
    "highlight": "半城烟火半城仙的海丝世遗与极致平价小吃",
    "softTags": [],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B15",
    "domain": "travel",
    "title": "景德镇",
    "subtitle": "千年御窑与先锋陶艺",
    "fullName": "景德镇 · 千年御窑与先锋陶艺",
    "tier": "bronze",
    "category": "culture",
    "subTrack": "C2",
    "minDays": 3,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 4.6,
        "transportNote": "高铁",
        "budgetCNY": 2400,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "春秋大集",
          "activeMonths": [
            10
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "世界瓷都御窑建筑美学叠加三宝村年轻手作聚落",
    "softTags": [],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B16",
    "domain": "travel",
    "title": "潮汕",
    "subtitle": "潮州古城与牛肉生腌",
    "fullName": "潮汕 · 潮州古城与牛肉生腌",
    "tier": "bronze",
    "category": "culture",
    "subTrack": "C2",
    "minDays": 3,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 5.3,
        "transportNote": "直飞",
        "budgetCNY": 2600,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "新春英歌舞",
          "activeMonths": [
            1,
            2
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "工夫茶、英歌舞民俗与全华南牛肉生腌天花板",
    "softTags": [],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B17",
    "domain": "travel",
    "title": "清迈",
    "subtitle": "兰纳古寺与泰北慢旅",
    "fullName": "清迈 · 兰纳古寺与泰北慢旅",
    "tier": "bronze",
    "category": "culture",
    "subTrack": "C2",
    "minDays": 4,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 7.5,
        "transportNote": "直飞",
        "budgetCNY": 4200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "万人天灯节",
          "activeMonths": [
            11
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "泰北古寺丛林与高性价比设计民宿",
    "softTags": [
      "免签"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B18",
    "domain": "travel",
    "title": "三亚",
    "subtitle": "太阳湾亚龙湾海滨避寒",
    "fullName": "三亚 · 太阳湾亚龙湾海滨避寒",
    "tier": "bronze",
    "category": "resort",
    "subTrack": "R1",
    "minDays": 4,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 6.5,
        "transportNote": "直飞",
        "budgetCNY": 5800,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "暖冬避寒",
          "activeMonths": [
            1,
            2,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "国内免签直达最高配国际顶奢海滨酒店群",
    "softTags": [],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B19",
    "domain": "travel",
    "title": "冲绳",
    "subtitle": "果冻玻璃海与美式琉球",
    "fullName": "冲绳 · 果冻玻璃海与美式琉球",
    "tier": "bronze",
    "category": "resort",
    "subTrack": "R1",
    "minDays": 4,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 5.7,
        "transportNote": "直飞",
        "budgetCNY": 7200,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "潜浮",
          "activeMonths": [
            5,
            6,
            7,
            8,
            9
          ]
        },
        {
          "id": "rune_2",
          "label": "观鲸",
          "activeMonths": [
            1,
            2,
            3
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "距沪 2h 航程的珊瑚果冻海与琉球风情",
    "softTags": [
      "需日签"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B20",
    "domain": "travel",
    "title": "厦门",
    "subtitle": "鼓浪屿万国建筑与海风",
    "fullName": "厦门 · 鼓浪屿万国建筑与海风",
    "tier": "bronze",
    "category": "resort",
    "subTrack": "R1",
    "minDays": 3,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 4.8,
        "transportNote": "直飞",
        "budgetCNY": 2800,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": "10–4月"
    },
    "highlight": "世遗鼓浪屿红砖琴声叠加高颜值环岛海滨漫步",
    "softTags": [],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B21",
    "domain": "travel",
    "title": "箱根与河口湖",
    "subtitle": "富士私汤怀石",
    "fullName": "箱根与河口湖 · 富士私汤怀石",
    "tier": "bronze",
    "category": "resort",
    "subTrack": "R2",
    "minDays": 4,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 7.5,
        "transportNote": "飞+车",
        "budgetCNY": 9500,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "雪顶富士晴季",
          "activeMonths": [
            1,
            2,
            11,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "富士山绝景叠加百年一泊二食私汤温泉",
    "softTags": [
      "需日签"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B22",
    "domain": "travel",
    "title": "澳门",
    "subtitle": "路氹顶奢与世遗葡韵",
    "fullName": "澳门 · 路氹顶奢与世遗葡韵",
    "tier": "bronze",
    "category": "resort",
    "subTrack": "R2",
    "minDays": 3,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 5.5,
        "transportNote": "直飞",
        "budgetCNY": 5500,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": "10–3月"
    },
    "highlight": "全球极高密度顶奢酒店群与米其林葡菜",
    "softTags": [
      "需签注"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B23",
    "domain": "travel",
    "title": "成都",
    "subtitle": "宽窄茶馆、熊猫与川味",
    "fullName": "成都 · 宽窄茶馆、熊猫与川味",
    "tier": "bronze",
    "category": "metropolis",
    "subTrack": "M1",
    "minDays": 4,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 6.3,
        "transportNote": "直飞",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": "3–6/9–11月"
    },
    "highlight": "松弛茶馆、大熊猫、三星堆与顶流川菜火锅闭环",
    "softTags": [],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B24",
    "domain": "travel",
    "title": "重庆",
    "subtitle": "8D 魔幻山城与江湖火锅",
    "fullName": "重庆 · 8D 魔幻山城与江湖火锅",
    "tier": "bronze",
    "category": "metropolis",
    "subTrack": "M1",
    "minDays": 3,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 5.8,
        "transportNote": "直飞",
        "budgetCNY": 2600,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": "3–5/10–11月"
    },
    "highlight": "立体折叠赛博山城夜景与强感官江湖菜冲击",
    "softTags": [],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B25",
    "domain": "travel",
    "title": "曼谷",
    "subtitle": "金碧皇宫、天台与泰味",
    "fullName": "曼谷 · 金碧皇宫、天台与泰味",
    "tier": "bronze",
    "category": "metropolis",
    "subTrack": "M1",
    "minDays": 4,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 7.5,
        "transportNote": "直飞",
        "budgetCNY": 4500,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "宋干泼水节",
          "activeMonths": [
            4
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "金寺市井与摩登设计酒店无缝切换",
    "softTags": [
      "免签"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B26",
    "domain": "travel",
    "title": "新加坡",
    "subtitle": "花园未来建筑与南洋味",
    "fullName": "新加坡 · 花园未来建筑与南洋味",
    "tier": "bronze",
    "category": "metropolis",
    "subTrack": "M1",
    "minDays": 4,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 8.0,
        "transportNote": "飞压线",
        "budgetCNY": 8800,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": "全年适宜"
    },
    "highlight": "滨海湾/樟宜未来绿化建筑极值",
    "softTags": [
      "免签"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B27",
    "domain": "travel",
    "title": "九州由布院黑川",
    "subtitle": "山谷秘汤铁道",
    "fullName": "九州由布院黑川 · 山谷秘汤铁道",
    "tier": "bronze",
    "category": "resort",
    "subTrack": "R2",
    "minDays": 4,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 6.8,
        "transportNote": "飞+铁",
        "budgetCNY": 8600,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "雪见红叶汤",
          "activeMonths": [
            1,
            2,
            11,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "顶配日式山谷秘汤与由布院之森特色铁道",
    "softTags": [
      "需日签"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B28",
    "domain": "travel",
    "title": "首尔",
    "subtitle": "圣水汉南设计街区与韩餐",
    "fullName": "首尔 · 圣水汉南设计街区与韩餐",
    "tier": "bronze",
    "category": "metropolis",
    "subTrack": "M2",
    "minDays": 4,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 6.0,
        "transportNote": "直飞",
        "budgetCNY": 6200,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "樱",
          "activeMonths": [
            4
          ]
        },
        {
          "id": "rune_2",
          "label": "银杏",
          "activeMonths": [
            10,
            11
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "亚洲前沿买手店、设计咖啡与潮流美学街区",
    "softTags": [
      "需韩签"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B29",
    "domain": "travel",
    "title": "濑户内海直岛",
    "subtitle": "安藤建筑跳岛",
    "fullName": "濑户内海直岛 · 安藤建筑跳岛",
    "tier": "bronze",
    "category": "metropolis",
    "subTrack": "M2",
    "minDays": 4,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 6.7,
        "transportNote": "飞+船",
        "budgetCNY": 8200,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": "4–6/9–11月"
    },
    "highlight": "安藤忠雄地中美术馆与世界级海岛当代艺术朝圣",
    "softTags": [
      "需日签"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B30",
    "domain": "travel",
    "title": "台北",
    "subtitle": "台北故宫、书香与夜市",
    "fullName": "台北 · 台北故宫、书香与夜市",
    "tier": "bronze",
    "category": "metropolis",
    "subTrack": "M2",
    "minDays": 4,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 4.8,
        "transportNote": "直飞",
        "budgetCNY": 5200,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": "10–4月"
    },
    "highlight": "顶级故宫文物、华语独立书店与温润夜市",
    "softTags": [
      "需双证"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B31",
    "domain": "travel",
    "title": "江西婺源",
    "subtitle": "梯田油菜花与古村",
    "fullName": "江西婺源 · 梯田油菜花与古村",
    "tier": "bronze",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 3,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 4.8,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "exclusive_only",
      "runes": [
        {
          "id": "rune_1",
          "label": "梯田花海",
          "activeMonths": [
            3,
            4
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "徽派建筑与宏村重合，花期窄且旺季拥堵",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B32",
    "domain": "travel",
    "title": "丽水松阳",
    "subtitle": "夯土古村与浙南秘境",
    "fullName": "丽水松阳 · 夯土古村与浙南秘境",
    "tier": "bronze",
    "category": "culture",
    "subTrack": "C2",
    "minDays": 3,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 4.8,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "夯土村与先锋书店质感好，但交通接驳不便",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B33",
    "domain": "travel",
    "title": "舟山普陀山",
    "subtitle": "海天佛国礼佛",
    "fullName": "舟山普陀山 · 海天佛国礼佛",
    "tier": "bronze",
    "category": "culture",
    "subTrack": "C2",
    "minDays": 3,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 4.1,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "礼佛朝圣唯一性强，但面向泛玩家玩法偏单一",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B34",
    "domain": "travel",
    "title": "舟山东极枸杞",
    "subtitle": "外海蓝水荒村",
    "fullName": "舟山东极枸杞 · 外海蓝水荒村",
    "tier": "bronze",
    "category": "resort",
    "subTrack": "R1",
    "minDays": 3,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 5.5,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "东海蓝海",
          "activeMonths": [
            6,
            7,
            8,
            9
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "离沪最蓝外海，但极易受风浪停航稳定性差",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B35",
    "domain": "travel",
    "title": "温州雁荡山楠溪江",
    "subtitle": "奇峰古村",
    "fullName": "温州雁荡山楠溪江 · 奇峰古村",
    "tier": "bronze",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 3,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 4.5,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "流纹岩峰瀑扎实，但山水尺度逊于黄山张家界",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B36",
    "domain": "travel",
    "title": "武夷山",
    "subtitle": "丹霞九曲与岩茶山场",
    "fullName": "武夷山 · 丹霞九曲与岩茶山场",
    "tier": "bronze",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 3,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 4.3,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "春茶采制",
          "activeMonths": [
            4,
            5
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "双世遗茶山体验佳，但偏爱茶垂直受众",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B37",
    "domain": "travel",
    "title": "福建霞浦",
    "subtitle": "滩涂光影与东壁海岸",
    "fullName": "福建霞浦 · 滩涂光影与东壁海岸",
    "tier": "bronze",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 3,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 5.0,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "滩涂光影",
          "activeMonths": [
            4,
            5,
            6
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "顶级摄影海岸，但非摄影人群综合玩法略薄",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B38",
    "domain": "travel",
    "title": "湖北恩施",
    "subtitle": "屏山玻璃水与大峡谷",
    "fullName": "湖北恩施 · 屏山玻璃水与大峡谷",
    "tier": "bronze",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 4,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 6.8,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "丰水避暑",
          "activeMonths": [
            6,
            7,
            8,
            9
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "峡谷玻璃水惊艳，但景点分散且强看天晴",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B39",
    "domain": "travel",
    "title": "贵州荔波小七孔",
    "subtitle": "喀斯特碧水",
    "fullName": "贵州荔波小七孔 · 喀斯特碧水",
    "tier": "bronze",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 4,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 6.8,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "丰水碧瀑",
          "activeMonths": [
            6,
            7,
            8
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "碧水瀑布颜值高，但体量偏单一需联动串联",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B40",
    "domain": "travel",
    "title": "江西庐山",
    "subtitle": "避暑别墅与三叠泉",
    "fullName": "江西庐山 · 避暑别墅与三叠泉",
    "tier": "bronze",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 3,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 5.2,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "高山避暑",
          "activeMonths": [
            7,
            8
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "历史别墅与避暑成熟，但奇观震撼次于黄山",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B41",
    "domain": "travel",
    "title": "三清山望仙谷",
    "subtitle": "仙峰与崖壁夜景",
    "fullName": "三清山望仙谷 · 仙峰与崖壁夜景",
    "tier": "bronze",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 3,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 4.5,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "花岗岩峰林优美，同属黄山系横向辨识度次之",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B42",
    "domain": "travel",
    "title": "广西崇左",
    "subtitle": "德天瀑布与明仕田园",
    "fullName": "广西崇左 · 德天瀑布与明仕田园",
    "tier": "bronze",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 4,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 7.4,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "丰水巨瀑",
          "activeMonths": [
            6,
            7,
            8,
            9,
            10
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "跨国瀑布野奢质感好，但喀斯特锋芒逊于桂林",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B43",
    "domain": "travel",
    "title": "广西涠洲岛",
    "subtitle": "火山海蚀与落日",
    "fullName": "广西涠洲岛 · 火山海蚀与落日",
    "tier": "bronze",
    "category": "nature",
    "subTrack": "N2",
    "minDays": 4,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 7.6,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "晴海季",
          "activeMonths": [
            4,
            5,
            6
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "火山礁石独特，但船班受限且海水逊于冲绳",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B44",
    "domain": "travel",
    "title": "湖南郴州",
    "subtitle": "雾漫小东江与高椅岭",
    "fullName": "湖南郴州 · 雾漫小东江与高椅岭",
    "tier": "bronze",
    "category": "nature",
    "subTrack": "N2",
    "minDays": 3,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 6.2,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "东江晨雾",
          "activeMonths": [
            6,
            7,
            8,
            9
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "网红丹霞晨雾出片，但人文度假纵深偏薄",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B45",
    "domain": "travel",
    "title": "海南万宁",
    "subtitle": "日月湾冲浪与椰林",
    "fullName": "海南万宁 · 日月湾冲浪与椰林",
    "tier": "bronze",
    "category": "resort",
    "subTrack": "R1",
    "minDays": 4,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 6.9,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "冬日好浪",
          "activeMonths": [
            1,
            2,
            3,
            11,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "年轻冲浪氛围拉满，综合酒店配套次于三亚",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B46",
    "domain": "travel",
    "title": "青岛",
    "subtitle": "红瓦海湾与啤酒避暑",
    "fullName": "青岛 · 红瓦海湾与啤酒避暑",
    "tier": "bronze",
    "category": "resort",
    "subTrack": "R1",
    "minDays": 3,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 4.8,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "啤酒节避暑",
          "activeMonths": [
            7,
            8
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "德式风貌与啤酒惬意，对比厦门冲绳略显常规",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B47",
    "domain": "travel",
    "title": "威海烟台",
    "subtitle": "蓝海公路与冬雪天鹅",
    "fullName": "威海烟台 · 蓝海公路与冬雪天鹅",
    "tier": "bronze",
    "category": "resort",
    "subTrack": "R1",
    "minDays": 3,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 5.0,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "雪落天鹅",
          "activeMonths": [
            1,
            2,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "胶东慢海岸性价比高，地标稀缺性属区域平替",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B48",
    "domain": "travel",
    "title": "大连",
    "subtitle": "滨海栈道、电车与海鲜",
    "fullName": "大连 · 滨海栈道、电车与海鲜",
    "tier": "bronze",
    "category": "resort",
    "subTrack": "R1",
    "minDays": 3,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 4.8,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "避暑赶海",
          "activeMonths": [
            6,
            7,
            8,
            9
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "东北最美海滨城，但与青岛威海同赛道平替多",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B49",
    "domain": "travel",
    "title": "福建平潭岛",
    "subtitle": "蓝眼泪与石头厝",
    "fullName": "福建平潭岛 · 蓝眼泪与石头厝",
    "tier": "bronze",
    "category": "resort",
    "subTrack": "R1",
    "minDays": 3,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 5.2,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "蓝眼泪追光",
          "activeMonths": [
            4,
            5,
            6
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "追蓝眼泪强靠运气，平时体验逊于厦门冲绳",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B50",
    "domain": "travel",
    "title": "韩国济州岛",
    "subtitle": "火山海岸与免签",
    "fullName": "韩国济州岛 · 火山海岸与免签",
    "tier": "bronze",
    "category": "resort",
    "subTrack": "R1",
    "minDays": 3,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 5.0,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "樱花油菜",
          "activeMonths": [
            3,
            4
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "免签直飞便利度极高，海景质感次于冲绳",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B51",
    "domain": "travel",
    "title": "珠海与外伶仃",
    "subtitle": "情侣路与离岛",
    "fullName": "珠海与外伶仃 · 情侣路与离岛",
    "tier": "bronze",
    "category": "resort",
    "subTrack": "R1",
    "minDays": 3,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 5.3,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "舒适宜居海滨城，但大湾锋芒被港澳盖过",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B52",
    "domain": "travel",
    "title": "大阪",
    "subtitle": "道顿堀吃倒与环球影城",
    "fullName": "大阪 · 道顿堀吃倒与环球影城",
    "tier": "bronze",
    "category": "metropolis",
    "subTrack": "M1",
    "minDays": 4,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 6.0,
        "transportNote": "",
        "budgetCNY": 8500,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "关西樱花",
          "activeMonths": [
            3,
            4
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "关西门户与任天堂乐园，因京都占 5★ 且平衡度假占比沉 3★",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B53",
    "domain": "travel",
    "title": "云南腾冲",
    "subtitle": "火山温泉与银杏村",
    "fullName": "云南腾冲 · 火山温泉与银杏村",
    "tier": "bronze",
    "category": "resort",
    "subTrack": "R2",
    "minDays": 4,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 7.3,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "千年银杏",
          "activeMonths": [
            11,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "康养温泉与侨乡古镇舒缓，偏小众慢节奏",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B54",
    "domain": "travel",
    "title": "日本轻井泽",
    "subtitle": "森林教堂与避暑",
    "fullName": "日本轻井泽 · 森林教堂与避暑",
    "tier": "bronze",
    "category": "resort",
    "subTrack": "R2",
    "minDays": 4,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 7.5,
        "transportNote": "",
        "budgetCNY": 8500,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "避暑",
          "activeMonths": [
            7,
            8
          ]
        },
        {
          "id": "rune_2",
          "label": "红叶",
          "activeMonths": [
            10,
            11
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "精致森系别庄度假地，知名度与地标次于箱根",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B55",
    "domain": "travel",
    "title": "洛阳",
    "subtitle": "龙门石窟与神都牡丹",
    "fullName": "洛阳 · 龙门石窟与神都牡丹",
    "tier": "bronze",
    "category": "culture",
    "subTrack": "C1",
    "minDays": 3,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 5.8,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "牡丹花会",
          "activeMonths": [
            4
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "龙门石窟极硬核，综合古都体验被西安大同分流",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B56",
    "domain": "travel",
    "title": "平遥与太原",
    "subtitle": "晋商古城与晋祠",
    "fullName": "平遥与太原 · 晋商古城与晋祠",
    "tier": "bronze",
    "category": "culture",
    "subTrack": "C1",
    "minDays": 3,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 5.8,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "明清古城墙完整，古建震撼度略逊同省大同",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B57",
    "domain": "travel",
    "title": "曲阜与泰山",
    "subtitle": "三孔圣地与登顶",
    "fullName": "曲阜与泰山 · 三孔圣地与登顶",
    "tier": "bronze",
    "category": "culture",
    "subTrack": "C1",
    "minDays": 3,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 4.8,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "儒家礼制与五岳名气大，当代旅行愉悦度偏常规",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B58",
    "domain": "travel",
    "title": "凤凰与湘西",
    "subtitle": "沱江边城风土",
    "fullName": "凤凰与湘西 · 沱江边城风土",
    "tier": "bronze",
    "category": "culture",
    "subTrack": "C2",
    "minDays": 3,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 6.5,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "吊脚楼夜景经典，但商业化同质化偏重",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B59",
    "domain": "travel",
    "title": "吉林延吉",
    "subtitle": "双语街景与冷面烤肉",
    "fullName": "吉林延吉 · 双语街景与冷面烤肉",
    "tier": "bronze",
    "category": "culture",
    "subTrack": "C2",
    "minDays": 3,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 5.8,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "雪景民俗",
          "activeMonths": [
            1,
            2,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "极致碳水烤肉网红城，除美食外景观纵深较薄",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B60",
    "domain": "travel",
    "title": "云南建水弥勒",
    "subtitle": "古井米轨与红砖",
    "fullName": "云南建水弥勒 · 古井米轨与红砖",
    "tier": "bronze",
    "category": "culture",
    "subTrack": "C2",
    "minDays": 4,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 7.2,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "小众高质感人文设计线，整体知名度仍在爬坡",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B61",
    "domain": "travel",
    "title": "广州与顺德",
    "subtitle": "早茶骑楼与寻味",
    "fullName": "广州与顺德 · 早茶骑楼与寻味",
    "tier": "bronze",
    "category": "metropolis",
    "subTrack": "M1",
    "minDays": 3,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 5.8,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "美食顶流毋庸置疑，但综合城市奇观次于港澳潮汕",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B62",
    "domain": "travel",
    "title": "武汉",
    "subtitle": "东湖樱花与长江过早",
    "fullName": "武汉 · 东湖樱花与长江过早",
    "tier": "bronze",
    "category": "metropolis",
    "subTrack": "M1",
    "minDays": 3,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 5.0,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "樱花季",
          "activeMonths": [
            3,
            4
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "春樱与江湖过早鲜明，非花季辨识度次于成渝",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B63",
    "domain": "travel",
    "title": "长沙",
    "subtitle": "橘子洲夜色与湘辣宵夜",
    "fullName": "长沙 · 橘子洲夜色与湘辣宵夜",
    "tier": "bronze",
    "category": "metropolis",
    "subTrack": "M1",
    "minDays": 3,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 5.2,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "夜生活与小吃火爆，但景点厚度偏轻量网红化",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B64",
    "domain": "travel",
    "title": "沈阳",
    "subtitle": "沈阳故宫与洗浴工业风",
    "fullName": "沈阳 · 沈阳故宫与洗浴工业风",
    "tier": "bronze",
    "category": "metropolis",
    "subTrack": "M1",
    "minDays": 3,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 5.4,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "暖冬洗浴",
          "activeMonths": [
            1,
            2,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "东北洗浴文化顶峰，清故宫规模属北京平替",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B65",
    "domain": "travel",
    "title": "福州",
    "subtitle": "三坊七巷与闽都烟火",
    "fullName": "福州 · 三坊七巷与闽都烟火",
    "tier": "bronze",
    "category": "metropolis",
    "subTrack": "M1",
    "minDays": 3,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 4.6,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "城市舒适美食扎实，但同省锋芒被厦门泉州压制",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B66",
    "domain": "travel",
    "title": "韩国釜山",
    "subtitle": "胶囊列车与海港鱼市",
    "fullName": "韩国釜山 · 胶囊列车与海港鱼市",
    "tier": "bronze",
    "category": "metropolis",
    "subTrack": "M1",
    "minDays": 3,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 5.5,
        "transportNote": "",
        "budgetCNY": 8500,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "海滨樱花",
          "activeMonths": [
            3,
            4
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "浪漫海港城体验惬意，综合潮流度次于首尔",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B67",
    "domain": "travel",
    "title": "秦皇岛阿那亚",
    "subtitle": "孤独图书馆与戏剧",
    "fullName": "秦皇岛阿那亚 · 孤独图书馆与戏剧",
    "tier": "bronze",
    "category": "metropolis",
    "subTrack": "M2",
    "minDays": 3,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 6.0,
        "transportNote": "",
        "budgetCNY": 8500,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "阿那亚戏剧节",
          "activeMonths": [
            6
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "先锋建筑社区标杆，但封闭景区化且平季略冷清",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "B68",
    "domain": "travel",
    "title": "深圳",
    "subtitle": "先锋展馆与当代建筑",
    "fullName": "深圳 · 先锋展馆与当代建筑",
    "tier": "bronze",
    "category": "metropolis",
    "subTrack": "M2",
    "minDays": 3,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 5.5,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "现代建筑设计展丰富，紧邻香港旅居替代感较强",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V01",
    "domain": "travel",
    "title": "敦煌",
    "subtitle": "莫高窟壁画与鸣沙大漠",
    "fullName": "敦煌 · 莫高窟壁画与鸣沙大漠",
    "tier": "silver",
    "category": "culture",
    "subTrack": "C1",
    "minDays": 5,
    "resourceStars": 5,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 8.5,
        "transportNote": "飞+车",
        "budgetCNY": 6500,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": "5月/9–10月"
    },
    "highlight": "丝路石窟壁画孤品叠加鸣沙月牙泉",
    "softTags": [
      "提前抢A类票"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V02",
    "domain": "travel",
    "title": "九寨沟与黄龙",
    "subtitle": "钙华彩池秘境",
    "fullName": "九寨沟与黄龙 · 钙华彩池秘境",
    "tier": "silver",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 5,
    "resourceStars": 5,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 8.5,
        "transportNote": "飞+铁",
        "budgetCNY": 5200,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "彩林倒影",
          "activeMonths": [
            10,
            11
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "全球钙华叠瀑彩池天花板",
    "softTags": [
      "轻度高反",
      "旺季限流"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V03",
    "domain": "travel",
    "title": "新疆喀纳斯与禾木",
    "subtitle": "北疆金秋雪岭",
    "fullName": "新疆喀纳斯与禾木 · 北疆金秋雪岭",
    "tier": "silver",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 7,
    "resourceStars": 5,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 10.5,
        "transportNote": "飞+车",
        "budgetCNY": 8500,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "金秋",
          "activeMonths": [
            9,
            10
          ]
        },
        {
          "id": "rune_2",
          "label": "粉雪",
          "activeMonths": [
            1,
            2,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "泰加林晨雾与图瓦木屋天花板",
    "softTags": [
      "宜包车"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V04",
    "domain": "travel",
    "title": "拉萨与羊湖纳木错",
    "subtitle": "雪域布达拉",
    "fullName": "拉萨与羊湖纳木错 · 雪域布达拉",
    "tier": "silver",
    "category": "culture",
    "subTrack": "C1",
    "minDays": 6,
    "resourceStars": 5,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 10.5,
        "transportNote": "飞/转",
        "budgetCNY": 7200,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": "5–10月"
    },
    "highlight": "海拔三千六信仰红白宫殿与圣湖",
    "softTags": [
      "强高反",
      "抢票"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V05",
    "domain": "travel",
    "title": "柬埔寨吴哥窟",
    "subtitle": "高棉丛林神庙群",
    "fullName": "柬埔寨吴哥窟 · 高棉丛林神庙群",
    "tier": "silver",
    "category": "culture",
    "subTrack": "C1",
    "minDays": 5,
    "resourceStars": 5,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 8.5,
        "transportNote": "直飞",
        "budgetCNY": 5800,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": "11–2月"
    },
    "highlight": "全球最大古寺废墟与巨树共生奇观",
    "softTags": [
      "电子签"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V06",
    "domain": "travel",
    "title": "马尔代夫",
    "subtitle": "一岛一酒店珊瑚泄湖",
    "fullName": "马尔代夫 · 一岛一酒店珊瑚泄湖",
    "tier": "silver",
    "category": "resort",
    "subTrack": "R1",
    "minDays": 5,
    "resourceStars": 5,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 12.5,
        "transportNote": "飞+水飞",
        "budgetCNY": 22000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "旱季晴海",
          "activeMonths": [
            1,
            2,
            3,
            4,
            11,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "全球顶配一岛一酒店水屋与玻璃海",
    "softTags": [
      "免签"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V07",
    "domain": "travel",
    "title": "约旦佩特拉与瓦迪拉姆",
    "subtitle": "玫瑰古城",
    "fullName": "约旦佩特拉与瓦迪拉姆 · 玫瑰古城",
    "tier": "silver",
    "category": "culture",
    "subTrack": "C1",
    "minDays": 7,
    "resourceStars": 5,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 13.0,
        "transportNote": "中转压线",
        "budgetCNY": 13500,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": "3–5/9–11月"
    },
    "highlight": "崖壁凿刻玫瑰奇迹叠加火星红沙漠",
    "softTags": [
      "落地签"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V08",
    "domain": "travel",
    "title": "印尼巴厘岛",
    "subtitle": "乌布丛林崖海顶奢",
    "fullName": "印尼巴厘岛 · 乌布丛林崖海顶奢",
    "tier": "silver",
    "category": "resort",
    "subTrack": "R2",
    "minDays": 6,
    "resourceStars": 5,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 10.5,
        "transportNote": "飞+车",
        "budgetCNY": 11500,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "干季晴海",
          "activeMonths": [
            5,
            6,
            7,
            8,
            9
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "全球顶奢崖海雨林酒店群与神庙艺文",
    "softTags": [
      "落地签"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V09",
    "domain": "travel",
    "title": "川西环线",
    "subtitle": "四姑娘山与稻城亚丁",
    "fullName": "川西环线 · 四姑娘山与稻城亚丁",
    "tier": "silver",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 6,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 9.5,
        "transportNote": "飞+车",
        "budgetCNY": 4800,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "川西彩林",
          "activeMonths": [
            10
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "高原雪峰海子与新都桥光影环线",
    "softTags": [
      "有高反",
      "宜包车"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V10",
    "domain": "travel",
    "title": "新疆伊犁与独库公路",
    "subtitle": "空中草原",
    "fullName": "新疆伊犁与独库公路 · 空中草原",
    "tier": "silver",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 7,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 10.0,
        "transportNote": "飞+车",
        "budgetCNY": 8200,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "exclusive_only",
      "runes": [
        {
          "id": "rune_1",
          "label": "通车花海",
          "activeMonths": [
            6,
            7,
            8,
            9
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "独库纵贯四季与赛里木湖草原花浪",
    "softTags": [
      "仅通车季",
      "自驾"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V11",
    "domain": "travel",
    "title": "丽江、香格里拉与梅里",
    "subtitle": "日照金山",
    "fullName": "丽江、香格里拉与梅里 · 日照金山",
    "tier": "silver",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 6,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 8.5,
        "transportNote": "飞+车",
        "budgetCNY": 5200,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "晴季金山",
          "activeMonths": [
            1,
            2,
            11,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "玉龙虎跳峡至梅里神山立体环线",
    "softTags": [
      "轻度高反"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V12",
    "domain": "travel",
    "title": "呼伦贝尔大草原",
    "subtitle": "莫日格勒白桦林",
    "fullName": "呼伦贝尔大草原 · 莫日格勒白桦林",
    "tier": "silver",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 5,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 8.5,
        "transportNote": "飞+车",
        "budgetCNY": 5500,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "exclusive_only",
      "runes": [
        {
          "id": "rune_1",
          "label": "丰美牧场",
          "activeMonths": [
            6,
            7,
            8,
            9
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "亚洲最大天然草原湿地与极阔牧场",
    "softTags": [
      "宜包车"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V13",
    "domain": "travel",
    "title": "甘南与扎尕那",
    "subtitle": "石匣秘境与古寺",
    "fullName": "甘南与扎尕那 · 石匣秘境与古寺",
    "tier": "silver",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 5,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 8.8,
        "transportNote": "飞+车",
        "budgetCNY": 4500,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "草原野花",
          "activeMonths": [
            6,
            7,
            8
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "藏地低海拔石城秘境与拉卜楞寺",
    "softTags": [
      "宜自驾"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V14",
    "domain": "travel",
    "title": "尼泊尔博卡拉与安纳普尔纳",
    "subtitle": "雪山徒步",
    "fullName": "尼泊尔博卡拉与安纳普尔纳 · 雪山徒步",
    "tier": "silver",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 7,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 12.0,
        "transportNote": "中转+车",
        "budgetCNY": 7800,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "晴峰",
          "activeMonths": [
            10,
            11
          ]
        },
        {
          "id": "rune_2",
          "label": "晴峰",
          "activeMonths": [
            3,
            4
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "鱼尾峰湖畔与世界级轻徒步圣地",
    "softTags": [
      "免签费",
      "需体能"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V15",
    "domain": "travel",
    "title": "青海柴达木与茶卡",
    "subtitle": "盐湖水上雅丹",
    "fullName": "青海柴达木与茶卡 · 盐湖水上雅丹",
    "tier": "silver",
    "category": "nature",
    "subTrack": "N2",
    "minDays": 6,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 8.5,
        "transportNote": "飞+车",
        "budgetCNY": 5400,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "晴朗盐湖",
          "activeMonths": [
            6,
            7,
            8,
            9
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "翡翠盐湖、黑独山与水上雅丹异星景",
    "softTags": [
      "宜包车"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V16",
    "domain": "travel",
    "title": "额济纳旗与巴丹吉林",
    "subtitle": "千年胡杨林",
    "fullName": "额济纳旗与巴丹吉林 · 千年胡杨林",
    "tier": "silver",
    "category": "nature",
    "subTrack": "N2",
    "minDays": 5,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 10.5,
        "transportNote": "飞+车",
        "budgetCNY": 5800,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "exclusive_only",
      "runes": [
        {
          "id": "rune_1",
          "label": "金色胡杨",
          "activeMonths": [
            10
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "仅存二十天的苍茫金色胡杨奇观",
    "softTags": [
      "极窄窗",
      "早订"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V17",
    "domain": "travel",
    "title": "印尼科莫多与布罗莫",
    "subtitle": "火山粉红滩",
    "fullName": "印尼科莫多与布罗莫 · 火山粉红滩",
    "tier": "silver",
    "category": "nature",
    "subTrack": "N2",
    "minDays": 6,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 12.5,
        "transportNote": "中转+船",
        "budgetCNY": 9200,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "干季出海",
          "activeMonths": [
            5,
            6,
            7,
            8,
            9
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "月球活火山口、跳岛与科莫多巨蜥",
    "softTags": [
      "落地签",
      "体能"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V18",
    "domain": "travel",
    "title": "泰国普吉与斯米兰",
    "subtitle": "玻璃海跳岛",
    "fullName": "泰国普吉与斯米兰 · 玻璃海跳岛",
    "tier": "silver",
    "category": "resort",
    "subTrack": "R1",
    "minDays": 5,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 9.0,
        "transportNote": "飞+车",
        "budgetCNY": 6200,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "斯米兰开岛",
          "activeMonths": [
            1,
            2,
            3,
            4,
            11,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "成熟度假酒店群叠加斯米兰白沙果冻海",
    "softTags": [
      "免签"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V19",
    "domain": "travel",
    "title": "马来西亚沙巴仙本那",
    "subtitle": "水屋潜点",
    "fullName": "马来西亚沙巴仙本那 · 水屋潜点",
    "tier": "silver",
    "category": "resort",
    "subTrack": "R1",
    "minDays": 5,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 9.5,
        "transportNote": "中转+船",
        "budgetCNY": 6500,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": "4–9月"
    },
    "highlight": "诗巴丹级潜点与高性价比海上水屋",
    "softTags": [
      "免签"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V20",
    "domain": "travel",
    "title": "菲律宾爱妮岛与科隆",
    "subtitle": "喀斯特泻湖",
    "fullName": "菲律宾爱妮岛与科隆 · 喀斯特泻湖",
    "tier": "silver",
    "category": "resort",
    "subTrack": "R1",
    "minDays": 6,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 10.5,
        "transportNote": "中转+车",
        "budgetCNY": 6800,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "旱季跳岛",
          "activeMonths": [
            1,
            2,
            3,
            4,
            5,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "东南亚最强石灰岩海蚀泻湖与沉船潜",
    "softTags": [
      "需菲签"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V21",
    "domain": "travel",
    "title": "斯里兰卡茶山与海湾",
    "subtitle": "海上火车",
    "fullName": "斯里兰卡茶山与海湾 · 海上火车",
    "tier": "silver",
    "category": "resort",
    "subTrack": "R1",
    "minDays": 7,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 11.5,
        "transportNote": "飞+车",
        "budgetCNY": 8500,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "西南观鲸",
          "activeMonths": [
            1,
            2,
            3,
            4,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "高山红茶列车、动物Safari与暖冬海湾",
    "softTags": [
      "电子签"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V22",
    "domain": "travel",
    "title": "北海道道央",
    "subtitle": "二世谷粉雪与花海",
    "fullName": "北海道道央 · 二世谷粉雪与花海",
    "tier": "silver",
    "category": "resort",
    "subTrack": "R2",
    "minDays": 5,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 8.5,
        "transportNote": "飞+车",
        "budgetCNY": 11500,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "粉雪",
          "activeMonths": [
            1,
            2,
            12
          ]
        },
        {
          "id": "rune_2",
          "label": "花海",
          "activeMonths": [
            7
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "亚洲天花板干粉雪私汤与富良野花田",
    "softTags": [
      "需日签"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V23",
    "domain": "travel",
    "title": "西双版纳",
    "subtitle": "热带雨林与傣族野奢",
    "fullName": "西双版纳 · 热带雨林与傣族野奢",
    "tier": "silver",
    "category": "resort",
    "subTrack": "R2",
    "minDays": 5,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 7.8,
        "transportNote": "直飞",
        "budgetCNY": 5200,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "避寒",
          "activeMonths": [
            1,
            2,
            3,
            11,
            12
          ]
        },
        {
          "id": "rune_2",
          "label": "泼水",
          "activeMonths": [
            4
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "国内独一雨林佛寺、星光夜市与野奢度假村",
    "softTags": [],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V24",
    "domain": "travel",
    "title": "乌兹别克斯坦丝路",
    "subtitle": "撒马尔罕蓝穹",
    "fullName": "乌兹别克斯坦丝路 · 撒马尔罕蓝穹",
    "tier": "silver",
    "category": "culture",
    "subTrack": "C1",
    "minDays": 7,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 10.5,
        "transportNote": "飞+铁",
        "budgetCNY": 9800,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "丝路佳季",
          "activeMonths": [
            4,
            5
          ]
        },
        {
          "id": "rune_2",
          "label": "丝路佳季",
          "activeMonths": [
            9,
            10
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "帖木儿青金石穹顶与丝路古城群",
    "softTags": [
      "免签"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V25",
    "domain": "travel",
    "title": "西藏林芝与波密",
    "subtitle": "桃花沟与南迦巴瓦",
    "fullName": "西藏林芝与波密 · 桃花沟与南迦巴瓦",
    "tier": "silver",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 6,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 10.5,
        "transportNote": "飞+车",
        "budgetCNY": 6800,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "桃花",
          "activeMonths": [
            3,
            4
          ]
        },
        {
          "id": "rune_2",
          "label": "彩林",
          "activeMonths": [
            10
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "海拔友好藏江南、桃花峡谷与南迦巴瓦峰",
    "softTags": [
      "轻高反"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V26",
    "domain": "travel",
    "title": "格鲁吉亚外高加索",
    "subtitle": "雪山修道院",
    "fullName": "格鲁吉亚外高加索 · 雪山修道院",
    "tier": "silver",
    "category": "culture",
    "subTrack": "C2",
    "minDays": 7,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 12.8,
        "transportNote": "中转压线",
        "budgetCNY": 9500,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "高加索雪峰",
          "activeMonths": [
            6,
            7,
            8,
            9,
            10
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "欧亚雪峰古教堂与八千年陶罐酒乡",
    "softTags": [
      "免签"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V27",
    "domain": "travel",
    "title": "新疆南疆喀什",
    "subtitle": "丝路老城与帕米尔",
    "fullName": "新疆南疆喀什 · 丝路老城与帕米尔",
    "tier": "silver",
    "category": "culture",
    "subTrack": "C2",
    "minDays": 7,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 9.5,
        "transportNote": "飞+车",
        "budgetCNY": 7500,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "杏花",
          "activeMonths": [
            3,
            4
          ]
        },
        {
          "id": "rune_2",
          "label": "秋色",
          "activeMonths": [
            9,
            10
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "活态西域老城叠加白沙湖慕士塔格",
    "softTags": [
      "需边防证"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V28",
    "domain": "travel",
    "title": "阿联酋迪拜与阿布扎比",
    "subtitle": "未来城",
    "fullName": "阿联酋迪拜与阿布扎比 · 未来城",
    "tier": "silver",
    "category": "metropolis",
    "subTrack": "M1",
    "minDays": 5,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 12.5,
        "transportNote": "直飞",
        "budgetCNY": 13800,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "沙漠暖冬",
          "activeMonths": [
            1,
            2,
            3,
            11,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "哈利法塔摩天奇观与海上卢浮宫",
    "softTags": [
      "免签"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V29",
    "domain": "travel",
    "title": "马来西亚吉隆坡与槟城",
    "subtitle": "南洋壁画",
    "fullName": "马来西亚吉隆坡与槟城 · 南洋壁画",
    "tier": "silver",
    "category": "metropolis",
    "subTrack": "M1",
    "minDays": 5,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 8.5,
        "transportNote": "飞+车",
        "budgetCNY": 5200,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": "全年适宜"
    },
    "highlight": "双子塔都市叠加乔治市世遗骑楼美食",
    "softTags": [
      "免签"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V30",
    "domain": "travel",
    "title": "日本北陆金泽与白川乡",
    "subtitle": "美术合掌",
    "fullName": "日本北陆金泽与白川乡 · 美术合掌",
    "tier": "silver",
    "category": "metropolis",
    "subTrack": "M2",
    "minDays": 5,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 8.5,
        "transportNote": "飞+铁",
        "budgetCNY": 9800,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "雪灯",
          "activeMonths": [
            1,
            2
          ]
        },
        {
          "id": "rune_2",
          "label": "雪墙",
          "activeMonths": [
            4,
            5,
            6
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "铃木大拙馆、先锋美术馆与世遗合掌村",
    "softTags": [
      "需日签"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V31",
    "domain": "travel",
    "title": "印度金三角",
    "subtitle": "泰姬陵与斋浦尔",
    "fullName": "印度金三角 · 泰姬陵与斋浦尔",
    "tier": "silver",
    "category": "culture",
    "subTrack": "C1",
    "minDays": 7,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 10.5,
        "transportNote": "",
        "budgetCNY": 8500,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "凉季舒适",
          "activeMonths": [
            1,
            2,
            11,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "泰姬陵世遗级强，但印签与重感官两极分化暂沉备选",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V32",
    "domain": "travel",
    "title": "西藏阿里南线",
    "subtitle": "冈仁波齐与古格王朝",
    "fullName": "西藏阿里南线 · 冈仁波齐与古格王朝",
    "tier": "silver",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 7,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 12.5,
        "transportNote": "",
        "budgetCNY": 8500,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "exclusive_only",
      "runes": [
        {
          "id": "rune_1",
          "label": "无雪通途",
          "activeMonths": [
            5,
            6,
            7,
            8,
            9,
            10
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "极高海拔硬核朝圣，受众窄且体能门槛高",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V33",
    "domain": "travel",
    "title": "云南泸沽湖",
    "subtitle": "摩梭走婚桥与蓝湖",
    "fullName": "云南泸沽湖 · 摩梭走婚桥与蓝湖",
    "tier": "silver",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 5,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 8.5,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "红嘴鸥晨雾",
          "activeMonths": [
            1,
            2,
            3,
            11,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "湖光宁静优美，单体体量偏小常作拼线游",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V34",
    "domain": "travel",
    "title": "云南怒江大峡谷与丙中洛",
    "subtitle": "绝壁秘境",
    "fullName": "云南怒江大峡谷与丙中洛 · 绝壁秘境",
    "tier": "silver",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 6,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 10.0,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "旱季畅通",
          "activeMonths": [
            1,
            2,
            3,
            4,
            10,
            11,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "小众硬核峡谷秘境，车程漫长基建偏薄",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V35",
    "domain": "travel",
    "title": "云南元阳梯田与普者黑",
    "subtitle": "哈尼云海",
    "fullName": "云南元阳梯田与普者黑 · 哈尼云海",
    "tier": "silver",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 5,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 8.5,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "梯田灌水",
          "activeMonths": [
            1,
            2,
            3,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "摄影出片极佳，强看天晴且景点间车程散",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V36",
    "domain": "travel",
    "title": "四川毕棚沟与达古冰川",
    "subtitle": "轻徒彩林",
    "fullName": "四川毕棚沟与达古冰川 · 轻徒彩林",
    "tier": "silver",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 5,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 8.2,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "彩林初雪",
          "activeMonths": [
            10,
            11
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "川西低门槛平替线，震撼尺度逊于亚丁",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V37",
    "domain": "travel",
    "title": "阿尔山与乌兰布统",
    "subtitle": "火山森林草原",
    "fullName": "阿尔山与乌兰布统 · 火山森林草原",
    "tier": "silver",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 5,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 8.5,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "秋林桦影",
          "activeMonths": [
            9,
            10
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "林草过渡秀美，开阔尺度次于呼伦贝尔",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V38",
    "domain": "travel",
    "title": "漠河与大兴安岭",
    "subtitle": "神州北极雪原",
    "fullName": "漠河与大兴安岭 · 神州北极雪原",
    "tier": "silver",
    "category": "nature",
    "subTrack": "N2",
    "minDays": 5,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 9.5,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "exclusive_only",
      "runes": [
        {
          "id": "rune_1",
          "label": "极寒雪原",
          "activeMonths": [
            1,
            2,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "极寒打卡情绪足，极光稀少逊于北欧极地",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V39",
    "domain": "travel",
    "title": "新疆吐鲁番与库木塔格",
    "subtitle": "火焰沙海",
    "fullName": "新疆吐鲁番与库木塔格 · 火焰沙海",
    "tier": "silver",
    "category": "nature",
    "subTrack": "N2",
    "minDays": 5,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 8.5,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "舒适季",
          "activeMonths": [
            4,
            5
          ]
        },
        {
          "id": "rune_2",
          "label": "舒适季",
          "activeMonths": [
            9,
            10
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "东疆地貌人文兼备，震撼度次于北疆南疆",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V40",
    "domain": "travel",
    "title": "甘肃张掖与嘉峪关",
    "subtitle": "丹霞与雄关",
    "fullName": "甘肃张掖与嘉峪关 · 丹霞与雄关",
    "tier": "silver",
    "category": "nature",
    "subTrack": "N2",
    "minDays": 5,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 8.5,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "河西走廊中段经典，单拆游玩厚度逊于敦煌",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V41",
    "domain": "travel",
    "title": "北海道道东",
    "subtitle": "知床流冰与阿寒鹤居",
    "fullName": "北海道道东 · 知床流冰与阿寒鹤居",
    "tier": "silver",
    "category": "nature",
    "subTrack": "N2",
    "minDays": 6,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 10.0,
        "transportNote": "",
        "budgetCNY": 8500,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "exclusive_only",
      "runes": [
        {
          "id": "rune_1",
          "label": "破冰流冰",
          "activeMonths": [
            2,
            3
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "野性秘境质感强，交通繁琐且破冰窗极窄",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V42",
    "domain": "travel",
    "title": "日本屋久岛",
    "subtitle": "千年绳文杉魔法林",
    "fullName": "日本屋久岛 · 千年绳文杉魔法林",
    "tier": "silver",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 5,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 9.5,
        "transportNote": "",
        "budgetCNY": 8500,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "苔藓森林极仙，终年多雨且强依赖重装徒步",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V43",
    "domain": "travel",
    "title": "日本东北",
    "subtitle": "奥入濑溪与藏王树冰",
    "fullName": "日本东北 · 奥入濑溪与藏王树冰",
    "tier": "silver",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 6,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 9.0,
        "transportNote": "",
        "budgetCNY": 8500,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "枫",
          "activeMonths": [
            10,
            11
          ]
        },
        {
          "id": "rune_2",
          "label": "树冰",
          "activeMonths": [
            1,
            2
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "隐世山林温泉优质，大众辨识度次于北海道",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V44",
    "domain": "travel",
    "title": "哈萨克斯坦阿拉木图",
    "subtitle": "天山大峡谷",
    "fullName": "哈萨克斯坦阿拉木图 · 天山大峡谷",
    "tier": "silver",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 5,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 10.0,
        "transportNote": "",
        "budgetCNY": 8500,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "天山绿谷",
          "activeMonths": [
            6,
            7,
            8,
            9
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "免签直飞划算，地貌风光与新疆伊犁平替",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V45",
    "domain": "travel",
    "title": "泰国苏梅岛与涛岛",
    "subtitle": "椰林悬崖潜水",
    "fullName": "泰国苏梅岛与涛岛 · 椰林悬崖潜水",
    "tier": "silver",
    "category": "resort",
    "subTrack": "R1",
    "minDays": 5,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 9.5,
        "transportNote": "",
        "budgetCNY": 8500,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "干季晴海",
          "activeMonths": [
            2,
            3,
            4,
            5,
            6,
            7,
            8
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "私密安逸的泰湾海岛，机票贵且平替普吉",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V46",
    "domain": "travel",
    "title": "泰国甲米与兰塔岛",
    "subtitle": "攀岩石灰岩湾",
    "fullName": "泰国甲米与兰塔岛 · 攀岩石灰岩湾",
    "tier": "silver",
    "category": "resort",
    "subTrack": "R1",
    "minDays": 5,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 9.5,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "干季海岛",
          "activeMonths": [
            1,
            2,
            3,
            4,
            11,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "慢节奏高性价比，酒店顶奢配套次于普吉",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V47",
    "domain": "travel",
    "title": "越南富国岛",
    "subtitle": "免签直达落日海湾",
    "fullName": "越南富国岛 · 免签直达落日海湾",
    "tier": "silver",
    "category": "resort",
    "subTrack": "R1",
    "minDays": 5,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 8.5,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "旱季落日",
          "activeMonths": [
            1,
            2,
            3,
            4,
            11,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "免签海岛性价比高，海水清澈度次于泰马",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V48",
    "domain": "travel",
    "title": "越南芽庄与大叻",
    "subtitle": "泥浆浴与山城",
    "fullName": "越南芽庄与大叻 · 泥浆浴与山城",
    "tier": "silver",
    "category": "resort",
    "subTrack": "R1",
    "minDays": 5,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 8.5,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "海滨叠加避暑山城平价，沙滩质感偏常规",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V49",
    "domain": "travel",
    "title": "菲律宾薄荷岛与宿务",
    "subtitle": "沙丁鱼风暴",
    "fullName": "菲律宾薄荷岛与宿务 · 沙丁鱼风暴",
    "tier": "silver",
    "category": "resort",
    "subTrack": "R1",
    "minDays": 5,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 8.5,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "潜季晴海",
          "activeMonths": [
            1,
            2,
            3,
            4,
            5,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "观鲸鲨沙丁鱼划算，海景惊艳次于爱妮岛",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V50",
    "domain": "travel",
    "title": "马来西亚兰卡威",
    "subtitle": "免税海湾红树林",
    "fullName": "马来西亚兰卡威 · 免税海湾红树林",
    "tier": "silver",
    "category": "resort",
    "subTrack": "R1",
    "minDays": 5,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 9.5,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "酒店厚道免签便利，海滩透明度逊于仙本那",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V51",
    "domain": "travel",
    "title": "印尼龙目岛与吉利",
    "subtitle": "火山海滩平替",
    "fullName": "印尼龙目岛与吉利 · 火山海滩平替",
    "tier": "silver",
    "category": "resort",
    "subTrack": "R1",
    "minDays": 5,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 11.5,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "干季潜浮",
          "activeMonths": [
            5,
            6,
            7,
            8,
            9
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "清净原生态海岛，度假人文生态逊于巴厘",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V52",
    "domain": "travel",
    "title": "台湾花东纵谷与垦丁",
    "subtitle": "蓝海公路",
    "fullName": "台湾花东纵谷与垦丁 · 蓝海公路",
    "tier": "silver",
    "category": "resort",
    "subTrack": "R1",
    "minDays": 6,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 7.0,
        "transportNote": "",
        "budgetCNY": 8500,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "山海公路清甜松弛，受双证限且海景属区域级",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V53",
    "domain": "travel",
    "title": "不丹廷布与帕罗",
    "subtitle": "虎穴寺与安缦",
    "fullName": "不丹廷布与帕罗 · 虎穴寺与安缦",
    "tier": "silver",
    "category": "resort",
    "subTrack": "R2",
    "minDays": 6,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 12.5,
        "transportNote": "",
        "budgetCNY": 22000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "晴朗季",
          "activeMonths": [
            3,
            4,
            5
          ]
        },
        {
          "id": "rune_2",
          "label": "晴朗季",
          "activeMonths": [
            9,
            10,
            11
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "隐世精神高地极稀缺，高额日费签证门槛高",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V54",
    "domain": "travel",
    "title": "日本伊势志摩与熊野古道",
    "subtitle": "秘汤",
    "fullName": "日本伊势志摩与熊野古道 · 秘汤",
    "tier": "silver",
    "category": "resort",
    "subTrack": "R2",
    "minDays": 5,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 8.5,
        "transportNote": "",
        "budgetCNY": 8500,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "世遗古道叠加顶级温泉，偏深度重游日本客",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V55",
    "domain": "travel",
    "title": "贵州黔东南与黄果树",
    "subtitle": "苗侗村寨",
    "fullName": "贵州黔东南与黄果树 · 苗侗村寨",
    "tier": "silver",
    "category": "culture",
    "subTrack": "C2",
    "minDays": 5,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 7.5,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "丰水避暑",
          "activeMonths": [
            6,
            7,
            8,
            9
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "避开P3荔波：侗寨梯田风情足但景致偏散",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V56",
    "domain": "travel",
    "title": "山西晋中晋南",
    "subtitle": "悬塑古建与壶口",
    "fullName": "山西晋中晋南 · 悬塑古建与壶口",
    "tier": "silver",
    "category": "culture",
    "subTrack": "C1",
    "minDays": 5,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 7.5,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "避开大同平遥：小西天广胜寺极精但偏专精",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V57",
    "domain": "travel",
    "title": "陕西陕南与汉中",
    "subtitle": "三国古道花海",
    "fullName": "陕西陕南与汉中 · 三国古道花海",
    "tier": "silver",
    "category": "culture",
    "subTrack": "C2",
    "minDays": 5,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 7.2,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "盆地花海",
          "activeMonths": [
            3,
            4
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "秦巴人文与春花舒缓，知名度与地标感偏弱",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V58",
    "domain": "travel",
    "title": "老挝琅勃拉邦与万荣",
    "subtitle": "湄公河布施",
    "fullName": "老挝琅勃拉邦与万荣 · 湄公河布施",
    "tier": "silver",
    "category": "culture",
    "subTrack": "C2",
    "minDays": 5,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 8.5,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "凉季旱季",
          "activeMonths": [
            1,
            2,
            11,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "世遗佛都极度松弛，体验体量次于清迈吴哥",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V59",
    "domain": "travel",
    "title": "越南岘港、会安与顺化",
    "subtitle": "灯笼古埠",
    "fullName": "越南岘港、会安与顺化 · 灯笼古埠",
    "tier": "silver",
    "category": "culture",
    "subTrack": "C2",
    "minDays": 5,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 8.5,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "旱季晴海",
          "activeMonths": [
            2,
            3,
            4,
            5
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "融合古城海滩性价比佳，古迹次于吴哥窟",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V60",
    "domain": "travel",
    "title": "阿曼马斯喀特与尼兹瓦",
    "subtitle": "堡垒峡谷",
    "fullName": "阿曼马斯喀特与尼兹瓦 · 堡垒峡谷",
    "tier": "silver",
    "category": "culture",
    "subTrack": "C2",
    "minDays": 6,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 13.0,
        "transportNote": "",
        "budgetCNY": 8500,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "暖冬凉季",
          "activeMonths": [
            1,
            2,
            3,
            11,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "阿拉伯纯正风貌质感高，知名度逊约旦迪拜",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V61",
    "domain": "travel",
    "title": "亚美尼亚埃里温",
    "subtitle": "古修道院雪山",
    "fullName": "亚美尼亚埃里温 · 古修道院雪山",
    "tier": "silver",
    "category": "culture",
    "subTrack": "C1",
    "minDays": 6,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 13.0,
        "transportNote": "",
        "budgetCNY": 8500,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "气候宜人",
          "activeMonths": [
            5,
            6,
            7,
            8,
            9,
            10
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "基督教古国石教堂厚重，综合魅力次格鲁吉亚",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V62",
    "domain": "travel",
    "title": "阿塞拜疆巴库",
    "subtitle": "火焰塔与里海城",
    "fullName": "阿塞拜疆巴库 · 火焰塔与里海城",
    "tier": "silver",
    "category": "culture",
    "subTrack": "C1",
    "minDays": 5,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 12.8,
        "transportNote": "",
        "budgetCNY": 8500,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "春秋",
          "activeMonths": [
            4,
            5,
            6
          ]
        },
        {
          "id": "rune_2",
          "label": "春秋",
          "activeMonths": [
            9,
            10
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "现代建筑老城混搭有趣，单游厚度逊邻国",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V63",
    "domain": "travel",
    "title": "印尼日惹",
    "subtitle": "婆罗浮屠与普兰巴南",
    "fullName": "印尼日惹 · 婆罗浮屠与普兰巴南",
    "tier": "silver",
    "category": "culture",
    "subTrack": "C1",
    "minDays": 5,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 10.5,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "爪哇千年佛寺硬核，周边度假配套偏薄弱",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V64",
    "domain": "travel",
    "title": "卡塔尔多哈",
    "subtitle": "贝聿铭沙漠玫瑰馆",
    "fullName": "卡塔尔多哈 · 贝聿铭沙漠玫瑰馆",
    "tier": "silver",
    "category": "metropolis",
    "subTrack": "M2",
    "minDays": 5,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 12.5,
        "transportNote": "",
        "budgetCNY": 8500,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "暖冬晴季",
          "activeMonths": [
            1,
            2,
            3,
            11,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "大师博物馆密度极高，专程5天游体量偏薄",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V65",
    "domain": "travel",
    "title": "越南胡志明市与美奈",
    "subtitle": "咖啡白沙丘",
    "fullName": "越南胡志明市与美奈 · 咖啡白沙丘",
    "tier": "silver",
    "category": "metropolis",
    "subTrack": "M1",
    "minDays": 5,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 8.2,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "咖啡文化法式活力足，都市高级感次于曼谷",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V66",
    "domain": "travel",
    "title": "越南河内与下龙湾",
    "subtitle": "海上桂林",
    "fullName": "越南河内与下龙湾 · 海上桂林",
    "tier": "silver",
    "category": "metropolis",
    "subTrack": "M1",
    "minDays": 5,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 8.2,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "法式老城喀斯特海湾平价，与桂林视觉平替",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V67",
    "domain": "travel",
    "title": "沙特利雅得与埃尔奥拉",
    "subtitle": "镜面剧场",
    "fullName": "沙特利雅得与埃尔奥拉 · 镜面剧场",
    "tier": "silver",
    "category": "metropolis",
    "subTrack": "M2",
    "minDays": 6,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 13.0,
        "transportNote": "",
        "budgetCNY": 22000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "沙漠凉季",
          "activeMonths": [
            1,
            2,
            3,
            11,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "沙漠先锋设计奇观炸裂，极贵且开发尚早",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "V68",
    "domain": "travel",
    "title": "文莱与古晋",
    "subtitle": "金穹清真寺与雨林",
    "fullName": "文莱与古晋 · 金穹清真寺与雨林",
    "tier": "silver",
    "category": "metropolis",
    "subTrack": "M1",
    "minDays": 5,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 9.5,
        "transportNote": "",
        "budgetCNY": 3200,
        "budgetBand": "B2"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "宁静富庶小众免签组合，整体娱乐感偏淡",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G01",
    "domain": "travel",
    "title": "冰岛",
    "subtitle": "环岛火山冰川与极光",
    "fullName": "冰岛 · 环岛火山冰川与极光",
    "tier": "gold",
    "category": "nature",
    "subTrack": "N2",
    "minDays": 9,
    "resourceStars": 5,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 18.0,
        "transportNote": "转机",
        "budgetCNY": 28000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "极光",
          "activeMonths": [
            1,
            2,
            3,
            10,
            11,
            12
          ]
        },
        {
          "id": "rune_2",
          "label": "极昼",
          "activeMonths": [
            6,
            7
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "冰火火山与极光异星孤品",
    "softTags": [
      "申根",
      "自驾"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G02",
    "domain": "travel",
    "title": "瑞士阿尔卑斯",
    "subtitle": "少女峰与冰川线",
    "fullName": "瑞士阿尔卑斯 · 少女峰与冰川线",
    "tier": "gold",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 8,
    "resourceStars": 5,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 16.5,
        "transportNote": "飞+铁",
        "budgetCNY": 26000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "徒步",
          "activeMonths": [
            6,
            7,
            8,
            9
          ]
        },
        {
          "id": "rune_2",
          "label": "雪季",
          "activeMonths": [
            1,
            2,
            3,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "全球最精密雪山铁道与冰峰极值",
    "softTags": [
      "申根"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G03",
    "domain": "travel",
    "title": "美西国家公园环线",
    "subtitle": "黄石大峡谷",
    "fullName": "美西国家公园环线 · 黄石大峡谷",
    "tier": "gold",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 12,
    "resourceStars": 5,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 16.5,
        "transportNote": "飞+车",
        "budgetCNY": 26000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "黄石全通",
          "activeMonths": [
            6,
            7,
            8,
            9
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "地热彩泉与科罗拉多巨峡北美史诗",
    "softTags": [
      "美签",
      "自驾"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G04",
    "domain": "travel",
    "title": "东非草原",
    "subtitle": "塞伦盖蒂与马赛马拉",
    "fullName": "东非草原 · 塞伦盖蒂与马赛马拉",
    "tier": "gold",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 9,
    "resourceStars": 5,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 20.5,
        "transportNote": "转+车",
        "budgetCNY": 34000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "exclusive_only",
      "runes": [
        {
          "id": "rune_1",
          "label": "大迁徙渡河",
          "activeMonths": [
            7,
            8,
            9
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "百万角马天国之渡生态孤品",
    "softTags": [
      "黄热苗",
      "电签"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G05",
    "domain": "travel",
    "title": "新西兰南岛",
    "subtitle": "冰川湖泊与星空",
    "fullName": "新西兰南岛 · 冰川湖泊与星空",
    "tier": "gold",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 10,
    "resourceStars": 5,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 16.5,
        "transportNote": "飞+转",
        "budgetCNY": 24000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "花",
          "activeMonths": [
            11,
            12
          ]
        },
        {
          "id": "rune_2",
          "label": "金秋",
          "activeMonths": [
            4,
            5
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "冰川暗夜保护区自驾天花板",
    "softTags": [
      "新签",
      "右舵"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G06",
    "domain": "travel",
    "title": "南极半岛",
    "subtitle": "德雷克破冰航季",
    "fullName": "南极半岛 · 德雷克破冰航季",
    "tier": "gold",
    "category": "nature",
    "subTrack": "N2",
    "minDays": 14,
    "resourceStars": 5,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 34.0,
        "transportNote": "飞+船",
        "budgetCNY": 95000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "exclusive_only",
      "runes": [
        {
          "id": "rune_1",
          "label": "南极航季",
          "activeMonths": [
            1,
            2,
            3,
            11,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "地球最后无主冰原终极远征",
    "softTags": [
      "阿签",
      "重预算"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G07",
    "domain": "travel",
    "title": "意大利文艺复兴轴",
    "subtitle": "罗马佛威三城",
    "fullName": "意大利文艺复兴轴 · 罗马佛威三城",
    "tier": "gold",
    "category": "culture",
    "subTrack": "C1",
    "minDays": 10,
    "resourceStars": 5,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 15.5,
        "transportNote": "飞+铁",
        "budgetCNY": 22000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": "4–6/9–10月"
    },
    "highlight": "古罗马、文艺复兴与水城世遗极值",
    "softTags": [
      "申根"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G08",
    "domain": "travel",
    "title": "秘鲁安第斯",
    "subtitle": "马丘比丘与圣谷",
    "fullName": "秘鲁安第斯 · 马丘比丘与圣谷",
    "tier": "gold",
    "category": "culture",
    "subTrack": "C1",
    "minDays": 10,
    "resourceStars": 5,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 28.5,
        "transportNote": "转+铁",
        "budgetCNY": 29000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": "5–9月旱季"
    },
    "highlight": "云端失落印加帝国遗迹孤品",
    "softTags": [
      "高反",
      "美签免"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G09",
    "domain": "travel",
    "title": "法国巴黎",
    "subtitle": "卢浮宫与塞纳左岸",
    "fullName": "法国巴黎 · 卢浮宫与塞纳左岸",
    "tier": "gold",
    "category": "metropolis",
    "subTrack": "M1",
    "minDays": 8,
    "resourceStars": 5,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 15.5,
        "transportNote": "直飞",
        "budgetCNY": 21000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": "5–6/9–10月"
    },
    "highlight": "全球艺术殿堂与都会审美天花板",
    "softTags": [
      "申根"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G10",
    "domain": "travel",
    "title": "挪威峡湾与罗弗敦",
    "subtitle": "北极圈山海",
    "fullName": "挪威峡湾与罗弗敦 · 北极圈山海",
    "tier": "gold",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 9,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 18.5,
        "transportNote": "转机",
        "budgetCNY": 27000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "极昼",
          "activeMonths": [
            6,
            7,
            8
          ]
        },
        {
          "id": "rune_2",
          "label": "极光",
          "activeMonths": [
            1,
            2,
            3,
            10,
            11,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "冰川峡湾叠加北极刀锋渔村",
    "softTags": [
      "申根",
      "自驾"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G11",
    "domain": "travel",
    "title": "加拿大落基山",
    "subtitle": "班夫与冰原大道",
    "fullName": "加拿大落基山 · 班夫与冰原大道",
    "tier": "gold",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 9,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 16.0,
        "transportNote": "飞+车",
        "budgetCNY": 23000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "冰湖解冻",
          "activeMonths": [
            7,
            8,
            9
          ]
        },
        {
          "id": "rune_2",
          "label": "雪",
          "activeMonths": [
            1,
            2,
            3,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "松石冰湖群与北美荒野雪峰",
    "softTags": [
      "加签",
      "自驾"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G12",
    "domain": "travel",
    "title": "意大利多洛米蒂",
    "subtitle": "白云石峰徒步",
    "fullName": "意大利多洛米蒂 · 白云石峰徒步",
    "tier": "gold",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 8,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 17.5,
        "transportNote": "飞+车",
        "budgetCNY": 20000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "草甸",
          "activeMonths": [
            6,
            7,
            8,
            9
          ]
        },
        {
          "id": "rune_2",
          "label": "金秋",
          "activeMonths": [
            10
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "阿尔卑斯锯齿刀锋山群与木屋",
    "softTags": [
      "申根",
      "自驾"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G13",
    "domain": "travel",
    "title": "玻利维亚乌尤尼",
    "subtitle": "天空之镜盐沼",
    "fullName": "玻利维亚乌尤尼 · 天空之镜盐沼",
    "tier": "gold",
    "category": "nature",
    "subTrack": "N2",
    "minDays": 10,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 32.0,
        "transportNote": "转机",
        "budgetCNY": 28000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "雨季镜面",
          "activeMonths": [
            1,
            2,
            3
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "世界最大镜面高原盐沼奇观",
    "softTags": [
      "高反",
      "落地签"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G14",
    "domain": "travel",
    "title": "纳米比亚",
    "subtitle": "苏丝斯黎红沙漠沙海",
    "fullName": "纳米比亚 · 苏丝斯黎红沙漠沙海",
    "tier": "gold",
    "category": "nature",
    "subTrack": "N2",
    "minDays": 10,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 23.0,
        "transportNote": "转+车",
        "budgetCNY": 27000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": "5–10月旱季"
    },
    "highlight": "红沙枯树死亡谷火星感荒漠",
    "softTags": [
      "纳签",
      "四驱"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G15",
    "domain": "travel",
    "title": "巴塔哥尼亚",
    "subtitle": "百内与冰川徒步",
    "fullName": "巴塔哥尼亚 · 百内与冰川徒步",
    "tier": "gold",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 12,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 32.5,
        "transportNote": "转+车",
        "budgetCNY": 32000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "徒步",
          "activeMonths": [
            1,
            2,
            3,
            11,
            12
          ]
        },
        {
          "id": "rune_2",
          "label": "火秋",
          "activeMonths": [
            4
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "世界尽头花岗岩尖峰与蓝冰川",
    "softTags": [
      "体能",
      "智阿签"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G16",
    "domain": "travel",
    "title": "希腊圣托里尼",
    "subtitle": "爱琴海蓝白悬崖",
    "fullName": "希腊圣托里尼 · 爱琴海蓝白悬崖",
    "tier": "gold",
    "category": "resort",
    "subTrack": "R1",
    "minDays": 8,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 17.5,
        "transportNote": "转机",
        "budgetCNY": 19000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": "5–9月晴海"
    },
    "highlight": "火山断崖纯白洞穴与落日海岛标杆",
    "softTags": [
      "申根"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G17",
    "domain": "travel",
    "title": "大溪地波拉波拉",
    "subtitle": "顶奢泻湖水屋",
    "fullName": "大溪地波拉波拉 · 顶奢泻湖水屋",
    "tier": "gold",
    "category": "resort",
    "subTrack": "R1",
    "minDays": 8,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 21.0,
        "transportNote": "转+飞",
        "budgetCNY": 45000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": "5–10月旱季"
    },
    "highlight": "七色玻璃泻湖与顶奢水屋海岛极值",
    "softTags": [
      "法属签"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G18",
    "domain": "travel",
    "title": "夏威夷",
    "subtitle": "火山峡谷与太平洋海岛",
    "fullName": "夏威夷 · 火山峡谷与太平洋海岛",
    "tier": "gold",
    "category": "resort",
    "subTrack": "R1",
    "minDays": 9,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 14.5,
        "transportNote": "转机",
        "budgetCNY": 24000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": "全年适宜"
    },
    "highlight": "活火山熔岩、古兰尼山谷与顶级冲浪",
    "softTags": [
      "美签"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G19",
    "domain": "travel",
    "title": "芬兰拉普兰",
    "subtitle": "极光玻璃屋与桑拿",
    "fullName": "芬兰拉普兰 · 极光玻璃屋与桑拿",
    "tier": "gold",
    "category": "resort",
    "subTrack": "R2",
    "minDays": 8,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 16.5,
        "transportNote": "转机",
        "budgetCNY": 25000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "exclusive_only",
      "runes": [
        {
          "id": "rune_1",
          "label": "极光雪屋",
          "activeMonths": [
            1,
            2,
            3,
            11,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "极圈玻璃屋躺看极光与破冰桑拿",
    "softTags": [
      "申根",
      "极寒"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G20",
    "domain": "travel",
    "title": "南非开普敦",
    "subtitle": "好望角与花园大道",
    "fullName": "南非开普敦 · 好望角与花园大道",
    "tier": "gold",
    "category": "resort",
    "subTrack": "R1",
    "minDays": 10,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 20.0,
        "transportNote": "转机",
        "budgetCNY": 19500,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": "11–3月南夏"
    },
    "highlight": "双洋悬崖公路、企鹅滩与酒庄度假",
    "softTags": [
      "南非签"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G21",
    "domain": "travel",
    "title": "埃及尼罗河轴",
    "subtitle": "金字塔与卢克索",
    "fullName": "埃及尼罗河轴 · 金字塔与卢克索",
    "tier": "gold",
    "category": "culture",
    "subTrack": "C1",
    "minDays": 9,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 15.0,
        "transportNote": "直飞",
        "budgetCNY": 12800,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": "10–4月凉季"
    },
    "highlight": "法老巨型神庙群与尼罗河巡游",
    "softTags": [
      "落地签"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G22",
    "domain": "travel",
    "title": "土耳其双城",
    "subtitle": "伊斯坦布尔与卡帕",
    "fullName": "土耳其双城 · 伊斯坦布尔与卡帕",
    "tier": "gold",
    "category": "culture",
    "subTrack": "C1",
    "minDays": 9,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 14.5,
        "transportNote": "直飞",
        "budgetCNY": 14500,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": "4–6/9–10月"
    },
    "highlight": "欧亚帝国穹顶古都与热气球岩窟",
    "softTags": [
      "电子签"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G23",
    "domain": "travel",
    "title": "摩洛哥全境",
    "subtitle": "撒哈拉与菲斯蓝城",
    "fullName": "摩洛哥全境 · 撒哈拉与菲斯蓝城",
    "tier": "gold",
    "category": "culture",
    "subTrack": "C2",
    "minDays": 10,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 18.5,
        "transportNote": "转机",
        "budgetCNY": 14800,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": "3–5/9–11月"
    },
    "highlight": "一千零一夜迷宫古城与大漠星空",
    "softTags": [
      "免签"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G24",
    "domain": "travel",
    "title": "墨西哥中南线",
    "subtitle": "墨城与瓦哈卡",
    "fullName": "墨西哥中南线 · 墨城与瓦哈卡",
    "tier": "gold",
    "category": "culture",
    "subTrack": "C2",
    "minDays": 10,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 21.5,
        "transportNote": "转机",
        "budgetCNY": 21000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "亡灵节盛典",
          "activeMonths": [
            10,
            11
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "色彩古城、金字塔与亡灵节狂欢",
    "softTags": [
      "美签免"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G25",
    "domain": "travel",
    "title": "澳大利亚东岸",
    "subtitle": "悉尼与大堡礁",
    "fullName": "澳大利亚东岸 · 悉尼与大堡礁",
    "tier": "gold",
    "category": "resort",
    "subTrack": "R1",
    "minDays": 10,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 13.5,
        "transportNote": "直飞",
        "budgetCNY": 22000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "灯光节",
          "activeMonths": [
            5,
            6
          ]
        },
        {
          "id": "rune_2",
          "label": "蓝花楹",
          "activeMonths": [
            9,
            10,
            11
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "歌剧院港湾联动心形珊瑚大堡礁",
    "softTags": [
      "澳签"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G26",
    "domain": "travel",
    "title": "美国纽约",
    "subtitle": "曼哈顿百老汇大都会",
    "fullName": "美国纽约 · 曼哈顿百老汇大都会",
    "tier": "gold",
    "category": "metropolis",
    "subTrack": "M1",
    "minDays": 8,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 18.0,
        "transportNote": "直飞",
        "budgetCNY": 24000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "秋叶",
          "activeMonths": [
            10
          ]
        },
        {
          "id": "rune_2",
          "label": "圣诞季",
          "activeMonths": [
            11,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "全球摩天都会、大都会馆与百老汇",
    "softTags": [
      "美签"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G27",
    "domain": "travel",
    "title": "英国伦敦",
    "subtitle": "大英馆与西区剧场",
    "fullName": "英国伦敦 · 大英馆与西区剧场",
    "tier": "gold",
    "category": "metropolis",
    "subTrack": "M1",
    "minDays": 8,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 15.5,
        "transportNote": "直飞",
        "budgetCNY": 22000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": "5–9月晴夏"
    },
    "highlight": "顶配免费博物馆群与英伦戏剧之都",
    "softTags": [
      "英签"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G28",
    "domain": "travel",
    "title": "西班牙巴塞罗那",
    "subtitle": "高迪圣家堂",
    "fullName": "西班牙巴塞罗那 · 高迪圣家堂",
    "tier": "gold",
    "category": "metropolis",
    "subTrack": "M2",
    "minDays": 8,
    "resourceStars": 4,
    "isDefaultActive": true,
    "originMetrics": {
      "上海": {
        "travelHours": 16.0,
        "transportNote": "直飞",
        "budgetCNY": 17500,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": "4–6/9–10月"
    },
    "highlight": "高迪奇幻建筑圣殿与地中海设计之都",
    "softTags": [
      "申根"
    ],
    "tier3Reason": "",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G29",
    "domain": "travel",
    "title": "英国苏格兰高地与天空岛",
    "subtitle": "荒原古堡",
    "fullName": "英国苏格兰高地与天空岛 · 荒原古堡",
    "tier": "gold",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 9,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 17.5,
        "transportNote": "",
        "budgetCNY": 22000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "石楠紫花",
          "activeMonths": [
            8,
            9
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "荒原古堡风韵佳，但山海尺度逊于挪威冰岛",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G30",
    "domain": "travel",
    "title": "美国阿拉斯加",
    "subtitle": "冰川峡湾与荒原",
    "fullName": "美国阿拉斯加 · 冰川峡湾与荒原",
    "tier": "gold",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 10,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 18.5,
        "transportNote": "",
        "budgetCNY": 22000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "极光",
          "activeMonths": [
            1,
            2,
            3,
            11,
            12
          ]
        },
        {
          "id": "rune_2",
          "label": "冰川",
          "activeMonths": [
            6,
            7,
            8
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "极地荒野硬核，但基建昂贵且极光平替多",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G31",
    "domain": "travel",
    "title": "澳大利亚塔斯马尼亚",
    "subtitle": "荒野海角",
    "fullName": "澳大利亚塔斯马尼亚 · 荒野海角",
    "tier": "gold",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 9,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 16.5,
        "transportNote": "",
        "budgetCNY": 22000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "薰衣草",
          "activeMonths": [
            1,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "澳洲最纯净荒野小岛，风貌与新西兰南岛重叠",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G32",
    "domain": "travel",
    "title": "新西兰北岛",
    "subtitle": "霍比屯与地热火山",
    "fullName": "新西兰北岛 · 霍比屯与地热火山",
    "tier": "gold",
    "category": "nature",
    "subTrack": "N2",
    "minDays": 8,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 15.0,
        "transportNote": "",
        "budgetCNY": 22000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "影视圣地与地热有趣，但壮阔度远逊南岛",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G33",
    "domain": "travel",
    "title": "加拿大黄刀与育空",
    "subtitle": "极光木屋荒原",
    "fullName": "加拿大黄刀与育空 · 极光木屋荒原",
    "tier": "gold",
    "category": "nature",
    "subTrack": "N2",
    "minDays": 8,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 20.0,
        "transportNote": "",
        "budgetCNY": 22000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "exclusive_only",
      "runes": [
        {
          "id": "rune_1",
          "label": "高概率极光",
          "activeMonths": [
            1,
            2,
            3,
            11,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "极光命中率极高，但白天玩法单一且严寒",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G34",
    "domain": "travel",
    "title": "智利阿塔卡马",
    "subtitle": "火星旱漠观星",
    "fullName": "智利阿塔卡马 · 火星旱漠观星",
    "tier": "gold",
    "category": "nature",
    "subTrack": "N2",
    "minDays": 9,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 30.0,
        "transportNote": "",
        "budgetCNY": 22000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "世界顶级观星旱漠，但航程极长且与纳米撞型",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G35",
    "domain": "travel",
    "title": "克罗地亚十六湖与杜城",
    "subtitle": "碧瀑海城",
    "fullName": "克罗地亚十六湖与杜城 · 碧瀑海城",
    "tier": "gold",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 8,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 16.5,
        "transportNote": "",
        "budgetCNY": 8500,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "钙华湖瀑与红顶海城优美，对比西欧略显温和",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G36",
    "domain": "travel",
    "title": "加拿大东部",
    "subtitle": "枫叶大道与大瀑布",
    "fullName": "加拿大东部 · 枫叶大道与大瀑布",
    "tier": "gold",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 9,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 16.5,
        "transportNote": "",
        "budgetCNY": 22000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "exclusive_only",
      "runes": [
        {
          "id": "rune_1",
          "label": "千里红枫",
          "activeMonths": [
            9,
            10
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "经典秋枫公路，非红叶季自然景观偏平淡",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G37",
    "domain": "travel",
    "title": "巴西伊瓜苏与里约",
    "subtitle": "巨瀑基督山",
    "fullName": "巴西伊瓜苏与里约 · 巨瀑基督山",
    "tier": "gold",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 10,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 28.0,
        "transportNote": "",
        "budgetCNY": 22000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "里约狂欢节",
          "activeMonths": [
            2,
            3
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "跨国巨瀑震撼，但超长航程且治安门槛高",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G38",
    "domain": "travel",
    "title": "马达加斯加",
    "subtitle": "猴面包树大道狐猴",
    "fullName": "马达加斯加 · 猴面包树大道狐猴",
    "tier": "gold",
    "category": "nature",
    "subTrack": "N1",
    "minDays": 10,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 22.0,
        "transportNote": "",
        "budgetCNY": 22000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "孤岛生态奇特，但路况差且综合接待门槛高",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G39",
    "domain": "travel",
    "title": "西班牙安达卢西亚",
    "subtitle": "塞维利亚红宫",
    "fullName": "西班牙安达卢西亚 · 塞维利亚红宫",
    "tier": "gold",
    "category": "culture",
    "subTrack": "C1",
    "minDays": 9,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 17.5,
        "transportNote": "",
        "budgetCNY": 8500,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "塞维利亚春会",
          "activeMonths": [
            4
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "摩尔宫殿与弗拉明戈浓郁，体量次于意法主轴",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G40",
    "domain": "travel",
    "title": "希腊雅典与伯罗奔尼撒",
    "subtitle": "卫城古迹",
    "fullName": "希腊雅典与伯罗奔尼撒 · 卫城古迹",
    "tier": "gold",
    "category": "culture",
    "subTrack": "C1",
    "minDays": 8,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 15.0,
        "transportNote": "",
        "budgetCNY": 8500,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "西方文明原点厚重，但现代城区质感略显杂乱",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G41",
    "domain": "travel",
    "title": "捷克布拉格与CK小镇",
    "subtitle": "波西米亚",
    "fullName": "捷克布拉格与CK小镇 · 波西米亚",
    "tier": "gold",
    "category": "culture",
    "subTrack": "C1",
    "minDays": 8,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 15.5,
        "transportNote": "",
        "budgetCNY": 8500,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "圣诞集市",
          "activeMonths": [
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "中欧童话红顶老城高性价比，但体量相对紧凑",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G42",
    "domain": "travel",
    "title": "德国巴伐利亚",
    "subtitle": "新天鹅堡浪漫路",
    "fullName": "德国巴伐利亚 · 新天鹅堡浪漫路",
    "tier": "gold",
    "category": "culture",
    "subTrack": "C1",
    "minDays": 8,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 15.5,
        "transportNote": "",
        "budgetCNY": 22000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "啤酒节",
          "activeMonths": [
            9,
            10
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "童话城堡与啤酒节经典，但审美偏规整传统",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G43",
    "domain": "travel",
    "title": "奥地利维也纳与哈尔施塔特",
    "subtitle": "乐都",
    "fullName": "奥地利维也纳与哈尔施塔特 · 乐都",
    "tier": "gold",
    "category": "culture",
    "subTrack": "C1",
    "minDays": 8,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 15.5,
        "transportNote": "",
        "budgetCNY": 22000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "新年音乐会",
          "activeMonths": [
            1,
            12
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "帝国宫殿与湖镇精致，山水震撼度逊于瑞士",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G44",
    "domain": "travel",
    "title": "俄罗斯双城",
    "subtitle": "莫斯科与圣彼得堡",
    "fullName": "俄罗斯双城 · 莫斯科与圣彼得堡",
    "tier": "gold",
    "category": "culture",
    "subTrack": "C1",
    "minDays": 8,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 13.5,
        "transportNote": "",
        "budgetCNY": 8500,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "白夜季",
          "activeMonths": [
            6,
            7
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "冬宫红场恢宏，但跨境支付与出行略显折腾",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G45",
    "domain": "travel",
    "title": "葡萄牙里斯本与波尔图",
    "subtitle": "电车海岸",
    "fullName": "葡萄牙里斯本与波尔图 · 电车海岸",
    "tier": "gold",
    "category": "culture",
    "subTrack": "C2",
    "minDays": 8,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 17.5,
        "transportNote": "",
        "budgetCNY": 8500,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "瓷砖复古电车松弛便宜，但地标量级偏温和",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G46",
    "domain": "travel",
    "title": "荷兰阿姆斯特丹与羊角村",
    "subtitle": "郁金香",
    "fullName": "荷兰阿姆斯特丹与羊角村 · 郁金香",
    "tier": "gold",
    "category": "culture",
    "subTrack": "C2",
    "minDays": 8,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 15.5,
        "transportNote": "",
        "budgetCNY": 22000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "exclusive_only",
      "runes": [
        {
          "id": "rune_1",
          "label": "郁金香季",
          "activeMonths": [
            4,
            5
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "风车花海与名画迷人，非花季核心亮点偏薄",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G47",
    "domain": "travel",
    "title": "比利时布鲁日与根特",
    "subtitle": "中世纪运河",
    "fullName": "比利时布鲁日与根特 · 中世纪运河",
    "tier": "gold",
    "category": "culture",
    "subTrack": "C2",
    "minDays": 8,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 15.5,
        "transportNote": "",
        "budgetCNY": 22000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "中世纪古城保存完好，但多作西欧顺路拼游",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G48",
    "domain": "travel",
    "title": "古巴哈瓦那与特立尼达",
    "subtitle": "老爷车",
    "fullName": "古巴哈瓦那与特立尼达 · 老爷车",
    "tier": "gold",
    "category": "culture",
    "subTrack": "C2",
    "minDays": 9,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 26.0,
        "transportNote": "",
        "budgetCNY": 22000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "复古雪茄风情独特，但基建与网络体验欠佳",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G49",
    "domain": "travel",
    "title": "阿根廷布宜诺斯艾利斯",
    "subtitle": "探戈书店",
    "fullName": "阿根廷布宜诺斯艾利斯 · 探戈书店",
    "tier": "gold",
    "category": "culture",
    "subTrack": "C2",
    "minDays": 9,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 29.0,
        "transportNote": "",
        "budgetCNY": 22000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "南美巴黎探戈迷人，但单城专程飞行折损大",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G50",
    "domain": "travel",
    "title": "突尼斯迦太基与蓝白镇",
    "subtitle": "北非海湾",
    "fullName": "突尼斯迦太基与蓝白镇 · 北非海湾",
    "tier": "gold",
    "category": "culture",
    "subTrack": "C2",
    "minDays": 8,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 17.5,
        "transportNote": "",
        "budgetCNY": 8500,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "免签高性价比海漠兼修，辨识度逊于摩洛哥",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G51",
    "domain": "travel",
    "title": "意大利阿马尔菲与卡普里",
    "subtitle": "柠檬崖",
    "fullName": "意大利阿马尔菲与卡普里 · 柠檬崖",
    "tier": "gold",
    "category": "resort",
    "subTrack": "R1",
    "minDays": 8,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 17.0,
        "transportNote": "",
        "budgetCNY": 22000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "绝美南意悬崖海岸，但旺季极堵与圣岛撞型",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G52",
    "domain": "travel",
    "title": "意大利西西里岛",
    "subtitle": "巴洛克与火山海",
    "fullName": "意大利西西里岛 · 巴洛克与火山海",
    "tier": "gold",
    "category": "resort",
    "subTrack": "R1",
    "minDays": 9,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 17.5,
        "transportNote": "",
        "budgetCNY": 22000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "电影滤镜古镇海岛迷人，但动线分散偏慢热",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G53",
    "domain": "travel",
    "title": "西班牙马略卡岛",
    "subtitle": "地中海果冻海",
    "fullName": "西班牙马略卡岛 · 地中海果冻海",
    "tier": "gold",
    "category": "resort",
    "subTrack": "R1",
    "minDays": 8,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 17.0,
        "transportNote": "",
        "budgetCNY": 22000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "欧洲后花园海湾质感佳，对国人认知度偏低",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G54",
    "domain": "travel",
    "title": "斐济主岛与外岛",
    "subtitle": "南太免签蓝海",
    "fullName": "斐济主岛与外岛 · 南太免签蓝海",
    "tier": "gold",
    "category": "resort",
    "subTrack": "R1",
    "minDays": 8,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 14.5,
        "transportNote": "",
        "budgetCNY": 22000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "免签直连友好度高，但奢度与泻湖逊于大溪地",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G55",
    "domain": "travel",
    "title": "毛里求斯",
    "subtitle": "七色土与印度洋泻湖",
    "fullName": "毛里求斯 · 七色土与印度洋泻湖",
    "tier": "gold",
    "category": "resort",
    "subTrack": "R1",
    "minDays": 8,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 16.5,
        "transportNote": "",
        "budgetCNY": 22000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "免签海陆兼修酒店成熟，海水锋芒次于大溪地",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G56",
    "domain": "travel",
    "title": "塞舌尔三岛",
    "subtitle": "花岗岩海滩巨龟",
    "fullName": "塞舌尔三岛 · 花岗岩海滩巨龟",
    "tier": "gold",
    "category": "resort",
    "subTrack": "R1",
    "minDays": 8,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 16.5,
        "transportNote": "",
        "budgetCNY": 22000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "原始巨石海滩稀缺，但转机耗时且高价平替多",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G57",
    "domain": "travel",
    "title": "法国普罗旺斯与蔚蓝海岸",
    "subtitle": "薰衣草",
    "fullName": "法国普罗旺斯与蔚蓝海岸 · 薰衣草",
    "tier": "gold",
    "category": "resort",
    "subTrack": "R2",
    "minDays": 8,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 16.5,
        "transportNote": "",
        "budgetCNY": 22000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "exclusive_only",
      "runes": [
        {
          "id": "rune_1",
          "label": "薰衣草海",
          "activeMonths": [
            6,
            7
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "南法庄园浪漫，但花期极短且旺季高溢价",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G58",
    "domain": "travel",
    "title": "意大利托斯卡纳",
    "subtitle": "丝柏酒庄慢居",
    "fullName": "意大利托斯卡纳 · 丝柏酒庄慢居",
    "tier": "gold",
    "category": "resort",
    "subTrack": "R2",
    "minDays": 8,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 16.5,
        "transportNote": "",
        "budgetCNY": 22000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "绿麦",
          "activeMonths": [
            5,
            6
          ]
        },
        {
          "id": "rune_2",
          "label": "丰收",
          "activeMonths": [
            9,
            10
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "顶级田园庄园慢疗愈，但强依赖自驾偏慢热",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G59",
    "domain": "travel",
    "title": "匈牙利布达佩斯",
    "subtitle": "多瑙河百年温泉",
    "fullName": "匈牙利布达佩斯 · 多瑙河百年温泉",
    "tier": "gold",
    "category": "resort",
    "subTrack": "R2",
    "minDays": 8,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 14.5,
        "transportNote": "",
        "budgetCNY": 8500,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "宫殿夜景与温泉性价比高，对比西欧体量偏小",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G60",
    "domain": "travel",
    "title": "墨西哥坎昆与图卢姆",
    "subtitle": "加勒比全包",
    "fullName": "墨西哥坎昆与图卢姆 · 加勒比全包",
    "tier": "gold",
    "category": "resort",
    "subTrack": "R2",
    "minDays": 9,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 21.5,
        "transportNote": "",
        "budgetCNY": 22000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "顶配全包海岛与天坑潜水，从沪飞行折损大",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G61",
    "domain": "travel",
    "title": "美国加州一号公路",
    "subtitle": "洛杉矶旧金山",
    "fullName": "美国加州一号公路 · 洛杉矶旧金山",
    "tier": "gold",
    "category": "metropolis",
    "subTrack": "M1",
    "minDays": 10,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 15.5,
        "transportNote": "",
        "budgetCNY": 22000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "硅谷好莱坞与海岸公路经典，但街区质感参差",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G62",
    "domain": "travel",
    "title": "澳大利亚墨尔本",
    "subtitle": "咖啡街区大洋路",
    "fullName": "澳大利亚墨尔本 · 咖啡街区大洋路",
    "tier": "gold",
    "category": "metropolis",
    "subTrack": "M1",
    "minDays": 8,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 14.0,
        "transportNote": "",
        "budgetCNY": 22000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "文艺咖啡与十二门徒惬意，地标锋芒逊悉尼",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G63",
    "domain": "travel",
    "title": "加拿大温哥华与维多利亚",
    "subtitle": "山海城",
    "fullName": "加拿大温哥华与维多利亚 · 山海城",
    "tier": "gold",
    "category": "metropolis",
    "subTrack": "M1",
    "minDays": 8,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 14.5,
        "transportNote": "",
        "budgetCNY": 22000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "樱花大道",
          "activeMonths": [
            4
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "华人友好度极高的宜居都会，但观光冲击温和",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G64",
    "domain": "travel",
    "title": "西班牙马德里与托莱多",
    "subtitle": "普拉多馆",
    "fullName": "西班牙马德里与托莱多 · 普拉多馆",
    "tier": "gold",
    "category": "metropolis",
    "subTrack": "M1",
    "minDays": 8,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 16.5,
        "transportNote": "",
        "budgetCNY": 8500,
        "budgetBand": "B3"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "顶级馆藏与夜生活扎实，视觉奇观逊巴塞罗那",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G65",
    "domain": "travel",
    "title": "美国波士顿与华盛顿",
    "subtitle": "名校博物馆",
    "fullName": "美国波士顿与华盛顿 · 名校博物馆",
    "tier": "gold",
    "category": "metropolis",
    "subTrack": "M1",
    "minDays": 9,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 17.5,
        "transportNote": "",
        "budgetCNY": 22000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "常春藤与史密森尼馆群强，但受众偏学术深度",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G66",
    "domain": "travel",
    "title": "丹麦哥本哈根",
    "subtitle": "北欧设计与米其林",
    "fullName": "丹麦哥本哈根 · 北欧设计与米其林",
    "tier": "gold",
    "category": "metropolis",
    "subTrack": "M2",
    "minDays": 8,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 15.0,
        "transportNote": "",
        "budgetCNY": 22000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "北欧长夏",
          "activeMonths": [
            6,
            7,
            8
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "极简设计与新北欧餐饮标杆，受众偏设计垂直",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G67",
    "domain": "travel",
    "title": "瑞典斯德哥尔摩",
    "subtitle": "群岛诺奖艺廊",
    "fullName": "瑞典斯德哥尔摩 · 群岛诺奖艺廊",
    "tier": "gold",
    "category": "metropolis",
    "subTrack": "M2",
    "minDays": 8,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 15.0,
        "transportNote": "",
        "budgetCNY": 22000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "仲夏节群岛",
          "activeMonths": [
            6
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "十四岛水上设计都城清雅，北欧同赛道平替多",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G68",
    "domain": "travel",
    "title": "德国柏林",
    "subtitle": "冷战遗痕与先锋艺术",
    "fullName": "德国柏林 · 冷战遗痕与先锋艺术",
    "tier": "gold",
    "category": "metropolis",
    "subTrack": "M2",
    "minDays": 8,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 15.5,
        "transportNote": "",
        "budgetCNY": 22000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "博物馆岛与先锋文化鲜明，但城市美学偏硬朗",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G69",
    "domain": "travel",
    "title": "意大利米兰与科莫湖",
    "subtitle": "时尚设计周",
    "fullName": "意大利米兰与科莫湖 · 时尚设计周",
    "tier": "gold",
    "category": "metropolis",
    "subTrack": "M2",
    "minDays": 8,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 15.0,
        "transportNote": "",
        "budgetCNY": 22000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "rune_boost",
      "runes": [
        {
          "id": "rune_1",
          "label": "米兰设计周",
          "activeMonths": [
            4
          ]
        }
      ],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "时尚买手与大教堂精致，纵深逊于罗佛威主轴",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  },
  {
    "id": "G70",
    "domain": "travel",
    "title": "美国芝加哥",
    "subtitle": "现代建筑游船与爵士",
    "fullName": "美国芝加哥 · 现代建筑游船与爵士",
    "tier": "gold",
    "category": "metropolis",
    "subTrack": "M2",
    "minDays": 8,
    "resourceStars": 3,
    "isDefaultActive": false,
    "originMetrics": {
      "上海": {
        "travelHours": 17.5,
        "transportNote": "",
        "budgetCNY": 22000,
        "budgetBand": "B4"
      }
    },
    "seasonalWindow": {
      "mode": "none",
      "runes": [],
      "bestSeason": ""
    },
    "highlight": "",
    "softTags": [],
    "tier3Reason": "现代摩天建筑鼻祖极强，但整体知名度次纽约",
    "manualTierOverride": null,
    "verificationStatus": "unlit"
  }
];
