(function(root){
'use strict';
const ease='cubic-bezier(.22,1,.36,1)',identity={opacity:1,transform:'none',filter:'none'};
function plan(mode='rise',direction=1,mobile=false){
 const d=direction<0?-1:1,x=mobile?44:64,y=mobile?32:42;
 const presets={
  rise:{duration:560,in:[{opacity:0,transform:`translate3d(0,${y}px,0)`},identity],out:[identity,{opacity:0,transform:'translate3d(0,-18px,0)'}]},
  zoom:{duration:600,in:[{opacity:0,transform:'scale(.91)'},identity],out:[identity,{opacity:0,transform:'scale(1.045)'}]},
  slide:{duration:600,in:[{opacity:0,transform:`translate3d(${d*x}px,0,0)`},identity],out:[identity,{opacity:0,transform:`translate3d(${-d*x*.65}px,0,0)`}]},
  flip:{duration:680,in:[{opacity:0,transform:`perspective(1200px) translate3d(${d*24}px,0,0) rotateY(${-d*15}deg) scale(.97)`},identity],out:[identity,{opacity:0,transform:`perspective(1200px) rotateY(${d*9}deg) scale(.985)`}]},
  blur:{duration:620,in:[{opacity:0,transform:'scale(.985)',filter:`blur(${mobile?4:7}px)`},identity],out:[identity,{opacity:0,transform:'scale(1.012)',filter:`blur(${mobile?2:4}px)`}]},
  glitch:{duration:560,easing:'linear',in:[{opacity:0,transform:`translate3d(${d*14}px,0,0) skewX(-2deg)`,offset:0},{opacity:.4,transform:`translate3d(${-d*8}px,0,0) skewX(1deg)`,offset:.16},{opacity:.78,transform:`translate3d(${d*4}px,0,0) skewX(-.5deg)`,offset:.32},{opacity:.96,transform:`translate3d(${-d*1.5}px,0,0)`,offset:.55},{...identity,offset:1}],out:[identity,{opacity:0,transform:`translate3d(${-d*12}px,0,0) skewX(1deg)`}]}
 };
 if(mode==='none')return {mode:'none',duration:0,in:[],out:[],easing:ease};
 return {mode:presets[mode]?mode:'rise',easing:ease,...(presets[mode]||presets.rise)};
}
let active=null,sequence=0;
const reduced=()=>typeof matchMedia==='function'&&matchMedia('(prefers-reduced-motion: reduce)').matches;
function frame(el){const s=getComputedStyle(el);return {opacity:s.opacity,transform:s.transform,filter:s.filter,transformOrigin:s.transformOrigin};}
function stop(tx,remove=true){
 if(!tx)return;
 if(active===tx)active=null;
 tx.animations.forEach(a=>a.cancel());
 if(remove)tx.snapshot?.remove();
 if(tx.view){tx.view.style.removeProperty('will-change');tx.view.style.removeProperty('transform-origin');}
 tx.main.removeAttribute('data-transition');
 document.body.classList.remove('route-transition');
}
function cancel(){stop(active);}
function beforeRender(main){if(active?.main===main&&active.phase==='running')cancel();}
function begin(main,opts={}){
 const p=plan(opts.mode,opts.direction,opts.mobile),old=main.firstElementChild;
 if(!old||!p.duration||opts.reduced||reduced()||typeof old.animate!=='function'){cancel();return {enter(view){view?.classList.add('route-managed');}};}
 // Touch devices: never keep two glass-heavy view trees alive during navigation.
 // Transform/opacity-only entrance retains each preset's character without a full-screen blur pass.
 if(opts.mobile){
  cancel();
  const tx=active={id:++sequence,main,snapshot:null,view:null,animations:[],phase:'prepared'};
  return {enter(view){
   if(active!==tx||!view){if(active===tx)cancel();return;}
   tx.view=view;tx.phase='running';view.classList.add('route-managed');
   view.style.willChange='transform,opacity';main.dataset.transition=p.mode;
   const frames=p.in.map(k=>{const f={...k};delete f.filter;
    if(p.mode==='flip')f.transform=k===p.in[0]?`translate3d(${opts.direction<0?-20:20}px,0,0) scale(.985)`:'none';
    return f;});
   const animation=view.animate(frames,{duration:Math.min(340,p.duration),easing:p.easing,fill:'both'});
   tx.animations.push(animation);animation.finished.then(()=>{if(active===tx)stop(tx);},()=>{});
  }};
 }
 const previous=active,oldFrame=frame(old),oldScroll=main.scrollTop,r=main.getBoundingClientRect();
 const snapshot=document.createElement('div');snapshot.className='route-snapshot';snapshot.setAttribute('aria-hidden','true');snapshot.inert=true;
 Object.assign(snapshot.style,{left:r.left+'px',top:r.top+'px',width:main.clientWidth+'px',height:main.clientHeight+'px'});
 let previousLayer=null;
 if(previous?.snapshot?.isConnected){
  previousLayer=previous.snapshot;const frozen=frame(previousLayer);
  previousLayer.className='route-frozen';Object.assign(previousLayer.style,{...frozen,position:'absolute',left:'0px',top:'0px',width:'100%',height:'100%'});
  snapshot.append(previousLayer);
 }
 if(previous)stop(previous,false);
 if(previousLayer&&oldFrame.opacity<.025&&previousLayer.style.transform==='none'&&+previousLayer.style.opacity>.995){
  while(previousLayer.firstChild)snapshot.append(previousLayer.firstChild);
  previousLayer.remove();
 }
 if(!previousLayer||+oldFrame.opacity>=.025){
  const layer=document.createElement('div');layer.className='route-frame';Object.assign(layer.style,{top:-oldScroll+'px',width:main.clientWidth+'px'});
  old.querySelectorAll('[id]').forEach(el=>el.removeAttribute('id'));old.removeAttribute('id');old.classList.add('route-managed');
  old.getAnimations({subtree:true}).forEach(a=>a.cancel());
  Object.assign(old.style,{...oldFrame,animation:'none',willChange:'auto'});
  layer.append(old);snapshot.append(layer);
 }
 const frames=snapshot.querySelectorAll('.route-frame');for(let i=0;i<frames.length-4;i++)frames[i].remove();
 document.body.append(snapshot);document.body.classList.add('route-transition');main.dataset.transition=p.mode;
 const tx=active={id:++sequence,main,snapshot,view:null,animations:[],phase:'prepared'};
 return {enter(view,cascade=false){
  if(active!==tx||!view){if(active===tx)cancel();return;}
  tx.phase='running';tx.view=view;view.classList.add('route-managed');
  view.style.transformOrigin=`50% ${main.scrollTop+main.clientHeight*.45}px`;view.style.willChange=p.mode==='blur'?'transform,opacity,filter':'transform,opacity';
  const options={duration:p.duration,easing:p.easing,fill:'both'};
  tx.animations.push(snapshot.animate(p.out,{...options,duration:Math.round(p.duration*.85)}),view.animate(p.in,options));
  if(cascade){
   const bounds=main.getBoundingClientRect();let i=0;
   for(const el of view.querySelectorAll('.grid>.card,.stats>.stat')){
    if(i>=8)break;const rect=el.getBoundingClientRect();if(rect.bottom<bounds.top||rect.top>bounds.bottom)continue;
    tx.animations.push(el.animate([{opacity:0,transform:'translate3d(0,12px,0)'},identity],{duration:400,delay:70+i++*30,easing:ease,fill:'both'}));
   }
  }
  Promise.all(tx.animations.map(a=>a.finished)).then(()=>{if(active===tx)stop(tx);},()=>{});
 }};
}
if(typeof addEventListener==='function'){
 addEventListener('resize',cancel);
 if(typeof document!=='undefined')document.addEventListener('visibilitychange',()=>{if(document.hidden)cancel();});
 if(typeof matchMedia==='function')matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change',e=>{if(e.matches)cancel();});
}
const api={plan,begin,cancel,beforeRender};
if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PulseNavigation=api;
})(typeof window==='undefined'?globalThis:window);
