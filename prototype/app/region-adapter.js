/* 《铸途星图》统一地区与终端适配层（Phase 2-C：收口国内外坐标/导航/底图差异） */
const RegionAdapter = (() => {
  function isChinaCard(card) {
    return Boolean(card && card.regionId === 'china');
  }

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

  function wgsToGcj(lat, lng) {
    if (outOfChina(lat, lng)) return [lat, lng];
    const a = 6378245.0, ee = 0.00669342162296594323;
    let dLat = _tLat(lng - 105.0, lat - 35.0);
    let dLng = _tLng(lng - 105.0, lat - 35.0);
    const radLat = (lat / 180.0) * Math.PI;
    let magic = Math.sin(radLat);
    magic = 1 - ee * magic * magic;
    const sqrtMagic = Math.sqrt(magic);
    dLat = (dLat * 180.0) / (((a * (1 - ee)) / (magic * sqrtMagic)) * Math.PI);
    dLng = (dLng * 180.0) / ((a / sqrtMagic) * Math.cos(radLat) * Math.PI);
    return [lat + dLat, lng + dLng];
  }

  function toDisplayCoord(lat, lng, useGcj02, coordSys = 'wgs84') {
    if (!useGcj02 || coordSys === 'gcj02' || outOfChina(lat, lng)) return [lat, lng];
    return wgsToGcj(lat, lng);
  }

  function buildNavUrl(card, query, lat = null, lng = null) {
    const q = String(query || '').trim();
    const cn = isChinaCard(card);
    if (cn) {
      if (Number.isFinite(Number(lat)) && Number.isFinite(Number(lng))) {
        const [gLat, gLng] = wgsToGcj(Number(lat), Number(lng));
        return `https://uri.amap.com/marker?position=${gLng.toFixed(6)},${gLat.toFixed(6)}&name=${encodeURIComponent(q || card.title)}&callnative=1`;
      }
      return `https://uri.amap.com/search?keyword=${encodeURIComponent(`${card.title} ${q}`.trim())}&callnative=1`;
    }
    if (Number.isFinite(Number(lat)) && Number.isFinite(Number(lng))) {
      return `https://www.google.com/maps/search/?api=1&query=${Number(lat).toFixed(6)},${Number(lng).toFixed(6)}`;
    }
    const base = card && card.localName ? `${q} ${card.localName}` : `${(card && card.title) || ''} ${q}`;
    return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(base.trim())}`;
  }

  function getExportTileSource(card) {
    return isChinaCard(card) ? 'amap' : 'esri';
  }

  return { isChinaCard, outOfChina, wgsToGcj, toDisplayCoord, buildNavUrl, getExportTileSource };
})();
