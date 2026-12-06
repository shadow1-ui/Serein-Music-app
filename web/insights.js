'use strict';
let statsGeneration=0,statsFrame=0;const artistPhotos=new Map(),artistJobs=new Map();let artistActive=0;const artistQueue=[];
const artistKey=n=>String(n).normalize('NFKC').toLowerCase().replace(/\s+/g,' ').trim();
async function findArtistPhoto(name){const j=await YTM.post('search',{query:name});for(const row of [...ytFind(j,'musicCardShelfRenderer'),...ytFind(j,'musicResponsiveListItemRenderer'),...ytFind(j,'musicTwoRowItemRenderer')]){const title=ytText(row.title||row.flexColumns?.[0]?.musicResponsiveListItemFlexColumnRenderer?.text);if(artistKey(title)!==artistKey(name))continue;if(!ytFind(row,'browseEndpoint').some(e=>/^UC[\w-]+$/.test(e.browseId||'')&&e.browseEndpointContextSupportedConfigs?.browseEndpointContextMusicConfig?.pageType==='MUSIC_PAGE_TYPE_ARTIST'))continue;const u=ytmArt(row.thumbnail);if(u)return u;}return '';}
function artistPhoto(name){const k=artistKey(name),old=artistPhotos.get(k);if(old&&Date.now()-old.at<(old.url?864e5:60000))return Promise.resolve(old.url);if(artistJobs.has(k))return artistJobs.get(k);const job=new Promise(resolve=>artistQueue.push({k,name,resolve}));artistJobs.set(k,job);pumpArtistPhotos();return job;}
function pumpArtistPhotos(){while(artistActive<2&&artistQueue.length){const {k,name,resolve}=artistQueue.shift();artistActive++;findArtistPhoto(name).catch(()=>'').then(url=>{artistPhotos.set(k,{url,at:Date.now()});while(artistPhotos.size>80)artistPhotos.delete(artistPhotos.keys().next().value);resolve(url);}).finally(()=>{artistJobs.delete(k);artistActive--;pumpArtistPhotos();});}}
const readyArtistPhotos=new Map(),usableArtistJobs=new Map();
function artistAvatarHTML(name){const u=readyArtistPhotos.get(artistKey(name));return u?`<img alt="" class="ready" referrerpolicy="no-referrer" src="${esc(u)}">`:`<span>${esc(name.slice(0,1).toUpperCase())}</span>`;}
function usableArtistImage(url){if(usableArtistJobs.has(url))return usableArtistJobs.get(url);const job=checkArtistImage(url);usableArtistJobs.set(url,job);job.then(u=>{if(!u)usableArtistJobs.delete(url);});return job;}
async function checkArtistImage(url){if(await imageOK(url))return url;if((WEB||API)&&/^https:\/\/[\w-]+\.googleusercontent\.com\//.test(url)){const u=webProxy(url);if(await imageOK(u))return u;}return '';}
// Counter clocks belong to retained DOM nodes, not the whole-page render generation.
const statsCounterStates=new WeakMap(),activeStatsCounters=new Map();
function tickStatsCounters(now){
 statsFrame=0;
 for(const [el,state] of activeStatsCounters){
  if(!el.isConnected){activeStatsCounters.delete(el);continue;}
  const p=Math.min(1,Math.max(0,(now-state.start)/2800)),ease=p<.5?2*p*p:1-Math.pow(-2*p+2,2)/2;
  state.value=p===1?state.target:Math.round(state.from+(state.target-state.from)*ease);
  el.textContent=state.value.toLocaleString(state.locale);
  if(p===1)activeStatsCounters.delete(el);
 }
 if(activeStatsCounters.size)statsFrame=requestAnimationFrame(tickStatsCounters);
}
function mountStatsEffects(root,soft=false){
 const generation=++statsGeneration;
 if(!root.querySelector('.stats-v')){cancelAnimationFrame(statsFrame);statsFrame=0;activeStatsCounters.clear();return;}
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,locale=I18N.locale();
 const counters=[...root.querySelectorAll('[data-count]')], widths=new Map();
 // Measure all counters before changing any DOM nodes: avoid a layout per counter.
 if(!reduced)for(const el of counters){const prev=statsCounterStates.get(el);if(!(!prev&&soft)&&prev?.target!==Number(el.dataset.count))widths.set(el,el.getBoundingClientRect().width);}
 for(const el of counters){
  const target=Number(el.dataset.count),previous=statsCounterStates.get(el);
  el.setAttribute('aria-label',target.toLocaleString(locale));
  if(reduced||(!previous&&soft)){
   el.textContent=target.toLocaleString(locale);activeStatsCounters.delete(el);
   statsCounterStates.set(el,{target,value:target,locale});continue;
  }
  if(previous?.target===target)continue; // A refresh must not finish or restart a running counter.
  el.style.minWidth=Math.max(widths.get(el)||0,parseFloat(el.style.minWidth)||0)+'px';
  const state={target,from:previous?.value??0,value:previous?.value??0,start:performance.now(),locale};
  statsCounterStates.set(el,state);activeStatsCounters.set(el,state);el.textContent=state.value.toLocaleString(locale);
 }
 if(activeStatsCounters.size&&!statsFrame)statsFrame=requestAnimationFrame(tickStatsCounters);
 root.querySelectorAll('[data-artist-photo]').forEach(async el=>{try{const key=artistKey(el.dataset.artistPhoto);if(el.querySelector('img.ready'))return;let u=readyArtistPhotos.get(key)||await artistPhoto(el.dataset.artistPhoto);if(!u||generation!==statsGeneration||!el.isConnected)return;u=await usableArtistImage(u);if(!u)return;readyArtistPhotos.set(key,u);while(readyArtistPhotos.size>80)readyArtistPhotos.delete(readyArtistPhotos.keys().next().value);if(generation!==statsGeneration||!el.isConnected)return;const img=new Image();img.alt='';img.decoding='async';img.referrerPolicy='no-referrer';img.onload=()=>{if(generation===statsGeneration&&el.isConnected&&!el.querySelector('img')){img.classList.add('ready');el.replaceChildren(img);}};img.src=u;}catch{}});}
