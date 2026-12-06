import { RELEASE_FEED } from './release-feed.js';
// Fixed PULSE release relay. Never forwards account headers or accepts an arbitrary upstream URL.
const REPO = 'shadow1-ui/PULSE-Music-app', ROOT = 'https://api.github.com/repos/' + REPO + '/releases/';
const TAG = /^v\d+\.\d+\.\d+$/, cache = new Map();
export const clearUpdateCache = () => cache.clear();
const error = (status, headers) => new Response(JSON.stringify({error:'Не удалось загрузить обновление. Попробуйте ещё раз'}), {status,headers:{...headers,'Content-Type':'application/json','Cache-Control':'no-store'}});
async function release(tag) {
  const key = tag === 'latest' ? 'latest' : 'tags/' + tag, old = cache.get(key);
  if (old && old.until > Date.now()) return old.value;
  const ac = new AbortController(), timer = setTimeout(() => ac.abort(), 15000);
  try {
    const r = await fetch(ROOT + key, {headers:{Accept:'application/vnd.github+json','User-Agent':'PULSE-Updater'},signal:ac.signal,cf:{cacheTtl:tag==='latest'?120:300,cacheEverything:true}});
    if (!r.ok) throw Object.assign(new Error('release'), {status:r.status===404?404:502});
    const j = await r.json(); if (!TAG.test(j.tag_name || '') || j.draft || j.prerelease || !Array.isArray(j.assets)) throw new Error('release');
    if (tag !== 'latest' && j.tag_name !== tag) throw new Error('tag');
    if (cache.size >= 12) cache.delete(cache.keys().next().value);
    cache.set(key,{value:j,until:Date.now()+(tag==='latest'?120000:300000)});return j;
  } finally { clearTimeout(timer); }
}
function asset(j, platform) {
  const pattern = platform === 'android' ? /^[A-Za-z0-9_.-]+\.apk$/ : /^(?:PULSE|Serein)-Setup-\d+\.\d+\.\d+\.exe$/;
  const a = j.assets.find(x => /^Serein-Setup-/.test(x.name || '') && pattern.test(x.name || '') && x.state === 'uploaded') || j.assets.find(x => pattern.test(x.name || '') && x.state === 'uploaded');
  if (!a || !Number.isSafeInteger(a.size) || a.size < 20000 || a.size > (platform === 'android' ? 200 : 500)*1024*1024) throw new Error('asset');
  const u = new URL(a.browser_download_url);
  if (u.protocol !== 'https:' || u.hostname !== 'github.com' || u.search || u.hash || ![REPO, 'shadow1-ui/Serein-Music-app'].some(repo => u.pathname === '/' + repo + '/releases/download/' + j.tag_name + '/' + a.name)) throw new Error('asset URL');
  return a;
}
// The original /releases/latest endpoint is used by Android 1.9.41.
// Keep it on the newest APK when a Windows-only release becomes global latest.
async function legacyAndroidRelease() {
  const old=cache.get('legacy-android');if(old&&old.until>Date.now())return old.value;
  let best=null;
  const newer=(a,b)=>{const x=a.slice(1).split('.').map(Number),y=b.slice(1).split('.').map(Number);for(let i=0;i<3;i++){if(x[i]!==y[i])return x[i]>y[i]}return false};
  for(let page=1;page<=10;page++){
    const ac=new AbortController(),timer=setTimeout(()=>ac.abort(),15000);let rows;
    try{const r=await fetch(ROOT.slice(0,-1)+'?per_page=100&page='+page,{headers:{Accept:'application/vnd.github+json','User-Agent':'PULSE-Updater'},signal:ac.signal,cf:{cacheTtl:120,cacheEverything:true}});if(!r.ok)throw new Error('releases');rows=await r.json()}finally{clearTimeout(timer)}
    if(!Array.isArray(rows))throw new Error('releases');
    for(const j of rows){if(!TAG.test(j.tag_name||'')||j.draft||j.prerelease||!Array.isArray(j.assets))continue;try{asset(j,'android')}catch{continue}if(!best||newer(j.tag_name,best.tag_name))best=j}
    if(rows.length<100){if(!best)throw new Error('APK unavailable');cache.set('legacy-android',{value:best,until:Date.now()+120000});return best}
  }
  throw new Error('release history incomplete');
}
export async function serveUpdate(req,url,H) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return error(405,H);
  if (url.pathname === '/api/update/feed') return new Response(req.method === 'HEAD' ? null : JSON.stringify(RELEASE_FEED), {headers:{...H,'Content-Type':'application/json','Cache-Control':'no-store'}});
  const m = url.pathname.match(/^\/api\/update\/(releases|android|windows)\/(latest|v\d+\.\d+\.\d+)$/);
  if (!m || (m[1]!=='releases' && m[2]==='latest')) return error(404,H);
  try {
    let j = await release(m[2]);
    if(m[1]==='releases'&&m[2]==='latest'){try{asset(j,'android')}catch{j=await legacyAndroidRelease()}}
    if (m[1] === 'releases') {
      const mirrors = new Map();
      for (const platform of ['android','windows']) { try { mirrors.set(asset(j,platform),platform); } catch {} }
      const assets = j.assets.map(x => mirrors.has(x) ? {...x,mirror_download_url:url.origin+'/api/update/'+mirrors.get(x)+'/'+j.tag_name} : x);
      return new Response(req.method==='HEAD'?null:JSON.stringify({...j,assets}),{headers:{...H,'Content-Type':'application/json','Cache-Control':'no-store'}});
    }
    const a = asset(j, m[1]);
    const range = req.headers.get('Range');
    if (range && !/^bytes=\d+-\d*$/.test(range)) return error(416,H);
    const headers = {'User-Agent':'PULSE-Updater','Accept':'application/octet-stream','Accept-Encoding':'identity'};
    if (range) headers.Range=range;
    const ac = new AbortController(), timer = setTimeout(()=>ac.abort(),20000); let r;
    try {r=await fetch(a.browser_download_url,{method:req.method,headers,signal:ac.signal,redirect:'follow'})} finally {clearTimeout(timer)}
    if (![200,206,416].includes(r.status)) {if(r.body)await r.body.cancel();return error(502,H)}
    const h = new Headers(H);
    h.set('Content-Type',m[1]==='android'?'application/vnd.android.package-archive':'application/vnd.microsoft.portable-executable');h.set('Content-Disposition',`attachment; filename="${a.name}"`);
    h.set('Cache-Control','public, max-age=300');h.set('Accept-Ranges','bytes');
    for(const k of ['Content-Length','Content-Range'])if(r.headers.has(k))h.set(k,r.headers.get(k));
    if (/^sha256:[a-f0-9]{64}$/.test(a.digest||'')) h.set('X-Pulse-SHA256',a.digest.slice(7));
    return new Response(r.body,{status:r.status,headers:h});
  } catch(e) {return error(e.status||502,H)}
}
