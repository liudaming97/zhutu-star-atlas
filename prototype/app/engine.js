/* 《铸途星图》核心玩法状态机：海克斯三选一 / 单槽刷新 / 在途铸模 / 柔性倒计时 / 觉醒炫彩 / 补登 / 15星线羁绊 */
const STORAGE_KEY = 'zhu_tu_atlas_save_v1';

const TIER_META = {
  stone:   { name: '岩石 · 周末池', short: '岩石', latin: 'PETRA',    slots: 2,  days: 14,  extendDays: 7,   castText: '粗岩素坯 · 待启程' },
  bronze:  { name: '青铜 · 短假池', short: '青铜', latin: 'AES',      slots: 1,  days: 30,  extendDays: 15,  castText: '青铜铸模 · 待启程' },
  silver:  { name: '白银 · 长假池', short: '白银', latin: 'ARGENTUM', slots: 1,  days: 90,  extendDays: 45,  castText: '白银素坯 · 待启程' },
  gold:    { name: '黄金 · 超长假池', short: '黄金', latin: 'AURUM',  slots: 1,  days: 365, extendDays: 180, castText: '纯金铸模 · 待启程' },
  diamond: { name: '钻石 · 人生级', short: '钻石', latin: 'ADAMAS',   slots: 99, days: 0,   extendDays: 0,   noDeadline: true, selfPick: true, castText: '星钻原胚 · 人生远征' }
};

const CAT_META = {
  nature:     { label: '风光', icon: '▲', book: '山海志' },
  resort:     { label: '度假', icon: '≈', book: '栖居录' },
  culture:    { label: '人文', icon: '◈', book: '遗迹卷' },
  metropolis: { label: '都市', icon: '✦', book: '都会册' }
};

const BUDGET_ORDER = { B1: 1, B2: 2, B3: 3, B4: 4 };

