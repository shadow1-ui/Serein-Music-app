/* Outline bases: Lucide, ISC (licenses/lucide.txt). Seasonal / kawaii art: Serein. */
(function(root){
 'use strict';
 const shapes={"lyrics": "<g class=\"ui-part ui-part-1\"><path d=\"m11 7.601-5.994 8.19a1 1 0 0 0 .1 1.298l.817.818a1 1 0 0 0 1.314.087L15.09 12\" /></g>\n  <g class=\"ui-part ui-part-2\"><path d=\"M16.5 21.174C15.5 20.5 14.372 20 13 20c-2.058 0-3.928 2.356-6 2-2.072-.356-2.775-3.369-1.5-4.5\" /></g>\n  <g class=\"ui-part ui-part-3\"><circle cx=\"16\" cy=\"7\" r=\"5\" /></g>", "queue": "<g class=\"ui-part ui-part-1\"><path d=\"M16 5H3\" /></g>\n  <g class=\"ui-part ui-part-2\"><path d=\"M11 12H3\" /></g>\n  <g class=\"ui-part ui-part-3\"><path d=\"M11 19H3\" /></g>\n  <g class=\"ui-part ui-part-4\"><path d=\"M21 16V5\" /></g>\n  <g class=\"ui-part ui-part-5\"><circle cx=\"18\" cy=\"16\" r=\"3\" /></g>", "mini": "<g class=\"ui-part ui-part-1\"><path d=\"M21 9V6a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v10c0 1.1.9 2 2 2h4\" /></g>\n  <g class=\"ui-part ui-part-2\"><rect width=\"10\" height=\"7\" x=\"12\" y=\"13\" rx=\"2\" /></g>", "surround": "<g class=\"ui-part ui-part-1\"><path d=\"M20.341 6.484A10 10 0 0 1 10.266 21.85\" /></g>\n  <g class=\"ui-part ui-part-2\"><path d=\"M3.659 17.516A10 10 0 0 1 13.74 2.152\" /></g>\n  <g class=\"ui-part ui-part-3\"><circle cx=\"12\" cy=\"12\" r=\"3\" /></g>\n  <g class=\"ui-part ui-part-4\"><circle cx=\"19\" cy=\"5\" r=\"2\" /></g>\n  <g class=\"ui-part ui-part-5\"><circle cx=\"5\" cy=\"19\" r=\"2\" /></g>", "heart": "<g class=\"ui-part ui-part-1\"><path d=\"M2 9.5a5.5 5.5 0 0 1 9.591-3.676.56.56 0 0 0 .818 0A5.49 5.49 0 0 1 22 9.5c0 2.29-1.5 4-3 5.5l-5.492 5.313a2 2 0 0 1-3 .019L5 15c-1.5-1.5-3-3.2-3-5.5\" /></g>", "play": "<g class=\"ui-part ui-part-1\"><path d=\"M5 5a2 2 0 0 1 3.008-1.728l11.997 6.998a2 2 0 0 1 .003 3.458l-12 7A2 2 0 0 1 5 19z\" /></g>", "pause": "<g class=\"ui-part ui-part-1\"><rect x=\"14\" y=\"3\" width=\"5\" height=\"18\" rx=\"1\" /></g>\n  <g class=\"ui-part ui-part-2\"><rect x=\"5\" y=\"3\" width=\"5\" height=\"18\" rx=\"1\" /></g>", "prev": "<g class=\"ui-part ui-part-1\"><path d=\"M17.971 4.285A2 2 0 0 1 21 6v12a2 2 0 0 1-3.029 1.715l-9.997-5.998a2 2 0 0 1-.003-3.432z\" /></g>\n  <g class=\"ui-part ui-part-2\"><path d=\"M3 20V4\" /></g>", "next": "<g class=\"ui-part ui-part-1\"><path d=\"M21 4v16\" /></g>\n  <g class=\"ui-part ui-part-2\"><path d=\"M6.029 4.285A2 2 0 0 0 3 6v12a2 2 0 0 0 3.029 1.715l9.997-5.998a2 2 0 0 0 .003-3.432z\" /></g>", "shuffle": "<g class=\"ui-part ui-part-1\"><path d=\"m18 14 4 4-4 4\" /></g>\n  <g class=\"ui-part ui-part-2\"><path d=\"m18 2 4 4-4 4\" /></g>\n  <g class=\"ui-part ui-part-3\"><path d=\"M2 18h1.973a4 4 0 0 0 3.3-1.7l5.454-8.6a4 4 0 0 1 3.3-1.7H22\" /></g>\n  <g class=\"ui-part ui-part-4\"><path d=\"M2 6h1.972a4 4 0 0 1 3.6 2.2\" /></g>\n  <g class=\"ui-part ui-part-5\"><path d=\"M22 18h-6.041a4 4 0 0 1-3.3-1.8l-.359-.45\" /></g>", "repeat": "<g class=\"ui-part ui-part-1\"><path d=\"m17 2 4 4-4 4\" /></g>\n  <g class=\"ui-part ui-part-2\"><path d=\"M3 11v-1a4 4 0 0 1 4-4h14\" /></g>\n  <g class=\"ui-part ui-part-3\"><path d=\"m7 22-4-4 4-4\" /></g>\n  <g class=\"ui-part ui-part-4\"><path d=\"M21 13v1a4 4 0 0 1-4 4H3\" /></g>", "gear": "<g class=\"ui-part ui-part-1\"><path d=\"M9.671 4.136a2.34 2.34 0 0 1 4.659 0 2.34 2.34 0 0 0 3.319 1.915 2.34 2.34 0 0 1 2.33 4.033 2.34 2.34 0 0 0 0 3.831 2.34 2.34 0 0 1-2.33 4.033 2.34 2.34 0 0 0-3.319 1.915 2.34 2.34 0 0 1-4.659 0 2.34 2.34 0 0 0-3.32-1.915 2.34 2.34 0 0 1-2.33-4.033 2.34 2.34 0 0 0 0-3.831A2.34 2.34 0 0 1 6.35 6.051a2.34 2.34 0 0 0 3.319-1.915\" /></g>\n  <g class=\"ui-part ui-part-2\"><circle cx=\"12\" cy=\"12\" r=\"3\" /></g>", "home": "<g class=\"ui-part ui-part-1\"><path d=\"M15 21v-8a1 1 0 0 0-1-1h-4a1 1 0 0 0-1 1v8\" /></g>\n  <g class=\"ui-part ui-part-2\"><path d=\"M3 10a2 2 0 0 1 .709-1.528l7-6a2 2 0 0 1 2.582 0l7 6A2 2 0 0 1 21 10v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z\" /></g>", "search": "<g class=\"ui-part ui-part-1\"><path d=\"m21 21-4.34-4.34\" /></g>\n  <g class=\"ui-part ui-part-2\"><circle cx=\"11\" cy=\"11\" r=\"8\" /></g>", "library": "<g class=\"ui-part ui-part-1\"><path d=\"m16 6 4 14\" /></g>\n  <g class=\"ui-part ui-part-2\"><path d=\"M12 6v14\" /></g>\n  <g class=\"ui-part ui-part-3\"><path d=\"M8 8v12\" /></g>\n  <g class=\"ui-part ui-part-4\"><path d=\"M4 4v16\" /></g>", "download": "<g class=\"ui-part ui-part-1\"><path d=\"M12 15V3\" /></g>\n  <g class=\"ui-part ui-part-2\"><path d=\"M21 15v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4\" /></g>\n  <g class=\"ui-part ui-part-3\"><path d=\"m7 10 5 5 5-5\" /></g>", "stats": "<g class=\"ui-part ui-part-1\"><path d=\"M12 16v5\" /></g>\n  <g class=\"ui-part ui-part-2\"><path d=\"M16 14.639V21\" /></g>\n  <g class=\"ui-part ui-part-3\"><path d=\"M20 10.656V21\" /></g>\n  <g class=\"ui-part ui-part-4\"><path d=\"m22 3-8.646 8.646a.5.5 0 0 1-.708 0L9.354 8.354a.5.5 0 0 0-.707 0L2 15\" /></g>\n  <g class=\"ui-part ui-part-5\"><path d=\"M4 18.463V21\" /></g>\n  <g class=\"ui-part ui-part-6\"><path d=\"M8 14.656V21\" /></g>", "plus": "<g class=\"ui-part ui-part-1\"><path d=\"M5 12h14\" /></g>\n  <g class=\"ui-part ui-part-2\"><path d=\"M12 5v14\" /></g>", "more": "<g class=\"ui-part ui-part-1\"><circle cx=\"12\" cy=\"12\" r=\"1\" /></g>\n  <g class=\"ui-part ui-part-2\"><circle cx=\"19\" cy=\"12\" r=\"1\" /></g>\n  <g class=\"ui-part ui-part-3\"><circle cx=\"5\" cy=\"12\" r=\"1\" /></g>", "volume": "<g class=\"ui-part ui-part-1\"><path d=\"M11 4.702a.705.705 0 0 0-1.203-.498L6.413 7.587A1.4 1.4 0 0 1 5.416 8H3a1 1 0 0 0-1 1v6a1 1 0 0 0 1 1h2.416a1.4 1.4 0 0 1 .997.413l3.383 3.384A.705.705 0 0 0 11 19.298z\" /></g>\n  <g class=\"ui-part ui-part-2\"><path d=\"M16 9a5 5 0 0 1 0 6\" /></g>\n  <g class=\"ui-part ui-part-3\"><path d=\"M19.364 18.364a9 9 0 0 0 0-12.728\" /></g>", "close": "<g class=\"ui-part ui-part-1\"><path d=\"M18 6 6 18\" /></g>\n  <g class=\"ui-part ui-part-2\"><path d=\"m6 6 12 12\" /></g>", "headphones": "<g class=\"ui-part ui-part-1\"><path d=\"M3 14h3a2 2 0 0 1 2 2v3a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-7a9 9 0 0 1 18 0v7a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3\" /></g>", "disc": "<g class=\"ui-part ui-part-1\"><circle cx=\"12\" cy=\"12\" r=\"10\" /></g>\n  <g class=\"ui-part ui-part-2\"><path d=\"M6 12c0-1.7.7-3.2 1.8-4.2\" /></g>\n  <g class=\"ui-part ui-part-3\"><circle cx=\"12\" cy=\"12\" r=\"2\" /></g>\n  <g class=\"ui-part ui-part-4\"><path d=\"M18 12c0 1.7-.7 3.2-1.8 4.2\" /></g>", "music": "<g class=\"ui-part ui-part-1\"><path d=\"M9 17V5l12-2v12M9 9l12-2\"/></g><g class=\"ui-part ui-part-2\"><ellipse cx=\"6\" cy=\"17\" rx=\"3\" ry=\"3\"/></g><g class=\"ui-part ui-part-3\"><ellipse cx=\"18\" cy=\"15\" rx=\"3\" ry=\"3\"/></g>"};

 Object.assign(shapes,{"video": "<g class=\"ui-part ui-part-1\"><rect x=\"3\" y=\"5\" width=\"12\" height=\"14\" rx=\"2\"/><path d=\"m15 10 6-4v12l-6-4\"/></g>", "broadcast": "<g class=\"ui-part ui-part-1\"><circle cx=\"12\" cy=\"12\" r=\"2\"/><path d=\"M7 7a7 7 0 0 0 0 10m10-10a7 7 0 0 1 0 10M4 4a11 11 0 0 0 0 16M20 4a11 11 0 0 1 0 16\"/></g>", "fullscreen": "<g class=\"ui-part ui-part-1\"><path d=\"M9 3H3v6m12-6h6v6M3 15v6h6m12-6v6h-6\"/></g>", "restore": "<g class=\"ui-part ui-part-1\"><path d=\"M9 3H3v6m0-6 7 7m5 11h6v-6m0 6-7-7\"/></g>", "text": "<g class=\"ui-part ui-part-1\"><path d=\"M4 6h16M4 12h10M4 18h16\"/></g>", "sparkles": "<g class=\"ui-part ui-part-1\"><path d=\"m12 3 2.5 6.5L21 12l-6.5 2.5L12 21l-2.5-6.5L3 12l6.5-2.5z\"/></g>", "chevron": "<g class=\"ui-part ui-part-1\"><path d=\"m6 9 6 6 6-6\"/></g>", "grip": "<g class=\"ui-part ui-part-1\"><path d=\"M4 8h16M4 16h16\"/></g>", "history": "<g class=\"ui-part ui-part-1\"><path d=\"M3 10a9 9 0 1 1 2 8M3 4v6h6m3-4v6l4 2\"/></g>", "camera": "<g class=\"ui-part ui-part-1\"><path d=\"m8 5 2-2h4l2 2h4a1 1 0 0 1 1 1v14H3V6a1 1 0 0 1 1-1z\"/><circle cx=\"12\" cy=\"12\" r=\"4\"/></g>", "eye": "<g class=\"ui-part ui-part-1\"><path d=\"M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12\"/><circle cx=\"12\" cy=\"12\" r=\"3\"/></g>", "check": "<g class=\"ui-part ui-part-1\"><path d=\"m5 12 4 4L19 6\"/></g>", "muted": "<g class=\"ui-part ui-part-1\"><path d=\"M3 9h4l5-4v14l-5-4H3zm13 0 6 6m0-6-6 6\"/></g>", "volume-low": "<g class=\"ui-part ui-part-1\"><path d=\"M3 9h4l5-4v14l-5-4H3zM16 9a5 5 0 0 1 0 6\"/></g>"});
 const classicPreviews={"lyrics": "<svg viewBox=\"0 0 24 24\"><path d=\"M12 2a4 4 0 0 1 4 4v5a4 4 0 0 1-8 0V6a4 4 0 0 1 4-4zm-7 9h2a5 5 0 0 0 10 0h2a7 7 0 0 1-6 6.9V21h-2v-3.1A7 7 0 0 1 5 11z\"/></svg>", "queue": "<svg viewBox=\"0 0 24 24\"><path d=\"M3 5h13v2H3zm0 4h13v2H3zm0 4h8v2H3zm11 0 7 4-7 4z\"/></svg>", "surround": "<svg viewBox=\"0 0 24 24\"><path d=\"M12 10.2a1.8 1.8 0 1 1 0 3.6 1.8 1.8 0 0 1 0-3.6z\"/><path d=\"M12 6.5c5.5 0 10 2.5 10 5.5s-4.5 5.5-10 5.5S2 15 2 12s4.5-5.5 10-5.5zm0 2C7.4 8.5 4 10.3 4 12s3.4 3.5 8 3.5 8-1.8 8-3.5-3.4-3.5-8-3.5z\"/><path d=\"M11 1.5h2v3.5h-2zM11 19h2v3.5h-2z\"/></svg>", "heart": "<svg viewBox=\"0 0 24 24\"><path d=\"M12 21s-8-5.2-8-11.3A4.7 4.7 0 0 1 12 6.5a4.7 4.7 0 0 1 8 3.2C20 15.8 12 21 12 21z\"/></svg>", "search": "<svg viewBox=\"0 0 24 24\"><path d=\"M10.5 3a7.5 7.5 0 0 1 6 12l4.5 4.5-1.5 1.5-4.5-4.5A7.5 7.5 0 1 1 10.5 3zm0 2.2a5.3 5.3 0 1 0 0 10.6 5.3 5.3 0 0 0 0-10.6z\"/></svg>", "gear": "<svg viewBox=\"0 0 24 24\"><path fill-rule=\"evenodd\" d=\"M19.14 12.94c.04-.3.06-.61.06-.94s-.02-.64-.07-.94l2.03-1.58a.49.49 0 0 0 .12-.61l-1.92-3.32a.49.49 0 0 0-.59-.22l-2.39.96a7 7 0 0 0-1.62-.94l-.36-2.54a.48.48 0 0 0-.48-.41h-3.84a.47.47 0 0 0-.47.41l-.36 2.54a7 7 0 0 0-1.62.94l-2.39-.96a.48.48 0 0 0-.59.22L2.74 8.87a.47.47 0 0 0 .12.61l2.03 1.58a6.3 6.3 0 0 0 0 1.88l-2.03 1.58a.49.49 0 0 0-.12.61l1.92 3.32c.12.22.37.29.59.22l2.39-.96c.5.38 1.03.7 1.62.94l.36 2.54c.05.24.24.41.48.41h3.84c.24 0 .44-.17.47-.41l.36-2.54a7 7 0 0 0 1.62-.94l2.39.96c.22.08.47 0 .59-.22l1.92-3.32a.47.47 0 0 0-.12-.61zM12 15.6a3.6 3.6 0 1 1 0-7.2 3.6 3.6 0 0 1 0 7.2z\"/></svg>"};
 const sets={classic:['Обычные иконки','Classic icons','Звичайні іконки'],motion:['Живые линии','Animated lines','Живі лінії'],kawaii:['Кавайные','Kawaii','Кавайні'],winter:['Новогодние','New Year','Новорічні'],halloween:['Хэллоуин','Halloween','Гелловін']};
 // Decorations occupy a reserved band, never the glyph's drawing area.
 // Faces only live inside explicitly designed empty interiors (not a universal overlay).
 let current='classic', originals=null, observer=null;
 const saved=new WeakMap(), signatures=new Map(), defaults=new Map();
 const aliases={heart:'heart',play:'play',more:'more',shuffle:'shuffle',plus:'plus',gear:'gear',search:'search'};
 const targets={
  '#btnLyrics,#btnLyricsBar':'lyrics','#btnQueue,#btnQueueBar':'queue','#btnMini':'mini','#btnSurr,#btnSurrBar':'surround',
  '#btnShuffle':'shuffle','#btnRepeat':'repeat','#btnPrev,#lyrPrev,#immPrev,#prev':'prev','#btnNext,#lyrNext,#immNext,#next':'next',
  '#barLike,#immLike,#like':'heart','#btnMute':'volume','#btnImmersive,#immFs':'fullscreen',
  '#btnVideo':'video','#btnDl':'download','#btnMix':'broadcast','#immLyrBtn':'text','#immStyle':'sparkles',
  '#btnAddMobile,#btnAddLocal,#btnNewPl':'plus','#lyrFind,.fs-find':'search',
  '.nav [data-view="home"]':'home','.nav [data-view="search"]':'search','.nav [data-view="playlists"],.nav [data-view="library"]':'library',
  '.nav [data-view="liked"]':'heart','.nav [data-view="downloads"]':'download','.nav [data-view="stats"]':'stats','.nav [data-view="settings"]':'gear',
  '#qpClose,#lyrClose,#immClose,#close,[data-act="upddismiss"]':'close','#npClose':'chevron',
  '#restore':'restore','.acc-cam':'camera','.qh':'grip','.fs-find':'search','.s-hist [data-sugg]':'history',
  '.yr .t-cov':'play','.upd-ic.done':'check','.upd-ic:not(.done)':'download'
 };
 const conceptArt=typeof module!=='undefined'&&module.exports?require('./ui-icon-art.js'):root.SereinIconArt;
 function svg(name,style=current){
  if(!shapes[name])return '';
  const custom=conceptArt?.[style]?.[name];
  const content=custom||('<g class="ui-art">'+shapes[name]+'</g>');
  return '<svg viewBox="'+(custom?'-1 -1 34 34':'0 0 24 24')+'" class="ui-icon ui-'+name+' ui-style-'+style+'" data-ui-icon="'+name+'"'+(custom?' data-ui-design="concept71"':'')+' aria-hidden="true" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+content+'</svg>';
 }
 function signature(el){return el.innerHTML.replace(/\s+/g,' ').trim();}
 function remember(el,name){
  if(el.dataset.uiIcon)return;
  const html=el.outerHTML; saved.set(el,html);signatures.set(signature(el),name);
  if(!defaults.has(name))defaults.set(name,html);
 }
 function nameFor(el){
  if(el.dataset.uiName)return el.dataset.uiName;
  if(el.dataset.uiIcon)return el.dataset.uiIcon;
  if(el.matches('.i-play,.ic-play'))return 'play';
  if(el.matches('.i-pause,.ic-pause'))return 'pause';
  if(el.matches('#mute .i-v'))return 'volume';
  if(el.matches('#mute .i-m'))return 'muted';
  if(el.matches('.fs-ch'))return 'chevron';
  for(const [selector,name] of Object.entries(targets))if(el.parentElement?.matches(selector))return name;
  return signatures.get(signature(el));
 }
 function replace(old,name){
  if(!shapes[name])return;
  if(!old.dataset.uiIcon)remember(old,name);
  const original=saved.get(old)||defaults.get(name);
  if(current==='classic'){
   if(!old.dataset.uiIcon||!original)return;
   const t=document.createElement('template');t.innerHTML=original;const next=t.content.firstChild;
   // State classes belong to this instance, not to a different button's default SVG.
   const classes=[...old.classList].filter(c=>!c.startsWith('ui-')).join(' ');
   if(classes)next.setAttribute('class',classes);else next.removeAttribute('class');
   if(old.hasAttribute('style'))next.setAttribute('style',old.getAttribute('style'));
   old.replaceWith(next);saved.set(next,next.outerHTML);return;
  }
  if(old.dataset.uiIcon===name&&old.classList.contains('ui-style-'+current))return;
  const t=document.createElement('template');t.innerHTML=svg(name);const next=t.content.firstChild;
  for(const c of old.classList)if(!c.startsWith('ui-'))next.classList.add(c);
  for(const attr of ['style','width','height','data-ui-name','data-ui-grip'])if(old.hasAttribute(attr))next.setAttribute(attr,old.getAttribute(attr));
  if(original)saved.set(next,original);old.replaceWith(next);
 }
 function mount(scope=document){
  // Reorder handles are CSS lines in the original UI, not SVG elements.
  for(const grip of [...(scope.matches?.('.t-grip')?[scope]:[]),...scope.querySelectorAll('.t-grip')]){
   const icon=grip.querySelector('svg[data-ui-grip]');
   if(current==='classic'){if(icon)icon.remove();}
   else if(!icon){const t=document.createElement('template');t.innerHTML=svg('grip');t.content.firstChild.dataset.uiGrip='';grip.append(t.content.firstChild);}
  }
  const list=[...(scope.matches?.('svg')?[scope]:[]),...scope.querySelectorAll('svg')].filter(el=>!el.closest('.ui-icon-picks'));
  // Register every original before replacement so duplicate dynamic glyphs inherit semantics.
  for(const el of list){const name=nameFor(el);if(name)remember(el,name);}
  for(const el of list){const name=nameFor(el);if(name)replace(el,name);}
 }
 function apply(style,iconObject){
  const next=sets[style]?style:'classic';
  if(iconObject){
   if(!originals){originals={...iconObject};for(const [key,name] of Object.entries(aliases)){
    const t=document.createElement('template');t.innerHTML=originals[key];remember(t.content.firstChild,name);
   }}
   for(const [key,name] of Object.entries(aliases))iconObject[key]=next==='classic'?originals[key]:svg(name,next);
  }
  current=next;document.body.dataset.iconStyle=current;mount();
  bindDetails();
  if(!observer){
   // Added subtrees only. No animation-frame scans, no attribute observer or self-rewrite loop.
   observer=new MutationObserver(records=>{
    const nodes=new Set();for(const r of records)for(const n of r.addedNodes)if(n.nodeType===1&&n.isConnected)nodes.add(n);
    for(const n of nodes)if(![...nodes].some(parent=>parent!==n&&parent.contains(n)))mount(n);
   });observer.observe(document.body,{childList:true,subtree:true});
  }
 }
 let detailBound=false;
 const detailTimers=new WeakMap();
 function bindDetails(){
  if(detailBound)return;detailBound=true;
  function fire(event){
   if(event.type==='keydown'&&!['Enter',' '].includes(event.key))return;
   if(matchMedia('(prefers-reduced-motion: reduce)').matches||document.body.classList.contains('fx-min')||document.body.dataset.anim==='none')return;
   const button=event.target.closest('button,[role="button"],[data-card],.t-grip');
   if(!button||!button.querySelector('svg.ui-icon'))return;
   clearTimeout(detailTimers.get(button));button.classList.remove('ui-detail-run');
   // One style flush per explicit press, not a timer or animation-frame DOM scan.
   void button.offsetWidth;button.classList.add('ui-detail-run');
   for(const svg of button.querySelectorAll('svg.ui-icon'))for(const animation of svg.getAnimations({subtree:true})){
    if(animation.effect?.getTiming().iterations!==Infinity){animation.currentTime=0;}
   }
   detailTimers.set(button,setTimeout(()=>{button.classList.remove('ui-detail-run');detailTimers.delete(button);},1400));
  }
  document.addEventListener('pointerdown',fire,{passive:true});document.addEventListener('keydown',fire);
 }
 function choices(selected,lang){
  const index=lang==='en'?1:lang==='uk'?2:0;
  return Object.entries(sets).map(([id,labels])=>'<button class="ui-icon-choice'+(id===selected?' on':'')+'" data-ui-icon-style="'+id+'" aria-pressed="'+(id===selected)+'"><span class="ui-icon-preview">'+['lyrics','queue','heart','surround','search','gear'].map(name=>id==='classic'?classicPreviews[name]:svg(name,id)).join('')+'</span><b>'+labels[index]+'</b></button>').join('');
 }
 const api={svg,apply,mount,choices,sets,names:Object.keys(shapes)};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.SereinIcons=api;
})(typeof window==='undefined'?globalThis:window);
