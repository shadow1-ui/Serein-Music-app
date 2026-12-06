/* Seed-anchored radio ranking: metadata and shared radio neighbours, not acoustic analysis. */
(function(root){
'use strict';
const norm=s=>String(s||'').toLowerCase().normalize('NFKC').replace(/[\p{P}\p{S}]+/gu,' ').replace(/\s+/g,' ').trim();
const artistText=t=>String(t.artist||t.channel||'').replace(/\s*[-–—]?\s*topic$/i,'').trim();
const unknown=s=>!s||/^(unknown( artist)?|неизвестный артист|youtube|разные исполнители|various artists)$/i.test(s);
const artists=t=>{const a=artistText(t);return unknown(a)?[]:a.split(/\s+(?:feat\.?|ft\.?|и|and|with)\s+|\s*[,&;×]\s*/i).map(norm).filter(Boolean);};
const title=t=>t.title||String(t.rawTitle||'').replace(new RegExp('^'+artistText(t).replace(/[.*+?^${}()|[\]\\]/g,'\\$&')+'\\s*[-–—]\\s*','i'),'');
const variants=[/\b(remix|bootleg|mashup)\b/i,/\b(live|concert)\b|концерт|лайв/i,/\b(cover|karaoke|instrumental)\b|кавер|караоке/i,/\b(slowed|sped up|nightcore|8d|bass boosted)\b/i];
const edition=/\b(extended( mix| version)?|original( mix| version)?|radio( edit| mix)?|official( audio| video| music video)?|lyrics?|audio|video|hd|hq)\b/gi;
const base=t=>norm(title(t).replace(edition,' '));
function overlap(a,b){const A=new Set(norm(a).split(' ').filter(Boolean)),B=new Set(norm(b).split(' ').filter(Boolean));return A.size&&B.size?[...A].filter(x=>B.has(x)).length/Math.max(A.size,B.size):0;}
function artistAffinity(a,b){const A=artists(a),B=artists(b);return A.some(x=>B.includes(x))?1:0;}
function variantPenalty(item,seed){return variants.reduce((n,re)=>n+(re.test(title(item))&&!re.test(title(seed))?.48:0),0);}
function matchSeed(items,seed){
 const wanted=base(seed);if(!wanted)return null;const known=artists(seed).length>0;
 const eligible=items.map((it,i)=>{const similarity=overlap(base(it),wanted),a=artistAffinity(it,seed);if(similarity<.75||known&&!a)return null;const duration=seed.duration&&it.duration?Math.abs(seed.duration-it.duration)/seed.duration:0;const editionMatch=norm(title(it))===norm(title(seed));return {it,i,score:similarity*3+a+(editionMatch?.5:0)-Math.min(.7,duration)-variantPenalty(it,seed)};}).filter(Boolean).sort((a,b)=>b.score-a.score||a.i-b.i);
 return eligible[0]?.it||null;
}
function anchors(items,seed){const seen=new Set([base(seed)]);return items.filter(it=>{const key=base(it);if(it.v===seed.ytId||!artistAffinity(it,seed)||!key||seen.has(key)||variantPenalty(it,seed))return false;seen.add(key);return true;}).slice(0,2);}
function consensus(panels){const videos={},artistVotes={};for(const panel of panels){const vs=new Set(),as=new Set();for(const it of panel){if(it.v)vs.add(it.v);artists(it).forEach(a=>as.add(a));}vs.forEach(v=>videos[v]=(videos[v]||0)+1);as.forEach(a=>artistVotes[a]=(artistVotes[a]||0)+1);}return {videos,artists:artistVotes};}
function trackKey(it){return norm(artistText(it))+'|'+base(it);}
function seedProfile(panels,related=[]){
 const profile=consensus(panels),tracks={};
 for(const panel of panels){const keys=new Set(panel.map(trackKey));for(const key of keys)tracks[key]=(tracks[key]||0)+1;}
 return {...profile,tracks,related:Object.fromEntries(related.map(it=>[it.v,true])),mode:'seed-consensus-v2',sources:panels.length};
}
function evidence(it,seed,profile){
 if(artistAffinity(it,seed))return true;
 if(profile.mode==='seed-consensus-v3')return !!profile.approved?.[artists(it).join('|')];
 const votes=Math.max(profile.videos?.[it.v]||0,profile.tracks?.[trackKey(it)]||0);
 return !!profile.related?.[it.v]||votes>=2;
}
function radioOrder(items,seed={},opts={}){
 const recent=new Set(opts.recent||[]),now=opts.now||Date.now(),windowMs=24*3600000;
 const fresh=key=>{const at=Number(opts.history?.[key]);return !Number.isFinite(at)||at<=0||now-at>=windowMs;};
 const seen=new Set(),titles=new Set(),out=[],seedId=seed.ytId||seed.v;
 for(const it of items){
  if(!it.v||it.v===seedId||seen.has(it.v)||recent.has(it.v)||!fresh(it.v))continue;
  seen.add(it.v);
  const name=base(it),artist=norm(artistText(it)),key=artist+'|'+name;
  if(name&&artist&&!fresh('song:'+key))continue;
  if(name&&base(seed)===name&&artistAffinity(it,seed))continue;
  if(name&&artist&&titles.has(key))continue;
  if(name&&artist)titles.add(key);
  out.push(it);
 }
 return out;
}
function order(items,seed={},opts={}){
 if(opts.affinity?.mode==='youtube-radio-v1')return radioOrder(items,seed,opts);
 const seen=new Set(),titles=new Set(),recent=new Set(opts.recent||[]),now=opts.now||Date.now(),profile=opts.affinity||{};
 const ranked=items.map((it,i)=>{const ago=(now-(opts.history?.[it.v]||0))/36e5;const mutual=Math.min(2,profile.videos?.[it.v]||0),community=Math.max(0,...artists(it).map(a=>profile.artists?.[a]||0));const score=i/Math.max(12,items.length)+variantPenalty(it,seed)-artistAffinity(it,seed)*.75-mutual*.45-Math.min(2,community)*.25+(recent.has(it.v)?.12:0)+(ago>=0&&ago<24?.08*(1-ago/24):0);return {it,score,i};}).filter(({it})=>{if(!it.v||it.v===seed.ytId||seen.has(it.v))return false;if(/^seed-consensus-v[23]$/.test(profile.mode)&&(!evidence(it,seed,profile)||(base(seed)&&base(it)===base(seed)&&artistAffinity(it,seed))))return false;seen.add(it.v);if(it.duration&&(it.duration<45||it.duration>Math.max(900,(seed.duration||0)*2.5)))return false;const name=(/^seed-consensus-v[23]$/.test(profile.mode)?base(it):norm(title(it)))+'|'+norm(artistText(it));if(title(it)&&titles.has(name))return false;if(title(it))titles.add(name);return true;}).sort((a,b)=>a.score-b.score||a.i-b.i).map(x=>x.it);
 if(!/^seed-consensus-v[23]$/.test(profile.mode))return ranked;
 const out=[];while(ranked.length){let index=0;if(out.length>1&&artistAffinity(out.at(-1),out.at(-2))){const different=ranked.findIndex(it=>!artistAffinity(it,out.at(-1)));if(different>=0)index=different;}out.push(ranked.splice(index,1)[0]);}return out;
}
function neighbourhood(items,exclude={}) {
 const omit=new Set(artists(exclude)),groups=new Map();
 for(const it of items||[]){const names=artists(it).filter(a=>!omit.has(a));if(!names.length)continue;const key=names[0];if(!groups.has(key))groups.set(key,new Set());names.forEach(a=>groups.get(key).add(a));}
 return [...groups.values()];
}
function relatedEvidence(seed,reference,candidate,panel,background=[],negative=[]){
 if(artistAffinity(candidate,seed))return {accepted:true,reason:'seed-artist',score:1};
 const rows=(panel||[]).filter(it=>it.v!==candidate.v),direct=rows.some(it=>it.v===(seed.v||seed.ytId));
 const back=new Set(rows.filter(it=>artistAffinity(it,seed)).map(base));
 if(direct||back.size>=2)return {accepted:true,reason:'reciprocal-seed',score:1};
 const own=new Set(artists(candidate));
 const groups=neighbourhood(reference,seed).filter(g=>![...g].some(a=>own.has(a)));
 const other=new Set(neighbourhood(rows,candidate).flatMap(g=>[...g]));
 const docs=background.map(p=>new Set(neighbourhood(p).flatMap(g=>[...g]))),n=docs.length;
 const generic=new Set(negative.flatMap(p=>neighbourhood(p).flatMap(g=>[...g])));
 const weight=a=>generic.has(a)?0:n?Math.log((n+1)/(1+docs.reduce((s,d)=>s+(d.has(a)?1:0),0))):1;
 let support=0,shared=0,total=0;
 for(const group of groups){let all=0,match=0;for(const a of group){const w=weight(a);all=Math.max(all,w);if(other.has(a))match=Math.max(match,w);}total+=all;if(match>.15){support++;shared+=match;}}
 const coverage=total?shared/total:0;
 const accepted=support>=3&&shared>=2&&coverage>=.035;
 return {accepted,reason:accepted?'shared-neighbourhood':'unconfirmed',support,score:coverage};
}
const api={order,trackKey,matchSeed,anchors,consensus,seedProfile,evidence,artistAffinity,artistText,artists,relatedEvidence};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PulseRecommendations=api;
})(typeof window==='undefined'?globalThis:window);
