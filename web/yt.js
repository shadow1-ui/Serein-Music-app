/* Serein · YouTube data layer (search · mixes · full playlists) — no API key.
   Uses YouTube's public web endpoints (InnerTube). In the Windows/Android apps requests go
   through the native side (no CORS); in a plain browser we fall back to the iframe API. */
'use strict';
const YTI = {
  ctx: { client: { clientName: 'WEB', clientVersion: '2.20250101.00.00', hl: 'ru' } },
  // transport: returns parsed JSON or throws
  async post(endpoint, body, signal) {
    const url = `https://www.youtube.com/youtubei/v1/${endpoint}?prettyPrint=false`;
    const payload = JSON.stringify({ context: YTI.ctx, ...body });
    const r = await nativeFetch(url, { method: 'POST', body: payload, headers: { 'Content-Type': 'application/json' }, signal });
    if (r.status !== 200) throw new Error('YouTube ответил ' + r.status);
    return JSON.parse(r.text);
  },
};
// ---------- native fetch bridge (Electron / Android); browser = plain fetch (CORS may block) ----------
// web version (pulse site): YouTube is reached through the Serein server (/api/yt), the browser itself is blocked by CORS
const WEB = !!window.PULSE_WEB && !window.PulseDesktop && !window.PulseNative;
const API = String(window.PULSE_API || '').replace(/\/$/, '');
const webProxy = u => API + '/api/yt?u=' + encodeURIComponent(u);
const nativeOK = () => !!(window.PulseDesktop?.http || window.PulseNative?.http || WEB);
let netSeq = 0; const netWait = new Map();
window.pulseNet = (id, status, text) => { const w = netWait.get(id); if (w) { netWait.delete(id); w({ status, text }); } };
const netAbortError = () => new DOMException('Request cancelled', 'AbortError');
const netThrowIfAborted = signal => { if (signal?.aborted) throw netAbortError(); };
async function directNativeFetch(url, opt = {}) {
  const signal = opt.signal; netThrowIfAborted(signal);
  if (window.PulseDesktop?.http || window.PulseNative?.http) {
    const id = 'n' + (++netSeq), desktop = !!window.PulseDesktop?.http;
    return new Promise((resolve, reject) => {
      let done = false, timer;
      const cleanup = () => { clearTimeout(timer); signal?.removeEventListener('abort', abort); netWait.delete(id); };
      const cancelNative = () => { try { if (desktop) PulseDesktop.cancelHttp?.(id); else PulseNative.cancelHttp?.(id); } catch {} };
      const finish = (err, result) => { if(done)return; done=true; cleanup(); err ? reject(err) : resolve(result); };
      const abort = () => { cancelNative(); finish(netAbortError()); };
      signal?.addEventListener('abort', abort, {once:true});
      timer = setTimeout(() => { cancelNative(); finish(new Error('нет ответа от сервера')); }, 25000);
      try {
        if (desktop) PulseDesktop.http(url, opt.method || 'GET', opt.body || '', JSON.stringify(opt.headers || {}), id).then(r=>finish(null,r),e=>finish(e));
        else { netWait.set(id, r=>r.status ? finish(null,r) : finish(new Error(r.text || 'сеть недоступна'))); PulseNative.http(id, opt.method || 'GET', url, opt.body || '', JSON.stringify(opt.headers || {})); }
        if (signal?.aborted) abort();
      } catch (e) { finish(e); }
    });
  }
  if (WEB) {
    const h = { ...(opt.headers || {}) }, ct = h['Content-Type']; delete h['Content-Type']; delete h['X-Pulse-Anon'];
    const r = await fetch(webProxy(url), { method: opt.method || 'GET', body: opt.body || undefined, headers: { ...(ct ? { 'Content-Type': ct } : {}), 'X-Pulse-H': JSON.stringify(h) }, signal });
    return { status: r.status, text: await r.text() };
  }
  const r = await fetch(url, { method: opt.method || 'GET', body: opt.body, headers: opt.headers, signal });
  return { status: r.status, text: await r.text() };
}
async function relayFetch(url, opt = {}) {
  netThrowIfAborted(opt.signal);
  const ac = new AbortController(), abort=()=>ac.abort(), timer = setTimeout(abort, 25000);
  opt.signal?.addEventListener('abort',abort,{once:true});
  try {
    const r = await fetch(webProxy(url), { method: opt.method || 'GET', body: opt.body || undefined,
      headers: { 'Content-Type': 'application/json', 'X-Pulse-H': JSON.stringify(opt.headers || {}) }, signal: ac.signal });
    return { status: r.status, text: await r.text() };
  } finally { clearTimeout(timer); opt.signal?.removeEventListener('abort',abort); }
}
async function nativeFetch(url, opt = {}) {
  netThrowIfAborted(opt.signal);
  const youtube = /^https:\/\/(www|music)\.youtube\.com\/youtubei\//.test(url) || /^https:\/\/(suggestqueries-clients6\.youtube\.com|suggestqueries\.google\.com)\//.test(url);
  const relay = !WEB && !!API && youtube;
  if (relay && typeof S !== 'undefined' && S.cfg.ytRelay) return relayFetch(url, opt);
  if(!relay)return directNativeFetch(url,opt);
  // Both routes can race; stop the losing transport, not just its UI callback.
  const dc=new AbortController(), rc=new AbortController(), abort=()=>{dc.abort();rc.abort();};
  opt.signal?.addEventListener('abort',abort,{once:true});
  try {
    netThrowIfAborted(opt.signal);
    const good=x=>x.r && ![0,403,429,502,503,504].includes(x.r.status);
    const direct=directNativeFetch(url,{...opt,signal:dc.signal}).then(r=>({r}),e=>({e}));
    let timer;const delayed=new Promise(resolve=>{timer=setTimeout(()=>resolve(null),2500)});
    const first=await Promise.race([direct,delayed]);clearTimeout(timer);netThrowIfAborted(opt.signal);
    if(first && good(first))return first.r;
    if(first){try{return await relayFetch(url,{...opt,signal:rc.signal});}catch(e){netThrowIfAborted(opt.signal);if(first.r)return first.r;throw e;}}
    const remote=relayFetch(url,{...opt,signal:rc.signal}).then(r=>({r}),e=>({e}));
    const winner=await Promise.race([direct.then(x=>({x,other:remote})),remote.then(x=>({x,other:direct}))]);
    netThrowIfAborted(opt.signal);if(good(winner.x))return winner.x.r;
    const other=await winner.other;netThrowIfAborted(opt.signal);if(good(other))return other.r;
    if(other.r)return other.r;if(winner.x.r)return winner.x.r;throw other.e||winner.x.e||Error('нет ответа от сервера');
  } finally { opt.signal?.removeEventListener('abort',abort); abort(); }
}
// ---------- generic helpers ----------
function ytFind(o, key, out = []) {
  if (Array.isArray(o)) { for (const x of o) ytFind(x, key, out); }
  else if (o && typeof o === 'object') { for (const k in o) { if (k === key) out.push(o[k]); ytFind(o[k], key, out); } }
  return out;
}
const ytText = t => !t ? '' : typeof t === 'string' ? t : t.simpleText ?? t.content ?? (t.runs || []).map(r => r.text).join('') ?? '';
const ytSecs = s => { if (!s) return 0; const p = String(s).trim().split(':').map(Number); if (p.some(isNaN)) return 0; return p.reduce((a, b) => a * 60 + b, 0); };
// Search has several renderer formats. LIVE_NOW badges are distinct from
// replays and upcoming streams: never guess from a title or missing duration.
function ytIsLive(r) {
  if (!r || r.upcomingEventData || r.isUpcoming === true) return false;
  if (r.isLive === true || r.isLiveNow === true) return true;
  const overlays = ytFind(r, 'thumbnailOverlayTimeStatusRenderer');
  if (overlays.some(o => /^(LIVE|LIVE_NOW)$/i.test(o.style || ''))) return true;
  const badges = [...ytFind(r, 'metadataBadgeRenderer'), ...ytFind(r, 'thumbnailBadgeViewModel'), ...ytFind(r, 'musicInlineBadgeRenderer')];
  return badges.some(b => /LIVE_NOW/i.test(b.style || '') || /^(LIVE|LIVE NOW|ПРЯМОЙ ЭФИР|В ЭФИРЕ|НАЖИВО)$/i.test(String(b.label || ytText(b.text) || '').trim()));
}
// turn any of YouTube's video renderers into {v, title, artist, duration}
function ytItem(r, kind) {
  if (kind === 'lockup') {
    if (r.contentType && !/VIDEO/.test(r.contentType)) return null;
    const v = r.contentId; if (!v || !/^[\w-]{11}$/.test(v)) return null;
    const md = r.metadata?.lockupMetadataViewModel || {};
    const title = ytText(md.title);
    const parts = ytFind(md, 'metadataParts').flat().map(p => ytText(p.text)).filter(Boolean);
    const badges = ytFind(r.contentImage || {}, 'thumbnailBadgeViewModel').map(b => ytText(b.text));
    const badge = badges.find(t => /^\d+(:\d+)+$/.test(t || ''));
    const live = ytIsLive(r);
    return { v, rawTitle: title, channel: parts[0] || '', duration: live ? 0 : ytSecs(badge), ...(live ? {live:true} : {}) };
  }
  const v = r.videoId; if (!v || !/^[\w-]{11}$/.test(v)) return null;
  const title = ytText(r.title);
  const channel = ytText(r.ownerText || r.shortBylineText || r.longBylineText).split(' • ')[0];
  const dur = r.lengthSeconds ? +r.lengthSeconds : ytSecs(ytText(r.lengthText));
  if (r.upcomingEventData) return null;
  const live = ytIsLive(r);
  return { v, rawTitle: title, channel, duration: live ? 0 : dur, ...(live ? {live:true} : {}) };
}
function ytItems(json) {
  const out = [], seen = new Set();
  const add = it => { if (it && !seen.has(it.v)) { seen.add(it.v); out.push(it); } };
  for (const k of ['videoRenderer', 'playlistVideoRenderer', 'playlistPanelVideoRenderer', 'compactVideoRenderer', 'gridVideoRenderer']) ytFind(json, k).forEach(r => add(ytItem(r)));
  ytFind(json, 'lockupViewModel').forEach(r => add(ytItem(r, 'lockup')));
  return out;
}
// continuation token that follows a list of videos (the last element of the array holding them)
function ytCont(json) {
  // post-order walk: the deepest list of videos wins (that's the playlist itself, not the page)
  let tok = null;
  const isVid = x => x && (x.playlistVideoRenderer || x.lockupViewModel || x.videoRenderer || x.itemSectionRenderer || x.playlistPanelVideoRenderer);
  (function walk(o) {
    if (tok || !o || typeof o !== 'object') return;
    if (Array.isArray(o)) {
      o.forEach(walk); if (tok) return;
      const last = o[o.length - 1];
      if (o.length > 1 && last && (last.continuationItemRenderer || last.continuationItemViewModel) && o.some(isVid)) {
        const c = ytFind(last, 'continuationCommand').find(c => c.token) || ytFind(last, 'nextContinuationData').find(c => c.continuation);
        if (c) tok = c.token || c.continuation;
      }
      return;
    }
    for (const k in o) walk(o[k]);
  })(json);
  return tok;
}
// ---------- high level ----------
// ---------- YouTube Music (WEB_REMIX): real songs, clean titles, square album art ----------
const YTM = {
  ctx: { client: { clientName: 'WEB_REMIX', clientVersion: '1.20250101.01.00', hl: 'ru' } },
  async post(endpoint, body, qs = '', client = YTM.ctx.client, signal) {
    const url = `https://music.youtube.com/youtubei/v1/${endpoint}?prettyPrint=false${qs}`;
    const r = await nativeFetch(url, { method: 'POST', body: JSON.stringify({ context: {client:{...client}}, ...body }), headers: { 'Content-Type': 'application/json', 'Origin': 'https://music.youtube.com', 'Referer': 'https://music.youtube.com/' }, signal });
    if (r.status !== 200) throw new Error('YouTube Music ответил ' + r.status);
    const json=JSON.parse(r.text);const visitor=json.responseContext?.visitorData;
    if(client===YTM.ctx.client&&typeof visitor==='string'&&visitor.length<2048)YTM.ctx.client.visitorData=visitor;
    return json;
  },
};
const ytmSrc = () => (typeof S !== 'undefined' && S.cfg && S.cfg.searchSrc === 'yt') ? 'yt' : 'ytm';
const ytmArt = th => {
  const list = ytFind(th || {}, 'thumbnails').flat().filter(x=>x && typeof x.url==='string').sort((a,b)=>(Number(b.width)||0)-(Number(a.width)||0));
  for(const item of list) { try { const u=new URL(item.url); if(u.protocol!=='https:' || !(/^[\w-]+\.(googleusercontent\.com|ggpht\.com)$/.test(u.hostname) || u.hostname==='i.ytimg.com'))continue; return item.url.replace(/=w\d+-h\d+[^&]*$/, '=w544-h544-l90-rj'); } catch {} }
  return '';
};
function ytmSong(r) {
  const cols = (r.flexColumns || []).map(c => c.musicResponsiveListItemFlexColumnRenderer?.text?.runs || []);
  const v = ytFind(r.overlay || {}, 'videoId')[0] || ytFind(cols[0] || [], 'videoId')[0] || r.playlistItemData?.videoId;
  if (!v || !/^[\w-]{11}$/.test(v)) return null;
  const title = (cols[0] || []).map(x => x.text).join('');
  const meta = (cols[1] || []).map(x => x.text).join('').split(' • ');
  const dur = ytSecs(meta.find(x => /^\d+(:\d+)+$/.test(x.trim())));
  const artist = meta[0] || '', album = meta.length > 2 ? meta[1] : '';
  const live = ytIsLive(r); return { v, title, artist, album, duration: live ? 0 : dur, art: ytmArt(r.thumbnail), rawTitle: `${artist} - ${title}`, channel: artist, ...(live ? {live:true} : {}) };
}
function ytmPanel(r) {
  const v = r.videoId; if (!v) return null;
  const by = ytText(r.longBylineText || r.shortBylineText).split(' • ');
  const live = ytIsLive(r); return { v, title: ytText(r.title), artist: by[0] || '', album: by.length > 2 ? by[1] : '', duration: live ? 0 : ytSecs(ytText(r.lengthText)), art: ytmArt(r.thumbnail), rawTitle: `${by[0] || ''} - ${ytText(r.title)}`, channel: by[0] || '', ...(live ? {live:true} : {}) };
}
async function ytmSearch(q, cont, client = YTM.ctx.client, signal) {
  const j = cont ? await YTM.post('search', {}, `&ctoken=${encodeURIComponent(cont)}&continuation=${encodeURIComponent(cont)}&type=next`,client,signal) : await YTM.post('search', { query: q, params: 'EgWKAQIIAWoMEA4QChADEAQQCRAF' },'',client,signal);
  const seen = new Set(), items = [];
  for (const r of ytFind(j, 'musicResponsiveListItemRenderer')) { const it = ytmSong(r); if (it && !seen.has(it.v)) { seen.add(it.v); items.push(it); } }
  const c = ytFind(j, 'nextContinuationData').find(x => x.continuation);
  return { items, cont: c ? 'm:' + c.continuation : null };
}
async function ytSearch(q, cont, source = ytmSrc(), signal) {
  if (cont ? cont.startsWith('m:') : source === 'ytm') {
    try { const r = await ytmSearch(q, cont ? cont.slice(2) : null, YTM.ctx.client, signal); if (r.items.length || cont) return r; } catch (e) { if (cont || signal?.aborted) throw e; }
  }
  const j = await YTI.post('search', cont ? { continuation: cont } : { query: q, params: 'EgIQAQ==' }, signal);
  return { items: ytItems(j).filter(i => i.live || i.duration === 0 || (i.duration > 30 && i.duration < 4 * 3600)), cont: ytCont(j) };
}
// Only the actual queue is eligible: related shelves / homepage charts are not radio.
function radioPanel(j, seed, continuation = false) {
  const panels = [...ytFind(j, 'playlistPanelRenderer'), ...ytFind(j, 'playlistPanelContinuation')];
  return panels.find(panel => {
    const rows = (panel.contents || []).map(x => x.playlistPanelVideoRenderer).filter(Boolean);
    if (continuation) return (!seed || !panel.playlistId || ['RD' + seed, 'RDAMVM' + seed].includes(panel.playlistId));
    return rows.some(r => r.videoId === seed) &&
      (!panel.playlistId || ['RD' + seed, 'RDAMVM' + seed].includes(panel.playlistId));
  }) || (continuation ? ytFind(j, 'appendContinuationItemsAction').map(x => ({contents:x.continuationItems || []})).find(x => x.contents.some(r => r.playlistPanelVideoRenderer)) : null) || null;
}
const RADIO_CLIENT=Object.freeze({clientName:'WEB_REMIX',clientVersion:'1.20250101.01.00',hl:'en',gl:'US'});
const radioPost=(endpoint,body)=>YTM.post(endpoint,body,'',RADIO_CLIENT);
const radioRequest=v=>({videoId:v,playlistId:'RDAMVM'+v,params:'wAEB',isAudioOnly:true,enablePersistentPlaylistPanel:true,tunerSettingValue:'AUTOMIX_SETTING_NORMAL'});
async function ytmRadio(v, cont, seen = new Set(), want = 150) {
  const out=[],have=new Set(seen);let tok=cont,j=null,pages=0;
  if(!tok)j=await radioPost('next',radioRequest(v));
  while(true){
    if(!j){try{j=await radioPost('next',{continuation:tok});}catch(e){if(!out.length)throw e;break;}}
    const panel=radioPanel(j,v,!!tok);
    if(!panel){if(out.length)break;throw new Error('YouTube Music не подтвердил исходный трек радио');}
    if(!out.seed&&v){const row=(panel.contents||[]).find(x=>x.playlistPanelVideoRenderer?.videoId===v);if(row){out.seed=ytmPanel(row.playlistPanelVideoRenderer);
      // Validate the source page BEFORE excluding previously served tracks.
      // Otherwise freshness filtering can falsely classify a good radio as charts.
      const source=(panel.contents||[]).map(x=>x.playlistPanelVideoRenderer&&ytmPanel(x.playlistPanelVideoRenderer)).filter(Boolean);
      out.seedAnchor=radioHasEarlySeedAnchor(source,out.seed,v);
    }}
    if(!tok){const endpoint=ytFind(j,'tabRenderer').map(t=>t.endpoint?.browseEndpoint).find(e=>e?.browseId?.startsWith('MPTR'));if(endpoint)out.relatedEndpoint=endpoint;}
    for(const row of panel.contents||[]){
      const it=row.playlistPanelVideoRenderer&&ytmPanel(row.playlistPanelVideoRenderer);
      if(it&&!have.has(it.v)){have.add(it.v);out.push(it);}
    }
    const c=[...ytFind(panel.continuations||[],'nextRadioContinuationData'),...ytFind(panel.continuations||[],'nextContinuationData')].find(x=>x.continuation);
    const item=(panel.contents||[]).find(x=>x.continuationItemRenderer);
    const command=item&&ytFind(item,'continuationCommand').find(x=>x.token);
    const previous=tok;tok=c?.continuation||command?.token||null;j=null;
    if(!tok||tok===previous||out.length>=want||++pages>=8)break;
  }
  out.cont=tok;return out;
}
function radioHasEarlySeedAnchor(pool,seed,v){
 if(typeof pool.seedAnchor==='boolean')return pool.seedAnchor;
 const artists=PulseRecommendations.artists(seed);
 if(!artists.length)return true;
 return pool.filter(it=>it.v!==v).slice(0,24).some(it=>PulseRecommendations.artistAffinity(it,seed));
}
async function ytMixApi(v,list,seen=new Set()){
 if(list&&list!=='RD'+v&&list!=='RDAMVM'+v)throw new Error('Миксу нужен исходный трек');
 let pool=await ytmRadio(v,null,seen,50);
 if(!pool.seed)throw new Error('YouTube Music не подтвердил исходный трек радио');
 let seed=pool.seed;
 // YouTube Music occasionally prepends a generic regional feed to a valid radio.
 // A fresh request usually fixes it; if it does not, try an exact equivalent upload.
 if(pool.length>1&&!radioHasEarlySeedAnchor(pool,seed,v)){
  try{
   const retry=await ytmRadio(v,null,seen,50);
   if(retry.seed&&PulseRecommendations.matchSeed([retry.seed],seed)&&radioHasEarlySeedAnchor(retry,retry.seed,v)){pool=retry;seed=retry.seed;}
  }catch{}
 }
 if(pool.length>1&&!radioHasEarlySeedAnchor(pool,seed,v)){
  try{
   const j=await YTI.post('search',{context:{client:{clientName:'WEB',clientVersion:'2.20261020.01.00',hl:'en',gl:'US'}},query:PulseRecommendations.artistText(seed)+' '+seed.title,params:'EgIQAQ=='});
   const candidates=ytItems(j).filter(it=>it.v!==v&&(!seed.duration||!it.duration||Math.abs(seed.duration-it.duration)/seed.duration<.2));
   const match=PulseRecommendations.matchSeed(candidates,seed);
   if(match){
    const alternative=await ytmRadio(match.v,null,seen,50);
    if(alternative.seed&&PulseRecommendations.matchSeed([alternative.seed],seed)&&radioHasEarlySeedAnchor(alternative,alternative.seed,match.v)){pool=alternative;seed=alternative.seed;}
   }
  }catch{}
 }
 const profile={mode:'youtube-radio-v1',radioSeed:pool.seed.v};
 const out=PulseRecommendations.order(pool,{...seed,ytId:v},{affinity:profile});
 out.cont=pool.cont;out.seed=seed;out.affinity=profile;return out;
}
async function ytPlaylistApi(list, onProg) {
  let j = await YTI.post('browse', { browseId: 'VL' + list });
  const title = ytText(ytFind(j, 'playlistMetadataRenderer')[0]?.title) || ytText(ytFind(j, 'pageHeaderViewModel')[0]?.title?.dynamicTextViewModel?.text) || null;
  const items = [], seen = new Set();
  const take = js => { let n = 0; for (const it of ytItems(js)) if (!seen.has(it.v)) { seen.add(it.v); items.push(it); n++; } return n; };
  // the first page also contains a sidebar etc. — only take items from the playlist tab
  take(ytFind(j, 'twoColumnBrowseResultsRenderer')[0] || j);
  let tok = ytCont(j), pages = 0;
  onProg && onProg(items.length);
  while (tok && pages++ < 200) {
    j = await YTI.post('browse', { continuation: tok });
    if (!take(j)) break;
    tok = ytCont(j); onProg && onProg(items.length);
  }
  return { title, items };
}
async function ytSuggest(q, source = ytmSrc(), signal) {
  if (source === 'ytm') {
    try { const j = await YTM.post('music/get_search_suggestions', { input: q }, '', YTM.ctx.client, signal); const s = ytFind(j, 'searchSuggestionRenderer').map(x => ytText(x.suggestion)).filter(Boolean); if (s.length) return s.slice(0, 8); } catch (e) { if (signal?.aborted) throw e; }
  }
  const r = await nativeFetch(`https://suggestqueries-clients6.youtube.com/complete/search?client=youtube&ds=yt&hl=ru&oe=utf-8&q=${encodeURIComponent(q)}`, {signal});
  const m = r.text.match(/\(\s*(\[[\s\S]*\])\s*\)\s*$/); if (!m) return [];
  try { return JSON.parse(m[1])[1].map(x => x[0]).slice(0, 8); } catch { return []; }
}
if (typeof module !== 'undefined') module.exports = { YTI, ytSearch, ytMixApi, ytPlaylistApi, ytSuggest, ytItems, ytCont };

// plain lyrics from YouTube Music (LyricFind / Musixmatch) — fallback when LRCLIB has nothing
async function ytmLyrics(v, signal) {
  const j = await YTM.post('next', { videoId: v, isAudioOnly: true }, '', YTM.ctx.client, signal);
  const tab = ytFind(j, 'tabRenderer').map(t => t.endpoint?.browseEndpoint?.browseId).find(id => id && id.startsWith('MPLYt'));
  if (!tab) return null;
  const k = await YTM.post('browse', { browseId: tab }, '', YTM.ctx.client, signal);
  const d = ytFind(k, 'musicDescriptionShelfRenderer')[0]; if (!d) return null;
  const text = ytText(d.description).trim(); if (!text) return null;
  return { plain: text, source: ytText(d.footer).replace(/^(Источник|Source)\s*:\s*/i, '').trim() };
}
