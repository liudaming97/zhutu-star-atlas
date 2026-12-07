/* Cloudflare Pages Function: GET /api/map-tile?s=carto|amap&z=12&x=100&y=200
 * 同源地图瓦片代理（带 CORS 头与长缓存），确保前端导出路线长图/海报 Canvas 绘制真实底图零跨域污染
 */
export async function onRequest(context) {
  const { request } = context;
  if (request.method !== 'GET' && request.method !== 'HEAD') {
    return new Response('Method Not Allowed', { status: 405 });
  }
  const url = new URL(request.url);
  const src = (url.searchParams.get('s') || 'carto').toLowerCase();
  const z = Number(url.searchParams.get('z'));
  const x = Number(url.searchParams.get('x'));
  const y = Number(url.searchParams.get('y'));
  if (!Number.isInteger(z) || !Number.isInteger(x) || !Number.isInteger(y) || z < 0 || z > 19 || x < 0 || y < 0) {
    return new Response('Bad tile params', { status: 400 });
  }
  const sub = ['a', 'b', 'c', 'd'][(x + y) & 3];
  const subNum = ((x + y) % 4) + 1;
  let target = '';
  if (src === 'amap') {
    target = `https://webrd0${subNum}.is.autonavi.com/appmaptile?lang=zh_cn&size=1&scale=1&style=8&x=${x}&y=${y}&z=${z}`;
  } else if (src === 'carto_dark') {
    target = `https://${sub}.basemaps.cartocdn.com/dark_all/${z}/${x}/${y}@2x.png`;
  } else {
    target = `https://${sub}.basemaps.cartocdn.com/rastertiles/voyager/${z}/${x}/${y}@2x.png`;
  }
  try {
    const ctrl = new AbortController();
    const tm = setTimeout(() => ctrl.abort(), 5000);
    const resp = await fetch(target, {
      signal: ctrl.signal,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36',
        'Referer': src === 'amap' ? 'https://www.amap.com/' : 'https://zhutu-star-atlas.pages.dev/'
      }
    }).finally(() => clearTimeout(tm));
    if (!resp.ok) return new Response('Tile upstream error', { status: 502 });
    const buf = await resp.arrayBuffer();
    return new Response(buf, {
      status: 200,
      headers: {
        'Content-Type': resp.headers.get('content-type') || 'image/png',
        'Access-Control-Allow-Origin': '*',
        'Cache-Control': 'public, max-age=604800, immutable'
      }
    });
  } catch (_) {
    return new Response('Tile fetch failed', { status: 502 });
  }
}
