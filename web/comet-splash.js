/* Serein's silent Comet splash. Flight is the approved video; the reveal shows the live app. */
'use strict';
(() => {
  window.PulseComet = {
    run(opt = {}) {
      document.getElementById('splash')?.remove();
      if (!document.getElementById('comet-splash-css')) {
        const css = document.createElement('style'); css.id = 'comet-splash-css';
        css.textContent = `#splash.comet-splash{position:fixed;inset:0;z-index:100000;overflow:hidden;background:#070911;display:block;cursor:pointer;will-change:mask-image;-webkit-mask:none;mask:none}
#splash.comet-splash:before,#splash.comet-splash:after{display:none!important}
#splash.comet-splash video{width:100%;height:100%;display:block;object-fit:cover;pointer-events:none}
html.comet-splash.splashing .app,html.comet-splash.splashing #bar{transform:none!important;filter:none!important;opacity:1!important}`;
        document.head.append(css);
      }
      const root = document.documentElement, el = document.createElement('div');
      el.id = 'splash'; el.className = 'comet-splash'; el.setAttribute('aria-hidden', 'true');
      const video = document.createElement('video'); video.src=video.canPlayType('video/webm; codecs="vp9"') ? 'comet-flight.webm' : 'comet-flight.mp4'; video.muted=true; video.defaultMuted=true;
      video.playsInline=true; video.preload='auto'; video.setAttribute('aria-hidden','true'); el.append(video);
      (document.body || root).append(el); root.classList.add('splashing','comet-splash');
      const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches;
      let ready=!!opt.preview, flightDone=false, leaving=false, removed=false, raf=0, watchdog=0, exitAt=0;
      const cleanup=()=>{if(removed)return;removed=true;cancelAnimationFrame(raf);clearTimeout(watchdog);video.pause();video.removeAttribute('src');video.load();if(document.getElementById('splash')===el){el.remove();root.classList.remove('splashing','splash-out','comet-splash');dispatchEvent(new Event('pulse:splash-dismissed'))}};
      const leave=(quick=false)=>{
        if(leaving||removed)return;leaving=true;clearTimeout(watchdog);root.classList.add('splash-out');
        const duration=quick||reduced?260:2200; exitAt=performance.now();
        const draw=now=>{if(!el.isConnected){cleanup();return}const t=Math.max(0,Math.min(1,(now-exitAt)/duration));const u=t*t*(3-2*t);const r=(Math.hypot(innerWidth*.925,innerHeight*.903)+120)*u;
          const mask=`radial-gradient(circle at 7.5% 90.3%, transparent 0px, transparent ${Math.max(0,r-80)}px, #000 ${r}px)`;
          el.style.maskImage=mask;el.style.webkitMaskImage=mask;if(t<1)raf=requestAnimationFrame(draw);else cleanup();};
        raf=requestAnimationFrame(draw);
      };
      const maybeLeave=()=>{if(ready&&flightDone)leave()};
      window.pulseSplashDone=()=>{ready=true;maybeLeave()};
      el.addEventListener('pointerdown',()=>leave(true),{once:true});
      if(reduced){flightDone=true;watchdog=setTimeout(()=>leave(true),1200);maybeLeave();return true}
      video.addEventListener('ended',()=>{flightDone=true;maybeLeave()},{once:true});
      video.addEventListener('error',()=>{flightDone=true;leave(true)},{once:true});
      watchdog=setTimeout(()=>leave(true),10000);
      const playing=video.play();if(playing&&playing.catch)playing.catch(()=>leave(true));
      return true;
    }
  };
})();
