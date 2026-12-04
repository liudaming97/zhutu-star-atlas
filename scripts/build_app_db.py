# -*- coding: utf-8 -*-
"""从 data/destinations.json 自动编译离线可双击运行的 prototype/app/db.js"""
import json, os, re
from coords_map import get_coords
from copy_bank import FLAVOR_BANK
from tier_refinement import (
    DIAMOND_CARD_IDS, DEDUP_DROP_TO_KEEP, ART_INHERIT_MAP,
    CARD_PATCHES, NEW_SPLIT_GOLD_CARDS
)
from overseas_meta import OVERSEAS_META

def discover_asset_art():
    mapping = {}
    asset_dir = 'prototype/assets'
    if not os.path.isdir(asset_dir):
        return mapping
    for f in sorted(os.listdir(asset_dir)):
        if not f.endswith(('.webp', '.jpg')) or '_chroma_' in f or f.startswith(('map_region_', 'ui_btn_', 'craft_')):
            continue
        m = re.match(r'^([A-Z]+\d+)_.*\.(webp|jpg)$', f)
        if m:
            cid, ext = m.group(1), m.group(2)
            if cid not in mapping or ext == 'webp':
                mapping[cid] = f'../assets/{f}'
    return mapping

BENCH_OVERRIDES = {
    'S01': {
        'subtitle': '太湖石影与半窗锦鲤团扇',
        'art': '../assets/S01_suzhou.jpg',
        'flavorText': '粉墙黛瓦把江南折成花窗，团扇轻摇间，荷风已漫过半座姑苏。',
        'ritualTask': '清晨开园第一刻独步一座古典园林，听雨打芭蕉或看锦鲤游过石桥。',
        'styleCode': 'ST1'
    },
    'S02': {
        'subtitle': '三潭晨雾与荷畔青瓷茶烟',
        'art': '../assets/S02_hangzhou.jpg',
        'flavorText': '晨岚未散时湖面像一面青瓷盏，风一吹，满城荷香便浮上岸来。',
        'ritualTask': '避开白堤人潮，清晨沿杨公堤或茅家埠慢行，在湖畔喝一盏明前龙井。',
        'styleCode': 'ST1'
    },
    'S09': {
        'subtitle': '青瓷茶烟与万顷竹浪',
        'art': '../assets/moganshan_v2_bright.jpg',
        'flavorText': '竹影漫过石窗，一盏热茶凉透前，山风已把周六理平。',
        'ritualTask': '在无手机信号的竹林古道独行半小时；傍晚于露台听风，喝完一杯热茶不看屏幕。',
        'styleCode': 'ST1'
    },
    'S21': {
        'subtitle': '乌篷暖灯与石桥水巷蓝印',
        'art': '../assets/S21_wuzhen.jpg',
        'flavorText': '橹声划开暮色里的靛蓝水道，一盏油纸灯笼，替水乡守住慢时光。',
        'ritualTask': '傍晚坐一次摇橹船穿过石拱桥，夜深游人散尽后在临水木窗边听水声。',
        'styleCode': 'ST1'
    },
    'B03': {
        'subtitle': '朱红纸伞、枯山水与千年苔庭',
        'art': '../assets/B03_kyoto.jpg',
        'chromaArtMap': {'rune_2': '../assets/B03_kyoto_chroma_maple.jpg'},
        'flavorText': '苔藓记得每一次落雨，茶筅搅碎碧汤——千年的静谧只在一碗间。',
        'ritualTask': '清晨独坐一座寺院木廊看枯山水十分钟，去老铺喝一碗现点抹茶。',
        'styleCode': 'ST2'
    },
    'B04': {
        'subtitle': '江户暖帘与晴空铁塔',
        'art': '../assets/tokyo_v2_bright.jpg',
        'chromaArtMap': {'rune_1': '../assets/tokyo_v2_chroma_sakura.jpg'},
        'flavorText': '末班车驶过铁塔，巷口暖帘微晃——今夜只需一碗热汤。',
        'ritualTask': '深夜独坐一间不足十席的街头小馆吃一碗热食；黄昏入夜时俯瞰整座城次第亮灯。',
        'styleCode': 'ST2'
    },
    'B05': {
        'subtitle': '维港绯暮与叮叮电车茶香',
        'art': '../assets/B05_hongkong.jpg',
        'flavorText': '叮叮声切开霓虹与旧骑楼，一杯丝袜奶茶凉前，维港已灯火倾城。',
        'ritualTask': '坐双层叮叮车上层前排穿行港岛，日落时搭天星小轮横渡维港。',
        'styleCode': 'ST2'
    },
    'B06': {
        'subtitle': '金碧云海与峭壁迎客古松',
        'art': '../assets/B06_huangshan.jpg',
        'flavorText': '云海漫过绝壁，奇松在金光里舒展——方知古人青绿山水从非虚笔。',
        'ritualTask': '黎明前守候一次山巅日出云海，看阳光一寸寸镀亮花岗岩奇峰。',
        'styleCode': 'ST1'
    },
    'V01': {
        'subtitle': '丝路尽头的青金石神殿',
        'art': '../assets/dunhuang_v2_bright.jpg',
        'flavorText': '风沙埋了驼铃与王朝，唯有崖壁那抹青金石，千年未褪。',
        'ritualTask': '亲眼凝视至少一窟盛唐彩塑；鸣沙山日落时听风过沙脊，留一张无滤镜现场照。',
        'styleCode': 'ST3'
    },
    'V04': {
        'subtitle': '日光红墙、经幡与雪域圣湖',
        'art': '../assets/V04_lhasa.jpg',
        'flavorText': '经幡在稀薄蓝天里猎猎作响，日光倾泻在红白宫墙，尘念尽轻。',
        'ritualTask': '随人流沿八廓街顺时针慢走一圈，在甜茶馆坐半小时晒日光浴。',
        'styleCode': 'ST3'
    },
    'V06': {
        'subtitle': '蒂芙尼礁湖与赤足白沙慢板',
        'art': '../assets/V06_maldives.jpg',
        'flavorText': '赤足踩进温热白沙，看魔鬼鱼掠过玻璃海，把日程留给潮汐。',
        'ritualTask': '在水屋栈道看一场无遮挡海上日落，下潜与热带鱼群共游十分钟。',
        'styleCode': 'ST4'
    },
    'V22': {
        'subtitle': '纯白粉雪原野与鹤影暖灯',
        'flavorText': '粉雪落满松枝，列车驶过纯白原野——冬天的童话在这里具象。',
        'ritualTask': '大雪天泡一次露天温泉看雪花落肩，趁热吃一碗热腾腾的味增拉面。',
        'styleCode': 'ST5'
    },
    'G01': {
        'subtitle': '北大西洋尽头的玄武岩原稿',
        'art': '../assets/iceland_art.jpg',
        'flavorText': '黑沙、裂谷与未熄的冰原。站在极夜之下，借口皆失重。',
        'ritualTask': '在黑沙滩听一次北大西洋巨浪拍击玄武岩；荒原关灯静候夜空，记下第一行字。',
        'styleCode': 'ST6'
    },
    'G02': {
        'subtitle': '红厢冰川列车与雪峰翠谷',
        'art': '../assets/G02_switzerland.jpg',
        'flavorText': '红色车厢穿过石拱桥与雪峰，草坡牛铃清脆，时间慢如阿尔卑斯夏风。',
        'ritualTask': '乘一趟全景观景列车穿越雪山谷地，在高山草甸徒步一小时。',
        'styleCode': 'ST5'
    },
    'G05': {
        'subtitle': '奶蓝冰川湖畔的鲁冰花与雪山教堂',
        'art': '../assets/G05_nz_south.jpg',
        'flavorText': '鲁冰花漫过冰川湖岸，牧羊人石屋静候南十字星——南半球的夏天清澈见底。',
        'ritualTask': '在特卡波湖畔守候一次无光污染的南半球银河，绕湖岸石滩独步一小时。',
        'styleCode': 'ST5'
    },
    'G09': {
        'subtitle': '塞纳河畔藤椅与镀金铁塔暮色',
        'art': '../assets/G09_paris.jpg',
        'flavorText': '藤椅面向塞纳河的金色暮光，一杯浓缩咖啡，便足够挥霍整个下午。',
        'ritualTask': '在左岸露天咖啡馆发呆半小时，黄昏沿塞纳河石堤走到铁塔亮灯。',
        'styleCode': 'ST4'
    },
    'G16': {
        'subtitle': '钴蓝圆顶、绯红花瀑与爱琴海落日',
        'art': '../assets/G16_santorini.jpg',
        'flavorText': '九重葛攀过悬崖白墙，爱琴海的蓝把下午三点的日光酿得微醺。',
        'ritualTask': '避开主街人群，在悬崖露台伴着海风静看一次爱琴海沉入海平线。',
        'styleCode': 'ST4'
    }
}

