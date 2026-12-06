(function(root){
'use strict';let until=0;const started=performance.now(),counts=Object.create(null),events=[];
function event(kind,value){counts[kind]=(counts[kind]||0)+1;events.push({ms:Math.round(performance.now()-started),kind,...(value==null?{}:{value})});if(events.length>96)events.shift();}
const api={hold(kind,ms){until=Math.max(until,performance.now()+ms);if(kind!=='interaction')event('hold:'+kind);},busy:()=>performance.now()<until,event,snapshot:()=>({elapsedMs:Math.round(performance.now()-started),counts:{...counts},events:events.slice()})};
if(typeof document!=='undefined'){
 const interaction=()=>{until=Math.max(until,performance.now()+180);};
 document.addEventListener('touchmove',interaction,{passive:true});document.addEventListener('scroll',interaction,{passive:true,capture:true});
 try{new PerformanceObserver(list=>{for(const entry of list.getEntries())event('main-thread:longtask',Math.round(entry.duration));}).observe({type:'longtask',buffered:false});}catch{}
}
root.PulseHealth=api;
})(typeof window==='undefined'?globalThis:window);
