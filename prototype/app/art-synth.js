/* 多彩万花筒星图卡面引擎：已出图用高清真原画，其余按6大水彩/壁画/浮世流派生成精致多层水彩星图插画 */
const STYLE_PALETTES = {
  ST1: { sky1: '#d9f2e6', sky2: '#89ccb3', mid: '#3a8c7e', fg: '#194a46', acc: '#f9dc84', cloud: '#fffaf0' }, // 青绿设色水彩
  ST2: { sky1: '#ffab85', sky2: '#e8536a', mid: '#31448c', fg: '#18214d', acc: '#ffe072', cloud: '#ffe5d9' }, // 明艳新浮世绘
  ST3: { sky1: '#2d68b8', sky2: '#d45832', mid: '#1e7360', fg: '#2b1b12', acc: '#fad165', cloud: '#fff0c8' }, // 盛唐重彩贴金
  ST4: { sky1: '#6be6ee', sky2: '#2296de', mid: '#135494', fg: '#0c2c59', acc: '#ffd972', cloud: '#ffffff' }, // 日光地中海岛
  ST5: { sky1: '#bcefd9', sky2: '#5cb892', mid: '#326c8c', fg: '#1b3e57', acc: '#ffe48c', cloud: '#f6fffb' }, // 明朗童话绘本
  ST6: { sky1: '#2b457d', sky2: '#162348', mid: '#0e1630', fg: '#070b18', acc: '#6fffe9', cloud: '#b8f5ff' }  // 极夜版画星穹
};

const artCache = {};

function hashStr(s) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return Math.abs(h);
}