LINK_LINES = [
    {'id': 'LN01', 'name': '江南双绝', 'title': '姑苏西子客', 'req': ['S01', 'S02']},
    {'id': 'LN02', 'name': '竹海逃逸者', 'title': '避世藏竹人', 'req': ['S09', 'S10', 'S12']},
    {'id': 'LN03', 'name': '东亚木构与霓虹', 'title': '折纸与灯火摆渡人', 'req': ['B03', 'B04', 'B05']},
    {'id': 'LN04', 'name': '中华奇峰录', 'title': '山水原型测绘者', 'req': ['B01', 'B06', 'B07']},
    {'id': 'LN05', 'name': '河西与丝路穹顶', 'title': '驼铃追光者', 'req': ['B02', 'V01', 'V24']},
    {'id': 'LN06', 'name': '雪域与圣湖', 'title': '缺氧观峰者', 'req': ['V04', 'V09', 'V25']},
    {'id': 'LN07', 'name': '北疆与大漠秋色', 'title': '荒原逐秋人', 'req': ['V03', 'V10', 'V16']},
    {'id': 'LN08', 'name': '失落文明石窟', 'title': '废墟铭文读者', 'req': ['V01', 'V05', 'V07']},
    {'id': 'LN09', 'name': '热带蔚蓝三境', 'title': '珊瑚礁栖居者', 'req': ['V06', 'V08', 'G17']},
    {'id': 'LN10', 'name': '阿尔卑斯与南半球冰峰', 'title': '冰川铁道旅人', 'req': ['G02', 'G05', 'G12']},
    {'id': 'LN11', 'name': '北极圈与地球尽头', 'title': '极夜校准师', 'req': ['G01', 'G10', 'G06']},
    {'id': 'LN12', 'name': '美洲文明与荒野', 'title': '新大陆纵贯者', 'req': ['G03', 'G08', 'G15']},
    {'id': 'LN13', 'name': '世界都会四重奏', 'title': '午夜天际线收藏家', 'req': ['B04', 'G09', 'G26', 'G27']},
    {'id': 'LN14', 'name': '时令双面镜', 'title': '四季显影师', 'type': 'dual_chroma', 'count': 3},
    {'id': 'LN15', 'name': '四阶圆满', 'title': '铸途行者', 'type': 'four_tiers'}
]

