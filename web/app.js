/* Serein — music player. Local files + YouTube tracks & playlists. */
'use strict';
const $ = s => document.querySelector(s);
const $$ = s => [...document.querySelectorAll(s)];
const coarsePointer = matchMedia('(pointer:coarse)');
const reducedMotionQuery = matchMedia('(prefers-reduced-motion: reduce)');
// Android WebView can report online while the device has no validated internet.
let nativeNetworkState = -1;
function readNativeNetwork() { try { const n=window.PulseNative?.networkState?.(); if(n===0||n===1) nativeNetworkState=n; } catch {} }
readNativeNetwork();
const isOffline = () => nativeNetworkState === 0 || (nativeNetworkState !== 1 && navigator.onLine === false);
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const health = window.PulseHealth;
const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);
const fmt = s => { if (!isFinite(s) || s < 0) s = 0; s = Math.floor(s); const h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), x = String(s % 60).padStart(2, '0'); return h ? `${h}:${String(m).padStart(2,'0')}:${x}` : `${m}:${x}`; };
function sumTrackDuration(tracks){return tracks.reduce((sum,t)=>{const d=Number(t?.duration);return sum+(Number.isFinite(d)&&d>0?d:0);},0);}
const hash = s => { let h = 0; for (const c of String(s)) h = (h * 31 + c.charCodeAt(0)) | 0; return Math.abs(h); };
const plural = (n, a, b, c) => { if (window.I18N && I18N.lang === 'en') return n + ' ' + (n === 1 ? a : c); const m10 = n % 10, m100 = n % 100; return n + ' ' + (m10 === 1 && m100 !== 11 ? a : m10 >= 2 && m10 <= 4 && (m100 < 10 || m100 >= 20) ? b : c); };
const trk = n => plural(n, 'трек', 'трека', 'треков');

const ICON = {
  play: '<svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg>',
  heart: '<svg viewBox="0 0 24 24"><path d="M12 21s-8-5.2-8-11.3A4.7 4.7 0 0 1 12 6.5a4.7 4.7 0 0 1 8 3.2C20 15.8 12 21 12 21z"/></svg>',
  more: '<svg viewBox="0 0 24 24"><path d="M5 10a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm7 0a2 2 0 1 1 0 4 2 2 0 0 1 0-4zm7 0a2 2 0 1 1 0 4 2 2 0 0 1 0-4z"/></svg>',
  shuffle: '<svg viewBox="0 0 24 24"><path d="M17 4l4 4-4 4V9h-2.2l-2.6 3 2.6 3H17v-3l4 4-4 4v-3h-3.1L10.9 13.4 7.9 17H3v-2h4l3.4-4L7 7H3V5h4.9l3 3.6L13.9 5H17z"/></svg>',
  plus: '<svg viewBox="0 0 24 24"><path d="M11 4h2v7h7v2h-7v7h-2v-7H4v-2h7z"/></svg>',
  yt: '<svg viewBox="0 0 24 24"><path d="M21.6 7.2a2.5 2.5 0 0 0-1.8-1.8C18.2 5 12 5 12 5s-6.2 0-7.8.4A2.5 2.5 0 0 0 2.4 7.2 26 26 0 0 0 2 12a26 26 0 0 0 .4 4.8 2.5 2.5 0 0 0 1.8 1.8C5.8 19 12 19 12 19s6.2 0 7.8-.4a2.5 2.5 0 0 0 1.8-1.8A26 26 0 0 0 22 12a26 26 0 0 0-.4-4.8zM10 15V9l5.2 3z"/></svg>',
  gear: '<svg viewBox="0 0 24 24"><path fill-rule="evenodd" d="M19.14 12.94c.04-.3.06-.61.06-.94s-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96a7 7 0 0 0-1.62-.94l-.36-2.54a.48.48 0 0 0-.48-.41h-3.84a.47.47 0 0 0-.47.41l-.36 2.54a7 7 0 0 0-1.62.94l-2.39-.96a.48.48 0 0 0-.59.22L2.74 8.87a.47.47 0 0 0 .12.61l2.03 1.58a6.3 6.3 0 0 0 0 1.88l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54a7 7 0 0 0 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32a.47.47 0 0 0-.12-.61zM12 15.6a3.6 3.6 0 1 1 0-7.2 3.6 3.6 0 0 1 0 7.2z"/></svg>',
  search: '<svg viewBox="0 0 24 24"><path d="M10.5 3a7.5 7.5 0 0 1 6 12l4.5 4.5-1.5 1.5-4.5-4.5A7.5 7.5 0 1 1 10.5 3zm0 2.2a5.3 5.3 0 1 0 0 10.6 5.3 5.3 0 0 0 0-10.6z"/></svg>',
};

/* ================= STORAGE (IndexedDB) ================= */
// A revision invalidates derived widget counts when library membership changes.
let widgetLibraryRevision = 0;
const DB = {
  db: null,
  open() {
    return new Promise((res, rej) => {
      const r = indexedDB.open('pulse', 1);
      r.onupgradeneeded = () => { const d = r.result; d.createObjectStore('tracks', { keyPath: 'id' }); d.createObjectStore('blobs'); d.createObjectStore('kv'); };
      r.onsuccess = () => { this.db = r.result; res(); };
      r.onerror = () => rej(r.error);
    });
  },
  tx(store, mode, fn) {
    return new Promise((res, rej) => {
      const t = this.db.transaction(store, mode), st = t.objectStore(store); const r = fn(st);
      t.oncomplete = () => res(r && r.result);
      t.onerror = () => rej(t.error || new Error('IndexedDB transaction failed'));
      t.onabort = () => rej(t.error || new Error('IndexedDB transaction aborted'));
    });
  },
  put(store, val, key) { if (store === 'tracks') widgetLibraryRevision++; return this.tx(store, 'readwrite', s => key === undefined ? s.put(val) : s.put(val, key)); },
  get(store, key) { return this.tx(store, 'readonly', s => s.get(key)); },
  all(store) { return this.tx(store, 'readonly', s => s.getAll()); },
  del(store, key) { if (store === 'tracks') widgetLibraryRevision++; return this.tx(store, 'readwrite', s => s.delete(key)); },
};

/* ================= STATE ================= */
const S = {
  tracks: new Map(), playlists: [], liked: new Set(), recent: [],
  queue: [], qi: -1, cur: null, ctxList: [],
  shuffle: false, repeat: 'off', volume: .8, muted: false,
  playing: false, kind: null, view: { name: 'home' }, videoMode: false,
  cfg: { crossfade: 0, preload: true, effects: 'auto', dynColors: false, accent: 'obsidian', theme: 'obsidian', anim: 'rise', stagger: true, springy: true, ripple: true, beat: true, tilt: true, glow: false, cover: 'vinyl', viz: 'ring', font: 'default', autoMix: true, splash: true, exitAnim: true, dlq: 'high' }, sleep: null,
};
const saveCfg = () => saveKV('cfg', S.cfg);
const PALETTES = { serein: ['#f4f3f0', '#b8b8b8', '#e1e1e1'], obsidian: ['#eff0f4', '#a7afbd', '#f26777'], christmas: ['#eed39a', '#bd5267', '#7dbf9b'], pulse: ['#ff3d81', '#7c5cff', '#00e0ff'], neon: ['#39ff88', '#00e0ff', '#3d7bff'], sunset: ['#ff7a3d', '#ff3d81', '#8a3dff'], ice: ['#5ec8ff', '#7c9cff', '#c0f0ff'], blood: ['#ff2a3d', '#b3002d', '#ff8a3d'], crimson: ['#ff2a48', '#ff6f61', '#d6164f'], gold: ['#ffc43d', '#ff7a3d', '#fff0b3'], sakura: ['#ff7eb6', '#ffb3d9', '#a77bff'], matrix: ['#39ff88', '#00ff41', '#b3ff00'], nebula: ['#ff4fd8', '#7c5cff', '#3dd6ff'], borealis: ['#3dffb0', '#3dd6ff', '#b84dff'], cyber: ['#fcee0a', '#00f0ff', '#ff2a6d'], lofi: ['#ffb86b', '#ff7a90', '#c49bff'], arctic: ['#bdf3ff', '#6fd3ff', '#ffffff'], fire: ['#ff4d1a', '#ffb01a', '#ff1a4d'], mono: ['#ffffff', '#bdbdbd', '#7a7a7a'] };
const SYS = '"Segoe UI Variable Display","Segoe UI",system-ui,-apple-system,Roboto,"Helvetica Neue",Arial,sans-serif';
const FONTS = {
  default: { name: 'Системный', h: '', b: '' },
  manrope: { name: 'Manrope', h: 'Manrope', b: 'Manrope' },
  unbounded: { name: 'Unbounded', h: 'Unbounded', b: 'Manrope' },
  montserrat: { name: 'Montserrat', h: 'Montserrat', b: 'Montserrat' },
  rubik: { name: 'Rubik', h: 'Rubik', b: 'Rubik' },
  comfortaa: { name: 'Comfortaa', h: 'Comfortaa', b: 'Comfortaa' },
  exo: { name: 'Exo 2', h: 'Exo 2', b: 'Exo 2' },
  oswald: { name: 'Oswald', h: 'Oswald', b: 'Manrope' },
  russo: { name: 'Russo', h: 'Russo One', b: 'Exo 2' },
  playfair: { name: 'Playfair', h: 'Playfair Display', b: 'Playfair Display' },
  lobster: { name: 'Lobster', h: 'Lobster', b: 'Rubik' },
  caveat: { name: 'Caveat', h: 'Caveat', b: 'Comfortaa' },
  jetbrains: { name: 'JetBrains', h: 'JetBrains Mono', b: 'JetBrains Mono' },
  pixel: { name: 'Пиксель', h: 'Press Start 2P', b: 'Pixelify Sans' },
  sakura: { name: 'Сакура', h: 'Cherry Bomb One|M PLUS Rounded 1c', b: 'M PLUS Rounded 1c', pv: 'Aa' },
  nunito: { name: 'Nunito', h: 'Nunito', b: 'Nunito' },
  pacifico: { name: 'Pacifico', h: 'Pacifico', b: 'Nunito' },
  marck: { name: 'Marck', h: 'Marck Script', b: 'Nunito' },
  neucha: { name: 'Neucha', h: 'Neucha', b: 'Neucha' },
  amatic: { name: 'Amatic', h: 'Amatic SC', b: 'Comfortaa' },
  jura: { name: 'Jura', h: 'Jura', b: 'Jura' },
  tektur: { name: 'Tektur', h: 'Tektur', b: 'Manrope' },
  vinyl: { name: 'Винил', h: 'Rubik Vinyl', b: 'Rubik' },
  glitchf: { name: 'Глитч', h: 'Rubik Glitch', b: 'Rubik' },
  bubbles: { name: 'Пузыри', h: 'Rubik Bubbles', b: 'Rubik' },
};
// a font may be a list "A|B": B covers the letters A does not have (e.g. Cyrillic)
const famCSS = x => x.split('|').map(n => `"${n}"`).join(',');
const OLDFONT = { grotesk: 'unbounded', serif: 'playfair', mono: 'jetbrains' };
const THEMES = {
  serein: { name: 'Serein', sub: 'Чёрный и белый. Обложки в своём цвете', accent: 'serein', dyn: false, font: 'manrope', anim: 'rise', tile: 'linear-gradient(135deg,#050505 0 46%,#f4f3f0 46.3% 47%,#171717 47.3% 70%,#050505 90%)' },
  obsidian: { name: 'Obsidian', sub: 'Чёрный фон и серые акценты', accent: 'obsidian', dyn: false, font: 'default', anim: 'rise', tile: 'linear-gradient(125deg,#07080a 12%,#252932 45%,#0b0d11 48%,#010102 82%)' },
  christmas: { name: 'Рождество', sub: 'Снег и праздничные огни', accent: 'christmas', dyn: false, font: 'default', anim: 'rise', tile: 'linear-gradient(90deg,#09291e99,#31141e55),url(icons/christmas-street.webp) center/cover' },
  midnight: { name: 'Полночь', sub: 'Розовые и фиолетовые градиенты', accent: 'pulse', dyn: true, font: 'default', anim: 'rise', tile: 'radial-gradient(circle at 20% 20%,#ff3d81aa,transparent 50%),radial-gradient(circle at 80% 70%,#7c5cffaa,transparent 55%),#06050a' },
  amoled: { name: 'AMOLED', sub: 'Полностью чёрный фон', accent: 'pulse', dyn: true, font: 'default', anim: 'zoom', tile: 'radial-gradient(circle at 80% 90%,#ff3d8155,transparent 40%),#000' },
  synth: { name: 'Synthwave', sub: 'Неон в стиле 80-х', accent: 'sunset', dyn: false, font: 'unbounded', anim: 'glitch', tile: 'linear-gradient(#0d0221 45%,#ff3d81 46% 48%,#2a0845 49%),radial-gradient(circle at 50% 46%,#ffe259,#ff7a3d 30%,transparent 31%)' },
  ocean: { name: 'Глубина', sub: 'Синие оттенки и пузырьки', accent: 'ice', dyn: false, font: 'default', anim: 'blur', tile: 'repeating-conic-gradient(from 200deg at 50% 0,#8cdcff22 0 4deg,transparent 4deg 11deg),linear-gradient(#06294a,#010812)' },
  matrix: { name: 'Матрица', sub: 'Зелёные символы на чёрном фоне', accent: 'matrix', dyn: false, font: 'jetbrains', anim: 'glitch', tile: 'repeating-linear-gradient(90deg,#39ff8833 0 2px,transparent 2px 14px),linear-gradient(#002a10,#000)' },
  sakura: { name: 'Сакура', sub: 'Розовые оттенки и лепестки', accent: 'sakura', dyn: false, font: 'playfair', anim: 'blur', tile: 'radial-gradient(circle at 30% 30%,#ff7eb6aa,transparent 45%),radial-gradient(circle at 75% 75%,#a77bff88,transparent 50%),#13060e' },
  sunset: { name: 'Закат', sub: 'Тёплые цвета заката', accent: 'sunset', dyn: false, font: 'montserrat', anim: 'rise', tile: 'radial-gradient(circle at 50% 110%,#fff4c2,#ffb347 18%,#ff6a3d 32%,transparent 50%),linear-gradient(#2a0a3a,#7a1d4a 55%,#ff6a3d)' },
  nebula: { name: 'Космос', sub: 'Звёзды и космические туманности', accent: 'nebula', dyn: false, font: 'unbounded', anim: 'zoom', tile: 'radial-gradient(circle at 30% 40%,#ff4fd877,transparent 40%),radial-gradient(circle at 70% 60%,#3dd6ff66,transparent 45%),radial-gradient(1px 1px at 20% 20%,#fff,transparent),radial-gradient(1px 1px at 80% 30%,#fff,transparent),#05030f' },
  borealis: { name: 'Сияние', sub: 'Зелёное и фиолетовое сияние', accent: 'borealis', dyn: false, font: 'manrope', anim: 'blur', tile: 'linear-gradient(170deg,transparent 20%,#3dffb066 40%,transparent 55%),linear-gradient(190deg,transparent 35%,#b84dff55 55%,transparent 70%),#020a10' },
  cyber: { name: 'Киберпанк', sub: 'Жёлтые и бирюзовые акценты', accent: 'cyber', dyn: false, font: 'russo', anim: 'glitch', tile: 'repeating-linear-gradient(45deg,#fcee0a33 0 8px,transparent 8px 16px),linear-gradient(135deg,#0a0a0f 60%,#00f0ff55)' },
  lofi: { name: 'Lo-fi', sub: 'Тёплые оттенки и дождь', accent: 'lofi', dyn: false, font: 'caveat', anim: 'rise', tile: 'repeating-linear-gradient(100deg,transparent 0 14px,#c8dcff22 14px 15px),radial-gradient(circle at 70% 70%,#ffb86b66,transparent 35%),#120d10' },
  arctic: { name: 'Арктика', sub: 'Холодные синие оттенки и снег', accent: 'arctic', dyn: false, font: 'comfortaa', anim: 'zoom', tile: 'radial-gradient(2px 2px at 30% 30%,#fff,transparent),radial-gradient(2px 2px at 70% 50%,#fff,transparent),linear-gradient(#0d3a52,#04121c)' },
  fire: { name: 'Огонь', sub: 'Оранжевое свечение на тёмном фоне', accent: 'fire', dyn: false, font: 'oswald', anim: 'slide', tile: 'radial-gradient(ellipse at 50% 110%,#ff5a14,#ff280066 40%,transparent 70%),#0e0402' },
  crimson: { name: 'Алая луна', sub: 'Тёмно-красный фон и алая луна', accent: 'crimson', dyn: false, font: 'playfair', anim: 'zoom', tile: 'radial-gradient(circle at 72% 34%,#ffd2c2 0,#ff5a4a 9%,#c3102f 17%,rgba(255,30,60,.35) 19%,transparent 38%),radial-gradient(ellipse at 50% 120%,#7a0518,transparent 60%),linear-gradient(#050003,#1c0309 60%,#3a0610)' },
  mono: { name: 'Монохром', sub: 'Чёрный, белый и ничего лишнего', accent: 'mono', dyn: false, font: 'unbounded', anim: 'flip', tile: 'linear-gradient(135deg,#fff 0 30%,#0b0b0b 30%)' },
};
const VERSION = '1.9.73';
const SPLASHES = [...(document.body.classList.contains('desktop') ? [['comet', 'Комета', 'Космос и комета. Без звука']] : []), ['christmas', 'Рождество', 'Зимний город со звуком колокольчиков'], ['pulse', 'Serein', 'Анимация логотипа Serein'], ['japan', 'Япония', 'Ночная сакура. Со звуком'], ['newyear', 'Новый год', 'Новогодний салют. Со звуком'], ['cosmos', 'Космос', 'Полёт сквозь звёзды. Со звуком'], ['synthwave', 'Синтвейв', 'Неоновая трасса. Со звуком'], ['ocean', 'Океан', 'Подводный мир. Со звуком'], ['aurora', 'Северное сияние', 'Сияние в ночном небе. Со звуком'], ['crimson', 'Алая луна', 'Красная луна и японские ворота. Со звуком']];
function splashPreview(k) {
  try { localStorage.setItem('pulse.splashStyle', k); window.PulseNative && PulseNative.setSplashStyle && PulseNative.setSplashStyle(k); } catch {}
  if (k === 'pulse') { window.__splPulse && window.__splPulse(true); } else if (window.PulseSplash) PulseSplash.run(k, { preview: true });
}
const urls = new Map(); // id -> objectURL of blob
const coverURLs = new Map();
const saveKV = (k, v) => { if (k === 'playlists' || k === 'liked') widgetLibraryRevision++; return DB.put('kv', v, k); };
const savePlaylists = () => saveKV('playlists', S.playlists);
const saveSettings = () => saveKV('settings', { shuffle: S.shuffle, volume: S.volume, muted: S.muted });
// Avoid allocating intermediate full-library arrays every time a large library
// or search result is rendered. Preserve Map iteration and stable sort order.
const sortedTracks = () => { const out=[]; for (const t of S.tracks.values()) if (!t.temp) out.push(t); return out.sort((a,b)=>b.addedAt-a.addedAt); };
const ytIndex = () => { const out=new Map(); for (const t of S.tracks.values()) if (t.kind==='yt') out.set(t.ytId,t.id); return out; };
// a YouTube item {v, rawTitle, channel, duration} -> track id (reuses the library track if we have it)
function ytTrack(it, temp = true, idx = ytIndex(), addedAt = Date.now()) {
  if (idx.has(it.v)) { const t = S.tracks.get(idx.get(it.v)); if (!temp && t.temp) keepTrack(t.id); if (it.art && !t.art) { t.art = it.art; forgetCover(t.id); DB.put('tracks', t); } if (t.live && it.live === false && it.duration > 0 && it.duration < 7*86400) { t.live = false; t.duration = it.duration; DB.put('tracks', t); } if (it.live && !t.live) { t.live = true; t.duration = 0; DB.put('tracks', t); } if (!t.live && !t.duration && it.duration) { t.duration = it.duration; DB.put('tracks', t); } return t.id; }
  const m = it.title && it.artist ? { title: it.title, artist: it.artist } : it.rawTitle ? splitTitle(it.rawTitle, it.channel) : { title: 'YouTube · ' + it.v, artist: 'YouTube' };
  const t = { id: uid(), kind: 'yt', ytId: it.v, title: m.title, artist: m.artist, album: it.album || '', duration: it.duration || 0, addedAt, titleUnknown: !it.rawTitle && !it.title };
  if (it.art) t.art = it.art;
  if (it.live) { t.live = true; t.duration = 0; }
  if (temp) t.temp = true;
  S.tracks.set(t.id, t); idx.set(it.v, t.id); DB.put('tracks', t); return t.id;
}
// temp = played from search/mix but not added to the library yet
function keepTrack(id) { const t = S.tracks.get(id); if (t && t.temp) { delete t.temp; t.addedAt = Date.now(); DB.put('tracks', t); return true; } return false; }

function gradFor(seed) {
  const h = hash(seed) % 360;
  return `linear-gradient(135deg,hsl(${h} 90% 62%),hsl(${(h + 70) % 360} 85% 45%) 55%,hsl(${(h + 150) % 360} 80% 28%))`;
}
// Cover loading is independent of the splash lifecycle. Failed requests expire and retry.
const coverRecovered = new Map(), coverJobs = new Map(), coverQueue = [];
let coverActive = 0;
function imageOK(url, signal) {
  return new Promise(resolve => {
    const img = new Image(); let done = false;
    const end = ok => { if (done) return; done = true; clearTimeout(timer); signal?.removeEventListener('abort', abort); img.onload = img.onerror = null; if (!ok) img.src = ''; resolve(ok); };
    const abort = () => end(false), timer = setTimeout(() => end(false), 6500);
    signal?.addEventListener('abort', abort, {once:true});
    if(signal?.aborted)return end(false);
    img.referrerPolicy = 'no-referrer'; img.onload = () => end(img.naturalWidth >= 32 && img.naturalHeight >= 32 && !(/ytimg/.test(url) && img.naturalWidth <= 120)); img.onerror = () => end(false); img.src = url;
  });
}
// Race a small bounded set: a missing/slow high-resolution image must not block a valid cover.
async function firstWorkingCover(sources) {
  const controller = new AbortController(); let cursor = 0, winner = '';
  await Promise.all(Array.from({length:Math.min(3,sources.length)}, async () => {
    while(!winner && cursor < sources.length) {
      const src = sources[cursor++];
      if(await imageOK(src,controller.signal)) { if(!winner){winner=src;controller.abort();} return; }
    }
  }));
  return winner;
}
function queueCover(t, force = false) {
  if (coverRecovered.has(t.id)) return;
  if (t.kind !== 'yt' && !(t.cover instanceof Blob) && !coverURLs.has(t.id)) return;
  if (coverQueue.length >= 64 && t.id !== S.cur) return;
  const job = coverJobs.get(t.id);
  if (job && (job.pending || (!force && Date.now() < job.after))) return;
  coverJobs.set(t.id, { pending: true, after: 0 }); t.id === S.cur ? coverQueue.unshift(t) : coverQueue.push(t); pumpCovers();
}
// Prepared covers live in a bounded IndexedDB cache, separate from the music library.
// Downloaded originals remain on the track even if this cache is evicted.
let coverCacheWrites = Promise.resolve(), coverCacheIndex = null;
const coverCacheKey = t => 'art74:' + t.id;
const coverIdentity = t => JSON.stringify([t.ytId || '', t.art || '', t.cover?.size || 0]);
async function readPreparedCover(t) {
  try { if (!DB.db) return null; const c = await DB.get('kv', coverCacheKey(t)); return c && c.identity === coverIdentity(t) && c.blob instanceof Blob ? c : null; } catch { return null; }
}
// Mutations are serialized and atomically commit the blob, index and evictions.
// Retaining the index avoids rereading and cloning the whole index for each image.
function mutateCoverCache(change) {
  coverCacheWrites = coverCacheWrites.catch(()=>{}).then(async()=>{
    if (!DB.db) return;
    const index = coverCacheIndex || await DB.get('kv','art74:index') || [];
    const plan = change(index); if (!plan) return;
    await DB.tx('kv','readwrite',store=>{
      if (plan.record) store.put(plan.record, plan.key);
      for (const key of plan.remove) store.delete(key);
      return store.put(plan.items,'art74:index');
    });
    coverCacheIndex=plan.items;
  }).catch(()=>{coverCacheIndex=null;});
}
function cachePreparedCover(t, blob, identity, quality = 2) {
  if (!blob || blob.size > 2 * 1024 * 1024 || !DB.db) return;
  mutateCoverCache(index=>{
    if (!S.tracks.has(t.id) || coverIdentity(t)!==identity) return null;
    const key=coverCacheKey(t), items=index.filter(x=>x.key!==key);
    items.push({key,size:blob.size});
    let bytes=items.reduce((n,x)=>n+(x.size||0),0); const remove=[];
    while(items.length>4000 || bytes>256*1024*1024){const old=items.shift();bytes-=old.size||0;remove.push(old.key);}
    return {key,record:{identity,blob,quality},items,remove};
  });
}
function removePreparedCover(id) {
  const key='art74:'+id;
  mutateCoverCache(index=>S.tracks.has(id) ? null : ({items:index.filter(x=>x.key!==key),remove:[key]}));
}

async function coverBlob(src) {
  try {
    const target = /^https?:/.test(src) ? (window.PulseDesktop || window.PulseNative ? dlProxy(src) : (WEB || API) ? webProxy(src) : src) : src;
    const controller=new AbortController(), timer=setTimeout(()=>controller.abort(),7000);
    try { const r=await fetch(target,{signal:controller.signal}); if(!r.ok)return null; const b=await r.blob(); return b.type.startsWith('image/') && b.size>1000 && b.size<8*1024*1024 ? b : null; } finally { clearTimeout(timer); }
  } catch { return null; }
}
async function preparedBlob(blob) {
  const input=URL.createObjectURL(blob);
  try { const output=window.PulseCover ? await PulseCover.prepare(input) : input;
    if(output===input)return blob;
    try { return await (await fetch(output)).blob(); } finally { if(output.startsWith('blob:'))URL.revokeObjectURL(output); }
  } finally { URL.revokeObjectURL(input); }
}
// Decoding/cropping touches a canvas on the main thread. Keep it out of
// active scroll/gesture windows; the current track still gets priority.
async function prepareCoverWhenIdle(t, blob, identity) {
  while(t.id!==S.cur && health?.busy()){
    await new Promise(resolve=>setTimeout(resolve,140));
    if(!S.tracks.has(t.id)||coverIdentity(t)!==identity)return null;
  }
  return preparedBlob(blob);
}
function pumpCovers() {
  while (coverActive < 3 && coverQueue.length) {
    const t=coverQueue.shift(), identity=coverIdentity(t); coverActive++;
    (async()=>{
      const cached=await readPreparedCover(t);
      // Upgrade older low-resolution online cache entries without sacrificing offline covers.
      let blob=(cached && (cached.quality===2 || isOffline() || t.kind!=='yt')) ? cached.blob : null;
      let quality=cached?.quality || 1, fromCache=!!blob;
      if(!blob && t.cover instanceof Blob) { blob=await prepareCoverWhenIdle(t,t.cover,identity); quality=2; }
      if(!blob && !isOffline()){
        const sources=[...new Set([highQualityArt(t.art),t.art,...(t.kind==='yt'?[`https://i.ytimg.com/vi/${t.ytId}/maxresdefault.jpg`,`https://i.ytimg.com/vi/${t.ytId}/sddefault.jpg`,`https://i.ytimg.com/vi/${t.ytId}/hqdefault.jpg`]:[])].filter(Boolean))];
        for(const src of sources){const raw=await coverBlob(src);if(!raw)continue;
          // YouTube returns a tiny placeholder with HTTP 200 when maxres is absent.
          if (/ytimg\.com/.test(src) && typeof createImageBitmap === 'function') { try { const im=await createImageBitmap(raw); const bad=im.width<=120 || im.height<=90; im.close(); if(bad)continue; } catch { continue; } }
          blob=await prepareCoverWhenIdle(t,raw,identity);quality=2;if(blob)break;}
        if(!blob && cached){blob=cached.blob;fromCache=true;}
      }
      if(!blob || !S.tracks.has(t.id) || coverIdentity(t)!==identity)return;
      const good=URL.createObjectURL(blob); forgetCover(t.id);coverRecovered.set(t.id,good);
      if(!fromCache)cachePreparedCover(t,blob,identity,quality);
      document.querySelectorAll('[style*="--pulse-cover"]').forEach(el=>{
        if(el.style.getPropertyValue('--pulse-cover').trim()===JSON.stringify(String(t.id))){el.style.backgroundImage=`url("${good}")`;el.style.backgroundSize='cover';el.style.backgroundPosition='center';}
      });
      if(t.id===S.cur){paintNow();nativeUpdate();if(immEl.classList.contains('show'))vibeBg();}
      if(coverRecovered.size>128){const inUse=new Set([...document.querySelectorAll('[style*="--pulse-cover"]')].map(el=>el.style.getPropertyValue('--pulse-cover').trim()));const old=[...coverRecovered.keys()].find(id=>id!==S.cur&&id!==t.id&&!inUse.has(JSON.stringify(String(id))));if(old)forgetCover(old);}
    })().catch(e=>console.warn('cover',e)).finally(()=>{if(S.tracks.has(t.id))coverJobs.set(t.id,{pending:false,after:Date.now()+5000});else coverJobs.delete(t.id);coverActive--;pumpCovers();});
  }
}
function retryCovers(event) {
  const force = !!event && ['online', 'pulse:splash-dismissed', 'visibilitychange'].includes(event.type);
  if (document.hidden || (typeof bgPaused!=='undefined'&&bgPaused)) return;
  if(health?.busy()){clearTimeout(retryCovers.defer);retryCovers.defer=setTimeout(()=>retryCovers(),900);return;}
  document.querySelectorAll('.tr[data-id],.card[data-card],.card[data-mixseed],[style*="--pulse-cover"]').forEach(el => {
    const r = el.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;
    let id=el.dataset.id || el.dataset.card || el.dataset.mixseed; if(!id)try{id=JSON.parse(el.style.getPropertyValue('--pulse-cover'));}catch{} const t=S.tracks.get(id); if(t)queueCover(t,force);
  });
  const cur = S.tracks.get(S.cur); if (cur) queueCover(cur, force);
}
addEventListener('online', retryCovers); addEventListener('pulse:splash-dismissed', retryCovers);
document.addEventListener('visibilitychange', retryCovers); setInterval(retryCovers, 10000);
function forgetCover(id) { const url = coverRecovered.get(id); if (url?.startsWith('blob:') && url !== coverURLs.get(id)) URL.revokeObjectURL(url); coverRecovered.delete(id); }
function highQualityArt(url) { return String(url||'').replace(/=w\d+-h\d+(?=([-=]|$))/,'=w1080-h1080'); }
// Create a Blob URL only when a cover is actually needed. The track's original
// Blob remains in IndexedDB; cached/prepared covers still take precedence.
function originalCoverURL(t) { if (!t) return null; let url=coverURLs.get(t.id); if (!url && t.cover instanceof Blob) { url=URL.createObjectURL(t.cover); coverURLs.set(t.id,url); } return url || null; }
function coverSrc(t) { if (!t) return null; if (coverRecovered.has(t.id)) return coverRecovered.get(t.id); const original=originalCoverURL(t); if(original)return original; if (t.kind === 'yt') return t.art || `https://i.ytimg.com/vi/${t.ytId}/hqdefault.jpg`; return null; }
let buildingTabPreview = false;
function rawCoverCSS(t, big = false) {
  if (!t) return 'background-image:none;background-color:#242428';
  if (!buildingTabPreview) queueCover(t);
  const prepared=coverRecovered.get(t.id);
  return prepared ? `background-image:url("${prepared}");background-size:cover;background-position:center` : 'background-image:none;background-color:#242428';
}
function coverCSS(t, big = false) {
  const css=rawCoverCSS(t,big);
  return t ? `--pulse-cover:${JSON.stringify(String(t.id))};${css}` : css;
}
let coverScrollTimer;
$('#main').addEventListener('scroll', () => { clearTimeout(coverScrollTimer); coverScrollTimer = setTimeout(() => retryCovers(), 180); }, {passive:true});
// big YouTube covers: maxres (no black bars) if it exists, else hq cropped past the letterbox bars
const hiRes = new Map();
function ytBigCSS(t) {
  const id = t.ytId, max = `https://i.ytimg.com/vi/${id}/maxresdefault.jpg`;
  if (!hiRes.has(id)) {
    hiRes.set(id, undefined);
    const img = new Image();
    img.onload = () => { hiRes.set(id, img.naturalWidth > 200 ? max : null); if (S.tracks.get(S.cur)?.ytId === id) paintNow(); };
    img.onerror = () => { hiRes.delete(id); };
    img.src = max;
  }
  const hr = hiRes.get(id);
  return hr ? `background-image:url("${hr}");background-size:cover;background-position:center`
            : `background-image:url("https://i.ytimg.com/vi/${id}/hqdefault.jpg");background-size:auto 134%;background-position:center`;
}
function plCoverHTML(p) {
  if (p.special === 'liked') return `<div class="pl-cov" style="background:linear-gradient(135deg,#ff3d81,#7c5cff 60%,#00e0ff);display:grid;place-items:center;grid-template-columns:1fr">${ICON.heart.replace('<svg', '<svg style="width:40%;height:40%;filter:drop-shadow(0 4px 12px rgba(0,0,0,.4))"')}</div>`;
  // Only four covers can be displayed; avoid walking a whole large playlist.
  const ts = [], off = isOffline();
  for (const id of p.trackIds) {
    if (off && !offlineOK(id)) continue;
    const t = S.tracks.get(id); if (t) ts.push(t);
    if (ts.length === 4) break;
  }
  if (ts.length >= 4) return `<div class="pl-cov">${ts.slice(0, 4).map(t => `<i style='${coverCSS(t)}'></i>`).join('')}</div>`;
  if (ts.length) return `<div class="pl-cov" style='${coverCSS(ts[0])};grid-template-columns:1fr'></div>`;
  return `<div class="pl-cov" style="background-image:${gradFor(p.id)};grid-template-columns:1fr"></div>`;
}

/* ================= TOAST / MODAL / CTX ================= */
function toast(msg, ms = 3300) { const t = document.createElement('div'); t.className = 'toast'; t.textContent = window.I18N ? I18N.tr(String(msg)) : msg; if (ms !== 3300) t.style.animationDuration = (ms - 100) / 1000 + 's'; $('#toasts').append(t); setTimeout(() => t.remove(), ms); }
function modal(html, onMount) {
  $('#modal').innerHTML = html; $('#modal').className = 'modal'; $('#modal').onclick = null; $('#modalBg').classList.add('show');
  onMount && onMount($('#modal'));
  motionParts($('#modal'), ':scope > h3, :scope > p, :scope > .row, :scope > .yt-ic', 4, 26, 'dialog');
  const f = $('#modal').querySelector('input,textarea'); if (f && !$('#modal').classList.contains('accent-editor') && !$('#modal').classList.contains('playlist-share-modal')) setTimeout(() => f.focus({preventScroll:true}), 60);
}
function closeModal() { $('#modalBg').classList.remove('show'); }
$('#modalBg').addEventListener('mousedown', e => { if (e.target.id === 'modalBg' && !$('#modal').dataset.busy) closeModal(); });
function promptModal(title, sub, value, cb, ok = 'Сохранить', ph = '') {
  modal(`<h3>${esc(title)}</h3><p>${esc(sub)}</p><input class="inp" id="pmIn" value="${esc(value)}" placeholder="${esc(ph)}"><div class="row"><button class="btn" data-x>Отмена</button><button class="btn pri" data-ok>${esc(ok)}</button></div>`, m => {
    const go = () => { const v = m.querySelector('#pmIn').value.trim() || ph; if (v) { closeModal(); cb(v); } };
    m.querySelector('[data-ok]').onclick = go; m.querySelector('[data-x]').onclick = closeModal;
    m.querySelector('#pmIn').onkeydown = e => { if (e.key === 'Enter') go(); };
  });
}
function confirmModal(title, sub, cb, ok = 'Удалить') {
  modal(`<h3>${esc(title)}</h3><p>${esc(sub)}</p><div class="row"><button class="btn" data-x>Отмена</button><button class="btn pri" data-ok style="background:#ff3d6e;color:#fff">${esc(ok)}</button></div>`, m => {
    m.querySelector('[data-ok]').onclick = () => { closeModal(); cb(); }; m.querySelector('[data-x]').onclick = closeModal;
  });
}
function ctxMenu(x, y, items) {
  const c = $('#ctx');
  c.innerHTML = items.map((it, i) => it === '-' ? '<hr>' : it.head ? `<div class="sub-h">${esc(it.head)}</div>` : `<button data-i="${i}" class="${it.danger ? 'danger' : ''}">${esc(it.label)}</button>`).join('');
  clearTimeout(c.closeTimer);c.classList.remove('closing');c.classList.add('show'); c.scrollTop = 0; c.tabIndex = -1;
  const r = c.getBoundingClientRect();
  c.style.left = Math.max(10, Math.min(x, innerWidth - r.width - 10)) + 'px';
  c.style.top = Math.max(10, Math.min(y, innerHeight - r.height - 10)) + 'px';
  motionParts(c, 'button,.sub-h', 5, 20, 'menu');
  c.onclick = e => { const b = e.target.closest('button'); if (!b) return; closeContextMenu(); items[b.dataset.i].fn(); };
}
function closeContextMenu(){const c=$('#ctx');if(!c.classList.contains('show'))return;c.classList.remove('show');if(S.cfg.anim==='none'||reducedMotionQuery.matches)return;c.classList.add('closing');clearTimeout(c.closeTimer);c.closeTimer=setTimeout(()=>c.classList.remove('closing'),150);}
// shield under the context menu: a tap outside only closes the menu (never hits the track below)
(() => {
  const sh = document.createElement('div'); sh.className = 'ctx-shield'; sh.id = 'ctxShield'; $('#ctx').after(sh);
  const close = e => { e.preventDefault(); e.stopPropagation(); closeContextMenu(); sh.classList.add('linger'); clearTimeout(sh._t); sh._t = setTimeout(() => sh.classList.remove('linger'), 450); };
  sh.addEventListener('pointerdown', close); sh.addEventListener('contextmenu', close);
  sh.addEventListener('click', e => { e.preventDefault(); e.stopPropagation(); });
  sh.addEventListener('touchmove', e => e.preventDefault(), { passive: false });
})();

/* ================= ID3 PARSER (title/artist/album/cover) ================= */
async function readTags(file) {
  const out = {};
  try {
    const head = new Uint8Array(await file.slice(0, 10).arrayBuffer());
    if (head[0] !== 0x49 || head[1] !== 0x44 || head[2] !== 0x33) return out;
    const ver = head[3];
    const size = (head[6] & 127) << 21 | (head[7] & 127) << 14 | (head[8] & 127) << 7 | (head[9] & 127);
    const b = new Uint8Array(await file.slice(10, 10 + size).arrayBuffer());
    const dec = (enc, arr) => {
      try {
        if (enc === 0) return new TextDecoder('windows-1251').decode(arr).replace(/\0+$/, '');
        if (enc === 1) return new TextDecoder(arr[0] === 0xFE ? 'utf-16be' : 'utf-16le').decode(arr.slice(2)).replace(/\0+$/, '');
        if (enc === 2) return new TextDecoder('utf-16be').decode(arr).replace(/\0+$/, '');
        return new TextDecoder('utf-8').decode(arr).replace(/\0+$/, '');
      } catch { return ''; }
    };
    let p = 0;
    if (head[5] & 0x40) { const ex = ver === 4 ? ((b[0] & 127) << 21 | (b[1] & 127) << 14 | (b[2] & 127) << 7 | (b[3] & 127)) : (b[0] << 24 | b[1] << 16 | b[2] << 8 | b[3]) + 4; p = ex; }
    while (p + 10 < b.length) {
      const id = String.fromCharCode(b[p], b[p + 1], b[p + 2], b[p + 3]);
      if (!/^[A-Z0-9]{4}$/.test(id)) break;
      const sz = ver === 4 ? ((b[p + 4] & 127) << 21 | (b[p + 5] & 127) << 14 | (b[p + 6] & 127) << 7 | (b[p + 7] & 127)) : (b[p + 4] << 24 | b[p + 5] << 16 | b[p + 6] << 8 | b[p + 7]) >>> 0;
      const d = b.subarray(p + 10, p + 10 + sz);
      if (id === 'TIT2') out.title = dec(d[0], d.subarray(1));
      else if (id === 'TPE1') out.artist = dec(d[0], d.subarray(1));
      else if (id === 'TALB') out.album = dec(d[0], d.subarray(1));
      else if (id === 'APIC' && !out.cover) {
        const enc = d[0]; let i = 1; while (d[i]) i++;
        const mime = new TextDecoder().decode(d.subarray(1, i)) || 'image/jpeg'; i += 2;
        if (enc === 1 || enc === 2) { while (i < d.length - 1 && !(d[i] === 0 && d[i + 1] === 0)) i += 2; i += 2; } else { while (d[i]) i++; i++; }
        out.cover = new Blob([d.slice(i)], { type: mime.includes('/') ? mime : 'image/' + mime.toLowerCase() });
      }
      p += 10 + sz;
    }
  } catch (e) { console.warn('tags', e); }
  return out;
}
function durationOf(blob) {
  return new Promise(res => {
    const a = new Audio(), u = URL.createObjectURL(blob); let finished = false, timer;
    const done = v => {
      if (finished) return; finished = true; clearTimeout(timer);
      a.onloadedmetadata = a.onerror = null; a.pause(); a.removeAttribute('src'); a.load();
      URL.revokeObjectURL(u); res(v);
    };
    a.preload = 'metadata'; a.onloadedmetadata = () => done(a.duration); a.onerror = () => done(0);
    timer = setTimeout(() => done(0), 8000); a.src = u;
  });
}

/* ================= ADD LOCAL ================= */
const AUDIO_RE = /\.(mp3|flac|wav|ogg|oga|m4a|aac|opus|webm|wma|aiff?)$/i;
async function addFiles(files, plId) {
  files = [...files].filter(f => f.type.startsWith('audio/') || AUDIO_RE.test(f.name));
  if (!files.length) return toast('Аудиофайлы не найдены');
  toast(`Импорт: ${trk(files.length)}…`);
  const ids = [];
  for (const f of files) {
    const tags = await readTags(f);
    let base = f.name.replace(/\.[^.]+$/, '').replace(/_/g, ' ').trim(), artist = '', title = base;
    const m = base.match(/^(.+?)\s+[-–—]\s+(.+)$/); if (m) { artist = m[1]; title = m[2]; }
    const t = {
      id: uid(), kind: 'local', title: tags.title || title, artist: tags.artist || artist || 'Неизвестный артист',
      album: tags.album || '', duration: await durationOf(f), addedAt: Date.now() + ids.length * 0.001, cover: tags.cover || null,
    };
    await DB.put('blobs', f, t.id); await DB.put('tracks', t);
    S.tracks.set(t.id, t); if (t.cover && !isMobile() && !coarsePointer.matches) coverURLs.set(t.id, URL.createObjectURL(t.cover));
    ids.push(t.id);
  }
  if (plId) { const p = S.playlists.find(p => p.id === plId); if (p) { p.trackIds.push(...ids); savePlaylists(); } }
  toast(`🔥 Добавлено ${trk(ids.length)}`); render();
}
const fileIn = $('#fileIn');
const dirIn = Object.assign(document.createElement('input'), { type: 'file', multiple: true, hidden: true }); dirIn.webkitdirectory = true; document.body.append(dirIn);
let pendingPl = null;
fileIn.onchange = () => { addFiles(fileIn.files, pendingPl); fileIn.value = ''; };
dirIn.onchange = () => { addFiles(dirIn.files, pendingPl); dirIn.value = ''; };
function openLocalModal(plId = null) {
  pendingPl = plId;
  modal(`<div class="yt-ic" style="background:linear-gradient(135deg,var(--c1),var(--c2));box-shadow:0 12px 30px -8px var(--c1)">${ICON.plus}</div>
    <h3>Свои треки</h3><p>Файлы сохраняются внутри Serein — потом можно удалить оригиналы, музыка останется.</p>
    <div class="row" style="justify-content:flex-start;margin-top:0"><button class="btn pri" data-f>Выбрать файлы</button>${window.PulseNative ? "" : '<button class="btn" data-d>Целую папку</button>'}</div>
    <div class="hint">Также можно перетащить файлы прямо в окно. Поддерживаются MP3, FLAC, WAV, OGG, M4A, OPUS. Название, артист и обложка читаются из тегов.</div>`, m => {
    m.querySelector('[data-f]').onclick = () => { closeModal(); fileIn.click(); };
    const dd = m.querySelector('[data-d]'); if (dd) dd.onclick = () => { closeModal(); dirIn.click(); };
  });
}
let dragDepth = 0;
addEventListener('dragenter', e => { if (e.dataTransfer.types.includes('Files')) { dragDepth++; $('#drop').classList.add('show'); } });
addEventListener('dragleave', () => { if (--dragDepth <= 0) { dragDepth = 0; $('#drop').classList.remove('show'); } });
addEventListener('dragover', e => e.preventDefault());
addEventListener('drop', e => {
  e.preventDefault(); dragDepth = 0; $('#drop').classList.remove('show');
  if (e.dataTransfer.files.length) addFiles(e.dataTransfer.files, S.view.name === 'playlist' ? S.view.id : null);
  else { const txt = e.dataTransfer.getData('text'); if (pulseVideoId(txt) || /youtu/.test(txt)) openYTModal(txt); }
});

/* ================= YOUTUBE ================= */
let YTready = false;
// API loading and iframe readiness are separate: either can fail while the device is online.
function initYT(d) {
  if (d.ytReady) return Promise.resolve(d.yt);
  if (d.ytBoot) return d.ytBoot;
  const job = (async () => {
    await PulseYTLoader.ensure();
    for (let attempt = 0; attempt < 2; attempt++) {
      try {
        return await new Promise((resolve, reject) => {
          const epoch = d.ytEpoch = (d.ytEpoch || 0) + 1;
          let settled = false;
          const valid = () => d.ytEpoch === epoch;
          const failed = error => {
            if (settled || !valid()) return; settled = true; clearTimeout(timer);
            d.ytEpoch++; d.ytReady = false;
            try { d.yt?.destroy(); } catch (_) {} d.yt = null;
            reject(error);
          };
          const timer = setTimeout(() => failed(new Error('YouTube player readiness timed out')), 8000);
          try {
            // A failed/destroyed iframe may no longer have its original placeholder.
            const old = document.getElementById(d.ytEl), host = document.createElement('div');
            host.id = d.ytEl;
            if (old) old.replaceWith(host); else document.getElementById('ytFrameWrap').append(host);
            d.yt = new YT.Player(host, {
              width: '100%', height: '100%',
              playerVars: { playsinline: 1, rel: 0, modestbranding: 1, controls: 1, iv_load_policy: 3, origin: location.origin },
              events: {
                onReady: e => {
                  if (!valid() || settled) return;
                  try {
                    d.yt = e.target || d.yt; d.yt.setVolume(Math.round(V() * 100));
                    d.yt.getIframe().classList.toggle('on', d === D());
                    d.ytReady = true; YTready = true; settled = true; clearTimeout(timer); resolve(d.yt);
                  } catch (error) { failed(error); }
                },
                onStateChange: e => { if (valid() && d.ytReady) onYTState(d, e.data); },
                onError: e => { if (!valid()) return; if (!d.ytReady) failed(new Error('YouTube player initialization failed')); else onYTError(d, e.data); },
              },
            });
          } catch (error) { failed(error); }
        });
      } catch (error) { if (attempt === 1) throw error; }
    }
  })();
  d.ytBoot = job;
  const clear = () => { if (d.ytBoot === job) d.ytBoot = null; };
  job.then(clear, clear); return job;
}
function waitYT(d, go, token, mode) {
  d.pending = go;
  if (mode === 'play') toast('Подключение к YouTube…');
  initYT(d).then(() => {
    if (d.pending !== go || d.token !== token || d.kind !== 'yt') return;
    d.pending = null;
    try { go(); } catch (_) { ytConnectionFailed(d, token, mode); }
  }, () => {
    if (d.pending !== go || d.token !== token) return;
    d.pending = null; ytConnectionFailed(d, token, mode);
  });
}
function ytConnectionFailed(d, token, mode) {
  if (d.token !== token || d.kind !== 'yt') return;
  d.preloading = false; d.ready = false;
  if (mode === 'play' && d === D() && S.cur === d.track) {
    setPlaying(false);
    const t=S.tracks.get(d.track), id=d.track, source=t?.ytId, playToken=playTrack.tok;
    if ((!API && !WEB) || !source || liveTrack(t,d)) return toast('Не удалось подключиться к плееру YouTube. Нажмите ▶, чтобы повторить.', 5000);
    const flight={key:'relay:'+id,cancelled:false}; d.relayFlight=flight;
    toast('YouTube недоступен напрямую. Пробуем серверный маршрут…',4000);
    (async()=>{try{
      const {blob}=await dlAudioWeb(flight.key,source);
      if(flight.cancelled || d.relayFlight!==flight || d.token!==token || D()!==d || S.cur!==id || playTrack.tok!==playToken || S.tracks.get(id)?.ytId!==source)return;
      spMemPut(id,blob);t.audioFallback=true;d.relayFlight=null;dStop(d);playTrack(id);
    }catch(e){if(!flight.cancelled && d.relayFlight===flight && d.token===token && D()===d && S.cur===id)toast('Не удалось включить через сервер. Проверьте соединение и повторите.',6000);}
    finally{if(d.relayFlight===flight)d.relayFlight=null;DL.prog.delete(flight.key);}})();
  }
}

function liveTrack(t, d = D()) {
  if (!t || t.kind !== 'yt' || t.dl) return false;
  let data, duration=0; try { data=d?.yt?.getVideoData?.(); if(d?.kind === 'yt' && d.track === t.id) duration=Number(d.yt?.getDuration?.()); } catch {}
  return !!(t.live || data?.isLive === true || data?.isLiveNow === true || duration > 7*86400);
}
// Confirm uncertain or old YouTube entries from the player's own metadata.
// An ended recording is NOT a live stream merely because isLiveContent is true.
const liveMetaJobs = new Map();
async function verifyYTLive(id) {
  const t=S.tracks.get(id); if (!t || t.kind !== 'yt' || !t.ytId || t.dl || !nativeOK()) return null;
  const source=t.ytId;
  if (liveMetaJobs.has(source)) return liveMetaJobs.get(source);
  const job=(async()=>{ try {
    const j=await YTI.post('player',{videoId:source,contentCheckOk:true,racyCheckOk:true});
    const v=j.videoDetails || {}, b=j.microformat?.playerMicroformatRenderer?.liveBroadcastDetails || {};
    const active=v.isLive === true || v.isLiveNow === true || b.isLiveNow === true;
    const ended=!!b.endTimestamp || (v.isLiveContent !== true && Number(v.lengthSeconds)>0);
    if (!active && !ended) return null;
    const current=S.tracks.get(id); if (!current || current.ytId!==source) return null;
    const changed=!!current.live !== active;
    current.live=active;
    if (active) current.duration=0;
    else if (ended && Number(v.lengthSeconds)>0 && Number(v.lengthSeconds)<7*86400) current.duration=Number(v.lengthSeconds);
    if (changed) {
      DB.put('tracks',current).catch(()=>{});
      for (const item of S.yt?.items || []) if (item.v===source) {item.live=active;if(active)item.duration=0;}
      if (S.view.name==='search') paintYT();
      updateRow(id); if (S.cur===id) {paintNow();lastSeek='';paintSeek(curTime(),curDur());}
    }
    return active;
  } catch (_) { return null; } finally { liveMetaJobs.delete(source); }})();
  liveMetaJobs.set(source,job);return job;
}
function onYTState(d, st) {
  if(d===D())health?.event('yt:'+st);
  if (d.kind !== 'yt' || d.ytLoadedTrack !== d.track) return;
  try { const actual=d.yt?.getVideoData?.()?.video_id, expected=S.tracks.get(d.track)?.ytId; if(actual && expected && actual!==expected)return; } catch {}
  if (st === 1) d.lyricsReady = true;
  if (d.preloading) {
    // stop the muted preload as early as possible; seeking back to 0 forced a re-buffer = stutter on switch
    if (st === 3 || st === 1) { d.yt.pauseVideo(); if (st === 1 && d.yt.getCurrentTime() > .3) d.yt.seekTo(0, true); }
    if (st === 1 || st === 2) { d.preloading = false; d.ready = true; }
    return;
  }
  if (d !== D()) return;
  if (st === 1) {
    if (d.soft) softIn(d);
    setPlaying(true);
    const t = S.tracks.get(d.track);
    setTimeout(() => nativeProgress(true), 400);
    if (t) { const dur = d.yt.getDuration(), vd = d.yt.getVideoData?.(); let ch = false; if (liveTrack(t, d)) { if (!t.live || t.duration) { t.live = true; t.duration = 0; ch = true; } } else if (Number.isFinite(dur) && dur > 0 && !t.duration) { t.duration = dur; ch = true; } if (vd && vd.title && t.titleUnknown) { Object.assign(t, splitTitle(vd.title, vd.author)); t.titleUnknown = false; ch = true; } if (ch) { DB.put('tracks', t); paintNow(); updateRow(t.id); renderQueue(); lyricsDurationChanged(t.id); } }
  } else if (st === 2) setPlaying(false);
  else if (st === 0) {
    // A late iframe event from a replaced video must not advance the new queue.
    if (d.track !== S.cur || d.ytLoadedTrack !== d.track) return;
    try { if (d.yt?.getPlayerState && d.yt.getPlayerState() !== 0) return; } catch { return; }
    if (liveTrack(S.tracks.get(d.track), d)) setPlaying(false); else onEnded();
  }
}
// 101/150: the author does not allow the video in other players — Serein then fetches the audio itself and plays it with its own player
const NO_EMBED = c => c === 101 || c === 150;
function onYTError(d, code) {
  const t = S.tracks.get(d.track);
  if (NO_EMBED(code) && t && t.kind === 'yt' && !t.noEmbed) { t.noEmbed = true; DB.put('tracks', t); }
  if (d.preloading || d !== D()) { d.preloading = false; d.ready = false; d.track = null; if (NO_EMBED(code) && t && spCan(t)) spFetch(t.id); return; }
  if ((NO_EMBED(code) || code === 5 || code === 153) && t && S.cur === t.id && (t.dl || SP.mem.has(t.id) || (spCan(t) && !spFailed(t.id)))) {
    if (code === 5 || code === 153) t.audioFallback = true;
    dStop(d); return playTrack(t.id);
  }
  if (code === 100 && t && (t.dl || SP.mem.has(t.id))) { t.audioFallback = true; dStop(d); return playTrack(t.id); }
  if (code === 100 && t) { playTrack.tok = (playTrack.tok || 0) + 1; rememberYTFailure(t.id, t.ytId, 'error 100'); setPlaying(false); dPause(d); ytPlaybackFailure(t.id); return; }
  const m = { 2: 'неверная ссылка', 5: 'ошибка плеера', 100: 'видео удалено/приватное', 101: 'автор запретил встраивание', 150: 'автор запретил встраивание', 153: 'запустите через Start-Serein (нужен локальный сервер)' };
  toast(`YouTube: ${m[code] || 'ошибка ' + code}`); const failedId = t?.id, failedToken = d.token;
  setTimeout(() => { if (D() === d && d.token === failedToken && S.cur === failedId) { setPlaying(false); dPause(d); } }, 800);
}
/* A failed source can be replaced explicitly without changing local track identity. */
const ytFailures = new Map();
function ytFailureText(kind) {
  if (kind === 'unavailable') return 'Этот ролик недоступен на YouTube. Он мог быть удалён или закрыт.';
  if (kind === 'restricted') return 'YouTube ограничил доступ к этому ролику. Это не обязательно проблема с интернетом.';
  if (kind === 'network') return 'Не удалось загрузить аудио. Возможно, соединение прервалось. Попробуйте ещё раз.';
  return 'Не удалось воспроизвести этот ролик. Можно повторить попытку или выбрать другую загрузку.';
}
function rememberYTFailure(id, source, error) {
  if (S.tracks.get(id)?.ytId !== source) return;
  const kind = PulseYTRecovery.classify(error);
  ytFailures.set(id, { source, kind, at: Date.now() });
  dlLog(`${source} playback: ${String(error?.message || error).slice(0, 180)}`);
}
function ytPlaybackFailure(id) {
  const t = S.tracks.get(id); if (!t || S.cur !== id) return;
  const failure = ytFailures.get(id), kind = failure?.source === t.ytId ? failure.kind : 'unknown';
  const text = ytFailureText(kind);
  if ($('#modalBg').classList.contains('show')) { toast(text); return; }
  modal(`<h3>Не удалось включить трек</h3><p>${esc(t.artist)} — ${esc(t.title)}</p><p>${esc(text)}</p><div class="row"><button class="btn" data-x>Закрыть</button><button class="btn" data-retry>Повторить</button><button class="btn pri" data-recover>Найти замену</button></div>`, m => {
    m.classList.add('recovery-modal');
    m.querySelector('[data-x]').onclick = closeModal;
    m.querySelector('[data-retry]').onclick = () => { closeModal(); ytFailures.delete(id); SP.fail.delete(id); playTrack(id); };
    m.querySelector('[data-recover]').onclick = () => recoverYT(id);
  });
}
async function replaceYTSource(id, source, candidate) {
  const t = S.tracks.get(id);
  if (!t || t.ytId !== source) throw Error('Трек уже изменён. Откройте поиск замены ещё раз.');
  if ([...S.tracks.values()].some(x => x.id !== id && x.ytId === candidate.v)) throw Error('Это видео уже есть в медиатеке. Выберите другую загрузку.');
  if (t.dl || DL.on.has(id)) throw Error('Сначала завершите загрузку или удалите скачанную копию через меню трека.');
  const nextTrack = PulseYTRecovery.replacement(t, candidate.v, candidate.duration);
  // A single committed track write preserves playlists, likes, ordering and user-edited tags.
  await DB.put('tracks', nextTrack);
  if (S.cur === id) { playTrack.tok = (playTrack.tok || 0) + 1; endFade(); setPlaying(false); }
  decks.forEach(d => { if (d.track === id) dStop(d); });
  S.tracks.set(id, nextTrack);
  for (const map of [SP.mem, urls, coverURLs]) if (map.has(id)) { URL.revokeObjectURL(map.get(id)); map.delete(id); }
  SP.memOrd = SP.memOrd.filter(x => x !== id); SP.busy.delete(id); SP.fail.delete(id); ytFailures.delete(id); forgetCover(id);
  paintNow(); render(true); renderQueue(); nativeUpdate();
}
function recoverYT(id) {
  const track = S.tracks.get(id); if (!track || track.kind !== 'yt') return;
  if (track.dl || DL.on.has(id)) return toast('Сначала завершите загрузку или удалите скачанную копию через меню трека.');
  const source = track.ytId, query = `${track.artist} ${track.title}`.trim();
  modal(`<h3>Найти замену</h3><p>${esc(track.artist)} — ${esc(track.title)}</p><p>Выберите другую загрузку или вставьте ссылку на видео. Ничего не заменится без вашего подтверждения.</p><input class="inp" data-query value="${esc(query)}" aria-label="Поиск или ссылка YouTube"><div class="row"><button class="btn" data-x>Отмена</button><button class="btn pri" data-search>Найти</button></div><p data-status role="status" aria-live="polite"></p><div class="recovery-results" data-results></div>`, m => {
    m.classList.add('recovery-modal');
    let seq = 0; const live = () => $('#modal') === m && m.querySelector('[data-query]') === input && $('#modalBg').classList.contains('show');
    const input = m.querySelector('[data-query]'), status = m.querySelector('[data-status]'), results = m.querySelector('[data-results]');
    m.querySelector('[data-x]').onclick = closeModal;
    const choose = candidate => {
      if (S.tracks.get(id)?.ytId !== source) return status.textContent = 'Трек уже изменён. Откройте поиск замены ещё раз.';
      modal(`<h3>Заменить источник трека?</h3><p>${esc(candidate.rawTitle || candidate.title || candidate.v)}</p><p>${esc(candidate.channel || candidate.artist || '')}${candidate.duration ? ' · ' + fmt(candidate.duration) : ''}</p><p>Название, артист, любимое и место в плейлистах сохранятся. Аудио и обложка будут взяты из нового видео. Его доступность проверится при воспроизведении.</p><div class="row"><button class="btn" data-back>Назад</button><button class="btn" data-open>Открыть на YouTube</button><button class="btn pri" data-confirm>Заменить</button></div><p data-error role="status"></p>`, cm => {
        cm.classList.add('recovery-modal');
        cm.querySelector('[data-back]').onclick = () => recoverYT(id);
        cm.querySelector('[data-open]').onclick = () => open('https://www.youtube.com/watch?v=' + candidate.v, '_blank');
        cm.querySelector('[data-confirm]').onclick = async () => {
          const btn = cm.querySelector('[data-confirm]'); btn.disabled = true;
          try { await replaceYTSource(id, source, candidate); closeModal(); toast('Источник трека заменён. Плейлисты и любимое сохранены.'); }
          catch (e) { cm.querySelector('[data-error]').textContent = /^(Трек уже изменён|Сначала завершите|Это видео уже есть)/.test(e.message || '') ? e.message : 'Не удалось сохранить замену. Попробуйте ещё раз.'; btn.disabled = false; }
        };
      });
    };
    const search = async () => {
      const q = input.value.trim(); if (!q) return;
      const job = ++seq; status.textContent = 'Поиск…'; results.replaceChildren();
      try {
        const v = PulseYTRecovery.videoId(q); let items;
        if (v) {
          if (v === source) { status.textContent = 'Это та же ссылка. Выберите другое видео.'; return; }
          const meta = await ytMeta(v); items = [{ v, title: meta.ok ? meta.title : v, artist: meta.ok ? meta.artist : '', rawTitle: meta.ok ? meta.title : v }];
        } else {
          if (/https?:\/\/|youtu(?:be|\.be)/i.test(q)) { status.textContent = 'Вставьте ссылку на отдельное видео YouTube, а не на плейлист или другой сайт.'; return; }
          items = (await ytSearch(q)).items.filter(x => x.v !== source && PulseYTRecovery.videoId(x.v)).slice(0, 12);
        }
        if (!live() || job !== seq) return;
        status.textContent = items.length ? 'Проверьте исполнителя, версию и длительность перед заменой.' : 'Ничего не найдено. Измените запрос или вставьте ссылку.';
        for (const it of items) {
          const row = document.createElement('div'); row.className = 'recovery-item';
          const text = document.createElement('span'); text.textContent = `${it.rawTitle || it.title || it.v}${it.channel || it.artist ? ' — ' + (it.channel || it.artist) : ''}${it.duration ? ' · ' + fmt(it.duration) : ''}`;
          const btn = document.createElement('button'); btn.className = 'btn'; btn.textContent = 'Выбрать'; btn.onclick = () => choose(it); row.append(text, btn); results.append(row);
        }
      } catch { if (live() && job === seq) status.textContent = 'Поиск сейчас недоступен. Попробуйте ещё раз или вставьте ссылку на видео.'; }
    };
    m.querySelector('[data-search]').onclick = search;
    input.onkeydown = e => { if (e.key === 'Enter') search(); };
  });
}

function parseYT(str) {
  str = str.trim(); if (!str) return null;
  if (/^[\w-]{11}$/.test(str)) return { v: str };
  if (/^(PL|OL|UU|FL|RD|LL)[\w-]{10,}$/.test(str)) return { list: str };
  let u; try { u = new URL(str.startsWith('http') ? str : 'https://' + str); } catch { return null; }
  if (!/youtube\.com|youtu\.be|youtube-nocookie\.com/.test(u.hostname)) return null;
  let v = u.searchParams.get('v'); const list = u.searchParams.get('list');
  if (!v) { const m = u.pathname.match(/^\/(?:shorts\/|embed\/|live\/|v\/)?([\w-]{11})(?:$|\/)/); if (m && (u.hostname.includes('youtu.be') || /shorts|embed|live|\/v\//.test(u.pathname))) v = m[1]; }
  if (!v && !list) return null;
  return { v, list };
}
function splitTitle(title, author) {
  const clean = String(title || '').replace(/\s*[\(\[](official\s*(music\s*)?(video|audio|clip|lyric[s]?\s*video)|lyrics?|official|audio|hd|hq|4k|mv|клип|премьера.*?)[\)\]]/ig, '').trim();
  const m = clean.match(/^(.+?)\s+[-–—|]\s+(.+)$/);
  if (m) return { artist: m[1].trim(), title: m[2].trim() };
  return { title: clean || title, artist: String(author || 'YouTube').replace(/\s*-\s*Topic$/i, '').replace(/VEVO$/i, '').trim() };
}
async function jget(url) { const r = await fetch(url); if (!r.ok) throw new Error(r.status); return r.json(); }
async function ytMeta(id) {
  const w = encodeURIComponent('https://www.youtube.com/watch?v=' + id);
  for (const u of [`https://www.youtube.com/oembed?url=${w}&format=json`, `https://noembed.com/embed?url=${w}`]) {
    try { const j = await jget(u); if (j.title) return { ...splitTitle(j.title, j.author_name), ok: true }; } catch {}
  }
  return { title: 'YouTube · ' + id, artist: 'YouTube', ok: false };
}
async function ytListTitle(list) {
  const w = encodeURIComponent('https://www.youtube.com/playlist?list=' + list);
  for (const u of [`https://www.youtube.com/oembed?url=${w}&format=json`, `https://noembed.com/embed?url=${w}`]) { try { const j = await jget(u); if (j.title) return j.title; } catch {} }
  return null;
}
async function ytPlaylistIds(list) {
  await PulseYTLoader.ensure();
  return new Promise((res, rej) => {
    const holder = document.createElement('div'); holder.id = 'ytHidden'; const inner = document.createElement('div'); holder.append(inner); document.body.append(holder);
    let tries = 0, timer, fin = false;
    const finish = (err, val) => { if (fin) return; fin = true; clearInterval(timer); try { p.destroy(); } catch {} holder.remove(); err ? rej(err) : res(val); };
    const p = new YT.Player(inner, {
      width: 320, height: 200, playerVars: { listType: 'playlist', list, autoplay: 0, mute: 1, origin: location.origin },
      events: {
        onReady: () => { try { p.cuePlaylist({ listType: 'playlist', list }); } catch {} timer = setInterval(() => { const l = p.getPlaylist && p.getPlaylist(); if (l && l.length) finish(null, l); else if (++tries > 40) finish(new Error('Плейлист пуст или приватный')); }, 400); },
        onError: () => finish(new Error('Плейлист недоступен (приватный?)')),
      },
    });
  });
}
async function addYTVideos(list, onProg, temp = false) {
  const out = []; let done = 0;
  const existing = ytIndex();
  const rich = list.filter(x => typeof x === 'object');
  const now = Date.now();
  // Set import order before IndexedDB clones the record, so it survives restart.
  list.forEach((it, i) => { if (typeof it !== 'object') return; out[i] = ytTrack(it, temp, existing, now - i * 0.01); });
  const ids = list.map(x => typeof x === 'object' ? null : x); const queue = ids.map((v, i) => [v, i]).filter(([v]) => v);
  done = rich.length; if (rich.length) onProg && onProg(done, list.length);
  async function worker() {
    while (queue.length) {
      const [v, i] = queue.shift();
      if (existing.has(v)) { out[i] = existing.get(v); if (!temp) keepTrack(out[i]); }
      else {
        const meta = await ytMeta(v);
        const t = { id: uid(), kind: 'yt', ytId: v, title: meta.title, artist: meta.artist, album: '', duration: 0, addedAt: Date.now() - i * 0.01, titleUnknown: !meta.ok };
        if (temp) t.temp = true;
        await DB.put('tracks', t); S.tracks.set(t.id, t); existing.set(v, t.id); out[i] = t.id;
      }
      onProg && onProg(++done, list.length);
    }
  }
  await Promise.all(Array.from({ length: 6 }, worker));
  return out.filter(Boolean);
}
// Universal link import. Source metadata is retained; playback candidates are explicit.
function openYTModal(prefill = '') {
  const managed=managedShareId(prefill); if(managed)return openManagedPlaylist(managed);
  const sharedPlaylist = parsePulsePlaylist(prefill); if(sharedPlaylist) return showPulsePlaylist(sharedPlaylist);
  const shared = pulseVideoId(prefill); if (shared) return showPulseTrack(shared);
  const plOpts = S.playlists.map(p => `<option value="${p.id}" data-ic="pl" data-sub="${trk(p.trackIds.length)}">${esc(p.name)}</option>`).join('');
  modal(`<div class="yt-ic">${ICON.yt}</div><h3>Добавить из YouTube</h3>
    <p>Вставьте ссылку на видео или на целый плейлист. Можно сразу несколько — через пробел или с новой строки.</p>
    <textarea class="inp" id="ytIn" rows="3" style="height:auto;padding:14px 18px;resize:vertical" placeholder="https://youtube.com/watch?v=…  или  https://youtube.com/playlist?list=…">${esc(prefill)}</textarea>
    <div style="display:flex;gap:10px;margin-top:12px;align-items:center;flex-wrap:wrap">
      <span style="color:var(--mut);font-size:14px">Куда:</span>
      <select class="inp" id="ytDest" style="height:42px;width:auto;flex:1;min-width:200px">
        <option value="auto" data-sub="Плейлисты → новый плейлист, видео → медиатека" data-ic="auto">Автоматически</option>
        <option value="lib" data-sub="Всё в медиатеку" data-ic="lib">Медиатека</option>${plOpts ? `<optgroup label="Плейлисты">${plOpts}</optgroup>` : ''}
      </select>
    </div>
    <div class="progress" id="ytProg"><i></i></div><div class="hint" id="ytStatus">Работает с youtube.com, youtu.be, Shorts и music.youtube.com. ${nativeOK() ? 'Плейлисты загружаются целиком, даже на тысячи треков.' : 'В браузере YouTube отдаёт до 200 треков плейлиста (в приложении — без лимита).'}</div>
    <div class="row"><button class="btn" data-x>Отмена</button><button class="btn pri" data-ok>${ICON.plus}Добавить</button></div>`, m => {
    if (S.view.name === 'playlist') m.querySelector('#ytDest').value = S.view.id;
    m.querySelector('[data-x]').onclick = closeModal;
    m.querySelector('#ytIn').onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); go(); } };
    m.querySelector('[data-ok]').onclick = go;
    async function go() {
      const text=m.querySelector('#ytIn').value.trim(), managed=managedShareId(text), portable=parsePulsePlaylist(text);if(managed){closeModal();return openManagedPlaylist(managed);}if(portable){closeModal();return showPulsePlaylist(portable);}
      const raw = text.split(/\s+/).map(parseYT).filter(Boolean);
      if (!raw.length) return toast('Ссылки на YouTube не найдены');
      const dest = m.querySelector('#ytDest').value, st = m.querySelector('#ytStatus'), pr = m.querySelector('#ytProg');
      m.dataset.busy = 1; m.querySelector('[data-ok]').disabled = true; pr.classList.add('show');
      const prog = (d, n) => { pr.firstChild.style.width = (d / n * 100) + '%'; st.textContent = `Загрузка треков: ${d} из ${n}…`; };
      let total = 0, lastPl = null;
      try {
        const singles = [];
        for (const it of raw) {
          if (it.list && !(it.v && /^RD/.test(it.list))) {
            st.textContent = 'Загрузка плейлиста…';
            let vids = null, plTitle = null;
            if (nativeOK()) { try { const r = await ytPlaylistApi(it.list, n => st.textContent = `Загрузка плейлиста: ${n} треков…`); if (r.items.length) { vids = r.items; plTitle = r.title; } } catch (e) { console.warn(e); } }
            if (!vids) vids = await ytPlaylistIds(it.list);
            const ids = await addYTVideos(vids, prog); total += ids.length;
            if (dest === 'auto') {
              const name = plTitle || (await ytListTitle(it.list)) || 'YouTube плейлист';
              const p = { id: uid(), name, trackIds: ids, createdAt: Date.now(), source: 'yt:' + it.list }; S.playlists.push(p); lastPl = p;
            } else if (dest !== 'lib') addToPl(dest, ids, true);
          } else singles.push(it.v);
        }
        if (singles.length) { const ids = await addYTVideos(singles, prog); total += ids.length; if (dest !== 'auto' && dest !== 'lib') addToPl(dest, ids, true); }
        savePlaylists(); delete m.dataset.busy; closeModal();
        toast(`🔥 Из YouTube добавлено: ${trk(total)}`);
        if (lastPl) go2({ name: 'playlist', id: lastPl.id }); else render();
      } catch (e) {
        delete m.dataset.busy; m.querySelector('[data-ok]').disabled = false; pr.classList.remove('show');
        st.innerHTML = `<span style="color:#ff8fa6">⚠ ${esc(e.message)}</span>`; savePlaylists(); render();
      }
    }
  });
}

/* ================= YOUTUBE SEARCH · MIXES ================= */
S.yt = { q: '', items: [], cont: null, busy: false, err: '' }; S.sugg = []; S.radio = null;
// search: the last query survives leaving the tab; recent queries are kept locally
const SH = {
  list() { try { return JSON.parse(localStorage.getItem('pulse.searchHist') || '[]'); } catch { return []; } },
  save(l) { try { localStorage.setItem('pulse.searchHist', JSON.stringify(l.slice(0, 12))); } catch {} },
  add(q) { q = (q || '').trim(); if (!q || q.length > 120 || parseYT(q)) return; this.save([q, ...this.list().filter(x => x.toLowerCase() !== q.toLowerCase())]); },
  del(q) { this.save(this.list().filter(x => x !== q)); },
  lastQ() { try { return localStorage.getItem('pulse.searchQ') || ''; } catch { return ''; } },
  setQ(q) { try { localStorage.setItem('pulse.searchQ', q || ''); } catch {} },
};
function histHTML() {
  const l = SH.list(); if (!l.length) return '';
  return `<div class="s-hist"><h2 class="h2">Недавние запросы <button class="chip" data-act="shclear">Очистить</button></h2><div class="sugg">${l.map(x => `<button class="chip" data-sugg="${esc(x)}" data-h="1"><svg viewBox="0 0 24 24"><path d="M13 3a9 9 0 0 0-9 9H1l4 4 4-4H6a7 7 0 1 1 2.05 4.95l-1.42 1.42A9 9 0 1 0 13 3zm-1 5v5l4.25 2.52.77-1.28-3.52-2.09V8z"/></svg>${esc(x)}<span class="sh-x" data-shdel="${esc(x)}" title="Удалить из истории">×</span></button>`).join('')}</div></div>`;
}
let ytSearchT, suggT, searchGeneration = 0, searchRequest = 0, searchOverride = null, searchAbort = null, suggAbort = null, searchNeedsRetry = false;
const searchSource = () => searchOverride || ytmSrc();
function cancelSearchRequests() {
  clearTimeout(ytSearchT); clearTimeout(suggT); searchAbort?.abort(); suggAbort?.abort(); searchAbort = suggAbort = null;
}
function resetSearchSession() {
  const q = (S.view.q || '').trim();
  searchNeedsRetry = !!q && !parseYT(q) && (S.yt.busy && !S.yt.items.length || S.yt.q !== q);
  searchGeneration++; cancelSearchRequests(); S.yt.busy = false;
}
function searchSourceHTML() {
  const src = searchSource();
  return `<div class="search-source"><div class="seg search-source-seg" role="group" aria-label="Источник поиска"><span class="source-indicator" aria-hidden="true"></span><button class="${src === 'ytm' ? 'on' : ''}" data-search-source="ytm" aria-pressed="${src === 'ytm'}">YouTube Music</button><button class="${src === 'yt' ? 'on' : ''}" data-search-source="yt" aria-pressed="${src === 'yt'}">YouTube</button></div><small>Только для этого поиска · настройки не меняются</small></div>`;
}
// Keep the search field and its source controls mounted across result updates.
function paintSearchSource(){
  const seg=main.querySelector('.search-source-seg'), active=seg?.querySelector('[data-search-source].on'), marker=seg?.querySelector('.source-indicator');
  if(!active||!marker)return;
  const target=[active.offsetLeft,active.offsetTop,active.offsetWidth,active.offsetHeight].join(',');
  if(marker.dataset.target===target)return;
  const fresh=!marker.dataset.target;marker.dataset.target=target;
  if(fresh||!motionAllowed())marker.style.transition='none';
  marker.style.width=active.offsetWidth+'px';marker.style.height=active.offsetHeight+'px';marker.style.transform=`translate3d(${active.offsetLeft}px,${active.offsetTop}px,0)`;
  if(fresh||!motionAllowed())requestAnimationFrame(()=>{if(marker.isConnected)marker.style.transition='';});
}
addEventListener('resize',paintSearchSource);
function ytSearchSchedule(q) {
  q = q.trim(); cancelSearchRequests(); searchGeneration++; const gen = searchGeneration, source = searchSource();
  if (!q || parseYT(q)) { S.yt = { q: '', items: [], cont: null, busy: false, err: '' }; S.sugg = []; return paintYT(); }
  if (q === S.yt.q && !S.yt.busy && !searchNeedsRetry) return;
  searchNeedsRetry = false;
  if (nativeOK()) suggT = setTimeout(async () => { const ac = suggAbort = new AbortController(); try { const sg = await ytSuggest(q, source, ac.signal); if (gen === searchGeneration && S.view.name === 'search' && (S.view.q || '').trim() === q) { S.sugg = sg.filter(x => x.toLowerCase() !== q.toLowerCase()).slice(0, 6); paintYT(); } } catch {} finally { if (suggAbort === ac) suggAbort = null; } }, 180);
  ytSearchT = setTimeout(() => runYTSearch(q), 600);
}
async function runYTSearch(q, more) {
  const gen = searchGeneration, source = searchSource();
  if (more && (S.yt.busy || !S.yt.cont)) return;
  searchAbort?.abort(); const ac = searchAbort = new AbortController();
  const request = ++searchRequest;
  const current = () => request === searchRequest && gen === searchGeneration && S.view.name === 'search' && S.yt.q === q;
  if (!more) S.yt = { q, items: [], cont: null, busy: true, err: '' }; else S.yt.busy = true;
  paintYT();
  try {
    const r = await ytSearch(q, more ? S.yt.cont : null, source, ac.signal); if (!current()) return;
    const have = new Set(S.yt.items.map(i => i.v)); for (const item of r.items) if (item?.v && !have.has(item.v)) { have.add(item.v); S.yt.items.push(item); } S.yt.cont = r.cont; S.yt.err = '';
  } catch (e) { if (current()) S.yt.err = nativeOK() ? 'YouTube не отвечает. Проверьте подключение и попробуйте ещё раз' : 'browser'; }
  if (searchAbort === ac) searchAbort = null;
  if (current()) { S.yt.busy = false; paintYT(); }
}
function ytResHTML() {
  const y = S.yt;
  if (!y.q && !S.sugg.length) return '';
  const sg = '';
  if (!y.q) return sg;
  if (y.err === 'browser') return sg + `<h2 class="h2">На YouTube</h2><div class="yt-note">${ICON.yt}<div><b>Поиск по всему YouTube работает в приложении Serein для Windows и Android</b><small>В обычном браузере YouTube не пускает такие запросы. Здесь можно вставить ссылку на трек или плейлист.</small></div></div>`;
  const idx = ytIndex();
  const rows = y.items.map((it, k) => { const m = it.title && it.artist ? { title: it.title, artist: it.artist } : splitTitle(it.rawTitle, it.channel), inLib = idx.has(it.v) && !S.tracks.get(idx.get(it.v)).temp, cur = S.tracks.get(S.cur)?.ytId === it.v;
    return `<div class="yr${cur ? ' cur' : ''}" data-yr="${k}"><div class="t-cov${it.art ? ' sq' : ''}"><img class="yr-cover" data-art="${esc(it.art || '')}" data-video="${esc(it.v)}" alt="" style="visibility:hidden" decoding="async"><svg viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg></div><div class="yr-txt"><div class="t-title">${esc(m.title)}</div><div class="t-sub">${esc(m.artist)}${(it.live || S.tracks.get(idx.get(it.v))?.live) ? ' · 🔴 <span>Прямой эфир</span>' : it.duration ? ' · ' + fmt(it.duration) : ''}</div></div><button class="icon-btn${inLib ? ' on' : ''}" data-yadd title="${inLib ? 'В медиатеке — нажмите, чтобы изменить' : 'Добавить в медиатеку или плейлист'}">${inLib ? '<svg viewBox="0 0 24 24"><path d="m9.5 16.2-4-4L4 13.7l5.5 5.5L20.5 8.2 19 6.7z"/></svg>' : ICON.plus}</button><button class="icon-btn t-more" data-ymore title="Ещё">${ICON.more}</button></div>`; }).join('');
  return sg + `<h2 class="h2">${searchSource() === 'ytm' ? 'YouTube Music' : 'На YouTube'} ${y.busy ? '<span class="spin"></span>' : `<small>${y.items.length || ''}</small>`}</h2>` +
    (y.err ? `<div class="q-empty" style="font-size:15px">⚠ ${esc(y.err)} <button class="chip" data-act="ytretry">Ещё раз</button></div>` : '') +
    (rows ? `<div class="yl">${rows}</div>` : y.busy ? '<div class="yl">' + '<div class="yr sk"><div class="t-cov"></div><div class="yr-txt"><i></i><i></i></div></div>'.repeat(6) + '</div>' : y.err ? '' : '<div class="q-empty">На YouTube ничего не найдено</div>') +
    (y.cont && rows && !y.busy ? '<div style="text-align:center;margin:14px 0 30px"><button class="btn" data-act="ytmore">Показать ещё</button></div>' : '');
}
const suggHTML = () => S.sugg.length ? `<div class="sugg">${S.sugg.map(x => `<button class="chip" data-sugg="${esc(x)}">${ICON.search}${esc(x)}</button>`).join('')}</div>` : '';
// Search images have independent fallback routes: album art, same-origin native proxy,
// Serein relay, then the video's thumbnail. Keep a neutral tile if all sources fail.
function loadSearchCover(img) {
  const art = img.dataset.art || '', id = img.dataset.video || '';
  if (!/^[\w-]{11}$/.test(id)) return;
  const thumb = `https://i.ytimg.com/vi/${id}/hqdefault.jpg`;
  const sources = [];
  for (const original of [art, thumb].filter(Boolean)) {
    let u; try { u = new URL(original); } catch { continue; }
    if (u.protocol !== 'https:' || !(/^[\w-]+\.(googleusercontent\.com|ggpht\.com)$/.test(u.hostname) || u.hostname === 'i.ytimg.com')) continue;
    sources.push(original);
    if (window.PulseDesktop || window.PulseNative) sources.push('/__dl?u=' + encodeURIComponent(original));
    if (API) sources.push(webProxy(original));
  }
  const unique = [...new Set(sources)]; let i = 0, timer;
  activeSearchCovers.add(img);
  const release = () => { clearTimeout(timer); img.onload = img.onerror = null; activeSearchCovers.delete(img); };
  img._cancelCover = () => { release(); img.removeAttribute('src'); };
  const next = () => {
    clearTimeout(timer); if (!img.isConnected || i >= unique.length) { release(); img.removeAttribute('src'); return; }
    img.style.visibility = 'hidden'; img.src = unique[i++];
    timer = setTimeout(next, 5000);
  };
  img.referrerPolicy = 'no-referrer';
  img.onload = () => { clearTimeout(timer); if (img.naturalWidth < 32 || img.naturalHeight < 32 || (/ytimg\.com/.test(img.currentSrc) && img.naturalWidth <= 120)) return next(); release(); img.style.visibility = 'visible'; };
  img.onerror = next;
  next();
}
// Defer off-screen search artwork without changing the row DOM. This avoids
// starting hundreds of network/decode jobs after loading a long result list.
let searchCoverObserver = null;
const searchCoverWaiting = new Set(), activeSearchCovers = new Set();
function clearSearchCoverObserver() { searchCoverObserver?.disconnect(); searchCoverObserver = null; searchCoverWaiting.clear(); for (const img of activeSearchCovers) img._cancelCover?.(); }
function mountSearchCovers(root) {
  if (!root) return;
  for (const img of activeSearchCovers) if (!img.isConnected) img._cancelCover?.();
  for (const img of searchCoverWaiting) if (!img.isConnected) { searchCoverObserver?.unobserve(img); searchCoverWaiting.delete(img); }
  if (!searchCoverObserver && typeof IntersectionObserver === 'function') {
    searchCoverObserver = new IntersectionObserver(entries => {
      for (const entry of entries) if (entry.isIntersecting || !entry.target.isConnected) {
        const img = entry.target; searchCoverObserver?.unobserve(img); searchCoverWaiting.delete(img);
        if (img.isConnected) loadSearchCover(img);
      }
    }, {root: document.getElementById('main'), rootMargin:'600px 0px'});
  }
  root.querySelectorAll('.yr-cover').forEach(img => {
    if (img._coverMounted) return;
    img._coverMounted = true;
    if (searchCoverObserver) { searchCoverWaiting.add(img); searchCoverObserver.observe(img); }
    else loadSearchCover(img);
  });
}
function paintYT() {
  const el = $('#ytRes'); if (!el || S.view.name !== 'search') return;
  const template = document.createElement('template'); template.innerHTML = ytResHTML();
  const addedRows = [];
  const oldList = el.querySelector('.yl'), newList = template.content.querySelector('.yl');
  // Never detach unchanged rows: removing an <img> even briefly can restart the
  // compositor/decode on Android WebView and make every cover flash.
  if (oldList && newList && oldList.querySelector('[data-yr]') && newList.querySelector('[data-yr]')) {
    const oldRows = new Map([...oldList.querySelectorAll('[data-yr]')].map(row => {
      const img = row.querySelector('.yr-cover'); return [img.dataset.video + '\n' + img.dataset.art, row];
    }));
    let cursor = oldList.firstElementChild;
    for (const incoming of [...newList.children]) {
      const img = incoming.querySelector('.yr-cover');
      const key = img && img.dataset.video + '\n' + img.dataset.art;
      const row = key && oldRows.get(key);
      const next = row || incoming;
      if (!row) addedRows.push(next);
      if (row) {
        oldRows.delete(key); row.className = incoming.className; row.dataset.yr = incoming.dataset.yr;
        for (const selector of ['.yr-txt', '[data-yadd]', '[data-ymore]']) {
          const target = row.querySelector(selector), source = incoming.querySelector(selector);
          if (target.innerHTML !== source.innerHTML) target.innerHTML = source.innerHTML;
          if (target.className !== source.className) target.className = source.className;
          if (target.title !== source.title) target.title = source.title;
        }
      }
      if (next !== cursor) oldList.insertBefore(next, cursor);
      cursor = next.nextElementSibling;
    }
    while (cursor) { const next = cursor.nextElementSibling; cursor.remove(); cursor = next; }
    // Replace surrounding status/heading controls without moving the list.
    for (const child of [...el.children]) if (child !== oldList) child.remove();
    while (template.content.firstElementChild && template.content.firstElementChild !== newList) el.insertBefore(template.content.firstElementChild, oldList);
    newList.remove(); el.append(template.content);
  } else { addedRows.push(...template.content.querySelectorAll('[data-yr]:not(.sk)')); el.replaceChildren(template.content); }
  mountSearchCovers(el);
  animateSearchArrival(addedRows);
  const suggestions = $('#ySugg'); if (suggestions && suggestions.innerHTML !== suggHTML()) suggestions.innerHTML = suggHTML();
}
// Animate only genuinely new rows, never already-loaded covers or background refreshes.
function animateSearchArrival(rows) {
  if (!rows.length || !motionAllowed()) return;
  rows.slice(0, isMin() ? 3 : 7).forEach((row, i) => trackMotion(row.animate(
    [{opacity: 0, transform: 'translate3d(0,8px,0)'}, {opacity: 1, transform: 'none'}],
    {duration: 260, delay: i * 24, easing: 'cubic-bezier(.22,1,.36,1)'}
  )));
}
function ytResItem(el) { return S.yt.items[+el.closest('[data-yr]').dataset.yr]; }
function playYT(it) {
  const id = ytTrack(it, true);
  setQueue([id], 0); playTrack(id);
  if (S.cfg.autoMix !== false && !S.tracks.get(id)?.live) startMix(id, { quiet: true });
}
// "+" on a search result: library toggle + playlists
function ytAddMenu(it, x, y) {
  const idx = ytIndex(), have = idx.has(it.v) ? idx.get(it.v) : null, inLib = have && !S.tracks.get(have).temp;
  const id = () => ytTrack(it, true);
  ctxMenu(x, y, [
    inLib ? { label: '✓ Убрать из медиатеки', danger: true, fn: async () => { const inPl = S.playlists.some(p => p.trackIds.includes(have)); if (inPl || S.liked.has(have)) { const t = S.tracks.get(have); t.temp = true; DB.put('tracks', t); } else await deleteTracks([have]); toast('Убрано из медиатеки'); paintYT(); renderSidebar(); } }
      : { label: '＋ Добавить в медиатеку', fn: () => { const i = ytTrack(it, false); keepTrack(i); toast('Добавлено в медиатеку'); paintYT(); } },
    '-', { head: 'Добавить в плейлист' },
    ...S.playlists.map(p => { const has = have && p.trackIds.includes(have); return { label: (has ? '✓ ' : '') + p.name, fn: () => { const current=S.playlists.find(x=>x.id===p.id); if(!current)return; if (current.trackIds.includes(have)) removeFromPlaylist(current.id,have).then(paintYT); else { addToPl(current.id, [id()]); paintYT(); } } }; }),
    { label: 'Новый плейлист…', fn: () => newPlaylist([id()]) },
  ]);
}
function ytResMenu(it, x, y) {
  const id = () => ytTrack(it, true);
  ctxMenu(x, y, [
    { label: 'Играть', fn: () => playYT(it) },
    { label: '🌊 Микс по треку', fn: () => startMix(id()) },
    { label: 'Сыграть следующим', fn: () => queueNext([id()]) },
    { label: 'В конец очереди', fn: () => queueAdd([id()]) },
    { label: '＋ В медиатеку', fn: () => { const i = ytTrack(it, false); keepTrack(i); toast('Добавлено в медиатеку'); paintYT(); } },
    '-', { head: 'Добавить в плейлист' },
    ...S.playlists.map(p => ({ label: p.name, fn: () => addToPl(p.id, [id()]) })),
    { label: 'Новый плейлист…', fn: () => newPlaylist([id()]) },
    '-', { label: 'Скопировать ссылку Serein', fn: () => copyPulseTrack(it.v) }, { label: 'Открыть на YouTube', fn: () => open('https://www.youtube.com/watch?v=' + it.v, '_blank') },
  ]);
}
const canMix = () => nativeOK() || !!(window.YT && YT.Player);
// similar tracks for a video: YouTube's own "Mix" (RD playlist)
async function mixItems(v, list, seen = new Set()) {
  if (nativeOK()) return ytMixApi(v, list, seen);
  const ids = await ytPlaylistIds(list || 'RD' + v); // browser fallback: iframe API
  return ids.filter(x => !seen.has(x)).map(x => ({ v: x }));
}
async function seedFor(t) {
  if (t.ytId) return t.ytId;
  if (!nativeOK()) throw new Error('для ваших файлов микс доступен в приложении');
  const r = await ytSearch(`${t.artist && t.artist !== 'Неизвестный артист' ? t.artist : ''} ${t.title}`.trim(), null, 'ytm');
  if (!r.items.length) throw new Error('похожие треки на YouTube не найдены');
  const match=PulseRecommendations.matchSeed(r.items,t);
  if(!match)throw new Error('Не найдено точное совпадение названия и исполнителя');
  return match.v;
}
async function toTracks(items) {
  const rich = items.filter(i => i.rawTitle), bare = items.filter(i => !i.rawTitle).map(i => i.v), idx = ytIndex();
  const ids = rich.map(i => ytTrack(i, true, idx));
  if (bare.length) ids.push(...await addYTVideos(bare, null, true));
  return ids;
}
const MIXH_KEY = 'pulse.mixHist';
// Suggestions and the saved library are different things. A committed queue is
// remembered for one day, across restarts; stale/failed requests never write here.
function mixHistory() {
  try { const h=JSON.parse(localStorage.getItem(MIXH_KEY)||'{}'); return h && typeof h==='object' && !Array.isArray(h) ? h : {}; } catch { return {}; }
}
function mixSeen() {
  const now=Date.now(),h=mixHistory();
  const ids=new Set(Object.keys(h).filter(k=>!k.startsWith('song:')&&Number(h[k])>0&&now-Number(h[k])<86400000));
  for(const id of S.recent) { const v=S.tracks.get(id)?.ytId; if(v)ids.add(v); }
  return ids;
}
function rememberMix(ids) {
  const h=mixHistory(),now=Date.now();
  for(const id of ids) {
    const t=S.tracks.get(id); if(!t?.ytId)continue;
    h[t.ytId]=now;
    if(t.artist&&t.title&&!t.titleUnknown)h['song:'+PulseRecommendations.trackKey(t)]=now;
  }
  const keys=Object.keys(h).filter(k=>Number.isFinite(Number(h[k]))&&Number(h[k])>0&&now-Number(h[k])<86400000).sort((a,b)=>h[b]-h[a]).slice(0,3000);
  try { localStorage.setItem(MIXH_KEY,JSON.stringify(Object.fromEntries(keys.map(k=>[k,h[k]])))); } catch {}
}
function mixOrder(items, seed = S.tracks.get(S.mixSeed || S.cur), allowOffered = false) {
  const recent = new Set(S.recent.map(id => S.tracks.get(id)?.ytId).filter(Boolean));
  const out = PulseRecommendations.order(items, seed || {}, {history:allowOffered ? {} : mixHistory(),recent:[...recent],now:Date.now(),affinity:items.affinity});
  out.cont = items.cont;
  return out;
}
const MIX_TARGET = 50;
async function mixTimeLimit(p,ms=6500) { let timer; try { return await Promise.race([p,new Promise(resolve=>{timer=setTimeout(()=>resolve(null),ms);})]); } finally {clearTimeout(timer);} }
// Keep a radio varied without allowing old *offers* to exhaust it forever.
// First prefer unseen recommendations; only then reuse previously offered songs.
function mixQueueVideos() { return new Set(S.queue.map(id=>S.tracks.get(id)?.ytId).filter(Boolean)); }
async function collectMix(v, seedTrack, sessionSeen = new Set(), cont = null, current = () => true) {
  seedTrack = seedTrack || {ytId:v};
  const occupied = new Set([...sessionSeen, ...mixQueueVideos(), v]);
  const recent = new Set(S.recent.map(id=>S.tracks.get(id)?.ytId).filter(Boolean));
  const strictSeen = new Set([...occupied, ...mixSeen()]);
  let raw;
  if (cont && nativeOK()) {
    try { raw = await ytmRadio(v, cont, strictSeen, MIX_TARGET); }
    catch (e) { console.warn('radio continuation', e); raw = await mixItems(v, 'RD'+v, strictSeen); }
  } else raw = await mixItems(v, 'RD'+v, strictSeen);
  if (!current()) return null;
  const affinity = raw.affinity || {mode:'youtube-radio-v1',radioSeed:v};
  let nextCont=raw.cont || null;
  const out=[], songKeys=new Set();
  for(const id of S.queue){const t=S.tracks.get(id);if(t?.title&&t?.artist)songKeys.add(PulseRecommendations.trackKey(t));}
  const add=(pool,allowOffered=false)=>{
    pool.affinity=affinity;
    for(const item of mixOrder(pool,seedTrack,allowOffered)){
      if(!item.v||occupied.has(item.v)||recent.has(item.v))continue;
      const key=item.title&&item.artist?PulseRecommendations.trackKey(item):'';
      if(key&&songKeys.has(key))continue;
      occupied.add(item.v); strictSeen.add(item.v); if(key)songKeys.add(key); out.push(item);
    }
  };
  add(raw);
  // For sparse radio responses, search radio based on up to two tracks from
  // that verified radio, never unrelated search results or charts.
  let fallback=null;
  const getFallback=async()=>{
    if(fallback)return fallback;
    const avoid=new Set([...occupied,...recent]);
    fallback=await mixItems(v,'RD'+v,avoid);
    return fallback;
  };
  if (out.length < MIX_TARGET && nativeOK()) {
    let candidates=out.slice();
    if(!candidates.length){try { candidates=(await getFallback()).filter(x=>x.v&&!occupied.has(x.v)); } catch {} }
    if(!current())return null;
    const seedArtists=PulseRecommendations.artists(seedTrack);
    candidates.sort((a,b)=>Number(PulseRecommendations.artistAffinity(b,seedTrack))-Number(PulseRecommendations.artistAffinity(a,seedTrack)));
    const anchors=[], artists=new Set(seedArtists);
    for(const it of candidates){const a=PulseRecommendations.artists(it)[0];if(!it.v||it.v===v||anchors.some(x=>x.v===it.v))continue;if(a&&artists.has(a)&&anchors.length)continue;anchors.push(it);if(a)artists.add(a);if(anchors.length===2)break;}
    const more=await Promise.all(anchors.map(it=>mixTimeLimit(mixItems(it.v,'RD'+it.v,new Set([...strictSeen,it.v])).catch(()=>null))));
    if(!current())return null;
    for(const pool of more)if(pool&&out.length<MIX_TARGET)add(pool);
  }
  let reused=false;
  if(out.length<MIX_TARGET){
    try {
      const pool=await mixTimeLimit(getFallback());
      if(!current())return null;
      if(pool){const hist=mixHistory();pool.sort((a,b)=>(Number(hist[a.v])||0)-(Number(hist[b.v])||0));const count=out.length;add(pool,true);reused=out.length>count;}
    } catch(e) { console.warn('radio fallback',e); }
  }
  out.cont=nextCont;out.affinity=affinity;out.reused=reused;
  return out;
}
// play a mix seeded by any track (local tracks are matched on YouTube first)
async function startMix(id, { quiet = false, append = false } = {}) {
  const t = S.tracks.get(id); if (!t) return;
  if (!canMix()) return quiet || toast('Для микса нужен интернет');
  if (!append && S.cur !== id && S.queue[S.qi] !== id) { setQueue([id], 0, 'mix'); playTrack(id); }
  S.mixSeed = id;
  S.queueContext = 'mix'; paintModes();
  clearTimeout(autoT);
  const epoch = queueEpoch, request = ++mixRequest;
  const current = () => epoch === queueEpoch && request === mixRequest && S.mixSeed === id && (append || S.cur === id || S.queue[S.qi] === id);
  quiet || toast(`🌊 Подбираю микс по «${t.title}»…`);
  try {
    const v = await seedFor(t), list = 'RD' + v;
    const items = await collectMix(v,t,new Set(),null,current);
    if (!current() || !items) return;
    if (!items.length) { const e=new Error('No radio tracks');e.code='MIX_EXHAUSTED';throw e; }
    const existing = new Set(append ? S.queue : [id]);
    const ids = (await toTracks(items)).filter(x => !existing.has(x));
    if (!current()) return;
    const seedVideo=items.affinity?.radioSeed || v;
    const radio = { seedId: id, seedVideo, list: 'RD' + seedVideo, cont: items.cont, affinity:items.affinity, seen: new Set([v, ...mixQueueVideos(), ...items.map(i => i.v)]), name: t.title };
    if (append || S.cur === id || S.queue[S.qi] === id) { S.radio = radio; S.queue = append ? [...S.queue, ...ids] : [...S.queue.slice(0, S.qi + 1), ...ids]; S.ctxList = S.queue.slice(); renderQueue(); schedulePreload(); }
    else { setQueue([id, ...ids], 0); S.radio = radio; playTrack(id); }
    rememberMix(ids);
    quiet || toast(items.reused ? '🌊 Микс готов. Добавлены и ранее предложенные треки' : `🌊 Микс готов: ${trk(ids.length)}`); renderQP();
  } catch (e) { if (current()) toast(e.code==='MIX_EXHAUSTED'?'YouTube Music пока не предложил новых похожих треков':'Не удалось собрать микс. Попробуйте ещё раз'); }
}
// keep the mix endless: fetch more when the queue is about to run out
async function extendRadio(manual = false) {
  const r = S.radio; if (!r || r.busy || (!manual && S.queue.length - S.qi > 12)) return;
  const seed = r.seedVideo || S.tracks.get(r.seedId || S.mixSeed)?.ytId; if (!seed) return;
  const epoch = queueEpoch, request = mixRequest;
  const current=()=>S.radio===r && epoch===queueEpoch && request===mixRequest;
  if (manual) toast('🌊 Добавляю треки по первому треку микса…');
  r.busy = true;
  try {
    const items = await collectMix(seed,S.tracks.get(r.seedId),r.seen,r.cont,current);
    if(!current()||!items)return;
    const inQ=new Set(S.queue), ids=(await toTracks(items)).filter(x=>!inQ.has(x));
    if(!current())return;
    r.cont=items.cont; r.affinity=items.affinity || r.affinity;
    for(const it of items)r.seen.add(it.v);
    if(ids.length){ S.queue.push(...ids); rememberMix(ids); S.ctxList=S.queue.slice(); renderQueue(); renderQP(); schedulePreload(); }
    if(manual)toast(ids.length ? (items.reused ? '🌊 Добавлены и ранее предложенные треки' : `🌊 Добавлено: ${trk(ids.length)}`) : 'Новых треков пока нет — попробуйте позже');
  } catch(e) { console.warn('radio',e); if(manual && current())toast('Не удалось добавить треки. Попробуйте ещё раз'); }
  finally {r.busy=false;}
}
// queue ran out: continue with similar tracks (like YouTube autoplay)
async function autoContinue() {
  const id = S.cur, seedId = S.mixSeed || S.queue[0] || id, t = S.tracks.get(seedId), epoch = queueEpoch, request = mixRequest;
  if (!t || !canMix()) return false;
  try {
    const v = await seedFor(t), list = 'RD' + v;
    const inQ = new Set(S.queue.map(x => S.tracks.get(x)?.ytId).filter(Boolean));
    const current=()=>epoch===queueEpoch && request===mixRequest && S.cur===id;
    const items=await collectMix(v,t,inQ,null,current);
    if(!current() || !items?.length)return false;
    const ids = await toTracks(items);
    if (!current()) return false;
    S.mixSeed = seedId; S.radio = { seedId, seedVideo: items.affinity?.radioSeed || v, list: 'RD' + (items.affinity?.radioSeed || v), cont: items.cont, affinity:items.affinity, seen: new Set([v, ...items.map(i => i.v), ...inQ]), name: t.title };
    S.queue.push(...ids); rememberMix(ids); S.ctxList = S.queue.slice(); toast('🌊 Дальше — похожие треки'); return true;
  } catch { return false; }
}
let queueEpoch = 0, mixRequest = 0;
async function addQueueMix() {
  const seed = S.mixSeed || S.queue[0] || S.cur;
  if (!seed) return;
  if (S.radio?.seedId === seed) return extendRadio(true);
  return startMix(seed, { append: true });
}
const repeatMode = () => S.queueContext === 'liked' ? (['off','all','one'].includes(S.cfg.likedRepeat) ? S.cfg.likedRepeat : 'all') : S.repeat;
function setQueue(ids, start, ctx = 'other') { queueEpoch++; S.mixSeed = ids[start] || null; S.queueContext = ctx; paintModes(); S.queue = ids.slice(); S.ctxList = ids.slice(); S.qi = start; S.radio = null; }

/* ================= SURROUND («Объёмный звук») =================
   Own processing in Web Audio (not Dolby — that needs licensed decoding and Atmos-mixed tracks):
   atmos — the stereo is upmixed to virtual speakers around and above the head (HRTF), with a small room and a "cinema" EQ;
   wide — mid/side widening; hall — a big concert hall; 8d — the sound slowly circles around the head.
   YouTube streams play inside YouTube's own player, which can't be processed, so with surround on a YouTube track is
   fetched into memory and continues from the same second through Serein's own player. */
const SP = { inp: null, out: null, cur: null, mode: 'off', mem: new Map(), memOrd: [], busy: new Map(), fail: new Map(), turn: 0, handoff: null };
const SP_MODES = [['off', 'Выкл'], ['atmos', 'Атмос'], ['wide', 'Простор'], ['hall', 'Зал'], ['8d', '8D']];
const spMode = () => SP_MODES.some(m => m[0] === S.cfg.surround) ? S.cfg.surround : 'off';
function spIR(sec, decay, pre = 0, bright = .5) {
  const sr = actx.sampleRate, n = Math.floor(sr * sec), b = actx.createBuffer(2, n, sr), p0 = Math.floor(sr * pre);
  const en = [];
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); let lp = 0, e = 0; for (let i = p0; i < n; i++) { const x = Math.random() * 2 - 1; lp += (x - lp) * bright; d[i] = lp * Math.pow(1 - (i - p0) / (n - p0), decay); e += d[i] * d[i]; } en.push(Math.sqrt(e) || 1); }
  for (let c = 0; c < 2; c++) { const d = b.getChannelData(c), k = 1 / en[c]; for (let i = 0; i < n; i++) d[i] *= k; } // both ears get the same reverb energy
  return b;
}
function spChain(mode) {
  const A = actx, nodes = [], mk = n => (nodes.push(n), n), G = v => { const g = mk(A.createGain()); g.gain.value = v; return g; };
  const inp = G(1), out = G(0), sum = G(1); let timer = 0;
  const pan = (az, el = 0, dist = 1) => { const p = mk(A.createPanner()); p.panningModel = 'HRTF'; p.distanceModel = 'inverse'; p.refDistance = 1; p.rolloffFactor = 0; const r = az * Math.PI / 180, e = el * Math.PI / 180;
    if (p.positionX) { p.positionX.value = Math.sin(r) * Math.cos(e) * dist; p.positionY.value = Math.sin(e) * dist; p.positionZ.value = -Math.cos(r) * Math.cos(e) * dist; } else p.setPosition(Math.sin(r) * Math.cos(e) * dist, Math.sin(e) * dist, -Math.cos(r) * Math.cos(e) * dist); return p; };
  const sp = mk(A.createChannelSplitter(2)); inp.connect(sp);
  const L = G(1), R = G(1); sp.connect(L, 0); sp.connect(R, 1);
  const M = G(1), Sd = G(1); L.connect(M); R.connect(M); M.gain.value = .5; const Rn = G(-1); R.connect(Rn); L.connect(Sd); Rn.connect(Sd); Sd.gain.value = .5;
  const room = (sec, dec, pre, wet, src) => { const cv = mk(A.createConvolver()); cv.buffer = spIR(sec, dec, pre); const g = G(wet); src.forEach(x => x.connect(cv)); cv.connect(g); g.connect(sum); };
  const st = (l, r, k = 1) => { const m = mk(A.createChannelMerger(2)), gl = G(k), gr = G(k); l.connect(gl); r.connect(gr); gl.connect(m, 0, 0); gr.connect(m, 0, 1); m.connect(sum); };
  if (mode === 'atmos') {
    // bass management like in a cinema: the low end (< 120 Hz) stays as it is, only the rest goes to the virtual speakers —
    // otherwise the bass of every virtual speaker adds up in both ears and booms
    const xo = (src, type) => { const f1 = mk(A.createBiquadFilter()), f2 = mk(A.createBiquadFilter()); for (const f of [f1, f2]) { f.type = type; f.frequency.value = 100; f.Q.value = .7071; } src.connect(f1); f1.connect(f2); return f2; };
    st(xo(L, 'lowpass'), xo(R, 'lowpass'), .8);
    const Lh = xo(L, 'highpass'), Rh = xo(R, 'highpass'), K = 1;
    const Mh = G(.5), Sh = G(.5), Rhn = G(-1); Lh.connect(Mh); Rh.connect(Mh); Rh.connect(Rhn); Lh.connect(Sh); Rhn.connect(Sh);
    // the virtual speakers add up most in the low mids (both ears hear all of them there): an EQ evens it out
    const vs = G(1), e1 = mk(A.createBiquadFilter()), e2 = mk(A.createBiquadFilter()); e1.type = e2.type = 'peaking';
    e1.frequency.value = 150; e1.Q.value = .6; e1.gain.value = -10; e2.frequency.value = 1100; e2.Q.value = 1.2; e2.gain.value = 3;
    vs.connect(e1); e1.connect(e2); e2.connect(sum);
    const add = (src, g, az, el) => { const x = G(g * K), p = pan(az, el); src.connect(x); x.connect(p); p.connect(vs); };
    add(Lh, .64, -35, 0); add(Rh, .64, 35, 0); add(Mh, .26, 0, 0);                  // front L / R / centre
    const sd = mk(A.createDelay(.05)); sd.delayTime.value = .013; Sh.connect(sd);   // surrounds: decorrelated side signal
    const sn = G(-1); sd.connect(sn); add(sd, .66, -115, 8); add(sn, .66, 115, 8);
    const hp = mk(A.createBiquadFilter()); hp.type = 'highpass'; hp.frequency.value = 1800;  // height layer: the air of the mix above the head
    const hl = G(1), hr = G(1); Lh.connect(hp); hp.connect(hl); const hp2 = mk(A.createBiquadFilter()); hp2.type = 'highpass'; hp2.frequency.value = 1800; Rh.connect(hp2); hp2.connect(hr);
    add(hl, .3, -50, 55); add(hr, .3, 50, 55);
    const wl = G(1), wr = G(1), ws = G(.6), wsn = G(-.6); Mh.connect(wl); Mh.connect(wr); Sh.connect(ws); Sh.connect(wsn); ws.connect(wl); wsn.connect(wr);
    st(wl, wr, .32 * K);                                                               // a bit of the dry mix keeps the punch and clarity
    room(1.3, 3.2, .012, .1 * K, [Mh, Sh]);
  } else if (mode === 'wide') {
    const s2 = G(1.5), m2 = G(1); Sd.connect(s2); M.connect(m2);
    const ln = G(1), rn = G(1), sneg = G(-1); m2.connect(ln); s2.connect(ln); m2.connect(rn); s2.connect(sneg); sneg.connect(rn);
    st(ln, rn, .95); room(.6, 4, .006, .06, [L, R]);
  } else if (mode === 'hall') {
    const s2 = G(1.25), ln = G(1), rn = G(1), sneg = G(-1); Sd.connect(s2); M.connect(ln); s2.connect(ln); M.connect(rn); s2.connect(sneg); sneg.connect(rn);
    st(ln, rn, .72); room(3, 2.6, .028, .34, [L, R]);
  } else if (mode === '8d') {
    const mono = G(1); M.connect(mono); const sx = G(.5); Sd.connect(sx); sx.connect(mono);
    const p = pan(0, 0, 1.2); mono.connect(p); p.connect(sum); st(L, R, .16); room(2.2, 2.8, .02, .2, [mono]);
    const t0 = A.currentTime; let a = 0;
    timer = setInterval(() => { a = ((A.currentTime - t0) / 10) * Math.PI * 2; const x = Math.sin(a) * 1.2, z = -Math.cos(a) * 1.2, y = Math.sin(a * .5) * .25, at = A.currentTime + .08;
      if (p.positionX) { p.positionX.linearRampToValueAtTime(x, at); p.positionY.linearRampToValueAtTime(y, at); p.positionZ.linearRampToValueAtTime(z, at); } else p.setPosition(x, y, z); }, 60);
  }
  // tone + safety: a gentle "cinema" curve and a limiter so the extra layers never clip
  const ls = mk(A.createBiquadFilter()); ls.type = 'lowshelf'; ls.frequency.value = 95; ls.gain.value = mode === 'atmos' ? (.8) : mode === 'hall' ? 1.5 : 1.5;
  const pk = mk(A.createBiquadFilter()); pk.type = 'peaking'; pk.frequency.value = 3200; pk.Q.value = .8; pk.gain.value = mode === 'atmos' ? 1.6 : 0;
  const hs = mk(A.createBiquadFilter()); hs.type = 'highshelf'; hs.frequency.value = 10500; hs.gain.value = mode === 'atmos' ? 2.6 : mode === 'hall' ? -1 : 1;
  const cp = mk(A.createDynamicsCompressor()); cp.threshold.value = -12; cp.knee.value = 8; cp.ratio.value = 3.5; cp.attack.value = .004; cp.release.value = .22;
  const mu = G(mode === 'atmos' ? .8 : mode === '8d' ? .88 : mode === 'hall' ? .85 : .8); // about the same loudness as without the effect
  const lim = mk(A.createDynamicsCompressor()); lim.threshold.value = -1.5; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = .001; lim.release.value = .12;
  sum.connect(ls); ls.connect(pk); pk.connect(hs); hs.connect(cp); cp.connect(mu); mu.connect(lim); lim.connect(out);
  return { inp, out, stop() { clearInterval(timer); setTimeout(() => nodes.forEach(n => { try { n.disconnect(); } catch {} }), 80); } };
}
function spInit() { SP.inp = actx.createGain(); SP.out = actx.createGain(); SP.dry = actx.createGain(); SP.inp.connect(SP.dry); SP.dry.connect(SP.out); spApply(true); }
// switching modes cross-fades the old processing into the new one (no clicks)
function spApply(now) {
  if (!actx || !SP.inp) return;
  const m = spMode(); if (m === SP.mode && !now) return;
  const t = actx.currentTime, old = SP.cur;
  SP.mode = m; SP.cur = null;
  if (old) { old.out.gain.setTargetAtTime(0, t, .06); setTimeout(() => { try { SP.inp.disconnect(old.inp); } catch {} old.stop(); }, 420); }
  if (m === 'off') { SP.dry.gain.setTargetAtTime(1, t, .06); return; }
  try { const c = spChain(m); SP.inp.connect(c.inp); c.out.connect(SP.out); c.out.gain.setTargetAtTime(1, t, .08); SP.dry.gain.setTargetAtTime(0, t, .06); SP.cur = c; }
  catch (e) { console.warn('surround', e); SP.dry.gain.setTargetAtTime(1, t, .06); }
}
function spMemPut(id, blob) {
  if (SP.mem.has(id)) return; SP.mem.set(id, URL.createObjectURL(blob)); SP.memOrd.push(id);
  while (SP.memOrd.length > 5) { const k = SP.memOrd.find(x => x !== S.cur && !decks.some(d => d.track === x)); if (!k) break; SP.memOrd.splice(SP.memOrd.indexOf(k), 1); URL.revokeObjectURL(SP.mem.get(k)); SP.mem.delete(k); }
}
const spFailed = id => SP.fail.has(id) && Date.now() - SP.fail.get(id) < 90e3;
const spCan = t => !!t && t.kind === 'yt' && !t.live && !t.dl && !!t.ytId && (nativeOK() || WEB);
function spFetch(id) {
  const t = S.tracks.get(id); if (!spCan(t) || SP.mem.has(id) || spFailed(id)) return Promise.resolve(SP.mem.has(id));
  if (SP.busy.has(id)) return SP.busy.get(id);
  const source = t.ytId, current = () => S.tracks.get(id)?.ytId === source;
  const pr = (async () => {
    try { const { blob, src } = await dlAudio('sp:' + id, source); if (!current()) return false; if (blob.size < 20000) throw new Error('short'); spMemPut(id, blob); ytFailures.delete(id); if (!t.duration && src.dur) t.duration = src.dur; return true; }
    catch (e) { if (current()) { SP.fail.set(id, Date.now()); rememberYTFailure(id, source, e); } console.warn('surround fetch', e.message); return false; }
    finally { if (SP.busy.get(id) === pr) { SP.busy.delete(id); DL.prog.delete('sp:' + id); } }
  })();
  SP.busy.set(id, pr); return pr;
}
// Prepare the decoded source while YouTube remains audible. The new decoder is
// silent until the iframe is muted and paused: never mix two unsynchronised sources.
function spHandover(id) {
  const source = D(), sourceToken = source.token, turn = SP.turn;
  const valid = () => S.cur === id && D() === source && source.token === sourceToken &&
    source.kind === 'yt' && source.track === id && !S.videoMode && spMode() !== 'off' &&
    SP.turn === turn && !liveTrack(S.tracks.get(id), source);
  if (!valid() || !spCan(S.tracks.get(id))) return Promise.resolve(false);
  if (SP.handoff?.id === id && SP.handoff.source === source && SP.handoff.turn === turn) return SP.handoff.promise;
  const flight = { id, source, turn, promise: null };
  flight.promise = (async () => {
    let target = null, targetToken = null, muted = false;
    try {
      let ok = await spFetch(id);
      for (const ms of [2500, 6000, 12000]) {
        if (ok || !valid() || ytFailures.get(id)?.kind === 'unavailable') break;
        await new Promise(r => setTimeout(r, ms));
        if (!valid()) return false;
        SP.fail.delete(id); ok = await spFetch(id);
      }
      if (!valid()) return false;
      if (!ok || !SP.mem.has(id)) throw new Error('audio-unavailable');
      // Do not take the spare deck away from a crossfade in progress.
      for (let n=0; fade && n<60 && valid(); n++) await new Promise(r => setTimeout(r, 100));
      if (!valid()) return false;
      if (fade) throw new Error('transition-busy');
      target = O();
      if (target.track && (target.retireT || (target.kind === 'local' && !target.audio.paused))) {
        await quietDeck(target, 80); if (!valid() || target !== O()) return false;
      }
      dStop(target); softPrep(target);
      const track = S.tracks.get(id);
      const load = dLoad(target, track, 'preload'); targetToken = target.token;
      await load;
      const ownsTarget = () => target === O() && target.token === targetToken && target.track === id && target.kind === 'local';
      if (!valid() || !ownsTarget()) return false;
      const a = target.audio;
      if (a.readyState < 2) await new Promise(resolve => {
        let done = false;
        const finish = () => { if (done) return; done=true; clearTimeout(timer); a.removeEventListener('canplay',finish); a.removeEventListener('error',finish); resolve(); };
        const timer = setTimeout(finish, 10000);
        a.addEventListener('canplay',finish); a.addEventListener('error',finish);
        if (a.readyState >= 2 || a.error) finish();
      });
      if (valid() && target.token === targetToken && a.error) throw new Error('audio-not-ready');
      if (!valid() || !ownsTarget()) return false;
      if (a.readyState < 2) throw new Error('audio-not-ready');
      const ytDur = dDur(source), fileDur = a.duration;
      if (Number.isFinite(ytDur) && Number.isFinite(fileDur) && ytDur > 0 && fileDur > 0 && Math.abs(ytDur-fileDur) > Math.max(3, ytDur*.015)) throw new Error('duration-mismatch');
      a.currentTime = boundedPosition(dTime(source), a.duration);
      // Starting the prepared decoder at zero gain also detects autoplay failures
      // before the audible player is touched. Paused tracks remain paused.
      if (S.playing) await a.play();
      if (!valid() || !ownsTarget()) return false;
      const wasPlaying = S.playing;
      if (!wasPlaying && !a.paused) a.pause();
      // Re-read the actual position after preparation or a manual seek.
      a.currentTime = boundedPosition(dTime(source), a.duration);
      source.yt.mute(); muted = true; source.yt.pauseVideo();
      activate(target); target.preloading = false; target.prepared = false;
      try { dStop(source); } catch (e) { console.warn('surround source cleanup', e); }
      muted = false; S.kind = 'local';
      setPlaying(wasPlaying);
      if (wasPlaying) softIn(target); else dVol(target, V());
      lastSeek = ''; paintSeek(curTime(),curDur()); nativeProgress(true); schedulePreload();
      toast('Объёмный звук включён для текущего трека');
      return true;
    } catch (e) {
      if (muted && D() === source && source.token === sourceToken) {
        try { source.yt.unMute(); if (S.playing) source.yt.playVideo(); } catch {}
      }
      if (valid()) { console.warn('surround handover', e); toast('Не удалось включить объёмный звук для этого YouTube-трека. Воспроизведение продолжается без эффекта.', 6000); }
      return false;
    } finally {
      // A skip/preload may have reused the spare deck while we waited: never stop it.
      if (target && target !== D() && target.token === targetToken) dStop(target);
      if (SP.handoff === flight) SP.handoff = null;
    }
  })();
  SP.handoff = flight; return flight.promise;
}
// With surround on, briefly prepare the audio before starting; otherwise keep the iframe for the entire track.
async function spWait(id, ms = 6500) {
  const t = S.tracks.get(id); if ((spMode() === 'off' && !t?.noEmbed && !t?.audioFallback && !S.cfg.ytRelay) || (S.videoMode && !t?.noEmbed && !t?.audioFallback && !S.cfg.ytRelay) || !spCan(t) || SP.mem.has(id) || spFailed(id)) return;
  document.body.classList.add('sp-wait');
  try { await Promise.race([spFetch(id), new Promise(r => setTimeout(r, ms))]); } finally { document.body.classList.remove('sp-wait'); }
}
function spOnTrack(id) {
  if (spMode() === 'off') return;
  const t = S.tracks.get(id); if (t && t.kind === 'yt' && !t.dl && D().track === id && D().kind === 'yt' && spCan(t) && !liveTrack(t)) spHandover(id);
  // Only prefetch one next track if the user enabled preloading. Turning the
  // effect off, changing track or changing the queue invalidates this work.
  const turn = SP.turn, epoch = queueEpoch;
  setTimeout(() => { if (S.cur !== id || !S.playing || !S.cfg.preload || spMode() === 'off' || SP.turn !== turn || queueEpoch !== epoch) return; const ni = peekNextIdx(); if (ni >= 0) spFetch(S.queue[ni]); }, 9000);
}
function setSurround(m) {
  if (!SP_MODES.some(x => x[0] === m)) return;
  SP.turn++; S.cfg.surround = m; saveCfg(); ensureAudioGraph(); spApply(); paintSurr();
  if (m === 'off') return toast('Объёмный звук выключен');
  if (!SP.cur) return toast('Не удалось включить обработку звука на этом устройстве');
  const t = S.tracks.get(S.cur), d = D();
  if (!t || d.track !== S.cur) return toast('Объёмный звук включён');
  if (d.kind !== 'yt') return toast('Объёмный звук включён для текущего трека');
  if (S.videoMode) return toast('Объёмный звук недоступен в режиме видео YouTube');
  if (liveTrack(t,d)) return toast('Объёмный звук недоступен для прямой трансляции YouTube');
  if (!spCan(t)) return toast('Не удалось подготовить объёмный звук для этого источника');
  toast('Подготавливаем объёмный звук для текущего трека…');
  spOnTrack(S.cur);
}
function paintSurr() { const on = spMode() !== 'off'; $$('#btnSurr,#btnSurrBar').forEach(b => { b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); }); const l = $('#btnSurr span'); if (l) l.textContent = on ? SP_MODES.find(x => x[0] === spMode())[1] : 'Объём'; }
function surrMenu(x, y) {
  const m = spMode();
  ctxMenu(x, y, [{ head: 'Объёмный звук · лучше в наушниках' }, ...SP_MODES.map(([k, l]) => ({ label: (k === m ? '✓ ' : '') + l + ({ atmos: ' — как в кино, звук вокруг и сверху', wide: ' — шире стерео', hall: ' — большой зал', '8d': ' — звук кружит вокруг головы' }[k] || ''), fn: () => setSurround(k) }))]);
}

/* ================= AUDIO ENGINE (two decks: instant next + crossfade) ================= */
const decks = [0, 1].map(i => ({ i, audio: $(i ? '#audio2' : '#audio'), ytEl: i ? 'ytPlayer2' : 'ytPlayer', yt: null, ytReady: false, pending: null, track: null, kind: null, ready: false, preloading: false, token: 0 }));
let di = 0;
const D = () => decks[di], O = () => decks[1 - di];
// Start only the API bootstrap here; iframe players are initialized lazily on demand.
PulseYTLoader.ensure().catch(() => {});
const V = () => S.muted ? 0 : S.volume;
let actx, analyser, freq;
// Android WebView owns audio focus. Do not request a second native focus owner here.
function ensureAudioGraph() {
  if (!actx && (window.PulseNative || matchMedia('(pointer:coarse)').matches) && spMode() === 'off' && !S.cfg.smartMix) return;
  if (actx) { (actx.state === 'suspended' || actx.state === 'interrupted') && actx.resume().catch(() => {}); return; }
  try {
    // phones / the Android app: 'playback' = bigger audio buffers. With the default ('interactive', ~10 ms) the WebView's
    // audio thread ran dry whenever the page was busy (animations, lists, background) — the sound dipped and stuttered
    const AC = window.AudioContext || window.webkitAudioContext, big = !!window.PulseNative || matchMedia('(pointer:coarse)').matches;
    try { actx = big ? new AC({ latencyHint: .25 }) : new AC(); } catch { actx = new AC(); }
    actx.addEventListener('statechange',()=>health?.event('context:'+actx.state));
    analyser = actx.createAnalyser(); analyser.fftSize = 512; analyser.smoothingTimeConstant = .82;
    decks.forEach(d => { const src = actx.createMediaElementSource(d.audio); d.hp = actx.createBiquadFilter(); d.hp.type = 'highpass'; d.hp.frequency.value = 10; d.lp = actx.createBiquadFilter(); d.lp.type = 'lowpass'; d.lp.frequency.value = 22000; src.connect(d.hp); d.hp.connect(d.lp); d.g = actx.createGain(); d.g.gain.value = d.vol ?? d.audio.volume; d.audio.volume = 1; d.lp.connect(d.g); });
    spInit(); decks.forEach(d => d.g.connect(SP.inp)); SP.out.connect(analyser);
    analyser.connect(actx.destination); freq = new Uint8Array(analyser.frequencyBinCount);
  } catch (e) { console.warn(e); }
}
// volume of own files goes through a GainNode with a short smoothing curve: no clicks/"zipper" noise on fades, start, pause and volume drags
function dVol(d, v) {
  v = Math.max(0, Math.min(1, v)); d.vol = v;
  if (d.g && actx) { try { const t = actx.currentTime; if (d.g.gain.cancelAndHoldAtTime) d.g.gain.cancelAndHoldAtTime(t); else { d.g.gain.cancelScheduledValues(t); d.g.gain.setValueAtTime(d.g.gain.value, t); } d.g.gain.setTargetAtTime(v, t, 0.025); } catch { d.g.gain.value = v; } if (d.audio.volume !== 1) d.audio.volume = 1; }
  else d.audio.volume = v;
  if (d.ytReady && !d.preloading) d.yt.setVolume(Math.round(v * 100));
}
const unPause = d => { if (d.pauseT) { clearTimeout(d.pauseT); d.pauseT = 0; } };
function dStop(d) {
  d.token++; unPause(d); clearTimeout(d.retireT); clearTimeout(d.softT); d.soft = false; d.pending = null;
  const kind = d.kind;
  d.track = null; d.kind = null; d.ready = false; d.lyricsReady = false; d.preloading = false; d.prepared = false; d.ytLoadedTrack = null;
  // Clear identity before pause/load: queued media events cannot pause a new track.
  if (d.audio.getAttribute('src')) { d.audio.pause(); d.audio.removeAttribute('src'); d.audio.load(); }
  if (kind === 'yt' && d.ytReady) d.yt.stopVideo();
}
function gainRamp(d, value, ms) {
  // Iframe playback is NOT routed through this deck's retained local GainNode.
  if(d.kind!=='local'||!d.g||!actx||actx.state!=='running')return false;
  const gain=d.g.gain,t=actx.currentTime;
  try {
    if(gain.cancelAndHoldAtTime)gain.cancelAndHoldAtTime(t);
    else {gain.cancelScheduledValues(t);gain.setValueAtTime(gain.value,t);}
    gain.linearRampToValueAtTime(value,t+ms/1000);d.vol=value;
    return true;
  }catch{return false;}
}
async function quietDeck(d, ms=80) {
  const token=d.token;
  if(!gainRamp(d,0,ms)) {
    const from=d.vol??V(),start=performance.now();
    while(d.token===token) {
      const progress=Math.min(1,(performance.now()-start)/ms);
      dVol(d,from*(1-progress)*(1-progress));
      if(progress>=1)break;
      await new Promise(resolve=>setTimeout(resolve,16));
    }
  } else await new Promise(resolve=>setTimeout(resolve,ms));
  // Give the decoder a render quantum at zero before pause/removeAttribute/load.
  if(d.token===token){dVol(d,0);await new Promise(resolve=>setTimeout(resolve,24));}
}
function retireDeck(d) {
  clearTimeout(d.retireT);const token=d.token;
  if(gainRamp(d,0,80)) {
    d.retireT=setTimeout(()=>{if(d.token===token&&d!==D())dStop(d);},110);
    return;
  }
  const start=performance.now(),from=d.vol??V();
  const step=()=>{
    if(d.token!==token||d===D())return;
    const progress=Math.min(1,(performance.now()-start)/80);
    dVol(d,from*(1-progress)*(1-progress));
    d.retireT=setTimeout(progress<1?step:()=>{if(d.token===token&&d!==D())dStop(d);},progress<1?16:24);
  };step();
}
// Bound local audio object URLs while never revoking the current or either deck's source.
// A revoked URL is recreated from IndexedDB when the track is played again.
function trimAudioURLs(requestedId) {
  while (urls.size > 5) {
    const id = [...urls.keys()].find(k => k !== requestedId && k !== S.cur && !decks.some(d => d.track === k));
    if (id === undefined) break;
    URL.revokeObjectURL(urls.get(id)); urls.delete(id);
  }
}
async function blobURL(id) {
  if (SP.mem.has(id)) return SP.mem.get(id);
  if (!urls.has(id)) {
    const b = await DB.get('blobs', id); if (!b) return null;
    // Concurrent requests may have populated the cache while IndexedDB was reading.
    if (!urls.has(id)) urls.set(id, URL.createObjectURL(b));
  }
  const u = urls.get(id); urls.delete(id); urls.set(id, u);
  trimAudioURLs(id); return u;
}
// a downloaded YouTube track plays from the saved file (works offline); video mode streams it as usual
const playKind = t => t.kind === 'yt' && !t.live && (t.dl || SP.mem.has(t.id)) && (isOffline() || !S.videoMode || t.noEmbed || t.audioFallback || S.cfg.ytRelay) ? 'local' : t.kind;
async function dLoad(d, t, mode) { // mode: 'play' | 'preload'
  const resume = mode === 'play' && resumePending?.id === t.id && !t.live ? resumePending : null;
  if (t.live && resumePending?.id === t.id) resumePending = null;
  const k = playKind(t);
  if (d.kind && (d.track !== t.id || d.kind !== k || mode === 'preload')) dStop(d);
  const token = ++d.token; unPause(d);
  d.track = t.id; d.kind = k; d.ready = false; d.lyricsReady = false; d.preloading = mode === 'preload'; d.prepared = mode === 'preload';
  if (k === 'local') {
    ensureAudioGraph();
    const u = await blobURL(t.id); if (d.token !== token) return;
    if (!u && t.kind === 'yt') { t.dl = null; DB.put('tracks', t); paintDL(t.id); if(isOffline()){dStop(d);if(mode==='play'){setPlaying(false);toast('Скачанный файл не найден. Подключитесь к интернету и скачайте трек снова');}return;} return dLoad(d, t, mode); }
    if (!u) { if (mode === 'play') toast('Файл не найден'); d.track = null; return; }
    d.audio.src = u;
    if (mode === 'play') {
      const begin = () => {
        if (d.token !== token || d.track !== t.id || d !== D()) return;
        if (resume) { try { d.audio.currentTime = boundedPosition(resume.position, d.audio.duration); } catch {} if (resumePending === resume) resumePending = null; }
        d.audio.play().catch(() => {});
      };
      if (resume && d.audio.readyState < 1) d.audio.addEventListener('loadedmetadata', begin, { once: true }); else begin();
    }
    else { d.audio.load(); d.ready = d.audio.readyState >= 3; }
  } else {
    const go = () => { if (d.token !== token) return; if (mode === 'preload') d.yt.mute(); else { d.yt.unMute(); d.yt.setVolume(Math.round((d.vol ?? 1) * 100)); } d.ytLoadedTrack = t.id; try { d.yt.loadVideoById(resume ? { videoId: t.ytId, startSeconds: boundedPosition(resume.position, t.duration) } : t.ytId); } catch (e) { if (d.token === token) d.ytLoadedTrack = null; throw e; } if (resumePending === resume) resumePending = null; };
    if (d.ytReady) go(); else waitYT(d, go, token, mode);
  }
}
function dPlay(d) {
  unPause(d); d.prepared = false;
  if (d.kind === 'local') { d.preloading = false; ensureAudioGraph(); if (d.g && !fade && (d.vol ?? 1) > 0 && d.g.gain.value < (d.vol ?? 1) * 0.5) d.soft = true; d.audio.play().catch(() => {}); }
  else if (d.kind === 'yt') {
    if (!d.ytReady || d.ytLoadedTrack !== d.track) { const t = S.tracks.get(d.track); if (t) dLoad(d, t, 'play'); }
    else { d.preloading = false; d.yt.unMute(); d.yt.setVolume(Math.round((d.vol ?? 1) * 100)); d.yt.playVideo(); }
  }
}
function dPause(d) {
  if (d.kind === 'local') d.audio.pause();
  else if (d.kind === 'yt') {
    if (d.pending) { d.pending = null; d.token++; d.preloading = false; if (d === D()) setPlaying(false); }
    if (d.ytReady) d.yt.pauseVideo();
  }
}
const dTime = d => d.kind === 'local' ? d.audio.currentTime : (d.ytReady && d.kind === 'yt' ? d.yt.getCurrentTime() || 0 : 0);
const dDur = d => d.kind === 'local' ? (d.audio.duration || 0) : (d.ytReady && d.kind === 'yt' ? d.yt.getDuration() || 0 : 0);
function activate(d) { di = d.i; d.playEpoch = playTrack.tok || 0; decks.forEach(x => { if (x.ytReady) x.yt.getIframe().classList.toggle('on', x === d); }); }

// speaker icon follows the volume: muted / quiet / loud
const VOL_ICONS = ['<path d="M4 9h4l5-4v14l-5-4H4z"/><path d="M16.5 9.5l5 5m0-5l-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  '<path d="M4 9h4l5-4v14l-5-4H4zM16 8.5a5 5 0 0 1 0 7l-1.4-1.4a3 3 0 0 0 0-4.2z"/>',
  '<path d="M4 9h4l5-4v14l-5-4H4zM16 8.5a5 5 0 0 1 0 7l-1.4-1.4a3 3 0 0 0 0-4.2zM18.5 6a8.5 8.5 0 0 1 0 12l-1.4-1.4a6.5 6.5 0 0 0 0-9.2z"/>'];
function applyVolume() {
  const v = V();
  if (!fade) dVol(D(), v);
  $('#volFill').style.width = v * 100 + '%'; $('#volKnob').style.left = v * 100 + '%';
  const lvl = v <= 0 ? 0 : v < .5 ? 1 : 2, b = $('#btnMute');
  if (b.dataset.lvl !== String(lvl)) { b.dataset.lvl = lvl; b.querySelector('svg').outerHTML = '<svg data-ui-name="' + (lvl === 0 ? 'muted' : lvl === 1 ? 'volume-low' : 'volume') + '" viewBox="0 0 24 24">' + VOL_ICONS[lvl] + '</svg>'; window.SereinIcons?.mount(b); }
  b.classList.toggle('muted', lvl === 0); b.style.opacity = '';
}
function setPlaying(p) { const ch = S.playing !== p; S.playing = p; if (ch) { savePlaybackSession(); nativeUpdate();kickLoop(); } document.body.classList.toggle('playing', p); if (!window.PulseNative && 'mediaSession' in navigator) navigator.mediaSession.playbackState = p ? 'playing' : 'paused'; }

// Fade only after the decoder reports actual playback. No timeout can unmute a buffering deck.
let rampT = null;
function softIn(d) {
  d.soft = false; clearTimeout(d.softT); clearInterval(rampT);
  const token = d.token, t0 = performance.now(), duration = window.PulseNative ? 190 : 240;
  if(gainRamp(d,V(),duration))return;
  rampT = setInterval(() => {
    if (d !== D() || d.token !== token || fade) { clearInterval(rampT); return; }
    const p = Math.min(1, (performance.now() - t0) / duration);
    dVol(d, V() * p * p * (3 - 2 * p));
    if (p >= 1) clearInterval(rampT);
  }, 16);
}
function softPrep(d) {
  clearInterval(rampT); clearTimeout(d.softT); d.soft = true; dVol(d, 0);
  if (d.g && actx) { const t = actx.currentTime; d.g.gain.cancelScheduledValues(t); d.g.gain.setValueAtTime(0, t); }
}
// crossfade
let fade = null;
function startFade(from, to, sec) {
  const t0 = performance.now();
  fade = { from, to, timer: setInterval(() => {
    const p = Math.min(1, (performance.now() - t0) / (sec * 1000)), v = V();
    dVol(to, v * Math.sin(p * Math.PI / 2)); dVol(from, v * Math.cos(p * Math.PI / 2));
    if (p >= 1) endFade();
  }, 60) };
}
function endFade() {
  if (!fade) return;
  clearInterval(fade.timer); const { from, to } = fade; fade = null;
  retireDeck(from); dVol(to, V()); smFilt(from, 10, 22000); smFilt(to, 10, 22000); schedulePreload();
}
/* ================= SMART TRANSITIONS ================= */
// For own files Serein decodes the track at a low sample rate, finds the tempo, the beat grid and where the outro starts,
// then mixes on a bar line with a DJ-style bass swap. YouTube gives no access to audio, so there it uses a timed curve.
const SM = new Map();
function smFilt(d, hp, lp, at = 0) { if (!actx || !d.hp) return; const t = actx.currentTime + at; try { d.hp.frequency.cancelScheduledValues(t); d.lp.frequency.cancelScheduledValues(t); d.hp.frequency.setTargetAtTime(hp, t, .08); d.lp.frequency.setTargetAtTime(lp, t, .08); } catch {} }
async function smAnalyze(id) {
  if (SM.has(id)) return SM.get(id);
  const t = S.tracks.get(id); if (!t || t.kind !== 'local') return null;
  const cached = await DB.get('kv', 'sm:' + id).catch(() => null); if (cached) { SM.set(id, cached); return cached; }
  SM.set(id, null);
  try {
    const blob = await DB.get('blobs', id); if (!blob || blob.size > 60e6) return null;
    const rate = 11025, oc = new OfflineAudioContext(1, rate, rate), buf = await oc.decodeAudioData(await blob.arrayBuffer());
    const ch = buf.getChannelData(0), ch2 = buf.numberOfChannels > 1 ? buf.getChannelData(1) : null, fps = 50, hop = Math.floor(buf.sampleRate / fps), n = Math.floor(ch.length / hop);
    const en = new Float32Array(n);
    // Smart-mix analysis is optional, but may process a long file. Yield the
    // main thread between chunks so touches and playback UI can run.
    let yieldedAt=performance.now(), steps=0;
    const yieldWork=async()=>{await new Promise(resolve=>setTimeout(resolve,0));yieldedAt=performance.now();};
    for (let i = 0; i < n; i++) { if ((i & 255) === 0 && performance.now()-yieldedAt > 8) await yieldWork(); let e = 0; for (let k = i * hop, end = k + hop; k < end; k++) { const v = ch2 ? (ch[k] + ch2[k]) * .5 : ch[k]; e += v * v; } en[i] = Math.sqrt(e / hop); }
    // onset envelope -> tempo by autocorrelation (70..180 BPM)
    const on = new Float32Array(n); for (let i = 1; i < n; i++) { if ((i & 4095) === 0 && performance.now()-yieldedAt > 8) await yieldWork(); on[i] = Math.max(0, Math.log(1e-4 + en[i]) - Math.log(1e-4 + en[i - 1])); }
    let best = 0, lagB = 25; for (let lag = Math.round(fps * 60 / 180); lag <= Math.round(fps * 60 / 70); lag++) { let a = 0; for (let i = lag; i < n; i++) { if ((++steps & 4095) === 0 && performance.now()-yieldedAt > 8) await yieldWork(); a += on[i] * on[i - lag]; } if (a > best) { best = a; lagB = lag; } }
    let ph = 0, pb = -1; for (let o = 0; o < lagB; o++) { let a = 0; for (let i = o; i < n; i += lagB) { if ((++steps & 4095) === 0 && performance.now()-yieldedAt > 8) await yieldWork(); a += on[i]; } if (a > pb) { pb = a; ph = o; } }
    const sm = new Float32Array(n), W2 = fps; let acc = 0; for (let i = 0; i < n; i++) { if ((i & 4095) === 0 && performance.now()-yieldedAt > 8) await yieldWork(); acc += en[i]; if (i >= W2) acc -= en[i - W2]; sm[i] = acc / Math.min(i + 1, W2); }
    // Native numeric typed-array sorting avoids boxing every sample and running
    // a JS comparator for each comparison. The median value is unchanged.
    const sorted = sm.slice().sort(), med = sorted[Math.floor(sorted.length * .5)] || 1e-3;
    let musicEnd = n - 1; while (musicEnd > 0 && sm[musicEnd] < med * .3) musicEnd--;
    let intro = 0; while (intro < n - 1 && sm[intro] < med * .12) intro++;
    const bpm = 60 * fps / lagB, beat = lagB / fps, L = Math.min(12, Math.max(6, beat * 16));
    // outro = strongest energy drop in the last part of the song
    let T = musicEnd / fps - L, drop = 1; const w = 4 * fps, from = Math.max(Math.floor(n * .55), musicEnd - 35 * fps), to = musicEnd - 3 * fps;
    for (let i = from; i < to; i += 5) { if ((++steps & 255) === 0 && performance.now()-yieldedAt > 8) await yieldWork(); let a = 0, b = 0; for (let k = 1; k <= w; k++) { a += en[Math.max(0, i - k)]; b += en[Math.min(n - 1, i + k)]; } const r = b / (a || 1e-6); if (r < drop) { drop = r; if (r < .7) T = i / fps; } }
    // snap the start to a bar line (4 beats)
    const bar = beat * 4, p0 = ph / fps; T = p0 + Math.round((T - p0) / bar) * bar;
    const dur = n / fps; T = Math.max(dur * .5, Math.min(T, musicEnd / fps - 2));
    const res = { T: +T.toFixed(2), L: +Math.min(L, Math.max(4, musicEnd / fps - T + 1)).toFixed(2), intro: Math.max(0, intro / fps - .15), bpm: Math.round(bpm), beat, dur };
    SM.set(id, res); saveKV('sm:' + id, res); return res;
  } catch (e) { console.warn('smart analyze', e); return null; }
}
function smPlan(d) {
  const dur = dDur(d); if (!dur) return null;
  const a = d.kind === 'local' && SM.get(d.track);
  if (a && Math.abs(a.dur - dur) < 3) return { T: a.T, L: a.L, beat: a.beat };
  const tk = S.tracks.get(d.track);
  if (d.kind === 'yt' || (tk && tk.kind === 'yt')) {
    // Lyrics can belong to another edit and only timestamp the START of a line.
    // Never use them to cut audio; fallback stays near the actual media end.
    const L = dur > 150 ? 10 : dur > 90 ? 8 : 5;
    return { T: dur - L - .5, L, beat: .5, yt: true };
  }
  const L = dur > 90 ? 9 : 5; return { T: dur - L - .3, L, beat: .5 };
}
// with smart transitions the next track is always loaded in advance (an overlap is impossible if YouTube is still buffering)
function smPreload(lead) {
  const ni = peekNextIdx(); if (ni < 0) return;
  const id = S.queue[ni], t = S.tracks.get(id), o = O();
  if (!t || t.live || id === S.cur || o.track === id || lead > 30 || smPreload.tried === id) return;
  smPreload.tried = id; dLoad(o, t, 'preload');
}
function smStart(from, to, L) {
  const tReq = performance.now(), dual = from.kind === 'local' && to.kind === 'local' && actx;
  let t0 = to.kind === 'yt' ? 0 : tReq;
  if (dual) { smFilt(to, 320, 22000); }
  let swapped = false;
  fade = { from, to, smart: true, timer: setInterval(() => {
    if (!t0) { // incoming YouTube video: hold the curve until it actually plays (max 4 s)
      let st = -1; try { st = to.ytReady ? to.yt.getPlayerState() : -1; } catch {}
      if (st === 1 || performance.now() - tReq > 4000) t0 = performance.now(); else { dVol(to, 0); return; }
    }
    const p = Math.min(1, (performance.now() - t0) / (L * 1000)), v = V();
    // incoming rises fast (but without bass), outgoing keeps the floor until the swap, then melts away
    const vin = p < .45 ? Math.sin(p / .45 * Math.PI / 2) * .85 : .85 + (p - .45) / .55 * .15;
    const vout = p < .5 ? 1 : Math.cos((p - .5) / .5 * Math.PI / 2);
    dVol(to, v * vin); dVol(from, v * Math.max(0, vout));
    if (dual && !swapped && p >= .5) { swapped = true; smFilt(from, 280, 22000); smFilt(to, 10, 22000); }
    if (dual && p >= .7) smFilt(from, 280, 22000 * Math.pow(.05, (p - .7) / .3));
    if (!dual && from.kind === 'local' && actx && p > .5) smFilt(from, 10, 22000 * Math.pow(.08, (p - .5) / .5));
    if (p >= 1) endFade();
  }, 40) };
}
let smPending = null;

async function playTrack(id, { fade: withFade = false, startAt = null } = {}) {
  if (startAt === null) resumePending = null;
  else resumePending = { id, position: Math.max(0, Number(startAt) || 0) };
  const t = S.tracks.get(id); if (!t) return;
  if (t.kind === 'yt' && !t.dl && isOffline()) {
    const j = S.queue.findIndex((x, k) => k > S.qi && offlineOK(x));
    if (S.queue[S.qi] === id && j > 0) { S.qi = j; toast('Нет подключения к интернету. Играют скачанные треки'); return playTrack(S.queue[j], { fade: withFade }); }
    return toast('Нет подключения к интернету. Без него играют свои файлы и скачанные треки');
  }
  health?.hold('skip', 1200);
  const tok = playTrack.tok = (playTrack.tok || 0) + 1;
  // An old session may contain a giant live-DVR position from a previous version.
  // Do not seek an unknown-duration YouTube item to that old position.
  if (t.kind === 'yt' && !t.dl) {
    const probe=verifyYTLive(id);
    if (startAt !== null) {
      await Promise.race([probe,new Promise(r=>setTimeout(r,1800))]);
      if (playTrack.tok !== tok) return;
      const dur=Number(t.duration), at=Number(startAt);
      // Do not restore stale end-of-track or unknown/live DVR positions.
      if (t.live || !Number.isFinite(dur) || dur<=0 || dur>7*86400 || (dur>3 && at>=dur-1)) {resumePending=null;startAt=null;}
    }
  }
  const failure = ytFailures.get(id);
  if (!t.dl && !SP.mem.has(id) && failure && failure.source === t.ytId && failure.kind === 'unavailable' && Date.now() - failure.at < 300000) { S.cur = id; lyricsSelected(id); paintNow(); setPlaying(false); dPause(D()); ytPlaybackFailure(id); return; }
  SP.fail.delete(id); // starting (or restarting) a track always tries surround again
  if ((t.noEmbed || t.audioFallback || S.cfg.ytRelay) && spCan(t) && !SP.mem.has(id)) { // YouTube will not play it in its player: the audio is fetched first
    const cd = D(); if (S.playing && cd.track && cd.track !== id) dPause(cd);
    S.cur = id; lyricsSelected(id); paintNow(); highlight(); toast('Загрузка аудио через Serein…', 2600);
    await spWait(id, 45000); if (playTrack.tok !== tok) return;
    if (!SP.mem.has(id)) { dPause(D()); setPlaying(false); ytPlaybackFailure(id); return; }
  } else if (spMode() !== 'off' && spCan(t) && !SP.mem.has(id) && !S.videoMode) {
    const cd = D(), was = cd.track; if (S.playing && was) { if (cd.kind === 'local' && cd.g && actx) { cd.g.gain.cancelScheduledValues(actx.currentTime); cd.g.gain.setTargetAtTime(0, actx.currentTime, .05); setTimeout(() => { if (cd.track === was) cd.audio.pause(); }, 220); } else dPause(cd); }
    S.cur = id; lyricsSelected(id); paintNow(); highlight();
    await spWait(id); if (playTrack.tok !== tok) return;
  }
  S.cur = id; lyricsSelected(id); S.kind = playKind(t);
  if (spMode() !== 'off') setTimeout(() => S.cur === id && spOnTrack(id), 1200);
  S.recent = [id, ...S.recent.filter(x => x !== id)].slice(0, 30); saveKV('recent', S.recent);
  endFade();
  const cur = D(), oth = O(), cf = withFade && S.playing ? S.cfg.crossfade : 0;
  // Rapid skips can reuse a still-audible retiring deck. Silence it before replacing src.
  if(oth.track && oth.track!==id && (oth.retireT || (oth.kind==='local'&&!oth.audio.paused))) {
    await quietDeck(oth,50);
    if(playTrack.tok!==tok)return;
  }
  if (S.cfg.smartMix && t.kind === 'local') setTimeout(() => S.cur === id && smAnalyze(id), 6000);
  const othReady = startAt === null && !t.live && oth.prepared === true && oth.track === id && oth.kind === playKind(t) && (oth.ready || oth.preloading);
  const sm = smPending; smPending = null;
  if (sm && withFade && S.playing && cur.track) {
    dVol(oth, 0); activate(oth);
    // Start the incoming track at zero: an energy heuristic must not skip a quiet vocal intro.
    if (othReady) dPlay(oth); else dLoad(oth, t, 'play');
    smStart(cur, oth, sm.L);
  } else if (cf > 0 && cur.track) {
    dVol(oth, 0); activate(oth);
    if (othReady) dPlay(oth); else dLoad(oth, t, 'play');
    startFade(cur, oth, cf);
  } else if (othReady) {
    activate(oth); retireDeck(cur); softPrep(oth); dPlay(oth);
  } else {
    // Never replace src on the audible deck. Reuse the idle decoder, retire the old one independently.
    dStop(oth); activate(oth); retireDeck(cur); softPrep(oth); dLoad(oth, t, 'play');
  }
  if (t.kind !== 'yt' && S.videoMode) toggleVideo(false);
  paintNow(); lastSeek=''; paintSeek(curTime(),curDur()); highlight(); schedulePreload();
  // heavier UI work waits until the browser is idle, so it does not compete with the track start
  clearTimeout(uiLateT); uiLateT = setTimeout(() => { const run = () => { if (S.cur !== id) return; renderQueue(); renderQP(); if (S.view.name === 'search') paintYT(); lyrOnTrack(); }; window.requestIdleCallback ? requestIdleCallback(run, { timeout: 900 }) : run(); }, LITE_SWITCH ? 700 : 150);
  if (S.radio) setTimeout(() => S.cur === id && extendRadio(), LITE_SWITCH ? 1500 : 0);
  else if (S.queueContext !== 'liked' && S.cfg.autoMix !== false && repeatMode() === 'off' && S.qi >= S.queue.length - 1 && canMix()) {
    clearTimeout(autoT); autoT = setTimeout(() => { if (S.cur === id && S.queueContext !== 'liked' && !S.radio && S.qi >= S.queue.length - 1) autoContinue().then(ok => { if (ok) { renderQueue(); renderQP(); schedulePreload(); } }); }, 12000);
  }
  statStart(id);
  savePlaybackSession();
}
let autoT, uiLateT;
const LITE_SWITCH = matchMedia('(pointer:coarse)').matches;
// preload the next track into the idle deck so it starts instantly — not right at the start of the current one (loading a second
// YouTube player / file at the same moment made the start stutter), and earlier only when a crossfade is close
let preloadT;
function schedulePreload() { clearTimeout(preloadT); preloadT = setTimeout(preloadNext, LITE_SWITCH ? 15000 : 9000); }
function peekNextIdx() { if (!S.queue.length) return -1; if (S.qi < S.queue.length - 1) return S.qi + 1; return repeatMode() === 'all' ? 0 : -1; }
function preloadNext() {
  if (!S.cfg.preload || fade || repeatMode() === 'one') return;
  const ni = peekNextIdx(); if (ni < 0) return;
  const id = S.queue[ni], t = S.tracks.get(id), o = O();
  if (!t || t.live || id === S.cur || o.track === id) return;
  dLoad(o, t, 'preload');
  if (S.cfg.smartMix && t.kind === 'local') setTimeout(() => smAnalyze(id), 1500);
}
function playList(ids, start = 0, ctx) {
  const selected=start, chosen=ids[selected], available=[]; let selectedAvailable=-1;
  for (let i=0;i<ids.length;i++) {
    const id=ids[i]; if (!S.tracks.has(id) || (isOffline() && !offlineOK(id))) continue;
    if (i===selected) selectedAvailable=available.length;
    available.push(id);
  }
  ids=available; start=selectedAvailable>=0 ? selectedAvailable : Math.max(0,ids.indexOf(chosen));
  if (!ids.length) return toast(isOffline() ? 'Нет доступных офлайн треков' : 'Здесь пока пусто');
  queueEpoch++; S.mixSeed = null; S.queueContext = ctx || (S.view.name === 'liked' ? 'liked' : 'other'); paintModes();
  S.ctxList = ids.slice(); S.radio = null;
  if (S.shuffle) { const first = ids[start], rc = new Set(S.recent.slice(0, 15)), rest = ids.filter((_, i) => i !== start); shuffleArr(rest); const fr = rest.filter(x => !rc.has(x)), old = rest.filter(x => rc.has(x)); S.queue = [first, ...fr, ...old]; S.qi = 0; } // just-heard songs go last
  else { S.queue = ids.slice(); S.qi = start; }
  S.mixSeed = S.queue[S.qi] || null;
  playTrack(S.queue[S.qi]);
}
function shuffleArr(a) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
function togglePlay() {
  if (!S.cur) { const all = sortedTracks().map(t => t.id); return playList(all, 0); }
  if (resumePending?.id === S.cur && D().track !== S.cur) return playTrack(S.cur, { startAt: resumePending.position });
  endFade();
  const d = D();
  if(d.relayFlight){d.relayFlight.cancelled=true;DL.prog.set(d.relayFlight.key,-1);d.relayFlight=null;setPlaying(false);toast('Подключение отменено');return;}
  if (S.playing || d.pending) {
    // own files: a 0.1 s fade-out before the pause instead of a hard cut (a hard cut clicks)
    if (d.kind === 'local' && d.g && actx && actx.state === 'running' && !d.audio.paused) {
      clearInterval(rampT); d.soft = false; try { const t = actx.currentTime; d.g.gain.cancelScheduledValues(t); d.g.gain.setTargetAtTime(0, t, 0.03); } catch {}
      unPause(d); d.pauseT = setTimeout(() => { d.pauseT = 0; d.audio.pause(); }, 140); setPlaying(false);
    } else dPause(d);
  } else if (d.pauseT) { unPause(d); dVol(d, V()); setPlaying(true); } // pressed again during the fade-out
  else dPlay(d);
}
function next(auto = false, withFade = false) {
  if (!S.queue.length) return;
  if (S.qi < S.queue.length - 1) S.qi++;
  else if (auto && S.queueContext !== 'liked' && repeatMode() === 'off' && S.cfg.autoMix !== false && canMix()) { const epoch = queueEpoch; autoContinue().then(ok => { if (epoch !== queueEpoch) return; if (ok && S.qi < S.queue.length - 1) { S.qi++; playTrack(S.queue[S.qi]); renderQP(); } else setPlaying(false); }); return; }
  else if (repeatMode() === 'all' || !auto) { if (S.shuffle) { shuffleArr(S.queue); } S.qi = 0; }
  else { setPlaying(false); return; }
  playTrack(S.queue[S.qi], { fade: withFade });
}
function prev() {
  if (curTime() > 3) return seekTo(0);
  if (!S.queue.length) return;
  S.qi = S.qi > 0 ? S.qi - 1 : S.queue.length - 1; playTrack(S.queue[S.qi]);
}
function onEnded() {
  if (fade) return;
  if (S.sleep && S.sleep.end) { S.sleep = null; setPlaying(false); toast('🌙 Таймер сна: спокойной ночи'); paintSleep(); return; }
  if (repeatMode() === 'one') { historyVisit = null; seekTo(0); dPlay(D()); } else next(true);
}
const curTime = () => liveTrack(S.tracks.get(S.cur)) ? 0 : (resumePending?.id === S.cur ? resumePending.position : (D().track === S.cur ? dTime(D()) : 0));
const curDur = () => liveTrack(S.tracks.get(S.cur)) ? 0 : ((D().track === S.cur ? dDur(D()) : 0) || S.tracks.get(S.cur)?.duration || 0);
function seekTo(sec) { lyricsClockAnchor = null; if (liveTrack(S.tracks.get(S.cur))) return; if (resumePending?.id === S.cur) { resumePending.position = boundedPosition(sec, S.tracks.get(S.cur)?.duration); savePlaybackSession(); if (D().track !== S.cur) { kickLoop(); return; } } const d = D(); if (d.kind === 'local') d.audio.currentTime = sec; else if (d.ytReady && d.kind === 'yt') d.yt.seekTo(sec, true); kickLoop(); setTimeout(() => { nativeProgress(true); presence(true); kickLoop(); }, 250); }
decks.forEach(d => {
  const a = d.audio; a.preload = 'auto';
  for(const event of ['waiting','stalled','playing','seeking','error'])a.addEventListener(event,()=>health?.event('audio:'+event));
  a.onplay = () => { if (d === D() && d.kind === 'local' && !a.paused) setPlaying(true); };
  a.onplaying = () => { if (d === D() && d.kind === 'local' && d.soft) softIn(d); };
  a.oncanplay = () => { if (d.kind === 'local') d.ready = true; };
  // A decoder underflow already emits silence. Muting here adds a discontinuity
  // and can leave an advancing stream at zero if a queued waiting event is stale.
  // Preserve its envelope; only a deliberate track start/pause may change gain.
  a.onpause = () => d === D() && d.kind === 'local' && a.paused && setPlaying(false);
  a.onended = () => d === D() && d.kind === 'local' && onEnded();
  a.onerror = () => { if (d === D() && d.kind === 'local' && a.getAttribute('src')) { const token=d.token, id=d.track; toast('Формат не поддерживается — включаю следующий трек'); setTimeout(() => { if (d===D() && d.token===token && d.track===id && S.cur===id) next(true); }, 600); } else if (d !== D()) { d.track = null; d.ready = false; } };
  a.onloadedmetadata = () => { d.lyricsReady = true; if (d === D()) setTimeout(() => nativeProgress(true), 100); const t = S.tracks.get(d.track); if (t && !t.duration && a.duration) { t.duration = a.duration; DB.put('tracks', t); updateRow(t.id); } if (d === D() && t) lyricsDurationChanged(t.id); };
});
// engine tick: auto-crossfade + sleep timer (setInterval keeps working in background)
setInterval(() => {
  if (S.sleep && S.sleep.at && Date.now() >= S.sleep.at) { S.sleep = null; if (S.playing) togglePlay(); toast('🌙 Таймер сна: спокойной ночи'); paintSleep(); }
  if (!S.playing || fade || !S.cur || liveTrack(S.tracks.get(S.cur))) return;
  if (S.cfg.smartMix && repeatMode() !== 'one' && !(S.sleep && S.sleep.end) && peekNextIdx() >= 0) {
    const d = D(), pl = smPlan(d), tm = dTime(d);
    if (pl && dDur(d) > 40) smPreload(pl.T - tm);
    if (pl && dDur(d) > 40 && tm >= pl.T && tm < dDur(d) - .5) { smPending = pl; next(true, true); }
    return;
  }
  const cf = S.cfg.crossfade; if (!cf || repeatMode() === 'one' || (S.sleep && S.sleep.end)) return;
  const d = D(), dur = dDur(d), tm = dTime(d), rem = dur - tm;
  if (dur > cf * 2 + 2 && rem <= cf && rem > .25 && peekNextIdx() >= 0) next(true, true);
}, 250);

function queueNext(ids) { if (!S.queue.length) return playList(ids); S.queue.splice(S.qi + 1, 0, ...ids); renderQueue(); renderQP(); schedulePreload(); toast('Будет следующим'); }
function queueAdd(ids) { if (!S.queue.length) return playList(ids); S.queue.push(...ids); renderQueue(); renderQP(); toast('Добавлено в очередь'); }

/* ================= NOW PLAYING UI ================= */
let lastColorFor = null;
let colT;
const APP_ICONS = [['ruby', 'Ruby · красная'], ['graphite', 'Graphite'], ['pearl', 'Pearl'], ['volt', 'Volt'], ['pulse', 'Serein'], ['luna', 'Лунный свет'], ['ember', 'Искра'], ['sakurapulse', 'Сакура · Serein'], ['neon', 'Неон'], ['sunset', 'Закат'], ['vinyl', 'Винил'], ['ocean', 'Океан'], ['matrix', 'Матрица'], ['mono', 'Светлая'], ['dark', 'Чёрная'], ['sakura', 'Сакура'], ['tokyo', 'Токио'], ['oto', 'Звук 音'], ['japan', 'Хиномару'], ['torii', 'Тории'], ['fuji', 'Фудзи'], ['seigaiha', 'Волны'], ['neko', 'Неко'], ['catears', 'Неко-наушники'], ['onigiri', 'Онигири'], ['onigirip', 'Онигири розовый'], ['nekopulse', 'Неко · Serein'], ['nekonoir', 'Неко-неон'], ['gold', 'Золото'], ['cyber', 'Кибер'], ['aurora', 'Аврора'], ['fire', 'Огонь'], ['lofi', 'Lo-Fi'], ['space', 'Космос']];
// Small, illustration-specific playback accents; artwork itself stays untouched.
const BRAND_MOTION = {
  "ruby": "<g class=\"fx-sweep\" stroke=\"#fff0f2\"><path d=\"M5 10l3-3m-2 7 5-5\"/></g>",
  "graphite": "<g class=\"fx-scan\" stroke=\"#d8e6ff\"><path d=\"M4 8h34\" opacity=\".55\"/><path d=\"M8 10h8\"/></g>",
  "pearl": "<g class=\"fx-twinkle\" stroke=\"#ffffff\"><path d=\"M33 4v6m-3-3h6\"/><circle cx=\"8\" cy=\"34\" r=\"1\" fill=\"#fff\" stroke=\"none\"/></g>",
  "volt": "<g class=\"fx-flash\" stroke=\"#dfff90\"><path d=\"M32 3l-3 5h3l-2 4\" stroke-width=\"1.7\"/></g>",
  "pulse": "<g class=\"fx-dash\" stroke=\"#fff\"><rect x=\"2\" y=\"2\" width=\"38\" height=\"38\" rx=\"11\" pathLength=\"100\"/></g>",
  "luna": "<g class=\"fx-twinkle\" stroke=\"#e1e3ff\"><path d=\"M33 5v6m-3-3h6\"/><circle cx=\"28\" cy=\"4\" r=\".8\" fill=\"#fff\" stroke=\"none\"/></g>",
  "ember": "<g class=\"fx-rise\" stroke=\"#ffc69e\"><path d=\"M29 13c-1-2 1-3 1-5 2 2 2 4 1 6\"/><circle cx=\"33\" cy=\"7\" r=\".8\" fill=\"#ffd8ae\" stroke=\"none\"/></g>",
  "sakurapulse": "<g class=\"fx-fall\" fill=\"#ffc5e3\" stroke=\"none\"><ellipse cx=\"8\" cy=\"3\" rx=\"1.4\" ry=\"2\" transform=\"rotate(-38 8 3)\"/><ellipse cx=\"31\" cy=\"6\" rx=\"1\" ry=\"1.6\" transform=\"rotate(30 31 6)\"/></g>",
  "neon": "<g class=\"fx-dash\" stroke=\"#f4c5ff\"><rect x=\"2\" y=\"2\" width=\"38\" height=\"38\" rx=\"11\" pathLength=\"100\"/></g><g class=\"fx-twinkle\" stroke=\"#fff\"><path d=\"M33 5v4m-2-2h4\"/></g>",
  "sunset": "<g class=\"fx-breathe\" stroke=\"#ffdf8a\"><path d=\"M9 16h3m18 0h3M12 10l2 2m14-2-2 2\"/></g>",
  "vinyl": "",
  "ocean": "",
  "matrix": "<g class=\"fx-rain\" stroke=\"#a2ffb8\"><path d=\"M6 4v4m4-1v2m24-4v5m-3-8v3\"/></g>",
  "mono": "<g class=\"fx-sweep\" stroke=\"#707b8c\"><path d=\"M5 9l3-3m-1 7 4-4\"/></g>",
  "dark": "<g class=\"fx-twinkle\" stroke=\"#f1f4ff\"><path d=\"M33 5v5m-2.5-2.5h5\"/></g>",
  "sakura": "<g class=\"fx-fall\" fill=\"#fff5fa\" stroke=\"none\"><ellipse cx=\"10\" cy=\"2\" rx=\"1.3\" ry=\"2\" transform=\"rotate(-40 10 2)\"/><ellipse cx=\"31\" cy=\"5\" rx=\"1\" ry=\"1.7\" transform=\"rotate(35 31 5)\"/></g>",
  "tokyo": "<g class=\"fx-scan\" stroke=\"#f6a8ef\"><path d=\"M4 34h34\" opacity=\".7\"/><path d=\"M8 32h5\"/></g>",
  "oto": "<g class=\"fx-pulse\" stroke=\"#ff6a87\"><path d=\"M4 15v4m3-7v9m28-7v6m3-9v11\"/></g>",
  "japan": "<g class=\"fx-orbit\" stroke=\"#f9d2ce\"><path d=\"M21 3a18 18 0 0 1 7 1.4\"/><circle cx=\"29\" cy=\"5\" r=\".8\" fill=\"#fff\" stroke=\"none\"/></g>",
  "torii": "<g class=\"fx-glint\" stroke=\"#ffdda3\"><path d=\"M21 21v6m-3-3h6\"/></g>",
  "fuji": "<g class=\"fx-cloud\" stroke=\"#e7e9ff\"><path d=\"M6 13q2-2 4 0t4 0\"/></g>",
  "seigaiha": "<g class=\"fx-wave\" stroke=\"#ffffff\"><path d=\"M2 33q3-3 6 0t6 0m14 1q3-3 6 0t6 0\"/></g>",
  "neko": "<g class=\"fx-twinkle\" stroke=\"#fff\"><path d=\"M5 7v5m-2.5-2.5h5M34 31v4m-2-2h4\"/></g>",
  "catears": "<g class=\"fx-pulse\" stroke=\"#ffc5f3\"><path d=\"M7 21v8m3-7v6m22-6v6m3-7v8\"/></g>",
  "onigiri": "<g class=\"fx-twinkle\" stroke=\"#fff\"><path d=\"M8 7v5m-2.5-2.5h5\"/><circle cx=\"34\" cy=\"12\" r=\"1\" fill=\"#fff\" stroke=\"none\"/></g>",
  "onigirip": "<g class=\"fx-float\" fill=\"#fff0f7\" stroke=\"none\"><path d=\"M33 9c-2-2-4 0 0 3 4-3 2-5 0-3z\"/><circle cx=\"8\" cy=\"6\" r=\"1\"/></g>",
  "nekopulse": "<g class=\"fx-glint\" stroke=\"#fff\"><path d=\"M8 6v5M5.5 8.5h5m23 22v4m-2-2h4\"/></g>",
  "nekonoir": "",
  "gold": "<g class=\"fx-glint\" stroke=\"#fff0b3\"><path d=\"M31 5v7m-3.5-3.5h7\"/></g>",
  "cyber": "<g class=\"fx-scan\" stroke=\"#12121c\"><path d=\"M3 13h36\" opacity=\".65\"/><path d=\"M29 11h8\"/></g>",
  "aurora": "",
  "fire": "<g class=\"fx-rise\" stroke=\"#ffe1a2\"><path d=\"M7 32c-1-2 1-3 1-5 2 2 2 4 1 6\"/><circle cx=\"33\" cy=\"8\" r=\"1\" fill=\"#ffe1a2\" stroke=\"none\"/></g>",
  "lofi": "<g class=\"fx-twinkle\" stroke=\"#fff0b8\"><path d=\"M31 8v4m-2-2h4\"/><circle cx=\"34\" cy=\"18\" r=\".8\" fill=\"#fff0b8\" stroke=\"none\"/></g>",
  "space": ""
};
// Hand-positioned layers make the artwork itself breathe while music plays.
const BRAND_BLOOMS = {"sakura":[[45,44,15,0],[74,26,14,0.7],[76,73,14,1.5],[22,69,12,2.2]],"sakurapulse":[[18,20,16,0],[79,73,15,1.2]],"luna":[[48,48,28,0]],"sunset":[[50,43,30,0]],"fuji":[[76,30,16,0]],"ember":[[50,64,24,0]],"neko":[[32,66,13,0],[68,66,13,0.3]],"catears":[[15,64,12,0],[85,64,12,0.4]],"onigiri":[[50,56,25,0]],"onigirip":[[50,56,25,0.3]],"nekopulse":[[50,53,28,0]],"gold":[[49,49,31,0]],"neon":[[50,50,30,0]],"fire":[[50,51,31,0]],"aurora":[[50,50,31,0]],"space":[[50,48,30,0]]};
const BRAND_SCENES = {"ruby":"<g class=\"scene-glide\" stroke=\"#ffe3e8\"><path d=\"M3 25l4-4M32 34l5-5\"/></g><g class=\"scene-twinkle\" stroke=\"#fff\"><path d=\"M34 5v5m-2.5-2.5h5\"/></g>","graphite":"<g class=\"scene-glide\" stroke=\"#d5e5ff\" opacity=\".7\"><path d=\"M2 17l10-10M29 39l10-10\"/></g><g class=\"scene-dash\" stroke=\"#95b7dc\"><rect x=\"2\" y=\"2\" width=\"38\" height=\"38\" rx=\"10\" pathLength=\"100\"/></g>","pearl":"<g class=\"scene-orbit\" stroke=\"#fff\"><path d=\"M20 3a18 18 0 0 1 10 3\"/><circle cx=\"31\" cy=\"7\" r=\"1\" fill=\"#fff\" stroke=\"none\"/></g><g class=\"scene-twinkle delay-a\" stroke=\"#9eabc0\"><path d=\"M7 30v5m-2.5-2.5h5\"/></g>","volt":"<g class=\"scene-flash\" stroke=\"#d8ff7b\"><path d=\"M8 5l-3 6h3l-2 5M36 25l-3 5h3l-2 5\" stroke-width=\"1.7\"/></g><g class=\"scene-pulse\" stroke=\"#c6ff82\"><path d=\"M4 20h2m30 0h2\"/></g>","pulse":"<g class=\"scene-orbit\" stroke=\"#fff\"><path d=\"M21 2a19 19 0 0 1 9 2\" opacity=\".8\"/></g><g class=\"scene-twinkle\" stroke=\"#f7f7f7\"><path d=\"M34 6v4m-2-2h4\"/></g>","luna":"<g class=\"scene-orbit\" stroke=\"#cfdeff\"><path d=\"M21 3a18 18 0 0 1 12 5\"/><circle cx=\"34\" cy=\"9\" r=\".8\" fill=\"#fff\" stroke=\"none\"/></g><g class=\"scene-twinkle delay-a\" stroke=\"#fff\"><path d=\"M8 28v4m-2-2h4\"/></g>","ember":"<g class=\"scene-rise\" stroke=\"#ffd7b0\"><path d=\"M14 25c-3-5 2-6 1-10M29 23c3-4-1-5 0-8\"/></g><g class=\"scene-rise delay-a\" fill=\"#ffcf8d\" stroke=\"none\"><circle cx=\"11\" cy=\"15\" r=\"1\"/><circle cx=\"31\" cy=\"10\" r=\".8\"/></g>","sakurapulse":"<g class=\"scene-petal-a\" fill=\"#ffd5e7\" stroke=\"none\"><ellipse cx=\"9\" cy=\"3\" rx=\"1.3\" ry=\"2\"/><ellipse cx=\"22\" cy=\"1\" rx=\"1\" ry=\"1.5\"/></g><g class=\"scene-petal-b\" fill=\"#ffb6d5\" stroke=\"none\"><ellipse cx=\"34\" cy=\"4\" rx=\"1.2\" ry=\"1.8\"/><ellipse cx=\"16\" cy=\"10\" rx=\".8\" ry=\"1.3\"/></g><g class=\"scene-twinkle delay-a\" stroke=\"#ffdfec\"><path d=\"M34 12v4m-2-2h4\"/></g>","neon":"<g class=\"scene-dash\" stroke=\"#ffd6ff\"><rect x=\"3\" y=\"3\" width=\"36\" height=\"36\" rx=\"10\" pathLength=\"100\"/></g><g class=\"scene-twinkle\" stroke=\"#fff\"><path d=\"M8 31v5m-2.5-2.5h5M34 8v4m-2-2h4\"/></g>","sunset":"<g class=\"scene-wave\" stroke=\"#ffdda1\"><path d=\"M7 26q4-1 8 0t8 0t8 0\"/><path d=\"M10 30q4-1 8 0t8 0t6 0\" opacity=\".8\"/></g><g class=\"scene-pulse\" stroke=\"#ffd18b\"><path d=\"M9 13l-2-2m27 0-2 2M21 5v3\"/></g>","vinyl":"<g class=\"scene-orbit\" stroke=\"#ffc0ee\"><path d=\"M21 7a14 14 0 0 1 13 10\"/><circle cx=\"33\" cy=\"18\" r=\".7\" fill=\"#fff\" stroke=\"none\"/></g><g class=\"scene-pulse\" stroke=\"#f5a4f2\"><circle cx=\"21\" cy=\"21\" r=\"3\"/></g>","ocean":"<g class=\"scene-wave\" stroke=\"#d4faff\"><path d=\"M-2 27q4-3 8 0t8 0t8 0t8 0t8 0t8 0\"/><path d=\"M-2 34q4-3 8 0t8 0t8 0t8 0t8 0t8 0\" opacity=\".7\"/></g><g class=\"scene-rise\" fill=\"#d5faff\" stroke=\"none\"><circle cx=\"7\" cy=\"15\" r=\"1\"/><circle cx=\"32\" cy=\"21\" r=\".8\"/></g>","matrix":"<g class=\"scene-rain\" stroke=\"#7fffa6\"><path d=\"M4 1v4m4-3v7m4-7v3m18-4v6m4-5v4m4-5v8\"/></g><g class=\"scene-rain delay-a\" stroke=\"#39ff84\"><path d=\"M6 -5v4m5-5v5m21-6v4m5-6v6\"/></g>","mono":"<g class=\"scene-glide\" stroke=\"#7e8b9d\"><path d=\"M2 23l9-9m21 24 8-8\"/></g><g class=\"scene-twinkle\" stroke=\"#8290a4\"><path d=\"M33 6v5m-2.5-2.5h5\"/></g>","dark":"<g class=\"scene-dash\" stroke=\"#fff\"><rect x=\"2\" y=\"2\" width=\"38\" height=\"38\" rx=\"10\" pathLength=\"100\"/></g><g class=\"scene-twinkle delay-a\" stroke=\"#e6eaff\"><path d=\"M8 31v5m-2.5-2.5h5\"/></g>","sakura":"<g class=\"scene-petal-a\" fill=\"#fff4f9\" stroke=\"none\"><ellipse cx=\"7\" cy=\"2\" rx=\"1.25\" ry=\"2\"/><ellipse cx=\"23\" cy=\"-1\" rx=\"1\" ry=\"1.6\"/></g><g class=\"scene-petal-b\" fill=\"#ff8fbd\" stroke=\"none\"><ellipse cx=\"33\" cy=\"2\" rx=\"1.2\" ry=\"1.8\"/><ellipse cx=\"16\" cy=\"5\" rx=\".9\" ry=\"1.4\"/></g><g class=\"scene-petal-c\" fill=\"#fff\" stroke=\"none\"><ellipse cx=\"26\" cy=\"1\" rx=\"1\" ry=\"1.6\"/></g>","tokyo":"<g class=\"scene-rain\" stroke=\"#f6a7f0\"><path d=\"M4 2v6m4-6v3m27-4v7m4-5v4\"/></g><g class=\"scene-twinkle delay-a\" stroke=\"#c4ebff\"><path d=\"M33 29v4m-2-2h4\"/></g>","oto":"<g class=\"scene-eq\" stroke=\"#ff98ac\"><path d=\"M4 16v8m3-11v14m28-12v10m3-13v16\"/></g><g class=\"scene-pulse\" stroke=\"#ffc2cf\"><path d=\"M12 36h18\" opacity=\".7\"/></g>","japan":"<g class=\"scene-orbit\" stroke=\"#ffd4d4\"><path d=\"M21 3a18 18 0 0 1 15 8\"/><path d=\"M21 39A18 18 0 0 1 6 31\"/></g><g class=\"scene-twinkle\" stroke=\"#fff\"><path d=\"M32 9v4m-2-2h4\"/></g>","torii":"<g class=\"scene-rise\" stroke=\"#ffe4aa\"><path d=\"M21 33v-5M16 30v-3M26 30v-3\"/></g><g class=\"scene-twinkle delay-a\" stroke=\"#fff1ca\"><path d=\"M20 19v5m-2.5-2.5h5\"/></g>","fuji":"<g class=\"scene-cloud\" stroke=\"#edf4ff\"><path d=\"M1 13q3-2 6 0t6 0M22 11q3-2 6 0\"/></g><g class=\"scene-wave\" stroke=\"#f9b0b7\"><path d=\"M3 37q4-1 8 0t8 0t8 0t8 0\"/></g>","seigaiha":"<g class=\"scene-wave\" stroke=\"#e9f6ff\"><path d=\"M-2 7q3-4 6 0t6 0t6 0m16 0q3-4 6 0t6 0M-2 35q3-4 6 0t6 0t6 0m16 0q3-4 6 0t6 0\"/></g><g class=\"scene-pulse\" stroke=\"#ffe5df\"><circle cx=\"21\" cy=\"21\" r=\"10\"/></g>","neko":"<g class=\"scene-float\" fill=\"#ffe4f2\" stroke=\"none\"><path d=\"M7 24c-2-2-4 0 0 3 4-3 2-5 0-3zM35 20c-1.5-1.5-3 0 0 2.4 3-2.4 1.5-3.9 0-2.4z\"/></g><g class=\"scene-twinkle\" stroke=\"#fff\"><path d=\"M9 7v5M6.5 9.5h5m25 21v4m-2-2h4\"/></g>","catears":"<g class=\"scene-eq\" stroke=\"#fff1fb\"><path d=\"M3 24v3m3-5v7m3-4v2m24-3v3m3-5v7m3-4v2\"/></g><g class=\"scene-twinkle\" stroke=\"#fff\"><path d=\"M34 7v4m-2-2h4\"/></g>","onigiri":"<g class=\"scene-float\" stroke=\"#fff\"><path d=\"M33 8v4m-2-2h4M8 26v4m-2-2h4\"/></g><g class=\"scene-twinkle delay-a\" fill=\"#fff\" stroke=\"none\"><circle cx=\"35\" cy=\"23\" r=\"1\"/><circle cx=\"8\" cy=\"15\" r=\".7\"/></g>","onigirip":"<g class=\"scene-float\" fill=\"#fff0f8\" stroke=\"none\"><path d=\"M32 10c-2-2-4 0 0 3 4-3 2-5 0-3zM8 25c-1.5-1.5-3 0 0 2.4 3-2.4 1.5-3.9 0-2.4z\"/></g><g class=\"scene-twinkle\" stroke=\"#fff\"><path d=\"M34 26v4m-2-2h4\"/></g>","nekopulse":"<g class=\"scene-pulse\" stroke=\"#ffe4ff\"><path d=\"M6 16l3-8 5 4m14 0 5-4 3 8\"/></g><g class=\"scene-twinkle delay-a\" stroke=\"#fff\"><path d=\"M33 31v5m-2.5-2.5h5\"/></g>","nekonoir":"<g class=\"scene-dash\" stroke=\"#ff8eff\"><path d=\"M5 30V14l6-9 5 5M26 10l5-5 6 9v16\" pathLength=\"100\"/></g><g class=\"scene-twinkle\" stroke=\"#82f8ff\"><path d=\"M36 33v4m-2-2h4\"/></g>","gold":"<g class=\"scene-orbit\" stroke=\"#ffdf8c\"><path d=\"M21 3a18 18 0 0 1 13 6\"/><circle cx=\"35\" cy=\"10\" r=\".8\" fill=\"#fff4c8\" stroke=\"none\"/></g><g class=\"scene-twinkle delay-a\" stroke=\"#fff1bf\"><path d=\"M7 30v5m-2.5-2.5h5\"/></g>","cyber":"<g class=\"scene-scan\" stroke=\"#10101b\"><path d=\"M1 8h40M3 10h8m20 0h8\"/></g><g class=\"scene-flash\" stroke=\"#ff3657\"><path d=\"M2 28h7m25-16h6\"/></g>","aurora":"<g class=\"scene-wave\" stroke=\"#b3fff0\"><path d=\"M-4 6q5-2 10 0t10 0t10 0t10 0t10 0\"/><path d=\"M-3 36q6-2 12 0t12 0t12 0t12 0\" opacity=\".7\"/></g><g class=\"scene-twinkle\" stroke=\"#e7fffa\"><path d=\"M34 8v4m-2-2h4\"/></g>","fire":"<g class=\"scene-rise\" stroke=\"#fff0bc\"><path d=\"M8 37c-3-5 3-6 1-11M16 39c-2-4 3-5 1-8M32 37c4-5-2-6 0-11\"/></g><g class=\"scene-rise delay-a\" fill=\"#ffe3a0\" stroke=\"none\"><circle cx=\"9\" cy=\"18\" r=\"1\"/><circle cx=\"32\" cy=\"13\" r=\".8\"/><circle cx=\"25\" cy=\"5\" r=\".7\"/></g>","lofi":"<g class=\"scene-float\" fill=\"#fff0c6\" stroke=\"none\"><circle cx=\"33\" cy=\"9\" r=\".8\"/><circle cx=\"36\" cy=\"17\" r=\".7\"/><circle cx=\"31\" cy=\"26\" r=\".8\"/></g><g class=\"scene-twinkle delay-a\" stroke=\"#fff6dd\"><path d=\"M9 10v4m-2-2h4\"/></g>","space":"<g class=\"scene-orbit\" stroke=\"#ded3ff\"><circle cx=\"21\" cy=\"21\" r=\"18\" opacity=\".48\"/><circle cx=\"38\" cy=\"21\" r=\"1\" fill=\"#fff\" stroke=\"none\"/></g><g class=\"scene-twinkle delay-a\" stroke=\"#f2ecff\"><path d=\"M9 9v5m-2.5-2.5h5M34 30v4m-2-2h4\"/></g>"};
function brandBlooms(id){return (BRAND_BLOOMS[id]||[]).map(([x,y,r,delay])=>`<span class="brand-bloom" style="--bx:${x}%;--by:${y}%;--br:${r}%;--bd:-${delay}s"><img src="icons/prev_${id}.png" alt="" draggable="false"></span>`).join('')}
const HOLIDAY_ICONS = [['frost', 'Frost'], ['festive', 'Festive']];
const BRAND_ICONS = [...HOLIDAY_ICONS, ...APP_ICONS];
const ICON_API = () => window.PulseNative?.setIcon ? window.PulseNative : window.PulseDesktop?.setIcon ? window.PulseDesktop : null;
// In-app branding is a separate preference: never calls the launcher/taskbar icon bridge.
let originalBrandMark = null;
// All selectable marks that contain the S monogram. Other designs keep their artwork.
const BRAND_WITH_LETTER = new Set(['ruby','graphite','pearl','volt','pulse','luna','ember','sakurapulse','neon','ocean','matrix','mono','dark','tokyo','japan','catears','nekopulse','nekonoir','gold','cyber','aurora','fire','space']);
function paintBrandIcon() {
  const mark=$('.logo-mark');if(!mark)return;
  if(originalBrandMark===null)originalBrandMark=mark.innerHTML;
  const id=BRAND_ICONS.some(([key])=>key===S.cfg.brandIcon)?S.cfg.brandIcon:'default';
  if(mark.dataset.brandLogo===id)return;
  mark.dataset.brandLogo=id;mark.classList.toggle('custom-brand',id!=='default');
  const letter=BRAND_WITH_LETTER.has(id);
  mark.innerHTML=id==='default'?originalBrandMark:`<img class="brand-art${letter?'':' brand-illustration'}" src="icons/${letter?`motion-${id}-bg.png`:`prev_${id}.png`}" alt="" width="42" height="42">${brandBlooms(id)}${letter?`<img class="brand-letter" src="icons/motion-${id}-letter.png" alt="" width="42" height="42"><span class="brand-letter-shine" aria-hidden="true" style="--letter-mask:url('icons/motion-${id}-letter.png')"></span>`:''}${id==='vinyl'?'<img class="brand-disc" src="icons/prev_vinyl.png" alt="" width="42" height="42">':''}<svg class="brand-fx" viewBox="0 0 42 42" aria-hidden="true">${BRAND_MOTION[id]||''}${BRAND_SCENES[id]||''}</svg>`;
}
function curIcon() { try { return ICON_API().getIcon() || 'pulse'; } catch { return 'pulse'; } }
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-icon]'); if (!b) return;
  if (curIcon() === b.dataset.icon) return;
  try { const api = ICON_API(); if (!api) throw Error('native_only'); const result = await api.setIcon(b.dataset.icon); if (result === false) throw Error('icon_failed'); } catch { return toast('Не удалось сменить иконку'); }
  $$('[data-icon]').forEach(x => x.classList.toggle('on', x === b));
  toast(window.PulseNative ? 'Иконка изменена — лаунчер обновит её через несколько секунд' : 'Иконка изменена: окно, панель задач и ярлык Serein на рабочем столе');
});
function paintNow() {
  const t = S.tracks.get(S.cur), changedTrack=!!paintNow.artId && paintNow.artId!==S.cur;
  for(const id of ['npTitle','npArtist','barTitle','barArtist','immTitle','immArtist']){const el=$('#'+id);if(t)el.setAttribute('translate','no');else el.removeAttribute('translate');}
  const title = t ? t.title : 'Ничего не играет', artist = t ? t.artist : 'Добавьте музыку, чтобы начать слушать';
  if($('#npTitle').textContent!==title)$('#npTitle').textContent=title; if($('#npArtist').textContent!==artist)$('#npArtist').textContent=artist;
  $('#barTitle').textContent = t ? title : '—'; $('#barArtist').textContent = t ? artist : 'Serein';
  $('#immTitle').textContent = t ? title : 'Serein'; $('#immArtist').textContent = t ? artist : '';
  const css = coverCSS(t, true), small = coverCSS(t);
  const art=$('#immArt');
  if (paintNow.artId !== S.cur && paintNow.artId && immEl.classList.contains('show') && motionAllowed() && !isMin()) {
    const stage=art.parentElement; stage.querySelectorAll('.imm-art-old').forEach(x=>x.remove());
    const old=art.cloneNode(false); old.removeAttribute('id'); old.style.removeProperty('--pulse-cover'); old.classList.add('imm-art-old'); stage.appendChild(old);
    old.animate([{opacity:1},{opacity:0}],{duration:650,easing:'ease-out',fill:'forwards'}).finished.then(()=>old.remove()).catch(()=>old.remove());
  }
  if (paintNow.artId !== S.cur) window.SereinVisualScenes?.reset();
  paintNow.artId=S.cur;
  for (const el of [$('#npArt'), $('#immArt')]) if (el.getAttribute('style') !== css) el.setAttribute('style', css);
  if ($('#barArt').getAttribute('style') !== small) $('#barArt').setAttribute('style', small);
  if(changedTrack && motionAllowed()){
    motionParts($('#bar'),'.bar-meta',1,0,'track');
    if(document.body.classList.contains('sheet') || !isMobile())motionParts($('#np'),'.np-meta',1,0,'track');
  }
  $('#barLike').classList.toggle('on', !!t && S.liked.has(t.id));
  $('#btnVideo').disabled = !t || t.kind !== 'yt'; npDlPaint();
  if (t && t.kind !== 'yt' && S.videoMode) toggleVideo(false);
  document.title = t ? `${title} · ${artist} — Serein` : 'Serein'; nativeUpdate();
  if (t && lastColorFor !== t.id) { lastColorFor = t.id; clearTimeout(colT); colT = setTimeout(() => { if (S.cur !== t.id) return; extractColors(t); if (immEl.classList.contains('show')) setTimeout(vibeBg, 400); }, LITE_SWITCH ? 1200 : 150); }
  if (t && !window.PulseNative && 'mediaSession' in navigator) {
    const src = coverSrc(t);
    navigator.mediaSession.metadata = new MediaMetadata({ title, artist, album: t.album || 'Serein', artwork: src ? [{ src, sizes: '512x512' }] : [] });
  }
}
function activePalette() { return S.cfg.accent === 'custom' ? PulseColors.palette(S.cfg.customAccent) : PALETTES[S.cfg.accent] || PALETTES.pulse; }
function setColors(c) {
  const tokens = PulseColors.tokens(c.map(toHex));
  document.documentElement.style.setProperty('--accent-ink', tokens.ink);
  document.documentElement.style.setProperty('--accent-ui', tokens.ui);
  const custom = S.cfg.accent === 'custom' && !S.cfg.dynColors;
  document.body.classList.toggle('custom-accent', custom);
  const pref = PulseColors.validate(S.cfg.customAccent);
  if (custom) document.documentElement.style.setProperty('--accent-angle',pref.angle+'deg'); else document.documentElement.style.removeProperty('--accent-angle');
  document.documentElement.style.setProperty('--accent-glow', String(custom ? pref.glow / 100 : .25));
  c = c.slice(); const r = document.documentElement.style; r.setProperty('--c1', c[0]); r.setProperty('--c2', c[1]); r.setProperty('--c3', c[2]); colCache = c.map(toHex); clearTimeout(setColors.t); setColors.t = setTimeout(() => { const k = colCache.join(); if (k === setColors.k) return; setColors.k = k; try { window.PulseNative?.theme?.(colCache[0], colCache[1], colCache[2]); } catch {} }, 400); }
function hashColors(seed) { const h = hash(seed) % 360; return [`hsl(${h} 95% 60%)`, `hsl(${(h + 60) % 360} 90% 58%)`, `hsl(${(h + 180) % 360} 95% 55%)`]; }
function extractColors(t) {
  if (!S.cfg.dynColors) return setColors(activePalette());
  const src = coverSrc(t);
  if (!src) return setColors(hashColors(t.title + t.artist));
  const img = new Image(); img.crossOrigin = 'anonymous';
  img.onload = () => {
    try {
      const c = document.createElement('canvas'); c.width = c.height = 32; const g = c.getContext('2d', { willReadFrequently: true });
      g.drawImage(img, 0, img.height * .125, img.width, img.height * .75, 0, 0, 32, 32);
      const d = g.getImageData(0, 0, 32, 32).data, px = [];
      for (let i = 0; i < d.length; i += 4) {
        const [r, gg, b] = [d[i], d[i + 1], d[i + 2]], mx = Math.max(r, gg, b), mn = Math.min(r, gg, b), l = (mx + mn) / 510, s = mx === mn ? 0 : (mx - mn) / (255 - Math.abs(mx + mn - 255));
        let h = 0; if (mx !== mn) { h = mx === r ? (gg - b) / (mx - mn) % 6 : mx === gg ? (b - r) / (mx - mn) + 2 : (r - gg) / (mx - mn) + 4; h = (h * 60 + 360) % 360; }
        px.push({ h, s, l, score: s * (1 - Math.abs(l - .55) * 1.6) });
      }
      px.sort((a, b) => b.score - a.score);
      const picks = [];
      for (const p of px) { if (picks.every(q => Math.min(Math.abs(q.h - p.h), 360 - Math.abs(q.h - p.h)) > 35)) picks.push(p); if (picks.length === 3) break; }
      if (!picks.length || picks[0].s < .15) return setColors(hashColors(t.title + t.artist));
      while (picks.length < 3) picks.push({ h: (picks[0].h + picks.length * 70) % 360, s: .9 });
      setColors(picks.map(p => `hsl(${Math.round(p.h)} ${Math.round(Math.max(p.s, .7) * 100)}% 58%)`));
    } catch { setColors(hashColors(t.title + t.artist)); }
  };
  img.onerror = () => setColors(hashColors(t.title + t.artist));
  img.src = src;
}
function toggleVideo(force) {
  const t = S.tracks.get(S.cur);
  S.videoMode = force ?? !S.videoMode; if (!t || t.kind !== 'yt') S.videoMode = false;
  if (S.videoMode && t && D().kind === 'local' && D().track === t.id) { // downloaded track: switch to the stream at the same moment
    const d = D(), tm = dTime(d), was = S.playing; endFade(); dLoad(d, t, 'play'); S.kind = 'yt';
    let n = 0; const iv = setInterval(() => { try { if (d.ytReady && d.kind === 'yt' && d.yt.getPlayerState() === 1) { clearInterval(iv); if (tm > 1) d.yt.seekTo(tm, true); if (!was) d.yt.pauseVideo(); } } catch {} if (++n > 60) clearInterval(iv); }, 150);
  }
  if (!S.videoMode && t && spMode() !== 'off' && D().kind === 'yt') spOnTrack(t.id);
  $('#np').classList.toggle('video', S.videoMode); $('#btnVideo').classList.toggle('on', S.videoMode);
  if (S.videoMode) { // video frame nudge: a hidden iframe may keep a black frame until it repaints
    const d = D(); activate(d);
    const nudge = () => { try { if (d.ytReady && d.kind === 'yt') { const tm = d.yt.getCurrentTime(); if (tm > .5) d.yt.seekTo(tm, true); if (d.yt.getPlaybackQuality && d.yt.setPlaybackQuality) d.yt.setPlaybackQuality('default'); } } catch {} };
    setTimeout(nudge, 120); setTimeout(() => { try { if (S.videoMode && d.ytReady && d.yt.getPlayerState() === 1 && d.yt.getVideoLoadedFraction() === 0) nudge(); } catch {} }, 1500);
  }
}
let desktopQueueDirty = false;
function renderQueue() {
  // On phones the small desktop queue is hidden even in the player sheet.
  // The full queue panel has its own renderer and remains available.
  if (isMobile()) { desktopQueueDirty=true; const el=$('#queue'); if(el.firstChild)el.replaceChildren(); return; }
  desktopQueueDirty=false;
  $('#btnQueueAll').textContent = S.queue.length - S.qi - 1 > 0 ? `Вся очередь · ${S.queue.length - S.qi - 1} →` : 'Вся очередь →';
  const up = S.queue.slice(S.qi + 1, S.qi + 30).map((id, k) => [id, S.qi + 1 + k]).filter(([id]) => S.tracks.has(id));
  $('#queue').innerHTML = up.length ? up.map(([id, i]) => { const t = S.tracks.get(id); return `<button class="q-item" data-qi="${i}"><div class="t-cov" style='${coverCSS(t)}'></div><div><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></div></button>`; }).join('') : '<div class="q-empty">Очередь пуста. Включите трек или плейлист.</div>';
}
/* ----- full queue panel ----- */
let qpLimit = 150, qpPastLimit = 50;
const qpOpen = () => $('#qPanel').classList.contains('show');
function toggleQP(on) {
  const wasOpen = qpOpen(); on = on ?? !wasOpen; $('#qPanel').classList.toggle('show', on); document.body.classList.toggle('qp-on', on);
  if (on) { qpLimit = isMobile() ? 48 : 150; qpPastLimit = isMobile() ? 20 : 50; renderQP(); requestAnimationFrame(() => { const c = $('#qpList .qr.cur'); if (c) $('#qpList').scrollTop = Math.max(0, c.offsetTop - 70); });
    // The panel retains its existing gesture; only its content gently follows it.
    if (!wasOpen && motionAllowed()) {
      const panel = $('#qPanel'), parts = [...panel.querySelectorAll('.qp-head,.qp-acts'), ...panel.querySelectorAll('.qr-txt,.q-empty')].slice(0, isMin() ? 3 : 6);
      parts.forEach((el, i) => trackMotion(el.animate([{opacity:0, transform:'translate3d(0,8px,0)'},{opacity:1,transform:'none'}], {duration:260,delay:45+i*25,easing:'cubic-bezier(.22,1,.36,1)'})));
    }
  }
}
// Snapshot only currently visible, uniquely identifiable rows on explicit queue edits.
function queueMotionSnapshot(){
  const list=$('#qpList');if(!qpOpen()||!motionAllowed())return null;
  const count=new Map();S.queue.forEach(id=>count.set(id,(count.get(id)||0)+1));
  const bounds=list.getBoundingClientRect(),old=new Map();
  for(const row of list.querySelectorAll('.qr')){const id=S.queue[+row.dataset.q];if(count.get(id)!==1)continue;const r=row.getBoundingClientRect();if(r.bottom>=bounds.top&&r.top<=bounds.bottom)old.set(id,r.top);if(old.size>=12)break;}
  return old;
}
function animateQueueChange(old){
  if(!old||!motionAllowed())return;
  const list=$('#qpList'),bounds=list.getBoundingClientRect(),moves=[];
  for(const row of list.querySelectorAll('.qr')){const id=S.queue[+row.dataset.q],from=old.get(id);if(from===undefined)continue;const r=row.getBoundingClientRect(),dy=from-r.top;if(r.bottom<bounds.top||r.top>bounds.bottom||Math.abs(dy)<1||Math.abs(dy)>240)continue;moves.push([row,dy]);if(moves.length>=12)break;}
  moves.forEach(([row,dy])=>trackMotion(row.animate([{transform:`translate3d(0,${dy}px,0)`},{transform:'none'}],{duration:360,easing:'cubic-bezier(.22,1,.36,1)'})));
  if(!list.querySelector('.qr'))motionParts(list,'.q-empty',1,0,'rise');
}
function qRow(id, i, cls = '') {
  const t = S.tracks.get(id); if (!t) return '';
  return `<div class="qr ${cls}" data-q="${i}">${cls === 'cur' ? '<div class="eq"><i></i><i></i><i></i><i></i></div>' : `<span class="qh" title="Перетащите">${'<svg viewBox="0 0 24 24"><path d="M4 8h16v2H4zm0 6h16v2H4z"/></svg>'}</span>`}<div class="t-cov" style='${coverCSS(t)}'></div><div class="qr-txt"><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></div><span class="qr-dur">${t.duration ? fmt(t.duration) : ''}</span>${cls === 'cur' ? '' : `<button class="icon-btn qr-x" data-qx title="Убрать из очереди"><svg viewBox="0 0 24 24"><path d="M6.4 5 12 10.6 17.6 5 19 6.4 13.4 12l5.6 5.6-1.4 1.4-5.6-5.6L6.4 19 5 17.6 10.6 12 5 6.4z"/></svg></button>`}</div>`;
}
function renderQP() {
  if (!qpOpen()) return;
  const q = S.queue, up = q.slice(S.qi + 1), left = up.reduce((a, id) => a + (S.tracks.get(id)?.duration || 0), 0);
  $('#qpSub').textContent = q.length ? `${trk(q.length)}${left ? ' · осталось ' + fmt(left) : ''}${S.radio ? ' · 🌊 микс' : ''}` : 'пусто';
  if (!q.length) { $('#qpList').innerHTML = '<div class="q-empty" style="padding:40px 20px">Очередь пуста. Включите плейлист, трек или микс — здесь появится всё, что дальше.</div>'; return; }
  let h = '';
  const pastStart = Math.max(0, S.qi - qpPastLimit), past = q.slice(pastStart, Math.max(0, S.qi));
  if (pastStart) h += `<button class="btn qp-more" data-qpast>Показать предыдущие треки</button>`;
  if (past.length) h += `<div class="qp-sec">Уже играло <small>${S.qi}</small></div>` + past.map((id, k) => qRow(id, pastStart + k, 'past')).join('');
  if (S.qi >= 0 && q[S.qi]) h += `<div class="qp-sec">Сейчас играет</div>${qRow(q[S.qi], S.qi, 'cur')}`;
  const shown = up.slice(0, qpLimit);
  h += `<div class="qp-sec">Далее <small>${up.length}</small></div>` + (shown.length ? shown.map((id, k) => qRow(id, S.qi + 1 + k)).join('') : `<div class="q-empty">Дальше ничего${S.cfg.autoMix !== false && canMix() ? ' — затем включатся похожие треки 🌊' : ''}</div>`);
  if (up.length > qpLimit) h += `<button class="btn qp-more" data-qmore>Показать ещё ${Math.min(isMobile() ? 80 : 300, up.length - qpLimit)} из ${up.length - qpLimit}</button>`;
  $('#qpList').innerHTML = h;
}
$('#qpClose').onclick = () => toggleQP(false);
$('#qPanel').addEventListener('click', e => {
  const qa = e.target.closest('[data-qa]');
  if (qa) {
    const a = qa.dataset.qa, cur = S.queue[S.qi], before=queueMotionSnapshot();
    if (a === 'shuffle') { const rest = S.queue.slice(S.qi + 1); S.queue = [...S.queue.slice(0, S.qi + 1), ...shuffleArr(rest)]; toast('⤮ Очередь перемешана'); }
    else if (a === 'clear') { if (!cur) return; setQueue([cur],0);  toast('Очередь очищена'); const o = O(); if (!fade && o.track) dStop(o); }
    else if (a === 'save') { const ids = S.queue.slice(); if (!ids.length) return; ids.forEach(keepTrack); return newPlaylist(ids); }
    else if (a === 'mix') { if (cur) addQueueMix(); return; }
    renderQueue(); renderQP(); animateQueueChange(before); schedulePreload(); return;
  }
  if (e.target.closest('[data-qpast]')) { const list = $('#qpList'), prev = list.scrollHeight, top = list.scrollTop; qpPastLimit += 100; renderQP(); list.scrollTop = top + list.scrollHeight - prev; return; }
  if (e.target.closest('[data-qmore]')) { qpLimit += isMobile() ? 80 : 300; return renderQP(); }
  const r = e.target.closest('.qr'); if (!r || qDrag) return;
  const i = +r.dataset.q;
  if (e.target.closest('[data-qx]')) { const before=queueMotionSnapshot(); S.queue.splice(i, 1); if (i < S.qi) S.qi--; renderQueue(); renderQP(); animateQueueChange(before); schedulePreload(); return; }
  if (i === S.qi) return togglePlay();
  S.qi = i; playTrack(S.queue[i]);
});
// drag to reorder (works with touch too: the handle has touch-action:none)
let qDrag = null;
$('#qpList').addEventListener('pointerdown', e => {
  const h = e.target.closest('.qh'); if (!h || h.closest('.past')) return;
  const row = h.closest('.qr'); e.preventDefault(); h.setPointerCapture(e.pointerId);
  const r = row.getBoundingClientRect();
  qDrag = { row, from: +row.dataset.q, y0: e.clientY, h: r.height, to: +row.dataset.q, moved: false };
  row.classList.add('lift');
  const mv = ev => {
    const dy = ev.clientY - qDrag.y0; if (Math.abs(dy) > 3) qDrag.moved = true;
    // Read all positions first; alternating a transform write and geometry read
    // for every row forces repeated style/layout work during a finger drag.
    const rows = [...$$('#qpList .qr:not(.cur):not(.past)')], moves=[]; let to = qDrag.from;
    const L = $('#qpList'), lb = L.getBoundingClientRect();
    for (const x of rows) { if (x === row) continue; const b = x.getBoundingClientRect(), mid = b.top + b.height / 2, xi = +x.dataset.q;
      const shift = (xi > qDrag.from && ev.clientY > mid) ? -1 : (xi < qDrag.from && ev.clientY < mid) ? 1 : 0;
      moves.push([x,shift]); if (shift === -1) to = Math.max(to, xi); if (shift === 1) to = Math.min(to, xi); }
    row.style.transform = `translateY(${dy}px)`;
    for(const [x,shift] of moves) { const value=shift ? `translateY(${shift * qDrag.h}px)` : ''; if(x.style.transform!==value)x.style.transform=value; }
    qDrag.to = to;
    if (ev.clientY < lb.top + 50) L.scrollTop -= 12; else if (ev.clientY > lb.bottom - 50) L.scrollTop += 12;
  };
  const up = () => {
    h.removeEventListener('pointermove', mv); h.removeEventListener('pointerup', up); h.removeEventListener('pointercancel', up);
    const { from, to } = qDrag;
    if (to !== from && to > S.qi) { const [m] = S.queue.splice(from, 1); S.queue.splice(to, 0, m); renderQueue(); schedulePreload(); }
    setTimeout(() => { qDrag = null; }, 30); renderQP();
  };
  h.addEventListener('pointermove', mv); h.addEventListener('pointerup', up); h.addEventListener('pointercancel', up);
});
$('#queue').onclick = e => { const b = e.target.closest('.q-item'); if (b) { S.qi = +b.dataset.qi; playTrack(S.queue[S.qi]); } };

/* ================= RANGES ================= */
function makeRange(el, onMove, onCommit) {
  // touch-action:none (style.css) + pointercancel: on phones a horizontal drag used to turn into a page pan, the browser
  // cancelled the pointer, pointerup never came and the bar stayed "stuck" (seeking !== null) — the knob could not be moved
  const frac = e => { const r = el.getBoundingClientRect(); return Math.min(1, Math.max(0, (e.clientX - r.left) / (r.width || 1))); };
  el.addEventListener('pointerdown', e => {
    if (e.button > 0) return;
    if ((el.id === 'seek' || el.id === 'immBar') && liveTrack(S.tracks.get(S.cur))) return;
    e.preventDefault(); e.stopPropagation();
    try { el.setPointerCapture(e.pointerId); } catch {}
    el.classList.add('drag'); let last = frac(e); onMove(last);
    const mv = ev => { if (ev.pointerId !== e.pointerId) return; ev.preventDefault(); last = frac(ev); onMove(last); };
    const end = (ev, ok) => { if (ev.pointerId !== e.pointerId) return; el.classList.remove('drag'); el.removeEventListener('pointermove', mv); el.removeEventListener('pointerup', up); el.removeEventListener('pointercancel', cancel); el.removeEventListener('lostpointercapture', cancel); onCommit && onCommit(ok ? frac(ev) : last); };
    const up = ev => end(ev, true), cancel = ev => end(ev, false);
    el.addEventListener('pointermove', mv); el.addEventListener('pointerup', up); el.addEventListener('pointercancel', cancel); el.addEventListener('lostpointercapture', cancel);
  });
  el.addEventListener('touchstart', e => e.stopPropagation(), { passive: true });
}
let seeking = null;
makeRange($('#seek'), f => { seeking = f; paintSeek(f * curDur(), curDur()); }, f => { seekTo(f * curDur()); seeking = null; });
makeRange($('#vol'), f => { S.volume = f; S.muted = false; applyVolume(); }, () => saveSettings());
let lastSeek = '';
function paintSeek(cur, dur) {
  const live=liveTrack(S.tracks.get(S.cur)); if(live){cur=0;dur=0;}
  const p = dur ? Math.max(0,Math.min(100,cur / dur * 100)) : 0;
  const key = (live ? 'live|' : '') + p.toFixed(2) + '|' + Math.floor(cur) + '|' + Math.floor(dur); if (key === lastSeek) return; lastSeek = key;
  $('#seekFill').style.width = p + '%'; $('#seekKnob').style.left = p + '%';
  const current=live ? 'LIVE' : fmt(cur),duration=live ? 'ЭФИР' : fmt(dur),tc=$('#tCur'),td=$('#tDur');
  $('#seek').setAttribute('aria-disabled', String(live)); $('#seek').classList.toggle('live-disabled', live);
  if(tc.textContent!==current)tc.textContent=current; if(td.textContent!==duration)td.textContent=duration; $('#miniProg').style.width = p + '%';
}

/* ================= VISUALIZERS ================= */
const BANDS = 64; const spec = new Float32Array(BANDS);
// The analyser size rarely changes; avoid 128 exponentiations per visual tick.
let spectrumRangeLength = -1, spectrumRanges = [];
function updateSpectrum(tm) {
  if (S.kind === 'local' && analyser && S.playing) {
    analyser.getByteFrequencyData(freq);
    if (spectrumRangeLength !== freq.length) {
      spectrumRangeLength = freq.length; spectrumRanges = Array.from({length:BANDS},(_,i) => { const a=Math.floor(Math.pow(i/BANDS,1.6)*freq.length*.75); return [a,Math.max(a+1,Math.floor(Math.pow((i+1)/BANDS,1.6)*freq.length*.75))]; });
    }
    for (let i=0;i<BANDS;i++) {
      const [a,b] = spectrumRanges[i];
      let m=0; for(let k=a;k<b;k++)m=Math.max(m,freq[k]);
      const target=m/255; spec[i]+=(target-spec[i])*(target>spec[i]?.4:.16);
    }
  } else if (S.playing) {
    // The cross-origin YouTube player does not expose audio samples: ambient motion, not beat detection.
    const t=tm/1000;
    for(let i=0;i<BANDS;i++) { const x=i/BANDS, n=(Math.sin(t*.8+i*.28)+Math.sin(t*1.3-i*.17)+2)/4;
      const target=(.12+(1-x)*.28)*(.55+n*.65); spec[i]+=(target-spec[i])*.12; }
  } else for(let i=0;i<BANDS;i++)spec[i]*=.92;
}
const bg = $('#bgviz'), bgx = bg.getContext('2d'), mini = $('#miniViz'), mx = mini.getContext('2d'), ring = $('#ringViz'), rx = ring.getContext('2d');
const vizD = () => Math.min(devicePixelRatio || 1, Math.sqrt(2000000/Math.max(1,innerWidth*innerHeight)), isMin() ? .9 : isLite() ? [1.15, .9, .72][vibe.q || 0] : 2);
function fit(c) { const d = vizD(), w = Math.max(1, Math.round(c.clientWidth * d)), h = Math.max(1, Math.round(c.clientHeight * d)); if (c.width !== w || c.height !== h) { c.width = w; c.height = h; } }
const css = v => getComputedStyle(document.documentElement).getPropertyValue(v).trim();
var colCache = ['#ff3d81', '#7c5cff', '#00e0ff'];
const LITE = matchMedia('(max-width: 820px), (pointer: coarse)');
function isLite() { return S.cfg.effects === 'lite' || S.cfg.effects === 'min' || LITE.matches; }
const isMin = () => S.cfg.effects === 'min';
function drawBG() {
  fit(bg); const w = bg.width, h = bg.height; bgx.clearRect(0, 0, w, h);
  const g = bgx.createLinearGradient(0, 0, w, 0); g.addColorStop(0, colCache[0]); g.addColorStop(.5, colCache[1]); g.addColorStop(1, colCache[2]);
  for (let layer = 0; layer < 2; layer++) {
    bgx.beginPath(); bgx.moveTo(0, h);
    for (let i = 0; i <= BANDS; i++) { const v = spec[Math.min(BANDS - 1, layer ? BANDS - 1 - i : i)] || 0; const x = i / BANDS * w, y = h - v * h * (layer ? .55 : .8) - 4; i ? bgx.lineTo(x, y) : bgx.lineTo(0, y); }
    bgx.lineTo(w, h); bgx.closePath(); bgx.globalAlpha = layer ? .35 : .55; bgx.fillStyle = g; bgx.fill();
  }
  bgx.globalAlpha = 1;
}
function drawMini() {
  const w = mini.width, h = mini.height; mx.clearRect(0, 0, w, h);
  const n = 20, bw = w / n;
  const g = mx.createLinearGradient(0, h, 0, 0); g.addColorStop(0, colCache[1]); g.addColorStop(1, colCache[2]); mx.fillStyle = g;
  for (let i = 0; i < n; i++) { const v = Math.max(.06, spec[Math.floor(i * BANDS / n * .8)]); const bh = v * h; mx.beginPath(); mx.roundRect ? mx.roundRect(i * bw + 1, h - bh, bw - 2.5, bh, 2) : mx.rect(i * bw + 1, h - bh, bw - 2.5, bh); mx.fill(); }
}
const particles = Array.from({ length: 90 }, () => ({ a: Math.random() * Math.PI * 2, r: Math.random(), s: .2 + Math.random() * .8 }));
function drawRing(tm) {
  if (!vibe.geo || tm - vibe.geoT > 1500) { fit(ring); const a = $('#immArt'), r = a.getBoundingClientRect(); vibe.geo = [r.left + r.width / 2, r.top + r.height / 2, a.offsetWidth / 2]; vibe.geoT = tm; }
  const w = ring.width, h = ring.height, d = vizD(), cx = vibe.geo[0] * d, cy = vibe.geo[1] * d, R = vibe.geo[2] * d + 16 * d;
  rx.clearRect(0, 0, w, h);
  
  let energy = 0, mids = 0, treble = 0; for (let i = 0; i < 12; i++) energy += spec[i]; for(let i=12;i<32;i++)mids+=spec[i]; for(let i=32;i<60;i++)treble+=spec[i]; energy/=12;mids/=20;treble/=28;
  vibeKick(tm, energy);
  const reduced=reducedMotionQuery.matches;
  const colors=currentVizPalette(tm);
  const scene=window.SereinVisualScenes?.draw(S.cfg.viz,{ctx:rx,w,h,d,cx,cy,R,time:tm,colors,spec,energy,kick:vibe.kick,kickNow:vibe.kickNow,quality:isMin()?2:isLite()?Math.max(1,vibe.q||0):0,reduced});
  if (scene) return;
  if (reduced) tm=0;
  // glow
  const gl = rx.createRadialGradient(cx, cy, R * .85, cx, cy, R * 2.4); gl.addColorStop(0, colors[0] + '88'); gl.addColorStop(.45, colors[1] + '22'); gl.addColorStop(1, colors[1] + '00');
  rx.globalAlpha = .4 + energy * .6; rx.fillStyle = gl; rx.fillRect(cx - R * 2.4, cy - R * 2.4, R * 4.8, R * 4.8); rx.globalAlpha = 1;
  const N = isMin() ? 64 : 128, rot = tm / 9000, sv = k => spec[Math.floor(k * BANDS * .85)] || 0;
  rx.lineCap = 'round';
  if (S.cfg.viz === 'blob') {
    // two layered liquid blobs breathing around the cover
    for (let L = 1; L >= 0; L--) {
      const M = 72, pts = [];
      for (let i = 0; i < M; i++) { const k = i < M / 2 ? i / (M / 2) : (M - i) / (M / 2); const v = sv(k * .9); const a = i / M * Math.PI * 2 + rot * (L ? -1.4 : 1) + L * .3; const wob = Math.sin(a * 3 + tm / 700) * (.025+mids*.04) + Math.sin(a * 5 - tm / 500) * (.018+treble*.025); const rr = R * (1.02 + wob + v * (L ? .55 : .38)); pts.push([cx + Math.cos(a) * rr, cy + Math.sin(a) * rr]); }
      rx.beginPath();
      for (let i = 0; i <= M; i++) { const p0 = pts[i % M], p1 = pts[(i + 1) % M], mxp = (p0[0] + p1[0]) / 2, myp = (p0[1] + p1[1]) / 2; i ? rx.quadraticCurveTo(p0[0], p0[1], mxp, myp) : rx.moveTo(mxp, myp); }
      const g = rx.createLinearGradient(cx - R * 1.6, cy - R * 1.6, cx + R * 1.6, cy + R * 1.6); g.addColorStop(0, colors[0]); g.addColorStop(.5, colors[1]); g.addColorStop(1, colors[2]);
      rx.globalAlpha = L ? .28 + energy * .3 : .55 + energy * .35; rx.fillStyle = g; rx.fill();
      rx.globalAlpha = .9; rx.lineWidth = 2 * d; rx.strokeStyle = L ? colors[2] : '#ffffff'; rx.stroke();
    }
  } else if (S.cfg.viz === 'wave') {
    // glowing liquid waves flowing through the cover
    const L = isMin() ? 2 : isLite() ? 4 : 6, step = (isMin() ? 9 : isLite() ? 5 : 6) * d;
    if (!isLite()) rx.globalCompositeOperation = 'lighter';
    for (let l = 0; l < L; l++) {
      const g = rx.createLinearGradient(0, 0, w, 0); g.addColorStop(0, colors[(l) % 3] + '00'); g.addColorStop(.25, colors[l % 3]); g.addColorStop(.75, colors[(l + 1) % 3]); g.addColorStop(1, colors[(l + 1) % 3] + '00');
      rx.strokeStyle = g; rx.lineWidth = (l === 0 ? 3.2 : 1.6 + (L - l) * .25) * d; rx.globalAlpha = l === 0 ? .95 : .5 - l * .05;
      rx.beginPath();
      for (let x = 0; x <= w + step; x += step) {
        const k = x / w, env = Math.pow(Math.sin(Math.PI * Math.min(1, Math.max(0, k))), 1.6);
        const v = sv(Math.abs(k - .5) * 1.6);
        const amp = Math.min(w, h) * (.06 + energy * .16 + mids * .08 + v * .14) * (1 - l * .1);
        const y = (w < h ? h * .8 : cy) + Math.sin(k * (w < h ? 2 + l * .5 : 5 + l * 1.3) * Math.PI + tm / (700 + l * 150) * (l % 2 ? -1 : 1) + l) * amp * env + Math.sin(k * 17 + tm / 300) * v * 10 * d * env;
        x ? rx.lineTo(x, y) : rx.moveTo(x, y);
      }
      rx.stroke();
    }
    rx.globalCompositeOperation = 'source-over';
  } else if (S.cfg.viz === 'galaxy') {
    if (!galaxy.length) { let seed = 741; const rand = () => ((seed = (Math.imul(seed,1664525)+1013904223)>>>0)/4294967296); for (let i=0;i<850;i++) galaxy.push({arm:i%4,r:Math.sqrt(rand()),off:(rand()-.5)*.48,s:rand(),phase:rand()*6.28}); }
    const reduced = reducedMotionQuery.matches || isMin();
    const spin = reduced ? .3 : tm / 70000, n = isMin() ? 80 : isLite() ? 260 : 850, maxR = Math.max(w,h)*.58;
    rx.save(); rx.translate(cx,cy); rx.rotate(-.28); rx.globalCompositeOperation = 'lighter';
    for (let k=0;k<3;k++) { const rr=R*(1.7+k*.55), a=k*2.094+spin, x=Math.cos(a)*rr,y=Math.sin(a)*rr*.55, gr=R*1.5;
      const ng=rx.createRadialGradient(x,y,0,x,y,gr); ng.addColorStop(0,['#7862c638','#438cbf30','#f1c48b23'][k]); ng.addColorStop(1,'#00000000'); rx.fillStyle=ng;rx.fillRect(x-gr,y-gr,gr*2,gr*2); }
    // Fine dust ribbons outline the four arms even on a small screen.
    rx.lineCap='round';
    for(let arm=0;arm<4;arm++) { for(const layer of [0,1]) { rx.beginPath();
      for(let j=0;j<90;j++){const r=j/89,rr=R*.7+r*maxR,a=arm*Math.PI/2+Math.log(.18+r)*3.6+spin,x=Math.cos(a)*rr,y=Math.sin(a)*rr*.57;j?rx.lineTo(x,y):rx.moveTo(x,y);}
      rx.strokeStyle=arm%2?'#b4a6f7':'#7cb4ed';rx.globalAlpha=layer?.13:.035;rx.lineWidth=(layer?2:18)*d;rx.stroke();
    }}
    for(let i=0;i<n;i++){ const p=galaxy[i],rr=R*.7+p.r*maxR,a=p.arm*Math.PI/2+Math.log(.18+p.r)*3.6+p.off+spin,x=Math.cos(a)*rr,y=Math.sin(a)*rr*.57;
      rx.globalAlpha=(.22+.65*(1-p.r))*(.7+.3*Math.sin((reduced?0:tm/1700)+p.phase)); rx.fillStyle=p.s>.86?'#fff4dd':p.arm%2?'#aebdff':'#e0c5f2';
      const sz=(.45+p.s*1.2)*d*(1+energy*.25);rx.beginPath();rx.arc(x,y,sz,0,Math.PI*2);rx.fill();
      if(p.s>.985){rx.globalAlpha*=.5;rx.fillRect(x-sz*3,y-.3*d,sz*6,.6*d);rx.fillRect(x-.3*d,y-sz*3,.6*d,sz*6);}
    } rx.restore();
  } else if (S.cfg.viz === 'tunnel') {
    // rings fly out from the cover on every kick
    if (vibe.kickNow) vibe.rings.push({ r: 1, a: 1, c: vibe.rings.length % 3 });
    if (!reduced && tm - (vibe.lastRing || 0) > 900) { vibe.lastRing = tm; vibe.rings.push({ r: 1, a: .45, c: 2 }); }
    rx.lineCap = 'round';
    for (const g of vibe.rings) {
      if (!reduced) { g.r += (.012 + energy * .03) * g.r; g.a *= .985; }
      rx.globalAlpha = Math.max(0, g.a * (1 - (g.r - 1) / 3.2)); rx.strokeStyle = colors[g.c]; rx.lineWidth = (2 + g.a * 5) * d;
      rx.beginPath(); rx.arc(cx, cy, R * g.r, 0, Math.PI * 2); rx.stroke();
    }
    vibe.rings = vibe.rings.filter(g => g.r < 4.4 && g.a > .03).slice(-24);
    for (let i = 0; i < N; i++) { const v = sv(Math.abs(i / N - .5) * 1.8), a = i / N * Math.PI * 2 - rot; rx.globalAlpha = .4 + v * .6; rx.strokeStyle = colors[i % 3]; rx.lineWidth = 2 * d; rx.beginPath(); rx.moveTo(cx + Math.cos(a) * R, cy + Math.sin(a) * R); rx.lineTo(cx + Math.cos(a) * (R + 3 * d + v * R * .22), cy + Math.sin(a) * (R + 3 * d + v * R * .22)); rx.stroke(); }
  } else if (S.cfg.viz === 'bars') {
    // full-width mirrored equalizer at the bottom + reflection
    const M = isLite() ? 48 : 72, bw = w / M, base = h * .985;
    const g = rx.createLinearGradient(0, base - h * .4, 0, base); g.addColorStop(0, colors[2]); g.addColorStop(.5, colors[1]); g.addColorStop(1, colors[0]);
    rx.fillStyle = g;
    for (let i = 0; i < M; i++) {
      const k = Math.abs(i - (M - 1) / 2) / (M / 2); const v = sv(k * .95); const bh = 4 * d + v * h * .2;
      rx.globalAlpha = .55 + v * .45; rx.beginPath(); rx.roundRect ? rx.roundRect(i * bw + bw * .18, base - bh, bw * .64, bh, bw * .3) : rx.rect(i * bw + bw * .18, base - bh, bw * .64, bh); rx.fill();
      rx.globalAlpha = .12 + v * .12; rx.fillRect(i * bw + bw * .18, base + 4 * d, bw * .64, bh * .18);
    }
  } else {
    rx.lineWidth = Math.max(2, R * 2 * Math.PI / N * .45);
    for (let c = 0; c < 3; c++) {
      rx.strokeStyle = colors[c]; rx.globalAlpha = .7 + energy * .3; rx.beginPath();
      for (let i = c; i < N; i += 3) {
        const k = i < N / 2 ? i : N - 1 - i; const v = spec[Math.floor(k / (N / 2) * BANDS * .85)] || 0;
        const a = i / N * Math.PI * 2 + rot, len = 4 * d + v * R * .42, ca = Math.cos(a), sa = Math.sin(a);
        rx.moveTo(cx + ca * R, cy + sa * R); rx.lineTo(cx + ca * (R + len), cy + sa * (R + len));
      }
      rx.stroke();
    }
  }
  // particles
  rx.globalAlpha = 1;
  for (const p of (isMin() ? [] : isLite() ? particles.slice(0, vibe.q > 1 ? 0 : 26) : particles)) {
    if (!reduced) p.r += (.0015 + energy * .008 + treble * .004) * p.s; if (p.r > 1) { p.r = 0; p.a = Math.random() * Math.PI * 2; }
    const dist = R * 1.2 + p.r * Math.max(w, h) * .6, x = cx + Math.cos(p.a) * dist, y = cy + Math.sin(p.a) * dist;
    rx.globalAlpha = (1 - p.r) * .8; rx.fillStyle = '#fff'; rx.beginPath(); rx.arc(x, y, (1 + p.s * 2) * d * (1 + energy), 0, 7); rx.fill();
  }
  rx.globalAlpha = 1;
}
const VIZ_STYLES = [['ring', 'Кольцо'], ['wave', 'Волны'], ['galaxy', 'Галактика'], ['tunnel', 'Тоннель'], ['blob', 'Капля'], ['bars', 'Эквалайзер'], ['sakura', 'Сакура'], ['aurora', 'Северное сияние'], ['living', 'Живая обложка'], ['rain', 'Ночной дождь']];
const galaxy = [], vibe = { avg: 0, kick: 0, last: 0, rings: [], spin: 0, kickNow: false, lyrId: null, lines: null, li: -2 };
function vibeKick(tm, energy) {
  if(isMin()){vibe.kick=0;vibe.hit=false;vibe.kickNow=false;return;}
  const bass = (spec[0] + spec[1] + spec[2] + spec[3]) / 4;
  const reduced = reducedMotionQuery.matches;
  const realAudio=S.kind === 'local' && analyser && actx?.state === 'running';
  vibe.kick = reduced || !realAudio ? 0 : PulseMeter.step(vibe, {time:tm, bass, playing:S.playing, synthetic:false});
  vibe.kickNow = !reduced && realAudio && S.playing && !!vibe.hit; vibe.spin += energy * .002;
  // Always update the shared variables, including lite/mobile. The button used to freeze here.
  immEl.style.setProperty('--kick', vibe.kick.toFixed(3)); immEl.style.setProperty('--energy', energy.toFixed(3));
  $('#immPlay').style.setProperty('--kick', S.cfg.beat && !reduced ? vibe.kick.toFixed(3) : '0');
  if (isLite()) { vibeEls.stage.style.transform = `scale(${(1 + vibe.kick * .035).toFixed(4)})`; vibeEls.flash.style.opacity = (vibe.kick * .22).toFixed(3); }
}
// Cover palette is isolated from the app theme. Read pixels only once per cover, not per frame.
function mixHex(a,b,t){const ar=parseInt(a.slice(1),16),br=parseInt(b.slice(1),16);return '#'+[16,8,0].map(n=>Math.round(((ar>>n)&255)*(1-t)+((br>>n)&255)*t).toString(16).padStart(2,'0')).join('');}
function currentVizPalette(tm){const target=vibe.paletteTo||colCache, from=vibe.paletteFrom||target, t=Math.max(0,Math.min(1,(tm-(vibe.paletteAt||0))/1300));return target.map((c,i)=>mixHex(from[i],c,t));}
function setVizPalette(colors){const now=performance.now();vibe.paletteFrom=currentVizPalette(now);vibe.paletteTo=colors;vibe.paletteAt=now;visualStamp='';kickLoop();}
function coverPalette(ctx){
  const data=ctx.getImageData(0,0,32,32).data,buckets=new Map();
  for(let i=0;i<data.length;i+=4){const r=data[i],g=data[i+1],b=data[i+2],hi=Math.max(r,g,b),lo=Math.min(r,g,b);if(data[i+3]<180||hi<35||lo>235)continue;
    const key=[r,g,b].map(x=>Math.floor(x/32)).join(',');const v=buckets.get(key)||{r:0,g:0,b:0,n:0};v.r+=r;v.g+=g;v.b+=b;v.n++;buckets.set(key,v);}
  const options=[...buckets.values()].map(v=>({rgb:[v.r/v.n,v.g/v.n,v.b/v.n],score:v.n*(.5+(Math.max(v.r,v.g,v.b)-Math.min(v.r,v.g,v.b))/v.n/255)})).sort((a,b)=>b.score-a.score);
  if(!options.length)return colCache.slice(); const chosen=[];
  for(const v of options){if(chosen.every(c=>Math.hypot(...c.map((x,i)=>x-v.rgb[i]))>58))chosen.push(v.rgb);if(chosen.length===3)break;}
  const fallback=colCache.map(c=>[1,3,5].map(i=>parseInt(c.slice(i,i+2),16)));
  while(chosen.length<3)chosen.push(fallback[chosen.length]);
  return chosen.map(rgb=>{const boost=Math.max(1,155/Math.max(1,...rgb));return '#'+rgb.map(x=>Math.round(Math.min(255,x*boost*.83+35)).toString(16).padStart(2,'0')).join('');});
}
function fadeCanvas(previous,source,duration){
  if(reducedMotionQuery.matches)return;
  previous.width=source.width;previous.height=source.height;previous.getContext('2d').drawImage(source,0,0);
  previous.getAnimations().forEach(a=>a.cancel());previous.animate([{opacity:1},{opacity:0}],{duration,easing:'ease-out'});
}
// Tiny cover canvas gives an inexpensive blurred background. Guard async loads against track changes.
function vibeBg() {
  const t=S.tracks.get(S.cur),c=$('#immBg'),x=c.getContext('2d'),src=t&&coverSrc(t), request=vibe.bgRequest=(vibe.bgRequest||0)+1;
  const paintFallback=()=>{fadeCanvas($('#immBgPrevious'),c,850);const g=x.createLinearGradient(0,0,48,48);g.addColorStop(0,colCache[0]);g.addColorStop(.5,colCache[1]);g.addColorStop(1,colCache[2]);x.fillStyle=g;x.fillRect(0,0,48,48);setVizPalette(colCache.slice());};
  if(vibe.bgImg){vibe.bgImg.onload=vibe.bgImg.onerror=null;vibe.bgImg.removeAttribute('src');vibe.bgImg=null;}
  if(!src){paintFallback();return;}
  const img=vibe.bgImg=new Image();img.crossOrigin='anonymous';
  img.onload=()=>{if(vibe.bgImg===img)vibe.bgImg=null;if(request!==vibe.bgRequest||S.cur!==t.id)return;
    try{const tmp=document.createElement('canvas');tmp.width=tmp.height=32;const tx=tmp.getContext('2d',{willReadFrequently:true});tx.drawImage(img,0,0,32,32);const palette=coverPalette(tx);
      fadeCanvas($('#immBgPrevious'),c,1100);x.filter='saturate(1.5) brightness(.48)';x.drawImage(tmp,0,0,48,48);x.filter='none';setVizPalette(palette);
    }catch{paintFallback();}};
  img.onerror=()=>{if(vibe.bgImg===img)vibe.bgImg=null;if(request===vibe.bgRequest&&S.cur===t.id)paintFallback();};img.src=src;
}
function vibeName() { $('#immersive').dataset.viz = S.cfg.viz; const s = VIZ_STYLES.find(v => v[0] === S.cfg.viz) || VIZ_STYLES[0]; $('#immStyleName').textContent = s[1]; }
function vibeStyle() {
  fadeCanvas($('#vizPrevious'),ring,650);
  const i = VIZ_STYLES.findIndex(v => v[0] === S.cfg.viz); S.cfg.viz = VIZ_STYLES[(i + 1) % VIZ_STYLES.length][0]; saveCfg(); vibeName();
  galaxy.length = 0; vibe.rings = []; window.SereinVisualScenes?.reset(); visualStamp='';kickLoop();
  const b = $('#immBadge'); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
}
// one big karaoke line under the title
async function vibeLyrLoad() {
  const t=S.tracks.get(S.cur),request=vibe.lyrRequest=(vibe.lyrRequest||0)+1;
  vibe.lines=null;vibe.li=-2;vibe.lyrId=S.cur;vibe.lyrDelay=0;vibe.lyrDuration=0;vibeLyrPaint(-1);
  if(!t||S.cfg.vibeLyr===false)return;
  try{const record=await lyrLoad(t),delay=await lyrReadDelay(t,record);if(request!==vibe.lyrRequest||S.cur!==t.id||vibe.active!==true||record.none)return;const lines=parseLRC(record.synced||'');if(lines.length>2){vibe.lines=lines;vibe.lyrDelay=delay;vibe.lyrDuration=record.ld||lyrDuration(t);}}catch{}
}
function vibeLyrPaint(i) {
  const box = $('#immLyr'), L = vibe.lines, cur = i >= 0 && L ? L[i].text : '', nx = L && L[i + 1] ? L[i + 1].text : '';
  box.classList.toggle('on', !!L && S.cfg.vibeLyr !== false);
  const pc = box.querySelector('.cur'), pn = box.querySelector('.nx');
  pc.classList.remove('in'); void pc.offsetWidth; pc.dir='auto';lyricRunCache.delete(pc);pc.innerHTML=cur?lyricLineHTML(L[i]):(L&&i<0?'♪':''); pc.classList.add('in'); pn.textContent = nx;
}
function vibeTick(tm) {
  if (vibe.lyrId !== S.cur) vibeLyrLoad();
  if (vibe.lines && vibe.lyrId === S.cur) { const time=lyricTime(vibe.lyrDelay || 0),i=lyricIndex(vibe.lines,time); if (i !== vibe.li) { vibe.li = i; vibeLyrPaint(i); } if(i>=0)lyricPaintFill($('#immLyr .cur'),vibe.lines[i],time,lyricLineEnd(vibe.lines,i,vibe.lyrDuration||lyrDuration(S.tracks.get(S.cur)))); }
  if (immSeek == null && tm - (vibe.pt || 0) > 250) { vibe.pt = tm; const dur = curDur() || S.tracks.get(S.cur)?.duration || 0, p = curTime(); $('#immFill').style.transform = `scaleX(${dur ? Math.min(1, p / dur) : 0})`; $('#immT1').textContent = liveTrack(S.tracks.get(S.cur)) ? 'LIVE' : fmt(p); $('#immT2').textContent = liveTrack(S.tracks.get(S.cur)) ? 'ЭФИР' : fmt(dur); $('#immLike').classList.toggle('on', S.liked.has(S.cur)); }
}
addEventListener('resize', () => { vibe.geo = null; });
const immEl = $('#immersive'), vibeEls = { stage: $('.imm-stage'), flash: $('.imm-flash') };
let lyrOn = false; new MutationObserver(() => { lyrOn = $('#lyr').classList.contains('show'); if (lyrOn) kickLoop(); }).observe($('#lyr'), { attributes: true, attributeFilter: ['class'] });
let lastSeekPaint = 0;
// frame scheduler: full 60 fps only when something is drawn every frame (canvas visualizers, lyrics, desktop effects).
// On phones the home screen needs just the seek bar (4×/s) and the beat pulse (20×/s): waking the page every frame
// made the browser re-run style/layer updates for every CSS animation and cost a lot of frames (and battery in background).
let loopT = 0, loopQ = false, visualStamp = '';
addEventListener('pulse:splash-dismissed',()=>kickLoop());
addEventListener('resize',()=>{visualStamp='';kickLoop();});
reducedMotionQuery.addEventListener('change',()=>{visualStamp='';kickLoop();});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) { kickLoop(); if (S.playing && actx && (actx.state === 'suspended' || actx.state === 'interrupted')) actx.resume().catch(() => {}); }
});
function schedLoop(delay) {
  if (loopQ) return; loopQ = true;
  const go = () => { loopT = 0; requestAnimationFrame(t => { loopQ = false; loop(t); }); };
  if (delay > 0) loopT = setTimeout(go, delay); else go();
}
function kickLoop() { if (loopT) { clearTimeout(loopT); loopT = 0; loopQ = false; } if(!loopQ)schedLoop(0); }
function loop(tm) {
  // No animation-frame polling under an opaque intro or while backgrounded.
  // Audio scheduling lives in the separate engine timer and is not changed here.
  if (document.hidden || bgPaused || document.documentElement.classList.contains('native-splash') || document.documentElement.classList.contains('splashing')) return;
  const imm = immEl.classList.contains('show'), lite = isLite(), min = isMin(), reduced = reducedMotionQuery.matches;
  const busy = LITE.matches && health?.busy();
  if (busy && !imm && !lyrOn) { schedLoop(180); return; }
  const stamp=[S.cur,S.playing,S.cfg.effects,S.cfg.viz,colCache.join(','),innerWidth,innerHeight,imm].join('|');
  const dirty=stamp!==visualStamp;visualStamp=stamp;
  const lyricActive = (lyrOn && LY.state==='sync' && LY.id===S.cur && !!LY.lines) || (imm && vibe.ready && !!vibe.lines && S.cfg.vibeLyr !== false);
  const period=lyricActive&&S.playing?(min?33.3:16.7):imm?(S.playing?(min?66.7:lite?33.3:16.7):250):lyrOn?250:min?500:lite?(S.cfg.beat&&S.playing?66.7:250):S.playing?33.3:500;
  // On phones an idle, ordinary screen needs no continuous animation polling.
  // Playback, lyrics and the immersive visualizer keep their existing cadence.
  if (!lite || S.playing || imm || lyrOn || seeking !== null) schedLoop(Math.max(0,period-4));
  if (!busy && (S.playing || dirty) && ((!min && (!lite || S.cfg.beat)) || imm)) updateSpectrum(tm);
  if (!S.playing || reduced) spec.fill(0);
  if (!busy && S.cfg.beat && !min && !reduced && (S.playing || dirty)) beatTick(tm, lite);
  if (!lite && !imm && (S.playing || dirty)) { drawBG(); if (mini.offsetParent) drawMini(); }
  if (imm) {
    // adaptive quality on phones: if frames get slow, lower canvas resolution and draw effects at 30 fps
    const dt = tm - (vibe.lt || tm); vibe.lt = tm; if (dt > 0 && dt < 250) vibe.ft = (vibe.ft || 16.7) * .93 + dt * .07;
    if (lite && !min && tm - (vibe.qt || 0) > 2000) { if (!vibe.qt) vibe.ft = period; else if (vibe.ft > period * 1.4 && (vibe.q || 0) < 2) { vibe.q = (vibe.q || 0) + 1; vibe.geo = null; vibe.ft = period; try { localStorage.setItem('pulse.vq', vibe.q); } catch {} } vibe.qt = tm; }
    vibe.fn = (vibe.fn || 0) + 1;
    if (vibe.ready) { const drawPeriod=min?66:lite?33:16; if (!busy && tm-(vibe.drawAt||0)>=drawPeriod-2 && ((S.playing && !reduced) || dirty || (vibe.paletteAt && tm-vibe.paletteAt<1400))) { vibe.drawAt=tm; drawRing(tm); } vibeTick(tm); }
  }
  if (lyrOn) lyrTick();
  if (seeking === null && S.cur && (!S.playing || tm - lastSeekPaint >= (lite ? 190 : 90))) { lastSeekPaint = tm; paintSeek(curTime(), curDur() || (S.tracks.get(S.cur)?.duration || 0)); }
}
let beatEnv = 0, beatLast = 0, beatVal = -1;
function beatTick(tm, lite) {
  if (lite && tm - beatLast < 40) return; beatLast = tm;
  const lvl = S.playing ? (spec[0] + spec[1] + spec[2] + spec[3]) / 4 : 0;
  beatEnv += (lvl - beatEnv) * .08;
  const b = Math.max(0, Math.min(1, (lvl - beatEnv) * 3.2 + lvl * .3));
  if (Math.abs(b - beatVal) < .015) return; beatVal = b;
  const v = b.toFixed(3);
  const els = lite ? [$('#btnPlay'), $('#barArt'), document.body.classList.contains('sheet') && $('#npStage'), immEl.classList.contains('show') && $('#immArt')] : [$('.logo-mark'), $('#btnPlay'), $('#barArt'), $('#npStage'), $('#immArt'), $('.aurora'), main.querySelector('.hero')];
  for (const el of els) el && el.style.setProperty('--beat', v);
}
const hexCv = document.createElement('canvas').getContext('2d');
function toHex(c) { hexCv.fillStyle = '#000'; hexCv.fillStyle = c || '#fff'; return hexCv.fillStyle; }

/* ================= LIKES / PLAYLISTS ================= */
function toggleLike(id, source = null) {
  if (!id) return;
  S.liked.has(id) ? S.liked.delete(id) : (S.liked.add(id), keepTrack(id)); saveKV('liked', [...S.liked]);
  $('#barLike').classList.toggle('on', S.liked.has(S.cur));
  if (S.view.name === 'liked') render(true);
  else { $$(`.tr[data-id="${id}"] [data-like]`).forEach(b => b.classList.toggle('on', S.liked.has(id))); renderSidebar(); }
  if (S.liked.has(id)) toast('❤ В любимом');
  widgetState(); miniState();
  if (motionAllowed()) {
    const target = source;
    if (target && target.isConnected && !target.disabled) { const glyph=target.querySelector('svg'); if(glyph){glyph._heartMotion?.cancel();glyph._heartMotion=trackMotion(glyph.animate([{transform:'scale(1)'},{transform:'scale(.76)',offset:.22},{transform:'scale(1.22)',offset:.60},{transform:'scale(1)'}],{duration:370,easing:'cubic-bezier(.22,1,.36,1)'}));} }
  }
}
function addToPl(plId, ids, silent) {
  const p = S.playlists.find(p => p.id === plId); if (!p) return;
  ids.forEach(keepTrack);
  const existing = new Set(p.trackIds);
  const fresh = ids.filter(id => !existing.has(id)); p.trackIds.push(...fresh); savePlaylists();
  if (!silent) { toast(fresh.length ? `Добавлено в «${p.name}»` : 'Уже есть в плейлисте'); if (S.view.name === 'playlist' && S.view.id === plId) render(true); else renderSidebar(); }
}
function newPlaylist(withIds = []) {
  promptModal('Новый плейлист', 'Введите название или нажмите «Создать»', '', name => {
    withIds.forEach(keepTrack);
    const p = { id: uid(), name, trackIds: withIds.slice(), createdAt: Date.now() }; S.playlists.push(p); savePlaylists();
    go2({ name: 'playlist', id: p.id }); toast('Плейлист создан');
  }, 'Создать', `Мой плейлист #${S.playlists.length + 1}`);
}
async function deleteTracks(ids) {
  for (const id of ids) {
    S.tracks.delete(id); S.liked.delete(id); await DB.del('tracks', id); await DB.del('blobs', id);
    if (urls.has(id)) { URL.revokeObjectURL(urls.get(id)); urls.delete(id); }
    forgetCover(id); if (coverURLs.has(id)) { URL.revokeObjectURL(coverURLs.get(id)); coverURLs.delete(id); } coverJobs.delete(id); removePreparedCover(id);
    S.playlists.forEach(p => p.trackIds = p.trackIds.filter(x => x !== id));
    for (let qi = S.queue.length - 1; qi >= 0; qi--) if (S.queue[qi] === id) { S.queue.splice(qi, 1); if (qi < S.qi) S.qi--; }
  }
  savePlaylists(); saveKV('liked', [...S.liked]);
  if (ids.includes(S.cur)) { endFade(); decks.forEach(dStop); S.cur = null; setPlaying(false); paintNow(); }
  decks.forEach(d => { if (d.track && ids.includes(d.track)) dStop(d); });
  if (resumePending && !S.tracks.has(resumePending.id)) resumePending = null;
  savePlaybackSession();
  renderQueue(); render(true);
}
async function removeFromPlaylist(playlistId, id) {
  const p=S.playlists.find(p=>p.id===playlistId); if(!p || !p.trackIds.includes(id)) return;
  const before=p.trackIds, after=before.filter(x=>x!==id); p.trackIds=after;
  try { await savePlaylists(); render(true); renderSidebar(); toast(`Убрано из «${p.name}»`); }
  catch { if(p.trackIds===after){p.trackIds=before;widgetLibraryRevision++;} render(true); toast('Не удалось сохранить плейлист. Попробуйте ещё раз'); }
}
function trackMenu(id, x, y) {
  const t = S.tracks.get(id); if (!t) return;
  const inPl = S.view.name === 'playlist' ? S.playlists.find(p => p.id === S.view.id) : null;
  const items = [
    { label: 'Играть', fn: () => { const l = S.ctxView.includes(id) ? S.ctxView : [id]; playList(l, l.indexOf(id)); } },
    { label: 'Сыграть следующим', fn: () => queueNext([id]) },
    { label: 'В конец очереди', fn: () => queueAdd([id]) },
    { label: '🌊 Микс по треку', fn: () => startMix(id) },
    ...(t.temp ? [{ label: '＋ В медиатеку', fn: () => { keepTrack(id); toast('Добавлено в медиатеку'); render(true); } }] : []),
    { label: S.liked.has(id) ? '♡  Убрать из любимого' : '❤  В любимое', fn: () => toggleLike(id) },
    '-', { head: 'Добавить в плейлист' },
    ...S.playlists.filter(p => p !== inPl).map(p => ({ label: '' + p.name, fn: () => addToPl(p.id, [id]) })),
    { label: 'Новый плейлист…', fn: () => newPlaylist([id]) },
    '-',
    { label: 'Переименовать', fn: () => editTrack(id) },
  ];
  if (t.kind === 'yt' && dlOK()) items.push(t.dl ? { label: 'Удалить загрузку', fn: () => dlRemove([id]) } : DL.q.includes(id) || DL.on.has(id) ? { label: 'Отменить загрузку', fn: () => dlCancel([id]) } : { label: 'Скачать', fn: () => dlAdd([id]) });
  if (t.kind === 'yt') items.push({ label: 'Найти замену на YouTube', fn: () => recoverYT(id) });
  if (t.kind === 'yt') items.push({ label: 'Скопировать ссылку Serein', fn: () => copyPulseTrack(t.ytId) });
  if (t.kind === 'yt') items.push({ label: 'Открыть на YouTube', fn: () => open('https://www.youtube.com/watch?v=' + t.ytId, '_blank') });
  if (inPl) items.push({ label: 'Переместить в начало', fn: () => { const p=S.playlists.find(p=>p.id===inPl.id); if(p) movePl(p,id,'top'); } }, { label: 'Переместить в конец', fn: () => { const p=S.playlists.find(p=>p.id===inPl.id); if(p) movePl(p,id,'end'); } });
  if (inPl) items.push({ label: 'Убрать из плейлиста', fn: () => removeFromPlaylist(inPl.id,id) });
  items.push({ label: 'Удалить из медиатеки', danger: true, fn: () => confirmModal('Удалить трек?', `«${t.title}» пропадёт из медиатеки и всех плейлистов.`, () => deleteTracks([id])) });
  ctxMenu(x, y, items);
}
function editTrack(id) {
  const t = S.tracks.get(id);
  modal(`<h3>Редактировать</h3><p>Название и артист</p><input class="inp" id="eT" value="${esc(t.title)}"><div style="height:10px"></div><input class="inp" id="eA" value="${esc(t.artist)}"><div class="row"><button class="btn" data-x>Отмена</button><button class="btn pri" data-ok>Сохранить</button></div>`, m => {
    m.querySelector('[data-x]').onclick = closeModal;
    m.querySelector('[data-ok]').onclick = () => { t.title = m.querySelector('#eT').value.trim() || t.title; t.artist = m.querySelector('#eA').value.trim() || t.artist; t.titleUnknown = false; DB.put('tracks', t); closeModal(); paintNow(); render(true); renderQueue(); };
  });
}
function plMenu(p, x, y) {
  if (!p) return; const current = () => S.playlists.find(x=>x.id===p.id);
  ctxMenu(x, y, [
    { label: 'Играть', fn: () => { const q=current(); if(q)playList(q.trackIds, 0, 'playlist'); } },
    { label: 'Перемешать и играть', fn: () => { const q=current(); if(!q)return; S.shuffle = true; paintModes(); playList(q.trackIds, Math.floor(Math.random() * q.trackIds.length), 'playlist'); } },
    ...(dlOK() && p.trackIds.some(id => S.tracks.get(id)?.kind === 'yt') ? [p.trackIds.every(id => { const t = S.tracks.get(id); return !t || t.kind !== 'yt' || t.dl; }) ? { label: 'Удалить загрузки', fn: () => { const q=current();if(q)dlRemove(q.trackIds); } } : { label: 'Скачать плейлист', fn: () => { const q=current();if(q)dlAdd(q.trackIds); } }] : []),
    { label: 'Поделиться плейлистом', fn: () => { const q=current(); if(q)sharePulsePlaylist(q); } },
    { label: 'Добавить свои треки', fn: () => openLocalModal(p.id) },
    { label: 'Добавить из YouTube', fn: () => { go2({ name: 'playlist', id: p.id }); openYTModal(); } },
    { label: 'Переименовать', fn: () => promptModal('Переименовать', 'Новое название плейлиста', p.name, v => { const current=S.playlists.find(x=>x.id===p.id); if(!current)return; current.name = v; savePlaylists(); render(); }) },
    '-',
    { label: 'Удалить плейлист', danger: true, fn: () => confirmModal('Удалить плейлист?', `«${p.name}» будет удалён. Треки останутся в медиатеке; управляемая ссылка будет отозвана.`, async () => { const q=current();if(!q)return;if(q.shareId&&q.shareOwner===Cloud?.user?.id){try{await Cloud.shareRevoke(q.shareId);delete q.shareId;delete q.shareOwner;}catch(e){toast('Не удалось закрыть доступ. Плейлист не удалён: '+e.message,6000);return;}} const before=S.playlists;S.playlists=before.filter(x=>x.id!==p.id);try{await savePlaylists();}catch(e){S.playlists=before;widgetLibraryRevision++;toast('Не удалось сохранить удаление плейлиста',6000);return;}go2({ name: 'home' }); }) },
  ]);
}

/* ================= VIEWS ================= */
S.ctxView = [];
let searchScrollTop = 0;
let cancelTabSwipe = () => {};
let prepareTabPreviews = () => {};
const TAB_ORD = { home: 0, library: 1, liked: 2, playlist: 2.5, playlists: 2, stats: 3, settings: 3.5, search: 4 };
function go2(v) {
  if (S.view.name === 'search' && v.name !== 'search') { searchScrollTop = $('#main').scrollTop; resetSearchSession(); }
  if (v.name === 'search' && v.q == null) { v.q = S.view.name === 'search' ? S.view.q || '' : SH.lastQ(); v.restored = !!v.q.trim(); }
  const prev = S.view.name, prevId = S.view.id, main = $('#main');
  const changed=prev!==v.name||prevId!==v.id;
  const a=TAB_ORD[prev]??2,b=TAB_ORD[v.name]??2;
  const direction=b>a||b===a&&v.name==='playlist'?1:-1;
  const motion=PulseNavigation.begin(main,{mode:changed?S.cfg.anim:'none',direction,mobile:isMobile()});
  if (v.name !== 'playlist' || v.id !== warmPlaylistCovers.current) { coverWarmGeneration++; warmPlaylistCovers.current = null; }
  S.view = v; trackRows.lazy = true; try { render(); } finally { trackRows.lazy = false; } if (v.name === 'playlist') { const p=S.playlists.find(p=>p.id===v.id); if(p){warmPlaylistCovers.current=p.id;warmPlaylistCovers(p.trackIds,p.id);} } main.scrollTo({top:v.name === 'search' && prev !== 'search' ? searchScrollTop : 0,behavior:'instant'});
  motion.enter(main.firstElementChild,!!S.cfg.stagger);
  if (changed && isMobile() && S.cfg.stagger) motionVisibleSections(main);
}
// phones: a glowing pill glides (and stretches) under the active tab
// menu switch effects: a liquid highlight that stretches from the old item to the new one, a light sweep, sparks and a little animation of each icon
const navAnimOK = () => S.cfg.anim !== 'none' && !reducedMotionQuery.matches && !!document.body.animate;
// One-shot choreography only: never restart it on a background repaint.
const transientMotions=new Set();
function trackMotion(animation){transientMotions.add(animation);animation.finished.then(()=>transientMotions.delete(animation),()=>transientMotions.delete(animation));return animation;}
function stopTransientMotions(){for(const animation of transientMotions)animation.cancel();transientMotions.clear();}
function motionAllowed(){return navAnimOK() && !document.hidden && !document.body.classList.contains('bg-paused');}
function motionParts(root, selector, limit=5, step=24, kind='rise'){
  if(!root || !motionAllowed()) return;
  [...root.querySelectorAll(selector)].filter(el=>el.getClientRects().length).slice(0,limit).forEach((el,i)=>{
    el._sereinMotion?.cancel();
    // Each surface has a spatial direction; don't move focusable fields or lyrics.
    let start='translate3d(0,9px,0)';
    if(kind==='track')start='translate3d(0,8px,0)';
    else if(kind==='menu')start='translate3d(-9px,0,0)';
    else if(kind==='dialog')start=el.matches('.row')?'translate3d(0,12px,0) scale(.97)':'translate3d(0,10px,0)';
    else if(kind==='player')start=el.matches('.np-top')?'translate3d(0,-10px,0)':el.matches('.np-meta')?'translate3d(-10px,0,0)':'translate3d(0,14px,0)';
    else if(kind==='lyrics')start=el.matches('.lyr-head')?'translate3d(0,-12px,0)':'translate3d(0,12px,0)';
    else if(kind==='immersive')start=el.matches('.imm-badge')?'translate3d(-12px,0,0)':el.matches('.imm-tools')?'translate3d(12px,0,0)':'translate3d(0,12px,0)';
    const frames=kind==='track' ? [{opacity:0,clipPath:'inset(0 18% 0 0)'},{opacity:1,clipPath:'inset(0 0% 0 0)'}] : kind==='dialog' ? [{opacity:0,transform:el.matches('.row')?'scale(.97)':'none'},{opacity:1,transform:'none'}] : [{opacity:0,transform:start},{opacity:1,transform:'none'}];
    el._sereinMotion=trackMotion(el.animate(frames,{duration:kind==='menu'?250:330,delay:40+i*step,easing:'cubic-bezier(.22,1,.36,1)'}));
  });
}
function motionVisibleSections(main){
  if(!motionAllowed()) return;
  const view=main.firstElementChild;if(!view)return;const bounds=main.getBoundingClientRect();
  const candidates=[...view.querySelectorAll(':scope > .hero,:scope > .ph,:scope > .toolbar,:scope > .searchbox,:scope > .h2,:scope > .empty,:scope > .stats > .stat,:scope > .grid > .card,:scope > .settings-nav')];
  const visible=candidates.filter(el=>{const r=el.getBoundingClientRect();return r.width && r.height && r.top<bounds.bottom && r.bottom>bounds.top}).slice(0,5);
  visible.forEach((el,i)=>{const from=el.matches('.hero,.card,.stat')?'translate3d(0,12px,0) scale(.985)':el.matches('.h2')?'translate3d(-9px,0,0)':'translate3d(0,10px,0)';trackMotion(el.animate([{opacity:0,transform:from},{opacity:1,transform:'none'}],{duration:350,delay:35+i*35,easing:'cubic-bezier(.22,1,.36,1)'}));}); 
}
function navSparks(nav, btn) {
  const sv = btn.querySelector('svg'); if (!sv) return;
  const nr = nav.getBoundingClientRect(), r = sv.getBoundingClientRect(), cx = r.left - nr.left + r.width / 2, cy = r.top - nr.top + r.height / 2;
  const n = isMobile() ? 7 : 9;
  for (let i = 0; i < n; i++) {
    const s = document.createElement('i'); s.className = 'nav-spark'; s.style.left = cx + 'px'; s.style.top = cy + 'px'; if (i % 2) s.style.background = 'var(--c2)';
    nav.append(s);
    const a = (i / n) * Math.PI * 2 + Math.random() * .5, d = 16 + Math.random() * 16, z = .6 + Math.random() * .7;
    s.animate([{ transform: 'translate(-50%,-50%) scale(0)', opacity: 1 }, { transform: `translate(calc(-50% + ${Math.cos(a) * d * .6}px), calc(-50% + ${Math.sin(a) * d * .6}px)) scale(${z * 1.2})`, opacity: 1, offset: .35 }, { transform: `translate(calc(-50% + ${Math.cos(a) * d}px), calc(-50% + ${Math.sin(a) * d}px)) scale(0)`, opacity: 0 }], { duration: 620 + Math.random() * 200, easing: 'cubic-bezier(.2,.8,.3,1)', delay: 120 }).finished.then(() => s.remove(), () => s.remove());
  }
}
function navFx(nav, btn, old) {
  if (!navAnimOK()) return;
  if (isMobile()) {
    // One compositor animation, rather than forced reflows plus seven temporary spark nodes.
    const icon=btn.querySelector('svg');
    if(icon){icon._navMotion?.cancel();icon._navMotion=icon.animate([{transform:'scale(1)'},{transform:'scale(1.16)',offset:.38},{transform:'scale(1)'}],{duration:300,easing:'cubic-bezier(.22,1,.36,1)'});}
    return;
  }
  btn.classList.remove('nfx'); void btn.offsetWidth; btn.classList.add('nfx'); clearTimeout(btn._nfx); btn._nfx = setTimeout(() => btn.classList.remove('nfx'), 1100);
  if (old && old !== btn) { old.classList.remove('nfx-out'); void old.offsetWidth; old.classList.add('nfx-out'); setTimeout(() => old.classList.remove('nfx-out'), 500); }
  navSparks(nav, btn);
}
function paintNavBlob() {
  const nav = $('.nav'); if (!nav) return;
  if (!isMobile()) {
    let pl = nav.querySelector('.nav-pill'); if (!pl) { pl = document.createElement('i'); pl.className = 'nav-pill'; nav.prepend(pl); document.body.classList.add('nav-fx'); }
    const a = [...nav.querySelectorAll('button.active')].find(b => b.offsetWidth > 0);
    if (!a) { pl.style.opacity = 0; delete pl.dataset.y; return; }
    const y = a.offsetTop, h = a.offsetHeight, py = parseFloat(pl.dataset.y);
    pl.style.opacity = 1; pl.style.height = h + 'px'; pl.style.transform = `translateY(${y}px)`;
    if (!isNaN(py) && Math.abs(py - y) > 2 && navAnimOK()) {
      const d = y - py, dist = Math.abs(d), dur = 520 + Math.min(260, dist * .7), top = d > 0 ? py : y;
      // the leading edge runs ahead (the highlight stretches over both items), then the tail snaps after it with a little jelly
      pl.getAnimations().forEach(x => x.cancel());
      pl.animate([
        { transform: `translateY(${py}px) scaleX(1)`, height: h + 'px', easing: 'cubic-bezier(.6,0,.35,1)' },
        { transform: `translateY(${top}px) scaleX(.92)`, height: dist + h + 'px', offset: .45, easing: 'cubic-bezier(.25,1.6,.45,1)' },
        { transform: `translateY(${y}px) scaleX(1)`, height: h + 'px' }], { duration: dur });
      pl.classList.remove('shine'); void pl.offsetWidth; pl.classList.add('shine');
      const old = [...nav.querySelectorAll('button')].find(b => b !== a && Math.abs(b.offsetTop - py) < 3);
      setTimeout(() => navFx(nav, a, old), dur * .42);
    }
    pl.dataset.y = y; return;
  }
  let bl = nav.querySelector('.nav-blob'); if (!bl) { bl = document.createElement('i'); bl.className = 'nav-blob'; nav.prepend(bl); }
  const a = [...nav.querySelectorAll('button.active')].find(b => b.offsetWidth > 0), nr = nav.getBoundingClientRect();
  if (!a || !isMobile() || !nr.width) { bl.style.opacity = 0; delete bl.dataset.x; return; }
  const r = a.getBoundingClientRect(), w = 56, x = r.left - nr.left + (r.width - w) / 2;
  const px = parseFloat(bl.dataset.x); bl.style.opacity = 1;
  if (!isNaN(px) && Math.abs(px - x) > 2) navFx(nav, a, [...nav.querySelectorAll('button')].find(b => b !== a && b.classList.contains('nfx')));
  if (!isNaN(px) && Math.abs(px - x) > 2 && navAnimOK()) bl.animate([{ transform: `translateX(${px}px) scaleX(1)` }, { transform: `translateX(${(px + x) / 2}px) scaleX(1.9) scaleY(.7)`, offset: .4 }, { transform: `translateX(${x}px) scaleX(1)` }], { duration: 520, easing: 'cubic-bezier(.3,1.25,.4,1)' });
  bl.style.transform = `translateX(${x}px)`; bl.dataset.x = x;
}
addEventListener('resize', () => paintNavBlob()); addEventListener('load', () => setTimeout(paintNavBlob, 300));
// Keep the full playback order in S.ctxView, but build long lists only near the viewport.
let rowObserver = null, pendingRows = null, initialUIReady = false;
let virtualRowUpdate = null, virtualRowFrame = 0;
// Only the visible window of long phone lists is mounted. Scroll height and
// the complete playback order remain independent from the mounted DOM.
document.getElementById('main').addEventListener('scroll',()=>{
  if(!virtualRowUpdate||virtualRowFrame)return;
  virtualRowFrame=requestAnimationFrame(()=>{virtualRowFrame=0;virtualRowUpdate?.();});
},{passive:true});
function mountTrackRows() {
  rowObserver?.disconnect(); rowObserver = null; virtualRowUpdate = null;
  const job = pendingRows; pendingRows = null;
  const tl = document.querySelector('#main .tl');
  if (!job || !tl) return;
  if(job.virtual){
    const host=document.getElementById('main'),top=tl.querySelector('.tl-spacer-top'),bottom=tl.querySelector('.tl-spacer-bottom'),win=tl.querySelector('.tl-window');
    let start=job.start,end=job.end,height=62;
    const renderRange=(from,to)=>job.ids.slice(from,to).map((id,i)=>rowHTML(id,from+i,job.opts)).join('');
    virtualRowUpdate=()=>{
      if(!tl.isConnected||S.ctxView!==job.ids){virtualRowUpdate=null;return;}
      const actual=win.firstElementChild?.getBoundingClientRect().height;if(actual>0)height=actual;
      const visible=Math.max(0,Math.min(job.ids.length-1,Math.floor((host.getBoundingClientRect().top-top.getBoundingClientRect().top)/height)));
      const screen=Math.ceil(host.clientHeight/height);
      if(visible>=start+8&&visible+screen+8<=end)return;
      const nextStart=Math.max(0,visible-14),nextEnd=Math.min(job.ids.length,visible+screen+18);
      if(nextStart===start&&nextEnd===end)return;
      if(nextStart>=end||nextEnd<=start){win.innerHTML=renderRange(nextStart,nextEnd);}
      else {
        while(start<nextStart){win.firstElementChild?.remove();start++;}
        while(end>nextEnd){win.lastElementChild?.remove();end--;}
        if(nextStart<start)win.insertAdjacentHTML('afterbegin',renderRange(nextStart,start));
        if(nextEnd>end)win.insertAdjacentHTML('beforeend',renderRange(end,nextEnd));
      }
      start=nextStart;end=nextEnd;top.style.height=(start*height)+'px';bottom.style.height=((job.ids.length-end)*height)+'px';
    };
    requestAnimationFrame(()=>virtualRowUpdate?.());
    return;
  }
  let next = job.cut;
  const marker = document.createElement('div'); marker.className = 'tl-more'; marker.setAttribute('aria-hidden','true');
  tl.append(marker);
  const append = () => {
    if (!tl.isConnected || S.ctxView !== job.ids) { rowObserver?.disconnect(); return; }
    const part = job.ids.slice(next, next + 32);
    marker.insertAdjacentHTML('beforebegin', part.map((id,i)=>rowHTML(id,next+i,job.opts)).join(''));
    next += part.length; // rowHTML already sets the current-track class; no whole-library rescan.
    if (next >= job.ids.length) { marker.remove(); rowObserver?.disconnect(); rowObserver=null; }
    else if(rowObserver){
      // Re-arm even when a fast fling crosses the old/new marker position within
      // one frame; otherwise IntersectionObserver can miss the non-visible state.
      const observer=rowObserver;observer.unobserve(marker);
      requestAnimationFrame(()=>{if(rowObserver===observer&&marker.isConnected)observer.observe(marker);});
    }
  };
  if (typeof IntersectionObserver === 'function') {
    rowObserver = new IntersectionObserver(entries => { if(entries.some(e=>e.isIntersecting)) append(); }, {root:document.getElementById('main'),rootMargin:'0px 0px 600px 0px'});
    rowObserver.observe(marker);
  } else {
    // Older WebViews: passive, viewport-driven fallback; never append the entire library on a timer.
    const host=document.getElementById('main');
    const more=()=>{if(!tl.isConnected){host.removeEventListener('scroll',more);return;}if(marker.isConnected&&marker.getBoundingClientRect().top<host.getBoundingClientRect().bottom+600)append();};
    host.addEventListener('scroll',more,{passive:true});more();
  }
}
let coverWarmGeneration = 0;
function warmPlaylistCovers(ids, playlistId) {
  // Phone lists are virtualized; their mounted rows request artwork on demand.
  // Do not decode an entire long playlist in the background while it is open.
  const generation=++coverWarmGeneration;
  let list;
  if (isMobile() || coarsePointer.matches) { const seen=new Set(); for (const id of ids) { if (S.tracks.has(id)) seen.add(id); if (seen.size>=48) break; } list=[...seen]; }
  else list=[...new Set(ids)];
  let at=0;
  const step=()=>{
    if(generation!==coverWarmGeneration || S.view.name!=='playlist' || S.view.id!==playlistId) return;
    if(document.hidden || bgPaused || health?.busy() || coverQueue.length>40){setTimeout(step,1000);return;}
    let n=0; while(at<list.length && n++<8){const t=S.tracks.get(list[at++]);if(t)queueCover(t);}
    if(at<list.length)setTimeout(step,250);
  };
  setTimeout(step,500);
}
// Prepare playlist artwork before opening the playlist. Yield when playing or gesturing.
let libraryCoverWarm=0;
function warmLibraryCovers(){
  // Card covers and visible rows enqueue their own images; avoid downloading the
  // whole library at startup on phones, including landscape touch devices.
  const generation=++libraryCoverWarm;
  if (isMobile() || coarsePointer.matches) return;
  const ids=[...new Set(S.playlists.flatMap(p=>p.trackIds))];let at=0;
  const step=()=>{if(generation!==libraryCoverWarm||!sessionReady)return;
    if(document.hidden||bgPaused||health?.busy()||coverQueue.length>40||document.body.classList.contains('player-dragging')||document.body.classList.contains('tab-swiping')){setTimeout(step,1500);return;}
    let n=0;while(at<ids.length&&n++<5){const t=S.tracks.get(ids[at++]);if(t)queueCover(t);}
    if(at<ids.length)setTimeout(step,350);
  };setTimeout(step,4000);
}
function trackRows(ids, opts = {}) {
  S.ctxView = ids; pendingRows = null;
  if (!ids.length) return '';
  const restore = trackRows.restore;
  const same=restore && ids.length === restore.ids.length && ids.every((id,i)=>id===restore.ids[i]);
  // Touch devices in landscape can exceed the phone width breakpoint.
  const virtual=(isMobile() || coarsePointer.matches) && ids.length>80;
  const start=virtual && same ? Math.min(ids.length-1,Math.max(0,restore.start||0)) : 0;
  const cut=virtual ? Math.min(ids.length,start+40) : trackRows.lazy && ids.length>80 ? 40 : ids.length;
  if(virtual)pendingRows={ids,opts,virtual:true,start,end:cut};
  else if(cut<ids.length)pendingRows={ids,cut,opts};
  const header=`<div class="tl" data-drag="${opts.drag ? 1 : ''}" data-like-drag="${coarsePointer.matches ? 1 : 0}"><div class="tl-head"><span style="text-align:center">#</span><span>Название</span><span class="h-alb">Альбом</span><span class="h-src"></span><span style="text-align:right">Время</span><span></span><span></span></div>`;
  const rows=ids.slice(start,cut).map((id,i)=>rowHTML(id,start+i,opts)).join('');
  return virtual ? header+`<div class="tl-spacer-top" aria-hidden="true" style="height:${start*62}px"></div><div class="tl-window">${rows}</div><div class="tl-spacer-bottom" aria-hidden="true" style="height:${(ids.length-cut)*62}px"></div></div>` : header+rows+'</div>';
}
function rowHTML(id, i, opts) {
    { const t = S.tracks.get(id); if (!t) return ''; return `<div class="tr${id === S.cur ? ' cur' : ''}" data-id="${id}" data-i="${i}" draggable="${opts.drag ? 'false' : 'true'}">
      <div class="t-n"><span class="n">${i + 1}</span><div class="eq"><i></i><i></i><i></i><i></i></div><svg class="ic-play" viewBox="0 0 24 24"><path d="M8 5v14l11-7z"/></svg><svg class="ic-pause" viewBox="0 0 24 24"><path d="M6 5h4v14H6zM14 5h4v14h-4z"/></svg></div>
      <div class="t-main"><div class="t-cov" style='${coverCSS(t)}'></div><div style="min-width:0"><div class="t-title">${esc(t.title)}</div><div class="t-sub">${t.kind === 'yt' ? dlBadge(id) : ''}${esc(t.artist)}</div></div></div>
      <div class="t-alb">${esc(t.album || (t.kind === 'yt' ? 'YouTube' : 'Мой файл'))}</div>
      <div class="t-src ${t.kind === 'yt' ? 'yt' : 'loc'}">${t.kind === 'yt' ? 'YT' : 'FILE'}</div>
      <div class="t-dur">${t.live ? '🔴 LIVE' : t.duration ? fmt(t.duration) : '—'}</div>
      <button class="icon-btn like${S.liked.has(id) ? ' on' : ''}" data-like title="В любимое">${ICON.heart}</button>
      <button class="icon-btn t-more" data-more title="Ещё">${ICON.more}</button>${(opts.drag || coarsePointer.matches) ? '<span class="t-grip" title="Потяни, чтобы переставить"><i></i><i></i><i></i></span>' : ''}</div>`; }
}
function cardsHTML(ids, context = '') {
  return `<div class="grid" data-play-context="${context}">${ids.map(id => { const t = S.tracks.get(id); if (!t) return ''; return `<div class="card" data-card="${id}" draggable="true"><div class="cov" style='${coverCSS(t)}'><span class="badge ${t.kind === 'yt' ? 'yt' : 'loc'}">${t.kind === 'yt' ? 'YOUTUBE' : 'FILE'}</span></div><b>${esc(t.title)}</b><small>${esc(t.artist)}</small><div class="fab">${ICON.play}</div></div>`; }).join('')}</div>`;
}
function emptyHTML(emoji, h, p) {
  return `<div class="empty"><div class="big">${emoji}</div><h3>${h}</h3><p>${p}</p><div class="hero-btns"><button class="btn pri" data-act="local">${ICON.plus}Свои треки</button><button class="btn" data-act="yt">${ICON.yt}YouTube</button></div></div>`;
}
function greet() { const h = new Date().getHours(); return h < 5 ? 'Доброй ночи' : h < 12 ? 'Доброе утро' : h < 18 ? 'Добрый день' : 'Добрый вечер'; }
function mixSeeds(stats30) {
  const out = [], seenA = new Set(), add = id => { const t = S.tracks.get(id); if (!t) return; const a = (t.artist || '').toLowerCase().trim(); if (seenA.has(a) || out.includes(id)) return; seenA.add(a); out.push(id); };
  try { const byYt = new Map(); for (const t of S.tracks.values()) if (t.ytId) byYt.set(t.ytId, t.id);
    for (const x of (stats30 || statCalc(30)).topT) { if (out.length >= 6) break; add(x.k.startsWith('y:') ? byYt.get(x.k.slice(2)) : x.k.slice(2)); } } catch {}
  for (const id of S.recent) { if (out.length >= 6) break; add(id); }
  return out;
}
function mixCardsHTML(ids) {
  return `<div class="grid">${ids.map(id => { const t = S.tracks.get(id); return `<div class="card mix-card" data-mixseed="${id}"><div class="cov" style='${coverCSS(t)}'><span class="badge mix">МИКС</span><div class="mix-ov"><b>${esc(t.artist || t.title)}</b></div></div><b>Микс: ${esc(t.artist || t.title)}</b><small>по треку «${esc(t.title)}»</small><div class="fab">${ICON.play}</div></div>`; }).join('')}</div>`;
}
function viewHome() {
  const all = sortedTracks().filter(t => !isOffline() || offlineOK(t.id)), yt = all.filter(t => t.kind === 'yt').length;
  const totalDur = sumTrackDuration(all);
  const recent = S.recent.filter(id => S.tracks.has(id) && (!isOffline() || offlineOK(id))).slice(0, 12);
  let h = `<div class="view"><section class="hero"><button class="icon-btn hero-gear" data-act="settings" title="Настройки">${ICON.gear}</button><div class="eyebrow">${greet()} · Serein</div>
    <h1 class="mega">Вся музыка<br><em>в одном месте.</em></h1>
    <p>Добавляйте свои аудиофайлы и музыку с YouTube. Треки и плейлисты будут в одной медиатеке.</p>
    <div class="hero-btns">${all.length ? `<button class="btn pri" data-act="playall">${ICON.play}Слушать всё</button><button class="btn" data-act="shuffleall">${ICON.shuffle}Микс</button>` : ''}<button class="btn" data-act="local">${ICON.plus}Свои треки</button><button class="btn" data-act="yt">${ICON.yt}YouTube</button></div></section>`;
  if (isOffline()) h += `<div class="offline-banner-slot"><div class="upd-banner off-banner"><i class="off-glint" aria-hidden="true"></i><div class="upd-b-ic"><i class="off-halo" aria-hidden="true"></i>${DL_IC}</div><div class="upd-b-txt"><small>Нет подключения к интернету</small><b>Играют свои файлы и скачанные треки</b></div>${dlOK() ? '<div class="upd-b-btns"><button class="btn pri" data-act="dlopen">Скачанные</button></div>' : ''}</div></div>`;
  h += `<div class="hero-btns session-tools"><button class="btn" data-act="history">История прослушивания</button>${S.cur && !S.playing ? `<button class="btn pri" data-act="resume">${ICON.play}Продолжить с ${fmt(curTime())}</button>` : ''}</div>`;
  if (!all.length) return h + (isOffline() ? `<div class="empty"><h3>${iconLabel('Нет доступных офлайн треков','No tracks available offline','Немає доступних офлайн треків')}</h3><p>${iconLabel('Скачайте музыку, когда подключение восстановится.','Download music when the connection returns.','Завантажте музику, коли з’єднання відновиться.')}</p></div>` : emptyHTML('🎧', 'В медиатеке пока нет треков', 'Добавьте свои MP3 или вставьте ссылку на YouTube-плейлист.')) + '</div>';
  h += `<div class="stats"><div class="stat"><b>${all.length}</b><span>${trk(all.length).replace(/^\d+ /, '')} в медиатеке</span></div><div class="stat"><b>${Math.round(totalDur / 60) || '—'}</b><span>минут музыки</span></div><div class="stat"><b>${S.playlists.length}</b><span>плейлистов · ${yt} с YouTube</span></div></div>`;
  const stats30 = statCalc(30);
  { const c7 = statCalc(7); if (c7.secs > 120) h += `<button class="st-banner" data-act="stats"><div><small>Ваш Serein · 7 дней</small><b>${Math.round(c7.secs / 60)} мин музыки${c7.topA[0] ? ` · больше всего ${esc(c7.topA[0].name)}` : ''}</b></div><span>Итоги →</span></button>`; }
  { const ms = canMix() ? mixSeeds(stats30) : []; if (ms.length >= 2) h += `<h2 class="h2">Миксы для вас <small>на основе того, что вы слушаете</small></h2>${mixCardsHTML(ms)}`; }
  { const st=stats30, byYt=new Map(all.filter(t=>t.ytId).map(t=>[t.ytId,t.id])); const top=(st.topT||[]).map(x=>x.k.startsWith('y:')?byYt.get(x.k.slice(2)):x.k.slice(2)).filter(id=>id&&S.tracks.has(id)&&(!isOffline()||offlineOK(id))).slice(0,12); if(top.length>=2) h += `<h2 class="h2">Часто слушаете <small>за последние 30 дней</small></h2>${cardsHTML(top, 'frequent')}`; }
  { const offline=all.filter(t=>t.kind==='local'||t.dl).slice(0,12).map(t=>t.id); if(offline.length>=2&&!isOffline()) h += `<h2 class="h2">Доступно без интернета <small>ваши файлы и скачанные треки</small></h2>${cardsHTML(offline, 'offline')}`; }
  if (recent.length) h += `<h2 class="h2">Недавно играло <button class="chip" data-act="history" style="margin-left:auto">История →</button></h2>${cardsHTML(recent, 'recent')}`;
  h += `<h2 class="h2">Ваши плейлисты <button class="chip" data-act="newpl" style="margin-left:auto"><span class="plus-glyph" aria-hidden="true">+</span> Новый</button></h2>`;
  if (S.playlists.length) h += `<div class="grid">${S.playlists.filter(p=>!isOffline() || p.trackIds.some(offlineOK)).map(p => `<div class="card" data-pl="${p.id}"><div class="cov" style="overflow:hidden">${plCoverHTML(p)}</div><b>${esc(p.name)}</b><small>${trk(p.trackIds.length)}</small><div class="fab">${ICON.play}</div></div>`).join('')}</div>`;
  h += `<h2 class="h2">Свежее <small>последние добавленные</small></h2>${cardsHTML(all.slice(0, 12).map(t => t.id), 'fresh')}`;
  return h + '</div>';
}
function listView({ eyebrow, title, sub, cover, ids, drag, plObj, filterable = true, extra = '' }) {
  const f = (S.view.q || '').toLowerCase();
  const shown = f ? ids.filter(id => { const t = S.tracks.get(id); return t && (t.title + ' ' + t.artist + ' ' + t.album).toLowerCase().includes(f); }) : ids;
  // An empty filter result must also clear the playback context.
  if (!shown.length) { S.ctxView = shown; pendingRows = null; }
  return `<div class="view list-route"><div class="ph">${cover}<div style="min-width:0"><div class="eyebrow">${eyebrow}</div><h1 class="mega">${esc(title)}</h1><div class="ph-sub">${sub}</div></div></div>
    <div class="toolbar"><button class="bigplay" data-act="playview" title="Играть">${ICON.play}</button><button class="icon-btn" data-act="shuffleview" title="Перемешать">${ICON.shuffle}</button>${dlOK() && ids.some(id => S.tracks.get(id)?.kind === 'yt') ? dlViewBtn(ids) : ''}
    ${plObj ? `<button class="icon-btn" data-act="plmenu" title="Ещё">${ICON.more}</button>` : ''}
    <div style="flex:1"></div>${filterable ? `<input class="filter" id="filter" autocomplete="off" spellcheck="false" placeholder="Фильтр…" value="${esc(S.view.q || '')}">` : ''}
    <button class="btn tb-add" data-act="local">${ICON.plus}Файлы</button><button class="btn tb-add" data-act="yt">${ICON.yt}YouTube</button>${S.view.name === 'library' && dlOK() ? `<button class="btn" data-act="dlopen">${DL_IC}Скачанное</button>` : ''}${S.view.name === 'library' ? '<button class="btn" data-act="export" title="Сохранить ссылки и плейлисты в файл">Экспорт</button><button class="btn" data-act="import">Импорт</button>' : ''}</div>
    ${dlOK() ? dlStat(ids) : ''}${extra}<div id="lvList">${shown.length ? trackRows(shown, { drag }) : (ids.length ? '<div class="q-empty" style="padding:30px 12px">Ничего не найдено</div>' : emptyHTML('💿', 'Здесь пусто', 'Добавьте музыку — файлы или ссылки с YouTube.'))}</div></div>`;
}
function viewSearch({skipOnline = false} = {}) {
  const q = (S.view.q || '').trim().toLowerCase();
  // Filter first: selective queries need not sort the entire library. For old
  // malformed timestamps keep the original stable-sort behavior exactly.
  let res = [];
  if(q){const all=[...S.tracks.values()].filter(t=>!t.temp), match=t=>(t.title + ' ' + t.artist + ' ' + t.album).toLowerCase().includes(q);
    res=(all.every(t=>Number.isFinite(Number(t.addedAt))) ? all.filter(match).sort((a,b)=>b.addedAt-a.addedAt) : all.sort((a,b)=>b.addedAt-a.addedAt).filter(match)).map(t=>t.id);}
  const pls = q ? S.playlists.filter(p => p.name.toLowerCase().includes(q)) : [];
  const yt = parseYT(S.view.q || '');
  return `<div class="view"><div class="eyebrow">Поиск</div><h1 class="mega search-title">Что найти<em>?</em></h1>
    <div class="searchbox">${ICON.search}<input id="sIn" placeholder="${nativeOK() ? 'Любой трек или артист с YouTube' : 'Трек, артист, плейлист… или ссылка на YouTube'}" value="${esc(S.view.q || '')}" autocomplete="off" autocapitalize="off" spellcheck="false" enterkeyhint="search">${S.view.q ? `<button class="s-clr" data-act="sclear" title="Очистить">×</button>` : ''}</div>${searchSourceHTML()}<div id="ySugg">${suggHTML()}</div><div id="sBody">
    ${yt ? `<div class="empty" style="padding:30px"><h3>Это ссылка на YouTube</h3><div class="hero-btns"><button class="btn pri" data-act="ytfromsearch">${ICON.yt}Добавить в Serein</button></div></div>` : ''}
    ${pls.length ? `<h2 class="h2">Плейлисты</h2><div class="grid">${pls.map(p => `<div class="card" data-pl="${p.id}"><div class="cov" style="overflow:hidden">${plCoverHTML(p)}</div><b>${esc(p.name)}</b><small>${trk(p.trackIds.length)}</small></div>`).join('')}</div>` : ''}
    ${res.length ? `<h2 class="h2">В медиатеке <small>${res.length}</small></h2>${trackRows(res.slice(0, 50))}` : ''}
    <div id="ytRes">${skipOnline ? '' : ytResHTML()}</div>
    ${!q ? histHTML() : ''}
    ${!q ? `<div class="s-hint">${nativeOK() ? '🔎 Поиск по вашей медиатеке и по всему YouTube. Нажмите на трек — он сразу заиграет, а за ним микс похожих.' : 'Поиск по вашей медиатеке. Поиск по всему YouTube — в приложении для Windows и Android; здесь можно вставить ссылку.'}</div>` : ''}</div></div>`;
}
function viewPlaylists() {
  const off=isOffline(); let liked = 0;
  for (const t of S.tracks.values()) if (!t.temp && S.liked.has(t.id) && (!off || offlineOK(t.id))) liked++;
  const lists=off ? S.playlists.filter(p=>p.trackIds.some(offlineOK)) : S.playlists;
  if (!isMobile() && !window.PulseNative) {
    const L=(ru,en,uk)=>iconLabel(ru,en,uk);
    const count=p=>p.trackIds.filter(id=>S.tracks.has(id)).length;
    const subtitle=p=>off ? `${L('Доступно офлайн','Available offline','Доступно офлайн')}: ${p.trackIds.filter(offlineOK).length} / ${count(p)}` : `${p.source ? 'YouTube · ' : ''}${trk(count(p))}`;
    const item=(p,sub,cover,menu=false)=>`<article class="collection-card" data-pl="${esc(p.id)}" tabindex="0" role="button" aria-label="${esc(p.name)}"><div class="collection-art">${cover}<button type="button" class="collection-play fab" aria-label="${L('Воспроизвести','Play','Відтворити')}: ${esc(p.name)}">${ICON.play}</button></div><div class="collection-meta"><div class="collection-text"><b>${esc(p.name)}</b><small>${sub}</small></div>${menu ? `<button type="button" class="collection-more" data-pl-more aria-label="${L('Действия','Actions','Дії')}: ${esc(p.name)}">${ICON.more}</button>` : ''}</div></article>`;
    const special=(!off || liked ? item({id:'__liked',name:L('Любимое','Liked','Улюблене')},trk(liked),plCoverHTML({special:'liked'})) : '') + (dlOK() ? item({id:'__dl',name:L('Скачанное','Downloads','Завантажене')},trk(dlIds().filter(id=>S.tracks.get(id)?.dl).length),dlCoverHTML()) : '');
    return `<div class="view collection-view"><header class="collection-head"><div><div class="eyebrow">${L('Ваша коллекция','Your collection','Ваша колекція')}</div><h1 class="mega">${L('Плейлисты','Playlists','Плейлисти')}</h1></div><div class="collection-actions"><button class="btn" data-act="yt">${ICON.yt}YouTube</button><button class="btn pri" data-act="newpl">${ICON.plus}${L('Создать','Create','Створити')}</button></div></header>
      ${off ? `<p class="offline-note">${L('Нет интернета · Показаны плейлисты с доступными треками.','Offline · Showing playlists with available tracks.','Немає інтернету · Показано плейлисти з доступними треками.')}</p>` : ''}
      ${special ? `<section class="collection-section"><div class="collection-section-head"><h2>${L('Коллекция','Collection','Колекція')}</h2></div><div class="collection-grid collection-special">${special}</div></section>` : ''}
      <section class="collection-section"><div class="collection-section-head"><h2>${L('Мои плейлисты','My playlists','Мої плейлисти')}</h2><span>${lists.length}</span></div>${lists.length ? `<div class="collection-grid">${lists.map(p=>item(p,subtitle(p),plCoverHTML(p),true)).join('')}</div>` : `<div class="collection-empty"><div class="collection-empty-icon">${ICON.plus}</div><div><b>${off ? L('Нет доступных плейлистов','No playlists available','Немає доступних плейлистів') : L('Здесь будут ваши плейлисты','Your playlists will appear here','Тут будуть ваші плейлисти')}</b><small>${off ? L('Сохраните треки для прослушивания офлайн','Save tracks for offline listening','Збережіть треки для прослуховування офлайн') : L('Соберите музыку, которую любите','Collect the music you love','Зберіть музику, яку любите')}</small></div>${off ? '' : `<button class="btn" data-act="newpl">${L('Создать плейлист','Create playlist','Створити плейлист')}</button>`}</div>`}</section></div>`;
  }
  const card = (p, sub) => `<div class="card" data-pl="${p.id}"><div class="cov" style="overflow:hidden">${plCoverHTML(p)}</div><b>${esc(p.name)}</b><small>${sub}</small><div class="fab">${ICON.play}</div></div>`;
  return `<div class="view"><div class="eyebrow">Ваша коллекция</div><h1 class="mega">Плейлисты</h1>
    <div class="hero-btns" style="margin:20px 0 26px"><button class="btn pri" data-act="newpl">${ICON.plus}Создать</button><button class="btn" data-act="yt">${ICON.yt}YouTube</button></div>
    ${off ? `<p class="offline-note">${iconLabel('Нет интернета · Офлайн-режим. Показаны плейлисты с доступными треками.','No internet · Offline mode. Playlists with available tracks are shown.','Немає інтернету · Офлайн-режим. Показано плейлисти з доступними треками.')}</p>` : ''}<div class="grid">${!off || liked ? card({ special: 'liked', id: '__liked', name: 'Любимое' }, trk(liked)) : ''}${dlOK() ? `<div class="card" data-pl="__dl"><div class="cov" style="overflow:hidden">${dlCoverHTML()}</div><b>Скачанное</b><small>${trk(dlIds().filter(id => S.tracks.get(id).dl).length)}</small><div class="fab">${ICON.play}</div></div>` : ''}${lists.map(p => card(p, off ? `Доступно офлайн: ${p.trackIds.filter(offlineOK).length} из ${p.trackIds.filter(id=>S.tracks.has(id)).length}` : (p.source ? 'YouTube · ' : '') + trk(p.trackIds.filter(id => S.tracks.has(id)).length))).join('')}
    <div class="card newpl" data-pl="__new"><div class="cov">${ICON.plus}</div><b>Создать</b><small>новый плейлист</small></div></div></div>`;
}
function sleepLeft() { if (!S.sleep) return ''; if (S.sleep.end) return 'остановка после этого трека'; const m = Math.max(1, Math.ceil((S.sleep.at - Date.now()) / 60000)); return `остановка через ${m} мин`; }
const iconLabel = (ru,en,uk) => (S.cfg.lang || window.I18N?.lang)==='en'?en:(S.cfg.lang || window.I18N?.lang)==='uk'?uk:ru;
const SMART_STEPS = {
  smartMaxTracks:[0,10,25,50,100,250,500,1000,2500,5000,10000],
  smartMaxMB:[0,256,512,1024,2048,4096,8192,16384,32768,65536,131072],
  smartMaxMinutes:[0,5,10,15,30,60,120,240,480,720,1440],
  smartReserveMB:[0,64,128,256,512,1024,2048,4096,8192,16384,32768]
};
function smartStepIndex(k,n){const a=SMART_STEPS[k];let best=0;for(let i=1;i<a.length;i++)if(Math.abs(a[i]-n)<Math.abs(a[best]-n))best=i;return best;}
function smartControl(k,n,label){const steps=SMART_STEPS[k],i=smartStepIndex(k,n),p=i/(steps.length-1)*100;return `<div class="smart-control"><input type="range" class="pr smart-slider" data-smart-range="${k}" min="0" max="${steps.length-1}" step="1" value="${i}" style="--p:${p}%" aria-label="${label}" aria-valuetext="${n===0?(k==='smartReserveMB'?'Без резерва':'Без ограничений'):n}"><input type="number" class="inp smart-limit" data-smart-number="${k}" min="0" step="1" inputmode="numeric" value="${n}" aria-label="${label}"></div>`;}
let startupState = null;
function viewSettings() {
  const c = S.cfg, sw = (k, on) => `<div class="switch${on ? ' on' : ''}" data-set="${k}" role="switch" aria-checked="${on}"></div>`;
  const seg = (k, cur, opts) => `<div class="seg">${opts.map(([v, l]) => `<button class="${String(cur) === String(v) ? 'on' : ''}" data-seg="${k}" data-v="${v}">${l}</button>`).join('')}</div>`;
  const sl = S.sleep ? (S.sleep.end ? 'end' : S.sleep.min) : 0;
  const row = (b, sm, ctl, cls = '') => `<div class="set-row ${cls}"><div class="lbl"><b>${b}</b>${sm ? `<small>${sm}</small>` : ''}</div>${ctl}</div>`;
  const w = c.wall || {};
  let libN = 0, locN = 0;
  for (const t of S.tracks.values()) { if (!t.temp) libN++; if (t.kind === 'local') locN++; }
  return `<div class="view"><div class="eyebrow">Serein</div><h1 class="mega" style="margin-bottom:28px">Настройки</h1>
  ${settingsCategoriesHTML()}
  <div class="settings-panels">
  <div data-settings-category="account">${typeof Cloud !== 'undefined' ? Cloud.section() : ''}</div>
  <section class="set-group" data-settings-category="general"><h2>Язык</h2><div class="set-card">
    ${row('Язык интерфейса', '', seg('lang', c.lang || I18N.lang, [['ru', 'Русский'], ['uk', 'Українська'], ['en', 'English']]), 'col-m')}
  </div></section>
  <section class="set-group" data-settings-category="playback"><h2>Воспроизведение</h2><div class="set-card">
    <div class="set-row col-m"><div class="lbl"><b>Кроссфейд</b><small>Плавно смешивает конец трека с началом следующего</small></div>
      <div class="cf-wrap" style="width:auto;flex:1;max-width:340px"><input type="range" class="pr" id="cfRange" min="0" max="12" step="1" value="${c.crossfade}" style="--p:${c.crossfade / 12 * 100}%"><span class="val" id="cfVal">${c.crossfade ? c.crossfade + ' сек' : 'Выкл'}</span></div></div>
    ${row('Умный переход', 'Выбирает переход по ритму локального файла; для YouTube — плавный переход у конца записи. Не использует таймкоды текста и не пропускает начало следующего трека. Заменяет обычный кроссфейд.', sw('smartMix', !!c.smartMix))}
    ${row('Объёмный звук', 'Пространственные эффекты для наушников. «Атмос» создаёт объём, «8D» перемещает звук между каналами. Это обработка Serein, не Dolby Atmos.', seg('surround', spMode(), SP_MODES), 'col-m')}
    ${row('Автомикс', 'Когда очередь заканчивается, включаются похожие треки', sw('autoMix', c.autoMix !== false))}
    ${row('Мгновенный старт', 'Заранее подгружает следующий трек, чтобы он включался без задержки', sw('preload', c.preload))}
    ${row('Таймер сна', `<span id="sleepLeft">${S.sleep ? '<span class="sleep-dot"></span>' + sleepLeft() : 'Музыка сама выключится'}</span>`, seg('sleep', sl, [[0, 'Выкл'], [15, '15 мин'], [30, '30 мин'], [60, '1 час'], ['end', 'Конец трека']]), 'col-m')}
  </div></section>
  ${dlOK() ? `<section class="set-group" data-settings-category="library"><h2>Загрузки</h2><div class="set-card">
    ${row('Качество загрузки', 'Экономное занимает примерно в 2,5 раза меньше места', seg('dlq', c.dlq || 'high', [['high', 'Высокое'], ['low', 'Экономное']]), 'col-m')}
    ${row('Умное скачивание', 'Автоматически сохраняет выбранную музыку, пока приложение работает. Ручные загрузки никогда не удаляются.', sw('smartDownloads', !!c.smartDownloads))}
    ${row('Что скачивать', 'Выберите источник треков для автоматической загрузки', seg('smartSource', c.smartSource || 'both', [['both', 'Недавнее и любимое'], ['recent', 'Недавнее'], ['liked', 'Любимое'], ['all', 'Вся медиатека']]), 'col-m')}
    ${row('Качество умных загрузок', 'Можно использовать общее качество либо выбрать отдельно', seg('smartQuality', c.smartQuality || 'default', [['default', 'Как обычно'], ['high', 'Высокое'], ['low', 'Экономное']]), 'col-m')}
    ${row('Максимум треков', '0 — без ограничения количества автоматически скачанных треков', smartControl('smartMaxTracks', Number(c.smartMaxTracks)||0, 'Максимум треков'), 'col-m')}
    ${row('Максимум места, МБ', '0 — без ограничения места для автоматических загрузок', smartControl('smartMaxMB', Number(c.smartMaxMB)||0, 'Максимум места в мегабайтах'), 'col-m')}
    ${row('Длительность трека, минут', '0 — без ограничения длительности; прямые эфиры не скачиваются', smartControl('smartMaxMinutes', Number(c.smartMaxMinutes)||0, 'Максимальная длительность в минутах'), 'col-m')}
    ${row('Оставлять свободно, МБ', 'Запас места на устройстве; 0 — не резервировать', smartControl('smartReserveMB', Number(c.smartReserveMB ?? 64), 'Оставлять свободно в мегабайтах'), 'col-m')}
    ${row('Разрешить мобильный интернет', 'Без этого скачивание работает только в сети, которую устройство считает безлимитной. Неизвестная сеть считается платной.', sw('smartAnyNetwork', !!c.smartAnyNetwork))}
    ${(() => { const L = [...S.tracks.values()].filter(t => t.dl), sz = L.reduce((a, t) => a + (t.dl.size || 0), 0); return (DL.log.length ? row('Отчёт о загрузках', 'Если трек не скачивается, скопируйте отчёт и отправьте его разработчику', '<div class="dl-acts"><button class="btn" data-act="dllog">Скопировать отчёт</button></div>', 'col-m') : '') + row('Скачанные треки', L.length ? `Скачано: ${trk(L.length)} · ${fmtMB(sz)}` : 'Скачивайте треки и плейлисты с YouTube через меню «⋯», чтобы слушать их без интернета', `<div class="dl-acts"><button class="btn" data-act="dlopen">Открыть</button>${L.length ? '<button class="btn" data-act="dlclear">Удалить все</button>' : ''}</div>`, 'col-m'); })()}
  </div></section>` : ''}
  <section class="set-group" data-settings-category="playback"><h2>Диагностика звука</h2><div class="set-card">${row('Отчёт о звуке','События буферизации, смены состояния и нагрузки. Без названий треков, ссылок и содержимого медиатеки. Сохраняется только по нажатию.','<button class="btn" data-act="audiohealth">Сохранить отчёт</button>')}</div></section>
  <section class="set-group" data-settings-category="playback"><h2>Поиск</h2><div class="set-card">
    ${row('Где искать треки', 'YouTube Music — музыкальный каталог. YouTube — также клипы, каверы и другие видео.', seg('searchSrc', c.searchSrc || 'ytm', [['ytm', 'YouTube Music'], ['yt', 'YouTube']]), 'col-m')}
  </div></section>
  <section class="set-group" data-settings-category="appearance"><h2>Тема</h2><div class="set-card">
    <div class="set-row col"><div class="themes">${Object.entries(THEMES).map(([k, t]) => `<button class="theme-tile${c.theme === k ? ' on' : ''}" data-theme-pick="${k}" style="background:${t.tile}"><b>${t.name}</b><small>${t.sub}</small></button>`).join('')}</div></div>
    ${!w.on ? `<div class="set-row col-m"><div class="lbl"><b>Прозрачность панелей</b><small>Настройте видимость фона под панелями</small></div><div class="cf-wrap" style="width:auto;flex:1;max-width:340px"><input type="range" class="pr" id="tGlass" min="0" max="90" step="5" value="${c.glass || 0}" style="--p:${(c.glass || 0) / 90 * 100}%"><span class="val" id="tGlassV">${c.glass || 0}%</span></div></div>
    <div class="set-row col-m"><div class="lbl"><b>Размытие панелей</b><small>Чем выше значение, тем сильнее размыт фон под панелями</small></div><div class="cf-wrap" style="width:auto;flex:1;max-width:340px"><input type="range" class="pr" id="tBlur" min="0" max="40" step="2" value="${c.glassBlur ?? 30}" style="--p:${(c.glassBlur ?? 30) / 40 * 100}%"><span class="val" id="tBlurV">${c.glassBlur ?? 30} px</span></div></div>` : ''}
    ${row('Случайный стиль', 'Случайная тема, цвета, шрифт и анимации', `<div class="set-btns"><button class="btn" data-act="surprise"><span class="dice">🎲</span>Случайно</button><button class="btn" data-act="resetlook">Сбросить</button></div>`, 'col-m')}
  </div></section>
  <section class="set-group" data-settings-category="appearance"><h2>Цвет и шрифт</h2><div class="set-card">
    ${row('Цвета от обложки', 'Интерфейс перекрашивается под каждый трек', sw('dynColors', c.dynColors))}
    ${row('Акцентный цвет', c.dynColors ? 'Работает, когда «цвета от обложки» выключены' : 'Фирменные цвета интерфейса', `<div class="swatches">${Object.entries(PALETTES).map(([k, p]) => `<button class="swatch${!c.dynColors && c.accent === k ? ' on' : ''}" data-accent="${k}" title="${k}" aria-label="${k}" aria-pressed="${!c.dynColors && c.accent === k}" style="--swatch-bg:linear-gradient(135deg,${p[0]},${p[1]} 60%,${p[2]})"></button>`).join('')}<button class="swatch custom-swatch${!c.dynColors && c.accent === 'custom' ? ' on' : ''}" data-custom-accent title="Свой цвет" aria-label="Свой цвет" aria-pressed="${!c.dynColors && c.accent === 'custom'}">+</button></div><button class="btn custom-open" data-custom-accent>Свой цвет · редактор</button>`, 'col-m accent-picker-row')}
    <div class="set-row col"><div class="lbl"><b>Шрифт</b><small>Меняет весь интерфейс: заголовки, меню, треки. Шрифты встроены — выглядят одинаково на ПК и телефоне</small></div><div class="fonts">${Object.entries(FONTS).map(([k, f]) => `<button class="font-tile${c.font === k ? ' on' : ''}" data-font-pick="${k}"><b style='font-family:${f.h ? famCSS(f.h) + ',' : ''}${SYS.replace(/"/g, "&quot;")}'>${f.pv || 'Аа'}</b><small>${f.name}</small></button>`).join('')}</div></div>
    ${row('Шрифт на весь текст', 'Выбранный шрифт везде, а не только в заголовках. Выключите, если декоративный шрифт плохо читается в списках', sw('fontAll', c.fontAll !== false))}
    ${row('Обложка в плеере', 'Как выглядит трек справа и в режиме «Визуализатор»', seg('cover', c.cover, [['vinyl', 'Винил'], ['cd', 'CD'], ['square', 'Обложка']]), 'col-m')}
    ${row('Стиль «Визуализатора»', 'Вид анимации во время прослушивания. Кнопка ✦ в визуализаторе переключает стиль.', seg('viz', c.viz, VIZ_STYLES), 'col col-m')}
  </div></section>
  <section class="set-group" data-settings-category="appearance"><h2>Обои</h2><div class="set-card">
    ${row('Свой фон', w.on ? (w.type === 'video' ? 'Выбрано видео' : 'Выбрано изображение') : 'Выберите изображение или видео с устройства', `<div class="set-btns"><button class="btn" data-act="wallimg">🖼 Картинка</button><button class="btn" data-act="wallvid">🎬 Видео</button>${w.on ? '<button class="btn danger" data-act="walloff">Убрать</button>' : ''}</div>`, 'col-m')}
    ${w.on ? `<div class="set-row col-m"><div class="lbl"><b>Затемнение</b><small>Чтобы текст читался на ярких обоях</small></div><div class="cf-wrap" style="width:auto;flex:1;max-width:340px"><input type="range" class="pr" id="wallDim" min="0" max="90" step="5" value="${w.dim ?? 45}" style="--p:${(w.dim ?? 45) / 90 * 100}%"><span class="val" id="wallDimV">${w.dim ?? 45}%</span></div></div>
    <div class="set-row col-m"><div class="lbl"><b>Прозрачность панелей</b><small>Насколько обои видны сквозь меню, список и плеер</small></div><div class="cf-wrap" style="width:auto;flex:1;max-width:340px"><input type="range" class="pr" id="wallGlass" min="0" max="90" step="5" value="${w.glass ?? 60}" style="--p:${(w.glass ?? 60) / 90 * 100}%"><span class="val" id="wallGlassV">${w.glass ?? 60}%</span></div></div>
    ${w.type==='video' ? row('Видеообои в фоне', 'Ограничение частоты отрисовки; декодирование видео продолжается. Система может ограничить работу свёрнутого приложения; увеличивает расход батареи.', `<div class="seg">${[[0,'Пауза'],[5,'5 FPS'],[15,'15 FPS']].map(([v,label])=>`<button data-wall-fps="${v}" class="${(w.backgroundFps ?? 5)===v?'on':''}">${label}</button>`).join('')}</div>`, 'col-m') : ''}
    ${row('Размытие', 'Размывает изображение на фоне', `<div class="switch${w.blur ? ' on' : ''}" data-wset="blur"></div>`)}
    ${row('Эффекты темы поверх', 'Показывать эффекты выбранной темы поверх обоев', `<div class="switch${w.scene !== false ? ' on' : ''}" data-wset="scene"></div>`)}` : ''}
  </div></section>
  <section class="set-group" data-settings-category="appearance"><h2>${iconLabel('Иконки интерфейса','Interface icons','Іконки інтерфейсу')}</h2><div class="set-card"><div class="set-row col"><div class="ui-icon-picks">${window.SereinIcons?.choices(c.iconStyle || 'classic', c.lang || window.I18N?.lang) || ''}</div></div></div></section>
  ${!window.PulseNative && (!isMobile() || window.PulseDesktop) ? `<section class="set-group" data-settings-category="appearance"><h2>${iconLabel('Логотип внутри приложения','In-app logo','Логотип усередині застосунку')}</h2><div class="set-card"><div class="set-row col"><div class="lbl"><b>${iconLabel('Значок рядом с Serein','Icon next to Serein','Значок поруч із Serein')}</b><small>${iconLabel('Меняется только логотип внутри приложения. Иконка ярлыка и панели задач остаётся прежней.','Changes only the in-app logo. Your launcher and taskbar icon stay unchanged.','Змінює лише логотип у застосунку. Значок ярлика й панелі завдань не змінюється.')}</small></div><div class="ico-pick" role="group" aria-label="${iconLabel('Логотип внутри приложения','In-app logo','Логотип усередині застосунку')}">${[['default',iconLabel('Стандартный','Default','Стандартний')],...BRAND_ICONS].map(([id,n])=>`<button type="button" class="ico-opt${(c.brandIcon||'default')===id?' on':''}" data-brand-icon="${id}" aria-pressed="${(c.brandIcon||'default')===id}"><img src="icons/prev_${id==='default'?'pulse':id}.png" alt="" loading="lazy"><span>${n}</span></button>`).join('')}</div></div></div></section>` : ''}
  ${ICON_API() ? `<section class="set-group" data-settings-category="appearance"><h2>Иконка приложения</h2><div class="set-card">
    <div class="set-row col-m"><div class="lbl"><b>Иконка на рабочем столе</b><small>${window.PulseNative ? 'Лаунчеру может понадобиться несколько секунд, чтобы её обновить. На некоторых телефонах ярлык нужно будет заново добавить на рабочий стол' : 'Меняется иконка окна и панели задач. На рабочем столе будет создан ярлык Serein с выбранной иконкой. Встроенная иконка Serein.exe остаётся стандартной'}</small></div>
    <div class="ico-pick">${[...HOLIDAY_ICONS,...APP_ICONS].map(([id, n]) => `<button class="ico-opt${curIcon() === id ? ' on' : ''}" data-icon="${id}"><img src="icons/prev_${id}.png" alt=""><span>${n}</span></button>`).join('')}</div></div>
  </div></section>` : ''}
  <section class="set-group" data-settings-category="appearance"><h2>Анимации</h2><div class="set-card">
    ${window.PulseDesktop?.getStartup ? row(iconLabel('Запускать вместе с Windows','Start with Windows','Запускати разом із Windows'), '', `<button class="switch${startupState ? ' on' : ''}" data-startup role="switch" aria-checked="${!!startupState}" aria-label="${iconLabel('Запускать вместе с Windows','Start with Windows','Запускати разом із Windows')}" ${startupState===null?'disabled':''}></button>`) : ''}
    ${window.PulseDesktop?.tray ? row('Сворачивать в трей', 'Крестик прячет Serein в трей возле часов — музыка играет дальше. Выйти: правой кнопкой по значку → «Выйти»', sw('tray', !!c.tray)) : ''}
    ${window.PulseDesktop ? row('Анимация при закрытии', 'Музыка плавно затихает, а окно гаснет, как экран старого телевизора', sw('exitAnim', c.exitAnim !== false)) : ''}
    ${row('Серверный маршрут YouTube', 'Поиск и аудио через сервер Serein. Может помочь, если YouTube недоступен напрямую. Не гарантирует доступ ко всем трекам', sw('ytRelay', !!c.ytRelay))}
    ${row('Заставка при запуске', 'Анимация с логотипом Serein, пока приложение загружается. Нажмите на неё, чтобы пропустить', sw('splash', c.splash !== false))}
    ${c.splash !== false ? (() => { let cur = 'pulse'; try { cur = localStorage.getItem('pulse.splashStyle') || 'pulse'; } catch {} return `<div class="set-row col"><div class="lbl"><b>Стиль заставки</b><small>Нажмите на вариант, чтобы выбрать его и сразу посмотреть</small></div><div class="spl-picks">${SPLASHES.map(([k, n, d]) => `<button class="spl-pick spl-pick-${k}${cur === k ? ' on' : ''}" data-spl-pick="${k}"><i></i><b>${n}</b><small>${d}</small></button>`).join('')}</div></div>`; })() : ''}
    ${c.splash !== false ? row('Звук заставки', 'Звук при запуске доступен для заставок со звуком. «Комета» беззвучна.', sw('splSound', c.splSound !== false)) : ''}
    ${row('Переходы между экранами', '', seg('anim', c.anim, [['rise', 'Подъём'], ['zoom', 'Зум'], ['slide', 'Сдвиг'], ['flip', '3D'], ['blur', 'Размытие'], ['glitch', 'Глитч'], ['none', 'Без']]), 'col')}
    ${row('Каскад', 'Последовательное появление карточек', sw('stagger', c.stagger))}
    ${row('Пульс в такт', 'Пульсация элементов при воспроизведении. Для недоступного анализатору аудио используется декоративный ритм.', sw('beat', c.beat))}
    ${row('Пружинистые кнопки', 'Нажатия с отскоком', sw('springy', c.springy))}
    ${row('Волна от касания', 'Круги расходятся от пальца или курсора', sw('ripple', c.ripple))}
    ${LITE.matches ? '' : row('3D-наклон карточек', 'Карточки поворачиваются за курсором и бликуют', sw('tilt', c.tilt)) + row('Свечение за курсором', 'Мягкий цветной свет следует за мышкой', sw('glow', c.glow))}
    ${row('Эффекты', LITE.matches ? '«Максимальная плавность» сокращает фоновые эффекты и нагрузку на устройство' : '«Экономно» уменьшает количество эффектов. «Минимум» дополнительно отключает фоновые анимации и тени.', seg('effects', LITE.matches ? (c.effects === 'min' ? 'min' : 'lite') : c.effects || 'auto', LITE.matches ? [['lite', 'Обычно'], ['min', 'Максимальная плавность']] : [['auto', 'Красиво'], ['lite', 'Экономно'], ['min', 'Минимум']]), 'col-m')}
  </div></section>
  ${document.body.classList.contains('desktop') ? `<section class="set-group" data-settings-category="integrations"><h2>Discord</h2><p class="set-sub">Кнопка «Перейти в Serein» видна друзьям. Свои кнопки Discord не показывает.</p><div class="set-card">
    ${row('Статус «Слушает…»', c.discord ? (discordAppId() ? 'Друзья в Discord видят, что вы слушаете (Discord должен быть запущен)' : 'Нужен Application ID — нажмите «Как настроить»') : 'Показывает трек в вашем профиле Discord', sw('discord', !!c.discord).replace('data-set=', 'data-dset='))}
    ${c.discord && !window.PULSE_DISCORD_APP_ID ? row('Application ID', 'Создайте приложение «Serein» на discord.com/developers и вставьте сюда его ID', `<div class="set-btns"><input class="inp dc-in" id="dcId" placeholder="123456789012345678" value="${esc(c.discordId || '')}" inputmode="numeric"><button class="btn" data-act="discordhelp">Как настроить</button></div>`, 'col-m') : ''}
  </div></section>` : ''}
  ${window.PulseDesktop ? `<section class="set-group" data-settings-category="integrations"><h2>Виджеты</h2><div class="set-card">${row('Поверх остальных окон','Переключайте полоску и карточку кнопкой в мини-плеере','<div class="set-btns"><button class="btn" data-act="widgetstrip">Полоска</button><button class="btn" data-act="widgetcard">Карточка</button></div>')}</div></section>` : ''}
  <section class="set-group" data-settings-category="general"><h2>Итоги</h2><div class="set-card">
    ${row('Ваша статистика', 'Минуты, топ треков и артистов, время прослушивания и карточки для сторис', '<button class="btn" data-act="stats">📊 Открыть</button>')}
  </div></section>
  <section class="set-group" data-settings-category="library"><h2>Медиатека</h2><div class="set-card">
    ${row(`${trk(libN)} · ${S.playlists.length} плейлистов`, `${locN} своих файлов, ${libN - locN} с YouTube. Экспорт сохраняет треки с YouTube, плейлисты, «Любимое» и статистику в файл`, '')}
    <div class="set-row"><div class="set-btns"><button class="btn" data-act="export">Экспорт</button><button class="btn" data-act="import">Импорт</button><button class="btn danger" data-act="clearall">Очистить всё</button></div></div>
  </div></section>
  <section class="set-group" data-settings-category="account"><h2>Синхронизация</h2><div class="set-card">
    ${row('Перенос между телефоном и ПК', 'Без регистрации и аккаунтов. Нажмите «Отправить» — Serein покажет одноразовый код. Введите его на другом устройстве в «Получить». Переносятся треки с YouTube, плейлисты, «Любимое» и статистика; данные объединяются и шифруются', '')}
    <div class="set-row"><div class="set-btns"><button class="btn pri" data-act="syncsend">Отправить</button><button class="btn" data-act="syncget">Получить</button></div></div>
  </div></section>
  <section class="set-group" data-settings-category="general"><h2>О приложении</h2><div class="set-card">
    ${row(`Serein ${VERSION}`, `${window.PulseNative ? 'Android' : document.body.classList.contains('desktop') ? 'Windows' : 'Браузер'} · свои треки + YouTube · сделано с ❤`, '')}
    ${row('Обновления', `<span id="updState">${updStateText()}</span>`, `<button class="btn" data-act="updcheck">Проверить</button>`)}
    ${isMobile() ? '' : `<div class="set-row"><div class="keys"><kbd>Пробел</kbd><span>Play / Pause</span><kbd>← →</kbd><span>Перемотка ±5 сек</span><kbd>Shift + ← →</kbd><span>Предыдущий / следующий</span><kbd>↑ ↓</kbd><span>Громкость</span><kbd>L</kbd><span>В любимое</span><kbd>S / R</kbd><span>Перемешать / повтор</span><kbd>F</kbd><span>Визуализатор</span><kbd>F11</kbd><span>Во весь экран</span><kbd>V</kbd><span>Видео</span><kbd>Ctrl + K</kbd><span>Поиск</span></div></div>`}
  </div></section></div></div>`;
}
// «Алая луна»: a field of red spider lilies (higanbana) along the bottom; every flower sways on its own
function hbField(lite) {
  const narrow = innerWidth < innerHeight * 1.1, VW = narrow ? 520 : 1000, VH = 260, rnd = (a, b) => a + Math.random() * (b - a);
  // one flower, head at (0,-100): six petals curling back + long stamens with pollen tips
  let pet = '', fil = '', dots = '';
  for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * .62, c = Math.cos(a), si = Math.sin(a), l = 15; pet += `M0,-100q${(c * l * .9 - si * 6).toFixed(1)},${(si * l * .9 + c * 6).toFixed(1)} ${(c * l).toFixed(1)},${(si * l + 5).toFixed(1)}q${(c * 4 + si * 4).toFixed(1)},${(5).toFixed(1)} ${(c * 1).toFixed(1)},${(8).toFixed(1)}`; }
  for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * .36, c = Math.cos(a), si = Math.sin(a), l = 34 + (i % 2) * 6, ex = c * l * 1.15, ey = si * l - 6; fil += `M0,-102q${(c * l * .5).toFixed(1)},${(si * l * .75 - 8).toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}`; dots += `<circle cx="${ex.toFixed(1)}" cy="${(ey - 100).toFixed(1)}" r="1.8"/>`; }
  // presentation attributes, not CSS classes: page CSS does not reach inside <use> copies
  const sym = `<g id="hbF" fill="none" stroke-linecap="round" stroke-linejoin="round"><path d="M0,0C3,-35 -4,-65 0,-100" stroke="#3a0a10" stroke-width="3"/><circle cx="0" cy="-100" r="30" fill="url(#hbG)"/><path d="${fil}" stroke="#ff4a5c" stroke-width="1.3"/><path d="${pet}" stroke="#ff2a44" stroke-width="3.6"/><g fill="#ffb8a8">${dots}</g></g>`;
  const N = lite ? (narrow ? 14 : 24) : (narrow ? 22 : 40), fl = [];
  for (let i = 0; i < N; i++) { const z = Math.pow(Math.random(), .7), x = rnd(-20, VW + 20); fl.push({ x, z }); }
  fl.sort((a, b) => a.z - b.z);
  const gs = fl.map(f => { const sc = .45 + f.z * .75, y = VH - 8 - (1 - f.z) * 70; return `<g transform="translate(${f.x.toFixed(0)} ${y.toFixed(0)}) scale(${sc.toFixed(2)})" opacity="${(.45 + f.z * .55).toFixed(2)}"><g class="hb" style="animation-duration:${rnd(4, 7).toFixed(1)}s;animation-delay:-${rnd(0, 7).toFixed(1)}s"><use href="#hbF"/></g></g>`; }).join('');
  return `<svg class="cm-field" viewBox="0 0 ${VW} ${VH}" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><defs><radialGradient id="hbG"><stop offset="0" stop-color="#ff2a48" stop-opacity=".55"/><stop offset="1" stop-color="#ff2a48" stop-opacity="0"/></radialGradient>${sym}</defs>${gs}</svg>`;
}
let sceneFor = null;
function buildScene() {
  const th = S.cfg.theme, lite = isLite(), key = th + lite + isMin(); if (sceneFor === key) return; sceneFor = key;
  if(isMin()) { $('#scene').replaceChildren();$('#sceneTop').replaceChildren();return; }
  const r = (a, b) => a + Math.random() * (b - a), n = k => Math.max(1, Math.round(lite ? k * .38 : k));
  let h = '', top = '';
  if (th === 'christmas') { h = '<i class="christmas-street"></i>'; for (let i = 0; i < n(28); i++) { const z = r(2, 4); top += `<i class="snow" style="left:${r(0,100)}%;width:${z}px;height:${z}px;opacity:${r(.3,.7)};--dx:${r(-35,35)}px;animation-duration:${r(14,26)}s;animation-delay:-${r(0,26)}s"></i>`; } }
  else if (th === 'midnight') for (let i = 0; i < n(60); i++) h += `<i class="star" style="left:${r(0, 100)}%;top:${r(0, 100)}%;opacity:${r(.2, .8).toFixed(2)};animation-duration:${r(2, 6).toFixed(1)}s;animation-delay:-${r(0, 6).toFixed(1)}s"></i>`;
  else if (th === 'synth') h = '<i class="sun"></i><i class="horizon"></i><i class="floor"></i>';
  else if (th === 'ocean') { for (let i = 0; i < n(18); i++) { const z = r(6, 22); h += `<i class="bub" style="left:${r(0, 100)}%;width:${z}px;height:${z}px;--dx:${r(-60, 60)}px;animation-duration:${r(10, 24).toFixed(1)}s;animation-delay:-${r(0, 24).toFixed(1)}s"></i>`; } top = h; h = ''; }
  else if (th === 'matrix') { const ch = 'アカサタナハマヤラワ0123456789ｦｱｳｴｵｶｷｹｺｻｼｽｾｿﾀﾂﾃﾅﾆﾇﾈﾊﾋﾎﾏﾐﾑﾒﾓﾔﾕﾗﾘﾜ'; for (let i = 0; i < n(26); i++) { let t = ''; for (let k = 0; k < 28; k++) t += ch[Math.floor(Math.random() * ch.length)]; h += `<i class="rain" style="left:${(i / n(26) * 100 + r(-1, 1)).toFixed(1)}%;font-size:${r(12, 20).toFixed(0)}px;animation-duration:${r(6, 16).toFixed(1)}s;animation-delay:-${r(0, 16).toFixed(1)}s">${t}</i>`; } h += '<i class="scan"></i>'; }
  else if (th === 'sakura') for (let i = 0; i < n(22); i++) { const z = r(.6, 1.4); h += `<i class="petal" style="left:${r(-5, 100)}%;transform:scale(${z.toFixed(2)});animation-duration:${r(9, 20).toFixed(1)}s;animation-delay:-${r(0, 20).toFixed(1)}s;scale:${z.toFixed(2)}"></i>`; }
  if (th === 'sakura') { top = h; h = ''; }
  else if (th === 'sunset') { h = '<i class="sky"></i><i class="bigsun"></i>'; for (let i = 0; i < n(6); i++) h += `<i class="cloud" style="top:${r(5, 55)}%;width:${r(160, 420)}px;animation-duration:${r(60, 140)}s;animation-delay:-${r(0, 140)}s${lite ? ';background:radial-gradient(ellipse,rgba(255,190,170,.2),transparent 70%)' : ''}"></i>`; }
  else if (th === 'nebula') { const cs = ['#ff4fd8', '#7c5cff', '#3dd6ff', '#ff7a3d']; for (let i = 0; i < (lite ? 3 : 4); i++) h += `<i class="neb" style="left:${r(-10, 70)}%;top:${r(-10, 60)}%;width:${r(30, 55)}vw;height:${r(30, 50)}vh;background:radial-gradient(circle,${cs[i]}aa,transparent 65%);animation-delay:-${r(0, 40)}s"></i>`; for (let i = 0; i < n(80); i++) h += `<i class="star" style="left:${r(0, 100)}%;top:${r(0, 100)}%;opacity:${r(.2, .9).toFixed(2)};animation-duration:${r(2, 6).toFixed(1)}s;animation-delay:-${r(0, 6).toFixed(1)}s"></i>`; h += `<i class="shoot" style="top:8%"></i><i class="shoot" style="top:30%;animation-delay:-4.5s;animation-duration:13s"></i>`; }
  else if (th === 'borealis') { const cs = ['#3dffb0', '#3dd6ff', '#b84dff']; for (let i = 0; i < 3; i++) h += `<i class="ribbon" style="top:${-8 + i * 14}vh;background:linear-gradient(transparent,${cs[i]} 50%,transparent);animation-duration:${9 + i * 4}s;animation-delay:-${i * 3}s"></i>`; for (let i = 0; i < n(40); i++) h += `<i class="star" style="left:${r(0, 100)}%;top:${r(40, 100)}%;opacity:${r(.2, .7).toFixed(2)};animation-duration:${r(2, 6).toFixed(1)}s"></i>`; }
  else if (th === 'cyber') h = '<i class="cy-grid"></i><i class="cy-stripe"></i><i class="cy-bar"></i>';
  else if (th === 'lofi') { const cs = ['#ffb86b', '#ff7a90', '#c49bff', '#ffd27a']; for (let i = 0; i < n(10); i++) { const z = r(60, 180); h += `<i class="bokeh" style="left:${r(0, 95)}%;top:${r(10, 95)}%;width:${z}px;height:${z}px;background:${lite ? `radial-gradient(circle,${cs[i % 4]} 0,${cs[i % 4]}55 40%,transparent 70%)` : cs[i % 4]};animation-duration:${r(5, 12).toFixed(1)}s"></i>`; } for (let i = 0; i < n(40); i++) top += `<i class="drop" style="left:${r(0, 100)}%;animation-duration:${r(.6, 1.3).toFixed(2)}s;animation-delay:-${r(0, 2).toFixed(2)}s;opacity:${r(.3, .8).toFixed(2)}"></i>`; }
  else if (th === 'arctic') { h = '<i class="frost"></i>'; for (let i = 0; i < n(50); i++) { const z = r(2, 6); top += `<i class="snow" style="left:${r(0, 100)}%;width:${z}px;height:${z}px;opacity:${r(.4, .95).toFixed(2)};--dx:${r(-50, 50)}px;animation-duration:${r(8, 20).toFixed(1)}s;animation-delay:-${r(0, 20).toFixed(1)}s"></i>`; } }
  else if (th === 'fire') { h = '<i class="heat"></i>'; for (let i = 0; i < n(36); i++) top += `<i class="ember" style="left:${r(0, 100)}%;--dx:${r(-80, 80)}px;animation-duration:${r(4, 10).toFixed(1)}s;animation-delay:-${r(0, 10).toFixed(1)}s;scale:${r(.5, 1.5).toFixed(2)}"></i>`; }
  else if (th === 'crimson') { h = `<i class="cm-glow"></i><i class="cm-moon"><b></b></i><i class="cm-fog"></i><i class="cm-fog b"></i>${hbField(lite)}`; for (let i = 0; i < n(26); i++) top += `<i class="cm-spark" style="left:${r(0, 100)}%;--dx:${r(-70, 70).toFixed(0)}px;animation-duration:${r(7, 15).toFixed(1)}s;animation-delay:-${r(0, 15).toFixed(1)}s;scale:${r(.5, 1.4).toFixed(2)}"></i>`; }
  else if (th === 'mono') h = '<i class="ring-o"></i><i class="ring-o b"></i>';
  $('#scene').innerHTML = h; $('#sceneTop').innerHTML = top;
}
// Windows: tray + taskbar buttons get their labels in the current language
function trayApply() {
  if (!window.PulseDesktop?.tray) return;
  const T = s => (window.I18N ? I18N.tr(s) : s);
  try { PulseDesktop.tray(!!S.cfg.tray, { prev: T('Предыдущий'), next: T('Следующий'), play: T('Играть'), pause: T('Пауза'), show: T('Открыть Serein'), quit: T('Выйти'), told: T('Serein продолжает играть в трее. Чтобы выйти, нажмите на значок правой кнопкой') }); } catch {}
}
function applyLook() {
  const c = S.cfg, b = document.body;
  if (window.I18N) I18N.set(c.lang || I18N.lang);
  trayApply(); paintGlass(); paintBrandIcon(); window.SereinIcons?.apply(c.iconStyle || 'classic', ICON);
  try { window.PulseNative?.setEffects?.(c.effects || 'auto'); } catch {}
  b.classList.toggle('fx-lite', c.effects === 'lite' || c.effects === 'min'); b.classList.toggle('fx-min', c.effects === 'min');
  if (OLDFONT[c.font]) c.font = OLDFONT[c.font];
  if (!FONTS[c.font]) c.font = 'default';
  if (!THEMES[c.theme]) c.theme = 'midnight';
  b.dataset.theme = c.theme; b.dataset.anim = c.anim; b.dataset.font = c.font;
  const F = FONTS[c.font];
  const fb = c.fontAll !== false && F.h ? F.h : F.b; b.classList.toggle('font-all', c.fontAll !== false && !!F.h && F.h !== F.b);
  b.style.setProperty('--font', fb ? `${famCSS(fb)},${SYS}` : SYS); b.style.setProperty('--hfont', F.h ? `${famCSS(F.h)},${SYS}` : SYS);
  b.classList.toggle('stagger', !!c.stagger); b.classList.toggle('springy', !!c.springy); b.classList.toggle('beat', !!c.beat && !isMin());
  b.classList.toggle('tilt', !!c.tilt && !LITE.matches); b.classList.toggle('glow', !!c.glow && !LITE.matches);
  ['vinyl', 'square', 'cd'].forEach(k => b.classList.toggle('cover-' + k, c.cover === k));
  vibe.geo=null;buildScene();
  const t = S.tracks.get(S.cur);
  if (!S.cfg.dynColors || !t) setColors(activePalette()); else { lastColorFor = t.id; extractColors(t); }
}
function setSleep(v) {
  if (!v || v === '0') S.sleep = null;
  else if (v === 'end') S.sleep = { end: true };
  else S.sleep = { min: +v, at: Date.now() + v * 60000 };
  toast(S.sleep ? (S.sleep.end ? '🌙 Остановка после этого трека' : `🌙 Остановка через ${v} мин`) : 'Таймер сна выключен');
  paintSleep();
}
function paintSleep() { if (S.view.name === 'settings') render(true); }
setInterval(() => { const el = $('#sleepLeft'); if (el && S.sleep && S.sleep.at) el.innerHTML = '<span class="sleep-dot"></span>' + sleepLeft(); }, 15000);
let keepFocus = null;
// typing in search / filter: only the results are rebuilt (the input itself stays untouched, so no letters are lost)
let partT;
function refreshSearchBody() {
  const el = main.querySelector('#sBody'), online = el?.querySelector('#ytRes');
  if (!el || !online) return false;
  // The existing online results remain mounted, so don't serialize or parse
  // their potentially long list again just to refresh local matches.
  const tmp = document.createElement('div'); tmp.innerHTML = viewSearch({skipOnline:true});
  const nb = tmp.querySelector('#sBody'), placeholder = nb?.querySelector('#ytRes');
  if (!placeholder) return false;
  // Keep the online container connected throughout local-result updates.
  for (const child of [...el.children]) if (child !== online) child.remove();
  while (nb.firstElementChild && nb.firstElementChild !== placeholder) el.insertBefore(nb.firstElementChild, online);
  placeholder.remove(); el.append(...nb.childNodes);
  mountTrackRows(); highlight();
  return true;
}
function renderPart() {
  clearTimeout(partT);
  partT = setTimeout(() => {
    if (S.view.name === 'search') { if (!refreshSearchBody()) render(true); return; }
    const el = main.querySelector('#lvList'); if (!el) return render(true);
    const tmp = document.createElement('div'); tmp.innerHTML = viewHTML(); const nb = tmp.querySelector('#lvList'); if (!nb) return;
    el.replaceWith(nb); mountTrackRows(); highlight();
  }, isMobile() ? 160 : 70);
}
function viewHTML() {
  const v = S.view; let html;
  if (v.name === 'home') html = viewHome();
  else if (v.name === 'library') { const ids = sortedTracks().filter(t => !isOffline() || offlineOK(t.id)).map(t => t.id); const loc = ids.filter(id => S.tracks.get(id).kind === 'local').length; html = listView({ eyebrow: 'Медиатека', title: 'Вся музыка', sub: `${trk(ids.length)} · ${loc} файлов · ${ids.length - loc} с YouTube`, cover: `<div class="pl-cov" style="background:${gradFor('library')};grid-template-columns:1fr;display:grid;place-items:center"><svg viewBox="0 0 24 24" style="width:40%;height:40%"><path d="M4 4h3v16H4zM10 4h3v16h-3zM15.5 4.6l2.9-.8 4.1 15.4-2.9.8z"/></svg></div>`, ids }); }
  else if (v.name === 'liked') { const ids = [...S.liked].filter(id => S.tracks.has(id) && (!isOffline() || offlineOK(id))); html = listView({ eyebrow: 'Плейлист', title: 'Любимое', sub: trk(ids.length), cover: plCoverHTML({ special: 'liked' }), ids, drag: true }); }
  else if (v.name === 'search') html = viewSearch();
  else if (v.name === 'downloads') html = viewDownloads();
  else if (v.name === 'playlists') html = viewPlaylists();
  else if (v.name === 'settings') html = viewSettings();
  else if (v.name === 'stats') html = viewStats();
  else if (v.name === 'history') html = viewListeningHistory();
  else if (v.name === 'playlist') {
    const p = S.playlists.find(p => p.id === v.id); if (!p) { S.view = { name: 'home' }; return viewHTML(); }
    if (!trackRows.lazy && warmPlaylistCovers.current !== p.id) { warmPlaylistCovers.current = p.id; warmPlaylistCovers(p.trackIds, p.id); }
    const ids = p.trackIds.filter(id => S.tracks.has(id) && (!isOffline() || offlineOK(id))); const dur = sumTrackDuration(ids.map(id=>S.tracks.get(id)));
    html = listView({ eyebrow: p.source ? 'Плейлист · из YouTube' : 'Плейлист', title: p.name, sub: `${trk(ids.length)}${dur ? ' · ' + fmt(dur) : ''} ${isOffline() ? ' · доступны только сохранённые треки' : coarsePointer.matches ? ' · потяните за ≡, чтобы изменить порядок' : ' · перетаскивайте треки, чтобы изменить порядок'}`, cover: plCoverHTML(p), ids, drag: true, plObj: p });
  }
  return html;
}
// Patch list refreshes around the existing filter. Detaching an input closes the
// Android IME even if focusing a replacement appears to restore the cursor.
function refreshListKeepingFilter(main, html) {
  const route = main.querySelector(':scope > .view.list-route');
  const toolbar = route?.querySelector(':scope > .toolbar'), input = toolbar?.querySelector(':scope > #filter');
  if (!route || !toolbar || !input) return false;
  const template = document.createElement('template'); template.innerHTML = html;
  const first = template.content.firstElementChild;
  const next = first?.matches('.view.list-route') ? first : null;
  const nextToolbar = next?.querySelector(':scope > .toolbar'), nextInput = nextToolbar?.querySelector(':scope > #filter');
  if (!next || !nextToolbar || !nextInput) return false;
  // Keep the complete ancestry of #filter connected, including during IME composition.
  const oldToolbarChildren = [...toolbar.childNodes].filter(n => n !== input);
  for (const n of [...nextToolbar.childNodes]) {
    if (n === nextInput) continue;
    if (n.compareDocumentPosition(nextInput) & Node.DOCUMENT_POSITION_FOLLOWING) toolbar.insertBefore(n, input);
    else toolbar.appendChild(n);
  }
  oldToolbarChildren.forEach(n => n.remove());
  const oldChildren = [...route.childNodes].filter(n => n !== toolbar);
  for (const n of [...next.childNodes]) {
    if (n === nextToolbar) continue;
    if (n.compareDocumentPosition(nextToolbar) & Node.DOCUMENT_POSITION_FOLLOWING) route.insertBefore(n, toolbar);
    else route.appendChild(n);
  }
  oldChildren.forEach(n => n.remove());
  return true;
}
function render(soft) {
  if (soft && settingsRangeDrag) { settingsRangeRefresh = true; return; }
  const v = S.view, main = $('#main'); cancelTabSwipe(); PulseNavigation.beforeRender(main); const st = main.scrollTop;
  // Background refreshes must not replace the search input. On Android a focused
  // input may remain active after the IME is dismissed; refocusing reopens it.
  if (soft && v.name === 'search' && main.querySelector('#sIn') && refreshSearchBody()) {
    const input = main.querySelector('#sIn');
    if (input.value !== (v.q || '')) input.value = v.q || '';
    const box = input.parentElement, clear = box.querySelector('.s-clr');
    if (v.q && !clear) input.insertAdjacentHTML('afterend', `<button class="s-clr" data-act="sclear" title="Очистить">×</button>`);
    else if (!v.q && clear) clear.remove();
    main.querySelectorAll('[data-search-source]').forEach(b => { const on = b.dataset.searchSource === searchSource(); b.classList.toggle('on', on); b.setAttribute('aria-pressed', String(on)); });
    paintSearchSource(); paintYT(); renderSidebar(); return;
  }
  const ae = document.activeElement; keepFocus = ae && (ae.id === 'filter' || ae.id === 'sIn' || (v.name === 'settings' && main.contains(ae) && ae.id && ae.matches('input:not([type=range]):not([type=color]),textarea'))) ? [ae.id, ae.selectionStart, ae.selectionEnd, ae.value] : null;
  trackRows.restore = soft ? {ids:S.ctxView,start:Number(main.querySelector('.tl .tr')?.dataset.i)||0} : null;
  const html = viewHTML(); trackRows.restore = null; if (html == null) return;
  const preserveListFilter = soft && main.dataset.page === v.name && refreshListKeepingFilter(main, html);
  main.dataset.page = v.name;
  // Background refreshes must not replace an unchanged settings tree during a touch fling.
  if (soft && v.name === 'settings' && main._settingsHTML === html && main.querySelector('.settings-nav')) { renderSidebar(); return; }
  main._settingsHTML = v.name === 'settings' ? html : null;
  // Measure the fixed navigation before replacing the much larger content tree.
  $$('.nav button').forEach(b => { const on = b.dataset.view === v.name || (b.dataset.view === 'playlists' && isMobile() && (v.name === 'playlist' || v.name === 'liked' || v.name === 'downloads')); if (on && !b.classList.contains('active') && !isMobile()) { b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop'); } b.classList.toggle('active', on); });
  paintNavBlob();
  // Keep loaded artist image nodes across stats refreshes: no decode/fade restart.
  if (v.name === 'stats' && main.querySelector('.stats-v')) {
    const previous = new Map([...main.querySelectorAll('[data-artist-photo]')].map(el => [artistKey(el.dataset.artistPhoto), el]));
    const template = document.createElement('template'); template.innerHTML = html;
    const counters=[...main.querySelectorAll('[data-count]')];
    template.content.querySelectorAll('[data-count]').forEach((el,i)=>{const old=counters[i];if(old){old.dataset.count=el.dataset.count;el.replaceWith(old);}});
    template.content.querySelectorAll('[data-artist-photo]').forEach(el => { const old = previous.get(artistKey(el.dataset.artistPhoto)); if (old?.querySelector('img.ready')) el.replaceWith(old); });
    main.replaceChildren(template.content);
  } else if (!preserveListFilter) main.innerHTML = html;
  if (v.name === 'settings') { applySettingsCategory(); if(startupState===null && window.PulseDesktop?.getStartup) PulseDesktop.getStartup().then(value=>{startupState=value;if(S.view.name==='settings')render(true);}).catch(()=>{}); }
  window.SereinIcons?.mount(main);
  mountTrackRows();
  if (v.name === 'search') { paintSearchSource(); mountSearchCovers(main); } else clearSearchCoverObserver();
  mountStatsEffects(main, !!soft);
  if (initialUIReady && !soft && S.cfg.stagger && !isMobile()) { let i = 0; main.querySelectorAll('.hero,.stats .stat,.grid>.card,.tl .tr,.set-group,.ph,.toolbar,.searchbox').forEach(el => { if (i < 28) { el.classList.add('stg'); el.style.setProperty('--i', i++); } }); }
  if (soft) { main.firstElementChild?.classList.add('no-anim'); main.scrollTo({top:st,behavior:'instant'}); }
  if (keepFocus && !preserveListFilter) { const el = document.getElementById(keepFocus[0]); if (el) { el.value=keepFocus[3]; el.focus({preventScroll:true}); if (keepFocus[1] != null) try { el.setSelectionRange(keepFocus[1], keepFocus[2]); } catch {} } }
  if (v.name === 'search' && !soft && !keepFocus) {
    if (v.restored) { v.restored = false; const q = (v.q || '').trim(); if (q && !parseYT(q) && (S.yt.q !== q || searchNeedsRetry)) ytSearchSchedule(q); if (!isMobile() && !v.noFocus) setTimeout(() => { const i = $('#sIn'); if (i) { i.focus(); i.select(); } }, 50); }
    else if (!v.noFocus) { const input = $('#sIn'); setTimeout(() => { if (S.view === v && input?.isConnected && !document.body.classList.contains('sheet')) input.focus(); }, 50); }
  }
  renderSidebar();
  prepareTabPreviews();
}
let sidebarMobileDirty = false;
addEventListener('resize', () => { if (sidebarMobileDirty && !isMobile()) renderSidebar(); });
function renderSidebar() {
  // The desktop playlist rail is display:none on phones. Do not rebuild its covers on every mobile route.
  if (isMobile()) { sidebarMobileDirty = true; return; }
  sidebarMobileDirty = false;
  const list = $('#plList');
  const html = (dlOK() ? `<button class="pl-item${S.view.name === 'downloads' ? ' active' : ''}" data-pl="__dl">${dlCoverHTML()}<div><b>Скачанное</b><small>Без интернета · ${trk(dlIds().filter(id => S.tracks.get(id).dl).length)}</small></div></button>` : '') + [{ special: 'liked', id: '__liked', name: 'Любимое', trackIds: [...S.liked] }, ...S.playlists].filter(p=>!isOffline() || p.trackIds.some(offlineOK)).map(p =>
    `<button class="pl-item${(S.view.name === 'playlist' && S.view.id === p.id) || (p.special && S.view.name === 'liked') ? ' active' : ''}" data-pl="${p.id}">${plCoverHTML(p)}<div><b>${esc(p.name)}</b><small>${p.special ? 'Плейлист' : 'Плейлист'} · ${trk(p.trackIds.filter(id => S.tracks.has(id)).length)}</small></div></button>`).join('');
  if (list._html !== html) { list.innerHTML = html; list._html = html; }
}
function updateRow(id) {
  const t = S.tracks.get(id); if (!t) return;
  $$(`.tr[data-id="${id}"]`).forEach(r => { r.querySelector('.t-title').textContent = t.title; r.querySelector('.t-sub').textContent = t.artist; r.querySelector('.t-dur').textContent = t.duration ? fmt(t.duration) : '—'; });
}
function highlight() {
  $$('.tr.cur').forEach(row=>{if(row.dataset.id!==S.cur)row.classList.remove('cur');});
  if(S.cur)document.querySelectorAll(`.tr[data-id="${CSS.escape(S.cur)}"]`).forEach(row=>row.classList.add('cur'));
}

/* ================= EVENTS ================= */
$('.nav').onclick = e => { const b = e.target.closest('button'); if (b) go2({ name: b.dataset.view }); };
$('#plList').onclick = e => { const b = e.target.closest('.pl-item'); if (!b) return; if (b.dataset.pl === '__dl') return go2({ name: 'downloads' }); b.dataset.pl === '__liked' ? go2({ name: 'liked' }) : go2({ name: 'playlist', id: b.dataset.pl }); };
$('#plList').oncontextmenu = e => { const b = e.target.closest('.pl-item'); if (!b || b.dataset.pl === '__liked' || b.dataset.pl === '__dl') return; e.preventDefault(); plMenu(S.playlists.find(p => p.id === b.dataset.pl), e.clientX, e.clientY); };
$('#btnNewPl').onclick = () => newPlaylist();
$('#btnAddLocal').onclick = () => openLocalModal(S.view.name === 'playlist' ? S.view.id : null);
initCompactSidebar();
$('#btnAddYT').onclick = () => openYTModal();
const main = $('#main');
// Interactive pager: adjacent route enters while the finger moves; at most one inert preview.
(function installTabSwipes(){
  const routes=['home','library','playlists','search'];
  let gesture=null,frame=0,settling=null,generation=0,blockClickUntil=0;
  let previewCache=new Map(),warmGeneration=0;
  const blocked=()=>document.querySelector('#modalBg.show,#immersive.show,#lyr.show,.fs-pop,.ctx.show,.qpanel.show')||document.body.classList.contains('sheet')||document.documentElement.matches('.splashing,.native-splash');
  const base=()=>['playlist','liked','downloads'].includes(S.view.name)?'playlists':S.view.name;
  const canAnimate=()=>S.cfg.anim!=='none'&&!reducedMotionQuery.matches;
  function clear(g){if(!g)return;clearTimeout(g.previewTimer);g.preview?.remove();if(g.view){g.view.style.transform=g.transform;g.view.style.willChange=g.willChange;}document.body.classList.remove('tab-swiping');}
  cancelTabSwipe=()=>{++generation;if(frame){cancelAnimationFrame(frame);frame=0;}if(settling){settling.animations.forEach(a=>a.cancel());clear(settling.g);settling=null;}clear(gesture);gesture=null;};
  function preview(g,n,direction){
    if(g.previewIndex===n)return;
    g.preview?.remove();g.preview=null;g.previewIndex=n;
    if(n<0||n>=routes.length)return;
    const cached=previewCache.get(n);
    if(cached){cached.style.cssText=`top:${main.scrollTop}px;width:${g.width}px;height:${main.clientHeight}px;transform:translate3d(${direction*g.width}px,0,0)`;main.append(cached);g.preview=cached;return;}
    // A cache miss uses the moving current page; no synchronous screen construction here.
  }
  function makePreview(n){
    // Prepare neighbouring screens before a gesture, never navigating or mounting observers.
    const previous={view:S.view,ctx:S.ctxView,pending:pendingRows,lazy:trackRows.lazy,restore:trackRows.restore};
    let html;
    try{buildingTabPreview=true;S.view={name:routes[n],noFocus:true};trackRows.lazy=true;trackRows.restore=null;html=viewHTML();}
    finally{buildingTabPreview=false;S.view=previous.view;S.ctxView=previous.ctx;pendingRows=previous.pending;trackRows.lazy=previous.lazy;trackRows.restore=previous.restore;}
    const layer=document.createElement('div');layer.className='tab-preview';layer.setAttribute('aria-hidden','true');layer.inert=true;
    layer.innerHTML=html||'';layer.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));
    layer.querySelectorAll('.view,.stg').forEach(el=>el.classList.add('route-managed'));
    return layer;
  }
  prepareTabPreviews=()=>{
    const token=++warmGeneration, route=S.view;previewCache.clear();
    if(!isMobile()||!routes.includes(base())||!canAnimate())return;
    const i=routes.indexOf(base()), next=[i-1,i+1].filter(n=>n>=0&&n<routes.length);
    const warm=()=>{if(token!==warmGeneration||S.view!==route||!next.length)return;if(gesture||settling||health?.busy()){setTimeout(warm,200);return;}const n=next.shift();previewCache.set(n,makePreview(n));if(next.length)setTimeout(warm,80);};
    setTimeout(warm,180);
  };
  function paint(){
    frame=0;const g=gesture;if(!g?.view||g.axis!=='x'||!g.animate)return;
    const direction=g.dx<0?1:-1,n=routes.indexOf(base())+direction,edge=n<0||n>=routes.length;
    g.offset=edge?Math.sign(g.dx)*48*(1-Math.exp(-Math.abs(g.dx)/160)):Math.max(-g.width,Math.min(g.width,g.dx));
    g.view.style.transform=`translate3d(${g.offset}px,0,0)`;
    if(g.preview && g.previewIndex===n)g.preview.style.transform=`translate3d(${g.offset+direction*g.width}px,0,0)`;
    if(g.previewIndex!==n){if(previewCache.has(n)){preview(g,n,direction);if(g.preview)g.preview.style.transform=`translate3d(${g.offset+direction*g.width}px,0,0)`;}else{g.preview?.remove();g.preview=null;g.previewIndex=n;}}
    health?.hold('interaction',180);
  }
  function finish(cancelled=false,e){
    const g=gesture;if(!g)return;
    const t=e?.changedTouches&&[...e.changedTouches].find(t=>t.identifier===g.id);if(t){g.dx=t.clientX-g.x;g.dy=t.clientY-g.y;}
    if(frame){cancelAnimationFrame(frame);frame=0;}paint();gesture=null;if(g.axis!=='x')return;
    blockClickUntil=performance.now()+400;
    const direction=g.dx<0?1:-1,n=routes.indexOf(base())+direction;
    const commit=!cancelled&&!blocked()&&!drag?.on&&S.view===g.route&&n>=0&&n<routes.length&&Math.abs(g.dx)>Math.abs(g.dy)*1.5&&
      (Math.abs(g.dx)>=Math.min(110,g.width*.25)||(Math.abs(g.dx)>=32&&performance.now()-g.lastTime<120&&g.velocity*Math.sign(g.dx)>.5));
    const navigate=()=>{if(S.view!==g.route||blocked())return;const mode=S.cfg.anim;S.cfg.anim='none';try{go2({name:routes[n],noFocus:true});}finally{S.cfg.anim=mode;}};
    if(!g.settle||!g.view?.isConnected){clear(g);if(commit)navigate();return;}
    const token=++generation,to=commit?-direction*g.width:0;
    const options={duration:commit?Math.max(100,Math.round(230*(1-Math.abs(g.offset)/g.width))):220,easing:'cubic-bezier(.22,1,.36,1)',fill:'both'};
    const animate=(el,from,to)=>el.animate([{transform:`translate3d(${from}px,0,0)`},{transform:`translate3d(${to}px,0,0)`}],options);
    const animations=[animate(g.view,g.offset,to)];if(g.preview)animations.push(animate(g.preview,g.offset+direction*g.width,to+direction*g.width));
    settling={g,animations};Promise.all(animations.map(a=>a.finished)).then(()=>{if(token!==generation)return;settling=null;animations.forEach(a=>a.cancel());clear(g);if(commit)navigate();},()=>{});
  }
  main.addEventListener('touchstart',e=>{
    cancelTabSwipe();if(!isMobile()||e.touches.length!==1||blocked()||!routes.includes(base()))return;
    const t=e.touches[0];if(t.clientX<24||t.clientX>innerWidth-24)return;
    if(e.target.closest('input,select,textarea,[contenteditable],.t-grip,[role="slider"],.seek,.seekbar,.vol'))return;
    for(let el=e.target;el&&el!==main;el=el.parentElement)if(el.scrollWidth>el.clientWidth+4&&/auto|scroll/.test(getComputedStyle(el).overflowX))return;
    gesture={id:t.identifier,x:t.clientX,y:t.clientY,dx:0,dy:0,offset:0,lastTime:performance.now(),velocity:0,route:S.view,axis:null,animate:canAnimate(),settle:canAnimate(),view:null,width:main.clientWidth,previewIndex:null};
  },{passive:true});
  main.addEventListener('touchmove',e=>{
    const g=gesture;if(!g)return;if(e.touches.length!==1||blocked()||drag?.on||S.view!==g.route){finish(true);return;}
    const t=[...e.touches].find(t=>t.identifier===g.id);if(!t){finish(true);return;}
    const dx=t.clientX-g.x,dy=t.clientY-g.y,now=performance.now(),x=Math.abs(dx),y=Math.abs(dy);
    g.velocity=(dx-g.dx)/Math.max(8,now-g.lastTime);g.lastTime=now;g.dx=dx;g.dy=dy;
    if(!g.axis&&Math.max(x,y)>5){if(y>x/1.35){cancelTabSwipe();return;}g.axis='x';PulseNavigation.cancel();g.view=main.firstElementChild;
      if(g.view){g.transform=g.view.style.transform;g.willChange=g.view.style.willChange;if(g.animate){g.view.classList.add('route-managed');g.view.style.willChange='transform';document.body.classList.add('tab-swiping');}}
    }
    if(g.axis==='x'){if(e.cancelable)e.preventDefault();if(!frame)frame=requestAnimationFrame(paint);}
  },{passive:false});
  main.addEventListener('touchend',e=>{if(gesture&&[...e.changedTouches].some(t=>t.identifier===gesture.id))finish(false,e);},{passive:true});
  main.addEventListener('touchcancel',()=>finish(true),{passive:true});
  main.addEventListener('click',e=>{if(performance.now()<blockClickUntil){e.preventDefault();e.stopImmediatePropagation();}},true);
  addEventListener('resize',cancelTabSwipe);document.addEventListener('visibilitychange',()=>{if(document.hidden)cancelTabSwipe();});
  reducedMotionQuery.addEventListener?.('change',cancelTabSwipe);
})();

main.addEventListener('click', e => {
  const act = e.target.closest('[data-act]');
  if (act && act.dataset.act === 'updcheck') { checkUpdate(true); return; }
  if (act) {
    const a = act.dataset.act;
    if (a === 'history') return go2({name:'history'});
    else if (a === 'resume') return togglePlay();
    else if (a === 'historymore') { S.view.limit = (S.view.limit || 50) + 50; return render(true); }
    else if (a === 'historyclear') return confirmModal('Очистить историю?', 'Удалится только история прослушивания на этом устройстве. Музыка, очередь и статистика останутся.', () => { listeningHistory = []; saveHistory(); render(true); }, 'Очистить');
    else if (a === 'historyplay') { const entry = listeningHistory[Number(act.dataset.entry)]; if (entry && S.tracks.has(entry.id)) return playList([entry.id], 0); return toast('Трек удалён из медиатеки'); }
    else if (a === 'local') openLocalModal(S.view.name === 'playlist' ? S.view.id : null);
    else if (a === 'yt') openYTModal();
    else if (a === 'ytfromsearch') openYTModal(S.view.q);
    else if (a === 'ytmore') runYTSearch(S.yt.q, true);
    else if (a === 'ytretry') runYTSearch(S.yt.q, !!(S.yt.items.length && S.yt.cont));
    else if (a === 'shclear') { SH.save([]); renderPart(); }
    else if (a === 'sclear') { S.view.q = ''; SH.setQ(''); ytSearchSchedule(''); render(true); setTimeout(() => $('#sIn')?.focus(), 30); }
    else if (a === 'playall') playList(sortedTracks().map(t => t.id), 0);
    else if (a === 'shuffleall') { const all = sortedTracks().map(t => t.id); S.shuffle = true; paintModes(); saveSettings(); const rc = new Set(S.recent.slice(0, 15)), fresh = all.map((x, i) => i).filter(i => !rc.has(all[i])); playList(all, fresh.length ? fresh[Math.floor(Math.random() * fresh.length)] : Math.floor(Math.random() * all.length), 'mix'); }
    else if (a === 'playview') playList(S.ctxView, 0);
    else if (a === 'dlview') dlViewAct(act);
    else if (a === 'dlstop') { const run = S.ctxView.filter(id => DL.on.has(id) || DL.q.includes(id)); dlCancel(run); toast('Загрузка отменена'); }
    else if (a === 'dlopen') go2({ name: 'downloads' });
    else if (a === 'dllog') { const txt = dlReport(); (async () => { try { await navigator.clipboard.writeText(txt); } catch { const t = Object.assign(document.createElement('textarea'), { value: txt }); document.body.append(t); t.select(); try { document.execCommand('copy'); } catch {} t.remove(); } toast('Отчёт скопирован'); })(); }
    else if (a === 'dlclear') confirmModal('Удалить все загрузки?', 'Скачанные треки останутся в медиатеке, но без интернета играть не будут.', () => dlRemove([...S.tracks.values()].filter(t => t.dl).map(t => t.id)));
    else if (a === 'shuffleview') { S.shuffle = true; paintModes(); saveSettings(); playList(S.ctxView, Math.floor(Math.random() * S.ctxView.length)); }
    else if (a === 'plmenu') { const r = act.getBoundingClientRect(); plMenu(S.playlists.find(p => p.id === S.view.id), r.left, r.bottom + 6); }
    else if (a === 'newpl') newPlaylist();
    else if(a==='audiohealth') {
      const report=health?.snapshot()||{};
      report.version=VERSION;report.playback={source:D().kind||'none',downloaded:!!S.tracks.get(S.cur)?.dl,surround:spMode(),smartMix:!!S.cfg.smartMix,crossfade:S.cfg.crossfade,context:actx?.state||'bypass',baseLatency:actx?.baseLatency,outputLatency:actx?.outputLatency};
      report.environment={android:!!window.PulseNative,viewport:[innerWidth,innerHeight],hidden:document.hidden,effects:S.cfg.effects};
      saveFile('Serein-audio-health.json','application/json',JSON.stringify(report,null,2));toast('Отчёт о звуке сохранён');
    }
    else if (a === 'export') exportLib();
    else if (a === 'import') importLib();
    else if (a.startsWith('cloud') && typeof Cloud !== 'undefined') Cloud.act(a);
    else if (a === 'syncsend') syncSend();
    else if (a === 'syncget') syncReceive();
    else if (a === 'settings') go2({ name: 'settings' });
    else if (a === 'stats') go2({ name: 'stats', p: 30 });
    else if (a === 'updmore') showUpdate();
    else if (a === 'updnow') { const c = act.closest('.upd-card'); c ? runUpdate(c) : showUpdate(true); }
    else if (a === 'upddismiss') { UPD.hidden = UPD.info?.ver; const b = act.closest('.upd-card'); if (b && !b.dataset.busy) { b.classList.add('out'); setTimeout(() => b.remove(), 300); } }
    else if (a === 'wrapped') openWrapped();
    else if (a === 'wallimg') pickWall('image');
    else if (a === 'wallvid') pickWall('video');
    else if (a === 'walloff') { S.cfg.wall = { ...(S.cfg.wall || {}), on: false }; saveCfg(); DB.del('kv', 'wallBlob'); applyWall(); render(true); toast('Обои убраны'); }
    else if (a === 'discordhelp') discordHelp();
    else if (a === 'surprise' || a === 'resetlook') {
      const pick = o => o[Math.floor(Math.random() * o.length)], th = pick(Object.keys(THEMES));
      Object.assign(S.cfg, a === 'resetlook' ? { theme: 'obsidian', accent: 'obsidian', dynColors: false, font: 'default', anim: 'rise', cover: 'vinyl', viz: 'ring', stagger: true, beat: true, springy: true, ripple: true, tilt: true, glow: false, glass: 0, glassBlur: 30 }
        : { theme: th, accent: pick(Object.keys(PALETTES)), dynColors: Math.random() < .3, font: pick(Object.keys(FONTS)), anim: pick(['rise', 'zoom', 'slide', 'flip', 'blur', 'glitch']), cover: pick(['vinyl', 'cd', 'square']), viz: pick(['ring', 'blob', 'bars']) });
      saveCfg(); applyLook(); render(); toast(a === 'resetlook' ? 'Настройки сброшены' : `🎲 ${THEMES[S.cfg.theme].name} · ${S.cfg.anim}`);
    }
    else if (a === 'widgetstrip') window.PulseDesktop?.mini('strip');
    else if (a === 'widgetcard') window.PulseDesktop?.mini('card');
    else if (a === 'clearall') confirmModal('Очистить медиатеку?', 'Удалятся все треки, плейлисты и лайки. Файлы на диске не затрагиваются. Отменить нельзя.', async () => { await deleteTracks([...S.tracks.keys()]); S.playlists = []; S.recent = []; savePlaylists(); saveKV('recent', []); render(); toast('Медиатека очищена'); }, 'Очистить');
    return;
  }
  const row = e.target.closest('.tr');
  if (row) {
    const id = row.dataset.id;
    if (e.target.closest('[data-like]')) return toggleLike(id, e.target.closest('[data-like]'));
    if (e.target.closest('[data-more]')) { const r = e.target.closest('[data-more]').getBoundingClientRect(); return trackMenu(id, r.left - 180, r.bottom + 4); }
    if (id === S.cur) return togglePlay();
    return playList(S.ctxView, +row.dataset.i);
  }
  const card = e.target.closest('[data-card]');
  if (card) { const ids = [...card.parentElement.querySelectorAll('[data-card]')].map(c => c.dataset.card); if (card.parentElement.dataset.playContext === 'fresh') { const id=card.dataset.card; if(id===S.cur&&S.radio?.seedId===id&&S.queueContext==='mix')return togglePlay(); setQueue([id],0,'mix'); if(id!==S.cur||!S.playing)playTrack(id); startMix(id,{quiet:true}); return; } if (card.parentElement.dataset.playContext === 'recent') { const id=card.dataset.card; if(id===S.cur&&(S.radio?.seedId===id||S.cfg.autoMix===false))return togglePlay(); setQueue([id],0,'mix'); if(id!==S.cur||!S.playing)playTrack(id); if(S.cfg.autoMix!==false)startMix(id,{quiet:true}); return; } if (card.dataset.card === S.cur) return togglePlay(); return playList(ids, ids.indexOf(card.dataset.card)); }
  const pl = e.target.closest('[data-pl]');
  if (pl) {
    const pid = pl.dataset.pl;
    if (e.target.closest('[data-pl-more]')) { const p=S.playlists.find(x=>x.id===pid), r=e.target.closest('[data-pl-more]').getBoundingClientRect(); if(p) plMenu(p, r.left, r.bottom + 4); return; }
    if (pid === '__new') return newPlaylist();
    if (pid === '__dl') { if (e.target.closest('.fab')) { const ids = dlIds().filter(id => S.tracks.get(id).dl); return ids.length ? playList(ids, 0, 'downloads') : toast('Пока ничего не скачано'); } return go2({ name: 'downloads' }); }
    if (e.target.closest('[data-dlplay]')) { const p = pid === '__liked' ? { trackIds: [...S.liked].filter(id => S.tracks.has(id)) } : S.playlists.find(x => x.id === pid); const ids = (p?.trackIds || []).filter(id => S.tracks.get(id)?.dl); if (ids.length) return playList(ids, 0, pid === '__liked' ? 'liked' : 'playlist'); }
    if (pid === '__liked') { if (e.target.closest('.fab')) return playList([...S.liked].filter(id => S.tracks.has(id)), 0, 'liked'); return go2({ name: 'liked' }); }
    if (e.target.closest('.fab')) { const p = S.playlists.find(p => p.id === pid); return playList(p.trackIds, 0, 'playlist'); }
    go2({ name: 'playlist', id: pid });
  }
});
main.addEventListener('click', e => {
  const sg = e.target.closest('[data-sugg]');
  const shd = e.target.closest('[data-shdel]');
  if (shd) { e.stopPropagation(); SH.del(shd.dataset.shdel); return renderPart(); }
  if (sg) { SH.add(sg.dataset.sugg); SH.setQ(sg.dataset.sugg); S.view.q = sg.dataset.sugg; S.sugg = []; render(true); const i = $('#sIn'); if (i) { i.value = S.view.q; i.blur(); } runYTSearch(S.view.q.trim()); return; }
  const yr = e.target.closest('[data-yr]'); if (!yr || yr.classList.contains('sk')) return;
  const it = ytResItem(yr);
  if (e.target.closest('[data-yadd]')) { const r = e.target.closest('[data-yadd]').getBoundingClientRect(); return ytAddMenu(it, r.left - 200, r.bottom + 4); }
  if (e.target.closest('[data-ymore]')) { const r = e.target.closest('[data-ymore]').getBoundingClientRect(); return ytResMenu(it, r.left - 180, r.bottom + 4); }
  if (S.tracks.get(S.cur)?.ytId === it.v) return togglePlay();
  SH.add(S.yt.q); playYT(it);
});
main.addEventListener('keydown', e => { const card=e.target.closest('.collection-card'); if (!card || e.target!==card || (e.key!=='Enter' && e.key!==' ')) return; e.preventDefault(); card.click(); });
main.addEventListener('contextmenu', e => {
  if (e.target.closest('.t-grip') || (drag && drag.on)) { e.preventDefault(); return; }
  const yr = e.target.closest('[data-yr]'); if (yr && !yr.classList.contains('sk')) { e.preventDefault(); return ytResMenu(ytResItem(yr), e.clientX, e.clientY); }
  const row = e.target.closest('.tr, [data-card]'); if (row) { e.preventDefault(); return trackMenu(row.dataset.id || row.dataset.card, e.clientX, e.clientY); }
  const pl = e.target.closest('[data-pl]'); if (pl && !pl.dataset.pl.startsWith('__')) { e.preventDefault(); plMenu(S.playlists.find(p => p.id === pl.dataset.pl), e.clientX, e.clientY); }
});
function animateRebuiltSwitch(key,wasOn){
  if(!motionAllowed())return;const fresh=main.querySelector(`[data-set="${CSS.escape(key)}"]`);if(!fresh)return;
  const on=fresh.classList.contains('on');if(on===wasOn)return;
  fresh.classList.toggle('on',wasOn);void fresh.offsetWidth;fresh.classList.toggle('on',on);
}
function smartControlSync(box,k,n){const slider=box.querySelector('[data-smart-range]'),number=box.querySelector('[data-smart-number]'),idx=smartStepIndex(k,n);slider.value=String(idx);slider.style.setProperty('--p',idx/(SMART_STEPS[k].length-1)*100+'%');slider.setAttribute('aria-valuetext',n===0?I18N.tr(k==='smartReserveMB'?'Без резерва':'Без ограничений'):String(n));number.value=String(n);}
main.addEventListener('input',e=>{const slider=e.target.closest('[data-smart-range]');if(!slider)return;const k=slider.dataset.smartRange;if(!SMART_STEPS[k])return;smartControlSync(slider.closest('.smart-control'),k,SMART_STEPS[k][Number(slider.value)]);});
main.addEventListener('change',e=>{const i=e.target.closest('[data-smart-number],[data-smart-range]');if(!i)return;const k=i.dataset.smartNumber||i.dataset.smartRange;if(!SMART_STEPS[k])return;const box=i.closest('.smart-control'),number=box.querySelector('[data-smart-number]'),n=Number(number.value);if(number.value.trim()===''||!Number.isSafeInteger(n)||n<0){smartControlSync(box,k,smartNum(k,k==='smartReserveMB'?64:0));return toast('Введите целое число от нуля');}smartControlSync(box,k,n);S.cfg[k]=n;saveCfg();smartStop();setTimeout(smartTick,1000);});
main.addEventListener('click', e => {
  const fps=e.target.closest('[data-wall-fps]'); if(fps){const v=Number(fps.dataset.wallFps);if(![0,5,15].includes(v))return;S.cfg.wall={...(S.cfg.wall||{}),backgroundFps:v};saveCfg();wallVisibility(!bgPaused);return render(true);}
  const swt = e.target.closest('[data-set]');
  if (swt) { const k = swt.dataset.set, wasOn=swt.classList.contains('on'); S.cfg[k] = k === 'fontAll' || k === 'splSound' ? S.cfg[k] === false : !S.cfg[k]; saveCfg(); if (k === 'splash') try { localStorage.setItem('pulse.splash', S.cfg.splash ? '1' : '0'); window.PulseNative && PulseNative.setSplash && PulseNative.setSplash(!!S.cfg.splash); } catch {} if (k === 'dynColors' || k === 'fontAll') applyLook(); if (k === 'tray') trayApply(); if (k === 'splSound') try { localStorage.setItem('pulse.splSound', S.cfg.splSound === false ? '0' : '1'); window.PulseNative?.setSplashSound?.(S.cfg.splSound !== false); } catch {} if (k === 'smartDownloads' || k === 'smartAnyNetwork') { if(!smartAllowed()) smartStop(); else setTimeout(smartTick,1000); } if (k === 'preload') { if (S.cfg.preload) schedulePreload(); else { const o = O(); if (!fade && o.track) dStop(o); } } render(true); animateRebuiltSwitch(k,wasOn); return; }
  const brand=e.target.closest('[data-brand-icon]');
  if(brand){const id=brand.dataset.brandIcon;if(id!=='default'&&!BRAND_ICONS.some(([key])=>key===id))return;S.cfg.brandIcon=id;saveCfg();paintBrandIcon();document.querySelectorAll('[data-brand-icon]').forEach(b=>{const on=b.dataset.brandIcon===id;b.classList.toggle('on',on);b.setAttribute('aria-pressed',String(on));});return;}
  const ip = e.target.closest('[data-ui-icon-style]');
  if(ip){S.cfg.iconStyle=ip.dataset.uiIconStyle;saveCfg();window.SereinIcons?.apply(S.cfg.iconStyle,ICON);return render(true);}
  const startup = e.target.closest('[data-startup]');
  if(startup && window.PulseDesktop?.setStartup){startup.disabled=true;PulseDesktop.setStartup(!startupState).then(value=>{startupState=value;render(true);}).catch(()=>{toast(iconLabel('Windows не разрешила изменить автозапуск. Проверьте разрешения приложения.','Windows could not change startup. Check app permissions.','Windows не дозволила змінити автозапуск. Перевірте дозволи застосунку.'));}).finally(()=>{startup.disabled=false;});return;}
  const sg = e.target.closest('[data-seg]');
  if (sg) { const k = sg.dataset.seg, v = sg.dataset.v; if (k === 'sleep') return setSleep(v); if (k === 'surround') { setSurround(v); return render(true); } S.cfg[k] = v; if(k==='smartSource'){smartStop();setTimeout(smartTick,1000);} if (k === 'effects') S.cfg.fxAuto = true; if (k === 'searchSrc' && S.yt) S.yt.q = null; saveCfg(); applyLook(); if(k==='anim'){const st=main.scrollTop,motion=PulseNavigation.begin(main,{mode:v,direction:1,mobile:isMobile()});render(true);main.scrollTo({top:st,behavior:'instant'});motion.enter(main.firstElementChild);return;} return render(true); }
  const fp = e.target.closest('[data-font-pick]');
  if (fp) { S.cfg.font = fp.dataset.fontPick; saveCfg(); applyLook(); return render(true); }
  const spp = e.target.closest('[data-statp]');
  if (spp) { const v = spp.dataset.statp; S.view.p = v[0] === 'y' ? v : +v; return render(true); }
  const msd = e.target.closest('[data-mixseed]');
  if (msd) { startMix(msd.dataset.mixseed); return; }
  const spl = e.target.closest('[data-statplay]');
  if (spl) { const k = spl.dataset.statplay; let id = null; if (k.startsWith('y:')) { const m = ST.m[k] || []; id = ytTrack({ v: k.slice(2), rawTitle: m[1] ? `${m[1]} - ${m[0]}` : '', channel: m[1] || '' }, true); } else id = S.tracks.has(k.slice(2)) ? k.slice(2) : null; if (id) { setQueue([id], 0); playTrack(id); } else toast('Этого файла уже нет в медиатеке'); return; }
  const wsw = e.target.closest('[data-wset]');
  if (wsw) { const k = wsw.dataset.wset; S.cfg.wall = { ...(S.cfg.wall || {}), [k]: !(S.cfg.wall || {})[k] }; if (k === 'scene') S.cfg.wall.scene = !wsw.classList.contains('on'); saveCfg(); paintWall(); return render(true); }
  const dsw = e.target.closest('[data-dset]');
  if (dsw) { S.cfg.discord = !S.cfg.discord; saveCfg(); presence(true); return render(true); }
  const spk = e.target.closest('[data-spl-pick]');
  if (spk) { splashPreview(spk.dataset.splPick); $$('.spl-pick').forEach(b => b.classList.toggle('on', b === spk)); return; }
  const tp = e.target.closest('[data-theme-pick]');
  if (tp) { const t = THEMES[tp.dataset.themePick]; Object.assign(S.cfg, { theme: tp.dataset.themePick, accent: t.accent, dynColors: t.dyn, font: t.font, anim: t.anim }); saveCfg(); applyLook(); toast(`Тема «${t.name}» ✨`); return render(); }
  const ss = e.target.closest('[data-search-source]');
  if (ss) {
    if(ss.dataset.searchSource===searchSource())return;
    searchOverride = ss.dataset.searchSource; searchGeneration++; cancelSearchRequests(); searchNeedsRetry = false;
    S.sugg = []; S.yt = { q: '', items: [], cont: null, busy: false, err: '' };
    const q = (S.view.q || '').trim(); render(true); if (q && !parseYT(q)) ytSearchSchedule(q); return;
  }
  if (e.target.closest('[data-custom-accent]')) return openAccentEditor();
  const ac = e.target.closest('[data-accent]');
  if (ac) { S.cfg.accent = ac.dataset.accent; S.cfg.dynColors = false; saveCfg(); applyLook(); return render(true); }
});
// A range owns its entire gesture, including reversals outside the thumb/track.
let settingsRangeDrag = null, settingsRangeRefresh = false;
main.addEventListener('pointerdown', e => {
  const el=e.target.closest('input[type="range"].pr');
  if(!el||e.button>0||settingsRangeDrag)return;
  e.preventDefault();e.stopPropagation();el.focus({preventScroll:true});
  const id=e.pointerId;settingsRangeDrag=el;
  const move=ev=>{if(ev.pointerId!==id)return;ev.preventDefault();
    const r=el.getBoundingClientRect(),lo=Number(el.min)||0,hi=Number(el.max)||100,step=Number(el.step)||1;
    const fraction=Math.max(0,Math.min(1,(ev.clientX-r.left-10)/Math.max(1,r.width-20)));
    el.value=String(Math.min(hi,Math.max(lo,lo+Math.round(fraction*(hi-lo)/step)*step)));
    el.dispatchEvent(new Event('input',{bubbles:true}));
  };
  let ended=false;
  const end=ev=>{if(ended||ev.pointerId!==id)return;ended=true;
    el.removeEventListener('pointermove',move);el.removeEventListener('pointerup',end);el.removeEventListener('pointercancel',end);el.removeEventListener('lostpointercapture',end);
    try{if(el.hasPointerCapture(id))el.releasePointerCapture(id);}catch{}
    settingsRangeDrag=null;el.dispatchEvent(new Event('change',{bubbles:true}));
    if(settingsRangeRefresh){settingsRangeRefresh=false;render(true);}
  };
  el.addEventListener('pointermove',move);el.addEventListener('pointerup',end);el.addEventListener('pointercancel',end);el.addEventListener('lostpointercapture',end);
  try{el.setPointerCapture(id);}catch{}move(e);
});
main.addEventListener('change', e => { if (['cfRange', 'wallDim', 'wallGlass', 'tGlass', 'tBlur'].includes(e.target.id)) saveCfg(); if (e.target.id === 'dcId') { S.cfg.discordId = e.target.value.replace(/\D/g, ''); saveCfg(); presence(true); render(true); } });
main.addEventListener('input', e => {
  if (e.target.id === 'wallGlass') { const v = +e.target.value; S.cfg.wall = { ...(S.cfg.wall || {}), glass: v }; e.target.style.setProperty('--p', v / 90 * 100 + '%'); $('#wallGlassV').textContent = v + '%'; paintWall(); return; }
  if (e.target.id === 'tGlass') { const v = +e.target.value; S.cfg.glass = v; e.target.style.setProperty('--p', v / 90 * 100 + '%'); $('#tGlassV').textContent = v + '%'; paintGlass(); return; }
  if (e.target.id === 'tBlur') { const v = +e.target.value; S.cfg.glassBlur = v; e.target.style.setProperty('--p', v / 40 * 100 + '%'); $('#tBlurV').textContent = v + ' px'; paintGlass(); return; }
  if (e.target.id === 'wallDim') { const v = +e.target.value; S.cfg.wall = { ...(S.cfg.wall || {}), dim: v }; e.target.style.setProperty('--p', v / 90 * 100 + '%'); $('#wallDimV').textContent = v + '%'; paintWall(); return; }
  if (e.target.id === 'cfRange') { const v = +e.target.value; S.cfg.crossfade = v; e.target.style.setProperty('--p', v / 12 * 100 + '%'); $('#cfVal').textContent = v ? v + ' сек' : 'Выкл'; return; }
  if (e.target.id === 'filter' || e.target.id === 'sIn') { S.view.q = e.target.value; renderPart(); if (e.target.id === 'sIn') { SH.setQ(e.target.value); ytSearchSchedule(e.target.value); const c = !!e.target.value, b = e.target.parentNode.querySelector('.s-clr'); if (c && !b) e.target.insertAdjacentHTML('afterend', `<button class="s-clr" data-act="sclear" title="Очистить">×</button>`); else if (!c && b) b.remove(); } }
});
// drag-reorder inside a playlist (pointer-based: wheel + auto-scroll work while dragging)
let drag = null, suppressClick = false;
main.addEventListener('pointerdown', e => {
  const grip = e.target.closest('.t-grip');
  if (e.button !== 0 || (e.pointerType === 'touch' && !grip)) return;
  const row = e.target.closest('.tr'); if (!row || (!row.closest('.tl[data-drag="1"]') && !grip) || e.target.closest('button')) return;
  const orderIds = S.view.name === 'liked' ? [...S.liked] : (S.playlists.find(p => p.id === S.view.id)?.trackIds || []).slice();
  drag = { row, orderIds, from: orderIds.indexOf(row.dataset.id), y0: e.clientY, x0: e.clientX, y: e.clientY, on: false, to: null, touch: e.pointerType !== 'mouse' };
  if (grip && e.pointerType === 'mouse') { e.preventDefault(); startRowDrag(); }
  else if (grip) {
    drag.hold = true; const d0 = drag;
    drag.holdT = setTimeout(() => { if (drag !== d0 || drag.on) return; drag.hold = false; startRowDrag(); try { navigator.vibrate && navigator.vibrate(15); } catch {} }, 220);
  }
});
addEventListener('pointermove', e => {
  if (!drag) return; drag.y = e.clientY; drag.x = e.clientX;
  if (drag.hold) { if (Math.abs(e.clientY - drag.y0) > 8 || Math.abs(e.clientX - (drag.x0 ?? e.clientX)) > 8) { clearTimeout(drag.holdT); drag = null; } return; }
  if (!drag.on) {
    if (Math.max(Math.abs(e.clientY - drag.y0), Math.abs(e.clientX - drag.x0)) < 6) return;
    startRowDrag();
  }
  e.preventDefault(); dragUpdate();
});
function startRowDrag() {
  drag.on = true; if (drag.touch) addEventListener('touchmove', blockRowDragScroll, {passive:false}); main.style.scrollBehavior = 'auto'; document.body.classList.add('dragging-row'); drag.row.classList.add('drag-src');
  const t = S.tracks.get(drag.row.dataset.id); drag.dy = 26;
  // A dedicated preview, never a cloned grid row with stale controls/IDs.
  drag.ghost = document.createElement('div'); drag.ghost.className = 'track-drag-preview'; drag.ghost.setAttribute('aria-hidden', 'true');
  drag.ghost.innerHTML = `<div class="drag-art" style='${coverCSS(t)}'></div><div class="drag-copy"><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></div><span>↕</span>`;
  document.body.append(drag.ghost); dragUpdate(); autoScroll();
}
// Install the blocking listener only during an actual row drag.
function blockRowDragScroll(e) { if (e.cancelable) e.preventDefault(); }
function dragUpdate() {
  if (!drag || !drag.on) return;
  // Geometry and hit testing first, then visual writes: a drag can deliver many
  // pointer events per frame and must not force a layout for every visible row.
  const x=drag.x ?? drag.x0, y=drag.y, w=Math.min(280,innerWidth-24);
  const target=likedTarget(document.elementFromPoint(x,y));
  const rows=$$('.tl[data-drag="1"] .tr'); let to=rows.length;
  for(let k=0;k<rows.length;k++){const r=rows[k].getBoundingClientRect();if(y<r.top+r.height/2){to=k;break;}}
  const bounds=main.getBoundingClientRect();
  drag.to=x<bounds.left||x>bounds.right||y<bounds.top||y>bounds.bottom?null:to<rows.length?drag.orderIds.indexOf(rows[to].dataset.id):rows.length?drag.orderIds.indexOf(rows.at(-1).dataset.id)+1:null;
  drag.ghost.style.width=w+'px';
  drag.ghost.style.left=Math.max(12,Math.min(innerWidth-w-12,x+16))+'px';
  drag.ghost.style.top=Math.max(12,Math.min(innerHeight-80,y-drag.dy))+'px';
  drag.likeTarget=target;
  $$('.like-drop-over').forEach(el=>el!==target&&el.classList.remove('like-drop-over'));
  target?.classList.add('like-drop-over');
  rows.forEach((r,k)=>{r.classList.toggle('dragover',k===to);r.classList.toggle('dragafter',to===rows.length&&k===rows.length-1);});
}
function autoScroll(now) {
  if (!drag || !drag.on) return;
  if (drag.likeTarget) { requestAnimationFrame(autoScroll); return; }
  const dt = Math.min(100, now && drag.t ? now - drag.t : 16); drag.t = now;
  const r = main.getBoundingClientRect(), zone = drag.touch ? 90 : 100; let v = 0; // px per second
  const bot = drag.touch ? Math.min(r.bottom, innerHeight - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--barH')) || 0)) : r.bottom;
  if (drag.y < r.top + zone) v = -(Math.min(1, (r.top + zone - drag.y) / zone) ** 2) * 1800;
  else if (drag.y > bot - zone) v = Math.min(1, (drag.y - (bot - zone)) / zone) ** 2 * 1800;
  if (v) { main.scrollTop += v * dt / 1000; dragUpdate(); }
  requestAnimationFrame(autoScroll);
}
main.addEventListener('scroll', () => drag && drag.on && dragUpdate());
addEventListener('pointercancel', () => endRowDrag(true));
addEventListener('blur', () => endRowDrag(true));
addEventListener('keydown', e => { if (e.key === 'Escape' && drag?.on) { endRowDrag(true); e.preventDefault(); e.stopImmediatePropagation(); } }, true);
addEventListener('touchend', () => drag && drag.on && endRowDrag());
addEventListener('pointerup', () => endRowDrag());
function endRowDrag(cancelled = false) {
  if (!drag) return; const d = drag; drag = null; clearTimeout(d.holdT);
  removeEventListener('touchmove', blockRowDragScroll);
  if (!d.on) return;
  suppressClick = true; setTimeout(() => suppressClick = false, 50);
  d.ghost.remove(); main.style.scrollBehavior = ''; document.body.classList.remove('dragging-row');
  $$('.like-drop-over').forEach(el => el.classList.remove('like-drop-over'));
  if (!cancelled && d.likeTarget) { dropLike(d.row.dataset.id); return; }
  const p = S.playlists.find(p => p.id === S.view.id);
  if (!cancelled && S.view.name === 'liked' && d.to !== null) {
    const ids = d.orderIds.slice(); let to = d.to; if (to > d.from) to--;
    if (to !== d.from) { const [id] = ids.splice(d.from, 1); ids.splice(to, 0, id); S.liked = new Set(ids); saveKV('liked', ids); }
  }
  if (!cancelled && p && d.to !== null) { const ids = d.orderIds.slice(); let to = d.to; if (to > d.from) to--; if (to !== d.from) { const [m] = ids.splice(d.from, 1); ids.splice(to, 0, m); p.trackIds = ids; savePlaylists(); } }
  render(true);
}
main.addEventListener('click', e => { if (suppressClick || e.target.closest('.t-grip')) { e.stopImmediatePropagation(); e.preventDefault(); } }, true);
function movePl(p, id, where) { const ids = p.trackIds.filter(x => S.tracks.has(x) && x !== id); where === 'top' ? ids.unshift(id) : ids.push(id); p.trackIds = ids; savePlaylists(); render(true); }

// Drop tracks onto the sidebar's Liked destination (idempotent; never toggles a like off).
function dropLike(id) {
  if (!S.tracks.has(id)) return;
  keepTrack(id); S.liked.add(id); saveKV('liked', [...S.liked]); render(true); paintNow();
  toast('Добавлено в любимое');
}
const likedTarget = el => el?.closest('[data-view="liked"],[data-nav="liked"],[data-go="liked"],.like-drop-target');
let likedDragId = null;
main.addEventListener('dragstart', e => {
  const row = e.target.closest('[data-id],[data-card]'); if (!row || e.target.closest('.t-grip')) return;
  if (row.closest('.tl[data-drag="1"]')) { e.preventDefault(); return; }
  likedDragId = row.dataset.id || row.dataset.card;
  e.dataTransfer.setData('application/x-pulse-track', likedDragId); e.dataTransfer.effectAllowed = 'copy';
  document.body.classList.add('dragging-track');
  const t = S.tracks.get(likedDragId); if (t) {
    const preview = document.createElement('div'); preview.className = 'track-drag-preview'; preview.style.cssText = 'left:-1000px;top:0;width:280px';
    preview.innerHTML = `<div class="drag-art" style='${coverCSS(t)}'></div><div class="drag-copy"><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></div>`;
    document.body.append(preview); e.dataTransfer.setDragImage(preview, 20, 30); setTimeout(() => preview.remove(), 0);
  }
});
addEventListener('dragover', e => {
  const target = likedTarget(e.target); if (!likedDragId || !target) return;
  e.preventDefault(); e.dataTransfer.dropEffect = 'copy'; target.classList.add('like-drop-over');
});
addEventListener('dragleave', e => likedTarget(e.target)?.classList.remove('like-drop-over'));
addEventListener('drop', e => {
  if (likedDragId && likedTarget(e.target)) { e.preventDefault(); dropLike(likedDragId); }
  likedDragId = null; document.body.classList.remove('dragging-track'); $$('.like-drop-over').forEach(el => el.classList.remove('like-drop-over'));
});
addEventListener('blur', () => { likedDragId = null; document.body.classList.remove('dragging-track'); $$('.like-drop-over').forEach(el => el.classList.remove('like-drop-over')); });
addEventListener('dragend', () => { likedDragId = null; document.body.classList.remove('dragging-track'); $$('.like-drop-over').forEach(el => el.classList.remove('like-drop-over')); });
$('#btnPlay').onclick = togglePlay;
$('#btnNext').onclick = () => next();
$('#btnPrev').onclick = prev;
$('#barLike').onclick = e => toggleLike(S.cur,e.currentTarget);
$('#btnShuffle').onclick = e => { animateModeGlyph(e.currentTarget,'shuffle'); S.shuffle = !S.shuffle; if (S.shuffle && S.queue.length) { const cur = S.queue[S.qi]; const rest = S.queue.filter((_, i) => i !== S.qi); S.queue = [cur, ...shuffleArr(rest)]; S.qi = 0; } else if (!S.shuffle && S.ctxList.length) { S.queue = S.ctxList.slice(); S.qi = Math.max(0, S.queue.indexOf(S.cur)); } renderQueue(); paintModes(); saveSettings(); toast(S.shuffle ? '⤮ Перемешка включена' : 'Перемешка выключена'); };
$('#btnRepeat').onclick = e => { animateModeGlyph(e.currentTarget,'repeat'); const mode = { off: 'all', all: 'one', one: 'off' }[repeatMode()]; if (S.queueContext === 'liked') { S.cfg.likedRepeat = mode; saveCfg(); } else S.repeat = mode; paintModes(); saveSettings(); toast({ off: 'Повтор выключен', all: '↻ Повтор плейлиста', one: '↻ Повтор трека' }[mode]); };
$('#btnMute').onclick = () => { S.muted = !S.muted; applyVolume(); saveSettings(); };
$('#btnVideo').onclick = () => toggleVideo();
$('#btnDl').onclick = e => npDlAct(e.currentTarget);
$('#btnQueue').onclick = $('#btnQueueBar').onclick = $('#btnQueueAll').onclick = () => toggleQP();
$('#btnMix').onclick = () => S.cur ? startMix(S.cur) : toast('Сначала включите трек');
$$('#btnSurr,#btnSurrBar').forEach(b => b.onclick = () => { const r = b.getBoundingClientRect(); surrMenu(Math.min(r.left, innerWidth - 330), r.top > innerHeight / 2 ? r.top - 250 : r.bottom + 6); });
paintSurr();
$('#btnLyrics').onclick = $('#btnLyricsBar').onclick = () => toggleLyrics();
$('#btnMini').onclick = () => window.PulseDesktop?.mini ? PulseDesktop.mini() : toast('Мини-плеер есть в версии для Windows');
$('#btnImmersive').onclick = () => toggleImm();
$('#barArt').onclick = () => toggleImm();
$('#immClose').onclick = () => toggleImm(false);
$('#vol').addEventListener('wheel', e => { e.preventDefault(); S.volume = Math.min(1, Math.max(0, S.volume - Math.sign(e.deltaY) * .05)); S.muted = false; applyVolume(); saveSettings(); }, { passive: false });
function animateModeGlyph(button,kind){
  if(!motionAllowed())return;const icon=button.querySelector('svg');if(!icon)return;
  icon._modeMotion?.cancel();
  // Shuffle crosses between positions; repeat turns around its own loop.
  const frames=kind==='shuffle'?[{transform:'translateX(0)'},{transform:'translateX(-3px)',offset:.24},{transform:'translateX(3px)',offset:.52},{transform:'translateX(0)'}]:[{transform:'rotate(0deg)'},{transform:'rotate(180deg)'}];
  icon._modeMotion=trackMotion(icon.animate(frames,{duration:kind==='shuffle'?330:400,easing:'cubic-bezier(.22,1,.36,1)'}));
}
function paintModes() { $('#btnShuffle').classList.toggle('on', S.shuffle); $('#btnRepeat').classList.toggle('on', repeatMode() !== 'off'); $('#btnRepeat').classList.toggle('one-mode', repeatMode() === 'one'); }
function toggleImm(force) {
  const el = $('#immersive'), on = force ?? !el.classList.contains('show');
  vibe.active=on;
  try { window.PulseDesktop?.overlay?.(on); } catch {}
  clearTimeout(toggleImm.t); clearTimeout(toggleImm.t2); const motionToken = toggleImm.motionToken = (toggleImm.motionToken || 0) + 1; vibe.geo = null; vibe.qt = 0; vibe.lt = 0;
  if (on) {
    // smooth entry: show the light layers first, start heavy work (bg, canvas, lyrics) after the fade-in has begun
    vibe.ready = false; vibe.lyrId = S.cur; vibeName(); immWake();
    if (vibe.q == null) { const q = +localStorage.getItem('pulse.vq'); vibe.q = isLite() && q > 0 ? Math.min(2, q) : 0; }
    el.classList.add('entering');
    // Start deferred work only after the entry frame. A busy renderer may need >380ms
    // for two rAFs; a wall-clock check before that would leave ready=false forever.
    requestAnimationFrame(() => requestAnimationFrame(() => {
      if (motionToken !== toggleImm.motionToken) return;
      el.classList.add('show'); motionParts(el,'.imm-badge,.imm-meta,.imm-btns,.imm-tools',4,35,'immersive'); kickLoop();
      toggleImm.t2 = setTimeout(() => { if (motionToken !== toggleImm.motionToken || !el.classList.contains('show')) return; vibeBg(); vibe.ready = true; vibe.lyrId = null; el.classList.remove('entering'); }, 380);
      toggleImm.t = setTimeout(() => { if (motionToken === toggleImm.motionToken && el.classList.contains('show')) document.body.classList.add('imm-on'); }, 650);
    })); kickLoop();
  } else {
    vibe.ready=false;vibe.lyrRequest=(vibe.lyrRequest||0)+1;vibe.bgRequest=(vibe.bgRequest||0)+1;
    if(vibe.bgImg){vibe.bgImg.onload=vibe.bgImg.onerror=null;vibe.bgImg.removeAttribute('src');vibe.bgImg=null;}
    cancelUnusedLyricLoads();
    document.body.classList.remove('imm-on'); el.classList.remove('entering');
    requestAnimationFrame(() => { if (motionToken === toggleImm.motionToken) el.classList.remove('show'); });
  }
  if (on) {} else { clearTimeout(immTimer); el.classList.remove('idle'); if (document.fullscreenElement) document.exitFullscreen().catch(() => {}); }
}
// auto-hide controls & cursor in immersive mode
let immTimer;
function immWake() { const el = $('#immersive'); el.classList.remove('idle'); clearTimeout(immTimer); immTimer = setTimeout(() => el.classList.add('idle'), 3000); }
['mousemove', 'pointerdown', 'touchstart', 'wheel'].forEach(ev => $('#immersive').addEventListener(ev, immWake, { passive: true }));
function toggleFullscreen() {
  if (window.PulseDesktop) return PulseDesktop.toggleFullscreen();
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  else document.documentElement.requestFullscreen?.().catch(() => {});
}
$('#immFs').onclick = toggleFullscreen;
$('#immStyle').onclick = vibeStyle;
$('#immPlay').onclick = togglePlay; $('#immPrev').onclick = prev; $('#immNext').onclick = () => next();
$('#immLike').onclick = e => S.cur && toggleLike(S.cur,e.currentTarget);
$('#immLyrBtn').onclick = () => { S.cfg.vibeLyr = S.cfg.vibeLyr === false; saveSettings(); $('#immLyrBtn').classList.toggle('on', S.cfg.vibeLyr !== false); vibe.lyrId = null; toast(S.cfg.vibeLyr !== false ? 'Текст в «Визуализаторе» включён' : 'Текст в «Визуализаторе» выключен'); };
let immSeek = null;
makeRange($('#immBar'), f => { const dur = curDur(); if (!dur) return; immSeek = f; immWake(); $('#immFill').style.transform = `scaleX(${f})`; $('#immT1').textContent = fmt(f * dur); }, f => { const dur = curDur(); if (dur) seekTo(f * dur); immSeek = null; vibe.pt = 0; });
$('#immBar').addEventListener('pointerdown', e => e.stopPropagation());
$('#immersive').addEventListener('dblclick', e => { if (!e.target.closest('button')) toggleFullscreen(); });

addEventListener('keydown', e => {
  if (e.target.id === 'sIn' && e.key === 'Enter') { const q = e.target.value.trim(); if (q && !parseYT(q)) { SH.add(q); clearTimeout(ytSearchT); if (S.yt.q !== q) runYTSearch(q); } if (isMobile()) e.target.blur(); return; }
  if (e.target.matches('input,textarea,select')) { if (e.key === 'Escape') { e.target.blur(); closeModal(); } return; }
  if ($('#modalBg').classList.contains('show')) { if (e.key === 'Escape') closeModal(); return; }
  const k = e.key.toLowerCase();
  if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
  else if (e.key === 'ArrowRight') e.shiftKey || e.ctrlKey ? next() : seekTo(curTime() + 5);
  else if (e.key === 'ArrowLeft') e.shiftKey || e.ctrlKey ? prev() : seekTo(Math.max(0, curTime() - 5));
  else if (e.key === 'ArrowUp') { e.preventDefault(); S.volume = Math.min(1, S.volume + .05); S.muted = false; applyVolume(); saveSettings(); }
  else if (e.key === 'ArrowDown') { e.preventDefault(); S.volume = Math.max(0, S.volume - .05); applyVolume(); saveSettings(); }
  else if (e.code === 'KeyL') toggleLike(S.cur);
  else if (e.code === 'KeyS') $('#btnShuffle').click();
  else if (e.code === 'KeyR') $('#btnRepeat').click();
  else if (e.code === 'KeyM') $('#btnMute').click();
  else if (e.code === 'KeyF') toggleImm();
  else if (e.code === 'KeyV') toggleVideo();
  else if (e.code === 'KeyQ') toggleQP();
  else if (e.code === 'KeyT') toggleLyrics();
  else if (e.key === 'Escape') { if ($('#lyr').classList.contains('show')) toggleLyrics(false); else if (qpOpen()) toggleQP(false); else { toggleImm(false); setPlayerSheet(false); } }
  else if (e.ctrlKey && e.code === 'KeyK' || k === '/') { e.preventDefault(); go2({ name: 'search' }); }
});
document.addEventListener('paste', e => {
  if (e.target.matches('input,textarea')) return;
  const txt = e.clipboardData.getData('text'); if (pulseVideoId(txt) || parseYT(txt)) openYTModal(txt);
});
if (!window.PulseNative && 'mediaSession' in navigator) {
  const ms = navigator.mediaSession;
  ms.setActionHandler('play', togglePlay); ms.setActionHandler('pause', togglePlay);
  ms.setActionHandler('nexttrack', () => next()); ms.setActionHandler('previoustrack', prev);
  try { ms.setActionHandler('seekto', d => seekTo(d.seekTime)); } catch {}
}

/* ================= FX: ripple · tilt · cursor glow ================= */
document.addEventListener('pointerdown', e => {
  if (!S.cfg.ripple) return;
  const el = e.target.closest('.btn,.icon-btn,.chip,.play,.bigplay,.card,.tr,.nav button,.pl-item,.q-item,.seg button,.theme-tile,.btn-glow,.btn-yt');
  if (!el) return;
  if (getComputedStyle(el).position === 'static') el.style.position = 'relative';
  const r = el.getBoundingClientRect(), z = Math.max(r.width, r.height) * 2.2;
  const w = document.createElement('span'); w.className = 'rip-wrap';
  const c = document.createElement('i'); c.className = 'rip'; c.style.cssText = `width:${z}px;height:${z}px;left:${e.clientX - r.left - z / 2}px;top:${e.clientY - r.top - z / 2}px`;
  w.append(c); el.append(w); setTimeout(() => w.remove(), 650);
}, { passive: true });
let tiltCard = null;
main.addEventListener('pointermove', e => {
  if (!document.body.classList.contains('tilt') || e.pointerType !== 'mouse' || drag) return;
  const c = e.target.closest('.card');
  if (tiltCard && tiltCard !== c) { tiltCard.classList.remove('tilting'); tiltCard.style.transform = ''; tiltCard = null; }
  if (!c) return;
  if (!c.querySelector('.shine')) c.insertAdjacentHTML('beforeend', '<span class="shine"></span>');
  tiltCard = c; c.classList.add('tilting');
  const r = c.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
  c.style.transform = `perspective(700px) rotateX(${(.5 - y) * 14}deg) rotateY(${(x - .5) * 16}deg) translateY(-4px) scale(1.03)`;
  c.style.setProperty('--mx', x * 100 + '%'); c.style.setProperty('--my', y * 100 + '%');
});
main.addEventListener('pointerleave', () => { if (tiltCard) { tiltCard.classList.remove('tilting'); tiltCard.style.transform = ''; tiltCard = null; } });
{
  const g = $('#cursorGlow'); let gx = 0, gy = 0, raf = 0;
  addEventListener('pointermove', e => { if (!document.body.classList.contains('glow') || e.pointerType !== 'mouse') return; gx = e.clientX; gy = e.clientY; if (!raf) raf = requestAnimationFrame(() => { raf = 0; g.style.transform = `translate(${gx}px,${gy}px)`; }); }, { passive: true });
}

/* ================= MOBILE / ANDROID ================= */
const isMobile = () => matchMedia('(max-width: 820px)').matches;
let wasMobileLayout=isMobile(); addEventListener('resize',()=>{const mobile=isMobile(); if(mobile!==wasMobileLayout){wasMobileLayout=mobile;if(S.view.name==='playlists'||S.view.name==='settings')render(true);}});
addEventListener('resize',()=>{if(desktopQueueDirty && !isMobile())renderQueue();});
// Only the current track may publish artwork. Cache one encoded cover, not the library.
const nativeArt = { key: '', generation: 0, payload: '', timer: 0 };
function nativeCoverData(src) {
  return new Promise((resolve, reject) => {
    const img = new Image();
    const timer = setTimeout(() => finish(new Error('artwork timeout')), 7000);
    function finish(error, data) {
      clearTimeout(timer); img.onload = img.onerror = null;
      if (error) { img.src = ''; reject(error); } else resolve(data);
    }
    img.onload = () => {
      try {
        const c = document.createElement('canvas'); c.width = c.height = 512;
        const side = Math.min(img.naturalWidth, img.naturalHeight);
        c.getContext('2d').drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, 512, 512);
        finish(null, c.toDataURL('image/jpeg', .88));
      } catch (e) { finish(e); }
    };
    img.onerror = () => finish(new Error('artwork decode')); img.src = src;
  });
}
function nativeArtSend(t) {
  try {
    if (PulseNative.updateTrack) PulseNative.updateTrack(t?.id || '', t?.title || 'Serein', t?.artist || '', !!S.playing, nativeArt.payload);
    else PulseNative.update(t?.title || 'Serein', t?.artist || '', !!S.playing, nativeArt.payload);
  } catch {}
}
function nativeUpdate() {
  presence(); miniState();
  if (!window.PulseNative) return;
  const t = S.tracks.get(S.cur), src = coverSrc(t) || '', key = JSON.stringify([t?.id || '', src]);
  if (nativeArt.key !== key) {
    nativeArt.key = key; const generation = ++nativeArt.generation;
    clearTimeout(nativeArt.timer);
    const local = /^(blob:|data:image\/)/.test(src);
    nativeArt.payload = local ? (t?.kind === 'yt' ? t.art || `https://i.ytimg.com/vi/${t.ytId}/hqdefault.jpg` : '') : src;
    if (local) {
      const load = async attempt => {
        try {
          const data = await nativeCoverData(src);
          if (generation !== nativeArt.generation || S.cur !== t.id) return;
          nativeArt.payload = data; nativeArtSend(S.tracks.get(S.cur));
        } catch {
          if (generation === nativeArt.generation && attempt < 3) nativeArt.timer = setTimeout(() => load(attempt + 1), attempt * 1000);
        }
      };
      nativeArt.timer=setTimeout(()=>{if(generation===nativeArt.generation)load(1);},900);
    }
  }
  nativeArtSend(t); nativeProgress(true);
}
// notification / lock screen seek bar: position + duration
let npLast = 0, npKey = '';
function nativeProgress(force) {
  if (!window.PulseNative?.progress) return;
  const dur = curDur() || S.tracks.get(S.cur)?.duration || 0, pos = curTime(), key = `${S.cur}|${Math.round(dur)}|${S.playing}`;
  const now = Date.now(); if (!force && key === npKey && now - npLast < 10000) return;
  npKey = key; npLast = now;
  try { PulseNative.progress(Math.round(pos * 1000), Math.round(dur * 1000), !!S.playing); } catch {}
}
setInterval(() => nativeProgress(false), 1000);
// Electron: Discord Rich Presence + always-on-top mini player
const discordAppId = () => /^\d{17,20}$/.test(String(window.PULSE_DISCORD_APP_ID || '')) ? String(window.PULSE_DISCORD_APP_ID) : (/^\d{17,20}$/.test(String(S.cfg.discordId || '')) ? String(S.cfg.discordId) : '');
let presKey = '';
function presence(force) {
  if (!window.PulseDesktop?.presence) return;
  const clientId = discordAppId(), t = S.tracks.get(S.cur), on = S.cfg.discord && clientId && t;
  const dur = curDur() || t?.duration || 0, pos = curTime();
  const key = on ? `${clientId}|${t.id}|${S.playing}|${Math.round((Date.now() / 1000 - pos) / 5)}` : 'off';
  if (!force && key === presKey) return; presKey = key;
  try {
    PulseDesktop.presence(on ? { clientId, title: t.title, artist: t.artist, playing: S.playing, start: S.playing ? Date.now() - pos * 1000 : 0, end: S.playing && dur ? Date.now() + (dur - pos) * 1000 : 0, cover: t.kind === 'yt' ? `https://i.ytimg.com/vi/${t.ytId}/hqdefault.jpg` : '', url: t.kind === 'yt' ? 'https://www.youtube.com/watch?v=' + t.ytId : '', lang: I18N.lang } : null);
  } catch {}
}
setInterval(() => presence(false), 5000);
const miniArt = {key:'',generation:0,cover:''};
function miniState() {
  if (!window.PulseDesktop?.miniState) return;
  const t = S.tracks.get(S.cur), ni = peekNextIdx(), nt = ni >= 0 ? S.tracks.get(S.queue[ni]) : null;
  const src = coverSrc(t) || '', key = JSON.stringify([t?.id || '',src]);
  if (miniArt.key !== key) {
    miniArt.key=key; miniArt.cover=/^https?:/.test(src)?src:''; const gen=++miniArt.generation;
    if (/^(blob:|data:image\/)/.test(src)) nativeCoverData(src).then(data=>{if(gen===miniArt.generation){miniArt.cover=data;miniState();}}).catch(()=>{});
  }
  try { PulseDesktop.miniState({ hasTrack: !!t, title: t ? t.title : 'Serein', artist: t ? t.artist : 'Ничего не играет', cover: miniArt.cover, grad: gradFor(t ? t.title + t.artist : 'pulse'), playing: !!S.playing, pos: curTime(), dur: curDur() || t?.duration || 0, liked: !!t && S.liked.has(t.id), vol: S.volume, muted: !!S.muted, iconStyle: S.cfg.iconStyle || 'classic', c: colCache, lang: window.I18N?.lang || 'ru', nextTitle: nt?.title || '', nextArtist: nt?.artist || '' }); } catch {}
}
setInterval(() => window.PulseDesktop?.miniState && miniState(), 1000);
function discordHelp() {
  modal(`<h3>Discord: «Слушает Serein»</h3><p>Discord показывает статус только от зарегистрированного приложения — это бесплатно и занимает минуту:</p>
  <ol class="steps"><li>Откройте <b>discord.com/developers/applications</b> и войдите в аккаунт</li><li>Нажмите <b>New Application</b> и назовите его <b>Serein</b> (это имя увидят друзья)</li><li>На странице приложения скопируйте <b>Application ID</b></li><li>Вставьте его в поле в настройках Serein — готово</li></ol>
  <p style="margin-top:12px">Discord должен быть запущен на этом ПК. Обложки треков с YouTube подтянутся сами.</p>
  <div class="row"><button class="btn" data-x>Понятно</button><button class="btn pri" data-open>Открыть Discord Developers</button></div>`, m => {
    m.querySelector('[data-x]').onclick = closeModal;
    m.querySelector('[data-open]').onclick = () => { open('https://discord.com/developers/applications', '_blank'); };
  });
}
let widgetStateLast = '', widgetPlayback = null, widgetPlaybackLast = '';
let widgetListsCache = null;
function widgetLists() {
  const lang=window.I18N?.lang || '', revision=widgetLibraryRevision;
  if (widgetListsCache && widgetListsCache.revision===revision && widgetListsCache.tracks===S.tracks && widgetListsCache.trackCount===S.tracks.size && widgetListsCache.playlists===S.playlists && widgetListsCache.playlistCount===S.playlists.length && widgetListsCache.liked===S.liked && widgetListsCache.likedCount===S.liked.size && widgetListsCache.lang===lang) return widgetListsCache.lists;
  const lists = [{id:'@liked',name:window.I18N?.tr('Любимое')||'Любимое',count:[...S.liked].filter(id=>S.tracks.has(id)).length}, ...S.playlists.slice(0,100).map(p=>({id:p.id,name:p.name,count:p.trackIds.filter(id=>S.tracks.has(id)).length}))];
  widgetListsCache={revision,tracks:S.tracks,trackCount:S.tracks.size,playlists:S.playlists,playlistCount:S.playlists.length,liked:S.liked,likedCount:S.liked.size,lang,lists};
  return lists;
}
function widgetState() {
  if (!window.PulseNative?.widgetState) return;
  if(S.cur && !S.tracks.get(S.cur)?.temp) {
    // Saved queue is capped at 1000 valid entries; don't scan the remaining
    // potentially huge tail on every two-second widget tick.
    const ids=[]; for(const id of S.queue){const t=S.tracks.get(id);if(t && !t.temp){ids.push(id);if(ids.length===1000)break;}}
    const snapshot={ids,cur:S.cur};
    const value=JSON.stringify(snapshot);
    if(value!==widgetPlaybackLast){widgetPlaybackLast=value;widgetPlayback=snapshot;saveKV('widgetPlayback',snapshot);}
  }
  const lists = widgetLists();
  const data = JSON.stringify({track:S.cur||'',liked:S.liked.has(S.cur),lists});
  if(data===widgetStateLast)return;
  try { PulseNative.widgetState(data); widgetStateLast=data; } catch {}
}
setInterval(widgetState,2000);
window.pulseCmd = cmd => {
  if(window.PulseNative && !S.cur && widgetPlayback && ['toggle','play','prev','next','like'].includes(cmd)) {
    const ids=(widgetPlayback.ids||[]).filter(id=>S.tracks.has(id)), cur=widgetPlayback.cur;
    let at=Math.max(0,ids.indexOf(cur));
    if(cmd==='like'){if(S.tracks.has(cur))toggleLike(cur);return;}
    if(cmd==='next'&&ids.length)at=(at+1)%ids.length;
    if(cmd==='prev'&&ids.length)at=(at+ids.length-1)%ids.length;
    if(ids.length){playList(ids,at);return;}
  }
  if (String(cmd).startsWith('playlist:')) {
    const id=cmd.slice(9), p=S.playlists.find(p=>p.id===id), ids=(id==='@liked'?[...S.liked]:p?.trackIds||[]).filter(id=>S.tracks.has(id));
    if(!ids.length){toast('Плейлист пуст или удалён');return;}
    playList(ids,0,id==='@liked'?'liked':'other');return;
  }
  if (cmd === 'mix') { if(S.cur)startMix(S.cur); }
  else if (cmd === 'shuffle') $('#btnShuffle').click();
  else if (cmd === 'repeat') $('#btnRepeat').click();
  else if (cmd === 'queue') toggleQP(true);
  else if (cmd === 'settings') go2({name:'settings'});
  else if (cmd === 'liked') go2({name:'liked'});
  else if (cmd === 'visualizer') toggleImm(true);
  else if (String(cmd).startsWith('sleep:')) { const v=cmd.slice(6);if(['0','15','30','60','end'].includes(v))setSleep(v); }
  else if (cmd === 'toggle') togglePlay();
  else if (cmd === 'play') { if (!S.playing) togglePlay(); }
  else if (cmd === 'pause') { if (S.playing) togglePlay(); }
  else if (cmd === 'next') next();
  else if (cmd === 'prev') prev();
  else if (cmd === 'like') toggleLike(S.cur);
  else if (cmd === 'volup' || cmd === 'voldown') { S.volume = Math.min(1, Math.max(0, S.volume + (cmd === 'volup' ? .05 : -.05))); S.muted = false; applyVolume(); saveSettings(); miniState(); }
  else if (String(cmd).startsWith('vol:')) { S.volume = Math.min(1, Math.max(0, +cmd.slice(4) || 0)); S.muted = false; applyVolume(); saveSettings(); miniState(); }
  else if (cmd === 'mute') { S.muted = !S.muted; applyVolume(); saveSettings(); miniState(); }
  else if (String(cmd).startsWith('seek:')) { seekTo(Math.max(0, +cmd.slice(5))); setTimeout(() => nativeProgress(true), 300); }
};
// Native activity and document visibility are independent vetoes. Neither can wake the other.
let visualResumeTimer=0, visualSeekTimer=0, visualHostActive=true, bgPaused=false;
function syncVisualActivity(){
  clearTimeout(visualResumeTimer);visualResumeTimer=0;clearTimeout(visualSeekTimer);visualSeekTimer=0;
  const visible=visualHostActive&&!document.hidden;
  bgPaused=true;document.body.classList.add('bg-paused');wallVisibility(false);
  if(!visible){stopTransientMotions();settleOfflineCardForBackground();settleOfflineIndicatorForBackground();return;}
  // Restore the lightweight time display promptly; heavy visual work still waits.
  visualSeekTimer=setTimeout(()=>{visualSeekTimer=0;if(visualHostActive&&!document.hidden&&S.cur&&seeking===null)paintSeek(curTime(),curDur()||(S.tracks.get(S.cur)?.duration||0));},80);
  health?.hold('resume',700);
  if(actx&&S.playing&&['suspended','interrupted'].includes(actx.state))actx.resume().catch(()=>{});
  visualResumeTimer=setTimeout(()=>{
    visualResumeTimer=0;if(!visualHostActive||document.hidden)return;
    bgPaused=false;document.body.classList.remove('bg-paused');
    vibe.lt=0;wallVisibility(true);visualStamp='';kickLoop();
  },550);
}
window.pulseVis=vis=>{visualHostActive=vis===true;health?.event(vis?'lifecycle:resume':'lifecycle:pause');syncVisualActivity();};
window.pulseBack = () => {
  if ($('#ctx').classList.contains('show')) { closeContextMenu(); return true; }
  if (fsOpen) { fsClose(); return true; }
  if ($('#modalBg').classList.contains('show')) { if (!$('#modal').dataset.busy) closeModal(); return true; }
  if ($('#lyr').classList.contains('show')) { toggleLyrics(false); return true; }
  if (qpOpen()) { toggleQP(false); return true; }
  if ($('#immersive').classList.contains('show')) { toggleImm(false); return true; }
  if (document.body.classList.contains('sheet')) { setPlayerSheet(false); return true; }
  if ((S.view.name === 'playlist' || S.view.name === 'liked') && isMobile()) { go2({ name: 'playlists' }); return true; }
  if (S.view.name !== 'home') { go2({ name: 'home' }); return true; }
  return false;
};
$('#bar').addEventListener('click', e => { if (isMobile() && !document.body.classList.contains('sheet') && !e.target.closest('button,.range')) setPlayerSheet(true); });
$('#npClose').onclick = () => setPlayerSheet(false);
new ResizeObserver(() => { if (document.body.classList.contains('sheet')) document.documentElement.style.setProperty('--barH', $('#bar').offsetHeight + 'px'); }).observe($('#bar'));
new MutationObserver(() => { if (document.body.classList.contains('sheet')) document.documentElement.style.setProperty('--barH', $('#bar').offsetHeight + 'px'); }).observe(document.body, { attributes: true, attributeFilter: ['class'] });
// Mobile sheets share one compositor-only motion path for buttons, Back and touch.
const sheetMotion = { generation: 0, closing: false, animations: [] };
function stopSheetMotion() { sheetMotion.animations.forEach(a => a.cancel()); sheetMotion.animations = []; }
function setPlayerSheet(on, fromY = 0) {
  const body = document.body, open = body.classList.contains('sheet');
  if (!isMobile()) { if (!on) body.classList.remove('sheet'); return; }
  if ((on && open && !sheetMotion.closing) || (!on && !open)) return;
  const generation = ++sheetMotion.generation, np = $('#np'), bar = $('#bar');
  stopSheetMotion(); sheetMotion.closing = !on;
  [np, bar].forEach(el => { el.style.transform = ''; });
  const done = () => {
    if (generation !== sheetMotion.generation) return;
    if (!on) body.classList.remove('sheet');
    sheetMotion.closing = false; stopSheetMotion();
  };
  if (on) body.classList.add('sheet');
  if (!motionAllowed()) { done(); return; }
  if(on){ motionParts(np, '.np-top,.np-meta,.np-tools', 3, 34, 'player'); }
  const options = { duration: on ? 340 : 260, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' };
  sheetMotion.animations = on ? [
    np.animate([{ transform: 'translate3d(0,35%,0)', opacity: .65 }, { transform: 'translate3d(0,0,0)', opacity: 1 }], options),
    bar.animate([{ transform: 'translate3d(0,36px,0)', opacity: .4 }, { transform: 'translate3d(0,0,0)', opacity: 1 }], options)
  ] : [np, bar].map(el => el.animate([
    { transform: `translate3d(0,${Math.max(0, fromY)}px,0)` },
    { transform: `translate3d(0,${innerHeight}px,0)` }
  ], options));
  Promise.all(sheetMotion.animations.map(a => a.finished)).then(done, () => {});
}
{
  const panel = $('#qPanel'), np = $('#np'), bar = $('#bar'), list = $('#qpList');
  const ignored = 'button,a,input,textarea,select,.range,.qh,[contenteditable],video,iframe';
  let gesture = null, frame = 0, suppressClickUntil = 0, settling = [];
  const stopSettling = () => { settling.forEach(a => a.cancel()); settling = []; };
  const clearPlayerDrag = () => { document.body.classList.remove('player-dragging'); np.style.transform = ''; bar.style.transform = ''; };
  function settleQueue(on) {
    // Flush the finger position once, then let the existing sheet transition finish it.
    void panel.offsetHeight;
    panel.classList.remove('gesture-dragging');
    if (qpOpen() !== on) toggleQP(on);
    panel.style.transform = '';
  }
  function paintGesture() {
    frame = 0; const g = gesture; if (!g?.mode) return;
    if (g.mode === 'collapse') {
      const y = Math.max(0, g.dy);
      np.style.transform = bar.style.transform = `translate3d(0,${y}px,0)`;
    } else {
      const y = g.mode === 'openQueue' ? Math.max(0, g.height + g.dy) : Math.max(0, g.dy);
      panel.style.transform = `translate3d(0,${y}px,0)`;
    }
  }
  function finishGesture(cancelled = false) {
    const g = gesture; if (!g) return;
    if (frame) { cancelAnimationFrame(frame); frame = 0; }
    paintGesture(); gesture = null;
    if (!g.mode) return;
    suppressClickUntil = performance.now() + 350;
    const distance = g.mode === 'openQueue' ? -g.dy : g.dy;
    const velocity = g.mode === 'openQueue' ? -g.velocity : g.velocity;
    const commit = !cancelled && (distance >= 88 || (distance >= 32 && velocity > .55 && performance.now() - g.lastTime < 120));
    if (g.mode === 'openQueue') settleQueue(commit);
    else if (g.mode === 'closeQueue') settleQueue(!commit);
    else {
      clearPlayerDrag();
      if (commit) setPlayerSheet(false, g.dy);
      else if (navAnimOK()) {
        settling = [np, bar].map(el => el.animate([
          { transform: `translate3d(0,${Math.max(0, g.dy)}px,0)` }, { transform: 'translate3d(0,0,0)' }
        ], { duration: 250, easing: 'cubic-bezier(.2,.8,.2,1)' }));
        Promise.all(settling.map(a => a.finished)).then(() => { settling = []; }, () => {});
      }
    }
  }
  function start(e, surface) {
    if (e.touches.length !== 1) { finishGesture(true); return; }
    if (!isMobile() || sheetMotion.closing || sheetMotion.animations.length || e.target.closest(ignored) || qDrag) return;
    if (gesture) { finishGesture(true); return; }
    if (surface !== 'queue' && qpOpen()) return;
    const full = document.body.classList.contains('sheet');
    if (surface === 'player' && !full) return;
    if (surface === 'queue' && !qpOpen()) return;
    if (surface === 'queue' && e.target.closest('#qpList') && list.scrollTop > 0) return;
    stopSettling();
    const t = e.touches[0], now = performance.now();
    gesture = { surface, full, id: t.identifier, x: t.clientX, y: t.clientY,
      dy: 0, velocity: 0, lastTime: now, mode: '', rejected: false, height: 0 };
  }
  function move(e) {
    const g = gesture; if (!g) return;
    if (e.touches.length !== 1) { finishGesture(true); return; }
    const t = [...e.touches].find(t => t.identifier === g.id); if (!t) return;
    const dx = t.clientX - g.x, dy = t.clientY - g.y, now = performance.now();
    const velocity = (dy - g.dy) / Math.max(8, now - g.lastTime);
    g.velocity = velocity; g.lastTime = now; g.dy = dy;
    if (g.rejected) return;
    if (!g.mode) {
      if (Math.abs(dx) > 12 && Math.abs(dx) >= Math.abs(dy)) { g.rejected = true; return; }
      if (Math.abs(dy) < 12 || Math.abs(dy) < Math.abs(dx) * 1.25) return;
      if (g.surface === 'queue') {
        if (dy < 0) { g.rejected = true; return; }
        g.mode = 'closeQueue'; panel.classList.add('gesture-dragging');
      } else if (dy < 0) {
        g.mode = 'openQueue'; g.height = panel.getBoundingClientRect().height || innerHeight;
        panel.classList.add('gesture-dragging'); panel.style.transform = `translate3d(0,${g.height}px,0)`;
        toggleQP(true);
      } else if (g.full && np.scrollTop <= 0) {
        g.mode = 'collapse'; document.body.classList.add('player-dragging');
      } else { g.rejected = true; return; }
    }
    if (e.cancelable) e.preventDefault();
    if (!frame) frame = requestAnimationFrame(paintGesture);
  }
  for (const [el, surface] of [[np, 'player'], [bar, 'bar'], [panel, 'queue']]) {
    el.addEventListener('touchstart', e => start(e, surface), { passive: true });
    el.addEventListener('touchmove', move, { passive: false });
    el.addEventListener('touchend', e => {
      if (gesture && [...e.changedTouches].some(t => t.identifier === gesture.id)) finishGesture();
    }, { passive: true });
    el.addEventListener('touchcancel', () => finishGesture(true), { passive: true });
    el.addEventListener('click', e => {
      if (performance.now() < suppressClickUntil) { e.preventDefault(); e.stopImmediatePropagation(); }
    }, true);
  }
  addEventListener('resize', () => {
    finishGesture(true);
    if (!isMobile()) { ++sheetMotion.generation; stopSheetMotion(); sheetMotion.closing = false; document.body.classList.remove('sheet'); }
  });
  document.addEventListener('visibilitychange', () => { if (document.hidden) finishGesture(true); });
}

$('#btnAddMobile').onclick = () => {
  modal(`<h3>Добавить музыку</h3><p>Откуда добавить?</p><div class="add-choice"><button class="btn pri" data-l>${ICON.plus}Свои файлы</button><button class="btn" data-y>${ICON.yt}YouTube</button><button class="btn" data-p>${ICON.plus}Новый плейлист</button></div>`, m => {
    m.querySelector('[data-l]').onclick = () => { closeModal(); fileIn.click(); };
    m.querySelector('[data-y]').onclick = () => { closeModal(); setTimeout(() => openYTModal(), 260); };
    m.querySelector('[data-p]').onclick = () => { closeModal(); setTimeout(() => newPlaylist(), 260); };
  });
};

/* ================= LYRICS (LRCLIB · synced karaoke) ================= */
const LY = { id:null, lines:null, plain:null, state:'idle', idx:-1, userScroll:0, src:'', request:0, record:null, delay:0 };
const lyricFlights=new Map(), lyricEpochs=new Map(), lyricTiming=new Map(), lyricJobs=new Set();
function cancelUnusedLyricLoads(){
  const used=$('#lyr').classList.contains('show') || vibe.active===true;
  for(const j of lyricJobs) if(!used || j.id!==S.cur){j.controller.abort();if(lyricFlights.get(j.flight)===j.promise)lyricFlights.delete(j.flight);}
}
const LYR_CACHE_VERSION=5;
function lyrUI(ru,en,uk){const lang=S.cfg.lang||(typeof window!=='undefined'?window.I18N?.lang:'ru');return lang==='en'?en:lang==='uk'?uk:ru;}
function lyrVariant(text) {
  const raw=String(text||'').toLowerCase(), versions=[];
  if (/\b(sped(?:\s*up)?|speed\s*up|nightcore)\b|ускоренн/.test(raw)) versions.push('fast');
  if (/\b(slowed|slowed\s*(?:\+|and|&)?\s*reverb)\b|замедленн/.test(raw)) versions.push('slow');
  const parts=[...raw.matchAll(/[\[(]([^\])]+)[\])]/g)].map(m=>m[1]);
  const suffix=raw.match(/\s[-–—]\s(.+)$/);if(suffix)parts.push(suffix[1]);
  for(const [key,re] of [['live',/\blive\b|концерт/],['remix',/\bremix\b|ремикс/],['acoustic',/\bacoustic\b/],['radio',/\bradio\s*(edit|version)\b/],['extended',/\bextended\b/],['karaoke',/\b(karaoke|instrumental)\b/],['cover',/\bcover\b/]])if(parts.some(s=>re.test(s)))versions.push(key);
  return versions.sort().join(',');
}
function lyrClean(t) {
  const strip=x=>String(x||'').replace(/\s*[\(\[](feat|ft|prod|при уч|official|lyric|audio|video|клип|mood|visual|hd|4k)[^\)\]]*[\)\]]/ig,'').replace(/\s+(feat|ft)\.?\s.+$/i,'').replace(/\s*[|｜].*$/,'').replace(/["«»“”]/g,'').trim();
  let title=strip(t.title).replace(/\s*[-–—]\s*(?:official\s*)?(?:audio|music\s*video|lyrics?|visuali[sz]er|hd|4k)\s*$/i,'').trim(),artist=lyrPrimary(t.artist);
  const m=title.match(/^(.+?)\s+[-–—]\s+(.+)$/);
  if(m){const a=lyrPrimary(strip(m[1])),same=lyrNorm(a)===lyrNorm(artist),suffix=/^(?:slowed.*|sped.*|nightcore.*|live(?:\s+(?:at|in|from).*)?|remix|acoustic|radio\s+edit|extended(?:\s+mix)?)$/i.test(m[2].trim());if(same||(!suffix&&(!artist||artist==='YouTube'||lyrNorm(a).includes(lyrNorm(artist))||lyrNorm(artist).includes(lyrNorm(a))||t.kind==='yt'))){title=strip(m[2]);artist=a;}}
  return {title,artist,variant:lyrVariant(t.title)};
}
function lyrNorm(x){return String(x||'').toLowerCase().normalize('NFKD').replace(/[\u0300-\u036f]/g,'').replace(/ё/g,'е').replace(/[^\p{L}\p{N}]+/gu,' ').trim();}
function lyrSim(a,b){a=lyrNorm(a);b=lyrNorm(b);if(!a||!b)return 0;if(a===b)return 1;if(a.includes(b)||b.includes(a))return Math.min(a.length,b.length)/Math.max(a.length,b.length)*.4+.55;const A=new Set(a.split(' ')),B=new Set(b.split(' '));let n=0;for(const w of A)if(B.has(w))n++;return n/Math.max(A.size,B.size);}
function parseLRC(txt) {
  const input=String(txt||''),out=[];let offset=0;
  for(const m of input.matchAll(/\[offset\s*:\s*([+-]?\d+)\s*\]/gi))offset=Number(m[1])/1000;
  // LRC offset: positive brings the lyric forward; UI delay uses the inverse sign.
  for(const raw of input.split(/\r?\n/)){
    const tags=[...raw.matchAll(/\[(\d{1,4}):(\d{1,2})(?:[.:](\d{1,3}))?\]/g)];if(!tags.length)continue;
    const text=raw.replace(/\[[^\]]*\]/g,'').replace(/<\d+:\d+(?:\.\d+)?>/g,'').trim();
    // Enhanced LRC carries real word timestamps. Never infer word timing from line length.
    const words=[];
    for(const m of raw.matchAll(/<(\d{1,4}):(\d{1,2})(?:\.(\d{1,3}))?>([^<]*)/g)){
      const t=Number(m[1])*60+Number(m[2])+(m[3]?Number('0.'+m[3]):0)-offset;
      if(Number(m[2])<60&&m[4]&&(!words.length||t>=words[words.length-1].t))words.push({t:Math.max(0,t),text:m[4]});
    }
    for(const m of tags){if(Number(m[2])>=60)continue;const t=Number(m[1])*60+Number(m[2])+(m[3]?Number('0.'+m[3]):0)-offset;if(Number.isFinite(t))out.push({t:Math.max(0,t),text,...(tags.length===1&&words.length>1?{words}: {})});}
  }
  return out.sort((a,b)=>a.t-b.t);
}
function lyricIndex(lines,time){let lo=0,hi=lines.length;while(lo<hi){const mid=(lo+hi)>>1;if(lines[mid].t<=time)lo=mid+1;else hi=mid;}return lo-1;}
function lyrDuration(t){const d=D();const actual=t?.id===S.cur&&d.track===t.id?Number(dDur(d)):0;const value=actual>0&&Number.isFinite(actual)?actual:Number(t?.duration);return Number.isFinite(value)&&value>0?value:0;}
function lyrIdentity(t){return JSON.stringify([String(t.title||''),String(t.artist||''),String(t.album||''),Math.round(lyrDuration(t))]);}
function lyrCacheKey(t){return 'lyr3:'+(t.ytId||t.id);}
function lyrSource(r){return String(r?.providerId||r?.name||'')+':'+hash(r?.synced||'')+':'+String(r?.synced||'').length;}
function lyrPrimary(x){return String(x||'').replace(/\s*-\s*Topic$/i,'').replace(/VEVO$/i,'').split(/\s*(?:,|;|&|•|\sи\s|\band\b|\bfeat\.?|\bft\.?|\bfeaturing)\s*|\s+[x×]\s+/i)[0].trim();}
function lyrArtistMatch(candidate,wanted){const a=lyrNorm(lyrPrimary(candidate)),b=lyrNorm(lyrPrimary(wanted));return a&&a===b?1:0;}

function lyrTimingSafe(x,want,dur) {
  if(!want.artist||want.artist==='YouTube')return false;
  if(lyrSim(x.trackName,want.title)<.72||(want.artist&&want.artist!=='YouTube'&&!lyrArtistMatch(x.artistName,want.artist)))return false;
  const ld=Number(x.duration);if(!Number.isFinite(ld)||ld<=0||!dur||Math.abs(ld-dur)>2)return false;
  if(lyrVariant(x.trackName)!==(want.variant||''))return false;
  const lines=parseLRC(x.syncedLyrics||'');return lines.length>2&&lines.every(l=>l.t<=ld+2);
}
function lrcScore(x,want,dur){
  if(!x||x.instrumental||!(x.syncedLyrics||x.plainLyrics))return -1;
  const ts=lyrSim(x.trackName,want.title);if(ts<.72)return -1;
  const known=want.artist&&want.artist!=='YouTube',as=known?lyrArtistMatch(x.artistName,want.artist):.5;
  // A same-title song by a different artist is NOT made safe by matching duration.
  if(known&&as<.6)return -1;
  if(lyrVariant(x.trackName)!==(want.variant||''))return -1;
  const ld=Number(x.duration);if(dur&&ld>0&&Math.abs(ld-dur)>2)return -1;
  return ts*2+as*1.5+(x.syncedLyrics&&lyrTimingSafe(x,want,dur)?4:0)+(dur&&ld>0?1-Math.abs(ld-dur)/3:0);
}
function lrcPick(list,dur,want){if(!Array.isArray(list))return null;let best=null,bs=2.4;for(const x of list){const score=lrcScore(x,want,dur);if(score>bs){bs=score;best=x;}}return best;}
async function lrcGet(url,signal){const ac=new AbortController(),abort=()=>ac.abort(),timer=setTimeout(abort,12000);if(signal?.aborted)abort();else signal?.addEventListener('abort',abort,{once:true});try{const r=await fetch(url,{signal:ac.signal});if(r.status===404)return null;if(!r.ok)throw new Error('LRCLIB '+r.status);return await r.json();}finally{clearTimeout(timer);signal?.removeEventListener('abort',abort);}}
function lyricCheckAbort(signal){if(signal.aborted)throw new DOMException('Lyrics cancelled','AbortError');}
function lyricRecord(x,t,manual=false){
  const want=lyrClean(t),safe=lyrTimingSafe(x,want,lyrDuration(t)),timed=parseLRC(x.syncedLyrics||'').length>2,accepted=safe||(manual&&timed);
  return {v:LYR_CACHE_VERSION,signature:lyrIdentity(t),at:Date.now(),synced:accepted?x.syncedLyrics||'':'',plain:x.plainLyrics||String(x.syncedLyrics||'').replace(/\[[^\]]*\]/g,'').replace(/<\d+:\d+(?:\.\d+)?>/g,''),name:`${x.artistName||''} — ${x.trackName||''}`,ld:Number(x.duration)||0,providerId:x.id||null,manual,timingReason:accepted&&!safe?'Таймкоды выбраны вручную: версия может отличаться. Сдвиг исправляет задержку, но не разницу темпа.':x.syncedLyrics&&!safe?'Для этой записи нет подтверждённых таймкодов.':''};
}
async function lyrLoad(t,force=false){
  const key=lyrCacheKey(t),signature=lyrIdentity(t),flight=key+'|'+signature;
  if(!force&&lyricFlights.has(flight))return lyricFlights.get(flight);
  const epoch=(lyricEpochs.get(key)||0)+1;lyricEpochs.set(key,epoch);
  const controller=new AbortController(),signal=controller.signal,entry={id:t.id,flight,controller,promise:null};lyricJobs.add(entry);
  const job=(async()=>{
    if(!force){const cached=await DB.get('kv',key).catch(()=>null);lyricCheckAbort(signal);if(cached?.v===LYR_CACHE_VERSION&&cached.signature===signature&&Date.now()-(cached.at||0)<(cached.none||!cached.synced?.trim()? .25 : 30)*864e5)return cached;}
    const want=lyrClean(t),{title,artist}=want,dur=lyrDuration(t);let hit=null;
    if(artist&&title&&artist!=='YouTube'){
      const record=await lrcGet(`https://lrclib.net/api/get?artist_name=${encodeURIComponent(artist)}&track_name=${encodeURIComponent(title)}${t.album?'&album_name='+encodeURIComponent(t.album):''}${dur?'&duration='+Math.round(dur):''}`,signal).catch(()=>null);lyricCheckAbort(signal);
      if(lrcScore(record,want,dur)>2.4)hit=record;
    }
    if(!hit||!lyrTimingSafe(hit,want,dur)){
      const list=await lrcGet(`https://lrclib.net/api/search?track_name=${encodeURIComponent(title)}${artist&&artist!=='YouTube'?'&artist_name='+encodeURIComponent(artist):''}`,signal).catch(()=>[]);lyricCheckAbort(signal);
      const timed=lrcPick((Array.isArray(list)?list:[]).filter(x=>lyrTimingSafe(x,want,dur)),dur,want);hit=timed||hit||lrcPick(list,dur,want);
    }
    if(!hit||!lyrTimingSafe(hit,want,dur)){
      const base=title.replace(/\s*[\[(][^\])]*(?:slowed|sped|nightcore)[^\])]*[\])]/ig,'').replace(/\s+[-–—]\s+(?:slowed|sped|nightcore).*$/i,'').trim();
      const list=await lrcGet(`https://lrclib.net/api/search?q=${encodeURIComponent((artist&&artist!=='YouTube'?artist+' ':'')+base)}`,signal).catch(()=>[]);lyricCheckAbort(signal);
      const timed=lrcPick((Array.isArray(list)?list:[]).filter(x=>lyrTimingSafe(x,want,dur)),dur,want);hit=timed||hit||lrcPick(list,dur,want);
    }
    let record=hit?lyricRecord(hit,t):{v:LYR_CACHE_VERSION,signature,none:true,at:Date.now()};
    if(record.none&&t.ytId&&nativeOK())try{const y=await ytmLyrics(t.ytId,signal);if(y)record={v:LYR_CACHE_VERSION,signature,at:Date.now(),synced:'',plain:y.plain,name:`YouTube Music${y.source?' · '+y.source:''}`};}catch{}
    // Cancelled work must not publish a negative or stale cache entry.
    lyricCheckAbort(signal);
    record.signature=signature;
    if(lyricEpochs.get(key)===epoch)await saveKV(key,record).catch(()=>{});
    return record;
  })();
  entry.promise=job;lyricFlights.set(flight,job);try{return await job;}finally{lyricJobs.delete(entry);if(lyricFlights.get(flight)===job)lyricFlights.delete(flight);}
}
async function lyrReadDelay(t,record){
  // Provider timestamps already reference the playback clock. Never carry an old manual shift.
  return 0;
}
// Interpolate only between repeated iframe timestamps and only while YouTube
// reports PLAYING. Bounded extrapolation avoids drifting through buffering;
// local audio uses the media element's own high-resolution clock unchanged.
let lyricsClockAnchor = null;
function lyrClock(){
  if(resumePending?.id===S.cur){lyricsClockAnchor=null;return resumePending.position;}
  const d=D();if(d.track!==S.cur||d.playEpoch!==(playTrack.tok||0)||!d.lyricsReady){lyricsClockAnchor=null;return 0;}
  const raw=Math.max(0,Number(dTime(d))||0);
  if(d.kind!=='yt'||!S.playing){lyricsClockAnchor=null;return raw;}
  let playing=false,rate=1;try{playing=d.yt.getPlayerState()===1;rate=Number(d.yt.getPlaybackRate?.())||1;}catch{}
  if(!playing){lyricsClockAnchor=null;return raw;}
  const now=performance.now(),a=lyricsClockAnchor, speed=Math.max(0,rate);
  if(!a||a.deck!==d||a.token!==d.token||a.rate!==rate){lyricsClockAnchor={deck:d,token:d.token,raw,rate,base:raw,last:raw,at:now};return raw;}
  let time=a.base+Math.min(.75,Math.max(0,(now-a.at)/1000))*speed;
  if(raw!==a.raw){
    const delta=raw-time;
    // Genuine seek or discontinuity: follow the media, not an old estimate.
    if(raw<a.raw-.02||Math.abs(delta)>.75)time=raw;
    else time=Math.max(a.last,time+Math.max(-.03,Math.min(.03,delta)));
    a.raw=raw;a.base=time;a.at=now;
  }
  const duration=dDur(d);time=duration>0?Math.min(time,duration):time;a.last=time;return time;
}
function lyricTime(delay=0){return lyrClock()-delay;}
function lyricsSelected(id){
  if(LY.id===id&&LY.state!=='load')return;
  LY.request++;LY.id=id;LY.lines=LY.plain=null;LY.record=null;LY.src='';LY.idx=-1;LY.userScroll=0;LY.delay=0;LY.state='load';
  if($('#lyr').classList.contains('show')){lyrPaintHead();lyrRender();}
  vibe.lyrRequest=(vibe.lyrRequest||0)+1;vibe.lyrId=null;vibe.lines=null;vibe.li=-2;cancelUnusedLyricLoads();
}
function lyricsDurationChanged(id){if(S.cur!==id)return;vibe.lyrId=null;if($('#lyr').classList.contains('show'))lyrFetch();}
function toggleLyrics(on){const el=$('#lyr'),wasOpen=el.classList.contains('show');on=on??!wasOpen;el.classList.toggle('show',on);document.body.classList.toggle('lyr-on',on);if(on){if(!wasOpen)motionParts(el,'.lyr-head,.lyr-foot',2,45,'lyrics');lyrPaintHead();if(LY.id!==S.cur||LY.state==='load'||LY.state==='idle')lyrFetch();else lyrRender();}else{LY.request++;if(LY.state==='load')LY.state='idle';cancelUnusedLyricLoads();}}
function lyrOnTrack(){if($('#lyr').classList.contains('show')){lyrPaintHead();lyrFetch();}}
function lyrPaintHead(){const t=S.tracks.get(S.cur);for(const id of ['lyrTitle','lyrArtist']){const el=$('#'+id);if(t)el.setAttribute('translate','no');else el.removeAttribute('translate');}$('#lyrTitle').textContent=t?t.title:'Ничего не играет';$('#lyrArtist').textContent=t?t.artist:'';const c=coverCSS(t,true);$('#lyrArt').setAttribute('style',c);$('#lyrBg').setAttribute('style',c);}
async function lyrFetch(force=false){
  const request=++LY.request,t=S.tracks.get(S.cur);LY.id=S.cur;LY.lines=LY.plain=null;LY.idx=-1;LY.src='';LY.record=null;LY.delay=0;LY.userScroll=0;
  if(!t){LY.state='none';return lyrRender();}LY.state='load';lyrRender();
  try{
    const record=await lyrLoad(t,force),delay=await lyrReadDelay(t,record);
    if(request!==LY.request||S.cur!==t.id)return;
    LY.record=record;LY.delay=delay;LY.src=record.name||'';
    if(record.none)LY.state='none';else{const lines=parseLRC(record.synced);if(lines.length>2){LY.lines=lines;LY.state='sync';}else{LY.plain=record.plain||'';LY.state='plain';}}
  }catch{if(request!==LY.request||S.cur!==t.id)return;LY.state='err';}
  lyrRender();
}
function lyrSyncPaint(){
  $('#lyrSync').hidden=true;$('#lyrTiming').hidden=true;$('#lyrFind').hidden=true;
}
// Display-only karaoke sweep. Plain LRC supplies line bounds, not word/phoneme times.
// Enhanced LRC retains the provider's real word boundaries; no synthetic word timestamps.
function lyricFill(time,start,end){
  if(!Number.isFinite(time)||!Number.isFinite(start))return 0;
  if(!Number.isFinite(end)||end<=start)return time>=start?1:0;
  return Math.max(0,Math.min(1,(time-start)/(end-start)));
}
function lyricLineEnd(lines,index,duration){
  const start=lines[index].t;
  for(let j=index+1;j<lines.length;j++)if(lines[j].t>start)return lines[j].t;
  return Number.isFinite(duration)&&duration>start?duration:start;
}
function lyricLineHTML(line){
  if(line.words)return line.words.map(w=>`<span class="ly-word ly-run">${esc(w.text)}</span>`).join('');
  return (line.text.match(/\S+\s*|\s+/gu)||[]).map(text=>`<span class="ly-run" data-units="${Array.from(text).length}">${esc(text)}</span>`).join('');
}
function lyricSetFill(span,progress){
  const value=(Math.max(0,Math.min(1,progress))*100).toFixed(3)+'%';
  if(span.style.getPropertyValue('--ly-fill')!==value)span.style.setProperty('--ly-fill',value);
  span.classList.toggle('complete',progress>=1);
}
const lyricRunCache = new WeakMap();
function lyricPaintFill(el,line,time,end,progress=lyricFill(time,line.t,end)){
    let cache=lyricRunCache.get(el);
    if(!cache || cache.line!==line){const runs=[...el.querySelectorAll(line.words?'.ly-word':'.ly-run')];cache={line,runs,total:runs.reduce((sum,span)=>sum+Number(span.dataset?.units||0),0)};lyricRunCache.set(el,cache);}
    if(line.words)cache.runs.forEach((span,j)=>{
      span.classList.toggle('sung',time>=line.words[j].t);
      lyricSetFill(span,lyricFill(time,line.words[j].t,line.words[j+1]?.t??end));
    });
    else {
      const {runs,total}=cache;let consumed=0;
      for(const span of runs){const units=Number(span.dataset.units||0);lyricSetFill(span,units?(progress*total-consumed)/units:0);consumed+=units;}
    }
}
function lyrRender(){
  const box=$('#lyrLines'),state=LY.state;
  $('#lyrSrc').textContent=LY.src&&(state==='sync'||state==='plain')?`${window.I18N?.tr('Текст:')||'Текст:'} ${/^YouTube Music/.test(LY.src)?'':'LRCLIB · '}${LY.src}${state==='plain'?' · '+(window.I18N?.tr('без синхронизации')||'без синхронизации'):''}${LY.record?.timingReason?' · '+lyrUI('Для этой записи нет подтверждённых таймкодов.','Verified timing is unavailable for this recording.','Для цього запису немає підтверджених таймкодів.'):''}`:(window.I18N?.tr('Тексты: LRCLIB')||'Тексты: LRCLIB');
  if(state==='load')box.innerHTML='<div class="lyr-msg"><span class="spin"></span>Ищу текст…</div>';
  else if(state==='none'||state==='err')box.innerHTML=`<div class="lyr-msg">${state==='err'?'Нет связи с базой текстов<small>Проверьте подключение к интернету</small>':lyrUI('Текст подходящей версии пока не найден','Lyrics for this recording have not been found yet','Текст для цієї версії поки не знайдено')}<button class="btn" data-lyr="reload">Обновить поиск</button></div>`;
  else if(state==='plain')box.innerHTML='<div class="lyr-plain">'+esc(LY.plain).split(/\n/).map(l=>`<p>${l||'&nbsp;'}</p>`).join('')+'</div><div class="lyr-plain-action"><small>'+lyrUI('Для этой записи пока доступен текст без синхронизации.','Only unsynced lyrics are currently available for this recording.','Для цього запису поки доступний текст без синхронізації.')+'</small></div>';
  else if(state==='sync')box.innerHTML='<div class="lyr-pad"></div>'+LY.lines.map((line,i)=>`<p dir="auto" class="ll${line.text?'':' gap'}" data-li="${i}">${line.text?lyricLineHTML(line):'<i></i><i></i><i></i>'}</p>`).join('')+'<div class="lyr-pad"></div>';
  $('#lyrScroll').scrollTop=0;LY.idx=-1;lyrSyncPaint();if(state==='sync')lyrTick(true);
}
let lyrLast=0;
function lyrTick(force){
  if(LY.id!==S.cur||LY.state!=='sync'||!LY.lines)return;
  const now=performance.now();lyrLast=now;
  const time=lyricTime(LY.delay),lines=LY.lines,i=lyricIndex(lines,time),box=$('#lyrLines');
  if(i!==LY.idx||force){
    const old=box.querySelector('.ll.on');if(old){old.classList.remove('on');old.style.removeProperty('--p');}
    box.querySelectorAll('.ll.past').forEach(x=>+x.dataset.li>=i&&x.classList.remove('past'));
    for(let k=Math.max(0,i-6);k<i;k++)box.children[k+1]?.classList.add('past');
    LY.idx=i;const el=i>=0?box.children[i+1]:null;if(el)el.classList.add('on');
    if(Date.now()-LY.userScroll>3500){const sc=$('#lyrScroll'),target=el?el.offsetTop-sc.clientHeight*.38+el.offsetHeight/2:0;sc.scrollTo({top:Math.max(0,target),behavior:force?'auto':'smooth'});}
  }
  const el=i>=0&&box.children[i+1];if(el){
    const line=lines[i],end=lyricLineEnd(lines,i,LY.record?.ld||lyrDuration(S.tracks.get(S.cur))),progress=lyricFill(time,line.t,end);
    el.style.setProperty('--p',(progress*100).toFixed(3)+'%');
    lyricPaintFill(el,line,time,end,progress);
  }
}
function lyrShift(delta){
  const t=S.tracks.get(S.cur);if(!t||LY.id!==S.cur||LY.state!=='sync')return;
  LY.delay=delta===null?0:Math.max(-120,Math.min(120,Math.round((LY.delay+delta)*10)/10));
  const key='lyrTiming:'+(t.ytId||t.id),pref={source:lyrSource(LY.record),delay:LY.delay};lyricTiming.set(key,pref);saveKV(key,pref).catch(()=>{});
  if(vibe.lyrId===S.cur){vibe.lyrDelay=LY.delay;vibe.li=-2;}LY.userScroll=0;lyrSyncPaint();lyrTick(true);
}
['wheel','touchmove'].forEach(event=>$('#lyrScroll').addEventListener(event,()=>LY.userScroll=Date.now(),{passive:true}));
$('#lyrLines').addEventListener('click',e=>{
  const line=e.target.closest('.ll');if(line&&LY.id===S.cur&&LY.lines){seekTo(Math.max(0,LY.lines[Number(line.dataset.li)].t+LY.delay));LY.userScroll=0;if(!S.playing)togglePlay();return;}
  if(e.target.closest('[data-lyr="find"]'))lyrFind();
  if(e.target.closest('[data-lyr="reload"]'))lyrFetch(true);
});
$('#lyrClose').onclick=()=>toggleLyrics(false);$('#lyrFind').onclick=()=>lyrFind();
$('#lyrPlay').onclick=togglePlay;$('#lyrNext').onclick=()=>next();$('#lyrPrev').onclick=prev;
$('#lyrSync').onclick=()=>{$('#lyrTiming').hidden=!$('#lyrTiming').hidden;lyrSyncPaint();};
$('#lyrTiming').onclick=e=>{const b=e.target.closest('[data-lyr-shift]');if(b)lyrShift(b.dataset.lyrShift==='reset'?null:Number(b.dataset.lyrShift));if(e.target.closest('[data-lyr="reload"]')){vibe.lyrRequest=(vibe.lyrRequest||0)+1;vibe.lyrId=null;lyrFetch(true);}};
function lyrFind(){
  const t=S.tracks.get(S.cur);if(!t)return;const clean=lyrClean(t);
  modal(`<h3>Найти текст</h3><p>Выбирайте ту же версию записи. Для другой версии можно включить её таймкоды вручную, но подсветка может не совпадать со звуком.</p><input class="inp" id="lyQ" value="${esc((clean.artist&&clean.artist!=='YouTube'?clean.artist+' ':'')+clean.title)}"><div class="ly-res" id="lyRes"></div><div class="row"><button class="btn" data-x>Закрыть</button><button class="btn pri" data-ok>${ICON.search}Искать</button></div>`,m=>{
    const query=m.querySelector('#lyQ'),results=m.querySelector('#lyRes');let list=[],sequence=0;
    const go=async()=>{const request=++sequence;results.innerHTML='<div class="hint"><span class="spin"></span> Ищу…</div>';let found;try{found=await lrcGet('https://lrclib.net/api/search?q='+encodeURIComponent(query.value.trim()));}catch{if(request===sequence)results.innerHTML='<div class="hint">Нет связи с LRCLIB</div>';return;}if(request!==sequence||!m.isConnected)return;list=(Array.isArray(found)?found:[]).filter(x=>x.syncedLyrics||x.plainLyrics).slice(0,12);results.innerHTML=list.length?list.map((x,i)=>{const safe=lyrTimingSafe(x,clean,lyrDuration(t));return `<button class="ly-it" data-i="${i}"><b>${esc(x.trackName)}</b><small>${esc(x.artistName)}${x.duration?' · '+fmt(x.duration):''}</small><span class="${x.syncedLyrics?'syn':''}">${x.syncedLyrics?(safe?'КАРАОКЕ':'ТАЙМКОДЫ · проверить версию'):'ТЕКСТ · без таймкодов'}</span></button>`;}).join(''):'<div class="hint">Ничего не найдено</div>';};
    m.querySelector('[data-x]').onclick=closeModal;m.querySelector('[data-ok]').onclick=go;query.onkeydown=e=>{if(e.key==='Enter')go();};
    results.onclick=async e=>{const b=e.target.closest('.ly-it'),x=b&&list[Number(b.dataset.i)];if(!x)return;if(x.syncedLyrics&&!lyrTimingSafe(x,clean,lyrDuration(t))&&!confirm('Версия, исполнитель или длительность отличаются. Включить выбранные таймкоды? Подсветка может не совпадать. Сдвиг не исправляет разницу темпа.'))return;if(S.cur!==t.id){closeModal();return toast('Трек сменился — откройте поиск текста заново');}const key=lyrCacheKey(t);lyricEpochs.set(key,(lyricEpochs.get(key)||0)+1);lyricFlights.delete(key+'|'+lyrIdentity(t));LY.request++;vibe.lyrRequest=(vibe.lyrRequest||0)+1;vibe.lyrId=null;const record=lyricRecord(x,t,true);await saveKV(key,record).catch(()=>{});closeModal();LY.id=null;toggleLyrics(true);};
    go();
  });
}

/* ================= LISTENING STATS · "Итоги" ================= */
const ST = { d: {}, m: {}, since: 0 }; // d: day -> { k: [secs, plays], _h: [24 hours secs] } · m: k -> [title, artist, ytId, coverless]
let statCur = null, statDirty = false;
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const statK = t => t.ytId ? 'y:' + t.ytId : 'l:' + t.id;
function statStart(id) { statCur = { id, secs: 0, counted: false }; }
let statT0 = performance.now();
setInterval(() => {
  const now = performance.now(), dt = Math.min(2, (now - statT0) / 1000); statT0 = now;
  if (!S.playing || !statCur || statCur.id !== S.cur) return;
  const t = S.tracks.get(S.cur); if (!t) return;
  recordListening(dt);
  const k = statK(t), day = dayKey(), D = ST.d[day] || (ST.d[day] = { _h: Array(24).fill(0) });
  const e = D[k] || (D[k] = [0, 0]); e[0] += dt; D._h[new Date().getHours()] += dt;
  ST.m[k] = [t.title, t.artist, t.ytId || '', t.kind === 'local' ? 1 : 0];
  if (!ST.since) ST.since = Date.now();
  statCur.secs += dt;
  if (!statCur.counted && (statCur.secs >= 30 || (t.duration && statCur.secs >= t.duration * .5))) { statCur.counted = true; e[1]++; }
  statDirty = true;
}, 1000);
setInterval(() => { if (statDirty) { statDirty = false; saveKV('stats', ST); } }, 20000);
addEventListener('pagehide', () => statDirty && saveKV('stats', ST));
const statYears = () => [...new Set(Object.keys(ST.d).map(k => k.slice(0, 4)))].sort().reverse();
const MONTHS = ['янв', 'фев', 'мар', 'апр', 'май', 'июн', 'июл', 'авг', 'сен', 'окт', 'ноя', 'дек'];
function statCalc(days) {
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const keys = Object.keys(ST.d).filter(k => typeof days === 'string' ? k.startsWith(days.slice(1)) : !days || (today - new Date(k + 'T00:00:00')) / 864e5 < days);
  const tr = {}, ar = {}, hours = Array(24).fill(0), perDay = {}; let secs = 0, plays = 0;
  for (const day of keys) {
    const D = ST.d[day]; let ds = 0;
    for (const k in D) { if (k === '_h') { D._h.forEach((v, h) => hours[h] += v); continue; }
      const [sc, pl] = D[k]; const m = ST.m[k] || ['?', '?'];
      const x = tr[k] || (tr[k] = { k, secs: 0, plays: 0, title: m[0], artist: m[1], yt: m[2] }); x.secs += sc; x.plays += pl;
      const an = (m[1] || '—').trim(); const a = ar[an] || (ar[an] = { name: an, secs: 0, plays: 0, tracks: new Set() }); a.secs += sc; a.plays += pl; a.tracks.add(k);
      secs += sc; plays += pl; ds += sc; }
    perDay[day] = ds;
  }
  const dsec = k => { const D = ST.d[k]; let x = 0; if (D) for (const j in D) if (j !== '_h') x += D[j][0]; return x; };
  let streak = 0; for (let d = new Date(today), i = 0; i < 3650; i++, d.setDate(d.getDate() - 1)) { if (dsec(dayKey(d)) > 30) streak++; else if (i > 0) break; }
  const topT = Object.values(tr).sort((a, b) => b.plays - a.plays || b.secs - a.secs);
  const topA = Object.values(ar).filter(a => a.name !== '—').sort((a, b) => b.secs - a.secs);
  const ph = [[0, 5, 'Ночной слушатель', '🦉'], [5, 12, 'Утренний слушатель', '☀️'], [12, 18, 'Дневной слушатель', '🌤'], [18, 24, 'Вечерний слушатель', '🌆']].map(([a, b, n, e]) => ({ n, e, v: hours.slice(a, b).reduce((x, y) => x + y, 0) })).sort((a, b) => b.v - a.v)[0];
  return { secs, plays, topT, topA, hours, perDay, streak, uniq: topT.length, part: ph, days: keys.length };
}
function viewStats() {
  const P = S.view.p ?? ('y' + new Date().getFullYear()), c = statCalc(P), mins = Math.round(c.secs / 60);
  const yrs = statYears(); if (!yrs.includes(String(new Date().getFullYear()))) yrs.unshift(String(new Date().getFullYear()));
  const seg = `<div class="seg st-seg">${[[7, '7 дней'], [30, '30 дней'], ...yrs.map(y => ['y' + y, y]), [0, 'Всё время']].map(([v, l]) => `<button class="${P === v ? 'on' : ''}" data-statp="${v}">${l}</button>`).join('')}</div>`;
  const head = `<div class="view stats-v"><div class="eyebrow">Ваш Serein</div><h1 class="mega">Итоги<em>.</em></h1><div class="st-bar">${seg}<button class="btn pri" data-act="wrapped" ${c.secs < 60 ? 'disabled' : ''}>✨ Карточки для сторис</button></div>`;
  if (c.secs < 60) return head + emptyHTML('📊', 'Пока мало данных', 'Слушайте музыку — Serein посчитает минуты, любимые треки и артистов. Данные хранятся только на вашем устройстве.') + '</div>';
  const maxH = Math.max(...c.hours, 1);
  const isYear = typeof P === 'string', days = [];
  if (isYear) { const y = P.slice(1); for (let m = 0; m < 12; m++) { const mk = `${y}-${String(m + 1).padStart(2, '0')}`; let v = 0; for (const k in c.perDay) if (k.startsWith(mk)) v += c.perDay[k]; days.push([mk, v, new Date(+y, m, 1)]); } }
  else for (let i = Math.min(P || 30, 30) - 1; i >= 0; i--) { const d = new Date(); d.setDate(d.getDate() - i); days.push([dayKey(d), c.perDay[dayKey(d)] || 0, d]); }
  const maxD = Math.max(...days.map(x => x[1]), 1);
  const statTracks=new Map(); for(const t of S.tracks.values()){const k=statK(t);if(!statTracks.has(k))statTracks.set(k,t);}
  const cov = x => { const t=statTracks.get(x.k); return t?coverCSS(t):`background-image:${gradFor(x.title+x.artist)}`; };
  return head + `
  <div class="st-hero"><div class="st-big"><b data-count="${mins}">${mins.toLocaleString(I18N.locale())}</b><span>${plural(mins, 'минута', 'минуты', 'минут').replace(/^\S+ /, '')} музыки</span></div>
    <div class="st-mini"><div><b data-count="${c.plays}">${c.plays}</b><span>прослушиваний</span></div><div><b data-count="${c.uniq}">${c.uniq}</b><span>${plural(c.uniq, 'трек', 'трека', 'треков').replace(/^\S+ /, '')}</span></div><div><b data-count="${c.topA.length}">${c.topA.length}</b><span>артистов</span></div><div><b data-count="${c.streak}">${c.streak}</b><span>${plural(c.streak, 'день', 'дня', 'дней').replace(/^\S+ /, '')} подряд 🔥</span></div></div></div>
  <div class="st-grid">
    <section class="st-card"><h3>Топ треков</h3>${c.topT.slice(0, 10).map((x, i) => `<div class="st-row" data-statplay="${esc(x.k)}"><span class="st-n">${i + 1}</span><div class="t-cov" style='${cov(x)}'></div><div class="st-t"><b>${esc(x.title)}</b><small>${esc(x.artist)}</small></div><span class="st-v">${x.plays}×</span></div>`).join('')}</section>
    <section class="st-card"><h3>Топ артистов</h3>${c.topA.slice(0, 10).map((a, i) => `<div class="st-row"><span class="st-n">${i + 1}</span><div class="st-av" data-artist-photo="${esc(a.name)}" style="background:${gradFor(a.name)}">${artistAvatarHTML(a.name)}</div><div class="st-t"><b>${esc(a.name)}</b><small>${trk(a.tracks.size)}</small></div><span class="st-v">${Math.round(a.secs / 60)} мин</span></div>`).join('')}</section>
    <section class="st-card"><h3>${isYear ? 'По месяцам' : 'По дням'}</h3><div class="st-days${isYear ? ' months' : ''}">${days.map(([k, v, d]) => `<i style="--h:${(v / maxD * 100).toFixed(1)}%" title="${isYear ? MONTHS[d.getMonth()] : d.toLocaleDateString(I18N.locale())}: ${Math.round(v / 60)} мин"></i>`).join('')}</div><div class="st-axis">${isYear ? MONTHS.map(m => `<span>${m}</span>`).join('') : `<span>${days[0][2].toLocaleDateString(I18N.locale(), { day: 'numeric', month: 'short' })}</span><span>сегодня</span>`}</div></section>
    <section class="st-card"><h3>Когда вы слушаете <small>${c.part.e} ${c.part.n}</small></h3><div class="st-hours">${c.hours.map((v, h) => `<i style="--h:${(v / maxH * 100).toFixed(1)}%" title="${h}:00 — ${Math.round(v / 60)} мин"></i>`).join('')}</div><div class="st-axis"><span>0:00</span><span>6:00</span><span>12:00</span><span>18:00</span><span>23:00</span></div></section>
  </div><p class="s-hint">Статистика считается только на этом устройстве и никуда не отправляется.</p></div>`;
}
// story cards (1080×1920) drawn on canvas
function loadImg(src) { return new Promise(r => { if (!src) return r(null); const i = new Image(); i.crossOrigin = 'anonymous'; i.onload = () => r(i); i.onerror = () => r(null); i.src = src; }); }
async function wrappedCards(P) {
  const c = statCalc(P), W = 1080, H = 1920, F = FONTS[S.cfg.font] || FONTS.default, hf = `${F.h ? famCSS(F.h) + ',' : ''}system-ui,sans-serif`, bf = `${F.b ? famCSS(F.b) + ',' : ''}system-ui,sans-serif`;
  try { await document.fonts.ready; } catch {}
  const [c1, c2, c3] = colCache, period = typeof P === 'string' ? `за ${P.slice(1)} год` : { 7: 'за неделю', 30: 'за месяц', 365: 'за год', 0: 'за всё время' }[P];
  const mk = () => { const cv = document.createElement('canvas'); cv.width = W; cv.height = H; const g = cv.getContext('2d'); 
    const bgG = g.createLinearGradient(0, 0, W, H); bgG.addColorStop(0, '#07060c'); bgG.addColorStop(1, '#120c1e'); g.fillStyle = bgG; g.fillRect(0, 0, W, H);
    for (const [x, y, r, col] of [[200, 300, 700, c1], [900, 900, 800, c2], [300, 1700, 700, c3]]) { const rg = g.createRadialGradient(x, y, 0, x, y, r); rg.addColorStop(0, col + 'aa'); rg.addColorStop(1, col + '00'); g.fillStyle = rg; g.fillRect(0, 0, W, H); }
    g.fillStyle = 'rgba(255,255,255,.9)'; g.font = `900 40px ${hf}`; g.textBaseline = 'alphabetic'; g.fillText('Serein', 80, 130); g.font = `600 34px ${bf}`; g.fillStyle = 'rgba(255,255,255,.6)'; g.fillText('Итоги ' + period, 80, 180);
    g.font = `600 30px ${bf}`; g.fillStyle = 'rgba(255,255,255,.45)'; g.fillText('pulse · свои треки + YouTube', 80, H - 90);
    return [cv, g]; };
  const fit = (g, txt, max) => { let t = String(txt); if (g.measureText(t).width <= max) return t; while (t.length > 1 && g.measureText(t + '…').width > max) t = t.slice(0, -1); return t + '…'; };
  const cards = [];
  { const [cv, g] = mk(); const mins = Math.round(c.secs / 60);
    g.fillStyle = '#fff'; g.font = `900 ${mins > 99999 ? 200 : 260}px ${hf}`; g.fillText(mins.toLocaleString(I18N.locale()), 72, 900);
    g.font = `800 64px ${hf}`; const gr = g.createLinearGradient(80, 0, 900, 0); gr.addColorStop(0, c1); gr.addColorStop(1, c3); g.fillStyle = gr; g.fillText(plural(mins, 'минута', 'минуты', 'минут').replace(/^\S+ /, '') + ' музыки', 80, 1000);
    g.fillStyle = 'rgba(255,255,255,.8)'; g.font = `600 44px ${bf}`; g.fillText(`≈ ${(c.secs / 3600).toFixed(1).replace('.', ',')} ч · ${c.plays} прослушиваний`, 80, 1110); g.fillText(`${c.uniq} треков · ${c.topA.length} артистов`, 80, 1180);
    if (c.streak > 1) g.fillText(`🔥 ${plural(c.streak, 'день', 'дня', 'дней')} подряд`, 80, 1250);
    g.font = `800 56px ${hf}`; g.fillStyle = '#fff'; g.fillText(`${c.part.e} ${c.part.n}`, 80, 1480); cards.push(cv); }
  if (c.topT[0]) { const [cv, g] = mk(), x = c.topT[0];
    const img = await loadImg(x.yt ? `https://i.ytimg.com/vi/${x.yt}/hqdefault.jpg` : originalCoverURL(S.tracks.get(x.k.slice(2)))), S0 = 760, X = (W - S0) / 2, Y = 300;
    g.save(); g.shadowColor = c1 + 'aa'; g.shadowBlur = 120; g.beginPath(); g.roundRect(X, Y, S0, S0, 48); g.fillStyle = '#000'; g.fill(); g.restore();
    g.save(); g.beginPath(); g.roundRect(X, Y, S0, S0, 48); g.clip();
    if (img) { const sz = Math.min(img.width, x.yt ? img.height * .75 : img.height), sx = (img.width - sz) / 2, sy = (img.height - sz) / 2; g.drawImage(img, sx, sy, sz, sz, X, Y, S0, S0); } else { const gg = g.createLinearGradient(X, Y, X + S0, Y + S0); gg.addColorStop(0, c1); gg.addColorStop(1, c2); g.fillStyle = gg; g.fillRect(X, Y, S0, S0); }
    g.restore();
    g.fillStyle = 'rgba(255,255,255,.6)'; g.font = `700 40px ${bf}`; g.fillText('ТРЕК №1', 80, 1200);
    g.fillStyle = '#fff'; g.font = `900 84px ${hf}`; g.fillText(fit(g, x.title, W - 160), 80, 1310);
    g.font = `600 54px ${bf}`; g.fillStyle = 'rgba(255,255,255,.75)'; g.fillText(fit(g, x.artist, W - 160), 80, 1390);
    g.font = `800 60px ${hf}`; const gr = g.createLinearGradient(80, 0, 700, 0); gr.addColorStop(0, c1); gr.addColorStop(1, c3); g.fillStyle = gr; g.fillText(`${x.plays} раз · ${Math.round(x.secs / 60)} мин`, 80, 1520); cards.push(cv); }
  for (const [title, list, val] of [['Топ-5 треков', c.topT.slice(0, 5), x => `${x.plays}×`], ['Топ-5 артистов', c.topA.slice(0, 5), a => `${Math.round(a.secs / 60)} мин`]]) {
    if (!list.length) continue; const [cv, g] = mk();
    g.fillStyle = '#fff'; g.font = `900 100px ${hf}`; g.fillText(title, 80, 420);
    let y = 600;
    for (let i = 0; i < list.length; i++) { const x = list[i];
      g.font = `900 110px ${hf}`; const gr = g.createLinearGradient(80, 0, 200, 0); gr.addColorStop(0, c1); gr.addColorStop(1, c3); g.fillStyle = gr; g.fillText(String(i + 1), 80, y + 40);
      g.font = `800 44px ${bf}`; const v = val(x), vw = g.measureText(v).width; g.fillStyle = 'rgba(255,255,255,.85)'; g.fillText(v, W - 80 - vw, y + 20);
      g.fillStyle = '#fff'; g.font = `800 58px ${hf}`; g.fillText(fit(g, x.title || x.name, W - 230 - 110 - vw), 230, y);
      g.fillStyle = 'rgba(255,255,255,.62)'; g.font = `600 40px ${bf}`; g.fillText(fit(g, x.title ? x.artist : trk(x.tracks.size), W - 230 - 110 - vw), 230, y + 58);
      y += 230; }
    cards.push(cv); }
  return cards;
}
async function openWrapped() {
  const P = S.view.p ?? ('y' + new Date().getFullYear());
  modal('<h3>✨ Карточки для сторис</h3><p>Подготовка…</p>', () => {});
  const cards = await wrappedCards(P);
  const urls = cards.map(c => c.toDataURL('image/png'));
  modal(`<h3>✨ Ваши итоги</h3><p>Листайте карточки — сохраните или поделитесь в сторис</p><div class="wr-strip">${urls.map((u, i) => `<div class="wr-card"><img src="${u}" alt=""><div class="wr-btns"><button class="btn" data-wsave="${i}">Сохранить</button>${canShareImg() ? `<button class="btn pri" data-wshare="${i}">Поделиться</button>` : ''}</div></div>`).join('')}</div><div class="row"><button class="btn" data-x>Закрыть</button><button class="btn pri" data-wall>Сохранить все</button></div>`, m => {
    m.classList.add('wide');
    mountStoryScroll(m.querySelector('.wr-strip'));
    m.querySelector('[data-x]').onclick = closeModal;
    m.querySelector('[data-wall]').onclick = () => urls.forEach((u, i) => setTimeout(() => saveImage(u, `pulse-itogi-${i + 1}.png`), i * 400));
    m.onclick = e => { const s = e.target.closest('[data-wsave]'), sh = e.target.closest('[data-wshare]'); if (s) saveImage(urls[+s.dataset.wsave], `pulse-itogi-${+s.dataset.wsave + 1}.png`); if (sh) shareImage(urls[+sh.dataset.wshare]); };
  });
}
const canShareImg = () => !!(window.PulseNative?.shareImage) || !!(navigator.canShare && navigator.canShare({ files: [new File([''], 'x.png', { type: 'image/png' })] }));
function saveImage(dataUrl, name) {
  if (window.PulseNative?.saveImage) { try { PulseNative.saveImage(dataUrl.split(',')[1], name); } catch { toast('Не удалось сохранить'); } return; }
  const a = document.createElement('a'); a.href = dataUrl; a.download = name; a.click();
}
async function shareImage(dataUrl) {
  if (window.PulseNative?.shareImage) return PulseNative.shareImage(dataUrl.split(',')[1]);
  try { const b = await (await fetch(dataUrl)).blob(); await navigator.share({ files: [new File([b], 'pulse.png', { type: 'image/png' })], title: 'Мои итоги Serein' }); } catch {}
}
// save any file (export) — WebView on Android can't do <a download>
async function saveFile(name, mime, text) {
  if (window.PulseNative?.saveFile) { PulseNative.saveFile(name, mime, btoa(unescape(encodeURIComponent(text)))); return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([text], { type: mime })); a.download = name; a.click();
}

/* ================= WALLPAPER (own image / video) ================= */
let wallURL = null, wallGeneration = 0, wallHidden = document.hidden, wallRuntime=null, wallFrameTimer=0;
const wallFps=()=>[0,5,15].includes(S.cfg.wall?.backgroundFps) ? S.cfg.wall.backgroundFps : 5;
function wallMayRun(){const foreground=!wallHidden&&!document.hidden&&!bgPaused&&visualHostActive;return foreground ? !$('#lyr').classList.contains('show')&&!$('#immersive').classList.contains('show') : wallFps()>0;}
function wallVisibility(visible){
  wallHidden=!visible;clearInterval(wallFrameTimer);wallFrameTimer=0;
  const video=$('#wall video'),canvas=$('#wall canvas.wall-frame'),background=!!video&&(!visible||document.hidden||!visualHostActive);
  if(video&&canvas){video.classList.toggle('wall-limited',background&&wallFps()>0);canvas.hidden=!(background&&wallFps()>0);
    if(background&&wallFps()>0){const draw=()=>{if(video.readyState<2||!video.videoWidth)return;const scale=Math.min(1,960/video.videoWidth,540/video.videoHeight),w=Math.max(1,Math.round(video.videoWidth*scale)),h=Math.max(1,Math.round(video.videoHeight*scale));if(canvas.width!==w||canvas.height!==h){canvas.width=w;canvas.height=h;}try{canvas.getContext('2d').drawImage(video,0,0,w,h);}catch{}};draw();wallFrameTimer=setInterval(draw,1000/wallFps());}}
  wallRuntime?.setActive(wallMayRun());
}
document.addEventListener('visibilitychange',syncVisualActivity);
window.PulseDesktop?.onVisibility?.(visible=>{window.pulseVis(visible);});
// The wallpaper is not visible behind the full-screen lyrics/visualizer; avoid a second decoder there.
for(const id of ['lyr','immersive'])new MutationObserver(()=>wallRuntime?.setActive(wallMayRun())).observe($('#'+id),{attributes:true,attributeFilter:['class']});
async function applyWall(){
  const generation=++wallGeneration,w=S.cfg.wall,el=$('#wall');
  clearInterval(wallFrameTimer);wallFrameTimer=0;wallRuntime?.dispose();wallRuntime=null;
  const old=el.querySelector('video');if(old){old.pause();old.removeAttribute('src');old.load();}
  el.replaceChildren();document.body.classList.remove('wall-video');if(wallURL){URL.revokeObjectURL(wallURL);wallURL=null;}
  if(!w?.on){document.body.classList.remove('has-wall');return;}
  const rec=await DB.get('kv','wallBlob').catch(()=>null);
  if(generation!==wallGeneration)return;
  if(!rec?.blob){document.body.classList.remove('has-wall');return;}
  wallURL=URL.createObjectURL(rec.blob);
  const media=document.createElement(rec.type==='video'?'video':'img');
  if(rec.type==='video'){media.muted=true;media.loop=true;media.playsInline=true;media.disablePictureInPicture=true;media.preload='metadata';}
  else{media.alt='';media.src=wallURL;}
  el.append(media);if(rec.type==='video'){const canvas=document.createElement('canvas');canvas.className='wall-frame';canvas.hidden=true;el.append(canvas);}paintWall();document.body.classList.add('has-wall');
  if(rec.type==='video'){
    document.body.classList.add('wall-video');
    wallRuntime=PulseWallpaper.create({video:media,url:wallURL,isActive:wallMayRun});
    wallVisibility(!bgPaused && visualHostActive && !document.hidden);
    if(wallMayRun()&&media.readyState<2)await new Promise(resolve=>{const done=()=>{clearTimeout(timer);media.removeEventListener('loadeddata',done);media.removeEventListener('error',done);resolve();};const timer=setTimeout(done,1800);media.addEventListener('loadeddata',done);media.addEventListener('error',done);});
  }else if(media.decode)await media.decode().catch(()=>{});
}
// panel glass for animated themes (without wallpaper): how much of the live background shows through
function paintGlass() { const c = S.cfg, bs = document.body.style, g = c.glass || 0, bl = c.glassBlur ?? 30;
  document.body.classList.toggle('glassy', g > 0 || bl !== 30); bs.setProperty('--tclear', g + '%'); bs.setProperty('--tpb', bl + 'px'); document.body.classList.toggle('glassy-txt', g >= 40); }
function paintWall() { const w = S.cfg.wall || {}; const el = $('#wall'); el.style.setProperty('--wdim', (w.dim ?? 45) / 100);
  const g = w.glass ?? 60, bs = document.body.style; bs.setProperty('--wclear', g + '%'); bs.setProperty('--wpb', Math.round(4 + (90 - g) / 90 * 22) + 'px'); bs.setProperty('--wdimp', (w.dim ?? 45) / 100); el.classList.toggle('blur', !!w.blur); document.body.classList.toggle('wall-scene', w.scene !== false); }
function pickWall(kind) {
  const i = Object.assign(document.createElement('input'), { type: 'file', accept: kind === 'video' ? 'video/*' : 'image/*' });
  i.onchange = async () => {
    const f = i.files[0]; if (!f) return;
    if (f.size > 150 * 1024 * 1024) return toast('Файл больше 150 МБ — выберите файл поменьше');
    await DB.put('kv', { type: kind, blob: f }, 'wallBlob');
    S.cfg.wall = { ...(S.cfg.wall || { dim: 45, blur: false, scene: false }), on: true, type: kind }; saveCfg(); await applyWall(); render(true); toast('🖼 Обои установлены');
  };
  i.click();
}

/* ================= EXPORT / IMPORT ================= */
/* ================= LIBRARY TRANSFER: file + sync code ================= */
const CFG_SYNC = ['theme', 'accent', 'customAccent', 'customAccentPresets', 'dynColors', 'font', 'anim', 'vizStyle', 'vibeLyr', 'searchSrc'];
function libPayload() {
  const cfg = {}; for (const k of CFG_SYNC) if (k in S.cfg) cfg[k] = S.cfg[k];
  return { app: 'Serein', v: 2, exportedAt: new Date().toISOString(), device: window.PulseNative ? 'Android' : document.body.classList.contains('desktop') ? 'Windows' : 'Браузер',
    tracks: [...S.tracks.values()].filter(t => !t.temp && t.kind === 'yt').map(({ cover, dl, ...t }) => t), playlists: S.playlists, liked: [...S.liked], recent: S.recent.slice(0, 50), stats: ST, cfg };
}
async function libMerge(d, { withCfg = false } = {}) {
  if (!d || d.app !== 'Serein' || !Array.isArray(d.tracks)) throw new Error('Это не данные Serein');
  let nt = 0, np = 0, nl = 0;
  for (const t of d.tracks) if (t && t.id && t.kind === 'yt' && !S.tracks.has(t.id)) { delete t.temp; S.tracks.set(t.id, t); try { await DB.put('tracks', t); } catch {} nt++; }
  for (const p of d.playlists || []) {
    const ex = S.playlists.find(x => x.id === p.id);
    if (!ex) { S.playlists.push({ ...p, trackIds: (p.trackIds || []).filter(id => S.tracks.has(id)) }); np++; }
    else { const add = (p.trackIds || []).filter(id => S.tracks.has(id) && !ex.trackIds.includes(id)); ex.trackIds.push(...add); }
  }
  for (const id of d.liked || []) if (S.tracks.has(id) && !S.liked.has(id)) { S.liked.add(id); nl++; }
  for (const id of (d.recent || []).reverse()) if (S.tracks.has(id) && !S.recent.includes(id)) S.recent.push(id);
  const st = d.stats;
  if (st && st.d) {
    for (const day in st.d) {
      const A = ST.d[day] || (ST.d[day] = { _h: Array(24).fill(0) }), B = st.d[day];
      for (const k in B) { if (k === '_h') { A._h = A._h.map((x, i) => Math.max(x, (B._h || [])[i] || 0)); continue; } const a = A[k] || [0, 0], b = B[k]; A[k] = [Math.max(a[0], b[0] || 0), Math.max(a[1], b[1] || 0)]; }
    }
    Object.assign(ST.m, { ...(st.m || {}), ...ST.m });
    if (st.since && (!ST.since || st.since < ST.since)) ST.since = st.since;
    saveKV('stats', ST);
  }
  if (withCfg && d.cfg) { for (const k of CFG_SYNC) if (k in d.cfg) S.cfg[k] = d.cfg[k]; saveCfg(); applyLook(); }
  S.recent = S.recent.slice(0, 30); savePlaylists(); saveKV('liked', [...S.liked]); saveKV('recent', S.recent); render();
  return { nt, np, nl };
}
function mergeToast(r) { toast(r.nt || r.np || r.nl ? `Готово: +${trk(r.nt)}, +${plural(r.np, 'плейлист', 'плейлиста', 'плейлистов')}, +${r.nl} в «Любимом»` : 'Готово: всё уже было на этом устройстве'); }
function exportLib() {
  saveFile(`pulse-library-${new Date().toISOString().slice(0, 10)}.json`, 'application/json', JSON.stringify(libPayload()));
  toast('Экспорт готов. YouTube-треки, плейлисты, лайки и статистика сохранены. Свои файлы в экспорт не входят.');
}
function importLib() {
  const i = Object.assign(document.createElement('input'), { type: 'file', accept: '.json,application/json' });
  i.onchange = async () => {
    try { mergeToast(await libMerge(JSON.parse(await i.files[0].text()))); } catch { toast('Это не файл Serein'); }
  };
  i.click();
}
// --- sync by code: data is gzipped, encrypted with AES-GCM on the device and stored for 3 hours on ntfy.sh (no account needed) ---
const B64 = { enc: u8 => { let s = ''; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode.apply(null, u8.subarray(i, i + 0x8000)); return btoa(s); }, dec: s => Uint8Array.from(atob(s), c => c.charCodeAt(0)) };
async function zipStream(u8, Kind) { return new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new Kind('gzip'))).arrayBuffer()); }
async function syncKey(pass, salt) {
  const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
  return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: new TextEncoder().encode('pulse-sync:' + salt), iterations: 120000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
}
const rndStr = (n, abc) => Array.from(crypto.getRandomValues(new Uint8Array(n)), b => abc[b % abc.length]).join('');
const fmtCode = c => c.match(/.{1,4}/g).join('-');
async function syncSend() {
  modal(`<h3>Отправка на другое устройство</h3><p>Шифруем медиатеку и загружаем…</p><div class="sync-spin"></div>`); $('#modal').dataset.busy = 1;
  try {
    const pl = libPayload(), raw = new TextEncoder().encode(JSON.stringify(pl)), gz = await zipStream(raw, CompressionStream);
    const pass = rndStr(8, 'abcdefghijkmnpqrstuvwxyz23456789'), iv = crypto.getRandomValues(new Uint8Array(12));
    // upload first with a temporary salt is impossible (id unknown) → salt = random topic, embedded in the blob header
    const topic = 'pulse_' + rndStr(28, 'abcdefghijklmnopqrstuvwxyz0123456789');
    const ct = new Uint8Array(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await syncKey(pass, topic), gz));
    const body = 'PULSE2:' + topic + ':' + B64.enc(iv) + ':' + B64.enc(ct);
    const r = await nativeFetch('https://ntfy.sh/' + topic, { method: 'PUT', body, headers: { Filename: 'pulse.txt', 'Content-Type': 'text/plain' } });
    if (r.status !== 200) throw new Error('сервер ответил ' + r.status);
    const j = JSON.parse(r.text); if (!j.id || j.id.length !== 12 || !j.attachment) throw new Error('сервер не сохранил данные');
    const code = j.id + pass; delete $('#modal').dataset.busy;
    modal(`<h3>Код для синхронизации</h3><p>На другом устройстве откройте Настройки → Синхронизация → «Получить» и введите этот код. Код действует 3 часа.</p>
      <div class="sync-code">${esc(fmtCode(code))}</div><p class="sync-note">В коде важен регистр букв. Код нужен, чтобы расшифровать данные на другом устройстве. Передано: ${trk(pl.tracks.length)}, ${plural(pl.playlists.length, 'плейлист', 'плейлиста', 'плейлистов')}. Свои файлы не передаются, только треки с YouTube.</p>
      <div class="row"><button class="btn" data-copy>Скопировать</button><button class="btn pri" data-x>Готово</button></div>`, m => {
      m.querySelector('[data-x]').onclick = closeModal;
      m.querySelector('[data-copy]').onclick = async () => { try { await navigator.clipboard.writeText(fmtCode(code)); } catch { const t = Object.assign(document.createElement('textarea'), { value: fmtCode(code) }); document.body.append(t); t.select(); document.execCommand('copy'); t.remove(); } toast('Код скопирован'); };
    });
  } catch (e) { delete $('#modal').dataset.busy; closeModal(); toast('Не удалось отправить: ' + (e.message || 'проверьте интернет')); }
}
function syncReceive() {
  modal(`<h3>Получить с другого устройства</h3><p>Введите код, который показал Serein на другом устройстве. Данные объединятся с этой медиатекой, ничего не удалится.</p>
    <input class="inp sync-in" id="syncIn" placeholder="xxxx-xxxx-xxxx-xxxx-xxxx" autocomplete="off" autocapitalize="off" spellcheck="false">
    <label class="sync-chk"><input type="checkbox" id="syncCfg"> Также перенести оформление (тему, цвета, шрифт, стиль «Визуализатора»)</label>
    <div class="row"><button class="btn" data-x>Отмена</button><button class="btn pri" data-ok>Получить</button></div>`, m => {
    m.querySelector('[data-x]').onclick = closeModal;
    const go = async () => {
      const c = m.querySelector('#syncIn').value.replace(/[^A-Za-z0-9]/g, ''), withCfg = m.querySelector('#syncCfg').checked;
      if (c.length !== 20) return toast('Код должен состоять из 20 символов');
      const id = c.slice(0, 12), pass = c.slice(12).toLowerCase(), btn = m.querySelector('[data-ok]');
      btn.disabled = true; btn.textContent = 'Загрузка…'; m.dataset.busy = 1;
      try {
        const r = await nativeFetch(`https://ntfy.sh/file/${id}.txt`);
        if (r.status === 404 || r.status === 410) throw new Error('код неверный или устарел (код действует 3 часа)');
        if (r.status !== 200) throw new Error('сервер ответил ' + r.status);
        const p = r.text.trim().split(':'); if (p[0] !== 'PULSE2' || p.length !== 4) throw new Error('это не данные Serein');
        let gz; try { gz = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: B64.dec(p[2]) }, await syncKey(pass, p[1]), B64.dec(p[3])); } catch { throw new Error('неверный код'); }
        const d = JSON.parse(new TextDecoder().decode(await zipStream(new Uint8Array(gz), DecompressionStream)));
        delete m.dataset.busy; closeModal(); mergeToast(await libMerge(d, { withCfg }));
      } catch (e) { delete m.dataset.busy; btn.disabled = false; btn.textContent = 'Получить'; toast('Не удалось получить: ' + (e.message || 'проверьте интернет')); }
    };
    m.querySelector('[data-ok]').onclick = go; m.querySelector('#syncIn').onkeydown = e => { if (e.key === 'Enter') go(); };
  });
}

/* ================= CONTINUE LISTENING + LOCAL HISTORY ================= */
// No storage work in the audio/render loop. Periodic IndexedDB checkpoints also
// cover queue edits made by radio, drag-and-drop and shuffle. Never autoplay at boot.
let sessionReady = false, resumePending = null, sessionLast = '', sessionWrite = Promise.resolve();
let listeningHistory = [], historyVisit = null;
const HISTORY_LIMIT = 1000;
function boundedPosition(value, duration) {
  const p = Number(value), d = Number(duration);
  if (!Number.isFinite(p) || p < 0) return 0;
  return Number.isFinite(d) && d > 0 ? Math.min(p, Math.max(0, d - .25)) : Math.min(p, 604800);
}
function cleanHistory(raw) {
  return (Array.isArray(raw) ? raw : []).filter(e => e && typeof e.id === 'string' && Number.isFinite(e.at) && e.at > 0).slice(0, HISTORY_LIMIT).map(e => ({id:e.id, at:e.at, title:String(e.title || '').slice(0,500), artist:String(e.artist || '').slice(0,500)}));
}
function restorePlaybackSession(raw) {
  if (!raw || raw.v !== 1 || !Array.isArray(raw.ids)) return false;
  const before = raw.ids.slice(0, 10000), at = Number.isInteger(raw.qi) ? raw.qi : -1;
  const pairs = before.map((id,i)=>({id,i})).filter(x=>typeof x.id==='string' && S.tracks.has(x.id));
  if (!pairs.length) return false;
  let selected = pairs.find(x=>x.i===at && x.id===raw.cur) || pairs.find(x=>x.id===raw.cur);
  const same = !!selected;
  if (!selected) selected = pairs.find(x=>x.i>=Math.max(0,at)) || pairs[0];
  S.queue = pairs.map(x=>x.id); S.qi = pairs.indexOf(selected); S.cur = selected.id;
  S.ctxList = Array.isArray(raw.ctxList) ? raw.ctxList.filter(id=>S.tracks.has(id)).slice(0,10000) : S.queue.slice();
  S.shuffle = raw.shuffle === true; S.repeat = ['off','all','one'].includes(raw.repeat) ? raw.repeat : 'off';
  S.queueContext = typeof raw.context === 'string' && raw.context.length < 60 ? raw.context : 'other';
  if (['off','all','one'].includes(raw.likedRepeat)) S.cfg.likedRepeat = raw.likedRepeat;
  S.mixSeed = S.tracks.has(raw.mixSeed) ? raw.mixSeed : S.cur;
  S.playing = false; S.kind = null;
  resumePending = {id:S.cur,position:same && !S.tracks.get(S.cur)?.live ? boundedPosition(raw.position,S.tracks.get(S.cur)?.duration) : 0};
  return true;
}
function savePlaybackSession() {
  if (!sessionReady || !DB.db) return;
  // Build only the portion we persist and translate the active index before
  // missing tracks are removed. Looking up by ID alone loses the position when
  // a queue contains the same track more than once.
  const ids=[]; let active=-1;
  for (let i=0; i<S.queue.length && ids.length<10000; i++) {
    const id=S.queue[i];
    if (!S.tracks.has(id)) continue;
    if (i===S.qi && id===S.cur) active=ids.length;
    ids.push(id);
  }
  const qi=active>=0 ? active : ids.indexOf(S.cur);
  const snapshot={v:1,ids,qi,cur:S.cur,position:boundedPosition(curTime(),S.tracks.get(S.cur)?.duration),ctxList:S.ctxList.slice(0,10000),shuffle:S.shuffle,repeat:S.repeat,likedRepeat:S.cfg.likedRepeat || 'all',context:S.queueContext || 'other',mixSeed:S.mixSeed || null};
  const serialized=JSON.stringify(snapshot);
  if(serialized===sessionLast)return;
  sessionLast=serialized;
  sessionWrite=sessionWrite.catch(()=>{}).then(()=>saveKV('playbackSession',snapshot)).catch(()=>{sessionLast='';});
}
function saveHistory() { if(DB.db) return saveKV('listeningHistory',listeningHistory.map(e=>({...e}))).catch(()=>{}); }
function recordListening(dt) {
  const deck = D();
  if (!S.playing || deck.track!==S.cur) return;
  if (deck.kind === 'local' ? (deck.audio.paused || deck.audio.readyState < 3) : deck.kind !== 'yt' || deck.yt?.getPlayerState?.() !== 1) return;
  const token=String(playTrack.tok || 0)+':'+S.cur;
  if(historyVisit?.token!==token)historyVisit={token,secs:0,counted:false};
  historyVisit.secs+=Math.min(2,Math.max(0,dt));
  if(historyVisit.counted || historyVisit.secs<2)return;
  const t=S.tracks.get(S.cur);if(!t)return;
  historyVisit.counted=true;
  keepTrack(t.id);
  listeningHistory.unshift({id:t.id,title:t.title || '',artist:t.artist || '',at:Date.now()});
  listeningHistory.length=Math.min(listeningHistory.length,HISTORY_LIMIT);
  saveHistory();
}
function viewListeningHistory() {
  const entries=listeningHistory.slice(0,S.view.limit || 50);
  let h=`<div class="view history-view"><div class="eyebrow">На этом устройстве</div><h1>История прослушивания</h1><p>Последние ${HISTORY_LIMIT} прослушиваний · повторы сохраняются. Запись появляется после 2 секунд воспроизведения.</p><div class="hero-btns"><button class="btn" data-act="historyclear" ${listeningHistory.length?'':'disabled'}>Очистить историю</button></div>`;
  if(!entries.length)return h+'<div class="empty"><h3>Пока пусто</h3><p>Включите музыку — прослушанные треки появятся здесь. История начнёт сохраняться с этого обновления.</p></div></div>';
  let day='';
  entries.forEach((e,i)=>{
    const date=new Date(e.at),key=dayKey(date),t=S.tracks.get(e.id);
    if(key!==day){day=key;h+=`<h2 class="h2">${esc(date.toLocaleDateString(window.I18N?.lang==='en'?'en-GB':'ru-RU',{day:'numeric',month:'long',year:'numeric'}))}</h2>`;}
    h+=`<button class="history-entry" data-act="historyplay" data-entry="${i}" ${t?'':'disabled'}><span class="t-cov" style='${t?coverCSS(t):''}'></span><span class="history-label"><b>${esc(t?.title || e.title || 'Удалённый трек')}</b><small>${esc(t?.artist || e.artist)}${t?'':' · удалён из медиатеки'}</small></span><time>${esc(date.toLocaleTimeString('ru-RU',{hour:'2-digit',minute:'2-digit'}))}</time><span aria-hidden="true">${ICON.play}</span></button>`;
  });
  if(entries.length<listeningHistory.length)h+='<button class="btn" data-act="historymore">Показать ещё</button>';
  return h+'</div>';
}
setInterval(savePlaybackSession,5000);
addEventListener('pagehide',savePlaybackSession);
document.addEventListener('visibilitychange',()=>{if(document.hidden)savePlaybackSession();});

/* ================= BOOT ================= */
(async function boot() {
  try { await DB.open(); } catch { toast('Хранилище недоступно — данные не сохранятся'); }
  if (DB.db) {
    for (const t of await DB.all('tracks')) { S.tracks.set(t.id, t); if (t.cover && !isMobile() && !coarsePointer.matches) coverURLs.set(t.id, URL.createObjectURL(t.cover)); }
    const [widget, playlists, liked, recent, cfg, settings, stats, session, history] = await Promise.all(
      ['widgetPlayback','playlists','liked','recent','cfg','settings','stats','playbackSession','listeningHistory'].map(key=>DB.get('kv',key)));
    widgetPlayback = widget || null;
    S.playlists = playlists || []; S.liked = new Set(liked || []); S.recent = recent || [];
    Object.assign(S.cfg,cfg || {}); Object.assign(S,settings || {}); S.repeat = 'off';
    listeningHistory = cleanHistory(history);
    restorePlaybackSession(session);
    Object.assign(ST,stats || {});
    const refd = new Set([...S.queue, ...listeningHistory.map(e=>e.id), ...S.recent, ...S.liked, ...S.playlists.flatMap(p => p.trackIds)]);
    for (const t of [...S.tracks.values()]) if (t.temp && !refd.has(t.id)) { S.tracks.delete(t.id); DB.del('tracks', t.id); }
  }
  sessionReady = true;
  setTimeout(warmLibraryCovers, 5000);
  applyLook(); applyVolume(); paintModes(); paintSurr(); paintNow(); renderQueue(); render();
  // Ready means painted content, not just inserted HTML. Wait for the selected bundled
  // font (including Cyrillic) and wallpaper decode, with a bounded failure fallback.
  const font = FONTS[S.cfg.font] || FONTS.default;
  const families = [...new Set([font.h,font.b].filter(Boolean).flatMap(x=>x.split('|')))];
  await Promise.race([
    Promise.allSettled([applyWall(), ...families.flatMap(f=>document.fonts ? [
      document.fonts.load(`600 24px "${f}"`,'Serein'), document.fonts.load(`600 24px "${f}"`,'Вся музыка')
    ] : [])]),
    new Promise(resolve=>setTimeout(resolve,2200))
  ]);
  await new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)));
  initialUIReady = true;
  window.pulseSplashDone?.();
  if (typeof Cloud !== 'undefined') Cloud.start();
  openPresenceLink();
  widgetState(); try { window.PulseNative?.widgetsReady?.(); } catch {}
  if (location.protocol === 'file:' && !document.body.classList.contains('desktop') && !window.PulseNative) setTimeout(() => toast('⚠ Откройте Serein через Start-Serein, иначе YouTube не будет работать'), 1200);
  schedLoop(0);
  setTimeout(fpsWatch, 9000);
})();
/* weak phones: if the interface clearly can't keep up (long frames for several seconds), switch on «Максимальная плавность» once, by itself */
function fpsWatch() {
  if(window.PulseNative&&S.playing){setTimeout(fpsWatch,20000);return;}
  if (!LITE.matches || S.cfg.effects === 'min' || S.cfg.fxAuto || document.hidden) return;
  let n = 0, long = 0, last = 0; const t0 = performance.now();
  const f = tm => { if (last) { n++; if (tm - last > 34) long++; } last = tm; if (tm - t0 < 4000) requestAnimationFrame(f); else done(); };
  const done = () => { if (n < 20 || document.hidden) return setTimeout(fpsWatch, 20000); S.cfg.fxAuto = true; if (long / n > .35) { S.cfg.effects = 'min'; applyLook(); sceneFor = ''; buildScene?.(); toast('Включена «Максимальная плавность» — так телефону легче. Изменить: Настройки → Эффекты'); } saveCfg(); };
  requestAnimationFrame(f);
}

/* ================= CUSTOM SELECT (replaces the system dropdown everywhere) ================= */
const FS_IC = { auto: '<svg data-ui-name="sparkles" viewBox="0 0 24 24"><path d="M12 2l2.4 6.6L21 11l-6.6 2.4L12 20l-2.4-6.6L3 11l6.6-2.4z"/></svg>', lib: '<svg data-ui-name="library" viewBox="0 0 24 24"><path d="M4 4h3v16H4zM9 4h3v16H9zM14.5 4.6l2.9-.8 4.2 15.5-2.9.8z"/></svg>', pl: '<svg data-ui-name="queue" viewBox="0 0 24 24"><path d="M3 6h12v2H3zm0 4h12v2H3zm0 4h8v2H3zm14-4v6.2a3 3 0 1 0 2 2.8V12h3v-2z"/></svg>' };
let fsOpen = null;
function fsClose() { if (!fsOpen) return; const { pop, btn, back } = fsOpen; fsOpen = null; btn.classList.remove('open'); if(!motionAllowed()){pop.remove();back?.remove();return;} pop.classList.add('closing'); back && back.classList.add('closing'); setTimeout(() => { pop.remove(); back && back.remove(); }, 180); }
function fancySelect(sel) {
  if (sel.__fs) return; sel.__fs = true;
  const btn = document.createElement('button'); btn.type = 'button'; btn.className = 'fsel'; btn.setAttribute('style', sel.getAttribute('style') || ''); btn.style.height = ''; btn.style.width = '';
  btn.innerHTML = '<span class="fs-ic"></span><span class="fs-l"></span><svg class="fs-ch" viewBox="0 0 24 24"><path d="M7 10l5 5 5-5"/></svg>';
  sel.after(btn); sel.style.display = 'none';
  const paint = () => { const o = sel.options[sel.selectedIndex]; btn.querySelector('.fs-l').textContent = o ? o.text : ''; const ic = o && FS_IC[o.dataset.ic]; btn.querySelector('.fs-ic').innerHTML = ic || ''; btn.classList.toggle('has-ic', !!ic); };
  const d = Object.getOwnPropertyDescriptor(HTMLSelectElement.prototype, 'value');
  Object.defineProperty(sel, 'value', { get() { return d.get.call(this); }, set(v) { d.set.call(this, v); paint(); }, configurable: true });
  sel.addEventListener('change', paint); paint();
  btn.addEventListener('click', e => { e.stopPropagation(); if (fsOpen && fsOpen.btn === btn) return fsClose(); fsClose(); openFS(sel, btn, paint); });
}
function openFS(sel, btn, paint) {
  const sheet = matchMedia('(pointer:coarse)').matches && innerWidth < 640;
  const pop = document.createElement('div'); pop.className = 'fs-pop' + (sheet ? ' sheet' : '');
  const many = sel.options.length > 8;
  let html = sheet ? '<div class="fs-grab"></div>' : '';
  if (many) html += '<div class="fs-find"><svg viewBox="0 0 24 24"><path d="M10 4a6 6 0 1 0 3.5 10.9l4.8 4.8 1.4-1.4-4.8-4.8A6 6 0 0 0 10 4zm0 2a4 4 0 1 1 0 8 4 4 0 0 1 0-8z"/></svg><input placeholder="Фильтр…"></div>';
  html += '<div class="fs-list">';
  let i = 0;
  for (const node of sel.children) {
    const opts = node.tagName === 'OPTGROUP' ? (html += `<div class="fs-head">${esc(node.label)}</div>`, [...node.children]) : [node];
    for (const o of opts) { const on = o.value === sel.value, ic = FS_IC[o.dataset.ic] || ''; html += `<button type="button" class="fs-opt${on ? ' on' : ''}" data-v="${esc(o.value)}" style="--i:${Math.min(i++, 12)}">${ic ? `<span class="fs-oic">${ic}</span>` : ''}<span class="fs-t"><b>${esc(o.text)}</b>${o.dataset.sub ? `<small>${esc(o.dataset.sub)}</small>` : ''}</span><svg class="fs-ok" viewBox="0 0 24 24"><path d="M5 12.5l4.2 4.2L19 7"/></svg></button>`; }
  }
  pop.innerHTML = html + '</div>';
  let back = null;
  if (sheet) { back = document.createElement('div'); back.className = 'fs-back'; document.body.append(back); back.addEventListener('pointerdown', fsClose); }
  document.body.append(pop); btn.classList.add('open');
  if (!sheet) {
    const r = btn.getBoundingClientRect(), w = Math.max(r.width, 260), maxH = 340, below = innerHeight - r.bottom - 12, up = below < Math.min(maxH, pop.scrollHeight) && r.top > below;
    pop.style.left = Math.max(10, Math.min(r.left, innerWidth - w - 10)) + 'px'; pop.style.width = w + 'px';
    if (up) { pop.style.bottom = (innerHeight - r.top + 6) + 'px'; pop.classList.add('up'); pop.style.maxHeight = Math.min(maxH, r.top - 16) + 'px'; }
    else { pop.style.top = (r.bottom + 6) + 'px'; pop.style.maxHeight = Math.min(maxH, below) + 'px'; }
  }
  fsOpen = { pop, btn, back };
  const pick = v => { sel.value = v; sel.dispatchEvent(new Event('change', { bubbles: true })); paint(); fsClose(); };
  pop.addEventListener('click', e => { const o = e.target.closest('.fs-opt'); if (o) pick(o.dataset.v); });
  pop.addEventListener('pointerdown', e => e.stopPropagation());
  const inp = pop.querySelector('.fs-find input');
  if (inp) { inp.addEventListener('input', () => { const q = inp.value.trim().toLowerCase(); pop.querySelectorAll('.fs-opt').forEach(o => o.hidden = q && !o.textContent.toLowerCase().includes(q)); }); if (!sheet) setTimeout(() => inp.focus(), 30); }
  const cur = pop.querySelector('.fs-opt.on'); if (cur) cur.scrollIntoView({ block: 'nearest' });
  pop.addEventListener('keydown', e => {
    const list = [...pop.querySelectorAll('.fs-opt:not([hidden])')], k = list.indexOf(document.activeElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') { e.preventDefault(); const n = list[Math.max(0, Math.min(list.length - 1, k + (e.key === 'ArrowDown' ? 1 : -1)))] || list[0]; n && n.focus(); }
    else if (e.key === 'Escape') { e.stopPropagation(); fsClose(); btn.focus(); }
  });
}
document.addEventListener('pointerdown', () => fsClose());
addEventListener('resize', () => fsClose());
document.addEventListener('scroll', e => { if (fsOpen && !fsOpen.pop.contains(e.target)) fsClose(); }, true);
document.querySelectorAll('select').forEach(fancySelect);
new MutationObserver(rs => { for (const r of rs) for (const n of r.addedNodes) if (n.nodeType === 1) { if (n.tagName === 'SELECT') fancySelect(n); else if (n.querySelector) n.querySelectorAll('select').forEach(fancySelect); } if (fsOpen && !document.body.contains(fsOpen.btn)) fsClose(); }).observe(document.body, { childList: true, subtree: true });

/* ================= IN-APP UPDATES (GitHub Releases) ================= */
// Publish a release in this repo with Serein.apk and Serein-Setup-x.y.z.exe attached — every copy of Serein will offer to update itself.
let UPDATE_REPO = 'shadow1-ui/PULSE-Music-app'; try { UPDATE_REPO = localStorage.getItem('pulse.updRepo') || UPDATE_REPO; } catch {}
const UPD = { info: null, checking: false, last: null };
// remember a found update between launches, so the home banner is there right away
const verCmp = (a, b) => { const x = String(a).split('.').map(Number), y = String(b).split('.').map(Number); for (let i = 0; i < Math.max(x.length, y.length); i++) { const d = (x[i] || 0) - (y[i] || 0); if (d) return d; } return 0; };
const updPlatform = () => window.PulseNative ? 'android' : window.PulseDesktop ? 'windows' : 'web';
try { const i = JSON.parse(localStorage.getItem('pulse.updInfo') || 'null'); if (i && i.ver && verCmp(i.ver, VERSION) > 0) UPD.info = i; else localStorage.removeItem('pulse.updInfo'); } catch {}
function updStateText() {
  if (!UPDATE_REPO) return 'Проверка обновлений пока не настроена';
  if (UPD.checking) return 'Проверяю…';
  if (UPD.info) return `Доступна версия ${UPD.info.ver}`;
  if (UPD.failed) return 'Не удалось проверить обновления. Попробуйте ещё раз';
  if (UPD.last) return 'У вас последняя версия';
  return 'Serein сам проверяет обновления при запуске';
}
function paintUpdState() { const el = $('#updState'); if (el) el.textContent = updStateText(); }
async function getJSON(url) {
  const match = url.match(/^https:\/\/api\.github\.com\/repos\/shadow1-ui\/PULSE-Music-app\/releases\/(latest|tags\/(v\d+\.\d+\.\d+))$/);
  const releaseURL = /^https:\/\/api\.github\.com\/repos\/shadow1-ui\/PULSE-Music-app\/releases(?:[/?]|$)/.test(url);
  const relay = releaseURL && (updPlatform() === 'windows' || !match) ? 'https://music.pulse-apps.workers.dev/api/yt?u=' + encodeURIComponent(url) : match ? 'https://music.pulse-apps.workers.dev/api/update/releases/' + (match[2] || 'latest') : '';
  for (const source of relay ? [relay, url] : [url]) {
    const ac = new AbortController(), timer = setTimeout(() => ac.abort(), 10000);
    try { const r = await fetch(source, { headers: { Accept: 'application/json' }, cache: 'no-store', signal: ac.signal }); if (r.status === 404) throw new Error('сервер ответил 404'); if (!r.ok) throw new Error('network'); return await r.json(); }
    catch (e) { if (source === url && / 404$/.test(e.message)) throw e; }
    finally { clearTimeout(timer); }
  }
  if (nativeOK()) { const r = await nativeFetch(url, { headers: { Accept: 'application/vnd.github+json' } }); if (r.status === 404) throw new Error('сервер ответил 404'); if (r.status !== 200) throw new Error('network'); return JSON.parse(r.text); }
  throw new Error('network');
}
function releaseAsset(j, platform) {
  const assets = Array.isArray(j.assets) ? j.assets : [];
  return platform === 'android' ? assets.find(a => /\.apk$/i.test(a.name) && a.state !== 'new') : assets.find(a => /setup.*\.exe$/i.test(a.name) && a.state !== 'new') || assets.find(a => /\.exe$/i.test(a.name) && a.state !== 'new');
}
async function platformRelease(platform, manual = false) {
  if (platform !== 'web' && UPDATE_REPO === 'shadow1-ui/PULSE-Music-app') {
    try { const feed = await getJSON('https://music.pulse-apps.workers.dev/api/update/feed'); const j = feed?.releases?.[platform];
      if (feed.repo === UPDATE_REPO && j && !j.draft && !j.prerelease && /^v?\d+\.\d+\.\d+$/.test(j.tag_name || '') && releaseAsset(j, platform) && (!manual || verCmp(j.tag_name.replace(/^v/,''), VERSION) > 0)) return j;
    } catch {}
  }
  if (platform === 'web') return getJSON(`https://api.github.com/repos/${UPDATE_REPO}/releases/latest`);
  let best = null;
  for (let page = 1; page <= 10; page++) {
    const rows = await getJSON(`https://api.github.com/repos/${UPDATE_REPO}/releases?per_page=100&page=${page}`);
    if (!Array.isArray(rows)) throw new Error('releases');
    for (const j of rows) {
      const ver = String(j.tag_name || '').replace(/^v/i, '');
      if (j.draft || j.prerelease || !/^\d+\.\d+\.\d+$/.test(ver) || !releaseAsset(j, platform)) continue;
      if (!best || verCmp(ver, String(best.tag_name).replace(/^v/i, '')) > 0) best = j;
    }
    if (rows.length < 100) return best;
  }
  // An incomplete release history is not proof that this copy is up to date.
  throw new Error('release history incomplete');
}
async function checkUpdate(manual = false) {
  if (!UPDATE_REPO) { if (manual) toast('Проверка обновлений пока не настроена'); return; }
  if (UPD.checking) return; UPD.checking = true; paintUpdState();
  try {
    const platform = updPlatform(), j = await platformRelease(platform, manual);
    if (!j) throw new Error('no platform release');
    const ver = String(j.tag_name || '').replace(/^v/i, '');
    UPD.failed = false; UPD.last = Date.now(); try { localStorage.setItem('pulse.updAt', UPD.last); } catch {}
    const asset = platform === 'web' ? null : releaseAsset(j, platform);
    if (ver && verCmp(ver, VERSION) > 0 && (asset || updPlatform() === 'web')) {
      if (UPD.info && verCmp(UPD.info.ver, ver) > 0) { UPD.checking = false; paintUpdState(); paintUpdBanner(); return; }
      UPD.info = { ver, notes: String(j.body || '').trim(), url: asset && asset.browser_download_url, name: asset && asset.name, size: asset && asset.size, mirror: asset && asset.mirror_download_url, sha: asset && /^sha256:[a-f0-9]{64}$/.test(asset.digest || '') ? asset.digest.slice(7) : '', page: j.html_url, date: j.published_at };
      try { localStorage.setItem('pulse.updInfo', JSON.stringify(UPD.info)); } catch {}
      if (manual) { UPD.hidden = null; paintUpdBanner(); } else paintUpdBanner();
    } else if (!UPD.info || verCmp(UPD.info.ver, VERSION) <= 0) { UPD.info = null; try { localStorage.removeItem('pulse.updInfo'); } catch {} paintUpdBanner(); if (manual) toast('У вас последняя версия Serein ✨'); }
  } catch (e) { UPD.failed = true; if (manual) toast('Не удалось проверить обновления. Попробуйте ещё раз'); }
  UPD.checking = false; paintUpdState();
}
// release notes may contain language sections: a line "[ru]" / "[uk]" / "[en]" starts a section; without them the whole text is shown
function updNotesLines(md) {
  const lines = String(md || '').split(/\r?\n/).map(l => l.trim()).filter(Boolean), sec = {};
  const aliases = {ru:'ru',русский:'ru',russian:'ru',uk:'uk',ua:'uk',українська:'uk',украинский:'uk',ukrainian:'uk',en:'en',english:'en',английский:'en'};
  let cur = '_';
  for (const line of lines) {
    const heading = line.replace(/^#+\s*/, '').replace(/\*\*/g, '').replace(/:$/, '').trim().replace(/^\[|\]$/g, '').trim().toLowerCase();
    const lang = Object.prototype.hasOwnProperty.call(aliases,heading) ? aliases[heading] : null;
    if (lang) { cur=lang; sec[cur] ||= []; continue; }
    (sec[cur] ||= []).push(line);
  }
  let lang = window.I18N?.lang || 'ru';
  if (!window.I18N) try { lang = localStorage.getItem('pulse.lang') || lang; } catch {}
  lang = lang.toLowerCase().split(/[-_]/)[0]; if(lang==='ua')lang='uk';
  const pick = [sec[lang],sec.en,sec.ru,sec.uk,sec._].find(v=>v?.length) || [];
  return pick.map(l => l.replace(/^[-*•]\s*/, '').replace(/^#+\s*/, '').replace(/\*\*/g, '')).filter(Boolean).slice(0,14);
}
function updNotesHTML(md) {
  const L = updNotesLines(md); if (!L.length) return '';
  return `<ul class="upd-notes">${L.map((l, i) => `<li style="--i:${i}">${esc(l)}</li>`).join('')}</ul>`;
}
const UPD_IC = '<svg data-ui-name="download" viewBox="0 0 24 24"><path d="M12 3v11m0 0l-4.5-4.5M12 14l4.5-4.5M5 17v2h14v-2" fill="none" stroke="#fff" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
// a found update shows up at once as a floating card (any screen); the update runs right inside it
function updCardHTML() {
  const u = UPD.info; if (!u || UPD.hidden === u.ver) return '';
  const first = updNotesLines(u.notes)[0];
  return `<div class="upd-card" role="dialog" aria-label="Обновление"><div class="upd-c-glow"></div>
    <div class="upd-c-top"><div class="upd-b-ic">${UPD_IC}</div>
    <div class="upd-b-txt"><small>Новая версия</small><b>Доступен Serein ${esc(u.ver)}</b>${first ? `<span class="upd-b-note">${esc(first)}</span>` : ''}</div></div>
    <div class="progress" id="updProg"><i></i></div><div class="upd-c-st" id="updStatus"></div>
    <div class="upd-b-btns"><button class="btn" data-act="updmore">Что нового</button><button class="btn pri" data-act="updnow" data-ok>Обновить</button></div>
    <button class="upd-b-x" data-act="upddismiss" title="Позже" aria-label="Позже"><svg viewBox="0 0 24 24"><path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/></svg></button></div>`;
}
function paintUpdBanner() {
  const old = document.querySelector('.upd-card'); if (old && old.dataset.busy) return;
  const html = updCardHTML();
  if (!html) { old && old.remove(); return; }
  if (old?.dataset.version === UPD.info.ver) return;
  old?.remove();
  const tmp = document.createElement('div'); tmp.innerHTML = html; const card = tmp.firstElementChild; card.dataset.version = UPD.info.ver; document.body.append(card);
  // the card lives outside #main, so it handles its own buttons
  card.addEventListener('click', e => {
    const b = e.target.closest('[data-act]'); if (!b) return; const a = b.dataset.act;
    if (a === 'updmore') showUpdate();
    else if (a === 'updnow') runUpdate(card);
    else if (a === 'upddismiss') { UPD.hidden = UPD.info?.ver; if (!card.dataset.busy) { card.classList.add('out'); setTimeout(() => card.remove(), 300); } }
  });
}
const updDate = d => { try { return new Date(d).toLocaleDateString(({ uk: 'uk-UA', en: 'en-GB' })[localStorage.getItem('pulse.lang')] || 'ru-RU', { day: 'numeric', month: 'long' }); } catch { return ''; } };
function showUpdate(autoStart) {
  const u = UPD.info; if (!u) return;
  const card = document.querySelector('.upd-card'); if (autoStart && card) return runUpdate(card);
  const meta = [u.size ? `${(u.size / 1048576).toFixed(0)} МБ` : '', u.date ? `вышла ${updDate(u.date)}` : ''].filter(Boolean).join(' · ');
  const notes = updNotesHTML(u.notes);
  modal(`<div class="upd-hero"><div class="upd-ic">${UPD_IC}</div></div>
    <h3>Доступно обновление</h3><p class="upd-ver">Serein ${esc(VERSION)} → <b class="upd-v">${esc(u.ver)}</b></p>${meta ? `<div class="upd-meta">${meta}</div>` : ''}
    ${notes ? `<div class="upd-sub">Что нового</div>${notes}` : ''}
    <div class="progress" id="updProg"><i></i></div><div class="hint" id="updStatus">${updPlatform() === 'android' ? 'Android попросит подтвердить установку. Ваша музыка и настройки сохранятся.' : updPlatform() === 'windows' ? 'Serein скачает обновление, установит его и перезапустится. Ваша музыка и настройки сохранятся.' : 'Откроется страница загрузки новой версии.'}</div>
    <div class="row"><button class="btn" data-x>Позже</button><button class="btn pri" data-ok>Обновить</button></div>`, m => {
    m.classList.add('upd-modal');
    m.querySelector('[data-x]').onclick = closeModal;
    m.querySelector('[data-ok]').onclick = () => runUpdate(m);
    if (autoStart) runUpdate(m);
  });
}
// once after an update: show what changed in the version that is now installed
async function whatsNew() {
  let seen = null; try { seen = localStorage.getItem('pulse.seenVer'); localStorage.setItem('pulse.seenVer', VERSION); } catch { return; }
  if (!seen || verCmp(VERSION, seen) <= 0 || !UPDATE_REPO) return;
  try {
    const j = await getJSON(`https://api.github.com/repos/${UPDATE_REPO}/releases/tags/v${VERSION}`), notes = updNotesHTML(j.body);
    if (!notes || $('#modalBg').classList.contains('show')) return;
    modal(`<div class="upd-hero"><div class="upd-ic done"><svg viewBox="0 0 24 24"><path d="M5 12.5l4.5 4.5L19 7.5" fill="none" stroke="#fff" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></div></div>
      <h3>Serein обновлён</h3><p class="upd-ver">Теперь у вас версия <b class="upd-v">${esc(VERSION)}</b></p><div class="upd-sub">Что нового</div>${notes}
      <div class="row"><button class="btn pri" data-x>Отлично</button></div>`, m => { m.classList.add('upd-modal'); m.querySelector('[data-x]').onclick = closeModal; });
  } catch {}
}
function updProgress(m, f, txt) { const pr = m.querySelector('#updProg'), st = m.querySelector('#updStatus'); if (pr) { pr.classList.add('show'); pr.querySelector('i').style.width = Math.round(f * 100) + '%'; } if (st && txt) st.textContent = txt; }
async function runUpdate(m) {
  const u = UPD.info, ok = m.querySelector('[data-ok]'), p = updPlatform(); UPD.box = m;
  if (m.classList.contains('upd-card') && $('#modalBg').classList.contains('show') && $('#modal').classList.contains('upd-modal')) closeModal();
  if (p === 'web' || !u.url) { open(u.page, '_blank'); return m.classList.contains('upd-card') ? m.remove() : closeModal(); }
  if (p === 'android') {
    if (!PulseNative.canInstall()) { updProgress(m, 0, 'Разрешите Serein устанавливать обновления: включите переключатель и вернитесь назад, затем нажмите «Обновить» ещё раз.'); PulseNative.allowInstall(); return; }
    ok.disabled = true; m.dataset.busy = '1'; updProgress(m, 0, 'Скачиваю обновление…');
    window.pulseUpd = r => {
      if (r.error) { delete m.dataset.busy; ok.disabled = false; updProgress(m, 0, r.error === 'integrity' ? 'Не удалось проверить файл обновления. Скачайте его ещё раз' : r.error === 'install' || r.error === 'confirm' ? 'Установка не завершена. Нажмите «Обновить», чтобы повторить' : 'Не удалось скачать обновление. Проверьте подключение и попробуйте ещё раз'); return; }
      if (r.p != null && !r.stage) updProgress(m, r.p, `Скачиваю обновление… ${Math.round(r.p * 100)}%`);
      if (r.stage === 'retry') updProgress(m, r.p || 0, 'Соединение прервалось. Пробую скачать ещё раз…');
      if (r.stage === 'verify') updProgress(m, 1, 'Проверяю обновление…');
      if (r.stage === 'install' || r.stage === 'confirm') updProgress(m, 1, 'Подтвердите установку в окне Android');
      if (r.stage === 'done') updProgress(m, 1, 'Готово — Serein обновлён');
    };
    if (typeof PulseNative.installUpdateChecked === 'function') {
      const mirror = /^https:\/\/music\.pulse-apps\.workers\.dev\/api\/update\/android\/v\d+\.\d+\.\d+$/.test(u.mirror || '') ? u.mirror : /^\d+\.\d+\.\d+$/.test(u.ver) ? 'https://music.pulse-apps.workers.dev/api/update/android/v' + u.ver : u.url;
      PulseNative.installUpdateChecked(mirror, u.url, Number(u.size) || 0, u.sha || '');
    } else PulseNative.installUpdate(u.url); return;
  }
  ok.disabled = true; m.dataset.busy = '1'; updProgress(m, 0, 'Скачиваю обновление…');
  try {
    if (!UPD.hooked) { UPD.hooked = true; PulseDesktop.onUpdProgress((f, bytes, stage) => { const mm = UPD.box || $('#modal'); if (mm && mm.querySelector('#updProg')) updProgress(mm, f, stage === 'retry' ? 'Соединение прервалось. Пробую скачать ещё раз…' : stage === 'verify' ? 'Проверяю обновление…' : `Скачиваю обновление… ${Math.round(f * 100)}%`); });
      if (PulseDesktop.onUpdError) PulseDesktop.onUpdError(code => { const mm = UPD.box; if (!mm) return; delete mm.dataset.busy; const button = mm.querySelector('[data-ok]'); if (button) button.disabled = false; updProgress(mm, 0, code === 'integrity' ? 'Не удалось проверить файл обновления. Скачайте его ещё раз' : 'Установка не завершена. Нажмите «Обновить», чтобы повторить'); }); }
    const file = await PulseDesktop.updDownload(u.url, u.name, { ver: u.ver, size: Number(u.size), sha: u.sha });
    updProgress(m, 1, 'Устанавливаю… Serein перезапустится через несколько секунд');
    setTimeout(() => PulseDesktop.updInstall(file), 600);
  } catch (e) { delete m.dataset.busy; ok.disabled = false; updProgress(m, 0, /integrity|invalid/.test(e.message || '') ? 'Не удалось проверить файл обновления. Скачайте его ещё раз' : 'Не удалось скачать обновление. Проверьте подключение и попробуйте ещё раз'); }
}
// check right after launch, then every 20 min while open and when the window comes back (at most once per 10 min)
let updateAttempt = 0;
function autoUpdCheck(force) {
  if (document.hidden || updPlatform() === 'web' || UPD.checking) return;
  const gap = UPD.failed ? 120000 : force === true ? 5000 : 30000;
  if (Date.now() - updateAttempt < gap) return;
  updateAttempt = Date.now(); checkUpdate(false);
}
setTimeout(() => { paintUpdBanner(); autoUpdCheck(true); }, 0);
setInterval(autoUpdCheck, 30000);
for (const event of ['focus','online','pulse:resume']) addEventListener(event, () => autoUpdCheck(true));
document.addEventListener('visibilitychange', () => { if (!document.hidden) autoUpdCheck(true); });
setTimeout(() => { if (updPlatform() !== 'web') whatsNew(); }, 4000);

/* ================= EXIT ANIMATION (Windows) =================
   the window asks before closing: music fades out, the UI sinks away,
   the Serein monogram is traced and gently dissolves into the closing aperture */
window.pulseExit = function () {
  if (S.cfg.exitAnim === false || document.hidden || window.pulseExit.on) return 0;
  window.pulseExit.on = true;
  const T = 1650, v0 = V(), t0 = performance.now();
  const fadeT = setInterval(() => { const k = Math.max(0, 1 - (performance.now() - t0) / 1100); decks.forEach(d => { try { dVol(d, v0 * k * k); } catch {} }); if (k <= 0) clearInterval(fadeT); }, 40);
  const fx = document.createElement('div'); fx.className = 'exit-fx';
  fx.innerHTML = `<div class="ex-scr"><div class="ex-bg"></div><div class="ex-ring"></div><div class="ex-ring r2"></div>
    <svg class="ex-mark" viewBox="0 0 256 256" aria-label="Serein"><defs><mask id="ex-serein-cut" maskUnits="userSpaceOnUse" x="-32" y="-32" width="320" height="320"><rect x="-32" y="-32" width="320" height="320" fill="white"/><path d="M127 104l13 6-29 53-13-6z" fill="black"/></mask></defs><path class="ex-line" mask="url(#ex-serein-cut)" pathLength="100" d="M179 65 C155 43 107 41 81 59 C56 76 58 98 86 112 L147 141 C178 156 181 179 156 195 C129 212 88 204 64 183" fill="none" stroke="currentColor" stroke-width="28" stroke-linecap="round" stroke-linejoin="round"/></svg>
    <div class="ex-txt">До встречи</div></div>`;
  document.body.append(fx);
  const app = $('#app'), E = 'cubic-bezier(.5,0,.2,1)';
  try { app.animate([{ transform: 'none', filter: 'blur(0) brightness(1)', opacity: 1 }, { transform: 'scale(.9)', filter: 'blur(8px) brightness(.4)', opacity: 0 }], { duration: 650, easing: E, fill: 'forwards' }); } catch {}
  const q = s => fx.querySelector(s);
  q('.ex-bg').animate([{ opacity: 0 }, { opacity: 1 }], { duration: 450, fill: 'forwards' });
  q('.ex-mark').animate([{ transform: 'scale(.6)', opacity: 0 }, { transform: 'scale(1.08)', opacity: 1, offset: .6 }, { transform: 'scale(1)', opacity: 1 }], { duration: 600, delay: 120, easing: 'cubic-bezier(.3,1.6,.4,1)', fill: 'both' });
  q('.ex-line').animate([{ strokeDashoffset: 100 }, { strokeDashoffset: 0 }], { duration: 520, delay: 160, easing: 'cubic-bezier(.6,0,.3,1)', fill: 'both' });
  q('.ex-mark').animate([{ opacity: 1, filter: 'blur(0px)' }, { opacity: 0, filter: 'blur(8px)' }], { duration: 420, delay: 920, fill: 'forwards' });
  for (const [sel, d] of [['.ex-ring', 520], ['.ex-ring.r2', 700]]) q(sel).animate([{ transform: 'scale(.4)', opacity: 0 }, { transform: 'scale(.7)', opacity: .9, offset: .12 }, { transform: 'scale(3.4)', opacity: 0 }], { duration: 900, delay: d, easing: 'cubic-bezier(.2,.7,.3,1)', fill: 'both' });
  q('.ex-txt').animate([{ transform: 'translateY(14px)', opacity: 0, letterSpacing: '.6em' }, { transform: 'none', opacity: 1, letterSpacing: '.32em' }], { duration: 600, delay: 380, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'both' });
  q('.ex-scr').animate([{ transform: 'scale(1,1)', filter: 'brightness(1)' }, { transform: 'scale(1,.004)', filter: 'brightness(3)', offset: .55 }, { transform: 'scale(0,.004)', filter: 'brightness(5)' }], { duration: 520, delay: 1080, easing: 'cubic-bezier(.7,0,.3,1)', fill: 'both' });
  setTimeout(() => { try { PulseDesktop.exitNow(); } catch {} }, T);
  return T;
};

/* ================= OFFLINE DOWNLOADS (YouTube → saved audio file) =================
   the audio stream is requested from YouTube by the app (native side, no CORS) and pulled through the local
   /__dl proxy (Android: intercepted request, Windows: local server) in 2 MB parts, then kept in IndexedDB */
const DL = { q: [], on: new Set(), smart: new Set(), prog: new Map(), fail: 0, done: 0, log: [] };
// short technical log of the latest download attempts (Settings → Downloads → report)
function dlLog(m) { DL.log.push(new Date().toISOString().slice(11, 19) + ' ' + m); if (DL.log.length > 60) DL.log.splice(0, DL.log.length - 60); }
function dlReport() { return `Serein ${VERSION} · ${window.PulseDesktop ? 'Windows' : window.PulseNative ? 'Android' : 'web'} · ${navigator.userAgent}\n` + DL.log.join('\n'); }
const DL_IC = '<svg data-ui-name="download" viewBox="0 0 24 24" class="dl-svg"><path d="M12 3v11m0 0-4.5-4.5M12 14l4.5-4.5M5 19h14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const dlOK = () => nativeOK();
const offlineOK = id => { const t = S.tracks.get(id); return !!t && (t.kind === 'local' || !!t.dl); };
const fmtMB = b => b > 1073741824 ? (b / 1073741824).toFixed(1).replace('.', ',') + ' ГБ' : Math.max(1, Math.round(b / 1048576)) + ' МБ';
function dlBadge(id) {
  const t = S.tracks.get(id); if (!t) return '';
  if (t.dl) return `<i class="t-dl done" title="Скачано">${DL_IC}</i>`;
  if (DL.on.has(id) || DL.q.includes(id)) return `<i class="t-dl run" style="--p:${Math.round((DL.prog.get(id) || 0) * 100)}%" title="Скачивается"></i>`;
  return '';
}
/* ---------- «Скачанное»: downloaded playlists + all downloaded tracks ---------- */
function dlIds() {
  const key = t => t.dl ? [t.dl.b || t.dl.at || 0, t.dl.o || 0] : (DL.ord?.get(t.id) || [Date.now(), 0]);
  return [...S.tracks.values()].filter(t => t.kind === 'yt' && (t.dl || DL.q.includes(t.id) || DL.on.has(t.id)))
    .sort((a, b) => { const x = key(a), y = key(b); return y[0] - x[0] || x[1] - y[1]; }).map(t => t.id);
}
function dlLists() {
  const all = [{ special: 'liked', id: '__liked', name: 'Любимое', trackIds: [...S.liked].filter(id => S.tracks.has(id)) }, ...S.playlists];
  return all.map(p => { const yt = p.trackIds.map(id => S.tracks.get(id)).filter(t => t && t.kind === 'yt'); return { p, n: yt.filter(t => t.dl).length, tot: yt.length }; }).filter(x => x.n);
}
function dlCoverHTML(big) { return `<div class="pl-cov dl-cov" style="display:grid;place-items:center;grid-template-columns:1fr">${DL_IC}</div>`; }
function viewDownloads() {
  const ids = dlIds().filter(id=>!isOffline() || offlineOK(id)), sz = [...S.tracks.values()].reduce((a, t) => a + (t.dl?.size || 0), 0), lists = dlLists();
  const card = ({ p, n, tot }) => `<div class="card" data-pl="${p.id}"><div class="cov" style="overflow:hidden">${plCoverHTML(p)}</div><b>${esc(p.name)}</b><small>${n === tot ? 'Скачано полностью' : `Скачано ${n} из ${tot}`}</small><div class="fab" data-dlplay="${p.id}">${ICON.play}</div></div>`;
  const extra = (lists.length ? `<h2 class="dl-h">Плейлисты</h2><div class="grid dl-grid">${lists.map(card).join('')}</div>` : '') + (ids.length ? '<h2 class="dl-h">Все скачанные треки</h2>' : '');
  return listView({ eyebrow: 'Без интернета', title: 'Скачанное', sub: `${trk(ids.length)}${sz ? ' · ' + fmtMB(sz) : ''} · играют без интернета`, cover: dlCoverHTML(), ids, extra,
    filterable: ids.length > 8 }).replace(emptyHTML('💿', 'Здесь пусто', 'Добавьте музыку — файлы или ссылки с YouTube.'), emptyHTML('⬇️', 'Пока ничего не скачано', 'Откройте плейлист и нажмите кнопку скачивания или скачайте трек прямо из плеера.'));
}
// player button: download the current track
function npDlPaint() {
  const b = $('#btnDl'); if (!b) return;
  const t = S.tracks.get(S.cur), ok = dlOK() && t && t.kind === 'yt' && !t.live;
  b.hidden = !ok; if (!ok) return;
  const run = DL.on.has(t.id) || DL.q.includes(t.id), st = t.dl ? 'done' : run ? 'run' : '';
  b.className = 'tool dl-tool ' + st; b.style.setProperty('--p', Math.round(Math.max(0, DL.prog.get(t.id) || 0) * 100) + '%');
  b.querySelector('span').textContent = t.dl ? 'Скачано' : run ? 'Скачивается' : 'Скачать';
}
function npDlAct(b) {
  const t = S.tracks.get(S.cur); if (!t || t.kind !== 'yt') return;
  if (t.live) return toast('Прямые эфиры нельзя скачать как обычный трек');
  if (DL.on.has(t.id) || DL.q.includes(t.id)) { dlCancel([t.id]); toast('Загрузка отменена'); return; }
  if (!t.dl) return dlAdd([t.id]);
  const r = b.getBoundingClientRect();
  ctxMenu(r.left, r.top - 8, [{ label: 'Открыть «Скачанное»', fn: () => { setPlayerSheet(false); go2({ name: 'downloads' }); } }, { label: 'Удалить загрузку', danger: true, fn: () => dlRemove([t.id]) }]);
}
function paintDL(id) {
  $$(`.tr[data-id="${id}"] .t-sub`).forEach(el => { const old = el.querySelector('.t-dl'), h = dlBadge(id); if (old) { if (!h) old.remove(); else if (old.classList.contains('run') && h.includes('run')) old.style.setProperty('--p', Math.round((DL.prog.get(id) || 0) * 100) + '%'); else old.outerHTML = h; } else if (h) el.insertAdjacentHTML('afterbegin', h); });
  const b = $('[data-act="dlview"]');
  if(b){const template=document.createElement('template');template.innerHTML=dlViewBtn(S.ctxView);const next=template.content.firstElementChild;
    if(b.className!==next.className)b.className=next.className;if(b.title!==next.title)b.title=next.title;
    const progress=next.style.getPropertyValue('--p');if(b.style.getPropertyValue('--p')!==progress)b.style.setProperty('--p',progress);
  }
  if (id === S.cur) npDlPaint();
  const st = $('#dlStat'); if (st) updateDownloadPanel(st,dlStat(S.ctxView));
}
function updateDownloadPanel(st,html){
  const template=document.createElement('template');template.innerHTML=html;const next=template.content.firstElementChild;
  if(next.hidden){
    if(st.hidden||st._dlExit)return;
    if(!motionAllowed()){st.replaceWith(next);return;}
    st.inert=true;const h=st.offsetHeight,mb=getComputedStyle(st).marginBottom;
    const exit=st._dlExit=trackMotion(st.animate([{height:h+'px',marginBottom:mb,opacity:1,transform:'none'},{height:'0px',marginBottom:'0px',paddingTop:'0px',paddingBottom:'0px',opacity:0,transform:'translate3d(0,-6px,0)'}],{duration:260,easing:'cubic-bezier(.4,0,.8,.3)',fill:'forwards'}));
    exit.finished.then(()=>{if(st._dlExit===exit&&st.isConnected)st.replaceWith(next);},()=>{if(st._dlExit===exit){st._dlExit=null;st.inert=false;if(st.isConnected && dlStat(S.ctxView).includes(' hidden'))st.replaceWith(next);}});return;
  }
  if(st._dlExit){st._dlExit.cancel();st._dlExit=null;st.inert=false;}
  if(st.hidden){st.replaceWith(next);if(motionAllowed())trackMotion(next.animate([{opacity:0,transform:'translate3d(0,-8px,0) scale(.985)'},{opacity:1,transform:'none'}],{duration:340,easing:'cubic-bezier(.22,1,.36,1)'}));return;}
  // Preserve the bar and button: replacing them for each percentage interrupts
  // the width transition, focus and the browser's compositor work.
  for(const selector of ['.dl-stat-top b','.dl-stat-top span','.dl-stat-sub:not(.dl-warn)','.dl-warn']){
    const a=st.querySelector(selector),b=next.querySelector(selector);
    if(a&&b){if(a.innerHTML!==b.innerHTML)a.innerHTML=b.innerHTML;}
    else if(a&&!b)a.remove();else if(!a&&b)st.append(b);
  }
  const a=st.querySelector('.dl-bar i'),b=next.querySelector('.dl-bar i');if(a&&b&&a.style.width!==b.style.width)a.style.width=b.style.width;
}
// progress panel under the toolbar while tracks of the open list are downloading
function dlStat(ids) {
  if (!DL.on.size && !DL.q.length) return '<div id="dlStat" hidden></div>';
  const queued = new Set(DL.q);
  let active = 0, doneN = 0, part = 0, cur;
  for (const id of ids || []) {
    const t = S.tracks.get(id); if (!t || t.kind !== 'yt') continue;
    const running = DL.on.has(t.id);
    if (running || queued.has(t.id)) { active++; part += Math.max(0, DL.prog.get(t.id) || 0); if (!cur && running) cur = t; }
    if (t.dl && DL.at && t.dl.at >= DL.at) doneN++;
  }
  if (!active) return '<div id="dlStat" hidden></div>';
  const tot = active + doneN, pct = Math.min(100, Math.round((doneN + part) / tot * 100));
  const slow = Date.now() - (DL.slow || 0) < 120000;
  return `<div id="dlStat" class="dl-stat"><div class="dl-stat-top"><b>Скачано ${doneN} из ${tot}</b><span>${pct}%</span><button class="dl-stat-x" data-act="dlstop">Отменить</button></div><div class="dl-bar"><i style="width:${pct}%"></i></div>${cur ? `<div class="dl-stat-sub"><span>Сейчас скачивается:</span> <span class="t-title">${esc(cur.title)}</span></div>` : ''}${slow ? '<div class="dl-stat-sub dl-warn">YouTube ограничил запросы, поэтому загрузка идёт медленнее</div>' : ''}</div>`;
}
function dlViewBtn(ids) {
  const queued = new Set(DL.q);
  let count=0, done=0, progress=0, run=false;
  for(const id of ids){const t=S.tracks.get(id);if(!t||t.kind!=='yt')continue;count++;if(t.dl)done++;if(DL.on.has(t.id)||queued.has(t.id))run=true;progress+=Math.max(0,DL.prog.get(t.id)||0);}
  const st = done === count ? 'done' : run ? 'run' : '';
  return `<button class="icon-btn dl-btn ${st}" data-act="dlview" title="${st === 'done' ? 'Скачано' : run ? 'Скачивается' : 'Скачать'}" style="--p:${count ? Math.round((done + progress) / count * 100) : 0}%">${DL_IC}</button>`;
}
function dlViewAct(b) {
  const ids = S.ctxView, yt = ids.filter(id => S.tracks.get(id)?.kind === 'yt'), r = b.getBoundingClientRect();
  const left = yt.filter(id => !S.tracks.get(id).dl), run = yt.filter(id => DL.on.has(id) || DL.q.includes(id));
  const items = [];
  if (left.length > run.length) items.push({ label: `Скачать: ${trk(left.length - run.length)}`, fn: () => dlAdd(left) });
  if (run.length) items.push({ label: 'Отменить загрузку', fn: () => dlCancel(run) });
  if (yt.length > left.length) items.push({ label: 'Удалить загрузки', danger: true, fn: () => dlRemove(yt) });
  if (items.length === 1 && !items[0].danger) return items[0].fn();
  ctxMenu(r.left, r.bottom + 6, items);
}
function dlSave() { saveKV('dlq', [...DL.on, ...DL.q].filter(id=>!DL.smart.has(id))); }
const smartNum=(key,fallback=0)=>{const n=Number(S.cfg[key] ?? fallback);return Number.isFinite(n)&&n>=0?Math.floor(n):fallback;};
const smartLimitBytes=()=>smartNum('smartMaxMB') ? smartNum('smartMaxMB')*1048576 : Infinity;
const smartRoom=()=>Math.max(0,smartLimitBytes()-smartUsed());
function smartUsed(){return [...S.tracks.values()].filter(t=>t.dl?.smart).reduce((n,t)=>n+(t.dl.size||0),0);}
function smartAllowed(){
  if(!S.cfg.smartDownloads||isOffline()||!dlOK())return false;
  if(S.cfg.smartAnyNetwork)return true;
  try { const n=window.PulseNative?.networkMetered?.();if(n===0)return true;if(n===1)return false; } catch {}
  const c=navigator.connection;return !!c && (c.type==='wifi'||c.type==='ethernet') && c.saveData!==true;
}
function smartStop(){if(!DL.smart.size)return;for(const id of DL.smart){if(DL.on.has(id))DL.prog.set(id,-1);else {DL.q=DL.q.filter(x=>x!==id);DL.smart.delete(id);}}dlSave();}
let smartBusy=false; const smartFailures=new Map();
async function smartTick(){
  if(smartBusy||!sessionReady||!smartAllowed()||DL.on.size||DL.q.length)return;
  smartBusy=true;
  try { const auto=[...S.tracks.values()].filter(t=>t.dl?.smart);if((smartNum('smartMaxTracks') && auto.length>=smartNum('smartMaxTracks')) || smartUsed()>=smartLimitBytes())return;
    try{const e=await navigator.storage?.estimate?.();if(e && Number.isFinite(e.quota)&&Number.isFinite(e.usage)&&e.quota-e.usage<smartNum('smartReserveMB',64)*1048576)return;}catch{}
    if(!smartAllowed()||DL.on.size||DL.q.length)return;
    const source=S.cfg.smartSource||'both',ids=[...new Set(source==='recent'?S.recent:source==='liked'?[...S.liked]:source==='all'?sortedTracks().map(t=>t.id):[...S.recent,...S.liked])];const max=smartNum('smartMaxMinutes')*60;const id=ids.find(id=>{const t=S.tracks.get(id);return t?.kind==='yt'&&!t.dl&&!t.live&&(!max||!t.duration||t.duration<=max)&&(smartFailures.get(id)||0)<Date.now();});
    if(id){DL.smart.add(id);dlAdd([id],true);}
  }finally{smartBusy=false;}
}
setInterval(()=>{if(!smartAllowed())smartStop();else smartTick();},30000);
addEventListener('online',()=>setTimeout(smartTick,2000));document.addEventListener('visibilitychange',()=>{if(!document.hidden)setTimeout(smartTick,2000);});
function dlAdd(ids, quiet) {
  if (!dlOK()) return toast('Скачивание работает в приложении для Windows и Android');
  const add = ids.filter(id => { const t = S.tracks.get(id); return t && t.kind === 'yt' && !t.live && !t.dl && !DL.q.includes(id) && !DL.on.has(id); });
  if (!add.length) { if (!quiet) toast(ids.some(id=>S.tracks.get(id)?.live) ? 'Прямой эфир нельзя скачать как обычный трек' : 'Эти треки уже скачаны'); return; }
  if (!DL.on.size && !DL.q.length) DL.at = Date.now();
  DL.ord = DL.ord || new Map(); add.forEach((id, i) => DL.ord.set(id, [DL.at, (DL.ordN = (DL.ordN || 0) + 1)]));
  add.forEach(id => { keepTrack(id); DL.q.push(id); paintDL(id); });
  if (!quiet) toast(add.length > 1 ? `Скачиваю ${trk(add.length)}…` : 'Скачиваю трек…');
  dlSave(); dlPump();
}
function dlCancel(ids) { DL.q = DL.q.filter(id => !ids.includes(id)); ids.forEach(id => { if (DL.on.has(id)) DL.prog.set(id, -1); paintDL(id); }); dlSave(); }
async function dlRemove(ids) {
  dlCancel(ids); let n = 0;
  for (const id of ids) { const t = S.tracks.get(id); if (!t || t.kind !== 'yt' || !t.dl) continue; t.dl = null; if (urls.has(id)) { URL.revokeObjectURL(urls.get(id)); urls.delete(id); } try { await DB.del('blobs', id); await DB.put('tracks', t); } catch {} n++; paintDL(id); }
  if (n) toast(n > 1 ? `Загрузки удалены: ${trk(n)}` : 'Загрузка удалена');
  if (S.view.name === 'settings' || S.view.name === 'downloads') render(true);
}
function dlPump() {
  if(isOffline())return;
  while (DL.on.size < (Date.now() - (DL.slow || 0) < 120000 ? 1 : 2) && DL.q.length) { const id = DL.q.shift(); DL.on.add(id); dlOne(id).finally(() => { DL.on.delete(id); DL.prog.delete(id); const wasSmart=DL.smart.delete(id); if(wasSmart && !S.tracks.get(id)?.dl?.smart)smartFailures.set(id,Date.now()+15*60*1000); dlSave(); paintDL(id); if(wasSmart && S.tracks.get(id)?.dl?.smart)setTimeout(smartTick,10000); if (!DL.on.size && !DL.q.length) dlFinish(); else dlPump(); }); }
}
function dlFinish() {
  if (DL.done || DL.fail) toast(DL.fail ? (DL.done ? `Скачано: ${trk(DL.done)}. Не удалось: ${trk(DL.fail)}. Причина: ${DL.err}` : `Не удалось скачать: ${trk(DL.fail)}. Причина: ${DL.err}`) + (DL.fail ? '. Отчёт: «Настройки» → «Загрузки»' : '') : DL.done > 1 ? `Скачано: ${trk(DL.done)} ✨` : 'Трек скачан ✨', DL.fail ? 7000 : 3300);
  DL.done = DL.fail = 0; DL.err = ''; DL.re = new Set();
  if (S.view.name === 'settings' || S.view.name === 'downloads') render(true);
}
// several YouTube app clients, tried in order until one gives a file that really downloads.
// VISIONOS / ANDROID_VR need no "PO token". IOS goes last: without a token it often gives only the first ~1 MB of music videos (checked 2026-10).
const YTC = [
  { n: 'VISIONOS', id: 101, v: '1.02', ua: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 15_7_3) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15', x: { deviceMake: 'Apple', deviceModel: 'RealityDevice17,1', osName: 'visionOS', osVersion: '26.5.23O471' } },
  { n: 'ANDROID_VR', id: 28, v: '1.60.19', ua: 'com.google.android.apps.youtube.vr.oculus/1.60.19 (Linux; U; Android 12L; eureka-user Build/SQ3A.220605.009.A1) gzip', x: { deviceMake: 'Oculus', deviceModel: 'Quest 3', androidSdkVersion: 32, osName: 'Android', osVersion: '12L' } },

  { n: 'IOS', id: 5, v: '20.10.4', ua: 'com.google.ios.youtube/20.10.4 (iPhone16,2; U; CPU iOS 18_3_2 like Mac OS X;)', x: { deviceMake: 'Apple', deviceModel: 'iPhone16,2', osName: 'iPhone', osVersion: '18.3.2.22D82' } },
];
const VR = { ua: YTC[0].ua, vd: '' }; // vd: visitorData from YouTube, sent back on later requests
function dlReason(m) {
  m = String(m || '');
  if (/not a bot|confirm you|LOGIN_REQUIRED|reloaded/i.test(m)) return WEB ? 'YouTube не отдаёт этот трек серверу Serein. Скачайте его в приложении Serein для Android или Windows — там загрузка идёт с вашего устройства' : 'YouTube временно ограничил запросы из вашей сети. Повторите попытку позже';
  if (/HTTP 403/.test(m)) return 'сервер YouTube отклонил загрузку';
  if (/HTTP 4\d\d|HTTP 5\d\d|empty|Failed to fetch|NetworkError|network|нет ответа|сеть/i.test(m)) return 'ошибка сети при загрузке';
  if (/unavailable|private|removed|not available|недоступно/i.test(m)) return 'трек недоступен на YouTube';
  if (/age|inappropriate/i.test(m)) return 'трек имеет возрастное ограничение';
  if (/нет аудиодорожки|повреждён/.test(m)) return m;
  return 'не удалось получить аудио';
}
// audio link from one client (index i)
async function ytAudioOne(v, i, quality = S.cfg.dlq) {
  const c = YTC[i];
  const client = { clientName: c.n, clientVersion: c.v, hl: 'en', gl: 'US', userAgent: c.ua, ...c.x }; if (VR.vd) client.visitorData = VR.vd;
  const body = JSON.stringify({ context: { client }, videoId: v, contentCheckOk: true, racyCheckOk: true });
  const hd = { 'Content-Type': 'application/json', 'User-Agent': c.ua, 'X-YouTube-Client-Name': String(c.id), 'X-YouTube-Client-Version': c.v, 'X-Pulse-Anon': '1' };
  if (VR.vd) hd['X-Goog-Visitor-Id'] = VR.vd;
  const r = await nativeFetch('https://www.youtube.com/youtubei/v1/player?prettyPrint=false', { method: 'POST', body, headers: hd });
  if (r.status !== 200) throw new Error(r.status ? 'HTTP ' + r.status : 'network: ' + r.text);
  const j = JSON.parse(r.text), ps = j.playabilityStatus || {};
  if (j.responseContext?.visitorData && !VR.vd) VR.vd = j.responseContext.visitorData;
  if (ps.status !== 'OK') throw new Error(ps.status + ': ' + (ps.reason || ''));
  const fm = (j.streamingData?.adaptiveFormats || []).filter(f => f.url && /^audio\//.test(f.mimeType || '') && !/drc/i.test(f.audioTrack?.id || '') && !f.isDrc);
  const want = quality === 'low' ? [139, 249, 140, 250, 251] : [140, 251, 250, 139, 249];
  let f = null; for (const it of want) { f = fm.find(x => x.itag === it); if (f) break; }
  f = f || fm.sort((a, b) => (b.bitrate || 0) - (a.bitrate || 0))[0];
  if (!f) throw new Error('нет аудиодорожки');
  return { url: f.url, itag: f.itag, len: +f.contentLength || 0, mime: String(f.mimeType).split(';')[0], dur: +(j.videoDetails?.lengthSeconds || 0), ua: c.ua, ci: i };
}
const dlProxy = (u, ua) => WEB ? webProxy(u) : '/__dl?u=' + encodeURIComponent(u) + '&ua=' + encodeURIComponent(ua || VR.ua);
// bytes in 2 MB parts; st = { parts, got } survives a switch to another link of the same file (resume)
async function dlBytes(id, src, st) {
  const CH = 2 * 1048576, total = src.len; let tries = 0;
  if (!total) { st.parts = []; st.got = 0; }
  while (!total || st.got < total) {
    if (DL.prog.get(id) === -1 || (DL.smart.has(id) && !smartAllowed())) throw new Error('cancel');
    const end = total ? Math.min(total, st.got + CH) - 1 : '';
    try {
      const ac = new AbortController(); let stall = setTimeout(() => ac.abort(), 30000);
      const r = await fetch(dlProxy(src.url + (total ? `&range=${st.got}-${end}` : ''), src.ua), { cache: 'no-store', signal: ac.signal });
      if (!r.ok) { const e = new Error('HTTP ' + r.status); e.http = r.status; e.via = r.headers.get('X-Pulse-Via') || ''; throw e; }
      const rd = r.body.getReader(), part = []; let n = 0;
      for (;;) { clearTimeout(stall); stall = setTimeout(() => ac.abort(), 30000); const { done, value } = await rd.read(); if (done) break; part.push(value); n += value.length; if (DL.smart.has(id) && (st.got+n>smartRoom() || !smartAllowed())) { try { rd.cancel(); } catch {} throw new Error('cancel'); } if (DL.prog.get(id) === -1) { try { rd.cancel(); } catch {} throw new Error('cancel'); } if (total) DL.prog.set(id, Math.min(.99, (st.got + n) / total)); }
      clearTimeout(stall); if (!n) throw new Error('empty');
      if (total && n !== end - st.got + 1 && st.got + n !== total) throw new Error('empty'); // cut-off part: fetch it again
      st.parts.push(...part); st.got += n; tries = 0; paintDL(id);
      if (!total) break;
    } catch (e) {
      if (e.message === 'cancel') throw e;
      if (e.name === 'AbortError') { e = new Error('network: timeout'); if (DL.prog.get(id) === -1) throw new Error('cancel'); }
      if (e.http === 403 || e.http === 410 || e.http === 404) throw e; // the link is refused / expired — another link is needed
      if (++tries > 4) throw e; await new Promise(r => setTimeout(r, 800 * tries));
    }
  }
  return new Blob(st.parts, { type: src.mime });
}
// try the clients in turn; a refused link moves on to the next client, already loaded parts are kept when the file is the same
// web version: the Serein server asks YouTube for the link and streams the file in one request (the link is tied to the server's address)
async function dlAudioWeb(id, v) {
  const ac = new AbortController(); let stall = setTimeout(() => ac.abort(), 45000);
  try {
  const quality=DL.smart.has(id)&&S.cfg.smartQuality&&S.cfg.smartQuality!=='default'?S.cfg.smartQuality:S.cfg.dlq;
  const r = await fetch(`${API}/api/dl?v=${v}&q=${quality === 'low' ? 'low' : 'hi'}`, { cache: 'no-store', signal: ac.signal });
  if (!r.ok) { let m = 'HTTP ' + r.status; try { m = (await r.json()).error || m; } catch {} dlLog(`${v} server: ${m}`); throw new Error(m); }
  const total = +r.headers.get('X-Pulse-Len') || +r.headers.get('Content-Length') || 0, rd = r.body.getReader(), parts = []; let n = 0, pt = 0;
  for (;;) { clearTimeout(stall); stall = setTimeout(() => ac.abort(), 30000); const { done, value } = await rd.read(); if (done) break; parts.push(value); n += value.length; if (id.startsWith('relay:') && n>64*1048576) { try { rd.cancel(); } catch {} throw new Error('relay audio exceeds safe memory size'); } if (DL.prog.get(id) === -1 || (DL.smart.has(id) && (!smartAllowed() || n>smartRoom()))) { try { rd.cancel(); } catch {} throw new Error('cancel'); } if (total) DL.prog.set(id, Math.min(.99, n / total)); if (Date.now() - pt > 400) { pt = Date.now(); paintDL(id); } }
  if (total && n < total || n < 20000) { dlLog(`${v} server: cut off at ${n}/${total}`); throw new Error('empty'); }
  const mime = (r.headers.get('Content-Type') || 'audio/mp4').split(';')[0], cl = r.headers.get('X-Pulse-Client') || 'web', ci = Math.max(0, YTC.findIndex(c => c.n === cl));
  return { blob: new Blob(parts, { type: mime }), src: { mime, dur: +r.headers.get('X-Pulse-Dur') || 0, itag: r.headers.get('X-Pulse-Itag') || '?', ci, via: 'server' } };
  } catch (e) { if (DL.prog.get(id) === -1) throw new Error('cancel'); if (e.name === 'AbortError') throw new Error('network: timeout'); throw e; } finally { clearTimeout(stall); }
}
async function dlAudio(id, v) {
  if (WEB || (S.cfg.ytRelay && API)) return dlAudioWeb(id, v);
  let last = '', st = { parts: [], got: 0, key: '' };
  const rank = m => /bot|LOGIN_REQUIRED/i.test(m) ? 3 : /HTTP 4/.test(m) ? 2 : 1, keep = m => { if (!last || rank(m) >= rank(last)) last = m; };
  for (let i = 0; i < YTC.length; i++) {
    for (let k = 0; k < 2; k++) { // the same client once more if its link stopped working midway
      let src;
      try { src = await ytAudioOne(v, i, DL.smart.has(id)&&S.cfg.smartQuality&&S.cfg.smartQuality!=='default'?S.cfg.smartQuality:S.cfg.dlq); }
      catch (e) { keep(e.message); dlLog(`${v} ${YTC[i].n} player: ${String(e.message).slice(0, 160)}`); if (/unavailable|private|removed/i.test(e.message) && !/bot/i.test(e.message)) throw e; break; }
      const key = src.itag + ':' + src.len; if (st.key !== key) { st = { parts: [], got: 0, key }; DL.prog.set(id, 0); }
      const had = st.got;
      try { return { blob: await dlBytes(id, src, st), src }; }
      catch (e) { if (e.message === 'cancel') throw e; keep(e.message); dlLog(`${v} ${YTC[i].n} file itag ${src.itag}: ${e.message}${e.via ? ' via ' + e.via : ''} (${st.got}/${src.len})`); console.warn('download', YTC[i].n, e.message); if (st.got === had) break; }
    }
  }
  // the app's own network failed (YouTube limited this address or blocks the file servers): the Serein server tries from its side
  if (API && (!/unavailable|private|removed/i.test(last) || /bot|LOGIN_REQUIRED|HTTP 403/i.test(last))) {
    try { DL.prog.set(id, 0); return await dlAudioWeb(id, v); } catch (e) { if (e.message === 'cancel') throw e; dlLog(`${v} server fallback: ${e.message}`); if (rank(e.message) < rank(last)) last = e.message; }
  }
  throw new Error(last || 'нет ответа');
}
async function dlOne(id) {
  const t = S.tracks.get(id); if (!t || t.dl) return;
  try {
    const { blob, src } = await dlAudio(id, t.ytId);
    if (blob.size < 20000) throw new Error('файл повреждён');
    if(DL.smart.has(id) && (!smartAllowed() || blob.size>smartRoom())) throw new Error('cancel');
    let cov = (await readPreparedCover(t))?.blob || null;
    for (const u of (cov ? [] : [originalCoverURL(t), t.art, ...(t.kind === 'yt' ? [`https://i.ytimg.com/vi/${t.ytId}/hqdefault.jpg`] : [])].filter(Boolean))) { try { const r = await fetch(dlProxy(u)); if (r.ok) { cov = await r.blob(); if (cov.size > 1000) break; cov = null; } } catch {} }
    if (!S.tracks.has(id)) return;
    if(DL.prog.get(id)===-1 || (DL.smart.has(id) && !smartAllowed())) throw new Error('cancel');
    await DB.put('blobs', blob, id);
    if(DL.prog.get(id)===-1 || (DL.smart.has(id) && !smartAllowed())) { await DB.del('blobs',id); throw new Error('cancel'); }
    const o = DL.ord?.get(id) || [Date.now(), 0]; t.dl = { size: blob.size, mime: src.mime, at: Date.now(), b: o[0], o: o[1], ...(DL.smart.has(id)?{smart:true}:{}) }; if (!t.duration && src.dur) t.duration = src.dur;
    if (cov) { forgetCover(id); coverJobs.delete(id); t.cover = cov; if (coverURLs.has(id)) URL.revokeObjectURL(coverURLs.get(id)); coverURLs.set(id, URL.createObjectURL(cov)); }
    if (id === S.cur) nativeUpdate();
    await DB.put('tracks', t); DL.done++; dlLog(`${t.ytId} OK ${YTC[src.ci].n} itag ${src.itag} ${blob.size} B`);
  } catch (e) {
    if (e.message === 'cancel') return;
    if(DL.smart.has(id)) { dlLog(`${t.ytId} smart download failed: ${e.message}`); return; }
    if(isOffline()){if(S.tracks.has(id)&&!DL.q.includes(id))DL.q.unshift(id);return;}
    const why = dlReason(e.message), bot = why.startsWith('YouTube'); DL.errRaw = e.message; console.warn('download', t.title, e);
    // a bot check is usually temporary: slow down and try this track once more at the end of the queue
    if (bot) { DL.slow = Date.now(); DL.re = DL.re || new Set(); if (!DL.re.has(id) && S.tracks.has(id)) { DL.re.add(id); DL.q.push(id); await new Promise(r => setTimeout(r, 4000)); return; } await new Promise(r => setTimeout(r, 2000)); }
    DL.fail++; DL.err = why; dlLog(`${t.ytId} FAIL: ${e.message}`);
  }
}
// unfinished downloads continue after a restart
setTimeout(async () => { try { const q = await DB.get('kv', 'dlq'); if (q && q.length && dlOK()) dlAdd(q, true); } catch {} }, 8000);
// offline: a hint on the home screen
const offlineMotion = { animation: null, textAnimation: null, generation: 0, target: null };
function settleOfflineIndicatorForBackground(){
  const indicator=document.getElementById('offlineStatus');if(!indicator)return;
  ++offlineMotion.generation;offlineMotion.animation?.cancel();offlineMotion.textAnimation?.cancel();offlineMotion.animation=null;offlineMotion.textAnimation=null;
  indicator.hidden=!isOffline();offlineMotion.target=isOffline();
}
function setOfflineIndicator(off) {
  const indicator=document.getElementById('offlineStatus');if(!indicator)return;
  const text=iconLabel('Нет интернета · Офлайн-режим','No internet · Offline mode','Немає інтернету · Офлайн-режим');let copy=indicator.querySelector('.offline-status-copy');if(!copy){copy=document.createElement('span');copy.className='offline-status-copy';indicator.replaceChildren(copy);}if(copy.textContent!==text)copy.textContent=text;
  if(offlineMotion.target===off)return;
  const visible=!indicator.hidden, interrupted=visible&&offlineMotion.animation;
  const current=interrupted?{clipPath:getComputedStyle(indicator).clipPath,opacity:getComputedStyle(indicator).opacity}:null,copyOpacity=interrupted?getComputedStyle(copy).opacity:(off?0:1);
  offlineMotion.target=off;const generation=++offlineMotion.generation;
  offlineMotion.animation?.cancel();offlineMotion.textAnimation?.cancel();offlineMotion.animation=null;offlineMotion.textAnimation=null;
  if(off)indicator.hidden=false;
  if(!motionAllowed()||(!off&&!visible)){indicator.hidden=!off;return;}
  const r=indicator.getBoundingClientRect(),h=r.height,w=r.width,cy=h/2,cx=Math.min(w/2,19.5);
  // The tiny network-status dot becomes the origin of the surface. Shape is
  // clipped, never scaled: the text stays undistorted as the pill expands.
  const circle=(rad)=>`inset(${Math.max(0,cy-rad)}px ${Math.max(0,w-cx-rad)}px ${Math.max(0,h-cy-rad)}px ${Math.max(0,cx-rad)}px round ${rad}px)`;
  const seed=circle(4),orb=circle(Math.min(17,cy-1));
  const capsule=`inset(0px ${Math.max(0,w*.46)}px 0px 0px round ${h/2}px)`;
  const full='inset(0px 0px 0px 0px round 12px)',unclip='inset(-24px -24px -24px -24px round 12px)';
  let frames;
  if(interrupted){frames=[current,{clipPath:off?unclip:seed,opacity:off?1:0}];}
  else if(off){frames=[{clipPath:seed,opacity:0,offset:0},{clipPath:orb,opacity:1,offset:.25},{clipPath:capsule,opacity:1,offset:.67},{clipPath:full,opacity:1,offset:.9},{clipPath:unclip,opacity:1,offset:1}];}
  else{frames=[{clipPath:unclip,opacity:1,offset:0},{clipPath:full,opacity:1,offset:.12},{clipPath:capsule,opacity:1,offset:.45},{clipPath:orb,opacity:1,offset:.78},{clipPath:seed,opacity:0,offset:1}];}
  const animation=indicator.animate(frames,{duration:interrupted?260:off?680:440,easing:'cubic-bezier(.3,.1,.2,1)',fill:'both'});offlineMotion.animation=animation;
  // Hold the words until there is room for them: no stretched or cut-off label.
  const textAnimation=copy.animate([{opacity:copyOpacity},{opacity:off?1:0}],{duration:off?180:130,delay:off&&!interrupted?400:0,easing:'ease-out',fill:'both'});offlineMotion.textAnimation=textAnimation;
  animation.finished.then(()=>{if(generation!==offlineMotion.generation)return;offlineMotion.animation=null;offlineMotion.textAnimation=null;if(!off)indicator.hidden=true;animation.cancel();textAnimation.cancel();},()=>{});
}
// The home card owns its own measured slot, so the rest of the page follows
// it on connection changes rather than jumping or leaving an empty hole.
const offlineCardMotion={generation:0,animations:[]};
function stopOfflineCardMotion(){offlineCardMotion.generation++;offlineCardMotion.animations.forEach(a=>a.cancel());offlineCardMotion.animations=[];}
function settleOfflineCardForBackground(){
  if(!offlineCardMotion.animations.length)return;
  stopOfflineCardMotion();
  if(sessionReady && S.view.name==='home' && !isOffline() && main.querySelector('.offline-banner-slot'))render(true);
}
function animateOfflineCard(slot, entering, done){
  if(!slot || !motionAllowed()){done?.();return;}
  const card=slot.querySelector('.off-banner'),icon=card?.querySelector('.upd-b-ic');
  if(!card || !icon){done?.();return;}
  const generation=offlineCardMotion.generation;
  const cs=getComputedStyle(slot),height=slot.offsetHeight,top=cs.marginTop,bottom=cs.marginBottom;
  // The home card is deliberately different from the status pill: a thin
  // horizontal surface unfolds vertically into an informational card.
  const rect=card.getBoundingClientRect();
  const folded=`inset(0px 0px ${Math.max(0,rect.height-4)}px 0px round 20px)`;
  const half=`inset(0px 0px ${Math.max(0,rect.height*.36)}px 0px round 20px)`;
  const full='inset(0px 0px 0px 0px round 20px)',unclip='inset(-60px -60px -60px -60px round 20px)';
  const open={height:height+'px',marginTop:top,marginBottom:bottom};
  const closed={height:'0px',marginTop:'0px',marginBottom:'0px'};
  const duration=entering?780:500;
  const layout=slot.animate(entering?[{...closed,offset:0,easing:'cubic-bezier(.2,.2,.25,1)'},{...open,offset:.38},{...open,offset:1}]:[{...open,offset:0},{...open,offset:.42,easing:'cubic-bezier(.4,0,.8,.4)'},{...closed,offset:1}],{duration,easing:'linear',fill:'both'});
  const visual=card.animate(entering?[
    {clipPath:folded,opacity:0,offset:0},{clipPath:half,opacity:1,offset:.42},
    {clipPath:full,opacity:1,offset:.86},{clipPath:unclip,opacity:1,offset:1}
  ]:[{clipPath:unclip,opacity:1,offset:0},{clipPath:full,opacity:1,offset:.13},{clipPath:half,opacity:1,offset:.54},{clipPath:folded,opacity:0,offset:1}],{duration,easing:'cubic-bezier(.3,.1,.2,1)',fill:'both'});
  offlineCardMotion.animations=[layout,visual];
  const parts=[icon,card.querySelector('.upd-b-txt small'),card.querySelector('.upd-b-txt b'),card.querySelector('.upd-b-btns')].filter(Boolean);
  if(entering){
    parts.forEach((el,i)=>offlineCardMotion.animations.push(el.animate(i===0?
      [{opacity:0,transform:'scale(.84)'},{opacity:1,transform:'scale(1.03)',offset:.7},{opacity:1,transform:'none'}]:
      [{opacity:0,transform:'translate3d(0,4px,0)'},{opacity:1,transform:'none'}],
      {duration:i===0?440:300,delay:i===0?65:300+i*35,easing:'cubic-bezier(.22,1,.36,1)',fill:'both'})));
    if(!isMin()){
      const glint=card.querySelector('.off-glint'),halo=card.querySelector('.off-halo');
      if(glint)offlineCardMotion.animations.push(glint.animate([{opacity:0,transform:'translate3d(-100%,0,0)'},{opacity:.35,offset:.35},{opacity:0,transform:'translate3d(360%,0,0)'}],{duration:490,delay:260,easing:'ease-out'}));
      if(halo)offlineCardMotion.animations.push(halo.animate([{opacity:.55,transform:'scale(.7)'},{opacity:0,transform:'scale(1.35)'}],{duration:380,delay:90,easing:'ease-out'}));
    }
  }else{
    parts.slice(1).forEach(el=>offlineCardMotion.animations.push(el.animate([{opacity:1},{opacity:0}],{duration:150,easing:'ease-out',fill:'both'})));
  }
  Promise.all(offlineCardMotion.animations.map(a=>a.finished)).then(()=>{
    if(generation!==offlineCardMotion.generation)return;
    const animations=offlineCardMotion.animations;offlineCardMotion.animations=[];
    if(!entering && slot.isConnected && S.view.name==='home' && !isOffline()) done?.();
    animations.forEach(a=>a.cancel());
  },()=>{});
}
function networkStateChanged(){
  const off=isOffline(), previous=offlineMotion.target, slot=main.querySelector('.offline-banner-slot');
  stopOfflineCardMotion();document.body.classList.toggle('is-offline',off);setOfflineIndicator(off);
  if(!sessionReady)return;
  if(!off && previous===true && S.view.name==='home' && slot && motionAllowed()){
    animateOfflineCard(slot,false,()=>render(true));
  }else{
    render(true);
    if(off && previous===false && S.view.name==='home') animateOfflineCard(main.querySelector('.offline-banner-slot'),true);
  }
}

let lastOffline = isOffline();
function refreshNetwork(){readNativeNetwork();const off=isOffline();if(off===lastOffline)return;lastOffline=off;networkStateChanged();if(off)toast('Нет подключения к интернету. Офлайн-режим');else{retryCovers({type:'online'});dlPump();}}
addEventListener('offline',refreshNetwork);addEventListener('online',refreshNetwork);
addEventListener('pulse:resume',refreshNetwork);
if(window.PulseNative?.networkState)setInterval(refreshNetwork,1500);
networkStateChanged();

const likeDrop = document.createElement('div'); likeDrop.className = 'like-drop-target'; likeDrop.textContent = 'Добавить в любимое'; document.body.append(likeDrop);

document.addEventListener('visibilitychange', () => document.body.classList.toggle('page-resting', document.hidden));
