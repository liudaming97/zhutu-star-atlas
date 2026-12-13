/* 《铸途星图》统一存储适配层（Phase 1-B：Blob 零堆内存暴涨 + 防抖持久化防主线程卡顿）
   1. 照片在 IndexedDB 存紧凑二进制 Blob（比 Base64 省 33% 空间），内存仅保留 ~60B ObjectURL 句柄，彻底消灭 iOS Safari OOM 白屏
   2. 预留 StorageAdapter 接口，支持防抖合并写入 + 页面隐藏/离开前强制落盘 */
const PhotoVault = (() => {
  const DB_NAME = 'zhutu_media_v1';
  const STORE = 'photos';
  const urlCache = new Map();  // idb://key -> blob:https://... (轻量句柄，不占 JS 堆内存)
  const sizeCache = new Map(); // idb://key -> byteLength
  let dbPromise = null;

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise(resolve => {
      if (typeof indexedDB === 'undefined') return resolve(null);
      try {
        const req = indexedDB.open(DB_NAME, 1);
        req.onupgradeneeded = e => {
          const db = e.target.result;
          if (!db.objectStoreNames.contains(STORE)) db.createObjectStore(STORE);
        };
        req.onsuccess = () => resolve(req.result);
        req.onerror = () => resolve(null);
      } catch { resolve(null); }
    });
    return dbPromise;
  }

  function isRef(val) {
    return typeof val === 'string' && val.startsWith('idb://');
  }

  function dataUrlToBlob(dataUrl) {
    try {
      const idx = dataUrl.indexOf(',');
      if (idx < 0) return null;
      const meta = dataUrl.slice(5, idx);
      const mime = (meta.split(';')[0] || 'image/jpeg').trim();
      const bin = atob(dataUrl.slice(idx + 1));
      const u8 = new Uint8Array(bin.length);
      for (let i = 0; i < bin.length; i++) u8[i] = bin.charCodeAt(i);
      return new Blob([u8], { type: mime });
    } catch { return null; }
  }

  function blobToDataUrl(blob) {
    return new Promise(resolve => {
      if (!blob) return resolve('');
      if (typeof blob === 'string') return resolve(blob);
      try {
        const fr = new FileReader();
        fr.onload = () => resolve(String(fr.result || ''));
        fr.onerror = () => resolve('');
        fr.readAsDataURL(blob);
      } catch { resolve(''); }
    });
  }

  function bindUrl(ref, blobOrStr) {
    const prev = urlCache.get(ref);
    if (prev && prev.startsWith('blob:')) {
      try { URL.revokeObjectURL(prev); } catch {}
    }
    if (blobOrStr instanceof Blob) {
      sizeCache.set(ref, blobOrStr.size);
      const u = URL.createObjectURL(blobOrStr);
      urlCache.set(ref, u);
      return u;
    }
    if (typeof blobOrStr === 'string' && blobOrStr.startsWith('data:image/')) {
      const b = dataUrlToBlob(blobOrStr);
      if (b) {
        sizeCache.set(ref, b.size);
        const u = URL.createObjectURL(b);
        urlCache.set(ref, u);
        return u;
      }
      sizeCache.set(ref, blobOrStr.length);
      urlCache.set(ref, blobOrStr);
      return blobOrStr;
    }
    return '';
  }

  function putRaw(id, dataOrBlob) {
    const ref = id.startsWith('idb://') ? id : `idb://${id}`;
    const blob = (dataOrBlob instanceof Blob) ? dataOrBlob
      : (typeof dataOrBlob === 'string' && dataOrBlob.startsWith('data:image/') ? dataUrlToBlob(dataOrBlob) : null);
    bindUrl(ref, blob || dataOrBlob);
    openDB().then(db => {
      if (!db) return;
      try {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put(blob || dataOrBlob, ref);
      } catch {}
    });
    return ref;
  }

  function savePhoto(dataUrl) {
    if (!dataUrl) return '';
    if (typeof dataUrl === 'string' && isRef(dataUrl)) return dataUrl;
    const id = `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    return putRaw(id, dataUrl);
  }

  function resolve(val) {
    if (!val) return '';
    if (isRef(val)) return urlCache.get(val) || '';
    return val;
  }

  async function warmUp() {
    const db = await openDB();
    if (!db) return 0;
    return new Promise(resolveAll => {
      try {
        const tx = db.transaction(STORE, 'readonly');
        const st = tx.objectStore(STORE);
        const req = st.openCursor();
        let n = 0;
        const legacyUpgrade = [];
        req.onsuccess = e => {
          const cur = e.target.result;
          if (cur) {
            const k = cur.key, v = cur.value;
            bindUrl(k, v);
            if (typeof v === 'string' && v.startsWith('data:image/')) {
              const b = dataUrlToBlob(v);
              if (b) legacyUpgrade.push([k, b]);
            }
            n++;
            cur.continue();
          } else {
            // 后台静默把旧 Base64 条目升级为紧凑二进制 Blob（立省 33% 磁盘）
            if (legacyUpgrade.length) {
              try {
                const wtx = db.transaction(STORE, 'readwrite');
                const wst = wtx.objectStore(STORE);
                legacyUpgrade.forEach(([k, b]) => wst.put(b, k));
              } catch {}
            }
            resolveAll(n);
          }
        };
        req.onerror = () => resolveAll(n);
      } catch { resolveAll(0); }
    });
  }

  // 将旧存档中内联在 localStorage 的 base64 照片无感迁入 IndexedDB，释放 localStorage 空间
  function migrateStatePhotos(stateObj) {
    if (!stateObj) return false;
    let changed = false;
    if (stateObj.collection) {
      Object.values(stateObj.collection).forEach(col => {
        if (!col || !Array.isArray(col.logs)) return;
        col.logs.forEach(lg => {
          if (!lg || !Array.isArray(lg.photos)) return;
          lg.photos = lg.photos.map(p => {
            if (typeof p === 'string' && p.startsWith('data:image/')) {
              changed = true;
              return savePhoto(p);
            }
            return p;
          });
        });
      });
    }
    if (Array.isArray(stateObj.activeSlots)) {
      stateObj.activeSlots.forEach(sl => {
        const photos = sl && sl.plan && sl.plan.onTrip && sl.plan.onTrip.photos;
        if (!Array.isArray(photos)) return;
        sl.plan.onTrip.photos = photos.map(p => {
          if (typeof p === 'string' && p.startsWith('data:image/')) {
            changed = true;
            return savePhoto(p);
          }
          if (p && typeof p === 'object' && typeof p.ref === 'string' && p.ref.startsWith('data:image/')) {
            changed = true;
            return { ...p, ref: savePhoto(p.ref) };
          }
          return p;
        });
      });
    }
    return changed;
  }

  function collectStateRefs(stateObj) {
    const refs = new Set();
    if (!stateObj) return refs;
    const add = p => {
      const ref = typeof p === 'string' ? p : (p && p.ref);
      if (isRef(ref)) refs.add(ref);
    };
    if (stateObj.collection) {
      Object.values(stateObj.collection).forEach(col => {
        (col.logs || []).forEach(lg => { (lg.photos || []).forEach(add); });
      });
    }
    if (Array.isArray(stateObj.activeSlots)) {
      stateObj.activeSlots.forEach(sl => {
        const photos = sl && sl.plan && sl.plan.onTrip && sl.plan.onTrip.photos;
        if (Array.isArray(photos)) photos.forEach(add);
      });
    }
    return refs;
  }

  function exportPhotoBundle(stateObj) {
    const bundle = {};
    collectStateRefs(stateObj).forEach(ref => {
      const u = urlCache.get(ref);
      if (u && u.startsWith('data:image/')) bundle[ref] = u;
    });
    return bundle;
  }

  async function exportPhotoBundleAsync(stateObj) {
    const bundle = {};
    const refs = [...collectStateRefs(stateObj)];
    if (!refs.length) return bundle;
    const db = await openDB();
    if (!db) return exportPhotoBundle(stateObj);
    await Promise.all(refs.map(ref => new Promise(res => {
      try {
        const tx = db.transaction(STORE, 'readonly');
        const req = tx.objectStore(STORE).get(ref);
        req.onsuccess = async () => {
          const val = req.result;
          if (val) {
            const dUrl = await blobToDataUrl(val);
            if (dUrl) bundle[ref] = dUrl;
          }
          res();
        };
        req.onerror = () => res();
      } catch { res(); }
    })));
    return bundle;
  }

  function importPhotoBundle(bundle) {
    if (!bundle || typeof bundle !== 'object') return;
    Object.entries(bundle).forEach(([k, v]) => {
      if (typeof v === 'string' && v.startsWith('data:image/')) putRaw(k, v);
    });
  }

  function getStats() {
    let bytes = 0;
    sizeCache.forEach(b => { bytes += (b || 0); });
    return { count: urlCache.size, kb: Math.round(bytes / 1024) };
  }

  return { savePhoto, put: savePhoto, resolve, isRef, warmUp, migrateStatePhotos, exportPhotoBundle, exportPhotoBundleAsync, importPhotoBundle, getStats };
})();

/* 统一状态存储适配器（120ms 防抖合并写入 + 离页前强制同步落盘，消灭高频操作主线程卡顿） */
const StorageAdapter = (() => {
  const KEY = 'zhu_tu_atlas_save_v1';
  let quotaWarned = false;
  let pendingObj = null;
  let flushTimer = 0;

  function flushNow() {
    if (flushTimer) { clearTimeout(flushTimer); flushTimer = 0; }
    if (!pendingObj) return;
    const obj = pendingObj;
    pendingObj = null;
    try {
      localStorage.setItem(KEY, JSON.stringify(obj));
    } catch (e) {
      if (!quotaWarned && typeof showToast === 'function') {
        quotaWarned = true;
        showToast('本地存储空间接近上限，建议导出星图存档备份', 3200);
      }
    }
  }

  window.addEventListener('pagehide', flushNow);
  window.addEventListener('beforeunload', flushNow);
  document.addEventListener('visibilitychange', () => { if (document.hidden) flushNow(); });

  return {
    mode: 'local',
    read() {
      try {
        const raw = localStorage.getItem(KEY);
        return raw ? JSON.parse(raw) : null;
      } catch { return null; }
    },
    write(obj, immediate = false) {
      pendingObj = obj;
      if (immediate) flushNow();
      else if (!flushTimer) flushTimer = setTimeout(flushNow, 120);
      if (typeof CloudSync !== 'undefined' && CloudSync.isEnabled()) {
        CloudSync.schedulePush(obj);
      }
    },
    flush: flushNow,
    clear() {
      pendingObj = null;
      if (flushTimer) { clearTimeout(flushTimer); flushTimer = 0; }
      try { localStorage.removeItem(KEY); } catch {}
    }
  };
})();

/* Phase 2-A：Cloudflare D1 云端静默同步引擎（Local-First · 乐观锁防冲突 · 跨设备 12 位同步码） */
const CloudSync = (() => {
  const CODE_KEY = 'zhutu_sync_code_v1';
  const REV_KEY = 'zhutu_sync_rev_v1';
  const AT_KEY = 'zhutu_sync_at_v1';
  let pushTimer = 0;
  let pendingData = null;
  let lastHash = '';
  let syncing = false;

  function getCode() {
    try { return localStorage.getItem(CODE_KEY) || ''; } catch { return ''; }
  }
  function setCode(code) {
    const clean = String(code || '').trim().toUpperCase();
    try {
      if (clean) localStorage.setItem(CODE_KEY, clean);
      else { localStorage.removeItem(CODE_KEY); localStorage.removeItem(REV_KEY); localStorage.removeItem(AT_KEY); }
    } catch {}
    return clean;
  }
  function getRev() {
    try { return Number(localStorage.getItem(REV_KEY)) || 0; } catch { return 0; }
  }
  function setMeta(rev, at) {
    try {
      localStorage.setItem(REV_KEY, String(rev || 0));
      localStorage.setItem(AT_KEY, String(at || Date.now()));
    } catch {}
  }
  function getLastAt() {
    try { return Number(localStorage.getItem(AT_KEY)) || 0; } catch { return 0; }
  }
  function generateCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    const arr = new Uint8Array(12);
    if (window.crypto && crypto.getRandomValues) crypto.getRandomValues(arr);
    else for (let i = 0; i < 12; i++) arr[i] = Math.floor(Math.random() * 256);
    const s = Array.from(arr, b => chars[b % chars.length]).join('');
    return `ZT-${s.slice(0, 4)}-${s.slice(4, 8)}-${s.slice(8, 12)}`;
  }
  function deviceHint() {
    const ua = navigator.userAgent || '';
    if (/iPhone|iPad/i.test(ua)) return 'iOS';
    if (/Android/i.test(ua)) return 'Android';
    if (/Mac/i.test(ua)) return 'macOS';
    return 'Desktop';
  }
  function quickHash(str) {
    let h = 2166136261;
    for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
    return (h >>> 0).toString(36);
  }

  async function apiCall(payload) {
    const r = await fetch('/api/sync', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(payload)
    });
    const j = await r.json().catch(() => ({ ok: false, msg: `HTTP ${r.status}` }));
    return { status: r.status, ...j };
  }

  async function pushNow(dataObj, { force = false, silent = false } = {}) {
    const code = getCode();
    if (!code || !dataObj || syncing) return { ok: false, skipped: true };
    const raw = JSON.stringify(dataObj);
    const h = quickHash(raw);
    if (!force && h === lastHash && getRev() > 0) return { ok: true, unchanged: true, rev: getRev() };
    syncing = true;
    try {
      const res = await apiCall({ action: 'push', syncCode: code, baseRev: getRev(), force, deviceHint: deviceHint(), data: dataObj });
      if (res.ok) {
        lastHash = h;
        setMeta(res.rev, res.updatedAt);
        return res;
      }
      if (res.code === 'CONFLICT' && !silent && typeof showToast === 'function') {
        showToast(`云端已有更新版本 (v${res.serverRev})，可在设置中拉取合并`, 3200);
      }
      return res;
    } catch (e) {
      return { ok: false, msg: (e && e.message) || '网络异常' };
    } finally {
      syncing = false;
    }
  }

  async function pullNow(codeOverride = '') {
    const code = String(codeOverride || getCode()).trim().toUpperCase();
    if (!code) return { ok: false, msg: '请先输入同步码' };
    try {
      const res = await apiCall({ action: 'pull', syncCode: code });
      if (res.ok && res.found && res.data) {
        setCode(code);
        setMeta(res.rev, res.updatedAt);
        lastHash = quickHash(JSON.stringify(res.data));
      }
      return res;
    } catch (e) {
      return { ok: false, msg: (e && e.message) || '拉取失败' };
    }
  }

  function schedulePush(dataObj) {
    pendingData = dataObj;
    if (pushTimer) clearTimeout(pushTimer);
    pushTimer = setTimeout(() => {
      pushTimer = 0;
      if (pendingData) pushNow(pendingData, { silent: true });
    }, 2500);
  }

  async function bootSyncCheck(onCloudNewer) {
    const code = getCode();
    if (!code || !navigator.onLine) return;
    try {
      const st = await apiCall({ action: 'status', syncCode: code });
      if (st.ok && st.found && st.rev > getRev()) {
        const pulled = await pullNow(code);
        if (pulled.ok && pulled.data && typeof onCloudNewer === 'function') onCloudNewer(pulled.data, pulled.rev);
      }
    } catch (_) {}
  }

  return {
    isEnabled: () => Boolean(getCode()),
    getCode, setCode, getRev, getLastAt, generateCode,
    pushNow, pullNow, schedulePush, bootSyncCheck
  };
})();