def infer_style(c):
    sub = c.get('subTrack', '')
    cat = c.get('category', '')
    title = c.get('title', '')
    if sub == 'N2': return 'ST6'
    if sub == 'R1': return 'ST4'
    if sub == 'R2' or (cat == 'culture' and c['tier'] == 'stone'): return 'ST1'
    if sub == 'C1': return 'ST3'
    if cat == 'metropolis' or any(k in title for k in ['京都','大阪','东京','奈良','北海道','冲绳','首尔','金泽','箱根','镰仓']): return 'ST2'
    return 'ST5'

def infer_fx(label):
    s = label or ''
    # 1. 极光与蓝眼泪
    if any(k in s for k in ['极光', '极夜', '蓝眼泪']):
        return 'aurora'
    # 2. 镜面星河（天空之镜/盐湖/暗夜观星）
    if any(k in s for k in ['天空之镜', '镜面', '盐湖', '暗夜', '观星', '星']):
        return 'mirror_star'
    # 3. 盛典天灯与节庆夜光
    if any(k in s for k in ['天灯', '亡灵节', '灯光', '圣诞', '戏剧', '狂欢', '英歌舞', '啤酒节', '音乐会', '新年', '春会', '设计周', '大集', '泼水', '雪灯']):
        return 'lantern'
    # 4. 极海浮冰与极昼（南极航季/冰山漂流/白夜）
    if any(k in s for k in ['南极', '冰山', '冰湖', '极昼', '白夜', '流冰', '冰原熊']):
        return 'polar_sea'
    # 5. 晴海粼光（海岛/晴海/潜浮/观鲸/开渔/暖海/暖冬避寒）
    if any(k in s for k in ['晴海', '海岛', '泻湖', '潜浮', '潜季', '出海', '开岛', '观鲸', '加勒比', '暖海', '蓝海', '开渔', '海岸', '海风', '大西洋', '赶海', '好浪', '避寒', '跳岛', '滩涂']):
        return 'sunlit_sea'
    # 6. 极境瑞雪（严格排除"无雪"/"暖冬"/"清冬"误判）
    if any(k in s for k in ['雪', '冰', '雾凇', '树冰', '越冬']) and not any(x in s for x in ['无雪', '暖冬', '清冬']):
        return 'snow'
    # 6.5 银杏优先归入灼金秋枫（避免因含"杏"误入落樱）
    if '银杏' in s:
        return 'maple'
    # 7. 落樱与繁花（排除桂雨/秋色，单独保留花海）
    if any(k in s for k in ['樱', '花', '杏', '桃', '梅', '油菜', '紫藤', '薰衣草', '杜鹃', '牡丹', '郁金香', '琼花']):
        return 'sakura'
    # 8. 烟雨微岚（晨雾/桂雨/巨瀑/大潮/灌水/春茶/雨林）
    if any(k in s for k in ['烟雨', '晨雾', '桂雨', '巨瀑', '碧瀑', '大潮', '灌水', '春茶', '江雾', '雨林', '候鸟']):
        return 'mist_rain'
    # 9. 灼金秋枫（仅归属真秋叶/红枫/银杏/胡杨/彩林/红杉/梧桐）
    if any(k in s for k in ['枫', '红叶', '银杏', '彩林', '胡杨', '落羽杉', '红杉', '火秋', '秋', '梧桐', '柿林', '丰收']):
        return 'maple'
    # 10. 夏夜流萤（萤火/避暑/绿谷/盛夏/竹海/牧夏/草甸）
    if any(k in s for k in ['萤', '避暑', '仲夏', '盛夏', '长夏', '初夏', '牧夏', '绿', '竹', '草甸', '牧场']):
        return 'firefly'
    # 11. 熔金日照（金山/沙漠/热气球/迁徙/丝路/徒步/高原/晴季/暖冬/舒适季）
    return 'gold_dust'

def infer_accent(fx):
    return {
        'sakura':      ('#f7a8c4', 'rgba(247,158,194,.66)'),
        'aurora':      ('#59f2c8', 'rgba(72,240,198,.72)'),
        'firefly':     ('#a8f070', 'rgba(148,240,108,.68)'),
        'snow':        ('#b8e6ff', 'rgba(148,220,255,.70)'),
        'polar_sea':   ('#7ee2ff', 'rgba(92,212,255,.72)'),
        'sunlit_sea':  ('#5be8e0', 'rgba(72,226,220,.70)'),
        'lantern':     ('#ffbe6b', 'rgba(255,168,72,.75)'),
        'gold_dust':   ('#ffe082', 'rgba(248,202,92,.72)'),
        'mirror_star': ('#b4c8ff', 'rgba(154,182,255,.72)'),
        'mist_rain':   ('#94dfd2', 'rgba(126,214,198,.65)'),
        'maple':       ('#ff9f5a', 'rgba(248,132,62,.70)')
    }.get(fx, ('#fce3a2', 'rgba(242,196,94,.65)'))

CHINA_FORCE_KEYS = (
    '哈尔滨', '长白山', '延吉', '三亚', '万宁', '涠洲岛', '澳门', '香港', '台北', '花莲',
    '垦丁', '台南', '漠河', '伊春', '海口', '陵水', '北海', '丹东', '大连', '威海', '青岛', '烟台'
)

def infer_region(lat, lng, title=''):
    if any(k in title for k in CHINA_FORCE_KEYS):
        return 'china'
    if any(k in title for k in ['大溪地','斐济','帕劳','关岛','塞班','库克','澳','新西兰','悉尼','墨尔本','塔斯马尼亚','大堡礁','乌鲁鲁','珀斯','霍巴特','奥克兰']):
        return 'oceania'
    if lat < -8 and (lng > 110 or lng < -130):
        return 'oceania'
    if lng < -25 or lng > 165:
        return 'americas'
    if -25 <= lng <= 44 and lat >= 35:
        return 'europe'
    if -25 <= lng <= 65 and lat < 35:
        return 'meafrica'
    if 124 <= lng <= 148 and 24 <= lat <= 46:
        return 'jpkr'
    if 68 <= lng <= 132 and lat < 21.5:
        return 'sea'
    return 'china'

