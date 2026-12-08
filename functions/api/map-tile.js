/* Cloudflare Pages Function: GET /api/map-tile?s=esri|esri_dark|amap&z=12&x=100&y=200
 * 同源地图瓦片代理（带 CORS 头与长缓存），确保前端导出路线长图/海报 Canvas 绘制真实底图零跨域污染
 * 国内走高德中文街道，海外与全球暗色底图走免 Key 的 Esri ArcGIS（规避 Carto API KEY REQUIRED 限制）
 */
export async function onRequest(context) {
  const { request } = context;
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method Not Allowed', { status: 405 });
  }
  const url = new URL(request.url);
  const src = (url.searchParams.get('s') || 'esri').toLowerCase();
  const z = Number(url.searchParams.get('z'));
  const x = Number(url.searchParams.get('x'));
  const y = Number(url.searchParams.get('y'));
  if (!Number.isInteger(z) || !Number.isInteger(x) || !Number.isInteger(y) || z < 0 || z > 19 || x < 0 || y < 0) {
    return new Response('Bad tile params', { status: 400 });
  }
  const subNum = ((x + y) % 4) + 1;
  let target = '';
  let fallback = '';
  if (src === 'amap') {
    target = `https://webrd0${subNum}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x=${x}&y=${y}&z=${z}`;
  } else if (src === 'esri_dark' || src === 'carto_dark') {
    target = `https://server.arcgisonline.com/ArcGIS/rest/services/Canvas/World_Dark_Gray_Base/MapServer/tile/${z}/${y}/${x}`;
    fallback = `https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/${z}/${y}/${x}`;
  } else {
    target = `https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/${z}/${y}/${x}`;
    fallback = `https://server.arcgisonline.com/ArcGIS/rest/services/World_Topo_Map/MapServer/tile/${z}/${y}/${x}`;
  }
  const headers = { 'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36' };
  if (src === 'amap') headers.Referer = 'https://www.amap.com/';

  const fetchTile = async (u) => {
    const ctrl = new AbortController();
    const tm = setTimeout(() => ctrl.abort(), 5000);
    return fetch(u, { signal: ctrl.signal, headers }).finally(() => clearTimeout(tm));
  };

  try {
    let resp = await fetchTile(target);
    if (!resp.ok && fallback) resp = await fetchTile(fallback);
    if (!resp.ok) return new Response('Tile upstream error', { status: 502 });
    const buf = await resp.arrayBuffer();
    return new Response(buf, {
      status: 200,
      headers: {
        'Content-Type': resp.headers.get('content-type') || 'image/jpeg',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=604800, immutable'
      }
    });
  } catch (_) {
    return new Response('Tile fetch failed', { status: 502 });
  }
}
