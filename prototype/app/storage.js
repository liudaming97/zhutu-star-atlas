/* 《铸途星图》统一存储适配层（StorageAdapter）+ IndexedDB 大容量照片仓库
   1. 照片脱离 localStorage（突破 5MB 上限，支持数百 MB 离线高清实拍图）
   2. 预留 StorageAdapter 接口，未来可 1 天无缝切换至 Cloudflare D1/R2 云端账号同步 */
const PhotoVault = (() => {
  const DB_NAME = 'zhutu_media_v1';
  const STORE = 'photos';
  const cache = new Map(); // idb://key -> dataUrl（同步渲染热缓存）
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

  function putRaw(id, dataUrl) {
    const ref = id.startsWith('idb://') ? id : `idb://${id}`;
    cache.set(ref, dataUrl);
    openDB().then(db => {
      if (!db) return;
      try {
        const tx = db.transaction(STORE, 'readwrite');
        tx.objectStore(STORE).put(dataUrl, ref);
      } catch {}
    });
    return ref;
  }

  function savePhoto(dataUrl) {
    if (!dataUrl || typeof dataUrl !== 'string') return '';
    if (isRef(dataUrl)) return dataUrl;
    const id = `p_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
    return putRaw(id, dataUrl);
  }

  function resolve(val) {
    if (!val) return '';
    if (isRef(val)) return cache.get(val) || '';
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
        req.onsuccess = e => {
          const cur = e.target.result;
          if (cur) {
            cache.set(cur.key, cur.value);
            n++;
            cur.continue();
          } else resolveAll(n);
        };
        req.onerror = () => resolveAll(n);
      } catch { resolveAll(0); }
    });
  }

  // 将旧存档中内联在 localStorage 的 base64 照片无感迁入 IndexedDB（含收藏与在途熔铸随拍），释放 localStorage 空间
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

  function exportPhotoBundle(stateObj) {
    const bundle = {};
    if (!stateObj) return bundle;
    const collectRef = p => {
      const ref = typeof p === 'string' ? p : (p && p.ref);
      if (isRef(ref) && cache.has(ref)) bundle[ref] = cache.get(ref);
    };
    if (stateObj.collection) {
      Object.values(stateObj.collection).forEach(col => {
        (col.logs || []).forEach(lg => {
          (lg.photos || []).forEach(collectRef);
        });
      });
    }
    if (Array.isArray(stateObj.activeSlots)) {
      stateObj.activeSlots.forEach(sl => {
        const photos = sl && sl.plan && sl.plan.onTrip && sl.plan.onTrip.photos;
        if (Array.isArray(photos)) photos.forEach(collectRef);
      });
    }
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
    cache.forEach(v => { bytes += (v ? v.length : 0); });
    return { count: cache.size, kb: Math.round(bytes / 1024) };
  }

  return { savePhoto, put: savePhoto, resolve, isRef, warmUp, migrateStatePhotos, exportPhotoBundle, importPhotoBundle, getStats };
})();

/* 统一状态存储适配器（默认本地 localStorage，未来可无缝替换为云端账号同步驱动） */
const StorageAdapter = (() => {
  const KEY = 'zhu_tu_atlas_save_v1';
  let quotaWarned = false;
  return {
    mode: 'local',
    read() {
      try {
        const raw = localStorage.getItem(KEY);
        return raw ? JSON.parse(raw) : null;
      } catch { return null; }
    },
    write(obj) {
      try {
        localStorage.setItem(KEY, JSON.stringify(obj));
      } catch (e) {
        if (!quotaWarned && typeof showToast === 'function') {
          quotaWarned = true;
          showToast('本地存储空间接近上限，建议导出星图存档备份', 3200);
        }
      }
    },
    clear() {
      try { localStorage.removeItem(KEY); } catch {}
    }
  };
})();
