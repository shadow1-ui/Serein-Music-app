/* Decorative video only: never manages player audio, global frame rate or GPU flags. */
(function(root){
'use strict';
function poster(video){
  if(video.readyState<2||!video.videoWidth||!video.videoHeight)return;
  try{const scale=Math.min(1,960/video.videoWidth,540/video.videoHeight),canvas=document.createElement('canvas');canvas.width=Math.max(1,Math.round(video.videoWidth*scale));canvas.height=Math.max(1,Math.round(video.videoHeight*scale));canvas.getContext('2d').drawImage(video,0,0,canvas.width,canvas.height);video.poster=canvas.toDataURL('image/jpeg',.72);canvas.width=canvas.height=1;}catch{}
}
function create({video,url,isActive=()=>true,releaseDelay=1800,snapshot=poster,setTimer=setTimeout,clearTimer=clearTimeout}){
  let wanted=null,disposed=false,releaseTimer=null,position=0,pending=null,epoch=0,restore=false;
  const allowed=()=>!disposed&&wanted===true&&isActive();
  function clearRelease(){if(releaseTimer!==null){clearTimer(releaseTimer);releaseTimer=null;}}
  function remember(){if(video.readyState>0&&Number.isFinite(video.currentTime))position=video.currentTime;}
  function pause(){const running=!video.paused;remember();video.pause();if(running)snapshot(video);}
  function release(){releaseTimer=null;if(disposed||allowed())return;pause();restore=true;video.removeAttribute('src');video.load();}
  function metadata(){if(disposed||!restore)return;restore=false;try{video.currentTime=Math.max(0,Number.isFinite(video.duration)?Math.min(position,Math.max(0,video.duration-.04)):position);}catch{}}
  function play(){
    if(!allowed()||pending)return;
    if(video.getAttribute('src')!==url){restore=true;video.src=url;video.load();}
    const generation=epoch;let result;
    try{result=video.play();}catch{return;}
    // Serialize play promises; a late resolution must never resurrect background decoding.
    const flight=Promise.resolve(result);pending=flight;
    flight.catch(()=>{}).then(()=>{if(pending!==flight)return;pending=null;if(!allowed()){video.pause();return;}if(generation!==epoch&&video.paused)play();});
  }
  function onPlay(){if(!allowed())video.pause();}
  video.addEventListener('loadedmetadata',metadata);video.addEventListener('play',onPlay);
  function setActive(value){
    const next=!!value&&isActive();if(disposed)return;
    if(wanted===next){if(next&&video.paused&&!pending)play();return;}
    wanted=next;epoch++;
    if(next){clearRelease();play();}
    else{pause();if(releaseTimer===null)releaseTimer=setTimer(release,releaseDelay);}
  }
  function dispose(){if(disposed)return;disposed=true;wanted=false;epoch++;clearRelease();video.pause();video.removeEventListener('loadedmetadata',metadata);video.removeEventListener('play',onPlay);video.removeAttribute('src');video.load();video.removeAttribute('poster');}
  return {setActive,dispose};
}
const api={create};if(typeof module==='object'&&module.exports)module.exports=api;else root.PulseWallpaper=api;
})(typeof window==='undefined'?globalThis:window);