EXPANSION_PACKS_META = [
    {
        'id': 'pack_russia', 'regionId': 'europe',
        'name': '俄罗斯与西伯利亚远征包', 'short': '俄西拓展包',
        'subtitle': '贝加尔蓝冰、摩尔曼斯克极光、勘察加火山与西伯利亚大铁路',
        'anchorLat': 60.5, 'anchorLng': 94.0
    },
    {
        'id': 'pack_centralasia', 'regionId': 'meafrica',
        'name': '中亚丝路与高加索包', 'short': '中亚拓展包',
        'subtitle': '天山伊塞克湖、帕米尔高原公路、巴库里海古城与高加索修道院',
        'anchorLat': 43.2, 'anchorLng': 65.5
    },
    {
        'id': 'pack_southasia', 'regionId': 'sea',
        'name': '印度与南亚秘境包', 'short': '南亚拓展包',
        'subtitle': '拉贾斯坦粉蓝城邦、恒河瓦拉纳西、拉达克雪域与不丹虎穴寺',
        'anchorLat': 22.5, 'anchorLng': 78.8
    },
    {
        'id': 'pack_northamerica', 'regionId': 'americas',
        'name': '北美极北与加拿大荒野包', 'short': '北美拓展包',
        'subtitle': '黄石地热、加拿大枫叶老城、丘吉尔北极熊苔原与阿拉斯加冰湾',
        'anchorLat': 55.5, 'anchorLng': -106.0
    },
    {
        'id': 'pack_southamerica', 'regionId': 'americas',
        'name': '南美安第斯与亚马逊包', 'short': '南美拓展包',
        'subtitle': '天空之镜乌尤尼、巴塔哥尼亚百内、加拉帕戈斯与亚马逊雨林',
        'anchorLat': -15.5, 'anchorLng': -61.5
    },
    {
        'id': 'pack_oceania', 'regionId': 'oceania',
        'name': '澳新与南太深游包', 'short': '澳新拓展包',
        'subtitle': '大堡礁珊瑚、塔斯马尼亚荒野与南太玻璃环礁',
        'anchorLat': -25.0, 'anchorLng': 142.0
    },
    {
        'id': 'pack_meafrica', 'regionId': 'meafrica',
        'name': '中东与非洲秘境包', 'short': '中非拓展包',
        'subtitle': '玫瑰古城佩特拉、卡帕多奇亚热气球与非洲红漠草原',
        'anchorLat': 10.0, 'anchorLng': 26.0
    },
    {
        'id': 'pack_europe', 'regionId': 'europe',
        'name': '欧洲山海典藏包', 'short': '欧洲拓展包',
        'subtitle': '多洛米蒂白云石峰、苏格兰高地与亚得里亚海红瓦古城',
        'anchorLat': 49.0, 'anchorLng': 15.0
    }
]

PACK_REGION_MAP = {p['id']: p['regionId'] for p in EXPANSION_PACKS_META}

def infer_3star_pack(cid, title, lat, lng, region_id):
    if any(k in title for k in ['俄','莫斯科','圣彼得堡','贝加尔','摩尔曼','西伯利亚']):
        return 'pack_russia'
    if any(k in title for k in ['哈萨克','阿拉木图','乌兹别克','吉尔吉斯','塔吉克','土库曼','亚美尼亚','阿塞拜疆']):
        return 'pack_centralasia'
    if any(k in title for k in ['印度','不丹','巴基斯坦','孟加拉']):
        return 'pack_southasia'
    if region_id == 'americas':
        return 'pack_southamerica' if lat < 12 else 'pack_northamerica'
    if region_id in ('oceania', 'meafrica', 'europe'):
        return f'pack_{region_id}'
    return None

