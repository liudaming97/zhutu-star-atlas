#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
《铸途星图》静态常规地点池构建与多源 GIS 精校脚本
覆盖范围：147 张主力活跃卡（isDefaultActive=True）+ 钻石卡（tier='diamond'）
流程：
1. 调用线上 /api/ai-plan (mode=place_deck) 为每张卡生成 8-10 个高频代表地点（覆盖 5 大类）
2. 本地多源真实 GIS 精校（AMAP_KEY 可选高德 + zh/en Wikipedia GeoSearch + Photon + Nominatim 择优打分）
3. 严控 Haversine 真实公里半径防跑偏、剔除市中心偷懒/重叠点、规范 5 大类标签
4. 支持断点续传缓存 scripts/place_pools_cache.json，并输出精简静态资产 prototype/app/place-pools.js
"""

import argparse
import concurrent.futures
import json
import math
import os
import re
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
DB_JS = ROOT / 'prototype' / 'app' / 'db.js'
CACHE_FILE = ROOT / 'scripts' / 'place_pools_cache.json'
OUT_JS = ROOT / 'prototype' / 'app' / 'place-pools.js'
API_ENDPOINT = os.environ.get('ZHUTU_API_URL', 'https://zhutu-star-atlas.pages.dev/api/ai-plan')
AMAP_KEY = os.environ.get('AMAP_KEY', '').strip()

VALID_CATS = {'观光参观', '美食饮品', '运动户外', '购物娱乐', '休闲放松'}
NOISE_RE = re.compile(r'停车场|洗手间|卫生间|公厕|售票处|公交站|地铁口|出入口|入口|出口|ATM|加油站|Parking|Toilet|Bus Stop', re.I)


def haversine_km(lat1, lng1, lat2, lng2):
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp = math.radians(lat2 - lat1)
    dl = math.radians(lng2 - lng1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.atan2(math.sqrt(a), math.sqrt(1 - a))


def norm_text(s):
    return re.sub(r'[\s\-_·,，。()（）【】\'"`]+', '', str(s or '').lower())


def score_candidate(target_name, cand_name, dist_km, max_km, city_names=()):
    a = norm_text(target_name)
    b = norm_text(cand_name)
    if not a or not b:
        return 0, 0
    # 严防匹配到纯城市/国家泛词条（如搜某餐厅却返回“京都市”/“苏州市”）
    norm_cities = {norm_text(c) for c in city_names if c}
    if b in norm_cities and a not in norm_cities:
        return 0, 0
    name_score = 0
    if a == b:
        name_score = 60
    elif a in b or b in a:
        # 防止超短 1 字误包含
        shorter = min(len(a), len(b))
        name_score = 38 if shorter >= 2 else 0
    else:
        tokens = [t for t in re.split(r'[\s,·\-/]+', str(target_name or '').lower()) if len(t) >= 2]
        if len(tokens) >= 2:
            hit = sum(1 for t in tokens if norm_text(t) in b)
            ratio = hit / len(tokens)
            if ratio >= 0.5:
                name_score = round(ratio * 34)
        else:
            # 中文连续二元组重叠率（避免单字巧合）
            if len(a) >= 2:
                bigrams = [a[i:i+2] for i in range(len(a) - 1)]
                bg_hit = sum(1 for bg in bigrams if bg in b)
                if bg_hit > 0 and (bg_hit / len(bigrams)) >= 0.4:
                    name_score = round((bg_hit / len(bigrams)) * 36)
    if NOISE_RE.search(str(cand_name or '')):
        name_score -= 28
    dist_score = max(0, round((1 - min(dist_km, max_km) / max_km) * 18)) if max_km > 0 else 0
    return name_score, name_score + dist_score


def http_json(url, data=None, headers=None, timeout=20, retries=2):
    hdrs = {'User-Agent': 'ZhutuStarAtlasPoolBuilder/1.1 (https://zhutu-star-atlas.pages.dev)'}
    if headers:
        hdrs.update(headers)
    body = None
    if data is not None:
        body = json.dumps(data, ensure_ascii=False).encode('utf-8')
        hdrs['Content-Type'] = 'application/json'
    for att in range(retries + 1):
        try:
            req = urllib.request.Request(url, data=body, headers=hdrs, method='POST' if body is not None else 'GET')
            with urllib.request.urlopen(req, timeout=timeout) as resp:
                return json.loads(resp.read().decode('utf-8', errors='replace'))
        except urllib.error.HTTPError as e:
            if e.code in (429, 503, 502) and att < retries:
                time.sleep(1.5 * (att + 1))
                continue
            raise
        except Exception:
            if att < retries:
                time.sleep(0.8 * (att + 1))
                continue
            raise


def norm_cat(raw_cat, name='', area=''):
    s = str(raw_cat or '').strip()
    if s in VALID_CATS:
        return s
    txt = f'{s} {name} {area}'
    if re.search(r'休闲|按摩|SPA|温泉|私汤|泡汤|足浴|汗蒸|疗愈|躺平', txt, re.I):
        return '休闲放松'
    if re.search(r'运动|户外|网球|滑雪|潜水|浮潜|冲浪|骑行|攀岩|高尔夫|徒步|步道|登山|漂流|露营|跳岛|出海|球场', txt, re.I):
        return '运动户外'
    if re.search(r'购物|娱乐|百货|商圈|商场|买手店|奥莱|免税|市集|书店|乐园|剧场|剧院|Livehouse|演艺|Mall|Outlet', txt, re.I):
        return '购物娱乐'
    if re.search(r'美食|餐厅|夜市|早市|小吃|拉面|烤肉|火锅|海鲜|老字号|菜馆|早茶|咖啡|茶馆|茶室|酒吧|甜品|Market|Cafe|Bar|Food', txt, re.I):
        return '美食饮品'
    return '观光参观'


def get_max_km(card, is_remote=False):
    r = float(card.get('geoRadiusDeg') or 1.5)
    base = 95.0 if r <= 1.5 else max(110.0, min(720.0, r * 108.0))
    return min(820.0, base * 1.45) if is_remote else base


def check_coord(lat, lng, card, is_remote=False):
    try:
        lat, lng = float(lat), float(lng)
    except (TypeError, ValueError):
        return False, 1e9, 0.0
    if not (math.isfinite(lat) and math.isfinite(lng)):
        return False, 1e9, 0.0
    if abs(lat) < 0.001 and abs(lng) < 0.001:
        return False, 1e9, 0.0
    if abs(lat) > 85 or abs(lng) > 180:
        return False, 1e9, 0.0
    max_km = get_max_km(card, is_remote)
    km = haversine_km(lat, lng, float(card['lat']), float(card['lng']))
    return km <= max_km, km, max_km


def extract_cn_city(title):
    t = re.split(r'[、与和·\-/ ]', str(title or ''))[0].strip()
    m = re.match(r'^(上海|北京|天津|重庆|广州|深圳|成都|杭州|苏州|南京|宁波|嘉兴|湖州|绍兴|台州|舟山|盐城|无锡|常州|扬州|镇江|南通|泰州|徐州|宣城|金华|温州|丽水|衢州|黄山|安庆|池州|芜湖|合肥|厦门|福州|泉州|漳州|青岛|烟台|威海|济南|大连|沈阳|哈尔滨|长春|延吉|长沙|武汉|郑州|洛阳|西安|敦煌|张掖|兰州|西宁|银川|拉萨|林芝|昆明|大理|丽江|香格里拉|腾冲|西双版纳|贵阳|桂林|北海|三亚|万宁|海口|珠海|汕头|潮州|香港|澳门|台北|台南|高雄|花莲)', t)
    if m:
        return m.group(1)
    return re.sub(r'(黄海湿地|古城|古镇|景区|环线|海岛|雪山|草原|湿地|湖|山)$', '', t).strip() or t


def lookup_amap(name, card, is_remote=False):
    if not AMAP_KEY:
        return None
    city = extract_cn_city(card['title'])
    for kw, limit_city in [(name, True), (f'{city} {name}', False)]:
        try:
            q = urllib.parse.urlencode({
                'key': AMAP_KEY,
                'keywords': kw,
                'offset': 8,
                'extensions': 'base',
                'city': city,
                **({'citylimit': 'true'} if limit_city else {})
            })
            j = http_json(f'https://restapi.amap.com/v3/place/text?{q}', timeout=4)
            pois = j.get('pois') if j.get('status') == '1' else []
            best = None
            for p in pois or []:
                loc = str(p.get('location') or '')
                if ',' not in loc:
                    continue
                lng_s, lat_s = loc.split(',', 1)
                ok, km, max_km = check_coord(lat_s, lng_s, card, is_remote)
                if not ok:
                    continue
                n_sc, tot_sc = score_candidate(name, p.get('name', ''), km, max_km, (city, card['title']))
                if n_sc >= 20 and (not best or tot_sc > best[0]):
                    best = (tot_sc, float(lat_s), float(lng_s))
            if best:
                return {'lat': round(best[1], 5), 'lng': round(best[2], 5), 'coordSys': 'gcj02', 'geoSrc': 'amap'}
        except Exception:
            pass
    return None


def lookup_wiki(query, target_name, lang, card, is_remote=False):
    try:
        q = urllib.parse.urlencode({
            'action': 'query',
            'generator': 'search',
            'gsrsearch': query,
            'gsrlimit': 5,
            'prop': 'coordinates',
            'format': 'json'
        })
        j = http_json(f'https://{lang}.wikipedia.org/w/api.php?{q}', timeout=3.5, retries=0)
        pages = ((j.get('query') or {}).get('pages') or {}).values()
        best = None
        for p in pages:
            coords = p.get('coordinates') or []
            if not coords:
                continue
            lat, lng = coords[0].get('lat'), coords[0].get('lon')
            ok, km, max_km = check_coord(lat, lng, card, is_remote)
            if not ok:
                continue
            city_block = (card['title'], f"{card['title']}市", extract_cn_city(card['title']), f"{extract_cn_city(card['title'])}市", str(card.get('localName') or '').split(',')[0].strip())
            n_sc, tot_sc = score_candidate(target_name, p.get('title', ''), km, max_km, city_block)
            if n_sc >= 22 and (not best or tot_sc > best[0]):
                best = (tot_sc, float(lat), float(lng))
        if best:
            return {'lat': round(best[1], 5), 'lng': round(best[2], 5), 'coordSys': 'wgs84', 'geoSrc': 'wiki'}
    except Exception:
        pass
    return None


def lookup_osm(query, target_name, card, is_remote=False, use_nominatim=True):
    cands = []
    c_lat, c_lng = float(card['lat']), float(card['lng'])
    is_ov = card.get('regionId') != 'china'
    city_block = (card['title'], f"{card['title']}市", extract_cn_city(card['title']), f"{extract_cn_city(card['title'])}市", str(card.get('localName') or '').split(',')[0].strip())
    # 1. Photon
    try:
        q = urllib.parse.urlencode({'q': query, 'lat': f'{c_lat:.3f}', 'lon': f'{c_lng:.3f}', 'limit': 6})
        j = http_json(f'https://photon.komoot.io/api/?{q}', timeout=3.5, retries=0)
        for f in (j.get('features') or []):
            co = (f.get('geometry') or {}).get('coordinates') or []
            if len(co) < 2:
                continue
            ok, km, max_km = check_coord(co[1], co[0], card, is_remote)
            if not ok:
                continue
            props = f.get('properties') or {}
            nm = props.get('name') or props.get('street') or ''
            n_sc, tot_sc = score_candidate(target_name, nm, km, max_km, city_block)
            if n_sc >= 20:
                cands.append((tot_sc, float(co[1]), float(co[0])))
    except Exception:
        pass

    if cands:
        cands.sort(key=lambda x: x[0], reverse=True)
        return {'lat': round(cands[0][1], 5), 'lng': round(cands[0][2], 5), 'coordSys': 'wgs84', 'geoSrc': 'osm'}

    if not use_nominatim:
        return None

    # 2. Nominatim (bounded=1)
    try:
        max_km = get_max_km(card, is_remote)
        vb_deg = max(0.7, min(6.5, max_km / 92.0))
        vb = f'{c_lng - vb_deg:.3f},{c_lat + vb_deg:.3f},{c_lng + vb_deg:.3f},{c_lat - vb_deg:.3f}'
        q = urllib.parse.urlencode({'format': 'json', 'limit': 5, 'bounded': 1, 'viewbox': vb, 'q': query})
        arr = http_json(
            f'https://nominatim.openstreetmap.org/search?{q}',
            headers={'Accept-Language': 'en,*' if is_ov else 'zh-CN,zh,en'},
            timeout=4.0,
            retries=0
        )
        for it in (arr if isinstance(arr, list) else []):
            ok, km, mk = check_coord(it.get('lat'), it.get('lon'), card, is_remote)
            if not ok:
                continue
            nm = it.get('name') or str(it.get('display_name') or '').split(',')[0]
            n_sc, tot_sc = score_candidate(target_name, nm, km, mk, city_block)
            if n_sc >= 20:
                cands.append((tot_sc, float(it['lat']), float(it['lon'])))
    except Exception:
        pass

    if not cands:
        return None
    cands.sort(key=lambda x: x[0], reverse=True)
    return {'lat': round(cands[0][1], 5), 'lng': round(cands[0][2], 5), 'coordSys': 'wgs84', 'geoSrc': 'osm'}


def verify_single_place(p, card):
    is_ov = card.get('regionId') != 'china'
    nm = str(p.get('name') or '').strip()
    loc = str(p.get('localName') or '').strip()
    mq = str(p.get('mapQuery') or '').strip()
    is_rem = bool(p.get('isRemote'))
    city_hint = extract_cn_city(card['title'])
    country_hint = str(card.get('localName') or '').split(',')[-1].strip() if card.get('localName') else ''

    hit = None
    if not is_ov:
        hit = lookup_amap(nm, card, is_rem)
        if not hit:
            hit = lookup_wiki(f'{city_hint} {nm}', nm, 'zh', card, is_rem)
        if not hit:
            hit = lookup_osm(f'{city_hint} {nm}', nm, card, is_rem)
    else:
        core_q = loc or (mq if not re.search(r'[\u4e00-\u9fa5]', mq) else '') or nm
        base_q = f'{core_q}, {country_hint}' if (country_hint and country_hint.lower() not in core_q.lower()) else core_q
        short_t = core_q.split(',')[0].strip()
        hit = lookup_osm(base_q, short_t, card, is_rem)
        if not hit:
            hit = lookup_wiki(base_q, short_t, 'en', card, is_rem)
        if not hit and short_t != core_q:
            hit = lookup_wiki(short_t, short_t, 'en', card, is_rem)

    if hit:
        return hit

    # 降级：仅保留合理范围内且非市中心偷懒点的 AI 估算坐标
    ai_lat, ai_lng = p.get('lat'), p.get('lng')
    ok, km, max_km = check_coord(ai_lat, ai_lng, card, is_rem)
    too_close_center = km < 0.15 and (nm not in str(card['title']))
    r_deg = float(card.get('geoRadiusDeg') or 1.5)
    ai_cap = max_km if r_deg >= 2.2 else min(max_km, 150.0 if is_rem else 85.0)
    if ok and not too_close_center and km <= ai_cap:
        return {'lat': round(float(ai_lat), 5), 'lng': round(float(ai_lng), 5), 'coordSys': 'wgs84', 'geoSrc': 'ai_approx'}
    return None


def fetch_card_pool(card):
    is_ov = card.get('regionId') != 'china'
    payload = {
        'mode': 'place_deck',
        'destination': card['title'],
        'localDest': card.get('localName') or '',
        'gateway': card.get('gateway') or '',
        'isOverseas': is_ov,
        'centerLat': card['lat'],
        'centerLng': card['lng'],
        'geoRadiusDeg': card.get('geoRadiusDeg') or 1.5,
        'userNote': f"常规必去高频精选池（覆盖5大类：观光参观、美食饮品、运动户外、购物娱乐、休闲放松；卡面特色：{card.get('subtitle') or ''} {card.get('highlight') or ''}）",
        'companions': '通用 2人',
        'existingNames': []
    }
    raw_places = []
    for attempt in range(3):
        try:
            res = http_json(API_ENDPOINT, data=payload, timeout=45)
            if res.get('ok') and isinstance(res.get('places'), list) and res['places']:
                raw_places = res['places']
                break
        except Exception as e:
            if attempt == 2:
                return None, str(e)
            time.sleep(1.5 * (attempt + 1))

    if not raw_places:
        return None, 'empty_places'

    valid_raw = []
    seen_names = set()
    for p in raw_places:
        if not isinstance(p, dict):
            continue
        nm = str(p.get('name') or '').strip()
        if not nm or nm in seen_names:
            continue
        seen_names.add(nm)
        valid_raw.append(p)

    def resolve_one(p):
        geo = None
        if p.get('geoSrc') in ('amap', 'wiki', 'osm') and p.get('lat') is not None and p.get('lng') is not None:
            ok, _, _ = check_coord(p['lat'], p['lng'], card, bool(p.get('isRemote')))
            if ok:
                geo = {
                    'lat': round(float(p['lat']), 5),
                    'lng': round(float(p['lng']), 5),
                    'coordSys': 'gcj02' if p.get('coordSys') == 'gcj02' else 'wgs84',
                    'geoSrc': p['geoSrc']
                }
        if not geo:
            geo = verify_single_place(p, card)
        return p, geo

    with concurrent.futures.ThreadPoolExecutor(max_workers=min(3, max(1, len(valid_raw)))) as sub_ex:
        resolved_pairs = list(sub_ex.map(resolve_one, valid_raw))

    cleaned = []
    used_coords = []
    for p, geo in resolved_pairs:
        if not geo:
            continue
        nm = str(p.get('name') or '').strip()
        loc = str(p.get('localName') or '').strip() if is_ov else ''
        # 防重复重叠点（同一卡片内两点间距 < 60米视为重叠噪音，跳过 ai_approx 重叠）
        dup_coord = any(haversine_km(geo['lat'], geo['lng'], u[0], u[1]) < 0.06 for u in used_coords)
        if dup_coord and geo['geoSrc'] == 'ai_approx':
            continue
        used_coords.append((geo['lat'], geo['lng']))

        cat = norm_cat(p.get('cat'), nm, p.get('area', ''))
        stamina = p.get('stamina')
        try:
            stamina = max(1, min(6, int(stamina)))
        except Exception:
            stamina = 3
        is_rem = bool(p.get('isRemote')) or stamina >= 5

        entry = {
            'name': nm[:16],
            'area': str(p.get('area') or '').strip()[:18],
            'cat': cat,
            'lat': geo['lat'],
            'lng': geo['lng'],
            'coordSys': geo['coordSys'],
            'geoSrc': geo['geoSrc'],
            'duration': str(p.get('duration') or '2小时').strip()[:10],
            'stamina': stamina
        }
        if loc:
            entry['localName'] = loc[:60]
        if is_rem:
            entry['isRemote'] = True
            rt = str(p.get('remoteTip') or '').strip()[:26]
            if rt:
                entry['remoteTip'] = rt
        bt = str(p.get('bookTip') or '').strip()[:12]
        if bt and bt != '免预约':
            entry['bookTip'] = bt
        cleaned.append(entry)

    # 优先保留真实 GIS 命中点排在前面
    cleaned.sort(key=lambda x: (0 if x['geoSrc'] in ('amap', 'wiki', 'osm') else 1))
    return cleaned, None


def load_target_cards(limit_ids=None):
    txt = DB_JS.read_text(encoding='utf-8')
    db = json.loads(txt.split('=', 1)[1].strip().rstrip(';'))
    cards = [c for c in db['cards'] if c.get('isDefaultActive') or c.get('tier') == 'diamond']
    if limit_ids:
        id_set = set(limit_ids)
        cards = [c for c in cards if c['id'] in id_set]
    return cards


def write_output_js(cache_data):
    out = {}
    for cid in sorted(cache_data.keys()):
        arr = cache_data[cid]
        if isinstance(arr, list) and arr:
            out[cid] = arr
    header = '/* 《铸途星图》主力活跃卡 + 钻石卡预置常规地点池（多源 GIS 精校 · 自动生成） */\n'
    body = 'window.ATLAS_PLACE_POOLS = ' + json.dumps(out, ensure_ascii=False, separators=(',', ':')) + ';\n'
    OUT_JS.write_text(header + body, encoding='utf-8')
    total_pts = sum(len(v) for v in out.values())
    gis_pts = sum(1 for v in out.values() for x in v if x.get('geoSrc') in ('amap', 'wiki', 'osm'))
    print(f'WROTE {OUT_JS.name}: {len(out)} cards, {total_pts} places, GIS verified: {gis_pts}/{total_pts} ({gis_pts*100/max(1,total_pts):.1f}%), size={OUT_JS.stat().st_size/1024:.1f} KB')


def regeo_cached_pools(cards, cache, workers=4):
    card_map = {c['id']: c for c in cards}
    jobs = []
    for cid, arr in cache.items():
        card = card_map.get(cid)
        if not card or not isinstance(arr, list):
            continue
        for idx, p in enumerate(arr):
            if not isinstance(p, dict):
                continue
            # 若配了高德 Key 则重刷所有国内非 amap 点；否则仅重刷尚未被真实 GIS 命中的 ai_approx 点
            is_ov = card.get('regionId') != 'china'
            need = (not is_ov and AMAP_KEY and p.get('geoSrc') != 'amap') or (p.get('geoSrc') not in ('amap', 'wiki', 'osm'))
            if need:
                jobs.append((cid, idx, p, card))
    print(f'Re-geocoding {len(jobs)} unverified places across {len(cache)} cards (workers={workers}, amap={bool(AMAP_KEY)})...', flush=True)
    upgraded = 0

    def run_one(job):
        cid, idx, p, card = job
        is_ov = card.get('regionId') != 'china'
        nm = str(p.get('name') or '').strip()
        loc = str(p.get('localName') or '').strip()
        is_rem = bool(p.get('isRemote'))
        city_hint = extract_cn_city(card['title'])
        country_hint = str(card.get('localName') or '').split(',')[-1].strip() if card.get('localName') else ''
        hit = None
        if not is_ov:
            hit = lookup_amap(nm, card, is_rem)
            if not hit:
                hit = lookup_wiki(f'{city_hint} {nm}', nm, 'zh', card, is_rem)
            if not hit:
                hit = lookup_wiki(nm, nm, 'zh', card, is_rem)
            if not hit:
                hit = lookup_osm(f'{city_hint} {nm}', nm, card, is_rem, use_nominatim=False)
        else:
            core_q = loc or nm
            short_t = core_q.split(',')[0].strip()
            base_q = f'{core_q}, {country_hint}' if (country_hint and country_hint.lower() not in core_q.lower()) else core_q
            hit = lookup_wiki(short_t, short_t, 'en', card, is_rem)
            if not hit and base_q != short_t:
                hit = lookup_wiki(base_q, short_t, 'en', card, is_rem)
            if not hit:
                hit = lookup_osm(base_q, short_t, card, is_rem, use_nominatim=False)
        return cid, idx, hit

    done = 0
    with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as ex:
        for cid, idx, hit in ex.map(run_one, jobs):
            done += 1
            if hit:
                p = cache[cid][idx]
                p['lat'] = hit['lat']
                p['lng'] = hit['lng']
                p['coordSys'] = hit['coordSys']
                p['geoSrc'] = hit['geoSrc']
                upgraded += 1
            if done % 60 == 0 or done == len(jobs):
                print(f'  [regeo {done}/{len(jobs)}] upgraded={upgraded}', flush=True)
                CACHE_FILE.write_text(json.dumps(cache, ensure_ascii=False, indent=2), encoding='utf-8')
    # 每张卡内让 GIS 命中点排在前面
    for cid, arr in cache.items():
        if isinstance(arr, list):
            arr.sort(key=lambda x: (0 if x.get('geoSrc') in ('amap', 'wiki', 'osm') else 1))
    CACHE_FILE.write_text(json.dumps(cache, ensure_ascii=False, indent=2), encoding='utf-8')
    return upgraded


def regeo_cn_via_api(cards, cache, workers=6):
    cn_cards = [c for c in cards if c.get('regionId') == 'china' and cache.get(c['id'])]
    print(f'Upgrading {len(cn_cards)} China cards via live /api/ai-plan Amap POI (workers={workers})...', flush=True)
    amap_hits = 0
    total_pts = 0
    done = 0

    def run_card(card):
        cid = card['id']
        arr = cache.get(cid) or []
        items = [{'name': p['name'], 'localName': '', 'mapQuery': '', 'isRemote': bool(p.get('isRemote'))} for p in arr if p.get('name')]
        if not items:
            return cid, 0, 0, None
        payload = {
            'mode': 'geocode_batch',
            'destination': card['title'],
            'localDest': '',
            'isOverseas': False,
            'centerLat': card['lat'],
            'centerLng': card['lng'],
            'geoRadiusDeg': card.get('geoRadiusDeg') or 1.5,
            'items': items
        }
        try:
            res = http_json(API_ENDPOINT, data=payload, timeout=35, retries=2)
            if not res.get('ok') or not isinstance(res.get('coords'), list):
                return cid, 0, len(arr), res.get('msg') or 'bad_resp'
            by_name = {str(x.get('name') or '').strip(): x for x in res['coords'] if isinstance(x, dict) and x.get('name')}
            hit_n = 0
            for p in arr:
                nm = str(p.get('name') or '').strip()
                c = by_name.get(nm)
                if not c:
                    continue
                src = str(c.get('src') or '')
                if src == 'amap' or (src in ('wiki', 'osm') and p.get('geoSrc') not in ('amap', 'wiki', 'osm')):
                    p['lat'] = round(float(c['lat']), 5)
                    p['lng'] = round(float(c['lng']), 5)
                    p['coordSys'] = 'gcj02' if c.get('coordSys') == 'gcj02' else 'wgs84'
                    p['geoSrc'] = src
                if p.get('geoSrc') == 'amap':
                    hit_n += 1
            arr.sort(key=lambda x: (0 if x.get('geoSrc') == 'amap' else (1 if x.get('geoSrc') in ('wiki', 'osm') else 2)))
            return cid, hit_n, len(arr), None
        except Exception as e:
            return cid, 0, len(arr), str(e)

    with concurrent.futures.ThreadPoolExecutor(max_workers=workers) as ex:
        futs = {ex.submit(run_card, c): c for c in cn_cards}
        for fut in concurrent.futures.as_completed(futs):
            c = futs[fut]
            cid, hit_n, tot_n, err = fut.result()
            done += 1
            amap_hits += hit_n
            total_pts += tot_n
            if err:
                print(f'[{done}/{len(cn_cards)}] FAIL {cid} {c["title"]}: {err}', flush=True)
            else:
                print(f'[{done}/{len(cn_cards)}] OK {cid} {c["title"]}: Amap {hit_n}/{tot_n}', flush=True)
            if done % 10 == 0 or done == len(cn_cards):
                CACHE_FILE.write_text(json.dumps(cache, ensure_ascii=False, indent=2), encoding='utf-8')
    CACHE_FILE.write_text(json.dumps(cache, ensure_ascii=False, indent=2), encoding='utf-8')
    print(f'China Amap upgrade finished: {amap_hits}/{total_pts} ({amap_hits*100/max(1,total_pts):.1f}%) Amap meter-level verified!', flush=True)
    return amap_hits


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument('--ids', help='Comma-separated card IDs for sample run')
    ap.add_argument('--workers', type=int, default=4)
    ap.add_argument('--refresh', action='store_true', help='Re-fetch even if cached')
    ap.add_argument('--regeo-only', action='store_true', help='Only re-geocode unverified cached places')
    ap.add_argument('--regeo-cn-api', action='store_true', help='Upgrade China cards via live /api/ai-plan Amap POI')
    ap.add_argument('--export-only', action='store_true')
    args = ap.parse_args()

    cache = {}
    if CACHE_FILE.exists():
        try:
            cache = json.loads(CACHE_FILE.read_text(encoding='utf-8'))
        except Exception:
            cache = {}

    if args.export_only:
        write_output_js(cache)
        return

    limit_ids = [x.strip() for x in args.ids.split(',') if x.strip()] if args.ids else None
    cards = load_target_cards(limit_ids)

    if args.regeo_cn_api:
        regeo_cn_via_api(cards, cache, workers=args.workers)
        write_output_js(cache)
        return

    if args.regeo_only:
        up = regeo_cached_pools(cards, cache, workers=args.workers)
        print(f'Re-geocode finished: upgraded {up} places')
        write_output_js(cache)
        return
    todo = [c for c in cards if args.refresh or not cache.get(c['id'])]
    print(f'Target cards: {len(cards)}, cached: {len(cards)-len(todo)}, todo: {len(todo)}, amap={bool(AMAP_KEY)}')

    done = 0
    failed = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=args.workers) as ex:
        futs = {ex.submit(fetch_card_pool, c): c for c in todo}
        for fut in concurrent.futures.as_completed(futs):
            c = futs[fut]
            cid = c['id']
            pts, err = fut.result()
            done += 1
            if pts:
                cache[cid] = pts
                gis_n = sum(1 for x in pts if x['geoSrc'] in ('amap', 'wiki', 'osm'))
                print(f'[{done}/{len(todo)}] OK {cid} {c["title"]}: {len(pts)} pts (GIS {gis_n}/{len(pts)})', flush=True)
            else:
                failed.append((cid, c['title'], err))
                print(f'[{done}/{len(todo)}] FAIL {cid} {c["title"]}: {err}', flush=True)
            if done % 5 == 0 or done == len(todo):
                CACHE_FILE.write_text(json.dumps(cache, ensure_ascii=False, indent=2), encoding='utf-8')

    CACHE_FILE.write_text(json.dumps(cache, ensure_ascii=False, indent=2), encoding='utf-8')
    write_output_js(cache)
    if failed:
        print('FAILED CARDS:', failed)


if __name__ == '__main__':
    main()