function getCardArtUrl(card, chromaId = null) {
  if (chromaId && card.runes) {
    const r = card.runes.find(x => x.id === chromaId);
    if (r && r.chromaArt) return r.chromaArt;
  }
  if (card.art) return card.art;

  const key = `${card.id}_${chromaId || 'base'}`;
  if (artCache[key]) return artCache[key];

  const pal = STYLE_PALETTES[card.styleCode] || STYLE_PALETTES.ST5;
  const h = hashStr(card.id + card.title);
  const sunX = 76 + (h % 116);
  const sunY = 74 + ((h >> 4) % 62);
  const sft = (h % 36) - 18;

  // 多层远近景构图 + 祥云水雾 + 鎏金星盘弧线
  let scene = '';
  if (card.category === 'nature') {
    scene = `
      <path d="M-10 290 Q60 ${210+sft} 134 242 T278 228 L278 430 L-10 430 Z" fill="${pal.mid}" fill-opacity="0.62"/>
      <path d="M-10 326 L${68+sft} 168 L${138+sft/2} 252 L${208-sft/2} 146 L282 326 Z" fill="${pal.fg}" fill-opacity="0.72"/>
      <path d="M${68+sft} 168 L${86+sft} 202 L${62+sft} 196 Z M${208-sft/2} 146 L${226-sft/2} 186 L${198-sft/2} 180 Z" fill="${pal.cloud}" fill-opacity="0.62"/>
      <path d="M-10 348 Q90 300 180 332 T280 318 L280 430 L-10 430 Z" fill="${pal.fg}" fill-opacity="0.92"/>`;
  } else if (card.category === 'resort') {
    scene = `
      <path d="M-10 248 Q68 ${228+sft/2} 134 246 T280 242 L280 430 L-10 430 Z" fill="${pal.mid}" fill-opacity="0.82"/>
      <path d="M-10 286 Q82 ${266-sft/2} 154 288 T280 280 L280 430 L-10 430 Z" fill="${pal.fg}" fill-opacity="0.85"/>
      <ellipse cx="${sunX}" cy="268" rx="52" ry="7" fill="${pal.acc}" fill-opacity="0.52"/>
      <ellipse cx="${sunX}" cy="292" rx="34" ry="4.5" fill="${pal.acc}" fill-opacity="0.36"/>
      <path d="M18 338 Q62 292 98 336 Q58 326 18 338 Z" fill="${pal.fg}"/>`;
  } else if (card.category === 'culture') {
    scene = `
      <circle cx="134" cy="182" r="82" stroke="${pal.acc}" stroke-width="1.5" stroke-dasharray="3 4" fill="none" opacity="0.82"/>
      <circle cx="134" cy="182" r="62" stroke="${pal.acc}" stroke-width="1" fill="${pal.fg}" fill-opacity="0.28"/>
      <path d="M58 248 Q134 206 210 248 L198 258 L70 258 Z" fill="${pal.acc}" fill-opacity="0.9"/>
      <path d="M84 258 L84 320 M112 258 L112 320 M156 258 L156 320 M184 258 L184 320" stroke="${pal.cloud}" stroke-width="4.5" stroke-opacity="0.82"/>
      <path d="M46 318 L222 318 L234 342 L34 342 Z" fill="${pal.fg}" fill-opacity="0.92"/>`;
  } else {
    scene = `
      <rect x="26" y="204" width="28" height="175" rx="2" fill="${pal.mid}" fill-opacity="0.85"/>
      <rect x="64" y="156" width="38" height="225" rx="2" fill="${pal.fg}" fill-opacity="0.92"/>
      <polygon points="134,112 148,242 120,242" fill="${pal.acc}" fill-opacity="0.92"/>
      <rect x="162" y="168" width="36" height="215" rx="2" fill="${pal.fg}" fill-opacity="0.90"/>
      <rect x="208" y="192" width="32" height="190" rx="2" fill="${pal.mid}" fill-opacity="0.84"/>
      <g fill="${pal.acc}" opacity="0.82">
        <rect x="74" y="170" width="6" height="9"/><rect x="88" y="170" width="6" height="9"/>
        <rect x="74" y="190" width="6" height="9"/><rect x="88" y="190" width="6" height="9"/>
        <rect x="172" y="184" width="6" height="8"/><rect x="184" y="184" width="6" height="8"/>
      </g>`;
  }

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 268 428">
    <defs>
      <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
        <stop offset="0%" stop-color="${pal.sky1}"/>
        <stop offset="54%" stop-color="${pal.sky2}"/>
        <stop offset="100%" stop-color="${pal.fg}"/>
      </linearGradient>
      <radialGradient id="sun" cx="50%" cy="50%" r="50%">
        <stop offset="0%" stop-color="#ffffff" stop-opacity="0.92"/>
        <stop offset="42%" stop-color="${pal.acc}" stop-opacity="0.9"/>
        <stop offset="100%" stop-color="${pal.acc}" stop-opacity="0"/>
      </radialGradient>
    </defs>
    <rect width="268" height="428" fill="url(#bg)"/>
    <circle cx="${sunX}" cy="${sunY}" r="58" fill="url(#sun)"/>
    <circle cx="${sunX}" cy="${sunY}" r="26" fill="${pal.acc}" opacity="0.92"/>
    <ellipse cx="${64+sft}" cy="${114+(h%26)}" rx="52" ry="12" fill="${pal.cloud}" opacity="0.34"/>
    <ellipse cx="${204-sft}" cy="${136+(h%22)}" rx="46" ry="10" fill="${pal.cloud}" opacity="0.28"/>
    <circle cx="134" cy="176" r="118" stroke="${pal.acc}" stroke-width="0.9" stroke-opacity="0.45" fill="none"/>
    <path d="M16 122 Q134 74 252 122" stroke="${pal.acc}" stroke-width="0.85" stroke-opacity="0.52" fill="none"/>
    ${scene}
    <circle cx="${44+(h%38)}" cy="${48+(h%28)}" r="2" fill="#fff" opacity="0.85"/>
    <circle cx="${202+(h%32)}" cy="${42+(h%36)}" r="1.8" fill="#fff" opacity="0.78"/>
    <circle cx="${132+(h%42)-21}" cy="${34+(h%20)}" r="1.5" fill="${pal.acc}" opacity="0.85"/>
  </svg>`;

  const uri = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(svg);
  artCache[key] = uri;
  return uri;
}

/* 340px 轻量 WebP 缩略图路径（用于精览小图、主题展柜缩略图与地图足迹气泡，体积仅为原图 ~15%） */
function getThumbArtUrl(card, chromaId = null) {
  const full = getCardArtUrl(card, chromaId);
  if (!full || full.startsWith('data:') || !/assets\/[^/]+\.webp$/i.test(full)) return full;
  if (/assets\/(craft_|world_map_|ui_)/i.test(full)) return full;
  return full.replace(/assets\/([^/]+\.webp)$/i, 'assets/thumbs/$1');
}
