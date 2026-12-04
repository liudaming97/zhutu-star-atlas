/* 《铸途星图》神性工艺装饰组件：实装透明 PNG 高精灵边框 & 5★ 珠宝星冠（同步覆盖舞台大卡与典藏画廊） */
function normalizeCraftTier(tier) {
  return (tier === 'stone' || tier === 'bronze' || tier === 'silver' || tier === 'gold' || tier === 'diamond') ? tier : 'gold';
}
function craftAssetTier(t) {
  return t === 'diamond' ? 'silver' : t;
}

/* 5★ 雕塑级神性精灵星冠（破框悬浮于卡面顶部中央，带品阶辉光） */
function renderStarCrownSVG(cardId, tier) {
  const t = normalizeCraftTier(tier);
  const a = craftAssetTier(t);
  return `
  <div class="star-crown-wrap crown-${t}" aria-label="5星神性典藏星冠">
    <img class="craft-crown-img" src="../assets/craft_crown_${a}.webp" alt="" draggable="false" />
  </div>`;
}

/* 4★ / 5★ 角饰已由实体透明高精灵丝缕边框完整承载，不再叠画冗余扁平 SVG */
function renderCornerFiligrees() {
  return '';
}

/* 收藏画廊专用：微缩神性透明边框 + 5★ 微缩精灵星冠 */
function renderGalleryFrameOrnament(tier, stars, isLit) {
  const t = normalizeCraftTier(tier);
  const a = craftAssetTier(t);
  const crown = (stars >= 5 || t === 'diamond')
    ? `<div class="gal-mini-crown crown-${t}">
         <img src="../assets/craft_crown_${a}.webp" alt="" draggable="false" />
       </div>` : '';
  return `
    ${crown}
    <img class="gal-craft-frame frame-${t} ${isLit ? 'is-lit' : ''}" src="../assets/craft_frame_${a}.webp" alt="" aria-hidden="true" draggable="false" />`;
}

/* 舞台 3D 卡片五阶实体透明边框（石 / 仙青铜 / 星辉秘银 / 法师圣金 / 棱镜星钻） */
function renderBezelEngravingSVG(cardId, tier, stars) {
  const t = normalizeCraftTier(tier);
  const a = craftAssetTier(t);
  return `<img class="craft-frame-overlay frame-${t} ${stars >= 5 || t === 'diamond' ? 'is-5' : ''}" src="../assets/craft_frame_${a}.webp" alt="" aria-hidden="true" draggable="false" />`;
}
