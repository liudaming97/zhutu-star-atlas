/* 《铸途星图》逐日行程规划地图（Leaflet 1.9.4 + AI/Photon 双源坐标 + 国内 GCJ-02 自动纠偏）
 * 支持：按天分色轨迹与顺序标点、酒店大本营坐标、天数筛选聚焦、点击行程项联动飞跃、全屏放大查看
 */
const RouteMap = (() => {
  const DAY_COLORS = ['#2dd4bf', '#f59e0b', '#38bdf8', '#a78bfa', '#fb7185', '#4ade80', '#fb923c', '#e879f9'];
  const PLACE_CATS = [
    { key: 'sight', ico: '📷', label: '观光参观', full: '观光与参观', color: '#22c55e', promptHint: '自然风光、景区地标、博物馆/美术馆/古迹或老街 Citywalk 游览' },
    { key: 'food',  ico: '🍽', label: '美食饮品', full: '美食与饮品', color: '#f97316', promptHint: '口碑老字号餐厅、地道夜市早市、特色小吃、咖啡馆或微醺酒吧' },
    { key: 'sport', ico: '🏃', label: '运动户外', full: '运动与户外', color: '#eab308', promptHint: '潜水/冲浪/滑雪/网球/高尔夫/攀岩/徒步/骑行/出海等户外与运动场馆' },
    { key: 'shop',  ico: '🛍', label: '购物娱乐', full: '购物与娱乐', color: '#ec4899', promptHint: '商圈百货、买手店、奥莱市集、主题乐园、剧场演出或夜游娱乐' },
    { key: 'relax', ico: '⛱️', label: '休闲放松', full: '休闲与放松', color: '#14b8a6', promptHint: '温泉私汤、SPA 按摩馆、足浴汗蒸、疗愈茶室或海滩放空' }
  ];
  const PLACE_CAT_MAP = Object.fromEntries(PLACE_CATS.map(x => [x.key, x]));

  function inferPlaceCategory(rawObjOrText, extraText = '') {
    const rawCat = (rawObjOrText && typeof rawObjOrText === 'object') ? String(rawObjOrText.cat || '') : '';
    const txt = (rawObjOrText && typeof rawObjOrText === 'object')
      ? `${rawCat} ${rawObjOrText.name || rawObjOrText.title || ''} ${rawObjOrText.area || ''} ${rawObjOrText.note || ''} ${extraText}`
      : `${String(rawObjOrText || '')} ${extraText}`;
    if (PLACE_CAT_MAP[rawCat]) return PLACE_CAT_MAP[rawCat];
    const direct = [
      [/休闲放松|休闲按摩|按摩|SPA|温泉|私汤|泡汤|足浴|桑拿|洗浴|水疗|汗蒸|推拿|理疗|疗愈/i, 'relax'],
      [/运动户外|运动|户外|网球|羽毛球|滑雪|潜水|浮潜|冲浪|骑行|攀岩|高尔夫|帆船|滑翔伞|皮划艇|徒步|步道|登山|漂流|越野|露营|跳岛|出海|球场|球馆|健身|Trail|Hike|Dive|Surf|Golf|Tennis/i, 'sport'],
      [/购物娱乐|购物|娱乐演艺|娱乐|百货|商圈|商场|买手店|奥莱|免税|商业街|步行街|市集|书店|潮牌|乐园|迪士尼|环球影城|剧场|剧院|音乐厅|Livehouse|摩天轮|海洋馆|演艺|马戏|Mall|Outlet|Shopping/i, 'shop'],
      [/美食饮品|美食|咖啡微醺|餐厅|夜市|早市|小吃|拉面|烤肉|火锅|海鲜|老字号|食堂|菜馆|早茶|酒楼|大排档|咖啡|茶馆|茶室|酒吧|清吧|酒庄|微醺|甜品|烘焙|精酿|Cafe|Coffee|Bar|Pub|Food|Restaurant|Market/i, 'food']
    ];
    for (const [re, key] of direct) {
      if (re.test(txt)) return PLACE_CAT_MAP[key];
    }
    return PLACE_CAT_MAP.sight;
  }
  const SKIP_RE = /^(躺平|休息|放空|随机应变|留白|自由活动|自由漫步|周边街区\s*Citywalk|本地夜市\s*\/\s*深夜食堂|上海出发|上海直飞|上海飞|上海转机|机场还车|乘机返沪|乘国际|提前\s*\d)/i;
  const TIME_PREFIX_RE = /^(?:\d{1,2}:\d{2}\s*)*(?:核心高光|全天高光|深度延展|必去核心|核心体验|高海拔挑战|清晨|黎明|早起|一早|早上|上午|正午|中午|午后|下午|傍晚|黄昏|入夜|夜晚|晚间|深夜|全天|全日|首日|次日|末日)[：:\s·\-]*/;
  const ACTION_PREFIX_RE = /^(?:首批|再次|二次|专程|顺路|随后|立即|继续|沿途|自驾|包车|骑行|步行|徒步)?(?:乘坐|搭乘|乘船|乘车|乘|驱车深入|驱车前往|驱车北上|驱车南下|驱车赴|驱车|直奔|直抵|前往|赴|深入|进入|探访|参观|游览|打卡|漫步|独步|守候|仰望|俯瞰|体验|欣赏|逛逛|逛|寻访|品尝|享用|入住|入驻|飞抵|飞赴|飞返|抵|登|上|看|去)\s*/;

  function escHtml(s) {
    return String(s || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
  }

  function cleanPlaceName(raw) {
    let s = String(raw || '').trim();
    if (!s) return '';
    // 若旧存档/导入文本包含箭头多段长句，仅取第一段有效短语避免整句送地理编码
    if (/[→]|\s->\s/.test(s)) {
      const segs = s.split(/\s*(?:→|->)\s*/).map(x => x.trim()).filter(Boolean);
      const best = segs.find(seg => !/^上海(?:出发|直飞|飞|转机)|办理入住|倒时差|机场还车|返沪|退税/.test(seg)) || segs[0] || '';
      s = best;
    }
    s = s
      .replace(/（[^）]*）/g, '')
      .replace(/\([^)]*\)/g, '')
      .replace(/【[^】]*】/g, '')
      .replace(/^[A-Za-z0-9\u4e00-\u9fa5]{2,8}(?:地区|核心|经典|一日|北线|南线|精华)[：:]\s*/g, '')
      .trim();
    // 迭代剥离时间修饰词与交通/动作前缀（根治“清晨乘戈尔内格拉…”“上午奥赛博物馆…”）
    for (let i = 0; i < 3; i++) {
      const next = s.replace(TIME_PREFIX_RE, '').replace(ACTION_PREFIX_RE, '').trim();
      if (next === s) break;
      s = next;
    }
    // 剥离尾部常见动词描摹半句（如“…俯瞰日内瓦湖”“…看马特洪峰倒影”）
    s = s.replace(/(?:俯瞰|仰望|守候|近观|远眺|感受|体验|品尝|拍摄|独享|沉浸|寻访|看一场|看日出|看日落|看夜景|看|拍|吃|喝|买|听|玩|慢坐|放空|轻徒步|漫步)[\u4e00-\u9fa5A-Za-z0-9·\s]{1,24}$/, '').trim();
    s = s.replace(/[，,。；;、：:\-]+$/, '').trim();
    return s;
  }

  function formatMapLabel(raw, maxLen = 11) {
    const s = cleanPlaceName(raw);
    if (!s) return '';
    if (s.length <= maxLen) return s;
    const cut = s.slice(0, maxLen - 1).replace(/[俯看乘赴抵逛玩游去到的与及和在为向从由]$/, '');
    return `${cut || s.slice(0, maxLen - 1)}…`;
  }

  /* 标准开源 WGS-84 -> GCJ-02 火星坐标纠偏（仅对中国大陆高德底图生效，确保标点零偏移） */
  function outOfChina(lat, lng) {
    return lng < 72.004 || lng > 137.8347 || lat < 0.8293 || lat > 55.8271;
  }
  function _tLat(x, y) {
    let r = -100 + 2 * x + 3 * y + 0.2 * y * y + 0.1 * x * y + 0.2 * Math.sqrt(Math.abs(x));
    r += (20 * Math.sin(6 * x * Math.PI) + 20 * Math.sin(2 * x * Math.PI)) * 2 / 3;
    r += (20 * Math.sin(y * Math.PI) + 40 * Math.sin(y / 3 * Math.PI)) * 2 / 3;
    r += (160 * Math.sin(y / 12 * Math.PI) + 320 * Math.sin(y * Math.PI / 30)) * 2 / 3;
    return r;
  }
  function _tLng(x, y) {
    let r = 300 + x + 2 * y + 0.1 * x * x + 0.1 * x * y + 0.1 * Math.sqrt(Math.abs(x));
    r += (20 * Math.sin(6 * x * Math.PI) + 20 * Math.sin(2 * x * Math.PI)) * 2 / 3;
    r += (20 * Math.sin(x * Math.PI) + 40 * Math.sin(x / 3 * Math.PI)) * 2 / 3;
    r += (150 * Math.sin(x / 12 * Math.PI) + 300 * Math.sin(x / 30 * Math.PI)) * 2 / 3;
    return r;
  }
  function toDisplayCoord(lat, lng, useGcj02, coordSys = 'wgs84') {
    if (!useGcj02 || coordSys === 'gcj02' || outOfChina(lat, lng)) return [lat, lng];
    const a = 6378245.0, ee = 0.00669342162296594323;
    let dLat = _tLat(lng - 105.0, lat - 35.0);
    let dLng = _tLng(lng - 105.0, lat - 35.0);
    const radLat = lat / 180.0 * Math.PI;
    let magic = Math.sin(radLat);
    magic = 1 - ee * magic * magic;
    const sqrtMagic = Math.sqrt(magic);
    dLat = (dLat * 180.0) / ((a * (1 - ee)) / (magic * sqrtMagic) * Math.PI);
    dLng = (dLng * 180.0) / (a / sqrtMagic * Math.cos(radLat) * Math.PI);
    return [lat + dLat, lng + dLng];
  }

  function getMaxRadiusKm(card, isRemote = false) {
    const r = Number(card && card.geoRadiusDeg);
    const base = (Number.isFinite(r) && r > 0)
      ? Math.max(62, Math.min(680, r * 86))
      : ((card && card.tier === 'diamond') ? 680 : 140);
    return isRemote ? Math.min(780, base * 1.45) : base;
  }

  function isReasonableCoord(lat, lng, card, isRemote = false) {
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return false;
    if (Math.abs(lat) < 0.001 && Math.abs(lng) < 0.001) return false;
    if (Math.abs(lat) > 85 || Math.abs(lng) > 180) return false;
    if (card && Number.isFinite(card.lat) && Number.isFinite(card.lng)) {
      const km = haversineKm(lat, lng, card.lat, card.lng);
      if (km > getMaxRadiusKm(card, isRemote)) return false; // 按真实公里数严控防跑偏
    }
    return true;
  }

  function buildNavUrl(card, query) {
    const raw = String(query || '').trim();
    if (card.regionId === 'china') {
      const q = raw.includes(card.title) ? raw : `${card.title} ${raw}`.trim();
      return `https://uri.amap.com/search?keyword=${encodeURIComponent(q)}&callnative=1`;
    }
    // 海外严禁把中文卡名拼在 Google Maps 搜索词前面，优先使用当地语言/英文原名
    const localDest = String(card.localName || '').trim();
    const regionTail = localDest ? localDest.split(',').slice(-1)[0].trim() : '';
    const q = raw
      ? (regionTail && !raw.toLowerCase().includes(regionTail.toLowerCase()) ? `${raw}, ${regionTail}` : raw)
      : (localDest || card.title);
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(q)}`;
  }

  /* ==================== 手机端原生地图 App 唤起（支持坐标直达 + 默认 App 偏好记忆 + 未安装自动降级网页） ==================== */
  const NAV_PREF_KEY_CN = 'zhutu_nav_pref_cn_v1';
  const NAV_PREF_KEY_OV = 'zhutu_nav_pref_ov_v1';

  function detectNavEnv() {
    const ua = (typeof navigator !== 'undefined' && navigator.userAgent) ? navigator.userAgent : '';
    const isIOS = /iPhone|iPad|iPod/i.test(ua);
    const isAndroid = /Android|HarmonyOS|OpenHarmony/i.test(ua);
    const isMobile = isIOS || isAndroid || /Mobile/i.test(ua);
    const isWeChat = /MicroMessenger/i.test(ua);
    return { isIOS, isAndroid, isMobile, isWeChat };
  }

  function getNavPref(isOverseas) {
    try { return localStorage.getItem(isOverseas ? NAV_PREF_KEY_OV : NAV_PREF_KEY_CN) || ''; } catch (_) { return ''; }
  }
  function setNavPref(isOverseas, appId) {
    try {
      const k = isOverseas ? NAV_PREF_KEY_OV : NAV_PREF_KEY_CN;
      if (appId) localStorage.setItem(k, appId);
      else localStorage.removeItem(k);
    } catch (_) {}
  }

  function getNavEntry(ws, rawName) {
    if (!ws || !ws.navEntries || typeof ws.navEntries !== 'object') return null;
    const raw = String(rawName || '').trim();
    const cl = cleanPlaceName(raw) || raw;
    return ws.navEntries[cl] || ws.navEntries[raw] || null;
  }

  function resolveNavTarget({ card, ws, query, localName, lat, lng }) {
    const isOverseas = card.regionId !== 'china';
    const raw = String(query || '').trim();
    const cl = cleanPlaceName(raw) || raw;
    const ent = getNavEntry(ws, raw);
    const gc = (ws && ws.geoCache && (ws.geoCache[cl] || ws.geoCache[raw])) || null;
    const dm = (ws && Array.isArray(ws.placeDeck))
      ? ws.placeDeck.find(p => p && (p.name === cl || cleanPlaceName(p.name) === cl || raw.includes(p.name))) : null;
    const locNm = String((ent && ent.entryLocalName) || localName || (gc && gc.localName) || (dm && dm.localName) || '').trim();
    const useManualGc = Boolean(gc && gc.src === 'manual' && Number.isFinite(Number(gc.lat)) && Number.isFinite(Number(gc.lng)));
    const useEntCoord = !useManualGc && Boolean(ent && ent.lat != null && ent.lng != null && Number.isFinite(Number(ent.lat)) && Number.isFinite(Number(ent.lng)));
    const rLat = useEntCoord ? Number(ent.lat)
      : (lat != null && Number.isFinite(Number(lat)) ? Number(lat)
        : (gc && Number.isFinite(Number(gc.lat)) ? Number(gc.lat)
          : (dm && dm.lat != null && Number.isFinite(Number(dm.lat)) ? Number(dm.lat) : null)));
    const rLng = useEntCoord ? Number(ent.lng)
      : (lng != null && Number.isFinite(Number(lng)) ? Number(lng)
        : (gc && Number.isFinite(Number(gc.lng)) ? Number(gc.lng)
          : (dm && dm.lng != null && Number.isFinite(Number(dm.lng)) ? Number(dm.lng) : null)));
    const hasCoord = rLat != null && rLng != null && isReasonableCoord(rLat, rLng, card, true);
    const coordSys = useEntCoord ? (ent.coordSys || 'wgs84') : ((gc && gc.coordSys) || (dm && dm.coordSys) || 'wgs84');
    const gcj = hasCoord ? toDisplayCoord(rLat, rLng, !isOverseas, coordSys) : null;
    const entQ = ent && String(ent.entryQuery || '').trim();
    const displayName = isOverseas ? (locNm || entQ || cl || raw) : (entQ || cl || raw);
    const searchQuery = isOverseas ? (locNm || entQ || (dm && dm.mapQuery) || cl || raw) : (entQ || cl || raw);
    return { isOverseas, raw, cl, locNm, entryQuery: entQ || '', displayName, searchQuery, hasCoord, wgsLat: rLat, wgsLng: rLng, gcjLat: gcj ? gcj[0] : null, gcjLng: gcj ? gcj[1] : null };
  }

  function launchAppWithFallback(schemeUrl, fallbackUrl) {
    if (!schemeUrl) { window.open(fallbackUrl, '_blank', 'noopener'); return; }
    let hidden = false;
    const onHide = () => { if (document.hidden) hidden = true; };
    const onBlur = () => { hidden = true; };
    document.addEventListener('visibilitychange', onHide);
    window.addEventListener('pagehide', onBlur);
    window.location.href = schemeUrl;
    setTimeout(() => {
      document.removeEventListener('visibilitychange', onHide);
      window.removeEventListener('pagehide', onBlur);
      if (!hidden && fallbackUrl) window.location.href = fallbackUrl;
    }, 1250);
  }

  function executeNavApp(appId, card, target, env) {
    const webUrl = buildNavUrl(card, target.searchQuery);
    const enc = encodeURIComponent;
    const { isOverseas, displayName, searchQuery, hasCoord, wgsLat, wgsLng, gcjLat, gcjLng } = target;
    const localDest = String(card.localName || '').trim();
    const regionTail = localDest ? localDest.split(',').slice(-1)[0].trim() : '';
    const ovQ = (regionTail && !searchQuery.toLowerCase().includes(regionTail.toLowerCase())) ? `${searchQuery}, ${regionTail}` : searchQuery;

    if (appId === 'web') {
      window.open(webUrl, '_blank', 'noopener');
      return;
    }
    if (appId === 'amap') {
      const latUse = isOverseas ? wgsLat : gcjLat;
      const lngUse = isOverseas ? wgsLng : gcjLng;
      const amapWeb = hasCoord
        ? `https://uri.amap.com/navigation?to=${lngUse.toFixed(6)},${latUse.toFixed(6)},${enc(displayName)}&mode=car&callnative=1`
        : `https://uri.amap.com/search?keyword=${enc(isOverseas ? ovQ : `${card.title} ${searchQuery}`)}&callnative=1`;
      const scheme = env.isIOS
        ? (hasCoord ? `iosamap://path?sourceApplication=zhutu&dlat=${latUse.toFixed(6)}&dlon=${lngUse.toFixed(6)}&dname=${enc(displayName)}&dev=0&t=0`
                    : `iosamap://poi?sourceApplication=zhutu&name=${enc(isOverseas ? ovQ : `${card.title} ${searchQuery}`)}&dev=0`)
        : (hasCoord ? `androidamap://route/plan/?sourceApplication=zhutu&dlat=${latUse.toFixed(6)}&dlon=${lngUse.toFixed(6)}&dname=${enc(displayName)}&dev=0&t=0`
                    : `androidamap://poi?sourceApplication=zhutu&keywords=${enc(isOverseas ? ovQ : `${card.title} ${searchQuery}`)}&dev=0`);
      launchAppWithFallback(scheme, amapWeb);
      return;
    }
    if (appId === 'baidu') {
      const dest = hasCoord ? `latlng:${gcjLat.toFixed(6)},${gcjLng.toFixed(6)}|name:${enc(displayName)}` : enc(`${card.title} ${searchQuery}`);
      const scheme = `baidumap://map/direction?destination=${dest}&coord_type=gcj02&mode=driving&src=webapp.zhutu`;
      const bdWeb = `https://api.map.baidu.com/direction?destination=${dest}&coord_type=gcj02&mode=driving&output=html&src=webapp.zhutu`;
      launchAppWithFallback(scheme, bdWeb);
      return;
    }
    if (appId === 'apple') {
      const latUse = isOverseas ? wgsLat : gcjLat;
      const lngUse = isOverseas ? wgsLng : gcjLng;
      const u = hasCoord
        ? `https://maps.apple.com/?daddr=${latUse.toFixed(6)},${lngUse.toFixed(6)}&q=${enc(displayName)}`
        : `https://maps.apple.com/?q=${enc(isOverseas ? ovQ : `${card.title} ${searchQuery}`)}`;
      window.location.href = u;
      return;
    }
    if (appId === 'google') {
      const gDir = hasCoord
        ? `https://www.google.com/maps/dir/?api=1&destination=${wgsLat.toFixed(6)},${wgsLng.toFixed(6)}`
        : `https://www.google.com/maps/dir/?api=1&destination=${enc(ovQ)}`;
      if (env.isIOS) {
        const gScheme = hasCoord
          ? `comgooglemaps://?daddr=${wgsLat.toFixed(6)},${wgsLng.toFixed(6)}&directionsmode=transit`
          : `comgooglemaps://?daddr=${enc(ovQ)}&directionsmode=transit`;
        launchAppWithFallback(gScheme, gDir);
      } else {
        // Android Chrome 直接跳转 Google Maps 路线标准链接，系统自动拦截拉起 Google Maps App
        window.location.href = gDir;
      }
      return;
    }
    const silentCopyDest = () => {
      const copyTxt = isOverseas ? ovQ : `${card.title} ${displayName}`;
      try {
        if (navigator.clipboard && navigator.clipboard.writeText) navigator.clipboard.writeText(copyTxt).catch(() => {});
      } catch (_) {}
      return copyTxt;
    };
    const launchNativeOnly = (schemeUrl, appLabel) => {
      const copied = silentCopyDest();
      let hidden = false;
      const onHide = () => { if (document.hidden) hidden = true; };
      const onBlur = () => { hidden = true; };
      document.addEventListener('visibilitychange', onHide);
      window.addEventListener('pagehide', onBlur);
      window.location.href = schemeUrl;
      setTimeout(() => {
        document.removeEventListener('visibilitychange', onHide);
        window.removeEventListener('pagehide', onBlur);
        if (!hidden && typeof showToast === 'function') {
          showToast(`若未自动打开${appLabel}，终点「${copied}」已复制，可直接打开 App 粘贴`);
        }
      }, 1800);
    };

    if (appId === 'didi') {
      const q = hasCoord
        ? `dlat=${gcjLat.toFixed(6)}&dlon=${gcjLng.toFixed(6)}&dname=${enc(displayName)}`
        : `dname=${enc(`${card.title} ${searchQuery}`)}`;
      const scheme = env.isIOS
        ? `diditaxi://`
        : `intent://dache/sendorder?${q}#Intent;scheme=OneTravel;package=com.sdu.didi.psnger;end`;
      launchNativeOnly(scheme, '滴滴出行 App');
      return;
    }
    if (appId === 'amap_taxi') {
      const latUse = isOverseas ? wgsLat : gcjLat;
      const lngUse = isOverseas ? wgsLng : gcjLng;
      const scheme = env.isIOS
        ? (hasCoord
            ? `iosamap://path?sourceApplication=zhutu&dlat=${latUse.toFixed(6)}&dlon=${lngUse.toFixed(6)}&dname=${enc(displayName)}&dev=0&t=4`
            : `iosamap://openFeature?featureName=Taxi&sourceApplication=zhutu`)
        : (hasCoord
            ? `intent://route/plan/?sourceApplication=zhutu&dlat=${latUse.toFixed(6)}&dlon=${lngUse.toFixed(6)}&dname=${enc(displayName)}&dev=0&t=4#Intent;scheme=androidamap;package=com.autonavi.minimap;end`
            : `intent://openFeature?featureName=Taxi&sourceApplication=zhutu#Intent;scheme=androidamap;package=com.autonavi.minimap;end`);
      launchNativeOnly(scheme, '高德地图 App');
      return;
    }
    if (appId === 'uber') {
      const q = hasCoord
        ? `action=setPickup&pickup=my_location&dropoff[latitude]=${wgsLat.toFixed(6)}&dropoff[longitude]=${wgsLng.toFixed(6)}&dropoff[nickname]=${enc(displayName)}`
        : `action=setPickup&pickup=my_location&dropoff[formatted_address]=${enc(ovQ)}`;
      const scheme = env.isIOS
        ? `uber://?${q}`
        : `intent://?${q}#Intent;scheme=uber;package=com.ubercab;end`;
      launchNativeOnly(scheme, 'Uber App');
      return;
    }
    if (appId === 'grab') {
      const q = hasCoord
        ? `screenType=BOOKING&dropOffLatitude=${wgsLat.toFixed(6)}&dropOffLongitude=${wgsLng.toFixed(6)}&dropOffAddress=${enc(displayName)}`
        : `screenType=BOOKING&dropOffAddress=${enc(ovQ)}`;
      const scheme = env.isIOS
        ? `grab://open?${q}`
        : `intent://open?${q}#Intent;scheme=grab;package=com.grabtaxi.passenger;end`;
      launchNativeOnly(scheme, 'Grab App');
      return;
    }
    if (appId === 'copy_addr') {
      const copyTxt = silentCopyDest();
      if (typeof showToast === 'function') showToast(`已复制终点：${copyTxt}`);
      return;
    }
    window.open(webUrl, '_blank', 'noopener');
  }

  function openNavChooser({ card, target, env, mode = 'all', onPicked }) {
    const old = document.getElementById('rm-nav-sheet-ov');
    if (old) old.remove();
    const isOv = target.isOverseas;
    const isSEA = card && card.regionId === 'sea';
    const curPref = getNavPref(isOv);
    const navOpts = isOv ? [
      { id: 'google', ico: '🗺', name: 'Google Maps App', sub: '海外推荐 · 原生路线导航' },
      { id: 'amap',   ico: '🧭', name: '高德地图 App',     sub: '中文界面 · 支持境外导航' },
      ...(env.isIOS ? [{ id: 'apple', ico: '🍎', name: 'Apple 地图', sub: 'iOS 系统原生秒开' }] : []),
      { id: 'web',    ico: '🌐', name: '浏览器打开网页版', sub: '不唤起第三方 App' }
    ] : [
      { id: 'amap',   ico: '🧭', name: '高德地图 App',     sub: '国内推荐 · 精准坐标导航' },
      { id: 'baidu',  ico: '🐾', name: '百度地图 App',     sub: '原生路线规划与导航' },
      ...(env.isIOS ? [{ id: 'apple', ico: '🍎', name: 'Apple 地图', sub: 'iOS 系统原生秒开' }] : []),
      { id: 'web',    ico: '🌐', name: '浏览器打开网页版', sub: '不唤起第三方 App' }
    ];
    const rideOpts = isOv ? [
      { id: 'uber',      ico: '🚕', name: 'Uber 一键叫车',   sub: '自动预填终点坐标与当地原名' },
      ...(isSEA ? [{ id: 'grab', ico: '🟢', name: 'Grab 打车', sub: '东南亚主力网约车 · 预填终点' }] : []),
      { id: 'copy_addr', ico: '📋', name: '复制当地标准地址', sub: '直接粘贴到 GO / Kakao T / Yandex 等本地打车 App' }
    ] : [
      { id: 'didi',      ico: '🚕', name: '滴滴出行 App',     sub: '直接拉起滴滴 App（同步复制终点防拦截）' },
      { id: 'amap_taxi', ico: '🚖', name: '高德打车 App',     sub: '直接拉起高德 App 打车页并预填终点' },
      { id: 'copy_addr', ico: '📋', name: '复制终点地址',     sub: '粘贴到任意打车软件' }
    ];
    const onlyRide = mode === 'ride';
    const renderBtn = (o, isNav) => `
      <button type="button" class="rm-ns-item ${isNav && curPref === o.id ? 'is-cur' : ''}" data-nav-pick="${o.id}" data-is-nav="${isNav ? '1' : '0'}">
        <span class="rm-ns-ico">${o.ico}</span>
        <span class="rm-ns-txt"><b>${o.name}</b><small>${o.sub}</small></span>
        ${isNav && curPref === o.id ? '<em class="rm-ns-cur">当前默认</em>' : '<span class="rm-ns-arr">→</span>'}
      </button>`;
    const ov = document.createElement('div');
    ov.id = 'rm-nav-sheet-ov';
    ov.className = 'rm-nav-sheet-ov';
    ov.innerHTML = `
      <div class="rm-nav-sheet">
        <div class="rm-ns-hd">
          <div>
            <strong>${onlyRide ? `一键打车前往（${isOv ? '海外' : '国内'}）` : `导航与打车（${isOv ? '海外' : '国内'}）`}</strong>
            <div class="rm-ns-sub">${escHtml(target.displayName)}${target.hasCoord ? ' · ✓ 精确坐标直达' : ''}</div>
          </div>
          <button type="button" class="rm-ns-x" id="rm-ns-x">×</button>
        </div>
        ${env.isWeChat ? `<div class="rm-ns-wx">⚠ 当前在微信内打开，微信会拦截部分 App 唤起；如需直达 App 请点右上角「在浏览器中打开」。</div>` : ''}
        ${!onlyRide ? `
          <div class="rm-ns-sec">🗺 路线导航</div>
          <div class="rm-ns-list">${navOpts.map(o => renderBtn(o, true)).join('')}</div>
        ` : ''}
        <div class="rm-ns-sec">🚕 一键打车</div>
        <div class="rm-ns-list">${rideOpts.map(o => renderBtn(o, false)).join('')}</div>
        ${!onlyRide ? `
          <label class="rm-ns-rem">
            <input type="checkbox" id="rm-ns-save" />
            <span>记住我选的导航 App（下次点「导航」直接拉起，不再弹窗）</span>
          </label>
        ` : ''}
      </div>`;
    ov.onclick = e => { if (e.target === ov) ov.remove(); };
    ov.querySelector('#rm-ns-x').onclick = () => ov.remove();
    ov.querySelectorAll('[data-nav-pick]').forEach(btn => {
      btn.onclick = () => {
        const appId = btn.dataset.navPick;
        const isNav = btn.dataset.isNav === '1';
        const saveIt = isNav && ov.querySelector('#rm-ns-save') && ov.querySelector('#rm-ns-save').checked;
        if (saveIt) setNavPref(isOv, appId);
        ov.remove();
        if (onPicked) onPicked(appId, isNav);
      };
    });
    document.body.appendChild(ov);
  }

  function openRideHailing({ card, ws = null, query = '', localName = '', lat = null, lng = null }) {
    const env = detectNavEnv();
    const target = resolveNavTarget({ card, ws, query, localName, lat, lng });
    openNavChooser({
      card, target, env, mode: 'ride',
      onPicked: appId => executeNavApp(appId, card, target, env)
    });
  }

  function openNativeNav({ card, ws = null, query = '', localName = '', lat = null, lng = null, forceChoose = false, onPrefChanged = null }) {
    const env = detectNavEnv();
    const target = resolveNavTarget({ card, ws, query, localName, lat, lng });
    if (!env.isMobile && !forceChoose) {
      window.open(buildNavUrl(card, target.searchQuery), '_blank', 'noopener');
      return;
    }
    if (env.isWeChat && !forceChoose) {
      window.open(buildNavUrl(card, target.searchQuery), '_blank', 'noopener');
      return;
    }
    const saved = getNavPref(target.isOverseas);
    if (!forceChoose && saved) {
      executeNavApp(saved, card, target, env);
      return;
    }
    openNavChooser({
      card, target, env,
      onPicked: appId => {
        if (onPrefChanged) onPrefChanged(appId);
        if (query || lat != null) executeNavApp(appId, card, target, env);
      }
    });
  }

  function getNavPrefLabel(card) {
    const id = getNavPref(card && card.regionId !== 'china');
    return { amap: '高德App', baidu: '百度App', google: 'Google Maps', apple: 'Apple地图', web: '网页版' }[id] || '选地图App';
  }

  /* 球面直线距离（km）与按距离推荐的交通方式 */
  function haversineKm(lat1, lng1, lat2, lng2) {
    const R = 6371;
    const toRad = d => d * Math.PI / 180;
    const dLat = toRad(lat2 - lat1), dLng = toRad(lng2 - lng1);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;
    return 2 * R * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  }

  function recommendTransit(km) {
    if (!Number.isFinite(km) || km < 0.12) return { icon: '📍', mode: '同片区', short: '同片区', distTxt: '<0.1km' };
    const distTxt = km < 10 ? `${km.toFixed(1)}km` : `${Math.round(km)}km`;
    if (km < 1.2)  return { icon: '🚶', mode: '步行',       short: `🚶 ${distTxt}`, distTxt };
    if (km < 3.5)  return { icon: '🚕', mode: '打车/骑行',  short: `🚕 ${distTxt}`, distTxt };
    if (km < 18)   return { icon: '🚇', mode: '地铁/打车',  short: `🚇 ${distTxt}`, distTxt };
    if (km < 85)   return { icon: '🚗', mode: '包车/城际',  short: `🚗 ${distTxt}`, distTxt };
    return { icon: '🚄', mode: '高铁/城际', short: `🚄 ${distTxt}`, distTxt };
  }

  /* 空间聚类：行程跨多片区时自动切出“市区核心 / 远郊片区”视角，避免大视野下市区标点挤成一团 */
  function computeZones(geoPts, card) {
    if (!Array.isArray(geoPts) || geoPts.length < 2) return [];
    let maxSpan = 0;
    for (let i = 0; i < geoPts.length; i++) {
      for (let j = i + 1; j < geoPts.length; j++) {
        const d = haversineKm(geoPts[i].lat, geoPts[i].lng, geoPts[j].lat, geoPts[j].lng);
        if (d > maxSpan) maxSpan = d;
      }
    }
    if (maxSpan < 11) return []; // 全部都在同一紧凑城区内，无需切区域
    const radiusKm = maxSpan > 90 ? 15 : 7.5;
    const visited = new Array(geoPts.length).fill(false);
    const clusters = [];
    for (let i = 0; i < geoPts.length; i++) {
      if (visited[i]) continue;
      const queue = [i];
      visited[i] = true;
      const members = [];
      while (queue.length) {
        const cur = queue.shift();
        members.push(geoPts[cur]);
        for (let j = 0; j < geoPts.length; j++) {
          if (!visited[j] && haversineKm(geoPts[cur].lat, geoPts[cur].lng, geoPts[j].lat, geoPts[j].lng) <= radiusKm) {
            visited[j] = true;
            queue.push(j);
          }
        }
      }
      clusters.push(members);
    }
    if (clusters.length < 2) return [];
    clusters.sort((a, b) => b.length - a.length);
    const baseCity = String((card && card.title) || '').split(/[与和·\-/]/)[0].trim();
    return clusters.map((mems, idx) => {
      const stopMem = mems.find(m => m.kind === 'stop') || mems[0];
      const rawName = (stopMem && stopMem.name) ? stopMem.name.slice(0, 6) : `片区${idx + 1}`;
      const label = idx === 0 && mems.length >= 3 && baseCity ? `${baseCity}主区` : `${rawName}片区`;
      return { id: idx + 1, label, count: mems.length, pts: mems };
    });
  }

  async function geocodeBatchViaAI(items, card) {
    if (!items || !items.length) return { map: {}, hasAmap: false };
    let savedKey = '';
    try { savedKey = localStorage.getItem('zhutu_user_gemini_key_v1') || ''; } catch (_) {}
    const ctrl = typeof AbortController !== 'undefined' ? new AbortController() : null;
    const timer = ctrl ? setTimeout(() => ctrl.abort(), 18000) : null;
    const normItems = items.map(it => typeof it === 'string'
      ? { name: it, localName: '', mapQuery: '', isRemote: false }
      : { name: String(it.clean || it.name || '').trim(), localName: String(it.localName || '').trim(), mapQuery: String(it.mapQuery || '').trim(), isRemote: Boolean(it.isRemote) }
    ).filter(x => x.name);
    try {
      const resp = await fetch('/api/ai-plan', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: ctrl ? ctrl.signal : undefined,
        body: JSON.stringify({
          mode: 'geocode_batch',
          destination: card.title,
          localDest: card.localName || '',
          gateway: card.gateway || '',
          geoRadiusDeg: card.geoRadiusDeg || 2.5,
          isOverseas: card.regionId !== 'china',
          centerLat: card.lat,
          centerLng: card.lng,
          places: normItems.map(x => x.name),
          items: normItems,
          apiKey: savedKey || undefined
        })
      });
      const data = await resp.json().catch(() => ({}));
      const out = {};
      if (resp.ok && data.ok && Array.isArray(data.coords)) {
        data.coords.forEach(it => {
          if (!it || !it.name) return;
          const lat = Number(it.lat), lng = Number(it.lng);
          const localName = String(it.localName || '').trim();
          const coordSys = it.coordSys === 'gcj02' ? 'gcj02' : 'wgs84';
          const src = String(it.src || 'ai_geo');
          if (isReasonableCoord(lat, lng, card)) {
            out[String(it.name).trim()] = { lat, lng, localName, coordSys, localChecked: true, gisChecked: true, src };
          }
        });
      }
      return { map: out, hasAmap: Boolean(data && data.hasAmap) };
    } catch (_) {
      return { map: {}, hasAmap: false };
    } finally {
      if (timer) clearTimeout(timer);
    }
  }

  async function geocodePlace(query, card, localHint = '') {
    const isOverseas = card.regionId !== 'china';
    const clean = cleanPlaceName(query);
    const localQ = String(localHint || '').trim();
    if (!localQ && (!clean || SKIP_RE.test(clean))) return null;

    // 海外优先使用当地语言/英文名查询，绝不拼接中文卡名污染 OSM/Photon
    let fullQ = '';
    if (isOverseas) {
      const baseLocal = String(card.localName || '').split(',')[0].trim();
      const country = String(card.localName || '').split(',').slice(-1)[0].trim();
      const core = localQ || clean;
      if (/[\u4e00-\u9fa5]/.test(core)) {
        fullQ = country ? `${core} ${country}` : core;
      } else {
        fullQ = (country && !core.toLowerCase().includes(country.toLowerCase())) ? `${core}, ${country}` : (baseLocal && !core.toLowerCase().includes(baseLocal.toLowerCase()) ? `${core}, ${baseLocal}` : core);
      }
    } else {
      const baseCity = String(card.title || '').split(/[与和·\-/]/)[0].trim() || card.title;
      fullQ = clean.includes(baseCity) ? clean : `${baseCity} ${clean}`;
    }

    // 源 1：开源 Photon (OSM, 带城市中心坐标偏置，CORS 友好且免 Key)
    try {
      const url = `https://photon.komoot.io/api/?q=${encodeURIComponent(fullQ)}&lat=${card.lat}&lon=${card.lng}&limit=4`;
      const resp = await fetch(url);
      if (resp.ok) {
        const data = await resp.json();
        const feats = Array.isArray(data && data.features) ? data.features : [];
        for (const f of feats) {
          const c = f && f.geometry && f.geometry.coordinates;
          if (c && c.length >= 2) {
            const lng = Number(c[0]), lat = Number(c[1]);
            if (isReasonableCoord(lat, lng, card)) return { lat, lng, localName: localQ || '', src: 'photon' };
          }
        }
      }
    } catch (_) {}

    // 源 2：OpenStreetMap Nominatim 兜底（按目的地跨度动态视口，海外优先当地语言/英文）
    try {
      const d = Math.max(2.0, Number(card.geoRadiusDeg) || 2.2);
      const vb = `${(card.lng - d).toFixed(3)},${(card.lat + d).toFixed(3)},${(card.lng + d).toFixed(3)},${(card.lat - d).toFixed(3)}`;
      const url = `https://nominatim.openstreetmap.org/search?format=json&limit=2&viewbox=${vb}&q=${encodeURIComponent(fullQ)}`;
      const resp = await fetch(url, { headers: { 'Accept-Language': isOverseas ? 'en,*' : 'zh-CN,zh,en' } });
      if (resp.ok) {
        const arr = await resp.json();
        for (const it of (Array.isArray(arr) ? arr : [])) {
          const lat = Number(it.lat), lng = Number(it.lon);
          if (isReasonableCoord(lat, lng, card)) return { lat, lng, localName: localQ || '', src: 'osm' };
        }
      }
    } catch (_) {}

    return null;
  }

  function extractStops(card, ws, isJMode) {
    const out = [];
    const days = Math.max(1, Number(ws.days) || 1);
    const deck = Array.isArray(ws.placeDeck) ? ws.placeDeck : [];
    const findDeckMeta = name => {
      const cl = cleanPlaceName(name);
      return deck.find(p => p && (p.name === cl || String(name || '').includes(p.name))) || null;
    };

    for (let d = 1; d <= days; d++) {
      let list = [];
      if (isJMode) {
        list = (ws.jSchedule || [])
          .filter(x => Number(x.day) === d && String(x.title || '').trim())
          .sort((a, b) => String(a.time || '').localeCompare(String(b.time || '')))
          .map(r => ({ raw: r.title, time: r.time || '', lat: r.lat, lng: r.lng }));
      } else {
        const dObj = (ws.dayItems || []).find(x => Number(x.day) === d) || (ws.dayItems && ws.dayItems[d - 1]);
        list = ((dObj && Array.isArray(dObj.anchors)) ? dObj.anchors : [])
          .filter(a => String(a || '').trim())
          .map(a => ({ raw: String(a).trim(), time: '' }));
      }
      list.forEach((it, idx) => {
        const clean = cleanPlaceName(it.raw);
        const dm = findDeckMeta(it.raw);
        const lat = Number.isFinite(Number(it.lat)) ? Number(it.lat) : (dm && Number.isFinite(Number(dm.lat)) ? Number(dm.lat) : null);
        const lng = Number.isFinite(Number(it.lng)) ? Number(it.lng) : (dm && Number.isFinite(Number(dm.lng)) ? Number(dm.lng) : null);
        const catObj = inferPlaceCategory(dm || it.raw, it.raw);
        out.push({
          key: `${d}:${idx}`,
          day: d,
          idx,
          label: it.raw,
          clean,
          cat: catObj,
          localName: (dm && dm.localName) || '',
          time: it.time || '',
          mapQuery: (dm && (dm.localName || dm.mapQuery)) || clean,
          skipGeo: !clean || SKIP_RE.test(clean),
          seedLat: isReasonableCoord(lat, lng, card) ? lat : null,
          seedLng: isReasonableCoord(lat, lng, card) ? lng : null
        });
      });
    }
    return out;
  }

  function extractHubInfo(card, ws, stops) {
    const rawTrans = (ws.bookings && ws.bookings.transport) ? String(ws.bookings.transport).trim() : '';
    const baseCity = String(card.title || '').split(/[与和·\-/]/)[0].trim() || card.title;
    const isRailDefault = card.regionId === 'china' && (card.travelHours || 3) <= 4.5 && card.tier === 'stone';
    const isRailText = s => /高铁|动车|火车|列车|车站|站$|^[GDZTKC]\d{1,4}/i.test(String(s || ''));

    if (rawTrans) {
      const parts = rawTrans.split(/→|->|至|到/);
      const tail = (parts.length > 1 ? parts[parts.length - 1] : rawTrans)
        .replace(/\b\d{1,2}:\d{2}\b/g, '')
        .replace(/（[^）]*）|\([^)]*\)/g, '')
        .trim();
      if (tail && tail.length >= 2) {
        const rail = isRailText(rawTrans);
        return { name: tail, icon: rail ? '🚄' : '✈', label: rail ? '抵离车站' : '抵离机场' };
      }
    }

    // 若未填大交通，优先识别首日/末日行程里已出现的真实车站或机场
    const hubStop = (stops || []).find(s => (s.day === 1 || s.day === (ws.days || 1)) && /机场|高铁站|火车站|客运站|码头|港口|站$|Airport|Station/i.test(s.clean));
    if (hubStop) {
      const rail = isRailText(hubStop.clean);
      return { name: hubStop.clean, icon: rail ? '🚄' : '✈', label: rail ? '抵离车站' : '抵离交通枢纽' };
    }

    if (card.regionId !== 'china' && card.gateway) {
      const gwMain = String(card.gateway).split(/\+|->|\//)[0].trim();
      return { name: gwMain, localName: gwMain, icon: '✈', label: '推荐落地枢纽' };
    }
    const fallbackName = `${baseCity}${isRailDefault ? '高铁站' : '机场'}`;
    return { name: fallbackName, icon: isRailDefault ? '🚄' : '✈', label: isRailDefault ? '抵离车站' : '抵离机场' };
  }

  /* 挂载交互式逐日规划地图到指定容器（编辑态支持 showDeck=true 在地图上直接查看未分配活动池并点击/顺序多选分入日期，以及查看 AI 推荐住宿片区并敲定） */
  function mount(hostEl, { card, ws, isJMode = false, showDeck = false, onPersist = null, onDayFilter = null, onAssignPlace = null, onAssignBatch = null, onMoveStop = null, onToggleStopDay = null, onPickStayCandidate = null, onQuickRecommendCat = null }) {
    if (!hostEl || typeof L === 'undefined') return null;
    if (!ws.geoCache || typeof ws.geoCache !== 'object') ws.geoCache = {};

    const days = Math.max(1, Number(ws.days) || 1);
    const useGcj02 = card.regionId === 'china';
    let stops = extractStops(card, ws, isJMode);
    let hotelName = (ws.bookings && ws.bookings.hotel) ? String(ws.bookings.hotel).trim() : '';
    let hubInfo = extractHubInfo(card, ws, stops);

    let activeDay = 0; // 0 = 全部, -1 = 仅看未分配活动池, 1..N = 指定天
    let activeCat = 'all'; // 'all' 或 PLACE_CATS 中的 key
    let multiMode = Boolean(showDeck);
    let selectedPoolIdx = [];
    let isFullscreen = false;
    let destroyed = false;
    let pendingReopenClean = null;
    let pickingCoordFor = null; // { clean, label } 手动点图校准坐标状态
    const markersByKey = new Map();
    const markersByClean = new Map();
    let labelEntries = [];
    let segEntries = [];

    hostEl.innerHTML = `
      <div class="rm-wrap">
        <div class="rm-toolbar">
          <div class="rm-day-pills">
            <button type="button" class="rm-pill on" data-rm-day="0">全部</button>
            ${showDeck ? `<button type="button" class="rm-pill is-pool-tab" data-rm-day="-1" id="rm-pool-pill">○ 活动池</button>` : ''}
            ${Array.from({ length: days }, (_, i) => {
              const c = DAY_COLORS[i % DAY_COLORS.length];
              return `<button type="button" class="rm-pill" data-rm-day="${i + 1}"><i style="background:${c}"></i>D${i + 1}</button>`;
            }).join('')}
          </div>
          <div class="rm-tb-acts">
            ${showDeck ? `<button type="button" class="rm-expand-btn is-multi on" id="rm-multi" title="切换连选归日 / 单点看详情">☑ 连选</button>` : ''}
            <button type="button" class="rm-expand-btn" id="rm-regeo" title="重新精确定位全部地点">↻</button>
            <button type="button" class="rm-expand-btn" id="rm-expand">⤢ 放大</button>
          </div>
        </div>
        <div class="rm-cat-bar" id="rm-cat-bar">
          <div class="rm-cat-pills" id="rm-cat-pills"></div>
          ${showDeck && onQuickRecommendCat ? `<button type="button" class="rm-cat-ai-btn" id="rm-cat-ai-btn" title="按所选品类让 AI 快速推荐真实地点加入地图">✦ AI补点</button>` : ''}
        </div>
        <div class="rm-canvas"></div>
        <div class="rm-batch-bar" id="rm-batch-bar" hidden></div>
        <div class="rm-stay-alert" id="rm-stay-alert" hidden></div>
        <div class="rm-status">正在初始化路线地图…</div>
      </div>`;

    const wrapEl = hostEl.querySelector('.rm-wrap');
    const catPillsEl = hostEl.querySelector('#rm-cat-pills');
    const catAiBtn = hostEl.querySelector('#rm-cat-ai-btn');
    const batchBarEl = hostEl.querySelector('#rm-batch-bar');
    const stayAlertEl = hostEl.querySelector('#rm-stay-alert');
    const mapDiv = hostEl.querySelector('.rm-canvas');
    const statusEl = hostEl.querySelector('.rm-status');
    const multiBtn = hostEl.querySelector('#rm-multi');
    const regeoBtn = hostEl.querySelector('#rm-regeo');
    const expBtn = hostEl.querySelector('#rm-expand');

    const centerDisp = toDisplayCoord(card.lat, card.lng, useGcj02);
    const map = L.map(mapDiv, {
      center: centerDisp,
      zoom: 11,
      zoomControl: true,
      attributionControl: false
    });

    if (useGcj02) {
      L.tileLayer('https://webrd0{s}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x={x}&y={y}&z={z}', {
        subdomains: ['1', '2', '3', '4'],
        maxZoom: 18
      }).addTo(map);
    } else {
      // Esri ArcGIS World Street Map：全球清晰路网底图，免 API Key，国内与海外均可稳定加载
      L.tileLayer('https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/{z}/{y}/{x}', {
        maxZoom: 18
      }).addTo(map);
    }

    const layerGroup = L.layerGroup().addTo(map);

    function getCachedCoord(name, seedLat, seedLng, seedMeta = null) {
      const hit = ws.geoCache[name];
      if (hit && hit !== 'miss' && isReasonableCoord(hit.lat, hit.lng, card, true)) return hit;
      if (seedLat != null && seedLng != null && isReasonableCoord(seedLat, seedLng, card, Boolean(seedMeta && seedMeta.isRemote))) {
        return {
          lat: seedLat,
          lng: seedLng,
          coordSys: (seedMeta && seedMeta.coordSys) || 'wgs84',
          src: (seedMeta && seedMeta.geoSrc) || 'ai_approx',
          localName: (seedMeta && seedMeta.localName) || ''
        };
      }
      return null;
    }

    /* 屏幕像素防重叠裁剪：缩小时自动避让重叠地名与短距离标牌，切到区域视角或放大时全量清晰展示 */
    function refreshLabelVisibility() {
      if (destroyed) return;
      const boxes = [];
      const overlaps = (b) => boxes.some(o => !(b.x2 < o.x1 || b.x1 > o.x2 || b.y2 < o.y1 || b.y1 > o.y2));

      labelEntries.forEach(ent => {
        const el = ent.marker.getElement();
        if (!el) return;
        const lbl = el.querySelector('.rm-pin-lbl');
        if (!lbl) return;
        const p = map.latLngToContainerPoint(ent.pt);
        const w = Math.min(116, Math.max(48, ent.nameLen * 11 + 14));
        const box = { x1: p.x + 14, y1: p.y - 12, x2: p.x + 14 + w, y2: p.y + 12 };
        if (overlaps(box)) {
          lbl.style.display = 'none';
        } else {
          lbl.style.display = 'inline-block';
          boxes.push(box);
        }
      });

      segEntries.forEach(se => {
        const el = se.marker.getElement();
        if (!el) return;
        const pA = map.latLngToContainerPoint(se.ptA);
        const pB = map.latLngToContainerPoint(se.ptB);
        const pxLen = Math.hypot(pA.x - pB.x, pA.y - pB.y);
        const minLen = activeDay === 0 ? 64 : 44;
        if (pxLen < minLen) { el.style.display = 'none'; return; }
        const mp = map.latLngToContainerPoint(se.midPt);
        const box = { x1: mp.x - 32, y1: mp.y - 11, x2: mp.x + 32, y2: mp.y + 11 };
        if (overlaps(box)) {
          el.style.display = 'none';
        } else {
          el.style.display = '';
          boxes.push(box);
        }
      });
    }
    map.on('zoomend moveend', () => { if (!destroyed) refreshLabelVisibility(); });

    let lastAllBoundsPts = [];
    function fitActiveView() {
      if (destroyed) return;
      if (lastAllBoundsPts.length >= 2) {
        map.fitBounds(L.latLngBounds(lastAllBoundsPts), { padding: [42, 42], maxZoom: 15 });
      } else if (lastAllBoundsPts.length === 1) {
        map.setView(lastAllBoundsPts[0], 14);
      } else {
        map.setView(centerDisp, 11);
      }
      setTimeout(refreshLabelVisibility, 120);
    }

    function redrawLayers(shouldFit = true) {
      if (destroyed) return;
      layerGroup.clearLayers();
      markersByKey.clear();
      markersByClean.clear();
      labelEntries = [];
      segEntries = [];

      const boundsPts = [];
      const dayHotels = (ws.dayHotels && typeof ws.dayHotels === 'object') ? ws.dayHotels : {};
      const farStayDays = [];
      let locatedCnt = 0, unlocatedCnt = 0, relaxCnt = 0, approxCnt = 0;

      // 1. 主住宿坐标 + 分日独立住宿坐标 + 抵离交通枢纽坐标
      const hClean = cleanPlaceName(hotelName);
      const hCoord = hClean ? getCachedCoord(hClean, null, null) : null;
      let mainHotelNode = null;
      const drawnHotels = new Set();
      const addHotelMarker = (rawNm, c, tagLabel, zOff = 300) => {
        const cl = cleanPlaceName(rawNm);
        const pt = toDisplayCoord(c.lat, c.lng, useGcj02, c.coordSys);
        const key = `${cl}_${Math.round(c.lat * 100)}_${Math.round(c.lng * 100)}`;
        if (!drawnHotels.has(key)) {
          drawnHotels.add(key);
          const shortH = formatMapLabel(cl, 11);
          const hIcon = L.divIcon({
            className: 'rm-pin-host',
            html: `<div class="rm-pin-wrap"><div class="rm-pin is-hotel">🏨</div><span class="rm-pin-lbl is-hotel">${escHtml(shortH)}</span></div>`,
            iconSize: [28, 28],
            iconAnchor: [14, 14]
          });
          const hm = L.marker(pt, { icon: hIcon, zIndexOffset: zOff })
            .bindPopup(`<div class="rm-pop"><strong>🏨 ${escHtml(tagLabel)}</strong><span>${escHtml(rawNm)}</span><a href="${buildNavUrl(card, rawNm)}" target="_blank" rel="noopener">📍 打开导航</a></div>`);
          hm.addTo(layerGroup);
          boundsPts.push(pt);
          labelEntries.push({ marker: hm, pt, nameLen: shortH.length });
        }
        return { pt, rawLat: c.lat, rawLng: c.lng, name: cl };
      };
      if (hCoord) mainHotelNode = addHotelMarker(hotelName, hCoord, '主下榻酒店', 300);

      const hubClean = hubInfo ? cleanPlaceName(hubInfo.name) : '';
      const hubCoord = hubClean ? getCachedCoord(hubClean, null, null) : null;
      const showHub = activeDay === 0 || activeDay === 1 || activeDay === days;
      let hubNode = null;
      if (hubCoord && showHub) {
        const hubPt = toDisplayCoord(hubCoord.lat, hubCoord.lng, useGcj02, hubCoord.coordSys);
        const shortHub = formatMapLabel(hubClean, 11);
        const hubIcon = L.divIcon({
          className: 'rm-pin-host',
          html: `<div class="rm-pin-wrap"><div class="rm-pin is-hub">${hubInfo.icon}</div><span class="rm-pin-lbl is-hub">${escHtml(shortHub)}</span></div>`,
          iconSize: [28, 28],
          iconAnchor: [14, 14]
        });
        const hubM = L.marker(hubPt, { icon: hubIcon, zIndexOffset: 280 })
          .bindPopup(`<div class="rm-pop"><strong>${hubInfo.icon} ${hubInfo.label}</strong><span>${escHtml(hubInfo.name)}</span><a href="${buildNavUrl(card, hubInfo.name)}" target="_blank" rel="noopener">📍 打开导航</a></div>`);
        hubM.addTo(layerGroup);
        boundsPts.push(hubPt);
        labelEntries.push({ marker: hubM, pt: hubPt, nameLen: shortHub.length });
        hubNode = { pt: hubPt, rawLat: hubCoord.lat, rawLng: hubCoord.lng, name: hubClean };
      }

      const nearPt = (a, b) => a && b && Math.hypot(a[0] - b[0], a[1] - b[1]) < 0.0025;

      // 预统计每个地点已排入的所有天数（支持同一地点跨多天同玩，全部视图自动聚合为多日标点防遮挡）
      const daysByClean = new Map();
      stops.forEach(s => {
        if (s.skipGeo || !s.clean) return;
        if (!daysByClean.has(s.clean)) daysByClean.set(s.clean, []);
        const arr = daysByClean.get(s.clean);
        if (!arr.includes(s.day)) arr.push(s.day);
      });
      daysByClean.forEach(arr => arr.sort((a, b) => a - b));
      const renderedMultiClean = new Map();
      const fmtDaySpan = arr => {
        if (arr.length <= 1) return `D${arr[0] || 1}`;
        const isContig = arr.every((v, i) => i === 0 || v === arr[i - 1] + 1);
        if (isContig && arr.length >= 3) return `D${arr[0]}–D${arr[arr.length - 1]}`;
        return arr.map(n => `D${n}`).join('·');
      };

      // 2. 按天绘制标点（D1/D2… + 清洗后的地名）并检测跨区远距换宿需求
      for (let d = 1; d <= days; d++) {
        const color = DAY_COLORS[(d - 1) % DAY_COLORS.length];
        const dayStops = stops.filter(s => s.day === d);
        const customH = String(dayHotels[d] || dayHotels[String(d)] || '').trim();
        const customHCoord = customH ? getCachedCoord(cleanPlaceName(customH), null, null) : null;

        // 先计算当天所有已定位点（用于跨区换宿检测，即使当前过滤了其他天也能准确汇总提醒）
        const resolvedStops = [];
        dayStops.forEach(s => {
          if (s.skipGeo) return;
          const c = getCachedCoord(s.clean, s.seedLat, s.seedLng);
          if (c) resolvedStops.push({ s, c });
        });

        let dayIsFarFromMain = false;
        const hMode = (ws.tripPrefs && ws.tripPrefs.hotelMode) || '';
        const farThreshKm = hMode === 'single' ? 35 : 45;
        if (!customH && mainHotelNode && resolvedStops.length) {
          const minKm = Math.min(...resolvedStops.map(x => haversineKm(mainHotelNode.rawLat, mainHotelNode.rawLng, x.c.lat, x.c.lng)));
          if (minKm > farThreshKm) {
            dayIsFarFromMain = true;
            farStayDays.push({ day: d, km: Math.round(minKm), areaHint: resolvedStops[0].s.clean.slice(0, 8) });
          }
        }

        if (activeDay !== 0 && activeDay !== d) continue;

        let dayHotelNode = null;
        if (customHCoord) dayHotelNode = addHotelMarker(customH, customHCoord, `Day ${d} 当晚住宿`, 295);
        else if (!dayIsFarFromMain && mainHotelNode) dayHotelNode = mainHotelNode;

        const lineNodes = [];
        dayStops.forEach((s) => {
          if (s.skipGeo) { relaxCnt++; return; }
          const c = getCachedCoord(s.clean, s.seedLat, s.seedLng);
          if (!c) { unlocatedCnt++; return; }
          locatedCnt++;
          const isApprox = c.src === 'ai' || c.src === 'ai_geo' || c.src === 'ai_approx';
          if (isApprox) approxCnt++;
          const cat = s.cat || inferPlaceCategory(s.clean);
          const isCatDim = activeCat !== 'all' && cat.key !== activeCat;
          const pt = toDisplayCoord(c.lat, c.lng, useGcj02, c.coordSys);
          const shortNm = formatMapLabel(s.clean, 10);
          lineNodes.push({ pt, rawLat: c.lat, rawLng: c.lng, name: s.clean });
          if (!isCatDim) boundsPts.push(pt);

          const assignedDays = daysByClean.get(s.clean) || [d];
          const isMultiDay = activeDay === 0 && assignedDays.length > 1;
          if (isMultiDay && renderedMultiClean.has(s.clean)) {
            markersByKey.set(s.key, { marker: renderedMultiClean.get(s.clean), pt });
            return;
          }
          const badgeTxt = isMultiDay ? fmtDaySpan(assignedDays) : `D${d}`;
          const firstColor = DAY_COLORS[(assignedDays[0] - 1) % DAY_COLORS.length];
          const lastColor = DAY_COLORS[(assignedDays[assignedDays.length - 1] - 1) % DAY_COLORS.length];
          const pinBg = isMultiDay ? `linear-gradient(135deg,${firstColor},${lastColor})` : color;
          const pinIcon = L.divIcon({
            className: 'rm-pin-host',
            html: `<div class="rm-pin-wrap ${isCatDim ? 'is-cat-dim' : ''}"><div class="rm-pin is-day-cat ${isMultiDay ? 'is-multi-day' : ''}" style="background:${pinBg};box-shadow:0 0 0 2px ${cat.color}">${badgeTxt}<em>${cat.ico}</em></div><span class="rm-pin-lbl">${cat.ico} ${escHtml(shortNm)}</span></div>`,
            iconSize: [isMultiDay ? 56 : 38, 24],
            iconAnchor: [isMultiDay ? 28 : 19, 12]
          });
          const locNm = (c && c.localName) || '';
          const dayHeadTxt = assignedDays.length > 1 ? `Day ${assignedDays.join(' · ')}（多天游玩）` : `Day ${d}${s.time ? ` · ${escHtml(s.time)}` : ''}`;
          const dayBarHtml = onToggleStopDay ? `
            <div class="rm-pop-assign">
              <span>排入天数（可多选）：</span>
              ${Array.from({ length: days }, (_, di) => {
                const dn = di + 1;
                const isIn = assignedDays.includes(dn);
                const lk = false;
                const dc = DAY_COLORS[di % DAY_COLORS.length];
                return `<button type="button" class="rm-pop-day-btn ${lk ? 'is-lk' : (isIn ? 'is-checked' : 'is-add')}" data-rm-toggle-day="${encodeURIComponent(s.clean)}|${encodeURIComponent(s.label)}|${dn}|${isIn ? '0' : '1'}" style="border-color:${dc};${isIn && !lk ? `background:${dc};color:#08101b` : ''}" ${lk ? 'disabled' : ''}>${lk ? '🔒' : (isIn ? '✓' : '＋')}D${dn}</button>`;
              }).join('')}
            </div>` : (onMoveStop ? `
            <div class="rm-pop-assign">
              <span>改到：</span>
              ${Array.from({ length: days }, (_, di) => {
                const dn = di + 1;
                if (dn === d) return '';
                const lk = false;
                const dc = DAY_COLORS[di % DAY_COLORS.length];
                return `<button type="button" class="rm-pop-day-btn ${lk ? 'is-lk' : 'is-fill'}" data-rm-move="${d}:${s.idx}:${dn}" style="border-color:${dc};background:${lk ? '' : dc}" ${lk ? 'disabled' : ''}>${lk ? '🔒' : ''}D${dn}</button>`;
              }).join('')}
            </div>` : '');
          const ent = getNavEntry(ws, s.clean);
          const entTxt = ent ? (card.regionId !== 'china' ? (ent.entryLocalName || ent.entryQuery) : ent.entryQuery) : '';
          const navQ = entTxt || ((card.regionId !== 'china' && locNm) ? locNm : (s.mapQuery || s.clean));
          const entHtml = entTxt ? `<div style="font-size:11.5px;color:#0f766e;font-weight:600">🚪 打车定位：${escHtml(entTxt)}</div>` : '';
          const approxTip = isApprox ? `<div style="font-size:11px;color:#d97706">⚠ 估算位置（可点下方手动校准）</div>` : '';
          const mk = L.marker(pt, { icon: pinIcon, zIndexOffset: isCatDim ? 20 : (isMultiDay ? 210 : 180) })
            .bindPopup(`<div class="rm-pop"><strong style="color:${color}">${dayHeadTxt} · <em style="font-style:normal;color:${cat.color}">${cat.ico} ${cat.full}</em></strong><span>${escHtml(s.label)}</span>${locNm ? `<div class="rm-pop-local">${escHtml(locNm)}</div>` : ''}${entHtml}${approxTip}${dayBarHtml}<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><a href="${buildNavUrl(card, navQ)}" target="_blank" rel="noopener">📍 打开导航</a><button type="button" class="rm-pop-day-btn" data-rm-pick-coord="${encodeURIComponent(s.clean)}|${encodeURIComponent(s.label)}" style="font-size:11px;padding:2px 7px;border-color:#94a3b8;color:#334155">🎯 点图校准</button></div></div>`);
          mk.addTo(layerGroup);
          if (isMultiDay) renderedMultiClean.set(s.clean, mk);
          markersByKey.set(s.key, { marker: mk, pt });
          markersByClean.set(s.clean, mk);
          labelEntries.push({ marker: mk, pt, nameLen: shortNm.length });
        });

        if (lineNodes.length || (hubNode && dayHotelNode && (d === 1 || d === days))) {
          const routeNodes = [];
          const pushNode = n => { if (n && (!routeNodes.length || !nearPt(routeNodes[routeNodes.length - 1].pt, n.pt))) routeNodes.push(n); };
          const day1Flow = (ws.tripPrefs && ws.tripPrefs.day1Flow) || '';
          // 末日早晨出发酒店：优先前一晚自定义住宿，其次当天住宿/主住宿
          let departHotelNode = dayHotelNode;
          if (d === days && days > 1) {
            const prevH = String(dayHotels[d - 1] || dayHotels[String(d - 1)] || '').trim();
            const prevHC = prevH ? getCachedCoord(cleanPlaceName(prevH), null, null) : null;
            if (prevHC) departHotelNode = addHotelMarker(prevH, prevHC, `Day ${d - 1} 宿 · 末日出发`, 294);
          }
          if (d === 1) {
            pushNode(hubNode);
            if (day1Flow === 'hotel_first') {
              pushNode(dayHotelNode);
              lineNodes.forEach(pushNode);
              pushNode(dayHotelNode);
            } else {
              lineNodes.forEach(pushNode);
              pushNode(dayHotelNode);
            }
            if (days === 1) pushNode(hubNode);
          } else if (d === days) {
            pushNode(departHotelNode);
            lineNodes.forEach(pushNode);
            pushNode(hubNode);
          } else {
            pushNode(departHotelNode || dayHotelNode);
            lineNodes.forEach(pushNode);
            pushNode(dayHotelNode);
          }
          if (routeNodes.length >= 2) {
            L.polyline(routeNodes.map(n => n.pt), { color, weight: 3.2, opacity: 0.86, dashArray: '7 6' }).addTo(layerGroup);
            for (let k = 0; k < routeNodes.length - 1; k++) {
              const A = routeNodes[k], B = routeNodes[k + 1];
              const km = haversineKm(A.rawLat, A.rawLng, B.rawLat, B.rawLng);
              if (km < 0.25) continue;
              const tr = recommendTransit(km);
              const midPt = [(A.pt[0] + B.pt[0]) / 2, (A.pt[1] + B.pt[1]) / 2];
              const segIcon = L.divIcon({
                className: 'rm-seg-host',
                html: `<div class="rm-seg-badge" style="border-color:${color}">${tr.short}</div>`,
                iconSize: [70, 20],
                iconAnchor: [35, 10]
              });
              const sm = L.marker(midPt, { icon: segIcon, zIndexOffset: 120 })
                .bindPopup(`<div class="rm-pop"><strong style="color:${color}">Day ${d} 区间交通参考</strong><span>${escHtml(A.name)} → ${escHtml(B.name)}</span><div>直线约 <b>${tr.distTxt}</b> · 推荐 <b>${tr.icon} ${tr.mode}</b></div></div>`);
              sm.addTo(layerGroup);
              segEntries.push({ marker: sm, ptA: A.pt, ptB: B.pt, midPt });
            }
          }
        }
      }

      // 2.5 多日专题路线轨迹（徒步/自驾/大区域自然风光，以醒目双层连续路线在地图上串联各节点与营地）
      const expRoutes = Array.isArray(ws.expeditionRoutes) ? ws.expeditionRoutes : [];
      if (expRoutes.length && activeDay !== -1) {
        expRoutes.forEach((rt, rIdx) => {
          const rPts = [];
          const rStops = Array.isArray(rt.stops) ? rt.stops : [];
          const rColor = rt.style === 'trek' ? '#34d399' : (rt.style === 'roadtrip' ? '#f59e0b' : '#38bdf8');
          const rIco = rt.style === 'trek' ? '🥾' : (rt.style === 'roadtrip' ? '🚗' : '🏔');
          rStops.forEach(st => {
            if (!st || !st.name) return;
            const dayAssigned = (Number(rt.startDay) || 1) + Math.max(0, (Number(st.dayOffset) || 1) - 1);
            if (activeDay > 0 && dayAssigned !== activeDay) return;
            const c = getCachedCoord(cleanPlaceName(st.name), Number(st.lat), Number(st.lng), st);
            if (!c) return;
            const pt = toDisplayCoord(c.lat, c.lng, useGcj02, c.coordSys);
            rPts.push({ pt, st, dayAssigned });
            boundsPts.push(pt);
          });
          if (rPts.length >= 2) {
            L.polyline(rPts.map(x => x.pt), { color: rColor, weight: 7.5, opacity: 0.24, lineCap: 'round' }).addTo(layerGroup);
            L.polyline(rPts.map(x => x.pt), { color: rColor, weight: 3.4, opacity: 0.94, lineCap: 'round' })
              .bindPopup(`<div class="rm-pop"><strong style="color:${rColor}">${rIco} ${escHtml(rt.name)}</strong><span>跨 ${rt.spanDays || 2} 天${rt.distanceTip ? ` · ${escHtml(rt.distanceTip)}` : ''}</span><div>${escHtml(rt.summary || '')}</div></div>`)
              .addTo(layerGroup);
          }
        });
      }

      // 3. 编辑态活动池（尚未分配到日期的地点：单选点「＋」弹气泡分日；多选模式按顺序编号 1/2/3 连线批量归日）
      let poolUnassignedCnt = 0;
      const poolPtByIdx = new Map();
      if (showDeck) {
        const placedNames = new Set(stops.map(s => s.clean));
        const deck = Array.isArray(ws.placeDeck) ? ws.placeDeck : [];
        selectedPoolIdx = selectedPoolIdx.filter(idx => {
          const it = deck[idx];
          if (!it || !it.name) return false;
          const cl = cleanPlaceName(it.name);
          return Boolean(cl && !SKIP_RE.test(cl) && !placedNames.has(cl));
        });

        deck.forEach((p, pi) => {
          if (!p || !p.name) return;
          const cl = cleanPlaceName(p.name);
          if (!cl || SKIP_RE.test(cl) || placedNames.has(cl)) return;
          poolUnassignedCnt++;
          if (activeDay !== 0 && activeDay !== -1) return;
          const sLat = p.lat != null && Number.isFinite(Number(p.lat)) ? Number(p.lat) : null;
          const sLng = p.lng != null && Number.isFinite(Number(p.lng)) ? Number(p.lng) : null;
          const c = getCachedCoord(cl, sLat, sLng, p);
          if (!c) { unlocatedCnt++; return; }
          locatedCnt++;
          const isApprox = c.src === 'ai' || c.src === 'ai_geo' || c.src === 'ai_approx';
          if (isApprox) approxCnt++;
          const cat = inferPlaceCategory(p, cl);
          const isCatDim = activeCat !== 'all' && cat.key !== activeCat;
          const pt = toDisplayCoord(c.lat, c.lng, useGcj02, c.coordSys);
          poolPtByIdx.set(pi, pt);
          const shortNm = formatMapLabel(cl, 10);
          if (!isCatDim) boundsPts.push(pt);
          const selOrder = selectedPoolIdx.indexOf(pi);
          const isSel = selOrder >= 0;
          const poolIcon = L.divIcon({
            className: 'rm-pin-host',
            html: `<div class="rm-pin-wrap ${isCatDim ? 'is-cat-dim' : ''}"><div class="rm-pin ${isSel ? 'is-pool-sel' : 'is-pool-cat'}" style="${isSel ? '' : `border-color:${cat.color};box-shadow:0 2px 8px rgba(0,0,0,.55),0 0 0 1.5px ${cat.color}55`}">${isSel ? (selOrder + 1) : cat.ico}</div><span class="rm-pin-lbl ${isSel ? 'is-pool-sel' : 'is-pool-cat'}" style="${isSel ? '' : `border-left:3px solid ${cat.color}`}">${escHtml(shortNm)}</span></div>`,
            iconSize: [28, 28],
            iconAnchor: [14, 14]
          });
          const pmk = L.marker(pt, { icon: poolIcon, zIndexOffset: isSel ? 340 : (isCatDim ? 40 : 230) });
          if (multiMode) {
            pmk.on('click', () => { togglePoolSelect(pi); });
          } else {
            const locNm = (c && c.localName) || p.localName || '';
            const navQ = (card.regionId !== 'china' && locNm) ? locNm : (p.mapQuery || cl);
            const assignBtns = onAssignPlace ? `
              <div class="rm-pop-assign">
                <span>分配到：</span>
                ${Array.from({ length: days }, (_, di) => {
                  const dn = di + 1;
                  const lk = false;
                  const dc = DAY_COLORS[di % DAY_COLORS.length];
                  return `<button type="button" class="rm-pop-day-btn ${lk ? 'is-lk' : 'is-fill'}" data-rm-assign="${pi}:${dn}" style="border-color:${dc};background:${lk ? '' : dc}" ${lk ? 'disabled' : ''}>${lk ? '🔒' : ''}D${dn}</button>`;
                }).join('')}
                <button type="button" class="rm-pop-day-btn is-multi-add" data-rm-addsel="${pi}">☑ 连选</button>
              </div>` : '';
            const approxTip = isApprox ? `<div style="font-size:11px;color:#d97706">⚠ 估算位置（可点下方手动校准）</div>` : '';
            pmk.bindPopup(`<div class="rm-pop"><strong style="color:${cat.color}">${cat.ico} ${cat.full}${Number.isFinite(Number(p.stamina)) ? ` · ⚡${p.stamina}` : ''}${p.isRemote ? ' · ⚠远郊' : ''}</strong><span>${escHtml(p.name)}</span>${locNm ? `<div class="rm-pop-local">${escHtml(locNm)}</div>` : ''}${p.area ? `<div style="font-size:11.5px;color:#475569">📍 ${escHtml(p.area)}</div>` : ''}${approxTip}${assignBtns}<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><a href="${buildNavUrl(card, navQ)}" target="_blank" rel="noopener">📍 地图核实</a><button type="button" class="rm-pop-day-btn" data-rm-pick-coord="${encodeURIComponent(cl)}|${encodeURIComponent(p.name)}" style="font-size:11px;padding:2px 7px;border-color:#94a3b8;color:#334155">🎯 点图校准</button></div></div>`);
          }
          pmk.addTo(layerGroup);
          if (!markersByClean.has(cl)) markersByClean.set(cl, pmk);
          labelEntries.push({ marker: pmk, pt, nameLen: shortNm.length });
        });

        // 已按序多选 ≥2 处时，在地图上实时绘出顺路预览虚线
        if (selectedPoolIdx.length >= 2) {
          const selPts = selectedPoolIdx.map(idx => poolPtByIdx.get(idx)).filter(Boolean);
          if (selPts.length >= 2) {
            L.polyline(selPts, { color: '#7ef2d6', weight: 3.4, opacity: 0.92, dashArray: '6 5' }).addTo(layerGroup);
          }
        }
        const poolPill = wrapEl.querySelector('#rm-pool-pill');
        if (poolPill) poolPill.textContent = `○ 活动池 (${poolUnassignedCnt})`;
        renderBatchBar();
      }

      // 4. AI 推荐住宿候选片区直接投射到地图上，支持用户在地图端直观对比距离后一键敲定
      const stayCands = Array.isArray(ws.stayCandidates) ? ws.stayCandidates : [];
      stayCands.forEach((sc, si) => {
        if (!sc || !sc.area) return;
        const cl = cleanPlaceName(sc.area);
        const sLat = Number.isFinite(Number(sc.lat)) ? Number(sc.lat) : null;
        const sLng = Number.isFinite(Number(sc.lng)) ? Number(sc.lng) : null;
        const c = getCachedCoord(cl, isReasonableCoord(sLat, sLng, card) ? sLat : null, isReasonableCoord(sLat, sLng, card) ? sLng : null);
        if (!c) return;
        const pt = toDisplayCoord(c.lat, c.lng, useGcj02, c.coordSys);
        boundsPts.push(pt);
        const shortNm = formatMapLabel(sc.area, 10);
        const candIcon = L.divIcon({
          className: 'rm-pin-host',
          html: `<div class="rm-pin-wrap"><div class="rm-pin is-stay-cand">荐${si + 1}</div><span class="rm-pin-lbl is-stay-cand">🏨 ${escHtml(shortNm)}</span></div>`,
          iconSize: [34, 28],
          iconAnchor: [17, 14]
        });
        const recDays = Array.isArray(sc.dayNums) ? sc.dayNums.map(Number).filter(n => n >= 1 && n <= days) : [];
        const pickBtns = onPickStayCandidate ? `
          <div class="rm-pop-assign" style="flex-wrap:wrap">
            ${recDays.length ? `<button type="button" class="rm-pop-day-btn is-fill" data-rm-stay-pick="${si}:days:${recDays.join(',')}" style="border-color:#c084fc;background:#c084fc;color:#110b22;font-weight:800">✓ 设为 ${recDays.map(n => `D${n}`).join('/')} 住宿</button>` : ''}
            <button type="button" class="rm-pop-day-btn is-fill" data-rm-stay-pick="${si}:main:" style="border-color:#f6dc96;background:#f6dc96;color:#110b22;font-weight:800">✓ 设为全程主住宿</button>
            ${Array.from({ length: days }, (_, di) => {
              const dn = di + 1;
              return `<button type="button" class="rm-pop-day-btn is-fill" data-rm-stay-pick="${si}:day:${dn}" style="border-color:${DAY_COLORS[di % DAY_COLORS.length]};background:${DAY_COLORS[di % DAY_COLORS.length]}">D${dn}宿</button>`;
            }).join('')}
          </div>` : '';
        const smk = L.marker(pt, { icon: candIcon, zIndexOffset: 360 })
          .bindPopup(`<div class="rm-pop"><strong style="color:#d8b4fe">🏨 推荐住宿 ${si + 1}${sc.days ? ` · ${escHtml(sc.days)}` : ''}</strong><span>${escHtml(sc.area)}${sc.budgetTip ? `（${escHtml(sc.budgetTip)}）` : ''}</span>${sc.why ? `<div style="font-size:11.5px;color:#cbd5e1;margin-top:2px">${escHtml(sc.why)}</div>` : ''}${pickBtns}<a href="${buildNavUrl(card, (card.regionId !== 'china' && sc.localName) ? sc.localName : sc.area)}" target="_blank" rel="noopener">📍 地图核实位置</a></div>`);
        smk.addTo(layerGroup);
        labelEntries.push({ marker: smk, pt, nameLen: shortNm.length + 2 });
      });

      lastAllBoundsPts = boundsPts;
      if (shouldFit) fitActiveView();
      else setTimeout(refreshLabelVisibility, 60);

      // 跨区远距换宿自动预警条
      if (farStayDays.length) {
        stayAlertEl.hidden = false;
        const txtList = farStayDays.map(x => `D${x.day}(距主住宿约${x.km}km)`).join('、');
        stayAlertEl.innerHTML = `🏨 <strong>跨区换宿提醒：</strong>${txtList} 跨度较远，已自动断开折返连线，建议在当地单独预订住宿`;
      } else if (ws.multiStayAlert && !Object.values(dayHotels).some(Boolean)) {
        stayAlertEl.hidden = false;
        stayAlertEl.innerHTML = `🏨 <strong>换宿提示：</strong>${escHtml(ws.multiStayAlert)}`;
      } else {
        stayAlertEl.hidden = true;
      }

      const parts = [`已定位 ${locatedCnt} 处`];
      if (showDeck && poolUnassignedCnt > 0) parts.push(`待分配 ${poolUnassignedCnt} 处${multiMode ? ' · 点「＋」按序连选' : ''}`);
      if (hubNode) parts.push(`含${hubInfo.icon}枢纽`);
      if (mainHotelNode || Object.values(dayHotels).some(Boolean)) parts.push('含🏨住宿');
      if (approxCnt > 0) parts.push(`⚠ ${approxCnt} 处为估算坐标${useGcj02 ? '（配 AMAP_KEY 可精确到门口）' : ''}`);
      if (unlocatedCnt > 0) parts.push(`未定位 ${unlocatedCnt} 处`);
      if (relaxCnt > 0) parts.push(`自由活动 ${relaxCnt} 项`);
      statusEl.textContent = parts.join(' · ');

      if (pendingReopenClean) {
        const reopenMk = markersByClean.get(pendingReopenClean);
        pendingReopenClean = null;
        if (reopenMk && reopenMk.getPopup && reopenMk.getPopup()) {
          const pop = reopenMk.getPopup();
          if (pop.options) pop.options.autoPan = false;
          setTimeout(() => { if (!destroyed && map.hasLayer(reopenMk)) reopenMk.openPopup(); }, 0);
        }
      }
    }

    function togglePoolSelect(pi) {
      const pos = selectedPoolIdx.indexOf(pi);
      if (pos >= 0) selectedPoolIdx.splice(pos, 1);
      else selectedPoolIdx.push(pi);
      redrawLayers(false);
    }

    function renderCatBar() {
      if (!catPillsEl) return;
      const counts = {};
      const placedNames = new Set(stops.map(s => s.clean));
      stops.forEach(s => {
        if (s.skipGeo) return;
        const k = (s.cat && s.cat.key) || inferPlaceCategory(s.clean).key;
        counts[k] = (counts[k] || 0) + 1;
      });
      if (showDeck && Array.isArray(ws.placeDeck)) {
        ws.placeDeck.forEach(p => {
          if (!p || !p.name || p.isBuiltin) return;
          const cl = cleanPlaceName(p.name);
          if (!cl || SKIP_RE.test(cl) || placedNames.has(cl)) return;
          const k = inferPlaceCategory(p, cl).key;
          counts[k] = (counts[k] || 0) + 1;
        });
      }
      catPillsEl.innerHTML = [
        `<button type="button" class="rm-cat-pill ${activeCat === 'all' ? 'on' : ''}" data-rm-cat="all">全部分类</button>`,
        ...PLACE_CATS.map(c => {
          const n = counts[c.key] || 0;
          const isOn = activeCat === c.key;
          return `<button type="button" class="rm-cat-pill ${isOn ? 'on' : ''} ${n > 0 ? 'has-n' : ''}" data-rm-cat="${c.key}" style="${isOn ? `border-color:${c.color};background:${c.color}28;color:#fff` : ''}">${c.ico} ${c.label}${n > 0 ? ` <b>${n}</b>` : ''}</button>`;
        })
      ].join('');
      catPillsEl.querySelectorAll('[data-rm-cat]').forEach(btn => {
        btn.onclick = () => {
          const k = btn.dataset.rmCat;
          activeCat = (activeCat === k && k !== 'all') ? 'all' : k;
          redrawLayers(false);
        };
      });
      if (catAiBtn) {
        const curObj = PLACE_CAT_MAP[activeCat];
        catAiBtn.textContent = curObj ? `✦ AI补${curObj.ico}${curObj.label}` : '✦ AI按类补点';
        catAiBtn.classList.toggle('is-active', Boolean(curObj));
        catAiBtn.onclick = () => {
          if (onQuickRecommendCat) onQuickRecommendCat(curObj || null);
        };
      }
    }

    function renderBatchBar() {
      renderCatBar();
      if (!batchBarEl || !showDeck) return;
      if (multiBtn) {
        multiBtn.classList.toggle('on', multiMode);
        multiBtn.textContent = multiMode
          ? (selectedPoolIdx.length ? `☑ 连选(${selectedPoolIdx.length})` : '☑ 连选')
          : 'ℹ 详情';
      }
      if (!selectedPoolIdx.length) {
        batchBarEl.hidden = true;
        return;
      }
      batchBarEl.hidden = false;
      const deck = Array.isArray(ws.placeDeck) ? ws.placeDeck : [];
      const seqNames = selectedPoolIdx.map((pi, k) => {
        const p = deck[pi];
        return p ? `${k + 1}.${escHtml(formatMapLabel(p.name, 10))}` : '';
      }).filter(Boolean);
      batchBarEl.innerHTML = `
        <div class="rm-batch-top">
          <div class="rm-batch-seq">${seqNames.join(' → ')}</div>
          <div class="rm-batch-tools">
            <button type="button" class="rm-batch-clr" id="rm-batch-undo">撤回</button>
            <button type="button" class="rm-batch-clr" id="rm-batch-clr">清空</button>
          </div>
        </div>
        <div class="rm-batch-days">
          <span>按序放入：</span>
          ${Array.from({ length: days }, (_, di) => {
            const dn = di + 1;
            const lk = false;
            const dc = DAY_COLORS[di % DAY_COLORS.length];
            return `<button type="button" class="rm-pop-day-btn ${lk ? 'is-lk' : 'is-fill'}" data-rm-batch-day="${dn}" style="border-color:${dc};background:${lk ? '' : dc}" ${lk ? 'disabled' : ''}>${lk ? '🔒' : ''}D${dn}</button>`;
          }).join('')}
        </div>`;

      const undoBtn = batchBarEl.querySelector('#rm-batch-undo');
      if (undoBtn) undoBtn.onclick = () => { selectedPoolIdx.pop(); redrawLayers(false); };
      const clrBtn = batchBarEl.querySelector('#rm-batch-clr');
      if (clrBtn) clrBtn.onclick = () => { selectedPoolIdx = []; redrawLayers(false); };
      batchBarEl.querySelectorAll('[data-rm-batch-day]').forEach(btn => {
        btn.onclick = () => {
          const dn = Number(btn.dataset.rmBatchDay);
          const batch = selectedPoolIdx.map(i => deck[i]).filter(Boolean);
          if (!batch.length) return;
          selectedPoolIdx = [];
          if (onAssignBatch) onAssignBatch(batch, dn);
          else if (onAssignPlace) batch.forEach(p => onAssignPlace(p, dn));
        };
      });
    }

    // 绑定弹窗内「分配到 D1/D2…」「连选」与「改到 D1/D2…」点击事件
    map.on('popupopen', e => {
      const popEl = e.popup && e.popup.getElement();
      if (!popEl) return;
      popEl.querySelectorAll('.rm-pop a[href]').forEach(a => {
        a.onclick = ev => {
          const env = detectNavEnv();
          if (!env.isMobile) return;
          ev.preventDefault();
          ev.stopPropagation();
          const sp = popEl.querySelector('.rm-pop > span');
          const locEl = popEl.querySelector('.rm-pop-local');
          const q = (sp && sp.textContent) ? sp.textContent.trim() : '';
          const loc = (locEl && locEl.textContent) ? locEl.textContent.trim() : '';
          openNativeNav({ card, ws, query: q, localName: loc });
        };
      });
      popEl.querySelectorAll('[data-rm-assign]').forEach(btn => {
        btn.onclick = ev => {
          ev.stopPropagation();
          const [pi, dn] = btn.dataset.rmAssign.split(':').map(Number);
          const place = ws.placeDeck && ws.placeDeck[pi];
          if (place && onAssignPlace) {
            pendingReopenClean = cleanPlaceName(place.name);
            onAssignPlace(place, dn);
          }
        };
      });
      popEl.querySelectorAll('[data-rm-addsel]').forEach(btn => {
        btn.onclick = ev => {
          ev.stopPropagation();
          const pi = Number(btn.dataset.rmAddsel);
          map.closePopup();
          multiMode = true;
          if (!selectedPoolIdx.includes(pi)) selectedPoolIdx.push(pi);
          redrawLayers(false);
        };
      });
      popEl.querySelectorAll('[data-rm-toggle-day]').forEach(btn => {
        btn.onclick = ev => {
          ev.stopPropagation();
          const [encCl, encLbl, dnStr, addFlag] = String(btn.dataset.rmToggleDay || '').split('|');
          const cl = decodeURIComponent(encCl || '');
          const lbl = decodeURIComponent(encLbl || '');
          const dn = Number(dnStr);
          const shouldAdd = addFlag === '1';
          if (onToggleStopDay && cl && dn >= 1) {
            pendingReopenClean = cl;
            onToggleStopDay({ clean: cl, label: lbl }, dn, shouldAdd);
          }
        };
      });
      popEl.querySelectorAll('[data-rm-move]').forEach(btn => {
        btn.onclick = ev => {
          ev.stopPropagation();
          const [fromD, stopIdx, toD] = btn.dataset.rmMove.split(':').map(Number);
          if (onMoveStop) {
            map.closePopup();
            onMoveStop(fromD, stopIdx, toD);
          }
        };
      });
      popEl.querySelectorAll('[data-rm-pick-coord]').forEach(btn => {
        btn.onclick = ev => {
          ev.stopPropagation();
          const [encCl, encLbl] = String(btn.dataset.rmPickCoord || '').split('|');
          const cl = decodeURIComponent(encCl || '');
          const lbl = decodeURIComponent(encLbl || cl);
          if (!cl) return;
          pickingCoordFor = { clean: cl, label: lbl };
          map.closePopup();
          mapDiv.style.cursor = 'crosshair';
          statusEl.innerHTML = `<span style="color:#fde68a">🎯 校准模式：请在地图上点击「${escHtml(lbl)}」的准确位置</span> <button type="button" id="rm-cancel-pick" style="margin-left:8px;padding:1px 7px;border-radius:4px;border:1px solid rgba(255,255,255,.3);background:transparent;color:#fff;font-size:11px;cursor:pointer">取消</button>`;
          const cBtn = statusEl.querySelector('#rm-cancel-pick');
          if (cBtn) cBtn.onclick = () => { pickingCoordFor = null; mapDiv.style.cursor = ''; redrawLayers(false); };
        };
      });
      popEl.querySelectorAll('[data-rm-stay-pick]').forEach(btn => {
        btn.onclick = ev => {
          ev.stopPropagation();
          const [idxStr, mode, val] = btn.dataset.rmStayPick.split(':');
          const sc = Array.isArray(ws.stayCandidates) ? ws.stayCandidates[Number(idxStr)] : null;
          if (sc && onPickStayCandidate) {
            map.closePopup();
            const dayNums = mode === 'days' ? val.split(',').map(Number).filter(Boolean) : (mode === 'day' ? [Number(val)] : []);
            onPickStayCandidate(sc, mode === 'main' ? 'main' : 'days', dayNums);
          }
        };
      });
    });

    map.on('click', ev => {
      if (!pickingCoordFor || !ev || !ev.latlng) return;
      const { clean, label } = pickingCoordFor;
      pickingCoordFor = null;
      mapDiv.style.cursor = '';
      const prev = (ws.geoCache && ws.geoCache[clean]) || {};
      ws.geoCache[clean] = {
        ...prev,
        lat: Number(ev.latlng.lat.toFixed(6)),
        lng: Number(ev.latlng.lng.toFixed(6)),
        coordSys: useGcj02 ? 'gcj02' : 'wgs84',
        src: 'manual',
        gisChecked: true,
        localChecked: true
      };
      if (onPersist) onPersist();
      redrawLayers(false);
      if (typeof showToast === 'function') showToast(`✓ 已校准「${label}」的地图位置`);
    });

    // 绑定天数切换、多选开关与全屏按钮（全屏时将容器临时挂载至 document.body，彻底规避 iOS Safari 滚动区 fixed 裁切）
    wrapEl.querySelectorAll('[data-rm-day]').forEach(btn => {
      btn.onclick = () => {
        activeDay = Number(btn.dataset.rmDay);
        wrapEl.querySelectorAll('[data-rm-day]').forEach(b => b.classList.toggle('on', Number(b.dataset.rmDay) === activeDay));
        redrawLayers(true);
        if (onDayFilter) onDayFilter(activeDay);
      };
    });
    if (multiBtn) {
      multiBtn.onclick = () => {
        multiMode = !multiMode;
        if (multiMode) {
          map.closePopup();
          if (activeDay > 0) {
            activeDay = 0;
            wrapEl.querySelectorAll('[data-rm-day]').forEach(b => b.classList.toggle('on', Number(b.dataset.rmDay) === 0));
          }
        } else {
          selectedPoolIdx = [];
        }
        redrawLayers(false);
      };
    }
    const restoreWrapHome = () => {
      if (wrapEl.parentNode !== hostEl && hostEl.isConnected) {
        hostEl.appendChild(wrapEl);
      }
    };
    if (regeoBtn) {
      regeoBtn.onclick = () => {
        if (geocoding) return;
        // 清除当前行程的估算/旧缓存，强制重新向服务端高德/OSM 精确定位
        Object.keys(ws.geoCache || {}).forEach(k => {
          const v = ws.geoCache[k];
          if (v && typeof v === 'object') v.gisChecked = false;
        });
        geocodeMissing(true, true);
      };
    }
    expBtn.onclick = () => {
      isFullscreen = !isFullscreen;
      if (isFullscreen) {
        document.body.appendChild(wrapEl);
        wrapEl.classList.add('is-full');
      } else {
        wrapEl.classList.remove('is-full');
        restoreWrapHome();
      }
      expBtn.textContent = isFullscreen ? '✕ 收起' : '⤢ 放大';
      setTimeout(() => { map.invalidateSize(); fitActiveView(); }, 80);
    };

    // 先立刻用已有坐标 / 缓存渲染一遍，再后台用高德 POI / OSM 真实地理库精校升级
    setTimeout(() => { if (!destroyed) { map.invalidateSize(); redrawLayers(true); } }, 80);

    let geocoding = false;
    async function geocodeMissing(fitAfter, forceRegeo = false) {
      if (destroyed || geocoding) return;
      const queue = [];
      const isOverseas = card.regionId !== 'china';
      const needsLookup = name => {
        const hit = ws.geoCache[name];
        if (!(hit && typeof hit === 'object' && isReasonableCoord(hit.lat, hit.lng, card, true))) return true;
        if (hit.src === 'manual') return false;
        if (forceRegeo && hit.src !== 'amap') return true;
        // 尚未经真实地理库（高德/Wikipedia/OSM）校验过的 AI 估算坐标，自动送服务端升级精校
        if ((hit.src === 'ai' || hit.src === 'ai_geo' || hit.src === 'ai_approx' || !hit.src) && !hit.gisChecked) return true;
        return isOverseas && !hit.localName && !hit.localChecked;
      };
      if (hotelName && needsLookup(cleanPlaceName(hotelName))) {
        queue.push({ clean: cleanPlaceName(hotelName), query: hotelName });
      }
      Object.values(ws.dayHotels || {}).forEach(dh => {
        const cl = cleanPlaceName(dh);
        if (cl && needsLookup(cl) && !queue.some(q => q.clean === cl)) {
          queue.push({ clean: cl, query: dh });
        }
      });
      (Array.isArray(ws.stayCandidates) ? ws.stayCandidates : []).forEach(sc => {
        if (!sc || !sc.area) return;
        const cl = cleanPlaceName(sc.area);
        if (!cl) return;
        if (sc.lat != null && sc.lng != null && isReasonableCoord(Number(sc.lat), Number(sc.lng), card) && !ws.geoCache[cl]) {
          ws.geoCache[cl] = { lat: Number(sc.lat), lng: Number(sc.lng), localName: sc.localName || '', coordSys: 'wgs84', src: 'ai' };
        }
        if (needsLookup(cl) && !queue.some(q => q.clean === cl)) {
          queue.push({ clean: cl, query: sc.localName || sc.area, localName: sc.localName || '' });
        }
      });
      if (hubInfo && needsLookup(cleanPlaceName(hubInfo.name)) && !queue.some(q => q.clean === cleanPlaceName(hubInfo.name))) {
        queue.push({ clean: cleanPlaceName(hubInfo.name), query: hubInfo.localName || hubInfo.name, localName: hubInfo.localName || '' });
      }
      stops.forEach(s => {
        if (s.skipGeo) return;
        if (s.seedLat != null && s.seedLng != null && !ws.geoCache[s.clean]) {
          ws.geoCache[s.clean] = { lat: s.seedLat, lng: s.seedLng, localName: s.localName || '', coordSys: 'wgs84', src: 'ai' };
        }
        if (needsLookup(s.clean) && !queue.some(q => q.clean === s.clean)) {
          const cachedLoc = (ws.geoCache[s.clean] && ws.geoCache[s.clean].localName) || s.localName || '';
          queue.push({ clean: s.clean, query: cachedLoc || s.mapQuery || s.clean, localName: cachedLoc, mapQuery: s.mapQuery || '' });
        }
      });
      if (showDeck && Array.isArray(ws.placeDeck)) {
        ws.placeDeck.forEach(p => {
          if (!p || !p.name || p.isBuiltin) return;
          const cl = cleanPlaceName(p.name);
          if (!cl || SKIP_RE.test(cl)) return;
          if (p.lat != null && p.lng != null && isReasonableCoord(Number(p.lat), Number(p.lng), card, Boolean(p.isRemote)) && !ws.geoCache[cl]) {
            const gSrc = String(p.geoSrc || 'ai_approx');
            const isVerified = ['amap', 'wiki', 'osm', 'photon', 'manual', 'pool'].includes(gSrc);
            ws.geoCache[cl] = {
              lat: Number(p.lat),
              lng: Number(p.lng),
              coordSys: p.coordSys === 'gcj02' ? 'gcj02' : 'wgs84',
              src: gSrc,
              gisChecked: isVerified,
              localChecked: Boolean(p.localName),
              localName: p.localName || ''
            };
          }
          if (needsLookup(cl) && !queue.some(q => q.clean === cl)) {
            const cachedLoc = (ws.geoCache[cl] && ws.geoCache[cl].localName) || p.localName || '';
            queue.push({ clean: cl, query: cachedLoc || p.mapQuery || cl, localName: cachedLoc, mapQuery: p.mapQuery || '', isRemote: Boolean(p.isRemote) });
          }
        });
      }
      if (!queue.length) return;
      geocoding = true;
      statusEl.textContent = `正在为 ${queue.length} 处地点校验精确坐标…`;

      // 第一步：批量走服务端精准定位（国内优先高德真实 POI，海外优先当地原名直连 OSM/Photon 精校）
      let changed = false;
      try {
        const resBatch = await geocodeBatchViaAI(queue, card);
        const aiMap = (resBatch && resBatch.map) || {};
        if (destroyed) return;
        const remain = [];
        queue.forEach(item => {
          if (aiMap[item.clean]) {
            ws.geoCache[item.clean] = aiMap[item.clean];
            changed = true;
          } else {
            // 标记已尝试过真实地理库校验，避免重复死循环请求
            if (ws.geoCache[item.clean] && typeof ws.geoCache[item.clean] === 'object') {
              ws.geoCache[item.clean].gisChecked = true;
            }
            remain.push(item);
          }
        });
        if (changed && !destroyed) {
          if (onPersist) onPersist();
          redrawLayers(fitAfter);
        }

        // 第二步：仅对未命中项走浏览器端 Photon/OSM 兜底（海外透传当地原名）
        for (const item of remain.slice(0, 6)) {
          if (destroyed) return;
          const hit = await geocodePlace(item.query, card, item.localName);
          if (hit) {
            ws.geoCache[item.clean] = { ...hit, coordSys: 'wgs84', gisChecked: true };
            changed = true;
            if (!destroyed) redrawLayers(fitAfter);
          }
          await new Promise(r => setTimeout(r, 200));
        }
        if (changed && onPersist) onPersist();
        if (!destroyed) redrawLayers(fitAfter);
      } finally {
        geocoding = false;
      }
    }
    geocodeMissing(true);

    return {
      refreshData() {
        if (destroyed) return;
        stops = extractStops(card, ws, isJMode);
        hotelName = (ws.bookings && ws.bookings.hotel) ? String(ws.bookings.hotel).trim() : '';
        hubInfo = extractHubInfo(card, ws, stops);
        map.invalidateSize();
        redrawLayers(false);
        geocodeMissing(false);
      },
      focusStop(dayNum, idx) {
        if (destroyed) return;
        if (activeDay !== 0 && activeDay !== dayNum) {
          activeDay = dayNum;
          wrapEl.querySelectorAll('[data-rm-day]').forEach(b => b.classList.toggle('on', Number(b.dataset.rmDay) === activeDay));
          redrawLayers(false);
        }
        const entry = markersByKey.get(`${dayNum}:${idx}`);
        if (entry) {
          map.flyTo(entry.pt, Math.max(map.getZoom(), 14), { duration: 0.45 });
          entry.marker.openPopup();
        }
      },
      destroy() {
        destroyed = true;
        wrapEl.classList.remove('is-full');
        if (wrapEl.parentNode === document.body) wrapEl.remove();
        try { map.remove(); } catch (_) {}
      }
    };
  }

  return {
    mount,
    DAY_COLORS,
    haversineKm,
    recommendTransit,
    computeZones,
    extractStops,
    extractHubInfo,
    cleanPlaceName,
    formatMapLabel,
    buildNavUrl,
    openNativeNav,
    openRideHailing,
    getNavEntry,
    getNavPrefLabel,
    PLACE_CATS,
    inferPlaceCategory,
    isReasonableCoord
  };
})();