EXTRA_EXPANSION_CARDS = [
    # 澳新与南太拓展包
    ('EO01','大堡礁与凯恩斯','珊瑚海玻璃礁与热带雨林缆车','gold','resort','R1',8,5,-16.92,145.77,11.5,18000,'B4','6–10月','旱季晴海',['热气球观日出','浮潜外堡礁'],'pack_oceania'),
    ('EO02','塔斯马尼亚','世界尽头的荒野步道与酒杯湾','gold','nature','N1',9,5,-42.88,147.32,14.5,20000,'B4','11–3月','南半球盛夏',['极光偶现','国家公园自驾'],'pack_oceania'),
    ('EO03','墨尔本与大洋路','十二门徒海蚀崖与巷弄手冲咖啡','gold','nature','N1',8,4,-38.66,143.10,11.0,16500,'B4','10–4月','晴朗海岸',['右舵自驾','复古有轨电车'],'pack_oceania'),
    ('EO04','悉尼港与蓝山','海港白帆歌剧院与蓝雾桉树谷','gold','metropolis','M1',7,4,-33.86,151.21,10.5,16000,'B4','9–11月','蓝花楹季',['港湾渡轮','蓝山徒步'],'pack_oceania'),
    ('EO05','乌鲁鲁红土中心','荒漠巨岩日落与南半球银河原野','gold','nature','N3',8,5,-25.34,131.03,15.0,22000,'B4','5–9月','红漠观星',['星空晚宴','内陆转机'],'pack_oceania'),
    ('EO06','斐济外岛','南太珊瑚环礁与慢拍海风吊床','gold','resort','R1',8,4,-17.71,177.45,13.5,19000,'B4','5–10月','旱季海风',['免签友好','跳岛出海'],'pack_oceania'),
    ('EO07','大溪地波拉波拉','火山泻湖水上屋与南太宝石海','gold','resort','R1',9,5,-16.50,-151.74,18.0,32000,'B4','5–10月','泻湖晴季',['蜜月天花板','鲨鱼鳐鱼共游'],'pack_oceania'),
    ('EO08','西澳粉红湖与珀斯','印度洋日落海岸与梦幻粉红盐湖','gold','nature','N1',8,4,-31.95,115.86,12.5,17500,'B4','9–11月','野花季',['小众西澳','罗特尼斯岛'],'pack_oceania'),
    # 中东与非洲拓展包
    ('EM01','约旦佩特拉与瓦迪拉姆','玫瑰岩壁古城与火星红沙星空营','gold','culture','C1',8,5,30.32,35.44,13.5,17000,'B4','3–5月 · 9–11月','红漠清秋',['夜访卡兹尼','死海漂浮'],'pack_meafrica'),
    ('EM02','土耳其卡帕多奇亚','格雷梅晨曦热气球与火山岩洞窟','gold','nature','N3',8,5,38.64,34.82,12.5,14500,'B3','4–6月 · 9–10月','热气球晴季',['洞窟露台','丝路西端'],'pack_meafrica'),
    ('EM03','纳米比亚红沙漠','苏丝斯黎红沙丘与死亡谷枯树','gold','nature','N3',10,5,-24.73,15.29,19.0,26000,'B4','5–9月','旱季暗夜',['沙海交响','顶级摄影'],'pack_meafrica'),
    ('EM04','坦桑尼亚塞伦盖蒂','东非大迁徙草原与乞力马扎罗','gold','nature','N1',10,5,-2.33,34.83,16.5,28000,'B4','7–9月','动物迁徙',['野奢帐篷','吉普游猎'],'pack_meafrica'),
    ('EM05','阿曼马斯喀特与峡湾','乳香古港、绿山峡谷与阿拉伯海','silver','culture','C1',7,4,23.58,58.40,11.5,14000,'B3','11–3月','暖冬旱季',['安全小众','峡湾木船'],'pack_meafrica'),
    ('EM06','塞舌尔群岛','花岗岩巨石白沙滩与印度洋秘境','gold','resort','R1',8,5,-4.67,55.49,14.0,24000,'B4','4–5月 · 10–11月','无风晴海',['免签直抵','巨龟海岛'],'pack_meafrica'),
    # 俄罗斯与西伯利亚远征包
    ('ER01','贝加尔湖蓝冰与奥利洪岛','西伯利亚蓝眸气泡冰与萨满岩日落','silver','nature','N2',6,5,53.20,107.35,7.5,9500,'B3','2–3月','蓝冰气泡',['冰面越野','俄式木屋'],'pack_russia'),
    ('ER02','摩尔曼斯克北极圈','不冻港极光猎寻与捷里别尔卡尽头','gold','nature','N2',8,5,68.97,33.08,13.5,14500,'B3','11–3月','极夜追光',['北冰洋秋千','极光高性价比'],'pack_russia'),
    ('ER03','堪察加火山半岛','环太平洋活火山群、棕熊河谷与黑沙海','gold','nature','N2',10,5,53.02,158.65,12.0,22000,'B4','7–9月','火山晴夏',['直升机观火山','远东荒野'],'pack_russia'),
    ('ER04','海参崴金角湾','远东百年前火车终点站与灯塔海风','bronze','metropolis','M2',4,4,43.11,131.88,5.5,4800,'B2','6–9月','海风晴夏',['帝王蟹','托卡内夫灯塔'],'pack_russia'),
    ('ER05','新西伯利亚与西伯利亚铁路','横跨欧亚森林的蒸汽铁道与鄂毕河雪原','gold','culture','C2',8,4,55.01,82.93,10.5,11500,'B3','6–9月 · 1–2月','林海铁道',['跨洲火车','俄式歌剧院'],'pack_russia'),
    ('ER06','喀山与伏尔加古城','克里姆林白墙蓝顶与鞑靼欧亚交汇','gold','culture','C1',8,4,55.79,49.12,12.5,12500,'B3','5–9月','伏尔加初夏',['双宗教古城','欧亚十字路口'],'pack_russia'),
    # 中亚丝路与高加索包
    ('EC01','吉尔吉斯伊塞克湖与天山','雪峰环抱高山咸海与游牧毡房夏牧场','silver','nature','N1',7,4,42.45,77.26,9.5,9800,'B3','6–9月','高山牧夏',['骑马入谷','丝路北道'],'pack_centralasia'),
    ('EC02','塔吉克帕米尔公路','世界屋脊边境河谷与瓦罕走廊星夜','gold','nature','N2',10,5,37.49,71.55,13.0,15000,'B4','6–9月','高原通车',['越野史诗','世界屋脊'],'pack_centralasia'),
    ('EC03','亚美尼亚埃里温与塞凡湖','玫瑰凝灰岩古城、悬崖古修道院与蓝湖','silver','culture','C1',7,4,40.18,44.51,12.0,11800,'B3','4–6月 · 9–10月','高加索暖秋',['免签直抵','亚拉腊雪峰'],'pack_centralasia'),
    ('EC04','阿塞拜疆巴库古城','里海微风、火焰塔与丝路老城石巷','silver','culture','C2',6,4,40.41,49.87,11.0,11200,'B3','4–6月 · 9–10月','里海晴风',['免签便捷','古今碰撞'],'pack_centralasia'),
    ('EC05','土库曼达瓦扎地狱之门','卡拉库姆荒漠半世纪不熄火坑与星海','gold','nature','N2',8,4,40.25,58.44,13.5,18000,'B4','4–5月 · 9–10月','沙漠清夜',['奇观地貌','中亚秘境'],'pack_centralasia'),
    # 印度与南亚秘境包
    ('EI01','印度拉贾斯坦粉蓝城邦','斋浦尔风之宫、蓝色焦特布尔与湖上白城','gold','culture','C1',9,5,26.24,73.02,11.5,11500,'B3','10–3月','旱季彩城',['宫殿古堡','色彩冲击'],'pack_southasia'),
    ('EI02','印度瓦拉纳西恒河','三千年不熄夜祭灯火与清晨薄雾木舟','silver','culture','C1',7,5,25.31,83.01,10.5,9500,'B3','11–2月','恒河清冬',['人文震撼','夜祭火光'],'pack_southasia'),
    ('EI03','拉达克列城与班公错','小西藏雪峰古寺与高原蓝湖越野','gold','nature','N1',9,5,34.15,77.58,13.0,13500,'B3','6–9月','高原开路',['喜马拉雅秘境','古寺山脊'],'pack_southasia'),
    ('EI04','印度喀拉拉回水','椰林迷宫船屋与香料海岸慢航','silver','resort','R2',7,4,9.49,76.33,10.5,10500,'B3','11–2月','清凉旱季',['传统米船','南印静谧'],'pack_southasia'),
    ('EI05','不丹帕罗与虎穴寺','悬崖云端古刹与喜马拉雅森林王国','silver','culture','C1',7,5,27.49,89.36,10.0,19500,'B4','3–5月 · 10–11月','杜鹃晴秋',['悬崖徒步','隐世山国'],'pack_southasia'),
    ('EI06','巴基斯坦罕萨河谷','喀喇昆仑七千米雪峰群与春季杏花谷','gold','nature','N1',9,5,36.32,74.65,12.5,12500,'B3','4月 · 10月','杏花金秋',['中巴公路','雪峰杏谷'],'pack_southasia'),
    # 北美极北与加拿大荒野包
    ('EA03','美国黄石与大提顿','大棱镜彩泉、间歇喷泉与雪峰牧场','gold','nature','N1',10,5,44.42,-110.58,16.0,22000,'B4','6–9月','无雪公路',['国家公园自驾','野生美洲野牛'],'pack_northamerica'),
    ('EA05','墨西哥瓦哈卡彩巷','山谷老城彩墙、梅斯卡尔酒香与亡灵节','gold','culture','C2',10,4,17.07,-96.72,19.5,18500,'B4','10–4月','旱季彩城',['手工织物','色彩人文'],'pack_northamerica'),
    ('EN01','加拿大魁北克老城与枫叶道','圣劳伦斯河法式石堡与秋日漫山赤枫','gold','culture','C1',9,5,46.81,-71.21,16.5,19500,'B4','9–10月','加东红枫',['北美唯一城墙古城','秋日史诗'],'pack_northamerica'),
    ('EN02','加拿大丘吉尔北极熊苔原','哈德逊湾极地苔原车与白鲸极光','gold','nature','N2',10,5,58.77,-94.17,20.0,32000,'B4','10–11月','冰原熊季',['苔原巨轮车','极地生态'],'pack_northamerica'),
    ('EN03','加拿大纽芬兰冰山海岸','北大西洋浮冰航道与彩色悬崖渔村','gold','nature','N2',10,4,47.56,-52.71,19.0,21500,'B4','5–7月','冰山漂流',['观鲸冰山','大西洋尽头'],'pack_northamerica'),
    # 南美安第斯与亚马逊包
    ('EA02','智利巴塔哥尼亚百内','花岗岩尖峰、蓝冰湖与世界尽头狂风','gold','nature','N2',12,5,-50.94,-73.40,26.0,30000,'B4','11–3月','南美盛夏',['徒步殿堂','蓝色冰壁'],'pack_southamerica'),
    ('EA04','玻利维亚乌尤尼','雨季天空之镜盐沼与星空倒影','gold','nature','N2',11,5,-20.13,-67.48,26.0,25000,'B4','1–3月','天空之镜',['镜面奇观','高原盐旅馆'],'pack_southamerica'),
    ('ES01','厄瓜多尔加拉帕戈斯','达尔文进化论孤岛与蓝脚鲣鸟海洋巨蜥','gold','nature','N1',12,5,-0.74,-90.31,24.5,34000,'B4','12–5月','暖海生态',['世界自然遗产','野生浮潜'],'pack_southamerica'),
    ('ES02','巴西玛瑙斯与亚马逊','黑白两河交汇、树冠步道与粉红河豚','gold','nature','N1',11,5,-3.12,-60.02,25.0,26500,'B4','6–10月','雨林旱季',['雨林生态屋','暗夜探险'],'pack_southamerica'),
    ('ES03','哥伦比亚卡塔赫纳','加勒比海明黄殖民拱廊与繁花木阳台','gold','culture','C2',10,4,10.39,-75.48,22.0,21000,'B4','12–4月','加勒比晴季',['马尔克斯魔幻古城','海风落日'],'pack_southamerica'),
    ('ES04','阿根廷乌斯怀亚','火地岛世界尽头灯塔与麦哲伦企鹅岛','gold','nature','N2',13,5,-54.80,-68.30,27.0,29500,'B4','11–3月','南极门户',['最南端邮局','火地岛小火车'],'pack_southamerica'),
    # 欧洲山海拓展包
    ('EE01','意大利多洛米蒂','白云石阿尔卑斯锯齿峰与木屋牧场','gold','nature','N1',9,5,46.54,11.85,14.0,19000,'B4','6–10月','高山徒步',['休斯高原','刀锋山日落'],'pack_europe'),
    ('EE02','捷克布拉格与CK小镇','伏尔塔瓦河红瓦尖塔与中世纪桥影','gold','culture','C1',8,4,50.08,14.43,12.5,15500,'B4','5–9月 · 12月','红瓦金秋',['查理大桥晨光','波西米亚'],'pack_europe'),
    ('EE03','葡萄牙里斯本与波尔图','鹅黄28路电车、蓝白瓷砖与大西洋崖','gold','culture','C1',9,5,38.72,-9.13,14.5,16500,'B4','4–6月 · 9–10月','暖阳大西洋',['海鲜波特酒','复古电车'],'pack_europe'),
    ('EE04','苏格兰高地与天空岛','苍茫苔原古堡、蒸汽火车与沧桑海岸','gold','nature','N1',9,5,57.41,-6.19,14.0,19500,'B4','5–9月','高地微风',['格伦芬南高架桥','威士忌酒厂'],'pack_europe'),
    ('EE05','克罗地亚杜布罗夫尼克','亚得里亚海古城墙与橙红海湾落日','gold','resort','R2',8,4,42.65,18.09,13.5,16500,'B4','5–6月 · 9–10月','蓝海晴夏',['君临城实景','海崖咖啡馆'],'pack_europe'),
    ('EE06','奥地利哈尔施塔特与维也纳','仙境湖畔木屋与金色大厅乐章','gold','culture','C1',8,4,47.56,13.64,12.5,17500,'B4','5–10月','湖光音乐',['阿尔卑斯盐湖','古典音乐会'],'pack_europe'),
]