const AtlasEngine = (() => {
  const baseCards = window.ATLAS_DB.cards;
  let cards = [...baseCards];
  let cardMap = Object.fromEntries(cards.map(c => [c.id, c]));

  function rebuildCardIndex() {
    const customs = (state && Array.isArray(state.customCards)) ? state.customCards : [];
    cards = [...baseCards, ...customs];
    cardMap = Object.fromEntries(cards.map(c => [c.id, c]));
  }

  function defaultSave() {
    const now = new Date();
    return {
      profile: {
        initialized: false, name: '星图行者', originCity: '上海',
        planStyle: 'P', staminaLevel: 'mid', budgetTier: 'B3',
        destPrefs: [], canDrive: false, createdAt: null
      },
      enabledPacks: [],       // ['pack_oceania', ...]
      customCards: [],        // 玩家自建的非库内足迹卡片
      binders: [],            // 自定义主题策展展柜 [{ id, title, desc, cardIds:[], createdAt }]
      tokens: { recast: 3, extend: 3 },
      lastRefillYM: `${now.getFullYear()}-${now.getMonth() + 1}`,
      smallLitCounter: 0,
      activeSlots: [],        // [{ uid, cardId, tier, lockedAt, deadlineAt, extendedCount, plan }]
      collection: {},         // { [cardId]: { status:'lit', litOrigin, unlockedChromaIds:[], equippedChromaId:null, logs:[], shelvedCount:0 } }
      shelvedLog: [],         // [{ cardId, date }]
      draft: null             // { poolKey, month, tierFilter, options:[{cardId, rerolled}], seenIds:[] }
    };
  }

  let state = load();
  rebuildCardIndex();
  if (migrateDedupAndTiers(state)) {
    save();
  }
  if (typeof PhotoVault !== 'undefined' && PhotoVault.migrateStatePhotos(state)) {
    save();
  }

  function migrateDedupAndTiers(s) {
    const dedup = (window.ATLAS_DB && window.ATLAS_DB.dedupMap) || {};
    let changed = false;
    // 1. 迁移旧去重拓展包卡 ID 到保留主卡
    Object.keys(dedup).forEach(oldId => {
      const newId = dedup[oldId];
      if (s.collection && s.collection[oldId]) {
        if (!s.collection[newId]) s.collection[newId] = s.collection[oldId];
        delete s.collection[oldId];
        changed = true;
      }
      if (Array.isArray(s.activeSlots)) {
        s.activeSlots.forEach(sl => {
          if (sl.cardId === oldId) { sl.cardId = newId; changed = true; }
        });
      }
      if (Array.isArray(s.binders)) {
        s.binders.forEach(b => {
          if (Array.isArray(b.cardIds) && b.cardIds.includes(oldId)) {
            b.cardIds = [...new Set(b.cardIds.map(id => (id === oldId ? newId : id)))];
            changed = true;
          }
        });
      }
    });
    // 2. 同步在途卡最新品阶（如升级为钻石卡后自动取消倒计时）并去重同 cardId 槽位
    if (Array.isArray(s.activeSlots)) {
      const seen = new Set();
      const next = [];
      s.activeSlots.forEach(sl => {
        const c = cardMap[sl.cardId];
        if (!c || seen.has(sl.cardId)) { changed = true; return; }
        seen.add(sl.cardId);
        if (sl.tier !== c.tier) {
          sl.tier = c.tier;
          if (c.tier === 'diamond') sl.deadlineAt = null;
          changed = true;
        }
        next.push(sl);
      });
      if (next.length !== s.activeSlots.length) s.activeSlots = next;
    }
    return changed;
  }

  function load() {
    try {
      const parsed = (typeof StorageAdapter !== 'undefined')
        ? StorageAdapter.read()
        : JSON.parse(localStorage.getItem(STORAGE_KEY) || 'null');
      if (!parsed) return defaultSave();
      const s = Object.assign(defaultSave(), parsed);
      s.profile = Object.assign(defaultSave().profile, parsed.profile || {});
      if (!s.profile.planStyle) s.profile.planStyle = 'P';
      if (!s.profile.staminaLevel) s.profile.staminaLevel = 'mid';
      if (!s.profile.budgetTier) s.profile.budgetTier = 'B3';
      if (!Array.isArray(s.profile.destPrefs)) s.profile.destPrefs = [];
      if (typeof s.profile.canDrive !== 'boolean') s.profile.canDrive = false;
      if (!Array.isArray(s.enabledPacks)) s.enabledPacks = [];
      if (s.enabledPacks.includes('pack_americas')) {
        s.enabledPacks = [...new Set(s.enabledPacks.filter(x => x !== 'pack_americas').concat(['pack_northamerica', 'pack_southamerica']))];
      }
      if (!Array.isArray(s.customCards)) s.customCards = [];
      if (!parsed.profile && (Object.keys(s.collection || {}).length || (s.activeSlots || []).length)) {
        s.profile.initialized = true;
      }
      const now = new Date();
      const ym = `${now.getFullYear()}-${now.getMonth() + 1}`;
      if (s.lastRefillYM !== ym) {
        s.tokens.recast = Math.max(s.tokens.recast, 2);
        s.tokens.extend = Math.max(s.tokens.extend, 2);
        s.lastRefillYM = ym;
      }
      return s;
    } catch { return defaultSave(); }
  }

  function save() {
    if (typeof StorageAdapter !== 'undefined') StorageAdapter.write(state);
    else { try { localStorage.setItem(STORAGE_KEY, JSON.stringify(state)); } catch {} }
  }

  function getCard(id) { return cardMap[id]; }
  function getCol(id) { return state.collection[id] || null; }
  function isActive(id) { return state.activeSlots.some(s => s.cardId === id); }
  function getActiveByTier(tier) { return state.activeSlots.filter(s => s.tier === tier); }

  function getActiveRuneForMonth(card, month) {
    if (!card.runes || !card.runes.length) return null;
    return card.runes.find(r => r.activeMonths && r.activeMonths.includes(month)) || null;
  }

  function getPacks() { return window.ATLAS_DB.packs || []; }
  function isPackEnabled(packId) { return state.enabledPacks.includes(packId); }
  function enablePack(packId) {
    if (!state.enabledPacks.includes(packId)) { state.enabledPacks.push(packId); save(); }
    return { ok: true };
  }
  function disablePack(packId) {
    state.enabledPacks = state.enabledPacks.filter(id => id !== packId);
    state.draft = null;
    save();
    return { ok: true };
  }
  function isCardUnlockedByPack(c, include3Star = false) {
    if (c.packId) return isPackEnabled(c.packId);
    return include3Star || c.isDefaultActive;
  }

  // 构建当前有效候选池（默认严格排除所有已点亮/补录地点；当季限定可开启 allowRevisitChroma 重游刷未解锁炫彩；支持 customIds 语义定制池）
  function getEligiblePool({ poolKey, month, include3Star, maxBudget, cats, seasonalTier, allowRevisitChroma = false, customIds = null }) {
    if (poolKey === 'custom') {
      const idSet = new Set(Array.isArray(customIds) ? customIds : []);
      if (!idSet.size) return [];
      return cards.filter(c => {
        if (!idSet.has(c.id)) return false;
        if (isActive(c.id)) return false;
        const col = getCol(c.id);
        return !(col && col.status === 'lit');
      });
    }
    return cards.filter(c => {
      if (isActive(c.id)) return false;
      if (!isCardUnlockedByPack(c, include3Star)) return false;
      if (maxBudget && BUDGET_ORDER[c.budgetBand] > BUDGET_ORDER[maxBudget]) return false;
      if (cats && cats.length && !cats.includes(c.category)) return false;

      const col = getCol(c.id);
      const isLit = !!(col && col.status === 'lit');
      const activeRune = getActiveRuneForMonth(c, month);

      if (poolKey === 'seasonal') {
        if (!activeRune) return false;
        if (seasonalTier && seasonalTier !== 'all' && c.tier !== seasonalTier) return false;
        if (isLit) {
          if (!allowRevisitChroma) return false;
          if ((col.unlockedChromaIds || []).includes(activeRune.id)) return false;
        }
        return true;
      } else {
        if (c.tier !== poolKey) return false;
        if (poolKey !== 'diamond' && c.seasonMode === 'exclusive_only' && !activeRune) return false;
        if (isLit) return false;
        return true;
      }
    });
  }

  function weightedPick(pool, month, excludeSet, prefer5Star = false) {
    const avail = pool.filter(c => !excludeSet.has(c.id));
    if (!avail.length) return null;
    const pf = (state && state.profile) || {};
    const prefs = Array.isArray(pf.destPrefs) ? pf.destPrefs : [];
    const maxB = BUDGET_ORDER[pf.budgetTier] || 3;
    // 综合当季物候、五星优先与「通用旅行人画像」温和加权（不硬锁死卡池，自然贴合口味）
    const weights = avail.map(c => {
      let w = getActiveRuneForMonth(c, month) ? 1.35 : 1.0;
      if (prefer5Star && c.stars === 5) w *= 8.0;
      if (prefs.length && prefs.includes(c.category)) w *= 1.65;
      if (c.budgetBand && BUDGET_ORDER[c.budgetBand] > maxB) w *= 0.55;
      if (!pf.canDrive && /自驾/.test(`${c.transportNote || ''} ${(c.softTags || []).join(' ')}`)) w *= 0.72;
      return w;
    });
    const sum = weights.reduce((a, b) => a + b, 0);
    let r = Math.random() * sum;
    for (let i = 0; i < avail.length; i++) {
      r -= weights[i];
      if (r <= 0) return avail[i];
    }
    return avail[avail.length - 1];
  }

  function startHexDraw(filterCfg) {
    const pool = getEligiblePool(filterCfg);
    if (pool.length < 3) {
      return { ok: false, msg: `当前条件下仅剩 ${pool.length} 张候选卡（不足 3 张），请放宽筛选。` };
    }
    const picked = [];
    const seen = new Set();
    for (let i = 0; i < 3; i++) {
      const c = weightedPick(pool, filterCfg.month, seen, !!filterCfg.prefer5Star);
      if (c) { picked.push({ cardId: c.id, rerolled: false }); seen.add(c.id); }
    }
    state.draft = { filterCfg, options: picked, seenIds: [...seen] };
    save();
    return { ok: true, draft: state.draft, poolSize: pool.length };
  }

  function rerollSlot(slotIdx) {
    if (!state.draft || !state.draft.options[slotIdx] || state.draft.options[slotIdx].rerolled) {
      return { ok: false, msg: '该槽位已用完本次轮换。' };
    }
    const pool = getEligiblePool(state.draft.filterCfg);
    const seen = new Set(state.draft.seenIds);
    const next = weightedPick(pool, state.draft.filterCfg.month, seen, !!state.draft.filterCfg.prefer5Star);
    if (!next) return { ok: false, msg: '星池中暂无更多可替换坐标。' };
    state.draft.options[slotIdx] = { cardId: next.id, rerolled: true };
    state.draft.seenIds.push(next.id);
    save();
    return { ok: true, card: next };
  }

  function recastAll() {
    if (!state.draft) return { ok: false, msg: '当前无选卡台。' };
    if (state.tokens.recast <= 0) return { ok: false, msg: '星盘重铸令不足。点亮卡片或下月初将自动补发。' };
    const filterCfg = state.draft.filterCfg;
    const pool = getEligiblePool(filterCfg);
    if (pool.length < 3) {
      return { ok: false, msg: `当前条件下仅剩 ${pool.length} 张候选卡，无法重铸。` };
    }
    const prevSeen = new Set(state.draft.seenIds || []);
    const curShown = new Set((state.draft.options || []).map(o => o.cardId));

    // 优先全部避开本轮已出现过的所有卡片；若全新卡片不足 3 张，则至少严格避开当前屏正在展示的 3 张
    const picked = [];
    const pickedIds = new Set();
    const excludeFirst = new Set(prevSeen);
    for (let i = 0; i < 3; i++) {
      const c = weightedPick(pool, filterCfg.month, excludeFirst, !!filterCfg.prefer5Star);
      if (c) { picked.push({ cardId: c.id, rerolled: false }); excludeFirst.add(c.id); pickedIds.add(c.id); }
    }
    if (picked.length < 3) {
      const excludeCur = new Set([...curShown, ...pickedIds]);
      while (picked.length < 3) {
        const c = weightedPick(pool, filterCfg.month, excludeCur, !!filterCfg.prefer5Star);
        if (!c) break;
        picked.push({ cardId: c.id, rerolled: false });
        excludeCur.add(c.id);
        pickedIds.add(c.id);
      }
    }
    if (!picked.length || (picked.length < 3 && pool.length <= 3)) {
      return { ok: false, msg: '当前筛选星池仅有这 3 处目的地，无需重铸，可放宽筛选条件。' };
    }
    // 池子极大时延续 seenIds 避免连刷回环；池子见底循环时重置为仅记本轮新出 3 张
    const nextSeen = (prevSeen.size + pickedIds.size >= pool.length) ? [...pickedIds] : [...prevSeen, ...pickedIds];
    state.draft = { filterCfg, options: picked, seenIds: nextSeen };
    state.tokens.recast--;
    save();
    return { ok: true, draft: state.draft };
  }

  function lockCard(cardId) {
    const c = getCard(cardId);
    if (!c) return { ok: false, msg: '卡片不存在。' };
    if (isActive(cardId)) return { ok: false, msg: `【${c.title}】已在星仪契约台中。` };
    const meta = TIER_META[c.tier] || TIER_META.gold;
    if (!meta.noDeadline && getActiveByTier(c.tier).length >= meta.slots) {
      return { ok: false, msg: `【${meta.name}】在途卡槽已满（上限 ${meta.slots} 槽），请先点亮或暂封归匣后再锁新卡。` };
    }
    const now = Date.now();
    state.activeSlots.push({
      uid: `${cardId}_${now}`,
      cardId,
      tier: c.tier,
      lockedAt: now,
      deadlineAt: meta.noDeadline ? null : (now + meta.days * 86400000),
      extendedCount: 0
    });
    state.draft = null;
    save();
    return { ok: true };
  }

  function storePhotos(list) {
    if (!Array.isArray(list)) return [];
    const arr = list.slice(0, 6);
    if (typeof PhotoVault === 'undefined') return arr;
    return arr.map(p => (typeof p === 'string' && p.startsWith('data:image/')) ? PhotoVault.savePhoto(p) : p).filter(Boolean);
  }
  function resolvePhoto(val) {
    if (typeof PhotoVault !== 'undefined') return PhotoVault.resolve(val);
    return val || '';
  }
  function getCardPhotos(cardId) {
    const col = getCol(cardId);
    if (!col || !col.logs) return [];
    const out = [];
    col.logs.forEach(lg => {
      (lg.photos || []).forEach(p => {
        const url = resolvePhoto(p);
        if (url) out.push(url);
      });
    });
    return out;
  }

  function buildDefaultMilestones(card) {
    const isLong = card.tier === 'diamond' || card.tier === 'gold' || card.tier === 'silver';
    const needVisa = card.regionId && card.regionId !== 'china';
    if (isLong) {
      const list = [];
      if (needVisa) list.push({ id: 'ms_visa', offsetDays: 60, title: '核查护照有效期与办理签证', owner: '我', done: false });
      list.push(
        { id: 'ms_flight', offsetDays: 45, title: '监控并锁定往返大交通机票', owner: '我', done: false },
        { id: 'ms_hotel',  offsetDays: 30, title: '预订核心地段酒店 / 特色宿', owner: '我', done: false },
        { id: 'ms_gear',   offsetDays: 14, title: '备好保险 / 境外流量 eSIM / 路线微调', owner: '我', done: false },
        { id: 'ms_pack',   offsetDays: 3,  title: '核对天气、换汇与行李清单', owner: '我', done: false }
      );
      return list;
    }
    return [
      { id: 'ms_train', offsetDays: 14, title: '锁定高铁票 / 机票或规划自驾路线', owner: '我', done: false },
      { id: 'ms_stay',  offsetDays: 7,  title: '预订特色民宿与心仪餐厅', owner: '我', done: false },
      { id: 'ms_pack',  offsetDays: 1,  title: '轻装打包、查实时天气与微仪式道具', owner: '我', done: false }
    ];
  }

  function saveSlotPlan(cardId, plan) {
    const slot = state.activeSlots.find(s => s.cardId === cardId);
    if (!slot) return { ok: false, msg: '该卡片尚未加入浇筑契约。' };
    slot.plan = Object.assign({}, slot.plan || {}, plan);
    save();
    return { ok: true, plan: slot.plan };
  }

  function getSlotPlan(cardId) {
    const slot = state.activeSlots.find(s => s.cardId === cardId);
    return (slot && slot.plan) || null;
  }

  function getSlotWorkspace(cardId) {
    const card = getCard(cardId);
    const slot = state.activeSlots.find(s => s.cardId === cardId);
    if (!card) return null;
    const base = (slot && slot.plan) ? slot.plan : {};
    const ws = Object.assign({}, base, {
      startDate: base.startDate || '',
      departTime: base.departTime || '',
      readyToDepart: !!base.readyToDepart,
      setupConfirmed: !!base.setupConfirmed,
      days: base.days || card.minDays,
      leaveCount: base.leaveCount != null ? base.leaveCount : 0,
      hitRuneLabel: base.hitRuneLabel || null,
      companions: Object.assign({ count: 1, mode: '独行', members: ['我'], budgetPerPerson: card.budgetCNY }, base.companions || {}),
      milestones: Array.isArray(base.milestones) && base.milestones.length ? base.milestones : buildDefaultMilestones(card),
      dayItems: Array.isArray(base.dayItems) ? base.dayItems : null,
      dayLocked: (base.dayLocked && typeof base.dayLocked === 'object') ? Object.assign({}, base.dayLocked) : {},
      placeDeck: Array.isArray(base.placeDeck) ? [...base.placeDeck] : [],
      geoCache: (base.geoCache && typeof base.geoCache === 'object') ? Object.assign({}, base.geoCache) : {},
      dayHotels: (base.dayHotels && typeof base.dayHotels === 'object') ? Object.assign({}, base.dayHotels) : {},
      dayStayTips: (base.dayStayTips && typeof base.dayStayTips === 'object') ? Object.assign({}, base.dayStayTips) : {},
      multiStayAlert: base.multiStayAlert || '',
      tripPrefs: Object.assign({ hotelMode: '', stayOrder: '', focusTags: [], note: '' }, base.tripPrefs || {}),
      tripDraft: (base.tripDraft && typeof base.tripDraft === 'object') ? base.tripDraft : { checked: {}, photos: [], notes: [] },
      bookings: Object.assign({ transport: '', hotel: '', notes: '' }, base.bookings || {}),
      jSchedule: Array.isArray(base.jSchedule) ? base.jSchedule : [],
      jExpenses: Array.isArray(base.jExpenses) ? base.jExpenses : []
    });
    return ws;
  }

  function updateSlotWorkspace(cardId, patch) {
    const slot = state.activeSlots.find(s => s.cardId === cardId);
    if (!slot) return { ok: false, msg: '请先选定此卡加入在途浇筑，即可保存筹备进度。' };
    const cur = getSlotWorkspace(cardId);
    slot.plan = Object.assign({}, cur, patch);
    save();
    return { ok: true, plan: slot.plan };
  }

  function getSlotProgress(slot) {
    if (!slot) return { done: 0, total: 0, pct: 0, msDone: 0, msTotal: 0, lockedDays: 0, totalDays: 0, bookDone: 0, bookTotal: 0, hasTrans: false, hasHotel: false, allReady: false, nextTask: null, daysUntil: null };
    const card = getCard(slot.cardId);
    const ms = (slot.plan && Array.isArray(slot.plan.milestones) && slot.plan.milestones.length)
      ? slot.plan.milestones
      : (card ? buildDefaultMilestones(card) : []);
    const msDone = ms.filter(m => m.done).length;
    const msTotal = ms.length;
    const totalDays = Math.max(1, Number(slot.plan && slot.plan.days) || (card ? card.minDays : 2) || 2);
    const lockedMap = (slot.plan && slot.plan.dayLocked && typeof slot.plan.dayLocked === 'object') ? slot.plan.dayLocked : {};
    let lockedDays = 0;
    for (let d = 1; d <= totalDays; d++) {
      if (lockedMap[d] || lockedMap[String(d)]) lockedDays++;
    }
    const bk = (slot.plan && slot.plan.bookings) || {};
    const hasTrans = Boolean(String(bk.transport || '').trim());
    const hasHotel = Boolean(String(bk.hotel || '').trim());
    const bookTotal = totalDays >= 2 ? 2 : 1;
    const bookDone = (hasTrans ? 1 : 0) + (totalDays >= 2 && hasHotel ? 1 : 0);

    const done = msDone + lockedDays + bookDone;
    const total = Math.max(1, msTotal + totalDays + bookTotal);
    const pct = Math.round((done / total) * 100);
    const allReady = (msTotal > 0 && msDone === msTotal && lockedDays === totalDays && bookDone === bookTotal);
    const nextTask = (!hasTrans ? { title: '填入往返大交通信息' } : null)
      || (totalDays >= 2 && !hasHotel ? { title: '填入核心下榻住宿' } : null)
      || ms.find(m => !m.done)
      || (lockedDays < totalDays ? { title: `待敲定第 ${Array.from({ length: totalDays }, (_, i) => i + 1).find(d => !(lockedMap[d] || lockedMap[String(d)])) || 1} 天行程` } : null);
    let daysUntil = null;
    if (slot.plan && slot.plan.startDate) {
      const target = new Date(slot.plan.startDate + 'T00:00:00').getTime();
      const today = new Date(); today.setHours(0, 0, 0, 0);
      daysUntil = Math.ceil((target - today.getTime()) / 86400000);
    }
    return { done, total, pct, msDone, msTotal, lockedDays, totalDays, bookDone, bookTotal, hasTrans, hasHotel, allReady, nextTask, daysUntil };
  }

  function extendSlot(uid) {
    const slot = state.activeSlots.find(s => s.uid === uid);
    if (!slot) return { ok: false, msg: '未找到在途卡槽。' };
    const meta = TIER_META[slot.tier] || TIER_META.gold;
    if (meta.noDeadline || !slot.deadlineAt) return { ok: false, msg: '钻石人生级目标无期限限制，无需延期。' };
    if (slot.extendedCount >= 2) return { ok: false, msg: '单张契约最多启用 2 次缓期封蜡。' };
    if (state.tokens.extend <= 0) return { ok: false, msg: '缓期封蜡（延期令）不足。' };
    slot.deadlineAt += meta.extendDays * 86400000;
    slot.extendedCount++;
    state.tokens.extend--;
    save();
    return { ok: true, addedDays: meta.extendDays };
  }

  function shelveSlot(uid) {
    const idx = state.activeSlots.findIndex(s => s.uid === uid);
    if (idx === -1) return { ok: false };
    const [slot] = state.activeSlots.splice(idx, 1);
    state.shelvedLog.push({ cardId: slot.cardId, date: new Date().toISOString().slice(0, 10) });
    if (state.collection[slot.cardId]) {
      state.collection[slot.cardId].shelvedCount = (state.collection[slot.cardId].shelvedCount || 0) + 1;
    }
    save();
    return { ok: true, card: getCard(slot.cardId) };
  }

  function rewardAfterLit(tier) {
    let rewardMsg = '';
    if (tier === 'silver' || tier === 'gold' || tier === 'diamond') {
      const key = state.tokens.recast <= state.tokens.extend ? 'recast' : 'extend';
      if (state.tokens[key] < 6) {
        state.tokens[key]++;
        rewardMsg = `赠送 1 枚【${key === 'recast' ? '星盘重铸令' : '缓期封蜡'}】`;
      }
    } else {
      state.smallLitCounter = (state.smallLitCounter || 0) + 1;
      if (state.smallLitCounter >= 2) {
        state.smallLitCounter = 0;
        const key = state.tokens.recast <= state.tokens.extend ? 'recast' : 'extend';
        if (state.tokens[key] < 6) {
          state.tokens[key]++;
          rewardMsg = `累计点亮2张石/铜卡，赠送 1 枚【${key === 'recast' ? '星盘重铸令' : '缓期封蜡'}】`;
        }
      }
    }
    return rewardMsg;
  }

  function lightUpCard({ uid = null, cardId, dateStr, actualBudget, actualDays = null, companions = '', personalNote, stampTag, photos = [], photoSpots = [], isBackfill = false }) {
    const c = getCard(cardId);
    if (!c) return { ok: false, msg: '卡片不存在。' };
    if (uid) {
      const idx = state.activeSlots.findIndex(s => s.uid === uid);
      if (idx !== -1) state.activeSlots.splice(idx, 1);
    }
    const month = dateStr ? parseInt(dateStr.split('-')[1], 10) : (new Date().getMonth() + 1);
    const hitRune = getActiveRuneForMonth(c, month);

    const prev = state.collection[cardId] || {
      status: 'lit',
      litOrigin: isBackfill ? 'memory_backfill' : 'contract_lit',
      unlockedChromaIds: [],
      equippedChromaId: null,
      logs: [],
      shelvedCount: 0
    };
    prev.status = 'lit';
    if (!isBackfill) prev.litOrigin = 'contract_lit';

    let unlockedRune = null;
    if (hitRune && !prev.unlockedChromaIds.includes(hitRune.id)) {
      prev.unlockedChromaIds.push(hitRune.id);
      prev.equippedChromaId = hitRune.id;
      unlockedRune = hitRune;
    }
    prev.logs.unshift({
      date: dateStr || new Date().toISOString().slice(0, 10),
      actualBudgetCNY: actualBudget ? Number(actualBudget) : null,
      actualDays: actualDays ? Number(actualDays) : null,
      companions: (companions || '').trim().slice(0, 16),
      personalNote: (personalNote || '').trim().slice(0, 60),
      stampTag: stampTag || '',
      photos: storePhotos(photos),
      photoSpots: Array.isArray(photoSpots) ? photoSpots.slice(0, 6) : [],
      litChromaId: hitRune ? hitRune.id : null,
      isBackfill
    });
    state.collection[cardId] = prev;
    if (state.draft && Array.isArray(state.draft.options) && state.draft.options.some(o => o.cardId === cardId)) {
      state.draft = null;
    }
    const rewardMsg = isBackfill ? '' : rewardAfterLit(c.tier);
    save();
    return { ok: true, unlockedRune, rewardMsg };
  }

  function updateLog(cardId, logIdx, patch) {
    const c = getCard(cardId);
    const col = state.collection[cardId];
    if (!c || !col || !col.logs || !col.logs[logIdx]) return { ok: false, msg: '未找到该条旅行档案。' };
    const old = col.logs[logIdx];
    const nextDate = patch.dateStr || old.date;
    const month = nextDate ? parseInt(nextDate.split('-')[1], 10) : (new Date().getMonth() + 1);
    const hitRune = getActiveRuneForMonth(c, month);

    col.logs[logIdx] = {
      ...old,
      date: nextDate,
      actualBudgetCNY: patch.actualBudget !== '' && patch.actualBudget != null ? Number(patch.actualBudget) : null,
      actualDays: patch.actualDays !== '' && patch.actualDays != null ? Number(patch.actualDays) : null,
      companions: (patch.companions || '').trim().slice(0, 16),
      personalNote: (patch.personalNote || '').trim().slice(0, 60),
      stampTag: patch.stampTag || '',
      photos: Array.isArray(patch.photos) ? storePhotos(patch.photos) : (old.photos || []),
      litChromaId: hitRune ? hitRune.id : null
    };

    let unlockedRune = null;
    if (hitRune && !col.unlockedChromaIds.includes(hitRune.id)) {
      col.unlockedChromaIds.push(hitRune.id);
      col.equippedChromaId = hitRune.id;
      unlockedRune = hitRune;
    }
    save();
    return { ok: true, unlockedRune };
  }

  function deleteLog(cardId, logIdx) {
    const col = state.collection[cardId];
    if (!col || !col.logs || col.logs.length <= 1) return { ok: false, msg: '至少需保留一条旅行档案记录。' };
    col.logs.splice(logIdx, 1);
    save();
    return { ok: true };
  }

  /* 误点亮卡片放归星池（彻底清空该地收藏与档案；若为自建足迹则同步移除自建卡） */
  function unlightCard(cardId) {
    const c = getCard(cardId);
    if (!c || !state.collection[cardId]) return { ok: false, msg: '该卡片未在收藏中。' };
    delete state.collection[cardId];
    if (c.isCustom) {
      state.customCards = (state.customCards || []).filter(x => x.id !== cardId);
      rebuildCardIndex();
    }
    save();
    return { ok: true, card: c };
  }

  /* 根据经纬度推算距出发母港(上海)球面距离、大区与推荐假期品阶 */
  function inferGeoMeta(lat, lng) {
    const rad = d => d * Math.PI / 180;
    const dLat = rad(lat - 31.23), dLng = rad(lng - 121.47);
    const a = Math.sin(dLat / 2) ** 2 + Math.cos(rad(31.23)) * Math.cos(rad(lat)) * Math.sin(dLng / 2) ** 2;
    const distKm = Math.round(6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a)));

    let regionId = 'china';
    if (lat < -8 && (lng > 110 || lng < -130)) regionId = 'oceania';
    else if (lng < -25 || lng > 165) regionId = 'americas';
    else if (lng >= -25 && lng <= 44 && lat >= 35) regionId = 'europe';
    else if (lng >= 44 && lng <= 165 && lat >= 53) regionId = 'europe';
    else if (lng >= -25 && lng <= 65 && lat < 35) regionId = 'meafrica';
    else if (lng >= 124 && lng <= 148 && lat >= 24 && lat <= 46) regionId = 'jpkr';
    else if (lng >= 68 && lng <= 132 && lat < 21.5) regionId = 'sea';

    let tier = 'stone', travelHours = 2.5, minDays = 2, budgetCNY = 1200, budgetBand = 'B1';
    if (distKm <= 380) {
      tier = 'stone'; travelHours = +(1.0 + distKm / 160).toFixed(1); minDays = 2; budgetCNY = 1200; budgetBand = 'B1';
    } else if (distKm <= 1600) {
      tier = 'bronze'; travelHours = +(3.2 + distKm / 420).toFixed(1); minDays = 3; budgetCNY = 3800; budgetBand = 'B2';
    } else if (distKm <= 4800) {
      tier = 'silver'; travelHours = +(5.5 + distKm / 700).toFixed(1); minDays = 6; budgetCNY = 9500; budgetBand = 'B3';
    } else {
      tier = 'gold'; travelHours = +(9.0 + distKm / 820).toFixed(1); minDays = 9; budgetCNY = 18000; budgetBand = 'B4';
    }
    return { distKm, regionId, tier, travelHours, minDays, budgetCNY, budgetBand };
  }

  /* 自建非库内足迹：自动定位落点、建卡并立即点亮入收藏与地图 */
  function addCustomFootprint({ title, subtitle = '', lat, lng, tier = null, category = 'culture', dateStr = '', actualBudget = null, actualDays = null, companions = '', personalNote = '', stampTag = '', photos = [] }) {
    const cleanTitle = (title || '').trim().slice(0, 18);
    if (!cleanTitle) return { ok: false, msg: '请填写地点名称。' };
    if (!Number.isFinite(lat) || !Number.isFinite(lng)) return { ok: false, msg: '请先通过自动定位或地图点选确认经纬度。' };

    const meta = inferGeoMeta(lat, lng);
    const useTier = TIER_META[tier] ? tier : meta.tier;
    const useCat = CAT_META[category] ? category : 'culture';
    const cid = `CUST_${Date.now().toString(36).toUpperCase()}`;
    const styleByCat = { nature: 'ST5', resort: 'ST4', culture: 'ST3', metropolis: 'ST2' };
    const cleanSub = (subtitle || '').trim().slice(0, 30) || `行者自建足迹 · 距${state.profile.originCity || '上海'}约 ${meta.distKm.toLocaleString()} km`;

    const customCard = {
      id: cid,
      title: cleanTitle,
      subtitle: cleanSub,
      tier: useTier,
      category: useCat,
      subTrack: 'CUSTOM',
      minDays: actualDays ? Number(actualDays) : meta.minDays,
      stars: 4,
      isDefaultActive: true,
      isCustom: true,
      regionId: meta.regionId,
      packId: null,
      lat: +Number(lat).toFixed(4),
      lng: +Number(lng).toFixed(4),
      travelHours: meta.travelHours,
      transportNote: `行者自建坐标 (${Number(lat).toFixed(2)}°, ${Number(lng).toFixed(2)}°)`,
      budgetCNY: actualBudget ? Number(actualBudget) : meta.budgetCNY,
      budgetBand: meta.budgetBand,
      seasonMode: 'none',
      bestSeason: '个人专属回忆',
      runes: [],
      highlight: cleanSub,
      softTags: ['自建足迹'],
      flavorText: (personalNote || '').trim() || `在${cleanTitle}留下的私人经纬——未在官方星图之上，却已铭刻行者足迹。`,
      ritualTask: '这张卡片由你的真实脚步亲手铸造。',
      art: (Array.isArray(photos) && photos.length) ? photos[0] : null,
      styleCode: styleByCat[useCat] || 'ST1'
    };

    if (!Array.isArray(state.customCards)) state.customCards = [];
    state.customCards.push(customCard);
    rebuildCardIndex();

    const litRes = lightUpCard({
      cardId: cid,
      dateStr: dateStr || new Date().toISOString().slice(0, 10),
      actualBudget, actualDays, companions, personalNote,
      stampTag: stampTag || '还会再来',
      photos,
      isBackfill: true
    });
    return { ok: true, card: customCard, litRes };
  }

  /* 行者角色建档与动态档案统计 */
  function initProfile({ name = '星图行者', originCity = '上海', planStyle = 'P', staminaLevel = 'mid', budgetTier = 'B3', destPrefs = [], canDrive = false, visitedIds = [] }) {
    state.profile = {
      initialized: true,
      name: (name || '星图行者').trim().slice(0, 14) || '星图行者',
      originCity: originCity || '上海',
      planStyle: planStyle === 'J' ? 'J' : 'P',
      staminaLevel: ['low', 'mid', 'high'].includes(staminaLevel) ? staminaLevel : 'mid',
      budgetTier: ['B2', 'B3', 'B4'].includes(budgetTier) ? budgetTier : 'B3',
      destPrefs: Array.isArray(destPrefs) ? destPrefs.slice(0, 6) : [],
      canDrive: !!canDrive,
      createdAt: state.profile.createdAt || new Date().toISOString().slice(0, 10)
    };
    const today = new Date().toISOString().slice(0, 10);
    visitedIds.forEach(cid => {
      const c = getCard(cid);
      if (!c || (state.collection[cid] && state.collection[cid].status === 'lit')) return;
      state.collection[cid] = {
        status: 'lit',
        litOrigin: 'memory_backfill',
        unlockedChromaIds: [],
        equippedChromaId: null,
        shelvedCount: 0,
        logs: [{ date: today, actualBudgetCNY: null, personalNote: '建档追忆足迹', stampTag: '还会再来', photos: [], litChromaId: null, isBackfill: true }]
      };
    });
    if (state.draft && Array.isArray(state.draft.options) && state.draft.options.some(o => visitedIds.includes(o.cardId))) {
      state.draft = null;
    }
    save();
    return { ok: true, profile: state.profile };
  }

  function updateProfile(patch) {
    state.profile = Object.assign({}, state.profile, patch, { initialized: true });
    if (state.profile.name) state.profile.name = state.profile.name.trim().slice(0, 14) || '星图行者';
    save();
    return { ok: true, profile: state.profile };
  }

  function getRegionLightStats() {
    const stats = {};
    ['china','jpkr','sea','europe','meafrica','oceania','americas'].forEach(r => {
      stats[r] = { lit: 0, total: 0, ratio: 0 };
    });
    cards.forEach(c => {
      const r = c.regionId || 'china';
      if (!stats[r]) stats[r] = { lit: 0, total: 0, ratio: 0 };
      const isLit = !!(state.collection[c.id] && state.collection[c.id].status === 'lit');
      if (isLit) stats[r].lit++;
      if (isCardUnlockedByPack(c, false)) stats[r].total++;
    });
    Object.values(stats).forEach(st => {
      st.ratio = st.total > 0 ? Math.min(1, st.lit / Math.max(4, Math.min(st.total, 12))) : 0;
    });
    return stats;
  }

  function getProfileStats() {
    const litEntries = Object.entries(state.collection).filter(([, v]) => v && v.status === 'lit');
    const litIds = litEntries.map(([k]) => k);
    const regionsLit = new Set(litIds.map(id => cardMap[id]?.regionId).filter(Boolean));
    const chromaCount = litEntries.reduce((acc, [, v]) => acc + ((v.unlockedChromaIds || []).length), 0);
    const photoCount = litEntries.reduce((acc, [, v]) => acc + (v.logs || []).reduce((a, lg) => a + ((lg.photos || []).length), 0), 0);
    const doneLines = computeLinkLines().filter(l => l.done);
    const title = doneLines.length
      ? doneLines[0].title
      : litIds.length >= 12 ? '环球星图铸造师'
      : litIds.length >= 5 ? '远方拾光者'
      : litIds.length >= 1 ? '启程初行者' : '星图见习生';
    return {
      profile: state.profile,
      litCount: litIds.length,
      activeCount: state.activeSlots.length,
      regionsLitCount: regionsLit.size,
      regionsLitList: [...regionsLit],
      chromaCount,
      photoCount,
      title,
      enabledPacksCount: state.enabledPacks.length
    };
  }

  function equipChroma(cardId, chromaId) {
    if (!state.collection[cardId]) return;
    state.collection[cardId].equippedChromaId = chromaId || null;
    save();
  }

  function computeLinkLines() {
    const litSet = new Set(Object.keys(state.collection).filter(id => state.collection[id].status === 'lit'));
    const dualCount = Object.values(state.collection).filter(x => x.unlockedChromaIds && x.unlockedChromaIds.length >= 2).length;
    const litTiers = new Set([...litSet].map(id => cardMap[id]?.tier).filter(Boolean));

    return window.ATLAS_DB.linkLines.map(ln => {
      if (ln.type === 'dual_chroma') {
        return { ...ln, current: dualCount, total: ln.count, done: dualCount >= ln.count };
      }
      if (ln.type === 'four_tiers') {
        return { ...ln, current: litTiers.size, total: 4, done: litTiers.size >= 4 };
      }
      const cur = ln.req.filter(id => litSet.has(id)).length;
      return { ...ln, current: cur, total: ln.req.length, done: cur >= ln.req.length };
    });
  }

  function seedDemoData() {
    state = defaultSave();
    rebuildCardIndex();
    state.profile = { initialized: true, name: '示范行者', originCity: '上海', createdAt: new Date().toISOString().slice(0, 10) };
    const now = Date.now();
    // 丰盛全真原画示范档：3 张在途浇筑（莫干山/京都/冰岛）+ 4 张已拥有高清藏品（苏州/东京春樱/黄山/敦煌）；杭州与乌镇留在池内待抽
    state.activeSlots = [
      { uid: 'S09_demo', cardId: 'S09', tier: 'stone',  lockedAt: now - 2 * 86400000,  deadlineAt: now + 12 * 86400000,  extendedCount: 0 },
      { uid: 'B03_demo', cardId: 'B03', tier: 'bronze', lockedAt: now - 5 * 86400000,  deadlineAt: now + 25 * 86400000,  extendedCount: 0 },
      { uid: 'G01_demo', cardId: 'G01', tier: 'diamond', lockedAt: now - 10 * 86400000, deadlineAt: null, extendedCount: 0 }
    ];
    state.collection = {
      S01: {
        status: 'lit', litOrigin: 'contract_lit', unlockedChromaIds: [], equippedChromaId: null, shelvedCount: 0,
        logs: [{ date: '2026-05-16', actualBudgetCNY: 1650, personalNote: '清晨七点半的留园，满池碧荷只闻水声', stampTag: '微雨', photos: [], litChromaId: null }]
      },
      B04: {
        status: 'lit', litOrigin: 'contract_lit', unlockedChromaIds: ['rune_1'], equippedChromaId: 'rune_1', shelvedCount: 0,
        logs: [{ date: '2026-04-03', actualBudgetCNY: 9600, personalNote: '目黑川夜樱下吃了一碗滚烫酱油拉面', stampTag: '独行', photos: [], litChromaId: 'rune_1' }]
      },
      B06: {
        status: 'lit', litOrigin: 'contract_lit', unlockedChromaIds: [], equippedChromaId: null, shelvedCount: 0,
        logs: [{ date: '2026-09-19', actualBudgetCNY: 3200, personalNote: '光明顶守到金色云海漫过绝壁奇松', stampTag: '徒步', photos: [], litChromaId: null }]
      },
      V01: {
        status: 'lit', litOrigin: 'contract_lit', unlockedChromaIds: [], equippedChromaId: null, shelvedCount: 0,
        logs: [{ date: '2026-10-04', actualBudgetCNY: 6800, personalNote: '第45窟彩塑静默千年，鸣沙山日落极暖', stampTag: '放晴', photos: [], litChromaId: null }]
      }
    };
    save();
  }

  function exportSaveJSON() {
    const photos = typeof PhotoVault !== 'undefined' ? PhotoVault.exportPhotoBundle(state) : {};
    return JSON.stringify({ app: 'zhu_tu_atlas', version: 2, exportedAt: new Date().toISOString(), data: state, photos }, null, 2);
  }

  async function exportSaveJSONAsync() {
    const photos = (typeof PhotoVault !== 'undefined' && PhotoVault.exportPhotoBundleAsync)
      ? await PhotoVault.exportPhotoBundleAsync(state)
      : (typeof PhotoVault !== 'undefined' ? PhotoVault.exportPhotoBundle(state) : {});
    return JSON.stringify({ app: 'zhu_tu_atlas', version: 2, exportedAt: new Date().toISOString(), data: state, photos }, null, 2);
  }

  function importSaveJSON(rawText) {
    try {
      const obj = JSON.parse(rawText);
      const data = obj && obj.data && obj.app === 'zhu_tu_atlas' ? obj.data : obj;
      if (!data || typeof data !== 'object' || (!data.collection && !data.profile)) {
        return { ok: false, msg: '文件不是有效的《铸途星图》存档格式。' };
      }
      if (obj && obj.photos && typeof PhotoVault !== 'undefined') PhotoVault.importPhotoBundle(obj.photos);
      if (typeof StorageAdapter !== 'undefined') StorageAdapter.write(data);
      else localStorage.setItem(STORAGE_KEY, JSON.stringify(data));
      state = load();
      if (typeof PhotoVault !== 'undefined') PhotoVault.migrateStatePhotos(state);
      rebuildCardIndex();
      save();
      return { ok: true, litCount: Object.values(state.collection || {}).filter(x => x.status === 'lit').length };
    } catch (e) {
      return { ok: false, msg: '存档解析失败，请确认文件完整未损坏。' };
    }
  }

  function getStorageUsageKB() {
    try {
      const s = localStorage.getItem(STORAGE_KEY) || '';
      const photoKB = typeof PhotoVault !== 'undefined' ? PhotoVault.getStats().kb : 0;
      return +(new Blob([s]).size / 1024 + photoKB).toFixed(1);
    } catch { return 0; }
  }

  function getBinders() {
    if (!Array.isArray(state.binders)) state.binders = [];
    return state.binders;
  }
  function saveBinder({ id = null, title, desc = '', cardIds = [] }) {
    if (!Array.isArray(state.binders)) state.binders = [];
    const clean = {
      id: id || `bd_${Date.now().toString(36)}`,
      title: (title || '我的主题展柜').trim().slice(0, 18),
      desc: (desc || '').trim().slice(0, 40),
      cardIds: [...new Set(cardIds)].slice(0, 6),
      createdAt: new Date().toISOString().slice(0, 10)
    };
    const idx = state.binders.findIndex(b => b.id === clean.id);
    if (idx >= 0) state.binders[idx] = clean;
    else state.binders.unshift(clean);
    save();
    return { ok: true, binder: clean };
  }
  function deleteBinder(id) {
    state.binders = (state.binders || []).filter(b => b.id !== id);
    save();
    return { ok: true };
  }

  function resetAll() { state = defaultSave(); rebuildCardIndex(); save(); }

  return {
    getState: () => state,
    getAllCards: () => cards,
    getCard, getCol, isActive, getActiveByTier, getActiveRuneForMonth,
    getPacks, isPackEnabled, enablePack, disablePack, isCardUnlockedByPack,
    getEligiblePool, startHexDraw, rerollSlot, recastAll,
    lockCard, saveSlotPlan, getSlotPlan, getSlotWorkspace, updateSlotWorkspace, getSlotProgress, buildDefaultMilestones,
    extendSlot, shelveSlot,
    lightUpCard, updateLog, deleteLog, unlightCard, equipChroma,
    resolvePhoto, getCardPhotos,
    getBinders, saveBinder, deleteBinder,
    inferGeoMeta, addCustomFootprint,
    exportSaveJSON, exportSaveJSONAsync, importSaveJSON, getStorageUsageKB,
    initProfile, updateProfile, getProfileStats, getRegionLightStats,
    computeLinkLines, seedDemoData, resetAll
  };
})();
