/* Real analyser energy when available; decorative clock only for inaccessible audio. */
(function(root){
 'use strict';
 function step(state, {time, bass=0, playing=false, synthetic=false}) {
  const dt=Math.max(0,Math.min(100,time-(state.time??time))); state.time=time;
  if (!playing) { state.avg=0;state.previous=0;state.last=0;state.kick=0;state.phase=-1;state.hit=false;return 0; }
  state.avg=(state.avg||0)*Math.exp(-dt/550)+bass*(1-Math.exp(-dt/550));
  const phase=Math.floor(time/500);
  const onset=synthetic ? phase!==state.phase : bass>.035 && bass>state.avg*1.10 && bass>(state.previous||0)+.012;
  state.phase=phase;state.previous=bass;
  if(onset && time-(state.last||-1000)>240){state.kick=1;state.last=time;state.hit=true;}
  else {state.kick=(state.kick||0)*Math.exp(-dt/155);state.hit=false;}
  return state.kick;
 }
 const api={step};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PulseMeter=api;
})(typeof window==='undefined'?globalThis:window);