def default_flavor(c):
    if c.get('id') in FLAVOR_BANK:
        return FLAVOR_BANK[c['id']]
    hl = (c.get('highlight') or c.get('subtitle') or '').split('（')[0].strip('。；;')
    if len(hl) > 20:
        hl = hl[:20]
    cat = c.get('category', 'nature')
    t = c['title']
    if cat == 'nature':
        return f'山风与天光替{t}留住{hl}——不必急着赶路，站定看一眼便够。'
    if cat == 'resort':
        return f'把日程表留给{t}的{hl}，水声与慢风会替你把疲惫摊平。'
    if cat == 'culture':
        return f'{t}把旧年烟云收进{hl}，推开那扇老门，时间便慢了下来。'
    return f'灯火与街巷撑起{t}的{hl}，走进去喝一杯，整座城的脉搏就近了。'

def default_ritual(c):
    cat = c.get('category', 'nature')
    m = {
        'nature': f'在{c["title"]}关掉手机通知半小时，静看一次日出或落日，拍一张无滤镜实景。',
        'resort': f'在{c["title"]}留出完整半日不赶景点，临水或窗畔喝完一杯热茶/当地饮品。',
        'culture': f'在{c["title"]}细看一处最打动你的老物件或古建细节，随手记下一句现场印象。',
        'metropolis': f'避开主干道，在{c["title"]}钻进一家本地小馆吃顿夜宵，感受整座城的呼吸。'
    }
    return m.get(cat, m['nature'])

def main():
    raw = json.load(open('data/destinations.json', encoding='utf-8'))
    auto_art = discover_asset_art()
    cards = []
    for c in raw['cards']:
        cid = c['id']
        ov = BENCH_OVERRIDES.get(cid, {})
        om = c['originMetrics']['上海']
        sw = c.get('seasonalWindow', {'mode': 'none', 'runes': [], 'bestSeason': ''})
        runes = []
        chroma_map = ov.get('chromaArtMap', {})
        for r in sw.get('runes', []):
            fx = infer_fx(r['label'])
            acc, glow = infer_accent(fx)
            ms = r.get('activeMonths', [])
            m_str = f'{ms[0]}–{ms[-1]}月' if len(ms) > 1 and ms[-1] > ms[0] else '·'.join(f'{x}月' for x in ms)
            runes.append({
                'id': r['id'],
                'label': r['label'],
                'activeMonths': ms,
                'monthsText': m_str,
                'fx': fx,
                'accent': acc,
                'glow': glow,
                'chromaArt': chroma_map.get(r['id'], None)
            })
        lat, lng = get_coords(cid, c['tier'], c['title'])
        region_id = infer_region(lat, lng, c['title'])
        # 8 大空白/远途区域原有的 3★ 备选层自动归入对应大区拓展包，开启拓展包即解锁
        pack_id = None
        if not c['isDefaultActive']:
            pack_id = infer_3star_pack(cid, c['title'], lat, lng, region_id)
        cards.append({
            'id': cid,
            'title': c['title'],
            'subtitle': ov.get('subtitle', c['subtitle']),
            'tier': c['tier'],
            'category': c['category'],
            'subTrack': c['subTrack'],
            'minDays': c['minDays'],
            'stars': c['resourceStars'],
            'isDefaultActive': c['isDefaultActive'],
            'regionId': region_id,
            'packId': pack_id,
            'lat': lat,
            'lng': lng,
            'travelHours': om['travelHours'],
            'transportNote': om.get('transportNote', ''),
            'budgetCNY': om['budgetCNY'],
            'budgetBand': om['budgetBand'],
            'seasonMode': sw.get('mode', 'none'),
            'bestSeason': sw.get('bestSeason') or (' / '.join(r['monthsText'] for r in runes) if runes else '四季皆宜'),
            'runes': runes,
            'highlight': c.get('highlight', ''),
            'softTags': c.get('softTags', []),
            'flavorText': ov.get('flavorText', default_flavor(c)),
            'ritualTask': ov.get('ritualTask', default_ritual(c)),
            'art': ov.get('art') or auto_art.get(cid),
            'styleCode': ov.get('styleCode', infer_style(c))
        })

    # 追加 8 大空白/远途拓展包精选高辨识度目的地（自动过滤已与母库合并去重的冗余项）
    for row in EXTRA_EXPANSION_CARDS:
        eid, title, sub, tier, cat, sub_track, min_d, stars, lat, lng, hrs, bud, band, best_s, rune_lbl, tags, pid = row
        if eid in DEDUP_DROP_TO_KEEP:
            continue
        fx = infer_fx(rune_lbl)
        acc, glow = infer_accent(fx)
        rid = PACK_REGION_MAP.get(pid, 'europe')
        c_tmp = {'id': eid, 'title': title, 'subtitle': sub, 'tier': tier, 'category': cat, 'subTrack': sub_track, 'highlight': sub}
        cards.append({
            'id': eid, 'title': title, 'subtitle': sub, 'tier': tier,
            'category': cat, 'subTrack': sub_track, 'minDays': min_d, 'stars': stars,
            'isDefaultActive': True, 'regionId': rid, 'packId': pid,
            'lat': lat, 'lng': lng, 'travelHours': hrs, 'transportNote': '上海直飞 / 一次中转',
            'budgetCNY': bud, 'budgetBand': band, 'seasonMode': 'chroma_bonus',
            'bestSeason': best_s,
            'runes': [{'id': 'rune_1', 'label': rune_lbl, 'activeMonths': [5,6,7,8,9] if '5' in best_s or '6' in best_s else [11,12,1,2,3], 'monthsText': best_s, 'fx': fx, 'accent': acc, 'glow': glow, 'chromaArt': None}],
            'highlight': sub, 'softTags': tags,
            'flavorText': default_flavor(c_tmp), 'ritualTask': default_ritual(c_tmp),
            'art': auto_art.get(eid), 'styleCode': infer_style(c_tmp)
        })

    # 追加由原黄金复合大区拆出的单枢纽新卡
    for row in NEW_SPLIT_GOLD_CARDS:
        eid, title, sub, tier, cat, sub_track, min_d, stars, lat, lng, hrs, bud, band, best_s, rune_lbl, tags, pid, art_p = row
        fx = infer_fx(rune_lbl)
        acc, glow = infer_accent(fx)
        rid = infer_region(lat, lng, title)
        c_tmp = {'id': eid, 'title': title, 'subtitle': sub, 'tier': tier, 'category': cat, 'subTrack': sub_track, 'highlight': sub}
        cards.append({
            'id': eid, 'title': title, 'subtitle': sub, 'tier': tier,
            'category': cat, 'subTrack': sub_track, 'minDays': min_d, 'stars': stars,
            'isDefaultActive': True, 'regionId': rid, 'packId': pid,
            'lat': lat, 'lng': lng, 'travelHours': hrs, 'transportNote': '飞+铁 / 单枢纽直抵',
            'budgetCNY': bud, 'budgetBand': band, 'seasonMode': 'rune_boost',
            'bestSeason': best_s,
            'runes': [{'id': 'rune_1', 'label': rune_lbl, 'activeMonths': [6,7,8,9] if '6' in best_s else [10,11,12,1,2,3], 'monthsText': best_s, 'fx': fx, 'accent': acc, 'glow': glow, 'chromaArt': None}],
            'highlight': sub, 'softTags': tags,
            'flavorText': default_flavor(c_tmp), 'ritualTask': default_ritual(c_tmp),
            'art': auto_art.get(eid) or art_p, 'styleCode': infer_style(c_tmp)
        })

    # 统一应用黄金拆解收敛补丁、原画继承、钻石卡升级与海外当地语言/枢纽元数据
    for card in cards:
        cid = card['id']
        if card.get('art') and card['art'].endswith('.jpg'):
            webp_candidate = card['art'][:-4] + '.webp'
            if os.path.isfile(os.path.join('prototype/app', webp_candidate)):
                card['art'] = webp_candidate
        for r in card.get('runes', []):
            if r.get('chromaArt') and r['chromaArt'].endswith('.jpg'):
                wc = r['chromaArt'][:-4] + '.webp'
                if os.path.isfile(os.path.join('prototype/app', wc)):
                    r['chromaArt'] = wc
        if cid in ART_INHERIT_MAP and not card.get('art'):
            card['art'] = ART_INHERIT_MAP[cid]
        if cid in CARD_PATCHES:
            patch = CARD_PATCHES[cid]
            for k, v in patch.items():
                card[k] = v
        if cid in DIAMOND_CARD_IDS:
            card['tier'] = 'diamond'
            card['isDefaultActive'] = True
            card['packId'] = None
        if cid in OVERSEAS_META:
            loc, gw, rad = OVERSEAS_META[cid]
            card['localName'] = loc
            card['gateway'] = gw
            card['geoRadiusDeg'] = rad
        else:
            card['localName'] = ''
            card['gateway'] = ''
            card['geoRadiusDeg'] = 1.5 if card['tier'] in ('stone', 'bronze') else 2.5

    packs_out = []
    for pm in EXPANSION_PACKS_META:
        pcards = [x for x in cards if x.get('packId') == pm['id']]
        packs_out.append({
            **pm,
            'count': len(pcards),
            'previewTitles': [x['title'] for x in sorted(pcards, key=lambda a: -a['stars'])[:8]]
        })

    os.makedirs('prototype/app', exist_ok=True)
    out = {
        'version': 'v1.2',
        'summary': raw.get('summary', {}),
        'stamps': ['独行', '同游', '微雨', '放晴', '微醺', '徒步', '误机插曲', '还会再来'],
        'linkLines': LINK_LINES,
        'dedupMap': DEDUP_DROP_TO_KEEP,
        'packs': packs_out,
        'cards': cards
    }
    js_path = 'prototype/app/db.js'
    with open(js_path, 'w', encoding='utf-8') as f:
        f.write('window.ATLAS_DB = ')
        json.dump(out, f, ensure_ascii=False, separators=(',', ':'))
        f.write(';\n')
    print(f'Generated {js_path}: {len(cards)} cards, {os.path.getsize(js_path)} bytes')

if __name__ == '__main__':
    main()
