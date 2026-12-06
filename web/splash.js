/* Serein · extra launch splashes ("Новый год", "Япония", "Космос", "Синтвейв", "Океан", "Северное сияние"). Everything is drawn as a pure function of time t,
   so the same code runs live, in the settings preview and when the Android video is rendered frame by frame. */
'use strict';
(() => {
  const css = `
@font-face{font-family:'PulseYuji';src:url(fonts/SplashYuji.woff2) format('woff2');font-display:block}
@font-face{font-family:'PulseMincho';src:url(fonts/SplashMincho.woff2) format('woff2');font-display:block}
@font-face{font-family:'PulseCormorant';src:url(fonts/SplashCormorant.woff2) format('woff2');font-display:block}
#splash.spl2{position:fixed;inset:0;z-index:100000;overflow:hidden;background:#05060f;cursor:default;--u:min(1vw,1vh)}
#splash.spl2::before,#splash.spl2::after{display:none!important}
#splash.spl2 canvas{position:absolute;inset:0;width:100%;height:100%}
#splash.spl2 .s2-txt{position:absolute;left:0;right:0;pointer-events:none;text-align:center}
#splash.spl2.out{transition:opacity .9s ease .25s,transform 1.3s cubic-bezier(.6,0,.2,1);opacity:0;transform:scale(1.07)}
#splash.spl2.fx.out{transition:none;opacity:1;transform:none;pointer-events:none;-webkit-mask:none;mask:none}
#splash.spl2.out .s2-txt{transition:opacity .5s ease,transform 1s cubic-bezier(.6,0,.2,1),filter .6s;opacity:0;filter:blur(8px)}
.spl-christmas .christmas-title{top:37%;color:#fff4d9;text-shadow:0 2px 22px #03190e}
.spl-christmas .christmas-title small{display:block;font:600 11px/1.5 system-ui,sans-serif;letter-spacing:.35em;margin-left:.35em;color:#ead4a6}
.spl-christmas .christmas-title div{font:500 clamp(50px,10vw,104px)/1.5 'PulseCormorant',Georgia,serif;letter-spacing:.2em;margin-left:.2em}
.spl-christmas .christmas-title span{color:#e6c082;font-size:23px}
.spl-christmas .christmas-title{animation:christmasArrival 1.8s ease both}
@keyframes christmasArrival{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:none}}
/* A gentle gold sweep and the snow portal carry the scene into the app. */
.spl-christmas .christmas-title div{background:linear-gradient(110deg,#fff6df 25%,#e9bd77 42%,#fffaf0 54%,#fff6df 75%);background-size:250% 100%;background-clip:text;-webkit-background-clip:text;color:transparent;animation:christmasGold 7s ease-in-out infinite}
.spl-christmas .christmas-title span{display:inline-block;animation:christmasStar 4s ease-in-out infinite}
@keyframes christmasGold{0%,100%{background-position:0% 50%}50%{background-position:100% 50%}}
@keyframes christmasStar{0%,100%{opacity:.55;transform:scale(.9)}50%{opacity:1;transform:scale(1.08)}}
@media(prefers-reduced-motion:reduce){#splash.spl2.out{transition:opacity .2s!important;transform:none!important}.spl-christmas .christmas-title div,.spl-christmas .christmas-title span{animation:none!important}}
/* Japan */
.spl-japan .s2-word{display:flex;justify-content:center;align-items:center;gap:calc(var(--u) * 2.2)}
.spl-japan .s2-word span{font:600 clamp(34px,calc(var(--u) * 7.4),76px)/1 'PulseCormorant','Playfair Display',Georgia,serif;letter-spacing:.42em;margin-right:-.42em;color:#f7eee2;text-shadow:0 0 18px rgba(255,214,190,.35),0 2px 30px rgba(0,0,0,.6);display:flex}
.spl-japan .s2-word span i{font-style:normal;display:inline-block;opacity:0;transform:translateY(.25em);filter:blur(6px);animation:s2Up 1.1s cubic-bezier(.2,.8,.2,1) forwards;animation-delay:calc(2.15s + var(--k) * .09s)}
.spl-japan .s2-seal{width:clamp(30px,calc(var(--u) * 6.2),62px);aspect-ratio:1;border-radius:14%;display:grid;place-items:center;background:radial-gradient(circle at 35% 30%,#ff6a4d,#d8261c 60%,#a5140f);box-shadow:0 0 0 2px rgba(255,230,220,.12) inset,0 6px 22px -6px rgba(255,60,40,.7);transform:rotate(-6deg) scale(1.9);opacity:0;animation:s2Stamp .5s cubic-bezier(.3,1.6,.5,1) 2.75s forwards}
.spl-japan .s2-seal b{font:400 clamp(20px,calc(var(--u) * 4.4),44px)/1 'PulseYuji','PulseMincho',serif;color:#ffe9de;opacity:.94}
.spl-japan .s2-vert{position:absolute;writing-mode:vertical-rl;font:400 clamp(22px,calc(var(--u) * 4.6),46px)/1 'PulseYuji','PulseMincho',serif;letter-spacing:.32em;color:rgba(247,238,226,.9);text-shadow:0 0 16px rgba(255,190,170,.45);pointer-events:none}
.spl-japan .s2-vert i{font-style:normal;display:inline-block;opacity:0;filter:blur(5px);animation:s2Ink .9s ease forwards;animation-delay:calc(2.45s + var(--k) * .16s)}
.spl-japan .s2-tag{font:500 clamp(10px,calc(var(--u) * 1.5),13px)/1 'Montserrat','PulseYuji',sans-serif;letter-spacing:.6em;margin-right:-.6em;text-transform:uppercase;color:rgba(255,220,205,.55);opacity:0;animation:s2Fade 1s ease 3.05s forwards}
/* New Year */
.spl-newyear .s2-word span{display:inline-flex;font:900 clamp(42px,calc(var(--u) * 9),96px)/1 'Playfair Display',Georgia,serif;letter-spacing:.08em;margin-right:-.08em}
.spl-newyear .s2-word i{font-style:normal;display:inline-block;background:linear-gradient(100deg,#fff8e3 0%,#ffe08a 22%,#e9a93d 42%,#fff4cf 52%,#f2b84b 64%,#fff0bf 84%);background-size:300% 100%;-webkit-background-clip:text;background-clip:text;color:transparent;filter:drop-shadow(0 0 14px rgba(255,196,90,.45)) drop-shadow(0 4px 18px rgba(0,0,0,.5));opacity:0;transform:translateY(.3em) scale(.92);animation:s2Up 1s cubic-bezier(.2,.9,.25,1.15) forwards,s2Shine 3.2s linear infinite;animation-delay:calc(2.35s + var(--k) * .08s),calc(2.85s + var(--k) * .08s)}
.spl-newyear .s2-dm{display:inline-block;width:.5em;height:.5em;margin:0 1.1em .12em .4em;transform:rotate(45deg);background:linear-gradient(135deg,#fff6d8,#f1b648);box-shadow:0 0 10px rgba(255,200,110,.8);vertical-align:middle}
.spl-newyear .s2-dm:first-child{margin:0 .7em .12em 0}
.spl-newyear .s2-tag{margin-top:calc(var(--u) * 2.2);font:600 clamp(13px,calc(var(--u) * 2.1),20px)/1 'Montserrat',sans-serif;letter-spacing:.7em;margin-right:-.7em;color:#ffe7b0;text-shadow:0 0 14px rgba(255,200,110,.6);opacity:0;animation:s2Fade 1.1s ease 3s forwards}
/* Cosmos */
.spl-cosmos .s2-word span{display:inline-flex;font:700 clamp(38px,calc(var(--u) * 8.4),92px)/1 'Unbounded','Exo 2',sans-serif;letter-spacing:.3em;margin-right:-.3em;filter:drop-shadow(0 0 10px rgba(120,200,255,.6)) drop-shadow(0 0 32px rgba(190,90,255,.4))}
.spl-cosmos .s2-word i{font-style:normal;display:inline-block;background:linear-gradient(180deg,#fff 12%,#c9efff 42%,#7fa6ff 70%,#dd8cff 100%);-webkit-background-clip:text;background-clip:text;color:transparent;opacity:0;transform:scale(2.4);filter:blur(12px);animation:s2Up .95s cubic-bezier(.12,.9,.25,1) forwards;animation-delay:calc(2.2s + var(--k) * .07s)}
.spl-cosmos .s2-tag{margin-top:calc(var(--u) * 2.6);font:500 clamp(10px,calc(var(--u) * 1.6),14px)/1 'Jura','Exo 2',sans-serif;letter-spacing:.8em;margin-right:-.8em;text-transform:uppercase;color:rgba(170,225,255,.72);opacity:0;animation:s2Fade 1s ease 2.95s forwards}
/* Synthwave */
.spl-synthwave .s2-word span{display:inline-flex;font:900 clamp(46px,calc(var(--u) * 12),132px)/1 'Unbounded',sans-serif;letter-spacing:.05em;margin-right:-.05em;transform:skewX(-9deg);filter:drop-shadow(0 0 1px #fff) drop-shadow(0 5px 0 #2a0640) drop-shadow(0 0 24px rgba(255,60,200,.6));animation:s2Glitch .5s steps(1) 2.1s}
.spl-synthwave .s2-word i{font-style:normal;display:inline-block;background:linear-gradient(180deg,#f6feff 0%,#a8ecff 28%,#4f7dff 48%,#170434 50%,#3b0c5e 57%,#ff4fb8 80%,#ffe3f5 100%);-webkit-background-clip:text;background-clip:text;color:transparent;-webkit-text-stroke:1px rgba(255,255,255,.5);opacity:0;transform:translateY(.4em) scaleY(.15);filter:blur(5px);animation:s2Up .7s cubic-bezier(.2,1.3,.3,1) forwards;animation-delay:calc(2.1s + var(--k) * .05s)}
.spl-synthwave .s2-neon{display:block;margin:-.42em 0 0 2.2em;font:400 clamp(28px,calc(var(--u) * 6.2),66px)/1.2 'Pacifico',cursive;color:#ffe2f8;text-shadow:0 0 3px #fff,0 0 10px #ff3fd0,0 0 24px #ff3fd0,0 0 46px #b51aff;transform:rotate(-7deg);opacity:0;animation:s2Neon 1.2s linear 2.6s forwards}
@keyframes s2Neon{0%{opacity:0}6%{opacity:1}11%{opacity:.1}18%{opacity:.9}24%{opacity:.25}30%{opacity:1}100%{opacity:1}}
@keyframes s2Glitch{0%{transform:skewX(-9deg) translate(6px,0)}20%{transform:skewX(-9deg) translate(-8px,2px)}40%{transform:skewX(-9deg) translate(3px,-1px)}60%{transform:skewX(-9deg) translate(-2px,0)}80%,100%{transform:skewX(-9deg)}}
/* Ocean */
.spl-ocean .s2-word span{display:inline-flex;font:700 clamp(36px,calc(var(--u) * 7.8),84px)/1 'Comfortaa','Nunito',sans-serif;letter-spacing:.34em;margin-right:-.34em;color:#ebfdff;text-shadow:0 0 14px rgba(90,240,255,.8),0 0 42px rgba(60,170,255,.5),0 3px 20px rgba(0,20,40,.7)}
.spl-ocean .s2-word i{font-style:normal;display:inline-block;opacity:0;transform:translateY(.7em);filter:blur(8px);animation:s2Up 1.4s cubic-bezier(.2,.8,.2,1) forwards;animation-delay:calc(2.25s + var(--k) * .1s)}
.spl-ocean .s2-tag{margin-top:calc(var(--u) * 2.4);font:700 clamp(10px,calc(var(--u) * 1.6),14px)/1 'Comfortaa',sans-serif;letter-spacing:.7em;margin-right:-.7em;text-transform:uppercase;color:rgba(150,240,255,.62);opacity:0;animation:s2Fade 1.2s ease 3s forwards}
/* Aurora */
.spl-crimson .s2-word span{display:inline-flex;font:700 clamp(38px,calc(var(--u) * 8.2),90px)/1 'Playfair Display',serif;letter-spacing:.42em;margin-right:-.42em;filter:drop-shadow(0 0 14px rgba(255,40,70,.7)) drop-shadow(0 0 40px rgba(255,20,50,.45))}
.spl-crimson .s2-word i{font-style:normal;display:inline-block;background:linear-gradient(180deg,#fff 10%,#ffd0c8 40%,#ff5a64 72%,#c8102e 100%);-webkit-background-clip:text;background-clip:text;color:transparent;opacity:0;transform:scale(1.6);filter:blur(10px);animation:s2Up 1.1s cubic-bezier(.16,.9,.2,1) forwards;animation-delay:calc(2.2s + var(--k) * .08s)}
.spl-crimson .s2-tag{margin-top:calc(var(--u) * 2.6);font:500 clamp(10px,calc(var(--u) * 1.55),14px)/1 'Jura','Exo 2',sans-serif;letter-spacing:.7em;margin-right:-.7em;text-transform:uppercase;color:rgba(255,170,170,.72);opacity:0;animation:s2Fade 1.1s ease 2.9s forwards}
.spl-aurora .s2-word span{display:inline-flex;font:400 clamp(36px,calc(var(--u) * 7.8),86px)/1 'Montserrat',sans-serif;letter-spacing:.55em;margin-right:-.55em;color:#f2fff9;text-shadow:0 0 16px rgba(120,255,190,.75),0 0 46px rgba(140,110,255,.5),0 2px 20px rgba(0,10,20,.6)}
.spl-aurora .s2-word i{font-style:normal;display:inline-block;opacity:0;transform:translateY(-.35em);filter:blur(9px);animation:s2Up 1.3s cubic-bezier(.2,.8,.2,1) forwards;animation-delay:calc(2.25s + var(--k) * .11s)}
.spl-aurora .s2-tag{margin-top:calc(var(--u) * 2.6);font:500 clamp(10px,calc(var(--u) * 1.5),13px)/1 'Montserrat',sans-serif;letter-spacing:.75em;margin-right:-.75em;text-transform:uppercase;color:rgba(170,255,215,.6);opacity:0;animation:s2Fade 1.2s ease 3s forwards}
@keyframes s2Up{to{opacity:1;transform:none;filter:none}}
@keyframes s2Ink{to{opacity:1;filter:none}}
@keyframes s2Fade{to{opacity:1}}
@keyframes s2Stamp{0%{opacity:0;transform:rotate(-6deg) scale(1.9)}60%{opacity:1}100%{opacity:1;transform:rotate(-6deg) scale(1)}}
@keyframes s2Shine{from{background-position:100% 0}to{background-position:-200% 0}}
@media (prefers-reduced-motion:reduce){#splash.spl2 *{animation-duration:.01s!important;animation-delay:0s!important}}`;

  // ---------- helpers ----------
  const cl = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
  const ease = t => 1 - Math.pow(1 - cl(t), 3), easeIO = t => (t = cl(t), t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);
  const back = t => { t = cl(t); const c = 1.9; return 1 + (c + 1) * Math.pow(t - 1, 3) + c * Math.pow(t - 1, 2); };
  const rng = seed => () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const sprite = (r, f) => { const c = document.createElement('canvas'); c.width = c.height = Math.ceil(r * 2); const g = c.getContext('2d'); f(g, r); return c; };
  const glow = (rgb, r = 32) => sprite(r, (g, R) => { const q = g.createRadialGradient(R, R, 0, R, R, R); q.addColorStop(0, `rgba(255,255,255,1)`); q.addColorStop(.18, `rgba(${rgb},.95)`); q.addColorStop(.45, `rgba(${rgb},.28)`); q.addColorStop(1, `rgba(${rgb},0)`); g.fillStyle = q; g.fillRect(0, 0, R * 2, R * 2); });

  /* =================== ЯПОНИЯ: ночная сакура, луна, Фудзи, тории, энсо =================== */
  // Approved Serein monogram, same geometry and cutout as the SVG master.
  const sereinPath = new Path2D('M179 65 C155 43 107 41 81 59 C56 76 58 98 86 112 L147 141 C178 156 181 179 156 195 C129 212 88 204 64 183');
  const sereinLength = 412.503; // SVG master measured path length; deterministic stroke reveal.
  function drawSerein(g,x,y,size,q,color,fade=1){
    q=cl(q);if(q<=0||fade<=0)return;
    g.save();g.globalCompositeOperation='source-over';g.globalAlpha*=Math.min(1,q*4)*fade;
    g.translate(x-size/2,y-size/2);g.scale(size/256,size/256);
    const cut=new Path2D();cut.rect(0,0,256,256);cut.moveTo(127,104);cut.lineTo(140,110);cut.lineTo(111,163);cut.lineTo(98,157);cut.closePath();g.clip(cut,'evenodd');
    g.strokeStyle=color;g.lineWidth=28;g.lineCap='round';g.lineJoin='round';g.setLineDash([sereinLength,sereinLength]);g.lineDashOffset=sereinLength*(1-q);g.stroke(sereinPath);g.restore();
  }
  function japan(ctx) {
    const { g, lite, el } = ctx, R = rng(7);
    el.insertAdjacentHTML('beforeend', `<div class="s2-txt s2-word" id="s2w"><span>${'Serein'.split('').map((c, k) => `<i style="--k:${k}">${c}</i>`).join('')}</span><div class="s2-seal"><b>音</b></div></div><div class="s2-vert" id="s2v">${'セレイン'.split('').map((c, k) => `<i style="--k:${k}">${c}</i>`).join('')}</div><div class="s2-txt s2-tag" id="s2t">夜桜 · sakura night</div>`);
    const flower = [14, 22, 32].map(r => sprite(r, (c, R0) => {
      c.translate(R0, R0);
      for (let i = 0; i < 5; i++) {
        c.save(); c.rotate(i / 5 * Math.PI * 2);
        const q = c.createLinearGradient(0, 0, 0, -R0); q.addColorStop(0, '#fff3f7'); q.addColorStop(.55, '#ffc2d8'); q.addColorStop(1, '#ff8db6');
        c.fillStyle = q; c.beginPath(); c.moveTo(0, 0);
        c.bezierCurveTo(R0 * .62, -R0 * .28, R0 * .5, -R0 * .92, R0 * .14, -R0 * .96); c.lineTo(0, -R0 * .82); c.lineTo(-R0 * .14, -R0 * .96);
        c.bezierCurveTo(-R0 * .5, -R0 * .92, -R0 * .62, -R0 * .28, 0, 0); c.fill(); c.restore();
      }
      const q = c.createRadialGradient(0, 0, 0, 0, 0, R0 * .35); q.addColorStop(0, '#ff4f87'); q.addColorStop(1, 'rgba(255,79,135,0)'); c.fillStyle = q; c.beginPath(); c.arc(0, 0, R0 * .35, 0, 7); c.fill();
      c.fillStyle = '#ffe28a'; for (let i = 0; i < 7; i++) { const a = i / 7 * 6.283; c.beginPath(); c.arc(Math.cos(a) * R0 * .2, Math.sin(a) * R0 * .2, R0 * .045, 0, 7); c.fill(); }
    }));
    const petal = sprite(12, (c, R0) => { c.translate(R0, R0); const q = c.createLinearGradient(-R0, 0, R0, 0); q.addColorStop(0, '#ffd9e7'); q.addColorStop(1, '#ff8fb8'); c.fillStyle = q; c.beginPath(); c.moveTo(0, -R0 * .9); c.bezierCurveTo(R0 * .9, -R0 * .5, R0 * .7, R0 * .7, 0, R0 * .9); c.bezierCurveTo(-R0 * .7, R0 * .7, -R0 * .9, -R0 * .5, 0, -R0 * .9); c.fill(); });
    const lamp = glow('255,170,90', 40), firefly = glow('255,226,150', 14);
    let W, H, S, P, L = {};
    // sakura branch: grows from the top-left corner
    let br = [], bl = [];
    function grow() {
      br = []; bl = []; const r = rng(11);
      const sc = S / 900, maxX = W * (P ? .7 : .33), maxY = H * (P ? .24 : .4);
      const go = (x, y, a, len, w, d, t0) => {
        const x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len, cx = (x + x2) / 2 + Math.cos(a + 1.57) * len * (r() - .5) * .3, cy = (y + y2) / 2 + Math.sin(a + 1.57) * len * (r() - .5) * .3;
        const dur = .3 + len / (900 * sc) * 1.1; br.push({ x, y, cx, cy, x2, y2, w, t0, dur });
        if (d >= 1) { const n = d >= 3 ? 2 + (r() * 2 | 0) : 1 + (r() * 2 | 0);
          for (let i = 0; i < n; i++) { const u = i === n - 1 && d >= 3 ? 1 : .3 + r() * .7; bl.push({ x: x + (x2 - x) * u + (r() - .5) * 14 * sc, y: y + (y2 - y) * u + (r() - .5) * 14 * sc, s: (.5 + r() * .6) * sc * (d >= 3 ? 1.1 : .95), a: r() * 6.28, t0: t0 + dur * u + .05 + r() * .25, k: r() * 3 | 0 }); } }
        if (d >= 4 || len < 30 * sc || x2 > maxX || y2 > maxY) return;
        const k = d < 1 ? 3 : d < 3 ? 2 : 1 + (r() < .5);
        for (let i = 0; i < k; i++) { const sp = k === 1 ? (r() - .5) * .5 : (i / (k - 1) - .5) * (k === 3 ? 1.3 : .9); go(x2, y2, a + sp + (r() - .5) * .25 - (y2 > maxY * .7 ? .25 : 0), len * (.6 + r() * .18), w * .62, d + 1, t0 + dur * .8); }
      };
      const sx = -24 * sc, sy = H * (P ? .02 : .05);
      go(sx, sy, P ? .32 : .22, (P ? 230 : 260) * sc, 20 * sc, 0, .25);
    }
    function resize(w, h) {
      W = w; H = h; S = Math.min(W, H); P = H > W * 1.15;
      L.hy = H * (P ? .76 : .7);
      L.mx = W * (P ? .7 : .73); L.my = H * (P ? .2 : .25); L.mr = S * (P ? .17 : .15);
      L.ex = W / 2; L.ey = H * (P ? .43 : .42); L.er = Math.max(70, S * (P ? .22 : .19));
      L.fx = W * (P ? .26 : .3); L.fh = S * (P ? .3 : .36); L.fw = Math.max(W, H) * (P ? .55 : .46);
      L.tx = W * (P ? .84 : .83); L.th = S * (P ? .2 : .19);
      grow();
      const wd = $('#s2w'), tg = $('#s2t'), vt = $('#s2v');
      if (wd) wd.style.top = (L.ey + L.er + S * .07) + 'px';
      if (tg) tg.style.top = (L.ey + L.er + S * .07 + Math.min(76, S * .074) + S * .045) + 'px';
      if (vt) { vt.style.left = (L.ex + L.er * 1.28) + 'px'; vt.style.top = (L.ey - L.er * .55) + 'px'; }
    }
    const $ = s => el.querySelector(s);
    const ridge = (x, k) => Math.sin(x * .0042 * k + k) * .5 + Math.sin(x * .011 * k + 2 * k) * .25 + Math.sin(x * .027 + k * 5) * .1;
    function sky(t) {
      const q = g.createLinearGradient(0, 0, 0, L.hy);
      q.addColorStop(0, '#070818'); q.addColorStop(.45, '#1a1238'); q.addColorStop(.8, '#4a1f4c'); q.addColorStop(1, '#a8476a');
      g.fillStyle = q; g.fillRect(0, 0, W, L.hy + 1);
      // stars
      const r = rng(3);
      for (let i = 0; i < (lite ? 70 : 140); i++) { const x = r() * W, y = r() * L.hy * .75, a = (.25 + .75 * Math.abs(Math.sin(t * (1 + r() * 2) + i))) * (1 - y / L.hy) * cl(t * 1.5); g.fillStyle = `rgba(255,240,230,${a * .8})`; g.fillRect(x, y, 1.4, 1.4); }
      // moon
      const mo = ease(t / 1.4), my = L.my + (1 - mo) * S * .05;
      let q2 = g.createRadialGradient(L.mx, my, L.mr * .6, L.mx, my, L.mr * 4.2);
      q2.addColorStop(0, `rgba(255,214,190,${.32 * mo})`); q2.addColorStop(.35, `rgba(255,140,160,${.12 * mo})`); q2.addColorStop(1, 'rgba(255,140,160,0)');
      g.fillStyle = q2; g.fillRect(0, 0, W, L.hy);
      q2 = g.createRadialGradient(L.mx - L.mr * .3, my - L.mr * .3, L.mr * .1, L.mx, my, L.mr);
      q2.addColorStop(0, `rgba(255,251,240,${mo})`); q2.addColorStop(.7, `rgba(255,232,208,${mo})`); q2.addColorStop(1, `rgba(255,205,180,${mo})`);
      g.fillStyle = q2; g.beginPath(); g.arc(L.mx, my, L.mr, 0, 7); g.fill();
      g.save(); g.beginPath(); g.arc(L.mx, my, L.mr, 0, 7); g.clip(); const r2 = rng(5);
      for (let i = 0; i < 16; i++) { const a = r2() * 6.28, d = Math.sqrt(r2()) * L.mr * .85, rr = L.mr * (.03 + r2() * .09), x = L.mx + Math.cos(a) * d, y = my + Math.sin(a) * d; const q = g.createRadialGradient(x, y, 0, x, y, rr); q.addColorStop(0, `rgba(205,160,150,${.13 * mo})`); q.addColorStop(1, 'rgba(205,160,150,0)'); g.fillStyle = q; g.fillRect(x - rr, y - rr, rr * 2, rr * 2); }
      g.restore();
      // thin clouds sliding across the moon
      for (let i = 0; i < 3; i++) { const cy = my - L.mr * .25 + i * L.mr * .5, cx = L.mx - L.mr * 2.2 + ((t * (16 + i * 7) + i * L.mr * 1.4) % (L.mr * 4.4)), w = L.mr * (1.3 + i * .3), h = L.mr * (.09 + i * .03);
        g.save(); g.translate(cx, cy); g.scale(1, h / w); const q3 = g.createRadialGradient(0, 0, 0, 0, 0, w); q3.addColorStop(0, `rgba(58,30,74,${.6 * mo})`); q3.addColorStop(.6, `rgba(58,30,74,${.3 * mo})`); q3.addColorStop(1, 'rgba(58,30,74,0)'); g.fillStyle = q3; g.beginPath(); g.arc(0, 0, w, 0, 7); g.fill(); g.restore(); }
      return my;
    }
    function land(t) {
      // far ridges
      for (const [k, col, h, a] of [[1.3, '#3a1f4d', .1, .9], [2.1, '#2a1740', .06, 1]]) {
        g.fillStyle = col; g.globalAlpha = a; g.beginPath(); g.moveTo(0, L.hy);
        for (let x = 0; x <= W; x += 8) g.lineTo(x, L.hy - S * h * (1 + ridge(x, k)) * .6);
        g.lineTo(W, L.hy); g.fill(); g.globalAlpha = 1;
      }
      // Fuji
      const { fx, fh, fw, hy } = L, top = hy - fh, pw = fw * .07;
      const q = g.createLinearGradient(0, top, 0, hy); q.addColorStop(0, '#3b2a5c'); q.addColorStop(1, '#170f2b');
      g.fillStyle = q; g.beginPath(); g.moveTo(fx - fw, hy);
      g.quadraticCurveTo(fx - fw * .35, hy - fh * .2, fx - pw, top); g.lineTo(fx + pw, top + fh * .01); g.quadraticCurveTo(fx + fw * .35, hy - fh * .2, fx + fw, hy); g.fill();
      // snow cap with a jagged edge, lit by the moon
      const sq = g.createLinearGradient(fx - fw * .3, 0, fx + fw * .3, 0); sq.addColorStop(0, 'rgba(206,196,236,.82)'); sq.addColorStop(1, 'rgba(255,236,236,.95)');
      g.fillStyle = sq; g.beginPath(); g.moveTo(fx - pw, top);
      const sl = .3, yb = top + fh * sl, xl = fx - pw - (fw * .42) * sl * 1.05, xr = fx + pw + (fw * .42) * sl * 1.05;
      g.lineTo(xl, yb); const n = 9;
      for (let i = 1; i <= n; i++) { const x = xl + (xr - xl) * i / n; g.lineTo(x - (xr - xl) / n / 2, yb - fh * (.05 + (i % 3) * .035)); g.lineTo(x, yb + (i % 2 ? fh * .03 : -fh * .01)); }
      g.lineTo(fx + pw, top + fh * .01); g.closePath(); g.fill();
      // mist bands drifting
      for (let i = 0; i < 4; i++) {
        const y = hy - fh * (.08 + i * .1), x = ((t * (10 + i * 7) + i * W * .37) % (W * 1.6)) - W * .3, w = W * .45, h = fh * .12;
        g.save(); g.translate(x, y); g.scale(1, h / w); const m = g.createRadialGradient(0, 0, 0, 0, 0, w); m.addColorStop(0, `rgba(255,190,210,${.13 - i * .02})`); m.addColorStop(1, 'rgba(255,190,210,0)'); g.fillStyle = m; g.beginPath(); g.arc(0, 0, w, 0, 7); g.fill(); g.restore();
      }
      // near shore line
      g.fillStyle = '#120a1f'; g.beginPath(); g.moveTo(0, hy + 2);
      for (let x = 0; x <= W; x += 10) g.lineTo(x, hy - S * .012 * (1 + ridge(x, 3.3)));
      g.lineTo(W, hy + 2); g.fill();
    }
    function torii(x, base, h, alpha, flip) {
      g.save(); g.translate(x, base); if (flip) g.scale(1, -1); g.globalAlpha = alpha;
      const w = h * .95, pw = h * .075, red = flip ? '#5c1822' : '#c8302c', dark = flip ? '#2a0b14' : '#7a1418';
      g.fillStyle = red;
      g.fillRect(-w * .36 - pw / 2, -h, pw, h); g.fillRect(w * .36 - pw / 2, -h, pw, h); // pillars
      g.fillRect(-w * .45, -h * .74, w * .9, h * .06); // nuki
      g.fillRect(-pw * .35, -h * .9, pw * .7, h * .17); // gakuzuka
      g.beginPath(); g.moveTo(-w * .62, -h * .97); g.quadraticCurveTo(0, -h * .87, w * .62, -h * .97); g.lineTo(w * .58, -h * .89); g.quadraticCurveTo(0, -h * .8, -w * .58, -h * .89); g.fill(); // kasagi
      g.fillStyle = dark; g.beginPath(); g.moveTo(-w * .64, -h * 1.02); g.quadraticCurveTo(0, -h * .91, w * .64, -h * 1.02); g.lineTo(w * .62, -h * .97); g.quadraticCurveTo(0, -h * .87, -w * .62, -h * .97); g.fill();
      if (!flip) { g.globalCompositeOperation = 'lighter'; g.fillStyle = 'rgba(255,170,150,.22)'; g.fillRect(w * .36 + pw * .1, -h, pw * .3, h); g.globalCompositeOperation = 'source-over'; }
      g.restore();
    }
    function water(t, my) {
      const { hy } = L;
      const q = g.createLinearGradient(0, hy, 0, H); q.addColorStop(0, '#5a2648'); q.addColorStop(.25, '#24123a'); q.addColorStop(1, '#07060f');
      g.fillStyle = q; g.fillRect(0, hy, W, H - hy);
      // reflection of Fuji
      g.save(); g.globalAlpha = .28; g.translate(0, hy * 2); g.scale(1, -1); g.beginPath(); g.rect(0, 0, W, hy); g.clip();
      const { fx, fh, fw } = L, top = hy - fh, pw = fw * .07; g.fillStyle = '#4a3366'; g.beginPath(); g.moveTo(fx - fw, hy); g.quadraticCurveTo(fx - fw * .35, hy - fh * .2, fx - pw, top); g.lineTo(fx + pw, top); g.quadraticCurveTo(fx + fw * .35, hy - fh * .2, fx + fw, hy); g.fill(); g.restore();
      torii(L.tx, hy + L.th * .06, L.th, .45, true);
      // the moon path on the water
      g.globalCompositeOperation = 'lighter';
      const mo = ease(t / 1.4);
      for (let y = hy + 2; y < H; y += 3) {
        const d = (y - hy) / (H - hy), w = L.mr * (.35 + d * 1.6) * (.6 + .4 * Math.sin(y * .37 + t * 2.1) * Math.sin(y * .11 - t * 1.3));
        const a = (1 - d) * .55 * mo * (.5 + .5 * Math.sin(y * .9 - t * 4));
        const x = L.mx + Math.sin(y * .05 + t * 1.5) * 6;
        g.fillStyle = `rgba(255,214,190,${a})`; g.fillRect(x - w / 2, y, w, 1.6);
      }
      // ripple lines
      for (let i = 0; i < (lite ? 26 : 50); i++) { const r = rng(100 + i), y = hy + 4 + r() * (H - hy), x = ((r() * W + t * (8 + r() * 14)) % (W + 200)) - 100, w = 20 + r() * 90 * (y - hy) / (H - hy); g.fillStyle = `rgba(255,170,200,${.05 + .06 * r()})`; g.fillRect(x, y, w, 1); }
      g.globalCompositeOperation = 'source-over';
    }
    function lanterns(t) {
      const n = P ? 4 : 6;
      for (let i = 0; i < n; i++) {
        const r = rng(40 + i), a = cl((t - .6 - i * .18) / 1.2); if (a <= 0) continue;
        const d = .25 + r() * .7, x = ((r() * W * 1.1 + t * (6 + d * 10)) % (W * 1.1)) - W * .05, y = L.hy + (H - L.hy) * d * .85 + Math.sin(t * 1.6 + i) * 2, s = S * (.009 + d * .014);
        g.globalCompositeOperation = 'lighter'; g.globalAlpha = a * .9;
        g.drawImage(lamp, x - s * 4, y - s * 4.5, s * 8, s * 8);
        g.globalAlpha = a * .35; g.drawImage(lamp, x - s * 2, y + s * .2, s * 4, s * 10); // reflection
        g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
        const lq = g.createLinearGradient(x - s * .5, 0, x + s * .5, 0); lq.addColorStop(0, `rgba(255,150,80,${a})`); lq.addColorStop(.5, `rgba(255,236,190,${a})`); lq.addColorStop(1, `rgba(255,150,80,${a})`);
        g.fillStyle = lq; g.beginPath(); g.ellipse(x, y - s * .55, s * .48, s * .62, 0, 0, 7); g.fill();
        g.fillStyle = `rgba(60,20,24,${a})`; g.fillRect(x - s * .32, y - s * 1.22, s * .64, s * .14); g.fillRect(x - s * .5, y + s * .02, s, s * .16);
      }
    }
    function branch(t, ex) {
      g.save(); if (ex) { g.translate(-ex * ex * W * .25, -ex * ex * H * .1); }
      g.lineCap = 'round';
      for (const b of br) {
        const p = ease((t - b.t0) / b.dur); if (p <= 0) continue;
        // partial quadratic bezier up to p (de Casteljau)
        const ax = b.x + (b.cx - b.x) * p, ay = b.y + (b.cy - b.y) * p, bx = b.cx + (b.x2 - b.cx) * p, by = b.cy + (b.y2 - b.cy) * p, ex2 = ax + (bx - ax) * p, ey2 = ay + (by - ay) * p;
        g.strokeStyle = '#1a0c16'; g.lineWidth = b.w; g.beginPath(); g.moveTo(b.x, b.y); g.quadraticCurveTo(ax, ay, ex2, ey2); g.stroke();
        g.strokeStyle = 'rgba(150,80,110,.35)'; g.lineWidth = Math.max(1, b.w * .22); g.beginPath(); g.moveTo(b.x + b.w * .2, b.y - b.w * .3); g.quadraticCurveTo(ax + b.w * .2, ay - b.w * .3, ex2 + b.w * .2, ey2 - b.w * .3); g.stroke();
      }
      for (const f of bl) {
        const p = back((t - f.t0) / .55); if (p <= 0) continue;
        const sp = flower[f.k], s = sp.width * f.s * p * .9, sway = Math.sin(t * 1.3 + f.a * 3) * .08;
        g.save(); g.translate(f.x, f.y); g.rotate(f.a + sway + (1 - p) * 1.2); g.globalAlpha = cl(p * 1.5) * (ex ? 1 - ex * .8 : 1); g.drawImage(sp, -s / 2, -s / 2, s, s); g.restore();
      }
      g.restore();
    }
    function petals(t, ex) {
      const n = lite ? 34 : 70;
      for (let i = 0; i < n; i++) {
        const r = rng(500 + i), st = .3 + r() * 1.8; if (t < st) continue;
        const d = .4 + r() * .9, tt = t - st, v = (24 + r() * 46) * d * S / 700, wind = (18 + r() * 30) * d * S / 700;
        let x = (r() * W * 1.2 - W * .15) + wind * tt + Math.sin(tt * (1 + r()) + i) * 30 * d, y = ((r() * H * .5 - H * .1) + v * tt) % (H + 40) - 20;
        if (ex) { x += ex * ex * W * 1.4 * d; y -= ex * ex * H * .35 * d; }
        const s = (8 + r() * 10) * d * S / 700, rot = tt * (1 + r() * 2) + i, fl = Math.cos(tt * (2 + r() * 3) + i);
        g.save(); g.translate(x, y); g.rotate(rot); g.scale(fl, 1); g.globalAlpha = cl(tt * 2) * (.55 + .45 * d) * (ex ? Math.max(0, 1 - ex * .9) : 1); g.drawImage(petal, -s, -s, s * 2, s * 2); g.restore();
      }
    }
    function fireflies(t) {
      g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < (lite ? 10 : 22); i++) { const r = rng(900 + i), x = r() * W + Math.sin(t * .7 + i) * 26, y = L.hy - r() * S * .35 + Math.cos(t * .9 + i * 2) * 14, a = cl(t - 1 - r()) * (.3 + .7 * Math.abs(Math.sin(t * (1.5 + r()) + i))), s = 6 + r() * 8; g.globalAlpha = a; g.drawImage(firefly, x - s, y - s, s * 2, s * 2); }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    }
    // ensō: one breath of the brush, painted with bristles that run dry at the end
    const ECG = [[8, 34], [18, 34], [23, 19], [32, 49], [38, 28], [42, 34], [56, 34]];
    function enso(t, ex) {
      const p = easeIO((t - .95) / 1.25); if (p <= 0) return;
      const { ex: cx, ey: cy, er: E } = L, a0 = -2.1, sweep = Math.PI * 1.84, N = lite ? 160 : 260, m = Math.max(2, Math.floor(N * p)), sm = m / N;
      const pt = s => { const a = a0 + sweep * s, rr = E * (1 + .03 * Math.sin(a * 3 + 1) + .015 * Math.sin(a * 7)); return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * .97, a]; };
      const wid = s => E * .085 * (s < .05 ? .82 + s / .05 * .18 : 1) * (1 - .38 * s) * (1 + .12 * Math.sin(s * 23) * Math.sin(s * 7));
      const fade = ex ? Math.max(0, 1 - ex * 1.3) : 1, SOLID = .8, r = rng(77);
      g.save(); g.lineCap = 'round'; g.lineJoin = 'round';
      // solid body of the stroke: a tapered ribbon
      const ms = Math.min(m, Math.floor(N * SOLID)), Lp = [], Rp = [];
      for (let i = 0; i <= ms; i++) { const s = i / N, [x, y, a] = pt(s), w = wid(s), nx = Math.cos(a), ny = Math.sin(a), j = 1 + (r() - .5) * .08; Lp.push([x + nx * w * j, y + ny * w * j]); Rp.push([x - nx * w * (2 - j), y - ny * w * (2 - j)]); }
      const ink = g.createRadialGradient(cx - E * .4, cy - E * .5, E * .2, cx, cy, E * 1.3); ink.addColorStop(0, `rgba(255,250,242,${.96 * fade})`); ink.addColorStop(1, `rgba(240,222,206,${.93 * fade})`);
      g.fillStyle = ink; g.shadowColor = `rgba(255,170,140,${.45 * fade})`; g.shadowBlur = E * .14;
      g.beginPath(); Lp.forEach(([x, y], i) => i ? g.lineTo(x, y) : g.moveTo(x, y)); for (let i = Rp.length - 1; i >= 0; i--) g.lineTo(Rp[i][0], Rp[i][1]);
      { const [x, y, a] = pt(0); g.arc(x, y, wid(0), a + Math.PI, a + Math.PI * 2, true); } g.closePath(); g.fill(); g.shadowBlur = 0;
      // bristle texture over the whole stroke + the dry tail
      const K = lite ? 9 : 14;
      for (let k = 0; k < K; k++) {
        const o = (k + .5) / K * 2 - 1, dry = .84 + r() * .16 - Math.abs(o) * .08, g1 = SOLID + .02 + r() * .1, g2 = r() < .5 ? g1 + .015 + r() * .04 : g1, lw = E * .085 * 2 / K;
        g.strokeStyle = `rgba(190,160,150,${.13 * fade})`; g.lineWidth = lw * .5; g.beginPath(); let on = false;
        const b0 = r() * .5;
        for (let i = 0; i <= ms; i += 2) { const s = i / N; if (s > b0 && s < b0 + .04) { on = false; continue; } const [x, y, a] = pt(s), w = wid(s) * .85; const X = x + Math.cos(a) * o * w, Y = y + Math.sin(a) * o * w; on ? g.lineTo(X, Y) : (g.moveTo(X, Y), on = true); }
        g.stroke();
        if (m > N * (SOLID - .04)) {
          g.strokeStyle = `rgba(250,240,228,${(.72 + r() * .24) * fade})`; g.lineWidth = lw * (.9 + r() * .5); g.beginPath(); on = false;
          for (let i = Math.floor(N * (SOLID - .04)); i <= m; i++) { const s = i / N; if (s > dry) break; if (s > g1 && s < g2) { on = false; continue; } const [x, y, a] = pt(s), w = wid(s) * (1 - (s - SOLID) * .6); const X = x + Math.cos(a) * o * w, Y = y + Math.sin(a) * o * w; on ? g.lineTo(X, Y) : (g.moveTo(X, Y), on = true); }
          g.stroke();
        }
      }
      // the brush tip at the head of the stroke
      if (p < 1 && sm < SOLID) { const [x, y] = pt(sm); g.fillStyle = `rgba(255,248,240,${.95 * fade})`; g.beginPath(); g.arc(x, y, wid(sm) * 1.02, 0, 7); g.fill(); }
      // The monogram is written after the enso, rather than popping in.
      const q = easeIO((t - 1.95) / .75);
      if (q > 0) {
        drawSerein(g,cx,cy,E*2.2,q,'#f4f3f0',fade);
      }
      g.restore();
    }
    function draw(t, ex) {
      g.clearRect(0, 0, W, H);
      const my = sky(t); land(t); water(t, my); torii(L.tx, L.hy + L.th * .06, L.th, 1, false); lanterns(t); fireflies(t);
      // soft vignette + a dark veil behind the ensō so the ink reads clearly
      let v = g.createRadialGradient(L.ex, L.ey, L.er * .2, L.ex, L.ey, L.er * 2.2); v.addColorStop(0, 'rgba(8,4,16,.38)'); v.addColorStop(1, 'rgba(8,4,16,0)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
      v = g.createRadialGradient(W / 2, H / 2, S * .4, W / 2, H / 2, Math.max(W, H) * .8); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
      enso(t, ex); branch(t, ex); petals(t, ex);
      const fi = 1 - ease(t / .7); if (fi > 0) { g.fillStyle = `rgba(5,6,15,${fi})`; g.fillRect(0, 0, W, H); }
    }

    // exit: a gust of wind — the ensō opens like a brush ring and the petal storm flies out over the app
    const STORM = Array.from({ length: lite ? 90 : 180 }, (_, i) => { const r = rng(900 + i); return { a: r() * 6.283, d: r() * .35, v: .5 + r() * .9, s: .5 + r() * .9, sp: (r() - .5) * 9, fl: 2 + r() * 5, w: r() }; });
    function exit(t, ex) {
      const cx = L.ex, cy = L.ey, D = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) * 1.12;
      const fl = cl(ex * 7) * (1 - cl((ex - .05) / .55));
      if (fl > 0) { g.save(); g.globalCompositeOperation = 'lighter'; const q = g.createRadialGradient(cx, cy, 0, cx, cy, L.er * 2.6); q.addColorStop(0, `rgba(255,214,228,${.55 * fl})`); q.addColorStop(.4, `rgba(255,150,190,${.22 * fl})`); q.addColorStop(1, 'rgba(255,150,190,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H); g.restore(); }
      // the hole opens from the ensō itself: first to its inner edge, then out past the corners
      const R0 = L.er * .8, p = easeIO((ex - .14) / 1.25), R = R0 * ease(cl((ex - .03) / .3)) + p * (D - R0);
      const ring = (k, wob) => { g.beginPath(); for (let i = 0; i <= 120; i++) { const a = i / 120 * 6.283, rr = R * k * (1 + wob * (Math.sin(a * 3 + ex * 2) * .022 + Math.sin(a * 7 - ex * 4) * .014 + Math.sin(a * 17 + 1) * .007)); i ? g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : g.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.closePath(); };
      if (R > 1) {
        g.save(); g.globalCompositeOperation = 'destination-out';
        ring(.9, 1); g.fillStyle = '#000'; g.fill();
        const q = g.createRadialGradient(cx, cy, R * .82, cx, cy, R * 1.02); q.addColorStop(0, 'rgba(0,0,0,1)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.beginPath(); g.arc(cx, cy, R * 1.03, 0, 6.283); g.fill();
        g.restore();
        // the brush rim: pink ink with a warm golden edge, thinning out as it travels
        const k = 1 - p; g.save(); g.globalCompositeOperation = 'lighter'; g.lineJoin = 'round';
        ring(.9, 1); g.strokeStyle = `rgba(255,120,170,${.5 * k})`; g.lineWidth = S * .05 * k + 2; g.stroke();
        ring(.92, 1); g.strokeStyle = `rgba(255,226,196,${.55 * k})`; g.lineWidth = S * .012 * k + 1; g.stroke();
        g.restore();
      }
      // the petal storm: born at the centre, spirals outwards over the app, then the wind carries it away
      for (const f of STORM) {
        const u = ex - .05 - f.d; if (u <= 0) continue;
        const r = (1 - Math.exp(-u * 1.6 * f.v)) * D * (.35 + f.v * .4) + L.er * .6, a = f.a + u * .9 * (f.w - .5) + u * .5;
        const x = cx + Math.cos(a) * r + u * u * W * .16, y = cy + Math.sin(a) * r * .8 + u * u * H * .05 + Math.sin(u * f.fl + f.a) * S * .02;
        const al = cl(u * 5) * (1 - cl((u - 1.05) / .65)); if (al <= 0) continue;
        const sz = S * .016 * f.s * (1 + u * .6);
        g.save(); g.translate(x, y); g.rotate(f.a + u * f.sp); g.scale(Math.cos(u * f.fl), 1); g.globalAlpha = al * (.65 + .35 * f.w); g.drawImage(petal, -sz, -sz, sz * 2, sz * 2); g.restore();
      }
      g.globalAlpha = 1;
    }
    return { resize, draw, exit, len: 2.2 };
  }

  /* =================== НОВЫЙ ГОД: полночь — золотые часы, бой курантов, салют, зимний лес =================== */
  function newyear(ctx) {
    const { g, lite, el } = ctx;
    const now = new Date(), year = now.getMonth() >= 9 ? now.getFullYear() + 1 : now.getFullYear();
    el.insertAdjacentHTML('beforeend', `<div class="s2-txt" id="s2w"><div class="s2-word"><span>${'Serein'.split('').map((c, k) => `<i style="--k:${k}">${c}</i>`).join('')}</span></div><div class="s2-tag"><i class="s2-dm"></i>${year}<i class="s2-dm"></i></div></div>`);
    const $ = s => el.querySelector(s);
    const SPR = { gold: glow('255,200,110'), champ: glow('255,236,196'), rose: glow('255,120,150'), ice: glow('150,200,255'), white: glow('240,244,255') };
    // soft out-of-focus lights (bokeh) — a lens disc with a slightly brighter rim
    const bok = c => sprite(48, (q, R0) => { const r = q.createRadialGradient(R0, R0, 0, R0, R0, R0); r.addColorStop(0, `rgba(${c},.55)`); r.addColorStop(.82, `rgba(${c},.75)`); r.addColorStop(.9, `rgba(${c},.95)`); r.addColorStop(1, `rgba(${c},0)`); q.fillStyle = r; q.beginPath(); q.arc(R0, R0, R0, 0, 7); q.fill(); });
    const BOK = [bok('255,196,110'), bok('255,140,120'), bok('255,226,170'), bok('140,170,255')];
    const flake = sprite(10, (c, R0) => { const q = c.createRadialGradient(R0, R0, 0, R0, R0, R0); q.addColorStop(0, 'rgba(255,255,255,.95)'); q.addColorStop(.45, 'rgba(230,238,255,.45)'); q.addColorStop(1, 'rgba(230,238,255,0)'); c.fillStyle = q; c.fillRect(0, 0, R0 * 2, R0 * 2); });
    const MID = 2.0; // the hands meet at 12 here
    let W, H, S, P, C = {}, forest = null;
    function resize(w, h) {
      W = w; H = h; S = Math.min(W, H); P = H > W * 1.15;
      C.x = W / 2; C.y = H * (P ? .4 : .35); C.r = S * (P ? .33 : .22);
      const wd = $('#s2w'); if (wd) wd.style.top = (C.y + C.r + S * (P ? .09 : .07)) + 'px';
      forest = null;
    }
    // snowy pine forest in three depths, rendered once per size
    function makeForest() {
      const c = document.createElement('canvas'); c.width = Math.ceil(W); c.height = Math.ceil(H); const q = c.getContext('2d');
      const base = H * (P ? .9 : .9);
      [[.0, '#141b46', .55, 11], [.035, '#0b1131', .8, 17], [.075, '#05081c', 1, 29]].forEach(([dy, col, sc, seed], li) => {
        const r = rng(seed), y0 = base + H * dy, step = S * (.05 + .02 * li);
        for (let x = -step; x < W + step; x += step * (.55 + r() * .6)) {
          const h = S * (.09 + r() * .07) * sc * (P ? 2.1 : 1), w = h * (.36 + r() * .08), yb = y0 + r() * H * .012;
          q.fillStyle = col; q.beginPath();
          const tiers = 4;
          for (let k = 0; k < tiers; k++) { const ty = yb - h * (k / tiers) * .92, tw = w * (1 - k / tiers * .78); q.moveTo(x - tw, ty); q.lineTo(x, ty - h * .42); q.lineTo(x + tw, ty); }
          q.fill();
          // snow on the branches
          q.fillStyle = `rgba(200,214,255,${.1 + li * .07})`; q.beginPath();
          for (let k = 0; k < tiers; k++) { const ty = yb - h * (k / tiers) * .92, tw = w * (1 - k / tiers * .78); q.moveTo(x - tw * .9, ty - h * .015); q.quadraticCurveTo(x - tw * .45, ty - h * .1, x, ty - h * .42 + h * .05); q.lineTo(x - tw * .2, ty - h * .2); q.quadraticCurveTo(x - tw * .55, ty - h * .05, x - tw * .9, ty - h * .015); }
          q.fill();
        }
        if (li === 2) { const sg = q.createLinearGradient(0, y0, 0, H); sg.addColorStop(0, '#1a2250'); sg.addColorStop(.25, '#3a4682'); sg.addColorStop(1, '#151b40'); q.fillStyle = sg; q.beginPath(); q.moveTo(0, H); for (let x = 0; x <= W; x += 8) q.lineTo(x, y0 + H * .02 - Math.sin(x * .004 + 1) * H * .012 - Math.sin(x * .011) * H * .005); q.lineTo(W, H); q.fill(); }
      });
      return c;
    }
    function sky(t) {
      const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#02030f'); q.addColorStop(.45, '#091034'); q.addColorStop(.8, '#1a1446'); q.addColorStop(1, '#2a1640');
      g.fillStyle = q; g.fillRect(0, 0, W, H);
      g.globalCompositeOperation = 'lighter';
      // warm glow of the town behind the forest
      const hz = g.createRadialGradient(W / 2, H * .95, 0, W / 2, H * .95, Math.max(W, H) * .7); hz.addColorStop(0, 'rgba(255,150,90,.2)'); hz.addColorStop(1, 'rgba(255,150,90,0)'); g.fillStyle = hz; g.fillRect(0, 0, W, H);
      const r = rng(5);
      for (let i = 0; i < (lite ? 90 : 170); i++) { const x = r() * W, y = r() * H * .75, s = r() < .1 ? 1.8 : 1.1, a = (.25 + .75 * Math.abs(Math.sin(t * (.8 + r() * 1.6) + i * 2.3))) * (.4 + .6 * (1 - y / H)); g.fillStyle = `rgba(225,232,255,${a * .8})`; g.fillRect(x, y, s, s); }
      // bokeh drifting slowly upwards
      const rb = rng(13);
      for (let i = 0; i < (lite ? 14 : 24); i++) { const d = .4 + rb() * .6, R0 = S * (.025 + rb() * .05) * d, x = rb() * W + Math.sin(t * .4 + i) * 12, y = (rb() * H * 1.1 - t * 14 * d) % (H * 1.1), a = (.05 + rb() * .12) * cl(t / 1.2); g.globalAlpha = a; g.drawImage(BOK[i % 4], x - R0, y - R0, R0 * 2, R0 * 2); }
      g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
    }
    // fireworks: golden willows and peonies with real falling trails (all positions are functions of time)
    const BURSTS = [[MID + .05, 0, 0, 'gold', 1.25, 0], [MID + .45, -.62, -.62, 'rose', .8, 1], [MID + .75, .64, -.5, 'champ', .9, 2], [MID + 1.2, -.38, -.95, 'ice', .7, 3], [MID + 1.45, .3, -.98, 'gold', .85, 4]];
    function bpos(v, a, dt, k, gr) { const e = (1 - Math.exp(-k * dt)) / k; return [Math.cos(a) * v * e, Math.sin(a) * v * e + gr * dt * dt]; }
    function fireworks(t, ex) {
      g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
      const fade = ex ? Math.max(0, 1 - ex * 1.4) : 1;
      BURSTS.forEach(([t0, fx, fy, c, size, bi]) => {
        const dt = t - t0; if (dt < 0 || dt > 2.6) return;
        const cx = bi === 0 ? C.x : P ? W * (.5 + fx * .55) : C.x + fx * C.r * 2.6, cy = bi === 0 ? C.y : P ? C.y - C.r * 1.25 + fy * H * .12 : C.y + fy * C.r * 1.3;
        const n = Math.round((lite ? 54 : 96) * (bi === 0 ? 1.5 : 1)), r = rng(900 + bi), sp = S * .55 * size, gr = S * .07;
        const col = { gold: '255,196,100', rose: '255,130,160', champ: '255,236,200', ice: '170,210,255' }[c];
        for (let i = 0; i < n; i++) {
          const a = i / n * 6.283 + r() * .12, v = sp * (.55 + r() * .45), k = 2.4 + r() * .8, life = 1.6 + r() * .9;
          if (dt > life) continue;
          const al = Math.pow(1 - dt / life, 1.4) * fade, tw = .65 + .35 * Math.sin(dt * 26 + i * 3);
          const [x1, y1] = bpos(v, a, dt, k, gr), [x0, y0] = bpos(v, a, Math.max(0, dt - .22), k, gr);
          const lg = g.createLinearGradient(cx + x0, cy + y0, cx + x1, cy + y1); lg.addColorStop(0, `rgba(${col},0)`); lg.addColorStop(1, `rgba(${col},${.55 * al})`);
          g.strokeStyle = lg; g.lineWidth = S * .0035; g.beginPath(); g.moveTo(cx + x0, cy + y0); g.lineTo(cx + x1, cy + y1); g.stroke();
          g.globalAlpha = al * tw; const z = S * .016; g.drawImage(SPR[c], cx + x1 - z, cy + y1 - z, z * 2, z * 2); g.globalAlpha = 1;
          // glitter left behind
          if (!lite && i % 3 === 0 && dt > .3) { const [gx, gy] = bpos(v, a, dt - .3, k, gr), ga = Math.max(0, Math.sin(dt * 40 + i)) ** 6 * al; g.globalAlpha = ga; g.drawImage(SPR.champ, cx + gx - 3, cy + gy - 3, 6, 6); g.globalAlpha = 1; }
        }
        if (dt < .3) { g.globalAlpha = (1 - dt / .3) * .8 * fade; const z = S * (bi === 0 ? .32 : .14); g.drawImage(SPR.champ, cx - z, cy - z, z * 2, z * 2); g.globalAlpha = 1; }
      });
      g.globalCompositeOperation = 'source-over';
    }
    const ECG = [[8, 34], [18, 34], [23, 19], [32, 49], [38, 28], [42, 34], [56, 34]];
    function clock(t, ex) {
      const { x, y, r } = C, fade = ex ? Math.max(0, 1 - ex * 1.6) : 1;
      const pr = easeIO((t - .25) / 1.05); if (pr <= 0) return;
      const flash = Math.max(0, 1 - Math.abs(t - MID) / .35), after = cl((t - MID) / .6);
      const gold = g.createLinearGradient(x - r, y - r, x + r, y + r); gold.addColorStop(0, '#fff3d0'); gold.addColorStop(.35, '#f2c164'); gold.addColorStop(.6, '#fff0c4'); gold.addColorStop(1, '#d99a3a');
      g.save(); g.globalAlpha = fade;
      // glass disc behind the dial
      const dg = g.createRadialGradient(x, y - r * .3, r * .1, x, y, r * 1.05); dg.addColorStop(0, `rgba(40,50,110,${.35 * pr})`); dg.addColorStop(1, `rgba(10,14,40,${.55 * pr})`); g.fillStyle = dg; g.beginPath(); g.arc(x, y, r * .98, 0, 7); g.fill();
      // halo
      g.globalCompositeOperation = 'lighter';
      const hg = g.createRadialGradient(x, y, r * .85, x, y, r * 1.6); hg.addColorStop(0, `rgba(255,200,120,${(.1 + .35 * flash + .1 * after) * pr})`); hg.addColorStop(1, 'rgba(255,200,120,0)'); g.fillStyle = hg; g.fillRect(x - r * 1.7, y - r * 1.7, r * 3.4, r * 3.4);
      g.globalCompositeOperation = 'source-over';
      // the ring draws itself from 12 o'clock
      g.lineCap = 'round'; g.strokeStyle = gold; g.shadowColor = 'rgba(255,190,100,.8)'; g.shadowBlur = r * (.06 + .2 * flash);
      g.lineWidth = r * .028; g.beginPath(); g.arc(x, y, r, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pr); g.stroke();
      g.lineWidth = r * .008; g.globalAlpha = .55 * fade; g.beginPath(); g.arc(x, y, r * .9, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * pr); g.stroke(); g.globalAlpha = fade;
      g.shadowBlur = 0;
      // ticks appear as the ring passes them
      for (let i = 0; i < 60; i++) {
        const f = i / 60; if (f > pr) break;
        const a = -Math.PI / 2 + f * Math.PI * 2, big = i % 5 === 0, L0 = big ? r * .12 : r * .045, ap = cl((pr - f) * 8);
        g.strokeStyle = big ? gold : 'rgba(255,230,190,.55)'; g.lineWidth = big ? r * .022 : r * .008; g.globalAlpha = ap * fade * (1 - after * .55);
        g.beginPath(); g.moveTo(x + Math.cos(a) * (r * .86 - L0), y + Math.sin(a) * (r * .86 - L0)); g.lineTo(x + Math.cos(a) * r * .86, y + Math.sin(a) * r * .86); g.stroke();
      }
      g.globalAlpha = fade;
      // hands: 23:59:55 → 00:00:00, the second hand ticks
      const hp = cl((t - .7) / .5), hands = hp * (1 - cl((t - MID - .15) / .35));
      if (hands > 0) {
        const xs = cl((t - .8) / (MID - .8)) * 5, k = Math.floor(xs), sec = 55 + Math.min(5, k + back(cl((xs - k) * 3.2))), min = 59 + sec / 60, hr = 11 + min / 60;
        const hand = (ang, len, wid, col, tail = 0) => { g.save(); g.translate(x, y); g.rotate(ang); g.strokeStyle = col; g.lineWidth = wid; g.beginPath(); g.moveTo(0, tail * r); g.lineTo(0, -len * r); g.stroke(); g.restore(); };
        g.globalAlpha = hands * fade; g.shadowColor = 'rgba(0,0,0,.5)'; g.shadowBlur = r * .04;
        hand(hr / 12 * Math.PI * 2, .48, r * .045, gold, .08);
        hand(min / 60 * Math.PI * 2, .7, r * .028, gold, .1);
        hand(sec / 60 * Math.PI * 2, .78, r * .011, '#ff8a7a', .18);
        g.shadowBlur = 0; g.fillStyle = gold; g.beginPath(); g.arc(x, y, r * .045, 0, 7); g.fill(); g.fillStyle = '#ff8a7a'; g.beginPath(); g.arc(x, y, r * .02, 0, 7); g.fill();
      }
      // shockwave at midnight
      const sw = (t - MID) / .9; if (sw > 0 && sw < 1) { g.globalCompositeOperation = 'lighter'; g.strokeStyle = `rgba(255,220,160,${(1 - sw) * .7 * fade})`; g.lineWidth = r * .05 * (1 - sw); g.beginPath(); g.arc(x, y, r * (1 + sw * 1.6), 0, 7); g.stroke(); g.globalCompositeOperation = 'source-over'; }
      // then the Serein heartbeat draws itself inside the ring
      const q = easeIO((t - MID - .15) / .7);
      if (q > 0) {
        drawSerein(g,x,y,r*2.2,q,'#fff0c4',fade);
      }
      g.restore();
    }
    function snow(t, ex) {
      const n = lite ? 80 : 160;
      for (let i = 0; i < n; i++) {
        const r = rng(700 + i), d = .25 + r() * .95, v = (18 + r() * 34) * d * S / 700 * (1 + (ex ? ex * 3 : 0));
        const x = ((r() * W + Math.sin(t * (.4 + r() * .8) + i) * 22 * d + t * 6 * d) % W + W) % W, y = ((r() * H + t * v) % (H + 20)) - 10, s = (1.6 + r() * 3.4) * d * S / 700 * 1.6;
        g.globalAlpha = (.25 + .6 * d) * cl(t * 1.5) * (d > 1 ? .6 : 1); g.drawImage(flake, x - s, y - s, s * 2, s * 2);
      }
      g.globalAlpha = 1;
    }
    function draw(t, ex) {
      g.clearRect(0, 0, W, H);
      sky(t);
      if (!forest) forest = makeForest();
      fireworks(t, ex);
      g.drawImage(forest, 0, 0, W, H);
      clock(t, ex); snow(t, ex);
      const v = g.createRadialGradient(W / 2, H / 2, S * .45, W / 2, H / 2, Math.max(W, H) * .8); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,12,.55)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
      const fi = 1 - ease(t / .6); if (fi > 0) { g.fillStyle = `rgba(2,3,15,${fi})`; g.fillRect(0, 0, W, H); }
    }

    // exit: the clock strikes — a golden burst, a shock-wave ring opens the app and the sparks rain down over it
    const SPK = Array.from({ length: lite ? 140 : 300 }, (_, i) => { const r = rng(4000 + i); return { a: r() * 6.283, v: .35 + r() * .75, tw: r() * 6.283, c: r() < .18 ? 'white' : r() < .45 ? 'champ' : 'gold', s: .6 + r() * 1.1, d: r() * .12 }; });
    const GL = Array.from({ length: lite ? 50 : 110 }, (_, i) => { const r = rng(6000 + i); return { x: r(), d: .3 + r() * .7, v: .35 + r() * .5, s: .5 + r(), tw: r() * 6.283, sw: r() * 6.283 }; });
    function exit(t, ex) {
      const cx = C.x, cy = C.y, D = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) * 1.1;
      const fl = cl(ex * 9) * (1 - cl((ex - .04) / .5));
      if (fl > 0) { g.save(); g.globalCompositeOperation = 'lighter'; const q = g.createRadialGradient(cx, cy, 0, cx, cy, S * (.5 + ex * 1.4)); q.addColorStop(0, `rgba(255,252,236,${.95 * fl})`); q.addColorStop(.25, `rgba(255,214,130,${.5 * fl})`); q.addColorStop(1, 'rgba(255,190,90,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H); g.restore(); }
      const R0 = C.r * .9, p = easeIO((ex - .12) / 1.15), R = R0 * ease(cl((ex - .05) / .25)) + p * (D - R0); // opens from the clock face
      if (R > 1) {
        g.save(); g.globalCompositeOperation = 'destination-out';
        const q = g.createRadialGradient(cx, cy, R * .8, cx, cy, R); q.addColorStop(0, 'rgba(0,0,0,1)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.beginPath(); g.arc(cx, cy, R, 0, 6.283); g.fill();
        g.restore();
        const k = 1 - p; g.save(); g.globalCompositeOperation = 'lighter';
        for (const [m, w, c] of [[.97, .045, '255,190,90,.35'], [.97, .012, '255,236,190,.95'], [.84, .006, '255,248,225,.6']]) { g.beginPath(); g.arc(cx, cy, R * m, 0, 6.283); g.strokeStyle = `rgba(${c.split(',').slice(0, 3)},${+c.split(',')[3] * k})`; g.lineWidth = S * w * k + 1; g.stroke(); }
        g.restore();
      }
      // sparks fly out ahead of the ring, slow down, fall and twinkle out — over the app
      g.save(); g.globalCompositeOperation = 'lighter';
      for (const f of SPK) {
        const u = ex - .06 - f.d; if (u <= 0) continue;
        const pos = uu => { const r = (1 - Math.exp(-uu * 2.2)) * D * f.v; return [cx + Math.cos(f.a) * r, cy + Math.sin(f.a) * r + uu * uu * S * .35]; };
        const [x, y] = pos(u), [x0, y0] = pos(Math.max(0, u - .07));
        const al = (1 - cl((u - .6) / (.9 + f.v * .5))) * (.55 + .45 * Math.sin(u * 30 + f.tw)); if (al <= 0) continue;
        g.globalAlpha = cl(al) * .5; g.strokeStyle = f.c === 'white' ? '#fff8ea' : '#ffd27a'; g.lineWidth = S * .0035 * f.s; g.beginPath(); g.moveTo(x0, y0); g.lineTo(x, y); g.stroke();
        const sz = S * .02 * f.s * (1 - cl(u / 2.2) * .5); g.globalAlpha = cl(al); g.drawImage(SPR[f.c], x - sz, y - sz, sz * 2, sz * 2);
      }
      // golden glitter rain drifting down over the app
      for (const f of GL) {
        const u = ex - .35 - f.d * .5; if (u <= 0) continue;
        const x = f.x * W + Math.sin(u * 2 + f.sw) * S * .03, y = -S * .05 + u * H * f.v * .9, al = cl(u * 4) * (1 - cl((u - 1) / .6)) * (.5 + .5 * Math.sin(u * 14 + f.tw)); if (al <= 0) continue;
        const sz = S * .011 * f.s; g.globalAlpha = al; g.drawImage(SPR.champ, x - sz, y - sz, sz * 2, sz * 2);
      }
      g.restore(); g.globalAlpha = 1;
    }
    return { resize, draw, exit, len: 2.2 };
  }

  const LT = s => s.split('').map((c, k) => `<i style="--k:${k}">${c}</i>`).join('');
  /* =================== КОСМОС: гиперпрыжок, рождение галактики, пульсар =================== */
  function cosmos(ctx) {
    const { g, lite, el } = ctx;
    el.insertAdjacentHTML('beforeend', `<div class="s2-txt" id="s2w"><div class="s2-word"><span>${LT('Serein')}</span></div><div class="s2-tag">deep space · signal</div></div>`);
    const $ = s => el.querySelector(s);
    const SPR = [glow('255,226,180', 16), glow('130,210,255', 16), glow('160,120,255', 16), glow('255,110,210', 16), glow('235,240,255', 16)];
    const BIG = { c: glow('90,200,255', 64), m: glow('255,70,190', 64), v: glow('120,80,255', 64), y: glow('255,200,140', 64) };
    // warp: distance travelled as a function of time (speed: launch → light speed → arrival → drift)
    const vel = t => .06 + 3.2 * cl(t / .35) * (1 - easeIO((t - .45) / 1.0));
    const DT = 1 / 120, DTAB = [0]; for (let i = 1; i < 120 * 12; i++) DTAB.push(DTAB[i - 1] + vel(i * DT) * DT);
    const dist = t => { const k = cl(t / DT, 0, DTAB.length - 2), i = k | 0; return DTAB[i] + (DTAB[i + 1] - DTAB[i]) * (k - i); };
    const STARS = Array.from({ length: lite ? 280 : 560 }, (_, i) => { const r = rng(300 + i), a = r() * 6.283, d = .04 + Math.pow(r(), .8) * 1.1; return { x: Math.cos(a) * d, y: Math.sin(a) * d, z: r(), c: r() }; });
    // the galaxy: two arms, a warm core, blue / violet / pink dust
    const GAL = Array.from({ length: lite ? 900 : 1600 }, (_, i) => {
      const r = rng(5000 + i), core = r() < .2, disc = !core && r() < .3, u = core ? Math.pow(r(), 1.6) * .25 : .1 + Math.pow(r(), .8) * .9, arm = i & 1;
      const spread = disc ? r() * 6.283 : (r() + r() + r() - 1.5) * (core ? 3 : 1.0 * (1 - u * .35));
      return { u, a: arm * Math.PI + u * 5.2 + spread, k: core ? 0 : r() < .12 ? 3 : r() < .5 ? 1 : r() < .7 ? 2 : 4, s: core ? .7 + r() * .9 : .45 + r() * 1.1, tw: r() * 6.28, z: (r() - .5) * (core ? .18 : .06) };
    });
    let W, H, S, P, C = {};
    function resize(w, h) {
      W = w; H = h; S = Math.min(W, H); P = H > W * 1.15;
      C.x = W / 2; C.y = H * (P ? .38 : .4); C.r = S * (P ? .46 : .36); C.tilt = .42; C.rot = -.32;
      const wd = $('#s2w'); if (wd) wd.style.top = (C.y + C.r * (P ? .5 : .52) + S * .06) + 'px';
    }
    function warp(t, ex) {
      const D = dist(t) + (ex ? ex * ex * 5 : 0), v = vel(t) + (ex ? ex * 10 : 0), F = S * .42, tail = Math.min(.5, v * .045);
      g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
      for (const s of STARS) {
        const z = (((s.z - D) % 1) + 1) % 1 + .015, z2 = Math.min(1.02, z + tail);
        const x = C.x + s.x / z * F, y = C.y + s.y / z * F; if (x < -50 || x > W + 50 || y < -50 || y > H + 50) continue;
        const x2 = C.x + s.x / z2 * F, y2 = C.y + s.y / z2 * F, b = Math.pow(1 - z, 1.4) * cl(t * 3) * (ex ? 1 : 1 - .45 * cl((t - 1.4) / 1));
        const col = s.c < .2 ? '170,210,255' : s.c < .3 ? '255,170,230' : '235,240,255';
        g.strokeStyle = `rgba(${col},${b})`; g.lineWidth = .6 + (1 - z) * 2.2; g.beginPath(); g.moveTo(x2, y2); g.lineTo(x + .01, y); g.stroke();
      }
      g.restore();
    }
    function nebula(t) {
      const a = ease((t - .9) / 1.6); if (a <= 0) return;
      g.save(); g.globalCompositeOperation = 'lighter';
      [[BIG.v, -.55, -.25, 1.5, .22], [BIG.m, .5, .2, 1.2, .16], [BIG.c, -.2, .35, 1.1, .14], [BIG.c, .7, -.45, .9, .1], [BIG.m, -.8, .5, .8, .1]].forEach(([sp, dx, dy, k, al], i) => {
        const x = C.x + dx * C.r * 1.2 + Math.sin(t * .3 + i) * S * .02, y = C.y + dy * C.r * 1.1, s = C.r * k * (1 + .05 * Math.sin(t * .5 + i));
        g.globalAlpha = al * a; g.drawImage(sp, x - s, y - s, s * 2, s * 2);
      });
      g.restore();
    }
    function galaxy(t, ex) {
      const ct = Math.cos(C.rot), st = Math.sin(C.rot);
      g.save(); g.globalCompositeOperation = 'lighter';
      const pul = t > 2.2 ? Math.exp(-(t - 2.2) * 3.5) : 0;
      // the core
      const fa = ease((t - 1.0) / 1.2);
      if (fa > 0) { const q = g.createRadialGradient(C.x, C.y, 0, C.x, C.y, C.r * .55); q.addColorStop(0, `rgba(255,246,225,${.85 * fa + pul * .15})`); q.addColorStop(.12, `rgba(255,210,160,${.45 * fa})`); q.addColorStop(.4, `rgba(180,120,255,${.12 * fa})`); q.addColorStop(1, 'rgba(120,80,255,0)'); g.fillStyle = q; g.save(); g.translate(C.x, C.y); g.rotate(C.rot); g.scale(1, .55); g.translate(-C.x, -C.y); g.beginPath(); g.arc(C.x, C.y, C.r * .55, 0, 7); g.fill(); g.restore(); }
      for (const p of GAL) {
        const f = ease((t - .95 - (1 - p.u) * .35) / 1.35); if (f <= 0) continue;
        const rr = p.u * C.r * (1 + (1 - f) * 1.8) * (1 + (ex ? ex * ex * 1.5 : 0)), ang = p.a + t * .32 / (.25 + p.u) + (1 - f) * 2.4;
        const x0 = Math.cos(ang) * rr, y0 = (Math.sin(ang) * C.tilt + p.z) * rr + p.z * C.r * .3, x = C.x + x0 * ct - y0 * st, y = C.y + x0 * st + y0 * ct;
        const sp = SPR[p.k], sz = S * .0095 * p.s * (p.k ? 1 : 1.2) * (1 + pul * .6);
        g.globalAlpha = f * (.5 + .5 * Math.sin(t * 2 + p.tw)) * (p.k === 0 ? .55 : .42) * (1 - p.u * .35); g.drawImage(sp, x - sz, y - sz, sz * 2, sz * 2);
      }
      g.restore();
    }
    function pulsar(t, ex) {
      if (t < 2.05) return;
      const u = t - 2.2, x = C.x, y = C.y;
      g.save(); g.globalCompositeOperation = 'lighter';
      // flash + shock ring in the galactic plane
      if (u > -.15) {
        const fl = cl((u + .15) / .15) * Math.exp(-Math.max(0, u) * 2.6), q = g.createRadialGradient(x, y, 0, x, y, S * .5);
        q.addColorStop(0, `rgba(255,255,255,${.9 * fl})`); q.addColorStop(.1, `rgba(170,230,255,${.5 * fl})`); q.addColorStop(1, 'rgba(120,180,255,0)'); g.fillStyle = q; g.fillRect(x - S * .5, y - S * .5, S, S);
      }
      for (let k = 0; k < 2; k++) {
        const v = u - k * .22; if (v <= 0 || v > 1.8) continue;
        const R = C.r * (.1 + ease(v / 1.6) * 1.35), a = (1 - cl(v / 1.8)) * .7;
        g.save(); g.translate(x, y); g.rotate(C.rot); g.scale(1, C.tilt);
        g.strokeStyle = k ? `rgba(255,110,220,${a})` : `rgba(140,220,255,${a})`; g.lineWidth = (S * .012 * (1 - cl(v / 1.8)) + 1) / C.tilt * .6; g.beginPath(); g.arc(0, 0, R, 0, 7); g.stroke(); g.restore();
      }
      // two rotating beams
      const ba = cl((t - 2.12) / .25) * (ex ? Math.max(0, 1 - ex * 2) : 1);
      if (ba > 0) {
        const ang = -1.25 + t * .9, L = Math.max(W, H) * .9;
        for (const s of [0, Math.PI]) {
          g.save(); g.translate(x, y); g.rotate(ang + s);
          const q = g.createLinearGradient(0, 0, L, 0); q.addColorStop(0, `rgba(220,245,255,${.75 * ba})`); q.addColorStop(.25, `rgba(120,210,255,${.25 * ba})`); q.addColorStop(1, 'rgba(120,210,255,0)');
          g.fillStyle = q; g.beginPath(); g.moveTo(0, -S * .004); g.lineTo(L, -S * .05); g.lineTo(L, S * .05); g.lineTo(0, S * .004); g.fill(); g.restore();
        }
        const q = g.createRadialGradient(x, y, 0, x, y, S * .04); q.addColorStop(0, `rgba(255,255,255,${ba})`); q.addColorStop(1, 'rgba(160,220,255,0)'); g.fillStyle = q; g.beginPath(); g.arc(x, y, S * .04, 0, 7); g.fill();
      }
      g.restore();
    }
    // The Serein mark materialises at the centre of the galaxy.
    function signal(t, ex) {
      const q = easeIO((t - 2.05) / 1.05), fd = ex ? Math.max(0,1-ex*2.5) : 1;
      g.save();g.shadowColor='#75dfff';g.shadowBlur=lite?0:S*.025;
      drawSerein(g,C.x,C.y,C.r*1.35,q,'#eafaff',fd);g.restore();
    }
    function draw(t, ex) {
      const q = g.createRadialGradient(C.x, C.y, 0, C.x, C.y, Math.max(W, H) * .8); q.addColorStop(0, '#0b0a24'); q.addColorStop(.5, '#05061a'); q.addColorStop(1, '#010109');
      g.fillStyle = q; g.fillRect(0, 0, W, H);
      nebula(t); warp(t, ex); galaxy(t, ex); pulsar(t, ex); signal(t, ex);
      const v = g.createRadialGradient(W / 2, H / 2, S * .45, W / 2, H / 2, Math.max(W, H) * .8); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.5)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
      const fi = 1 - ease(t / .5); if (fi > 0) { g.fillStyle = `rgba(1,1,9,${fi})`; g.fillRect(0, 0, W, H); }
    }
    // exit: the hyperjump — stars stretch, a white-blue flash, space opens into a circle and light streaks fly over the app
    const STREAK = Array.from({ length: lite ? 70 : 140 }, (_, i) => { const r = rng(7000 + i); return { a: r() * 6.283, v: .6 + r() * 1.2, d: r() * .2, c: r(), w: .5 + r() }; });
    function exit(t, ex) {
      const cx = C.x, cy = C.y, D = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) * 1.1;
      const p = easeIO((ex - .22) / 1.15), R = p * D;
      const fl = cl((ex - .1) / .12) * (1 - cl((ex - .22) / .55));
      if (fl > 0) { g.save(); g.globalCompositeOperation = 'lighter'; const q = g.createRadialGradient(cx, cy, 0, cx, cy, D * .8); q.addColorStop(0, `rgba(255,255,255,${.95 * fl})`); q.addColorStop(.3, `rgba(150,220,255,${.5 * fl})`); q.addColorStop(1, 'rgba(120,120,255,0)'); g.fillStyle = q; g.fillRect(0, 0, W, H); g.restore(); }
      if (R > 1) {
        g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.beginPath(); g.arc(cx, cy, R * .81, 0, 7); g.fill();
        const q = g.createRadialGradient(cx, cy, R * .8, cx, cy, R); q.addColorStop(0, 'rgba(0,0,0,1)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.beginPath(); g.arc(cx, cy, R, 0, 7); g.fill(); g.restore();
        const k = 1 - p; g.save(); g.globalCompositeOperation = 'lighter';
        g.strokeStyle = `rgba(255,70,200,${.55 * k})`; g.lineWidth = S * .05 * k + 2; g.beginPath(); g.arc(cx, cy, R * .93, 0, 7); g.stroke();
        g.strokeStyle = `rgba(110,225,255,${.8 * k})`; g.lineWidth = S * .014 * k + 1; g.beginPath(); g.arc(cx, cy, R * .97, 0, 7); g.stroke();
        g.strokeStyle = `rgba(255,255,255,${.7 * k})`; g.lineWidth = 1.2; g.beginPath(); g.arc(cx, cy, R * .985, 0, 7); g.stroke();
        g.restore();
      }
      // light streaks over the app
      g.save(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
      for (const s of STREAK) {
        const u = ex - .15 - s.d; if (u <= 0) continue;
        const r1 = S * .05 + Math.pow(u, 1.6) * D * 1.4 * s.v, r0 = Math.max(0, r1 - S * (.08 + u * .5) * s.v), al = cl(u * 6) * (1 - cl((u - .45) / .7));
        if (al <= 0 || r0 > D * 1.2) continue;
        const ca = Math.cos(s.a), sa = Math.sin(s.a), col = s.c < .3 ? '255,120,220' : s.c < .7 ? '130,220,255' : '255,255,255';
        g.strokeStyle = `rgba(${col},${.85 * al})`; g.lineWidth = S * .004 * s.w; g.beginPath(); g.moveTo(cx + ca * r0, cy + sa * r0); g.lineTo(cx + ca * r1, cy + sa * r1); g.stroke();
      }
      g.restore();
    }
    return { resize, draw, exit, len: 2.2 };
  }

  /* =================== СИНТВЕЙВ: ночная трасса 80-х — полосатое солнце, неоновая сетка, пальмы, VHS =================== */
  function synthwave(ctx) {
    const { g, lite, el } = ctx, cv = g.canvas;
    el.insertAdjacentHTML('beforeend', `<div class="s2-txt" id="s2w"><div class="s2-word"><span>${LT('Serein')}</span></div><div class="s2-neon">night drive</div></div>`);
    const $ = s => el.querySelector(s);
    const sunC = document.createElement('canvas'), sg = sunC.getContext('2d'), gc = document.createElement('canvas');
    const scan = sprite(2, c => { c.fillStyle = 'rgba(0,0,0,.22)'; c.fillRect(0, 0, 4, 1.4); });
    let W, H, S, P, L = {}, scanPat = null, mts = [];
    function resize(w, h) {
      W = w; H = h; S = Math.min(W, H); P = H > W * 1.15;
      L.hy = H * (P ? .6 : .62); L.sr = S * (P ? .42 : .27); L.sy = L.hy - L.sr * .38;
      sunC.width = sunC.height = Math.ceil(L.sr * 2 + 4);
      scanPat = g.createPattern(scan, 'repeat');
      // two wireframe ranges: [x, height] vertices
      mts = [[23, .2, '#2a0a4a', '#ff3fd0'], [41, .12, '#13052a', '#36e8ff']].map(([seed, hk, fill, line]) => {
        const r = rng(seed), pts = []; let x = -W * .05;
        while (x < W * 1.05) { const mid = Math.abs(x - W / 2) / (W / 2); pts.push([x, (r() * .7 + .3) * S * hk * (.35 + mid * 1.1)]); x += S * (.05 + r() * .07); }
        pts.push([W * 1.06, 0]); return { pts, fill, line };
      });
      const wd = $('#s2w'); if (wd) wd.style.top = (L.hy - L.sr * (P ? 1.95 : 1.75) - S * .05) + 'px';
    }
    function sun(t) {
      const rise = ease((t - .15) / 1.7), cy = L.hy + L.sr * 1.1 * (1 - rise) - L.sr * .38 * rise, R = L.sr, c = R + 2;
      // glow
      g.save(); g.globalCompositeOperation = 'lighter'; const q = g.createRadialGradient(W / 2, cy, R * .6, W / 2, cy, R * 2.6); q.addColorStop(0, `rgba(255,80,170,${.45 * rise})`); q.addColorStop(.5, `rgba(180,30,160,${.16 * rise})`); q.addColorStop(1, 'rgba(120,20,140,0)'); g.fillStyle = q; g.fillRect(0, 0, W, L.hy); g.restore();
      sg.clearRect(0, 0, sunC.width, sunC.height);
      const sq = sg.createLinearGradient(0, c - R, 0, c + R); sq.addColorStop(0, '#fff3a0'); sq.addColorStop(.3, '#ffc04a'); sq.addColorStop(.58, '#ff4f8f'); sq.addColorStop(1, '#a417b8');
      sg.fillStyle = sq; sg.beginPath(); sg.arc(c, c, R, 0, 7); sg.fill();
      // the stripes: thicker towards the bottom, sliding down
      sg.globalCompositeOperation = 'destination-out';
      const off = (t * .35) % 1;
      for (let i = -1; i < 11; i++) { const k = (i + off) / 10, y = c - R * .42 + k * R * 1.45, h = R * (.008 + k * k * .11); if (k > 0) sg.fillRect(0, y, c * 2, h); }
      sg.globalCompositeOperation = 'source-over';
      g.save(); g.beginPath(); g.rect(0, 0, W, L.hy); g.clip(); g.drawImage(sunC, W / 2 - c, cy - c); g.restore();
    }
    function mountains(t) {
      const up = ease((t - .45) / 1.1); if (up <= 0) return;
      for (const m of mts) {
        const y = (h) => L.hy - h * up;
        g.fillStyle = m.fill; g.beginPath(); g.moveTo(-10, L.hy); for (const [x, h] of m.pts) g.lineTo(x, y(h)); g.lineTo(W + 10, L.hy); g.fill();
        g.save(); g.globalCompositeOperation = 'lighter'; g.lineJoin = 'round';
        // wireframe: lines from each peak down to the base
        g.strokeStyle = m.line; g.globalAlpha = .18 * up; g.lineWidth = 1; g.beginPath();
        m.pts.forEach(([x, h], i) => { if (i % 2) return; const nx = m.pts[i + 1]; g.moveTo(x, y(h)); g.lineTo(x + S * .03, L.hy); if (nx) { g.moveTo(x, y(h)); g.lineTo((x + nx[0]) / 2, L.hy); } });
        g.stroke();
        g.globalAlpha = .3 * up; g.lineWidth = 4; g.beginPath(); m.pts.forEach(([x, h], i) => i ? g.lineTo(x, y(h)) : g.moveTo(x, y(h))); g.stroke();
        g.globalAlpha = .95 * up; g.lineWidth = 1.3; g.stroke();
        g.restore(); g.globalAlpha = 1;
      }
    }
    function grid(t, ex) {
      const { hy } = L, gh = H - hy;
      const q = g.createLinearGradient(0, hy, 0, H); q.addColorStop(0, '#2a0640'); q.addColorStop(.35, '#12022a'); q.addColorStop(1, '#05010f'); g.fillStyle = q; g.fillRect(0, hy, W, gh);
      const p = ease((t - .25) / 1.1); if (p <= 0) return;
      const yMax = hy + gh * p, spd = 1.25 + (ex ? ex * ex * 9 : 0), ph = (t * spd + (ex ? ex * ex * ex * 3 : 0)) % 1;
      g.save(); g.beginPath(); g.rect(0, hy, W, yMax - hy); g.clip(); g.globalCompositeOperation = 'lighter'; g.lineCap = 'round';
      const lines = (lw, a) => {
        // perspective verticals
        const n = P ? 9 : 13, sp0 = W * .035, sp1 = W * (P ? .32 : .17);
        for (let i = -n; i <= n; i++) { g.strokeStyle = `rgba(255,60,210,${a})`; g.lineWidth = lw; g.beginPath(); g.moveTo(W / 2 + i * sp0, hy); g.lineTo(W / 2 + i * sp1 * 1.6, H + gh * .6); g.stroke(); }
        // horizontals rushing towards the viewer
        for (let k = 0; k < 22; k++) { const z = k + 1 - ph, y = hy + gh * .9 / z; if (y > H) continue; const d = cl((y - hy) / gh); g.strokeStyle = `rgba(255,60,210,${a * (.25 + d * .9)})`; g.lineWidth = lw * (.5 + d); g.beginPath(); g.moveTo(0, y); g.lineTo(W, y); g.stroke(); }
      };
      lines(6, .12); lines(1.5, .85);
      g.restore();
      // the horizon line
      g.save(); g.globalCompositeOperation = 'lighter'; const h = g.createLinearGradient(0, 0, W, 0); h.addColorStop(0, 'rgba(255,80,200,0)'); h.addColorStop(.5, `rgba(255,200,240,${.95 * p})`); h.addColorStop(1, 'rgba(255,80,200,0)');
      g.fillStyle = h; g.fillRect(0, hy - 1, W, 2.2); const hz = g.createLinearGradient(0, hy - S * .08, 0, hy + S * .04); hz.addColorStop(0, 'rgba(255,60,180,0)'); hz.addColorStop(.66, `rgba(255,60,180,${.28 * p})`); hz.addColorStop(1, 'rgba(255,60,180,0)'); g.fillStyle = hz; g.fillRect(0, hy - S * .08, W, S * .12);
      g.restore();
    }
    function palm(x, base, h, flip, t) {
      g.save(); g.translate(x, base); if (flip) g.scale(-1, 1);
      const sw = Math.sin(t * 1.1) * .03, tx = h * .28, ty = -h;
      g.strokeStyle = '#0c0118'; g.lineCap = 'round';
      for (let i = 0; i < 12; i++) { const a = i / 12, b = (i + 1) / 12; g.lineWidth = h * (.06 - a * .03); g.beginPath(); g.moveTo(tx * a * a, ty * a); g.lineTo(tx * b * b, ty * b); g.stroke(); }
      g.translate(tx, ty); g.rotate(sw); g.fillStyle = '#0c0118';
      for (let i = 0; i < 8; i++) {
        const a = -Math.PI / 2 + (i / 7 - .5) * 3.5 + Math.sin(t * 1.3 + i) * .04, L0 = h * (.42 + (i % 3) * .07), dr = .55 + (Math.abs(i / 7 - .5)) * .7;
        g.save(); g.rotate(a); g.beginPath(); g.moveTo(0, 0);
        g.quadraticCurveTo(L0 * .5, -L0 * .18, L0, L0 * dr * .5); g.quadraticCurveTo(L0 * .5, L0 * .02, 0, h * .02); g.fill();
        g.lineWidth = 1.2; for (let k = 1; k < 9; k++) { const u = k / 9, px = L0 * u, py = -L0 * .18 * 4 * u * (1 - u) * .5 + L0 * dr * .5 * u * u; g.beginPath(); g.moveTo(px, py); g.lineTo(px + L0 * .05, py + L0 * .13); g.stroke(); }
        g.restore();
      }
      g.restore();
    }
    function sky(t) {
      const q = g.createLinearGradient(0, 0, 0, L.hy); q.addColorStop(0, '#07011a'); q.addColorStop(.45, '#1d0640'); q.addColorStop(.8, '#5a0f62'); q.addColorStop(1, '#a3237a');
      g.fillStyle = q; g.fillRect(0, 0, W, L.hy + 1);
      const r = rng(77);
      for (let i = 0; i < (lite ? 60 : 120); i++) { const x = r() * W, y = r() * L.hy * .7, a = (.3 + .7 * Math.abs(Math.sin(t * (1 + r() * 2) + i))) * (1 - y / L.hy) * cl(t * 2); g.fillStyle = `rgba(255,220,250,${a})`; g.fillRect(x, y, 1.3, 1.3); }
    }
    // VHS: a few horizontal slices of the frame jump sideways, with a colour fringe
    function glitch(t, amt, seed) {
      if (amt <= 0) return; const r = rng(seed + (t * 24 | 0)), d = cv.width / W;
      if (gc.width !== cv.width || gc.height !== cv.height) { gc.width = cv.width; gc.height = cv.height; } const gq = gc.getContext('2d'); gq.clearRect(0, 0, gc.width, gc.height); gq.drawImage(cv, 0, 0);
      for (let i = 0; i < 7; i++) { const y = r() * H, h = S * (.008 + r() * .05), dx = (r() - .5) * S * .09 * amt; g.drawImage(gc, 0, y * d, cv.width, h * d, dx, y, W, h); if (r() < .4) { g.fillStyle = `rgba(${r() < .5 ? '60,240,255' : '255,60,200'},${.18 * amt})`; g.fillRect(0, y, W, h * .3); } }
    }
    function draw(t, ex) {
      g.clearRect(0, 0, W, H);
      sky(t); sun(t); mountains(t); grid(t, ex);
      const pa = ease((t - .7) / 1); if (pa > 0) { g.save(); g.translate(0, (1 - pa) * S * .3); const ph = S * (P ? .5 : .55); palm(-S * .02, L.hy + S * .06, ph, false, t); palm(W + S * .02, L.hy + S * .1, ph * .86, true, t); if (!P) palm(W * .12, L.hy + S * .02, ph * .55, false, t + 1); g.restore(); }
      glitch(t, t > 2.05 && t < 2.4 ? 1 - (t - 2.05) / .35 : t > 3.3 && t < 3.42 ? .6 : 0, 5);
      g.fillStyle = scanPat; g.fillRect(0, 0, W, H);
      const v = g.createRadialGradient(W / 2, H / 2, S * .4, W / 2, H / 2, Math.max(W, H) * .78); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.55)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
      const fi = 1 - ease(t / .5); if (fi > 0) { g.fillStyle = `rgba(7,1,26,${fi})`; g.fillRect(0, 0, W, H); }
    }
    // exit: the CRT switches channel — a white line flares on the horizon and the picture splits open up and down from it
    function exit(t, ex) {
      const hy = L.hy, M = Math.max(hy, H - hy) * 1.04, p = easeIO((ex - .12) / 1.05), h = p * M;
      glitch(t + ex, ex < .35 ? 1 - ex / .35 : 0, 9);
      if (h > .5) {
        g.save(); g.globalCompositeOperation = 'destination-out'; g.fillStyle = '#000'; g.fillRect(0, hy - h, W, h * 2); g.restore();
        const k = 1 - p * .7; g.save(); g.globalCompositeOperation = 'lighter';
        for (const [y, c] of [[hy - h, '255,60,210'], [hy + h, '60,230,255']]) {
          const q = g.createLinearGradient(0, y - S * .04, 0, y + S * .04); q.addColorStop(0, `rgba(${c},0)`); q.addColorStop(.5, `rgba(${c},${.5 * k})`); q.addColorStop(1, `rgba(${c},0)`);
          g.fillStyle = q; g.fillRect(0, y - S * .04, W, S * .08); g.fillStyle = `rgba(255,255,255,${.85 * k})`; g.fillRect(0, y - 1, W, 2);
        }
        g.restore();
      }
      const fl = cl(ex / .06) * (1 - cl((ex - .06) / .3));
      if (fl > 0) { g.save(); g.globalCompositeOperation = 'lighter'; const q = g.createLinearGradient(0, hy - S * .12, 0, hy + S * .12); q.addColorStop(0, 'rgba(255,255,255,0)'); q.addColorStop(.5, `rgba(255,255,255,${fl})`); q.addColorStop(1, 'rgba(255,255,255,0)'); g.fillStyle = q; g.fillRect(0, hy - S * .12, W, S * .24); g.restore(); }
    }
    return { resize, draw, exit, len: 2.0 };
  }

  /* =================== ОКЕАН: глубина — лучи света, медуза-биолюминесценция, косяк рыб, сонар =================== */
  function ocean(ctx) {
    const { g, lite, el } = ctx;
    el.insertAdjacentHTML('beforeend', `<div class="s2-txt" id="s2w"><div class="s2-word"><span>${LT('Serein')}</span></div><div class="s2-tag">deep blue · 1200 m</div></div>`);
    const $ = s => el.querySelector(s);
    const bub = sprite(24, (c, R0) => { c.strokeStyle = 'rgba(200,245,255,.75)'; c.lineWidth = R0 * .12; c.beginPath(); c.arc(R0, R0, R0 * .86, 0, 7); c.stroke(); const q = c.createRadialGradient(R0 * .7, R0 * .65, 0, R0, R0, R0); q.addColorStop(0, 'rgba(255,255,255,.35)'); q.addColorStop(.6, 'rgba(160,230,255,.06)'); q.addColorStop(1, 'rgba(160,230,255,.2)'); c.fillStyle = q; c.beginPath(); c.arc(R0, R0, R0 * .86, 0, 7); c.fill(); c.fillStyle = 'rgba(255,255,255,.9)'; c.beginPath(); c.ellipse(R0 * .66, R0 * .6, R0 * .2, R0 * .12, -.7, 0, 7); c.fill(); });
    const dot = glow('120,240,255', 12), pink = glow('255,120,220', 12), halo = glow('60,200,255', 64), halo2 = glow('200,90,255', 64);
    let W, H, S, P, J = {};
    function resize(w, h) {
      W = w; H = h; S = Math.min(W, H); P = H > W * 1.15;
      J.x = W / 2; J.y = H * (P ? .36 : .33); J.r = S * (P ? .21 : .17);
      const wd = $('#s2w'); if (wd) wd.style.top = (J.y + J.r * (P ? 1.25 : 1.1) + S * .07) + 'px';
    }
    function water(t) {
      const q = g.createLinearGradient(0, 0, 0, H); q.addColorStop(0, '#0d5b80'); q.addColorStop(.22, '#073a5c'); q.addColorStop(.55, '#031a30'); q.addColorStop(1, '#010711');
      g.fillStyle = q; g.fillRect(0, 0, W, H);
      g.save(); g.globalCompositeOperation = 'lighter';
      // god rays from the surface
      for (let i = 0; i < 7; i++) {
        const r = rng(60 + i), x0 = W * (r() * 1.2 - .1) + Math.sin(t * .4 + i) * S * .04, w0 = S * (.02 + r() * .05), w1 = w0 * (3 + r() * 3), dx = S * (.2 + r() * .2), a = (.06 + r() * .07) * (.6 + .4 * Math.sin(t * .8 + i * 2)) * cl(t * 1.5);
        const q2 = g.createLinearGradient(0, 0, 0, H * .85); q2.addColorStop(0, `rgba(170,240,255,${a})`); q2.addColorStop(1, 'rgba(170,240,255,0)');
        g.fillStyle = q2; g.beginPath(); g.moveTo(x0 - w0, -2); g.lineTo(x0 + w0, -2); g.lineTo(x0 + dx + w1, H * .85); g.lineTo(x0 + dx - w1, H * .85); g.fill();
      }
      // surface caustics: a net of bright wavy lines near the top
      const n = lite ? 9 : 16;
      for (let k = 0; k < n; k++) {
        const y0 = H * .005 + k * H * .012, a = .14 * (1 - k / n);
        g.strokeStyle = `rgba(190,250,255,${a})`; g.lineWidth = 1.2; g.beginPath();
        for (let x = 0; x <= W; x += 12) { const y = y0 + Math.sin(x * .021 + t * 1.7 + k * 1.3) * H * .006 + Math.sin(x * .053 - t * 2.3 + k) * H * .004; x ? g.lineTo(x, y) : g.moveTo(x, y); }
        g.stroke();
      }
      g.restore();
    }
    function snow(t, ex) {
      g.save(); g.fillStyle = 'rgba(200,235,255,.5)';
      for (let i = 0; i < (lite ? 70 : 140); i++) { const r = rng(400 + i), d = .3 + r() * .7, x = (r() * W + Math.sin(t * .5 + i) * 8) % W, y = ((r() * H + t * S * .02 * d) % H), s = d * 1.8; g.globalAlpha = (.15 + .4 * d) * cl(t); g.fillRect(x, y, s, s); }
      g.restore();
    }
    function bubbles(t, ex) {
      g.save();
      for (let i = 0; i < (lite ? 16 : 30); i++) {
        const r = rng(800 + i), sp = S * (.12 + r() * .18), y = H + S * .05 - ((t + r() * 6) * sp) % (H * 1.15), x = r() * W + Math.sin(t * 2 + i) * S * .01, s = S * (.006 + r() * .012);
        g.globalAlpha = .6 * cl(t * 1.5); g.drawImage(bub, x - s, y - s, s * 2, s * 2);
      }
      g.restore();
    }
    function fish(t) {
      const a = ease((t - .5) / 1); if (a <= 0) return;
      const cx = -W * .25 + ((t * W * .17) % (W * 1.5)), cy = H * (P ? .72 : .7) + Math.sin(t * .8) * S * .03;
      g.save();
      for (let i = 0; i < (lite ? 26 : 46); i++) {
        const r = rng(1200 + i), ox = (r() - .5) * S * .5, oy = (r() - .5) * S * .16, x = cx + ox + Math.sin(t * 1.8 + i) * S * .012, y = cy + oy + Math.sin(t * 1.3 + ox * .02) * S * .03, s = S * (.009 + r() * .006), wig = Math.sin(t * 14 + i) * .25;
        g.save(); g.translate(x, y); g.rotate(Math.cos(t * 1.3 + ox * .02) * .18); g.globalAlpha = a * (.45 + r() * .4);
        const q = g.createLinearGradient(0, -s, 0, s); q.addColorStop(0, '#bfe9ff'); q.addColorStop(1, '#2a6b8f'); g.fillStyle = q;
        g.beginPath(); g.ellipse(0, 0, s * 1.6, s * .5, 0, 0, 7); g.fill();
        g.beginPath(); g.moveTo(-s * 1.4, 0); g.lineTo(-s * 2.3, -s * .55 + wig * s); g.lineTo(-s * 2.3, s * .55 + wig * s); g.fill();
        g.restore();
      }
      g.restore();
    }
    // a jellyfish: pulsing bell with a scalloped rim, glowing dots, oral arms and long tentacles
    function jelly(x, y, R, t, hue, al, beat) {
      const ph = t * 4.6, c = Math.pow(Math.max(0, Math.sin(ph)), 2), w = R * (1 - .13 * c), h = R * .78 * (1 + .1 * c);
      const [cA, cB] = hue ? ['255,140,230', '170,90,255'] : ['120,245,255', '90,140,255'];
      g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = al;
      const hs = R * (3.2 + beat * 1.5); g.globalAlpha = al * (.35 + beat * .4); g.drawImage(hue ? halo2 : halo, x - hs, y - hs * .8, hs * 2, hs * 2); g.globalAlpha = al;
      // tentacles
      g.lineCap = 'round';
      for (let i = 0; i < 12; i++) {
        const u = i / 11 - .5, bx = x + u * w * 1.7, by = y + h * .05, L0 = R * (2.2 + (i % 3) * .5);
        g.strokeStyle = `rgba(${i % 2 ? cA : cB},${.4 + beat * .3})`; g.lineWidth = Math.max(.8, R * .012); g.beginPath(); g.moveTo(bx, by);
        for (let k = 1; k <= 14; k++) { const s = k / 14; g.lineTo(bx + Math.sin(s * 4 - t * 3 + i) * R * .14 * s + u * R * .5 * s, by + s * L0 * (1 - c * .06)); }
        g.stroke();
      }
      // oral arms: frilly ribbons
      for (let i = 0; i < 4; i++) {
        const u = (i / 3 - .5) * .45; g.strokeStyle = `rgba(${cA},${.22 + beat * .3})`; g.lineWidth = R * .06 * (1 - i % 2 * .4); g.beginPath(); g.moveTo(x + u * w, y);
        for (let k = 1; k <= 14; k++) { const s = k / 14; g.lineTo(x + u * w * (1 - s * .5) + Math.sin(s * 9 - t * 2.4 + i * 2) * R * .07 * (.3 + s), y + s * R * (1.2 + (i % 2) * .4)); }
        g.stroke();
      }
      // the bell
      const bell = () => { g.beginPath(); g.moveTo(x - w, y); g.bezierCurveTo(x - w, y - h * 1.35, x + w, y - h * 1.35, x + w, y);
        for (let k = 16; k >= 0; k--) { const u = k / 16, bx = x - w + u * w * 2; g.lineTo(bx, y + Math.sin(u * Math.PI * 8) * R * .035 + R * .04 * Math.sin(u * Math.PI)); } g.closePath(); };
      const q = g.createRadialGradient(x, y - h * .5, R * .05, x, y - h * .2, R * 1.15); q.addColorStop(0, `rgba(240,255,255,${.75 + beat * .25})`); q.addColorStop(.35, `rgba(${cA},.42)`); q.addColorStop(.85, `rgba(${cB},.22)`); q.addColorStop(1, `rgba(${cB},.05)`);
      g.fillStyle = q; bell(); g.fill();
      g.strokeStyle = `rgba(${cA},.7)`; g.lineWidth = Math.max(1, R * .02); bell(); g.stroke();
      // inner rings (gonads)
      for (let i = 0; i < 4; i++) { const a = i / 4 * 6.283 + .785, px = x + Math.cos(a) * w * .24, py = y - h * .42 + Math.sin(a) * h * .16, s = R * .26 * (1 + beat * .5); g.globalAlpha = al * (.45 + beat * .5); g.drawImage(pink, px - s, py - s * .6, s * 2, s * 1.2); }
      g.globalAlpha = al;
      // glowing dots along the rim
      for (let k = 0; k < 14; k++) { const u = k / 13, bx = x - w + u * w * 2, by = y + R * .03 * Math.sin(u * Math.PI), s = R * (.07 + .05 * Math.sin(t * 6 + k)) * (1 + beat); g.drawImage(k % 2 ? dot : pink, bx - s, by - s, s * 2, s * 2); }
      g.restore();
    }
    function sonar(t) {
      g.save(); g.globalCompositeOperation = 'lighter';
      for (let k = 0; k < 3; k++) { const v = t - 2.2 - k * .3; if (v <= 0 || v > 2) continue; const R = J.r * .4 + ease(v / 1.8) * S * .9, a = (1 - cl(v / 2)) * .55; g.strokeStyle = `rgba(130,240,255,${a})`; g.lineWidth = S * .006 * (1 - v / 2) + 1; g.beginPath(); g.arc(J.x, J.jy, R, 0, 7); g.stroke(); }
      g.restore();
    }
    function draw(t, ex) {
      water(t); snow(t, ex);
      // two small jellies far away
      jelly(W * (P ? .16 : .2) + Math.sin(t * .6) * S * .02, H * (P ? .2 : .26) - t * S * .015, J.r * .32, t + 1.3, 1, .45 * cl((t - .3) / 1), 0);
      jelly(W * (P ? .86 : .8) + Math.sin(t * .5 + 2) * S * .02, H * (P ? .55 : .5) - t * S * .02, J.r * .4, t + .4, 1, .5 * cl((t - .5) / 1), 0);
      fish(t);
      const up = ease((t - .1) / 2.1), beat = t > 2.15 ? Math.exp(-(t - 2.2) * (t - 2.2) * 30) + .25 * Math.exp(-(t - 2.55) * (t - 2.55) * 40) : 0;
      J.jy = J.y + (1 - up) * H * .55 + Math.sin(t * 4.6 - 1.2) * S * .006 - (ex ? ex * ex * H * .2 : 0);
      jelly(J.x, J.jy, J.r, t, 0, cl(t / .8), beat);
      // A small bioluminescent Serein mark inside the bell.
      const q = easeIO((t - 2.1) / .9);
      g.save();g.shadowColor='#78f0ff';g.shadowBlur=lite?0:S*.014;
      drawSerein(g,J.x,J.jy-J.r*.4,J.r*1.0,q,'#efffff',ex?Math.max(0,1-ex*2):1);g.restore();
      sonar(t); bubbles(t, ex);
      const v = g.createRadialGradient(W / 2, H * .4, S * .35, W / 2, H * .45, Math.max(W, H) * .8); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,4,12,.6)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
      const fi = 1 - ease(t / .6); if (fi > 0) { g.fillStyle = `rgba(1,7,17,${fi})`; g.fillRect(0, 0, W, H); }
    }
    // exit: a giant air bubble swells from the jellyfish and pops the screen open; a rush of bubbles floats up over the app
    const RUSH = Array.from({ length: lite ? 70 : 140 }, (_, i) => { const r = rng(9000 + i); return { x: r(), d: r() * .35, v: .5 + r() * .9, s: .3 + r() * 1.1, w: r() * 6.28 }; });
    function exit(t, ex) {
      const cx = J.x, cy = J.jy - J.r * .35, D = Math.hypot(Math.max(cx, W - cx), Math.max(cy, H - cy)) * 1.12;
      const p = easeIO((ex - .05) / 1.3), R = J.r * 1.1 * ease(ex / .25) + p * D;
      const blob = k => { g.beginPath(); for (let i = 0; i <= 90; i++) { const a = i / 90 * 6.283, rr = R * k * (1 + (Math.sin(a * 3 + ex * 5) * .025 + Math.sin(a * 5 - ex * 7) * .015) * (1 - p * .6)); i ? g.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr) : g.moveTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr); } g.closePath(); };
      if (R > 1) {
        g.save(); g.globalCompositeOperation = 'destination-out'; blob(1); g.fillStyle = '#000'; g.fill(); g.restore();
        const k = 1 - p * .8; g.save(); g.globalCompositeOperation = 'lighter';
        blob(1); g.strokeStyle = `rgba(120,230,255,${.35 * k})`; g.lineWidth = S * .04 * k + 2; g.stroke();
        blob(1); g.strokeStyle = `rgba(235,255,255,${.85 * k})`; g.lineWidth = S * .005 + 1; g.stroke();
        g.strokeStyle = `rgba(255,255,255,${.7 * k})`; g.lineWidth = S * .012 * k + 1; g.lineCap = 'round'; g.beginPath(); g.arc(cx, cy, R * .9, -2.6, -1.9); g.stroke();
        g.strokeStyle = `rgba(255,170,240,${.4 * k})`; g.lineWidth = S * .006 * k + 1; g.beginPath(); g.arc(cx, cy, R * .93, .5, 1.3); g.stroke();
        g.restore();
      }
      g.save();
      for (const b of RUSH) {
        const u = ex - .1 - b.d; if (u <= 0) continue;
        const y = H + S * .05 - u * u * H * 1.1 * b.v - u * H * .25 * b.v, x = b.x * W + Math.sin(u * 6 + b.w) * S * .02, s = S * .02 * b.s * (1 + u * .3), al = cl(u * 4) * (1 - cl((u - 1) / .6));
        if (al <= 0 || y < -s) continue; g.globalAlpha = al * .85; g.drawImage(bub, x - s, y - s, s * 2, s * 2);
      }
      g.restore();
    }
    return { resize, draw, exit, len: 2.2 };
  }

  /* =================== СЕВЕРНОЕ СИЯНИЕ: звёздная ночь, занавесы сияния, горы, зеркальное озеро =================== */
  function aurora(ctx) {
    const { g, lite, el } = ctx, cv = g.canvas;
    el.insertAdjacentHTML('beforeend', `<div class="s2-txt" id="s2w"><div class="s2-word"><span>${LT('Serein')}</span></div><div class="s2-tag">aurora borealis · 69°N</div></div>`);
    const $ = s => el.querySelector(s);
    // one vertical ray of light: bright green foot, teal body, violet / pink top fading out
    const strip = document.createElement('canvas'); strip.width = 1; strip.height = 128;
    { const c = strip.getContext('2d'), q = c.createLinearGradient(0, 128, 0, 0); q.addColorStop(0, 'rgba(160,255,200,0)'); q.addColorStop(.08, 'rgba(190,255,215,1)'); q.addColorStop(.16, 'rgba(70,255,150,.85)'); q.addColorStop(.42, 'rgba(40,220,170,.45)'); q.addColorStop(.7, 'rgba(130,90,255,.28)'); q.addColorStop(.88, 'rgba(230,90,200,.12)'); q.addColorStop(1, 'rgba(230,90,200,0)'); c.fillStyle = q; c.fillRect(0, 0, 1, 128); }
    const off = document.createElement('canvas'), og = off.getContext('2d');
    const spark = glow('140,255,200', 16), sparkV = glow('190,140,255', 16);
    let W, H, S, P, L = {}, mt = null;
    function resize(w, h) {
      W = w; H = h; S = Math.min(W, H); P = H > W * 1.15;
      L.hy = H * (P ? .64 : .66);
      off.width = lite ? 150 : 220; off.height = Math.round(off.width * L.hy / W);
      mt = null;
      const wd = $('#s2w'); if (wd) wd.style.top = (L.hy + (H - L.hy) * (P ? .3 : .26)) + 'px';
    }
    function makeMountains() {
      const c = document.createElement('canvas'), d = Math.min(2, devicePixelRatio || 1); c.width = W * d | 0; c.height = L.hy * d | 0; const q = c.getContext('2d'); q.scale(d, d);
      // ranges by midpoint displacement: natural ridges, snow fading down the slopes
      const range = (seed, hk, top, mid, bot, snowK, n) => {
        const r = rng(seed), Hm = S * hk * (P ? 1.25 : 1), N = 1 << n, ys = new Float32Array(N + 1);
        ys[0] = .3 + r() * .3; ys[N] = .3 + r() * .3;
        for (let st = N; st > 1; st >>= 1) { const amp = Math.pow(st / N, .8) * .9; for (let i = st >> 1; i < N; i += st) ys[i] = (ys[i - (st >> 1)] + ys[i + (st >> 1)]) / 2 + (r() - .5) * amp; }
        let mn = 1e9, mx = -1e9; ys.forEach(v => { mn = Math.min(mn, v); mx = Math.max(mx, v); });
        const pt = i => [-20 + (W + 40) * i / N, L.hy - Hm * (.12 + .88 * (ys[i] - mn) / (mx - mn))];
        const gr = q.createLinearGradient(0, L.hy - Hm, 0, L.hy); gr.addColorStop(0, top); gr.addColorStop(snowK, mid); gr.addColorStop(1, bot); q.fillStyle = gr;
        q.beginPath(); q.moveTo(-20, L.hy + 2); for (let i = 0; i <= N; i++) q.lineTo(...pt(i)); q.lineTo(W + 20, L.hy + 2); q.fill();
        q.strokeStyle = 'rgba(170,255,220,.22)'; q.lineWidth = 1; q.beginPath(); for (let i = 0; i <= N; i++) i ? q.lineTo(...pt(i)) : q.moveTo(...pt(i)); q.stroke();
      };
      range(3, .3, '#d8eef2', '#3a5a72', '#0b1726', .36, P ? 6 : 7);
      range(8, .13, '#2a4458', '#0c1824', '#04090f', .5, P ? 5 : 6);
      // pine trees on the shore
      const r = rng(19); q.fillStyle = '#02060c';
      for (let x = -10; x < W + 10; x += S * (.008 + r() * .02)) { if (r() < .35) continue; const h = S * (.025 + r() * .05) * (P ? 1.2 : 1), w = h * .3; q.beginPath(); q.moveTo(x, L.hy - h); q.lineTo(x + w, L.hy + 1); q.lineTo(x - w, L.hy + 1); q.fill(); }
      q.fillRect(0, L.hy - S * .006, W, S * .008);
      return c;
    }
    // the curtains are computed per pixel into a small buffer (fast everywhere), then scaled up — the upscale makes them soft
    let SD = null, img = null;
    function lights(t, ex) {
      const ow = off.width, oh = off.height;
      if (!SD) SD = strip.getContext('2d').getImageData(0, 0, 1, 128).data;
      if (!img || img.width !== ow || img.height !== oh) img = og.createImageData(ow, oh);
      const D = img.data; D.fill(0);
      const flare = t > 2.15 ? Math.exp(-(t - 2.2) * 1.6) : 0;
      [[.0, .56, .3, .55, .22], [1.7, .38, .22, .36, -.16], [3.4, .76, .3, .42, .08]].forEach(([k, base, amp, hgt, sl], ci) => {
        const ap = ease((t - .2 - ci * .25) / 1.5) * (ex ? 1 + ex * 1.5 : 1); if (ap <= 0) return;
        for (let x = 0; x < ow; x++) {
          const u = x / ow, y = oh * (base + sl * (u - .5) + amp * .12 * Math.sin(u * 4.2 + t * .55 + k) + amp * .05 * Math.sin(u * 11 - t * .9 + k * 2) - (ex ? ex * ex * .5 : 0));
          const env = Math.pow(.5 + .5 * Math.sin(u * 3.1 + t * .35 + k * 1.9) * Math.sin(u * 1.7 - t * .2 + k), 1.6), ray = (.55 + .25 * Math.sin(u * 47 + t * 1.3 + k) + .2 * Math.sin(u * 113 - t * 2.1 + k * 3)) * (.25 + .95 * env);
          const wave = t > 2.15 ? Math.exp(-Math.pow((u - (t - 2.2) * 1.1 + .1) * 5, 2)) * flare * 1.6 : 0;
          const h = oh * hgt * (.45 + .55 * env + .1 * Math.sin(u * 29 + t)) * (.4 + .6 * ap), a = cl(ray * ap * .62 + wave * .5);
          const y0 = Math.max(0, Math.floor(y - h)), y1 = Math.min(oh - 1, Math.floor(y));
          for (let yy = y0; yy <= y1; yy++) { const si = (127 - Math.min(127, Math.floor((y - yy) / h * 128))) * 4, w = SD[si + 3] / 255 * a, i = (yy * ow + x) * 4; D[i] += SD[si] * w; D[i + 1] += SD[si + 1] * w; D[i + 2] += SD[si + 2] * w; D[i + 3] += 255 * w; }
        }
      });
      // additive colour was summed premultiplied; turn it back into straight alpha for putImageData
      for (let i = 0; i < D.length; i += 4) { const A = D[i + 3]; if (A > 0) { const k = 255 / Math.max(A, 1); D[i] = D[i] * k; D[i + 1] = D[i + 1] * k; D[i + 2] = D[i + 2] * k; } }
      og.putImageData(img, 0, 0);
    }
    function draw(t, ex) {
      const q = g.createLinearGradient(0, 0, 0, L.hy); q.addColorStop(0, '#01030c'); q.addColorStop(.55, '#04122a'); q.addColorStop(1, '#0a3440');
      g.fillStyle = q; g.fillRect(0, 0, W, L.hy + 1);
      // stars + a faint milky way
      const r = rng(13);
      for (let i = 0; i < (lite ? 120 : 240); i++) { const x = r() * W, y = r() * L.hy * .9, b = r(), a = (.25 + .75 * Math.abs(Math.sin(t * (.8 + r() * 2) + i))) * cl(t * 1.5) * (.4 + b * .6); g.fillStyle = `rgba(230,245,255,${a})`; const s = b > .93 ? 2 : 1.2; g.fillRect(x, y, s, s); }
      lights(t, ex);
      g.save(); g.globalCompositeOperation = 'lighter'; g.imageSmoothingEnabled = true; g.drawImage(off, 0, 0, W, L.hy); g.globalAlpha = .35; g.drawImage(off, -W * .02, -L.hy * .03, W * 1.04, L.hy * 1.06); g.restore();
      // a shooting star
      const ss = (t - 1.45) / .55; if (ss > 0 && ss < 1) { const x = W * (.78 - ss * .45), y = L.hy * (.1 + ss * .2), l = S * .18 * Math.sin(ss * Math.PI); g.save(); g.globalCompositeOperation = 'lighter'; const lq = g.createLinearGradient(x, y, x + l, y - l * .45); lq.addColorStop(0, 'rgba(255,255,255,.95)'); lq.addColorStop(1, 'rgba(160,255,220,0)'); g.strokeStyle = lq; g.lineWidth = 1.6; g.beginPath(); g.moveTo(x, y); g.lineTo(x + l, y - l * .45); g.stroke(); g.restore(); }
      if (!mt) mt = makeMountains(); g.drawImage(mt, 0, 0, W, L.hy);
      // the lake mirrors the sky in thin wavy slices
      const lh = H - L.hy;
      g.fillStyle = '#02070d'; g.fillRect(0, L.hy, W, lh);
      // the lake mirrors the aurora and the mountains, broken into wavy bands
      const rh = Math.min(lh, L.hy), oh = off.height, mh = mt.height, nb = lite ? 18 : 30;
      g.save();
      for (let i = 0; i < nb; i++) {
        const y = rh * i / nb, h = rh / nb + .6, dx = Math.sin(i * 1.7 + t * 2.2) * (1 + i * .25) + Math.sin(i * .5 - t) * 1.5, sy0 = L.hy - y - h;
        g.save(); g.translate(dx, L.hy + y + h); g.scale(1, -1);
        g.globalCompositeOperation = 'lighter'; g.globalAlpha = .5 * (1 - i / nb * .5); g.drawImage(off, 0, sy0 / L.hy * oh, off.width, h / L.hy * oh, 0, 0, W, h);
        g.globalCompositeOperation = 'source-over'; g.globalAlpha = .8; g.drawImage(mt, 0, sy0 / L.hy * mh, mt.width, h / L.hy * mh, 0, 0, W, h);
        g.restore();
      }
      g.restore();
      const lq = g.createLinearGradient(0, L.hy, 0, H); lq.addColorStop(0, 'rgba(2,8,14,.1)'); lq.addColorStop(1, 'rgba(2,8,14,.85)'); g.fillStyle = lq; g.fillRect(0, L.hy, W, lh);
      g.save(); g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < (lite ? 20 : 40); i++) { const r2 = rng(600 + i), y = L.hy + 3 + Math.pow(r2(), 1.5) * lh, x = ((r2() * W + t * (5 + r2() * 10)) % (W + 200)) - 100, w = 20 + r2() * 120 * (y - L.hy) / lh; g.fillStyle = `rgba(140,255,210,${.04 + .05 * r2()})`; g.fillRect(x, y, w, 1); }
      g.restore();
      const v = g.createRadialGradient(W / 2, H * .45, S * .4, W / 2, H / 2, Math.max(W, H) * .8); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.5)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
      const fi = 1 - ease(t / .7); if (fi > 0) { g.fillStyle = `rgba(1,3,12,${fi})`; g.fillRect(0, 0, W, H); }
    }
    // exit: the aurora pours down as a glowing wave from the top, and behind it is the app; sparks of light drift upward
    const SP = Array.from({ length: lite ? 80 : 160 }, (_, i) => { const r = rng(4400 + i); return { x: r(), d: r() * .9, v: .4 + r() * .8, s: .4 + r(), k: r() < .3, w: r() * 6.28 }; });
    function exit(t, ex) {
      const p = easeIO((ex - .05) / 1.35), M = H * 1.25, edge = x => M * p - H * .12 + Math.sin(x / W * 7 + ex * 3) * H * .035 + Math.sin(x / W * 17 - ex * 5) * H * .015;
      const path = () => { g.beginPath(); g.moveTo(-5, -5); g.lineTo(W + 5, -5); for (let x = W; x >= -10; x -= 10) g.lineTo(x, edge(x)); g.closePath(); };
      if (p > 0) {
        g.save(); g.globalCompositeOperation = 'destination-out'; path(); g.fillStyle = '#000'; g.fill(); g.restore();
        const k = 1 - p * .6; g.save(); g.globalCompositeOperation = 'lighter'; g.lineJoin = 'round';
        const curve = () => { g.beginPath(); for (let x = -10; x <= W + 10; x += 10) x > -10 ? g.lineTo(x, edge(x)) : g.moveTo(x, edge(x)); };
        curve(); g.strokeStyle = `rgba(150,90,255,${.35 * k})`; g.lineWidth = S * .09 * k + 2; g.stroke();
        curve(); g.strokeStyle = `rgba(80,255,170,${.6 * k})`; g.lineWidth = S * .025 * k + 2; g.stroke();
        curve(); g.strokeStyle = `rgba(230,255,240,${.9 * k})`; g.lineWidth = 1.5; g.stroke();
        g.restore();
      }
      g.save(); g.globalCompositeOperation = 'lighter';
      for (const s of SP) {
        const u = ex - .05 - s.d * .9; if (u <= 0) continue;
        const x = s.x * W + Math.sin(u * 3 + s.w) * S * .03, y0 = edge(x), y = y0 - u * S * .35 * s.v, al = cl(u * 4) * (1 - cl((u - .5) / .6)) * (.6 + .4 * Math.sin(u * 20 + s.w)); if (al <= 0) continue;
        const sz = S * .016 * s.s; g.globalAlpha = al; g.drawImage(s.k ? sparkV : spark, x - sz, y - sz, sz * 2, sz * 2);
      }
      g.restore();
    }
    return { resize, draw, exit, len: 2.2 };
  }

  /* =================== АЛАЯ ЛУНА: кровавая луна встаёт за тории, распускаются хиганбаны, луна бьётся как сердце =================== */
  function crimson(ctx) {
    const { g, lite, el } = ctx;
    el.insertAdjacentHTML('beforeend', `<div class="s2-txt" id="s2w"><div class="s2-word"><span>${LT('Serein')}</span></div><div class="s2-tag">blood moon · 彼岸花</div></div>`);
    const $ = s => el.querySelector(s);
    const EMB = glow('255,60,70', 16), EMBW = glow('255,200,170', 16), BLOOM = glow('255,40,60', 64);
    const beatAt = [2.2, 2.47], bump = t => beatAt.reduce((a, b, i) => a + (i ? .75 : 1) * Math.exp(-Math.pow((t - b) / .075, 2)), 0);
    // flowers: x 0..1, depth z (0 far … 1 near), height, sway phase, bloom delay
    const FL = Array.from({ length: lite ? 42 : 64 }, (_, i) => { const r = rng(700 + i), z = Math.pow(r(), .75); let x = r(); if (z > .62 && Math.abs(x - .5) < .2) x = x < .5 ? x - .22 : x + .22; return { x, z, h: .75 + r() * .5, ph: r() * 6.28, lean: (r() - .5) * .5, rot: r() * 6.28 }; }).sort((a, b) => a.z - b.z);
    FL.forEach(f => f.d = Math.abs(f.x - .5) * .9 + (1 - f.z) * .35);
    const EM = Array.from({ length: lite ? 50 : 90 }, (_, i) => { const r = rng(1900 + i); return { x: r(), s: .4 + r() * 1.1, v: .5 + r(), w: r() * 6.28, d: r() * 3.5, k: r() < .2 }; });
    let W, H, S, P, L = {}, moon = null, hills = null;
    function resize(w, h) {
      W = w; H = h; S = Math.min(W, H); P = H > W * 1.15;
      L.hy = H * (P ? .6 : .64); L.R = S * (P ? .27 : .22); L.mx = W / 2; L.my = H * (P ? .36 : .37);
      L.fh = H - L.hy; moon = null; hills = null;
      const wd = $('#s2w'); if (wd) wd.style.top = (P ? H * .74 : H * .75) + 'px';
    }
    function makeMoon() {
      const R = L.R, d = Math.min(2, devicePixelRatio || 1), c = document.createElement('canvas'); c.width = c.height = Math.ceil(R * 2 * d); const q = c.getContext('2d'); q.scale(d, d);
      q.save(); q.beginPath(); q.arc(R, R, R, 0, 6.2832); q.clip();
      let gr = q.createRadialGradient(R * .72, R * .66, R * .05, R, R, R); gr.addColorStop(0, '#ffe2d2'); gr.addColorStop(.25, '#ff9a78'); gr.addColorStop(.6, '#ee3a44'); gr.addColorStop(.88, '#a80f27'); gr.addColorStop(1, '#650517');
      q.fillStyle = gr; q.fillRect(0, 0, R * 2, R * 2);
      const r = rng(77);
      // maria: big soft dark seas
      for (let i = 0; i < 7; i++) { const x = R * (.45 + r() * 1.1), y = R * (.4 + r() * 1.1), s = R * (.18 + r() * .3), m = q.createRadialGradient(x, y, 0, x, y, s); m.addColorStop(0, 'rgba(110,4,22,.42)'); m.addColorStop(1, 'rgba(110,4,22,0)'); q.fillStyle = m; q.beginPath(); q.arc(x, y, s, 0, 6.2832); q.fill(); }
      // craters with a lit rim
      for (let i = 0; i < 26; i++) { const x = R * (.2 + r() * 1.6), y = R * (.2 + r() * 1.6), s = R * (.02 + Math.pow(r(), 2) * .09); if (Math.hypot(x - R, y - R) > R * .92) continue;
        q.fillStyle = 'rgba(120,6,26,.35)'; q.beginPath(); q.arc(x, y, s, 0, 6.2832); q.fill(); q.strokeStyle = 'rgba(255,190,170,.18)'; q.lineWidth = Math.max(.6, s * .18); q.beginPath(); q.arc(x - s * .12, y - s * .12, s, 2.4, 5.2); q.stroke(); }
      // limb darkening
      gr = q.createRadialGradient(R * .8, R * .75, R * .4, R, R, R * 1.02); gr.addColorStop(0, 'rgba(40,0,8,0)'); gr.addColorStop(1, 'rgba(40,0,8,.62)'); q.fillStyle = gr; q.fillRect(0, 0, R * 2, R * 2);
      q.restore(); return c;
    }
    function makeHills() {
      const d = Math.min(2, devicePixelRatio || 1), c = document.createElement('canvas'); c.width = W * d | 0; c.height = (L.hy + S * .06) * d | 0; const q = c.getContext('2d'); q.scale(d, d);
      const range = (seed, hk, col, n) => { const r = rng(seed), N = 1 << n, ys = new Float32Array(N + 1); ys[0] = r(); ys[N] = r();
        for (let st = N; st > 1; st >>= 1) { const amp = Math.pow(st / N, .9); for (let i = st >> 1; i < N; i += st) ys[i] = (ys[i - (st >> 1)] + ys[i + (st >> 1)]) / 2 + (r() - .5) * amp; }
        q.fillStyle = col; q.beginPath(); q.moveTo(-10, L.hy + S * .06); for (let i = 0; i <= N; i++) q.lineTo(-10 + (W + 20) * i / N, L.hy - S * hk * (.35 + .65 * Math.min(1, Math.max(0, ys[i])))); q.lineTo(W + 10, L.hy + S * .06); q.fill(); };
      range(5, .16, '#2a040b', P ? 6 : 7); range(9, .08, '#140205', P ? 5 : 6);
      // torii in front of the moon
      const R = L.R, cx = L.mx, base = L.hy + S * .03, top = L.my - R * 1.08, hgt = base - top, sp = R * 1.02, pw = R * .13;
      q.fillStyle = '#070102';
      const pillar = x => { q.beginPath(); q.moveTo(x - pw * .5, top + hgt * .12); q.lineTo(x + pw * .5, top + hgt * .12); q.lineTo(x + pw * .62, base); q.lineTo(x - pw * .62, base); q.fill(); };
      pillar(cx - sp); pillar(cx + sp);
      const kw = R * 1.55, kh = R * .14; // kasagi: the top beam, ends sweep up
      q.beginPath(); q.moveTo(cx - kw, top - kh * .9); q.quadraticCurveTo(cx, top + kh * .55, cx + kw, top - kh * .9); q.lineTo(cx + kw * .97, top + kh * .25); q.quadraticCurveTo(cx, top + kh * 1.6, cx - kw * .97, top + kh * .25); q.fill();
      q.fillRect(cx - kw * .86, top + kh * .9, kw * 1.72, kh * .75); // shimaki
      q.fillRect(cx - kw * .8, top + hgt * .27, kw * 1.6, kh * .8); // nuki
      q.fillRect(cx - pw * .4, top + kh * 1.5, pw * .8, hgt * .27 - kh * 1.4); // gakuzuka
      return c;
    }
    function flower(f, t, beat) {
      const grow = ease((t - .55 - f.d * .9) / 1.0); if (grow <= 0) return;
      const open = back((t - 1.15 - f.d * .95) / .85), z = f.z, sc = S * (.05 + z * .2) * f.h * (P ? 1.1 : 1);
      const bx = f.x * W, by = L.hy + Math.pow(z, 1.25) * L.fh * .98 + S * .01, sway = Math.sin(t * 1.25 + f.ph) * sc * .05 + f.lean * sc * .3;
      const hx = bx + sway, hy = by - sc * grow;
      g.strokeStyle = z < .4 ? '#1e0306' : '#2c060b'; g.lineWidth = Math.max(.8, sc * .022); g.beginPath(); g.moveTo(bx, by); g.quadraticCurveTo(bx + sway * .2, by - sc * grow * .55, hx, hy); g.stroke();
      if (open <= 0) return;
      const o = Math.max(0, open), rr = sc * .2 * o, br = (.5 + .5 * z) * (1 + beat * .8);
      g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = Math.min(1, (z > .7 ? .2 : .32) * o * br); g.drawImage(BLOOM, hx - rr * 2.6, hy - rr * 2.6, rr * 5.2, rr * 5.2); g.restore();
      const cr = z < .35 ? [150, 14, 32] : z < .7 ? [220, 26, 48] : [255, 40, 64];
      // stamens: long curved threads with pollen tips
      g.lineWidth = Math.max(.5, sc * .009); g.strokeStyle = `rgb(${cr[0]},${cr[1] + 20},${cr[2] + 16})`; g.beginPath();
      const tips = [];
      for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * .38 + Math.sin(f.rot + i) * .05, l = rr * (2.2 + (i & 1) * .4), ex = hx + Math.cos(a) * l * 1.1, ey = hy + Math.sin(a) * l - rr * .35;
        g.moveTo(hx, hy); g.quadraticCurveTo(hx + Math.cos(a) * l * .5, hy + Math.sin(a) * l * .8 - rr * .5, ex, ey); tips.push(ex, ey); }
      g.stroke();
      // petals: six narrow ribbons curling back
      g.lineWidth = Math.max(1, sc * .034); g.strokeStyle = `rgb(${cr[0]},${cr[1]},${cr[2]})`; g.beginPath();
      for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (i - 2.5) * .66 + f.rot * .05, c = Math.cos(a), s = Math.sin(a), l = rr * 1.05;
        g.moveTo(hx, hy); g.quadraticCurveTo(hx + c * l * .8 - s * rr * .3, hy + s * l * .8 + c * rr * .3, hx + c * l, hy + s * l + rr * .25); g.quadraticCurveTo(hx + c * l * 1.15, hy + s * l + rr * .55, hx + c * l * .9, hy + s * l + rr * .6); }
      g.stroke();
      g.fillStyle = z < .5 ? 'rgba(255,150,130,.7)' : '#ffc0ae'; const ds = Math.max(.7, sc * .012);
      for (let i = 0; i < tips.length; i += 2) g.fillRect(tips[i] - ds, tips[i + 1] - ds, ds * 2, ds * 2);
    }
    function draw(t, ex) {
      const rise = ease((t - .1) / 2.0), beat = bump(t), my = L.hy + L.R * 1.15 - (L.hy + L.R * 1.15 - L.my) * rise;
      // sky
      let q = g.createLinearGradient(0, 0, 0, L.hy); q.addColorStop(0, '#030002'); q.addColorStop(.55, '#14020a'); q.addColorStop(1, '#43070f'); g.fillStyle = q; g.fillRect(0, 0, W, L.hy + 1);
      const r = rng(21);
      for (let i = 0; i < (lite ? 90 : 170); i++) { const x = r() * W, y = r() * L.hy * .85, b = r(), a = (.2 + .6 * Math.abs(Math.sin(t * (.6 + r() * 1.5) + i))) * cl(t * 1.2) * (.35 + b * .65) * cl(Math.hypot(x - L.mx, y - my) / (L.R * 2.4) - .4); g.fillStyle = `rgba(255,${200 + b * 40 | 0},${200 + b * 40 | 0},${a})`; g.fillRect(x, y, b > .94 ? 1.8 : 1.1, b > .94 ? 1.8 : 1.1); }
      // moon glow, the moon, its halo — it beats with the heart
      const k = 1 + beat * .045, R = L.R * k;
      g.save(); g.globalCompositeOperation = 'lighter';
      const hg = g.createRadialGradient(L.mx, my, R * .9, L.mx, my, R * (4.2 + beat * .8)); hg.addColorStop(0, `rgba(255,50,60,${.32 * rise + .25 * beat})`); hg.addColorStop(.35, `rgba(200,20,45,${.12 * rise + .08 * beat})`); hg.addColorStop(1, 'rgba(120,0,20,0)'); g.fillStyle = hg; g.fillRect(0, 0, W, L.hy + S * .05);
      g.restore();
      if (!moon) moon = makeMoon(); g.save(); g.globalAlpha = cl(t * 2); g.drawImage(moon, L.mx - R, my - R, R * 2, R * 2); g.restore();
      g.save(); g.globalCompositeOperation = 'lighter'; g.globalAlpha = .18 + .5 * beat; g.drawImage(BLOOM, L.mx - R * 1.9, my - R * 1.9, R * 3.8, R * 3.8); g.restore();
      // thin clouds sliding over the moon
      for (let i = 0; i < 4; i++) { const cr = rng(40 + i), w = S * (.5 + cr() * .5), y = L.my + (cr() - .5) * L.R * 1.6, x = ((cr() * W + t * S * (.02 + cr() * .03)) % (W + w * 2)) - w;
        g.save(); g.translate(x, y); g.scale(1, .09 + cr() * .05); const cg = g.createRadialGradient(0, 0, 0, 0, 0, w * .5); cg.addColorStop(0, 'rgba(18,0,4,.6)'); cg.addColorStop(1, 'rgba(18,0,4,0)'); g.fillStyle = cg; g.beginPath(); g.arc(0, 0, w * .5, 0, 6.2832); g.fill(); g.restore(); }
      if (!hills) hills = makeHills(); g.drawImage(hills, 0, 0, W, hills.height / Math.min(2, devicePixelRatio || 1));
      // ground + red mist on the horizon
      q = g.createLinearGradient(0, L.hy, 0, H); q.addColorStop(0, '#120206'); q.addColorStop(1, '#040001'); g.fillStyle = q; g.fillRect(0, L.hy + S * .03, W, H);
      g.save(); g.globalCompositeOperation = 'lighter';
      for (let i = 0; i < 5; i++) { const mr = rng(90 + i), w = W * (.5 + mr()), x = ((mr() * W + t * S * .025 * (mr() - .4)) % (W + w)) - w * .3, y = L.hy + (mr() - .3) * S * .1;
        g.save(); g.translate(x + w / 2, y); g.scale(1, .16); const fg = g.createRadialGradient(0, 0, 0, 0, 0, w * .5); fg.addColorStop(0, `rgba(255,40,60,${.11 * rise})`); fg.addColorStop(1, 'rgba(255,40,60,0)'); g.fillStyle = fg; g.beginPath(); g.arc(0, 0, w * .5, 0, 6.2832); g.fill(); g.restore(); }
      g.restore();
      // the higanbana field opens from the centre outward
      g.lineCap = 'round'; g.lineJoin = 'round';
      for (const f of FL) flower(f, t, beat);
      // The Serein mark is traced in moonlight; no legacy ECG overlay.
      const bq = easeIO((t - 1.85) / 1.15);
      g.save();g.shadowColor='#ff5367';g.shadowBlur=lite?0:S*.025;
      drawSerein(g,L.mx,my,L.R*2.05,bq,'#ffe5df',ex?Math.max(0,1-ex*1.5):1);g.restore();
      // embers drifting up
      g.save(); g.globalCompositeOperation = 'lighter';
      for (const e of EM) { const u = t - .6 - e.d * .5; if (u <= 0) continue; const y = H + S * .02 - u * S * .16 * e.v - (ex ? ex * ex * S * .3 : 0), x = e.x * W + Math.sin(u * 1.6 + e.w) * S * .03; if (y < L.hy - S * .25) continue;
        const a = cl(u * 2) * (.5 + .5 * Math.sin(u * 5 + e.w)) * (1 - cl((L.hy - y) / (S * .25) + .2)), sz = S * .012 * e.s * (1 + beat * .6); g.globalAlpha = cl(a); g.drawImage(e.k ? EMBW : EMB, x - sz, y - sz, sz * 2, sz * 2); }
      g.restore();
      // flash on the first beat
      const fl = Math.exp(-Math.pow((t - 2.2) / .09, 2)) * .22; if (fl > .005) { g.fillStyle = `rgba(255,60,70,${fl})`; g.fillRect(0, 0, W, H); }
      const v = g.createRadialGradient(W / 2, H * .45, S * .35, W / 2, H / 2, Math.max(W, H) * .78); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(0,0,0,.6)'); g.fillStyle = v; g.fillRect(0, 0, W, H);
      const tx = g.createLinearGradient(0, H * (P ? .66 : .68), 0, H * (P ? .86 : .88)); tx.addColorStop(0, 'rgba(4,0,1,0)'); tx.addColorStop(.5, 'rgba(4,0,1,.5)'); tx.addColorStop(1, 'rgba(4,0,1,0)'); g.fillStyle = tx; g.fillRect(0, H * .66, W, H * .22);
      const fi = 1 - ease(t / .6); if (fi > 0) { g.fillStyle = `rgba(3,0,2,${fi})`; g.fillRect(0, 0, W, H); }
      L.cy = my;
    }
    // exit: the moon opens — a crimson ring grows from it and the app appears inside; red petals fly out over the app
    const PT = Array.from({ length: lite ? 90 : 160 }, (_, i) => { const r = rng(5200 + i); return { a: r() * 6.2832, d: r() * .2, v: .6 + r() * 1.2, s: .5 + r(), c: r(), w: r() * 6.28 }; });
    function exit(t, ex) {
      const x0 = L.mx, y0 = L.cy || L.my, D = Math.hypot(Math.max(x0, W - x0), Math.max(y0, H - y0)) * 1.1;
      const p = easeIO((ex - .08) / 1.15), R = L.R * .97 * ease(ex / .2) + p * D;
      const fl = cl(ex / .08) * (1 - cl((ex - .08) / .45)); if (fl > 0) { g.save(); g.globalCompositeOperation = 'lighter'; const fg = g.createRadialGradient(x0, y0, 0, x0, y0, D * .7); fg.addColorStop(0, `rgba(255,220,210,${.85 * fl})`); fg.addColorStop(.3, `rgba(255,40,60,${.45 * fl})`); fg.addColorStop(1, 'rgba(255,0,40,0)'); g.fillStyle = fg; g.fillRect(0, 0, W, H); g.restore(); }
      if (R > 1) { g.save(); g.globalCompositeOperation = 'destination-out'; g.beginPath(); g.arc(x0, y0, R, 0, 6.2832); g.fillStyle = '#000'; g.fill(); g.restore(); }
      g.save(); g.globalCompositeOperation = 'lighter';
      if (R > 1) { const k = 1 - p;
        g.lineWidth = S * .06 * k + 2; g.strokeStyle = `rgba(255,30,60,${.5 * k})`; g.beginPath(); g.arc(x0, y0, R * .97, 0, 6.2832); g.stroke();
        g.lineWidth = S * .014 * k + 1; g.strokeStyle = `rgba(255,120,110,${.85 * k})`; g.beginPath(); g.arc(x0, y0, R, 0, 6.2832); g.stroke();
        g.lineWidth = 1.5; g.strokeStyle = `rgba(255,235,225,${.9 * k})`; g.beginPath(); g.arc(x0, y0, R * 1.005, 0, 6.2832); g.stroke(); }
      g.lineCap = 'round';
      for (const s of PT) { const u = ex - .1 - s.d; if (u <= 0) continue;
        const r1 = L.R * .8 + Math.pow(u, 1.5) * D * 1.15 * s.v, r0 = Math.max(0, r1 - S * (.05 + u * .3) * s.v), al = cl(u * 6) * (1 - cl((u - .5) / .7)); if (al <= 0) continue;
        const a = s.a + Math.sin(u * 3 + s.w) * .12 * u, col = s.c < .62 ? '255,40,64' : s.c < .88 ? '255,140,110' : '255,236,228';
        g.strokeStyle = `rgba(${col},${.85 * al})`; g.lineWidth = S * .0045 * s.s; g.beginPath(); g.moveTo(x0 + Math.cos(a) * r0, y0 + Math.sin(a) * r0); g.lineTo(x0 + Math.cos(a) * r1, y0 + Math.sin(a) * r1); g.stroke();
        if (s.c < .3) { const sz = S * .012 * s.s; g.globalAlpha = al; g.drawImage(EMB, x0 + Math.cos(a) * r1 - sz, y0 + Math.sin(a) * r1 - sz, sz * 2, sz * 2); g.globalAlpha = 1; } }
      g.restore();
    }
    return { resize, draw, exit, len: 2.2 };
  }

  /* =================== ЗВУК: «Япония» — кото, фурин, ветер, поющая чаша (синтез, без файлов) =================== */
  // one function schedules everything from t0 on any AudioContext — live, and offline when the Android video gets its soundtrack
  function noiseBuf(ac, sec) { const b = ac.createBuffer(1, Math.ceil(ac.sampleRate * sec), ac.sampleRate), d = b.getChannelData(0); let s = 11; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = s / 1073741823.5 - 1; } return b; }
  // Karplus–Strong plucked string: sounds like a koto/shamisen string
  function pluck(ac, f, sec = 2.6, bright = .5, damp = .996) {
    const sr = ac.sampleRate, n = Math.ceil(sr * sec), b = ac.createBuffer(1, n, sr), d = b.getChannelData(0), N = Math.max(2, Math.round(sr / f)), ring = new Float32Array(N);
    let s = Math.round(f * 7) + 3, lp = 0;
    for (let i = 0; i < N; i++) { s = (s * 16807) % 2147483647; const w = s / 1073741823.5 - 1; lp += (w - lp) * bright; ring[i] = lp; }
    let k = 0, prev = 0;
    for (let i = 0; i < n; i++) { const cur = ring[k], nx = ring[(k + 1) % N], v = damp * .5 * (cur + nx); ring[k] = v; d[i] = cur * (i < 40 ? i / 40 : 1); prev = cur; k = (k + 1) % N; }
    return b;
  }
  function japanSound(ac, out, t0) {
    const sr = ac.sampleRate, master = ac.createGain(); master.gain.value = .5;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -10; comp.ratio.value = 2.5; comp.attack.value = .01; comp.release.value = .3; master.connect(comp); comp.connect(out);
    // small hall reverb from a generated impulse response
    const ir = ac.createBuffer(2, Math.ceil(sr * 2.6), sr);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let s = 97 + c * 31; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = (s / 1073741823.5 - 1) * Math.exp(-i / sr / .75) * .5; } }
    const verb = ac.createConvolver(); verb.buffer = ir; const wet = ac.createGain(); wet.gain.value = .42; verb.connect(wet); wet.connect(master);
    const bus = ac.createGain(); bus.connect(master); bus.connect(verb);
    const pan = (x) => { if (!ac.createStereoPanner) return bus; const p = ac.createStereoPanner(); p.pan.value = x; p.connect(bus); return p; };
    const env = (g, at, peak, a, d) => { g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at + a); g.gain.setTargetAtTime(0, at + a, d / 4); };
    // koto notes (D miyako-bushi: D E♭ G A B♭)
    const koto = (f, at, vol = .5, p = 0, sec = 2.4) => { const src = ac.createBufferSource(); src.buffer = pluck(ac, f, sec, .3, .9965); const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 90; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 4200; lp.Q.value = .5; const g = ac.createGain(); g.gain.value = vol * .62; src.connect(hp); hp.connect(lp); lp.connect(g); g.connect(pan(p)); src.start(at); };
    // wind chime (fūrin): glassy inharmonic partials
    const furin = (f, at, vol = .08, p = 0) => { const o = pan(p); [[1, 1], [2.32, .5], [4.25, .28], [6.63, .14]].forEach(([m, a], i) => { const os = ac.createOscillator(), g = ac.createGain(); g.gain.value = 0; os.type = 'sine'; os.frequency.value = f * m * (1 + (i ? .002 : 0)); os.connect(g); g.connect(o); env(g, at, vol * a, .004, 2.2 / (1 + i * .6)); os.start(at); os.stop(at + 3); }); };
    // singing bowl (rin)
    const rin = (f, at, vol = .14) => { [[1, 1, 0], [1.004, .6, 0], [2.76, .35, 0], [5.4, .14, 0], [8.93, .05, 0]].forEach(([m, a], i) => { const os = ac.createOscillator(), g = ac.createGain(); g.gain.value = 0; os.type = 'sine'; os.frequency.value = f * m; os.connect(g); g.connect(bus); env(g, at, vol * a, .006, 3.4 / (1 + i * .5)); os.start(at); os.stop(at + 4.5); }); };
    const noise = noiseBuf(ac, 4.6);
    // wind through the night
    { const n = ac.createBufferSource(); n.buffer = noise; const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = .8; bp.frequency.setValueAtTime(380, t0); bp.frequency.linearRampToValueAtTime(900, t0 + 1.8); bp.frequency.linearRampToValueAtTime(520, t0 + 4.2);
      const g = ac.createGain(); g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.05, t0 + 1); g.gain.linearRampToValueAtTime(.035, t0 + 3); g.gain.linearRampToValueAtTime(0, t0 + 4.3); n.connect(bp); bp.connect(g); g.connect(bus); n.start(t0); n.stop(t0 + 4.5); }
    // the brush stroke of the ensō
    { const n = ac.createBufferSource(); n.buffer = noise; const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.4; bp.frequency.setValueAtTime(1300, t0 + .95); bp.frequency.linearRampToValueAtTime(3200, t0 + 2.1);
      const g = ac.createGain(); g.gain.value = 0; g.gain.setValueAtTime(0, t0 + .95); g.gain.linearRampToValueAtTime(.035, t0 + 1.15); g.gain.linearRampToValueAtTime(.018, t0 + 1.9); g.gain.linearRampToValueAtTime(0, t0 + 2.25); n.connect(bp); bp.connect(g); g.connect(pan(.2)); n.start(t0 + .9, .8); n.stop(t0 + 2.4); }
    furin(2093, t0 + .3, .075, -.4); furin(2794, t0 + .62, .05, .45);
    const D4 = 293.66, Eb4 = 311.13, G4 = 392, A4 = 440, Bb4 = 466.16, D5 = 587.33;
    [[D4, .95, -.3], [Eb4, 1.13, -.15], [G4, 1.31, 0], [A4, 1.49, .15], [Bb4, 1.67, .3], [A4, 1.82, .2], [D5, 1.98, 0]].forEach(([f, at, p], i) => koto(f, t0 + at, i === 6 ? .6 : .42, p));
    koto(146.83, t0 + 2.18, .5, -.1, 3); koto(220, t0 + 2.2, .32, .1, 3);
    // the seal stamp: a soft wooden knock + the bowl
    { const at = t0 + 2.78, os = ac.createOscillator(), g = ac.createGain(); os.type = 'sine'; os.frequency.setValueAtTime(150, at); os.frequency.exponentialRampToValueAtTime(58, at + .14); os.connect(g); g.connect(bus); env(g, at, .32, .004, .3); os.start(at); os.stop(at + .5);
      const n = ac.createBufferSource(); n.buffer = noise; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 1800; const gn = ac.createGain(); n.connect(lp); lp.connect(gn); gn.connect(bus); env(gn, at, .12, .002, .06); n.start(at, 2); n.stop(at + .15); }
    rin(D5, t0 + 2.8, .12);
    furin(3136, t0 + 3.0, .03, .5); furin(2349, t0 + 3.25, .025, -.5);
    // a long, soft ending instead of a cut: everything melts away over ~1.2 s
    master.gain.setValueAtTime(.5, t0 + 3.0); master.gain.setTargetAtTime(0, t0 + 3.0, .42);
    return master;
  }
  /* =================== ЗВУК: «Алая луна» — гул и ветер, удары тайко, кото (лад мияко-буси), сердцебиение, колокольчики (синтез) =================== */
  function crimsonIR(ac, sec, dec) { const sr = ac.sampleRate, n = Math.ceil(sr * sec), b = ac.createBuffer(2, n, sr); let s = 7; for (let c = 0; c < 2; c++) { const d = b.getChannelData(c); for (let i = 0; i < n; i++) { s = (s * 16807) % 2147483647; d[i] = (s / 1073741823.5 - 1) * Math.pow(1 - i / n, dec); } } return b; }
  function crimsonSound(ac, out, t0) {
    const master = ac.createGain(); master.gain.value = .4;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -12; comp.ratio.value = 3; comp.attack.value = .005; comp.release.value = .25; master.connect(comp); comp.connect(out);
    const rv = ac.createConvolver(); rv.buffer = crimsonIR(ac, 3, 2.4); const rg = ac.createGain(); rg.gain.value = .32; rv.connect(rg); rg.connect(comp);
    const bus = (wet = .5, pan = 0) => { const gn = ac.createGain(); let o = gn; if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = pan; gn.connect(p); o = p; } o.connect(master); const s = ac.createGain(); s.gain.value = wet; o.connect(s); s.connect(rv); return gn; };
    const env = (gp, at, a, peak, hold, rel) => { gp.setValueAtTime(0, at); gp.linearRampToValueAtTime(peak, at + a); gp.setValueAtTime(peak, at + a + hold); gp.exponentialRampToValueAtTime(.0001, at + a + hold + rel); };
    // drone: low D + A, the filter opens while the moon rises
    const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.Q.value = 2; lp.frequency.setValueAtTime(110, t0); lp.frequency.exponentialRampToValueAtTime(900, t0 + 2.2); lp.frequency.exponentialRampToValueAtTime(400, t0 + 4.4);
    const dg = ac.createGain(); dg.gain.setValueAtTime(0, t0); dg.gain.linearRampToValueAtTime(.12, t0 + 1.6); dg.gain.setValueAtTime(.12, t0 + 2.6); dg.gain.exponentialRampToValueAtTime(.0001, t0 + 4.5); lp.connect(dg); dg.connect(bus(.4));
    [[36.71, -8], [36.71, 8], [55, -5], [73.42, 6]].forEach(([f, dt]) => { const o = ac.createOscillator(); o.type = 'sawtooth'; o.frequency.value = f; o.detune.value = dt; o.connect(lp); o.start(t0); o.stop(t0 + 4.6); });
    // night wind
    const nz = ac.createBufferSource(); nz.buffer = noiseBuf(ac, 4.6); const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = 1.4; bp.frequency.setValueAtTime(300, t0); bp.frequency.exponentialRampToValueAtTime(1300, t0 + 1.8); bp.frequency.exponentialRampToValueAtTime(500, t0 + 4.4);
    const ng = ac.createGain(); ng.gain.setValueAtTime(0, t0); ng.gain.linearRampToValueAtTime(.05, t0 + 1.2); ng.gain.exponentialRampToValueAtTime(.0001, t0 + 4.4); nz.connect(bp); bp.connect(ng); ng.connect(bus(.6)); nz.start(t0); nz.stop(t0 + 4.6);
    // taiko: a deep drum when the moon starts to rise, a softer one halfway
    const taiko = (at, v) => { const o = ac.createOscillator(), e = ac.createGain(); o.frequency.setValueAtTime(82, at); o.frequency.exponentialRampToValueAtTime(40, at + .45); env(e.gain, at, .004, v, .02, 1.1); o.connect(e); e.connect(bus(.55)); o.start(at); o.stop(at + 1.3);
      const c = ac.createBufferSource(); c.buffer = noiseBuf(ac, .2); const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = 900; const ce = ac.createGain(); env(ce.gain, at, .002, v * .35, .005, .08); c.connect(f); f.connect(ce); ce.connect(bus(.5)); c.start(at); c.stop(at + .2); };
    taiko(t0 + .22, .8); taiko(t0 + 1.25, .45);
    // koto phrase, miyako-bushi scale (D Eb G A Bb)
    [[.72, 293.66, -.3], [.98, 440, .2], [1.22, 466.16, .35], [1.5, 440, -.1], [1.78, 392, -.35], [2.2, 587.33, 0], [2.2, 293.66, 0]].forEach(([at, f, pan], i) => { const s = ac.createBufferSource(); s.buffer = pluck(ac, f, 2.6, .45, .9965); const e = ac.createGain(); e.gain.value = i > 4 ? .2 : .26; s.connect(e); e.connect(bus(.55, pan)); s.start(t0 + at); });
    // the heartbeat (lub-dub) with the pulse line
    [[2.2, .95], [2.47, .7]].forEach(([at, v]) => { const o = ac.createOscillator(), e = ac.createGain(); o.frequency.setValueAtTime(64, t0 + at); o.frequency.exponentialRampToValueAtTime(38, t0 + at + .16); env(e.gain, t0 + at, .006, v, .01, .3); o.connect(e); e.connect(bus(.3)); o.start(t0 + at); o.stop(t0 + at + .45); });
    // a rising swell into the beat, then chimes
    const sw = ac.createBufferSource(); sw.buffer = noiseBuf(ac, .8); const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.setValueAtTime(1500, t0 + 1.45); hp.frequency.exponentialRampToValueAtTime(6000, t0 + 2.2); const se = ac.createGain(); se.gain.setValueAtTime(0, t0 + 1.45); se.gain.exponentialRampToValueAtTime(.06, t0 + 2.18); se.gain.exponentialRampToValueAtTime(.0001, t0 + 2.3); sw.connect(hp); hp.connect(se); se.connect(bus(.7)); sw.start(t0 + 1.45); sw.stop(t0 + 2.3);
    [[2.2, 1760, .05], [2.22, 2349.3, .035], [2.48, 2637, .03], [2.75, 3520, .02], [3.05, 2349.3, .022]].forEach(([at, f, v], i) => { [1, 2.76, 5.4].forEach((m, j) => { const o = ac.createOscillator(), e = ac.createGain(); o.frequency.value = f * m; env(e.gain, t0 + at, .003, v / (j + 1), 0, 1.8 / (j + 1)); o.connect(e); e.connect(bus(.8, (i % 2 ? .4 : -.4))); o.start(t0 + at); o.stop(t0 + at + 2); }); });
    // a dark pad holds the end
    [146.83, 220, 311.13].forEach((f, i) => { const o = ac.createOscillator(), e = ac.createGain(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = i * 4 - 4; e.gain.setValueAtTime(0, t0 + 2.2); e.gain.linearRampToValueAtTime(.035, t0 + 2.9); e.gain.exponentialRampToValueAtTime(.0001, t0 + 4.6); o.connect(e); e.connect(bus(.7)); o.start(t0 + 2.2); o.stop(t0 + 4.6); });
    master.gain.setValueAtTime(.4, t0 + 3.2); master.gain.setTargetAtTime(0, t0 + 3.2, .45);
    return master;
  }
  /* =================== ЗВУК: «Новый год» — тиканье часов, колокол в полночь, музыкальная шкатулка, салют =================== */
  function newyearSound(ac, out, t0) {
    const sr = ac.sampleRate, master = ac.createGain(); master.gain.value = .5;
    const comp = ac.createDynamicsCompressor(); comp.threshold.value = -12; comp.ratio.value = 2.5; comp.attack.value = .005; comp.release.value = .25; master.connect(comp); comp.connect(out);
    const ir = ac.createBuffer(2, Math.ceil(sr * 2.8), sr);
    for (let c = 0; c < 2; c++) { const d = ir.getChannelData(c); let s = 53 + c * 17; for (let i = 0; i < d.length; i++) { s = (s * 16807) % 2147483647; d[i] = (s / 1073741823.5 - 1) * Math.exp(-i / sr / .9) * .5; } }
    const verb = ac.createConvolver(); verb.buffer = ir; const wet = ac.createGain(); wet.gain.value = .45; verb.connect(wet); wet.connect(master);
    const bus = ac.createGain(); bus.connect(master); bus.connect(verb);
    const pan = x => { if (!ac.createStereoPanner) return bus; const p = ac.createStereoPanner(); p.pan.value = x; p.connect(bus); return p; };
    const env = (g, at, peak, a, d) => { g.gain.setValueAtTime(0, at); g.gain.linearRampToValueAtTime(peak, at + a); g.gain.setTargetAtTime(0, at + a, d / 4); };
    const tone = (f, at, vol, dec, o = bus, type = 'sine') => { const os = ac.createOscillator(), g = ac.createGain(); g.gain.value = 0; os.type = type; os.frequency.value = f; os.connect(g); g.connect(o); env(g, at, vol, .004, dec); os.start(at); os.stop(at + dec * 1.6 + .1); };
    const noise = noiseBuf(ac, 4.6), R = rng(2027);
    const burst = (at, dur, vol, type, f, q, o = bus) => { const n = ac.createBufferSource(); n.buffer = noise; const fl = ac.createBiquadFilter(); fl.type = type; fl.frequency.value = f; fl.Q.value = q; const g = ac.createGain(); g.gain.value = 0; n.connect(fl); fl.connect(g); g.connect(o); env(g, at, vol, .002, dur); n.start(at, R() * 3); n.stop(at + dur * 1.6 + .05); };
    // night air
    { const n = ac.createBufferSource(); n.buffer = noise; const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 700; const g = ac.createGain(); g.gain.value = 0; g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(.025, t0 + .8); g.gain.linearRampToValueAtTime(.015, t0 + 3); n.connect(lp); lp.connect(g); g.connect(bus); n.start(t0); n.stop(t0 + 4.5); }
    // the clock: five ticks of the second hand (the same moments as in the picture)
    for (let k = 0; k < 5; k++) { const at = t0 + .8 + k * .24; burst(at, .03, .32, 'bandpass', 3200, 6, pan(.08)); tone(1900, at, .09, .05); tone(950, at, .05, .06); }
    // midnight: a warm bell (hum, prime, tierce, quint, nominal)
    const MID = t0 + 2.0, B = 196;
    [[.5, .35, 3.4], [1, .5, 2.8], [1.19, .26, 2.2], [1.5, .2, 1.8], [2, .26, 1.6], [2.66, .1, 1.1], [3.01, .07, .9]].forEach(([m, a, d]) => tone(B * m, MID, a * .22, d));
    burst(MID, .05, .06, 'lowpass', 2500, .7);
    // a music box sparkles out of the bell (G major)
    const G5 = 783.99, B5 = 987.77, D6 = 1174.66, G6 = 1567.98, Fs6 = 1479.98, A6 = 1760, E6 = 1318.51;
    [[G5, .2], [B5, .36], [D6, .52], [G6, .68], [Fs6, .84], [D6, .98], [E6, 1.12], [A6, 1.26], [G6, 1.42]].forEach(([f, dt], i) => { const o = pan(((i % 3) - 1) * .35), at = MID + dt; tone(f, at, .07, 1.1, o); tone(f * 4, at, .018, .25, o); tone(f * 2.01, at, .012, .5, o); });
    // fireworks: soft distant thumps and a crackle of glitter (same times as the bursts)
    [[.05, 0, 1], [.45, -.6, .7], [.75, .6, .75], [1.2, -.35, .55], [1.45, .3, .6]].forEach(([dt, p, v]) => {
      const at = MID + dt, o = pan(p);
      { const os = ac.createOscillator(), g = ac.createGain(); g.gain.value = 0; os.type = 'sine'; os.frequency.setValueAtTime(110, at); os.frequency.exponentialRampToValueAtTime(42, at + .25); os.connect(g); g.connect(o); env(g, at, .11 * v, .006, .5); os.start(at); os.stop(at + .9); }
      burst(at, .25, .08 * v, 'lowpass', 900, .5, o);
      for (let i = 0; i < 16; i++) burst(at + .25 + R() * .9, .012, (.02 + R() * .03) * v, 'highpass', 4500 + R() * 3000, .7, o);
    });
    master.gain.setValueAtTime(.5, t0 + 3.15); master.gain.setTargetAtTime(0, t0 + 3.15, .4);
    return master;
  }
  /* =================== ЗВУК для «Космос», «Синтвейв», «Океан», «Северное сияние» =================== */
  // Космос, Синтвейв, Океан, Северное сияние: recorded sounds (CC0, freesound.org) mixed to the splash timeline — web/sounds/*.mp3
  // (the same mixes are in the Android videos). The file is fetched as soon as this script runs, so it is ready when the splash starts.
  const FILE_SND = { cosmos: 1, synthwave: 1, ocean: 1, aurora: 1 }, RAW = {};
  const raw = n => RAW[n] || (RAW[n] = fetch('sounds/' + n + '.mp3').then(r => { if (!r.ok) throw new Error('no sound'); return r.arrayBuffer(); }));
  function playFile(ac, out, t0, n, vol) {
    const m = ac.createGain(); m.gain.value = vol; m.connect(out);
    raw(n).then(ab => ac.decodeAudioData(ab.slice(0))).then(b => {
      const now = ac.currentTime, off = Math.max(0, now - t0); if (off >= b.duration - .05) return;
      const src = ac.createBufferSource(); src.buffer = b; src.connect(m); src.start(Math.max(now, t0), off);
    }).catch(() => { RAW[n] = null; });
    return m;
  }
  try { const st = localStorage.getItem('pulse.splashStyle'); if (FILE_SND[st] && localStorage.getItem('pulse.splSound') !== '0') { raw(st); raw('exit_' + st); } } catch {}
  const fileSound = n => (ac, out, t0) => playFile(ac, out, t0, n, .9);
  const SOUNDS = { japan: japanSound, newyear: newyearSound, cosmos: fileSound('cosmos'), synthwave: fileSound('synthwave'), ocean: fileSound('ocean'), aurora: fileSound('aurora'), crimson: crimsonSound };
  // exit sounds: a wind gust with a furin bell (Japan), a firework burst with crackle (New Year)
  function exitSound(style, ac, t0) {
    if (style === 'christmas') return;
    const o = ac.createGain(); o.gain.value = { japan: 1, newyear: .55, cosmos: .4, synthwave: .6, ocean: .8, aurora: 1, crimson: .32 }[style] ?? .8; o.connect(ac.destination);
    if (FILE_SND[style]) { o.gain.value = 1; playFile(ac, o, t0, 'exit_' + style, .9); return; }
    const nz = ac.createBufferSource(); nz.buffer = noiseBuf(ac, 2.4);
    if (style === 'japan') {
      const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = .8; bp.frequency.setValueAtTime(380, t0); bp.frequency.exponentialRampToValueAtTime(2600, t0 + .7); bp.frequency.exponentialRampToValueAtTime(700, t0 + 2);
      const ng = ac.createGain(); ng.gain.setValueAtTime(0, t0); ng.gain.linearRampToValueAtTime(.32, t0 + .45); ng.gain.exponentialRampToValueAtTime(.001, t0 + 2.2);
      nz.connect(bp); bp.connect(ng); ng.connect(o); nz.start(t0); nz.stop(t0 + 2.4);
      [[1318.5, .12], [2637, .05], [3520, .03], [1975.5, .06]].forEach(([f, a], i) => { const s = ac.createOscillator(), e = ac.createGain(); s.frequency.value = f; const at = t0 + .18 + (i > 2 ? .22 : 0); e.gain.setValueAtTime(0, at); e.gain.linearRampToValueAtTime(a, at + .006); e.gain.exponentialRampToValueAtTime(.0005, at + 2); s.connect(e); e.connect(o); s.start(at); s.stop(at + 2.1); });
    } else if (style === 'crimson') { // the moon opens: a deep boom, a whoosh outward, a high bell
      const b = ac.createOscillator(), bg = ac.createGain(); b.frequency.setValueAtTime(90, t0); b.frequency.exponentialRampToValueAtTime(34, t0 + .7); bg.gain.setValueAtTime(0, t0); bg.gain.linearRampToValueAtTime(.7, t0 + .01); bg.gain.exponentialRampToValueAtTime(.001, t0 + 1.3); b.connect(bg); bg.connect(o); b.start(t0); b.stop(t0 + 1.4);
      const bp = ac.createBiquadFilter(); bp.type = 'bandpass'; bp.Q.value = .9; bp.frequency.setValueAtTime(500, t0); bp.frequency.exponentialRampToValueAtTime(4200, t0 + .55); bp.frequency.exponentialRampToValueAtTime(900, t0 + 1.8);
      const ng = ac.createGain(); ng.gain.setValueAtTime(0, t0); ng.gain.linearRampToValueAtTime(.3, t0 + .25); ng.gain.exponentialRampToValueAtTime(.001, t0 + 2); nz.connect(bp); bp.connect(ng); ng.connect(o); nz.start(t0); nz.stop(t0 + 2.2);
      [[1174.66, .1], [1760, .06], [2349.3, .04], [3135.96, .025]].forEach(([f, a], i) => { const s2 = ac.createOscillator(), e = ac.createGain(); s2.frequency.value = f; const at = t0 + .12 + i * .05; e.gain.setValueAtTime(0, at); e.gain.linearRampToValueAtTime(a, at + .005); e.gain.exponentialRampToValueAtTime(.0005, at + 2); s2.connect(e); e.connect(o); s2.start(at); s2.stop(at + 2.1); });
    } else {
      const b = ac.createOscillator(), bg = ac.createGain(); b.frequency.setValueAtTime(110, t0); b.frequency.exponentialRampToValueAtTime(38, t0 + .5); bg.gain.setValueAtTime(0, t0); bg.gain.linearRampToValueAtTime(.55, t0 + .01); bg.gain.exponentialRampToValueAtTime(.001, t0 + .9); b.connect(bg); bg.connect(o); b.start(t0); b.stop(t0 + 1);
      const lp = ac.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(5000, t0); lp.frequency.exponentialRampToValueAtTime(600, t0 + .6); const ng = ac.createGain(); ng.gain.setValueAtTime(.4, t0); ng.gain.exponentialRampToValueAtTime(.001, t0 + .7); nz.connect(lp); lp.connect(ng); ng.connect(o); nz.start(t0); nz.stop(t0 + .8);
      const r = rng(31); for (let i = 0; i < 46; i++) { const at = t0 + .25 + Math.pow(r(), 1.6) * 1.7, c = ac.createBufferSource(); c.buffer = nz.buffer; const hp = ac.createBiquadFilter(); hp.type = 'highpass'; hp.frequency.value = 3000 + r() * 4000; const e = ac.createGain(); e.gain.setValueAtTime(.12 + r() * .14, at); e.gain.exponentialRampToValueAtTime(.001, at + .03 + r() * .04); c.connect(hp); hp.connect(e); e.connect(o); c.start(at, r() * 2, .08); }
    }
  }

  // One decoded painting and a bounded deterministic snow field. No per-frame image/filter work.
  const christmasArt = new Image(); christmasArt.src = 'icons/christmas-street.webp';
  const christmasPortrait = new Image(); christmasPortrait.src = 'icons/christmas-portrait.webp';
  function christmas({g,el,lite}) {
    let w=1,h=1; const random=rng(1225), flakes=Array.from({length:lite?48:96},()=>({x:random(),y:random(),r:.7+random()*1.7,v:.025+random()*.035,p:random()*6.28}));
    const lights=Array.from({length:lite?9:16},()=>({x:random(),y:random(),r:5+random()*14,p:random()*6.28}));
    el.insertAdjacentHTML('beforeend','<div class="s2-txt christmas-title"><small>CHRISTMAS EDITION</small><div>Serein</div><span>✦</span></div>');
    const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
    function reveal(ex){const p=cl((ex-.08)/1.14),e=p*p*(3-2*p);return Math.hypot(w,h)*.72*e;}
    function draw(t,ex=0){
      if(still)t=3;
      g.clearRect(0,0,w,h);g.save();const R=reveal(ex);
      if(ex&&R>0){g.beginPath();g.rect(0,0,w,h);g.arc(w*.5,h*.44,R,0,Math.PI*2,true);g.clip('evenodd');}
      g.globalAlpha=1;g.fillStyle='#0a2119';g.fillRect(0,0,w,h);
      const art=h>w*1.3?christmasPortrait:christmasArt;
      if(art.complete&&art.naturalWidth){const k=Math.max(w/art.width,h/art.height)*(still?1.02:1.025+Math.sin(t*.18)*.012);g.drawImage(art,(w-art.width*k)/2+(still?0:Math.sin(t*.13)*w*.004),(h-art.height*k)/2,art.width*k,art.height*k);}
      const shade=g.createRadialGradient(w*.5,h*.44,0,w*.5,h*.44,Math.max(w,h)*.65);shade.addColorStop(0,'#04170c88');shade.addColorStop(.5,'#04170c22');shade.addColorStop(1,'#04170caa');g.fillStyle=shade;g.fillRect(0,0,w,h);
      // Warm foreground lantern bokeh; a bounded field, no allocating DOM or image filters each frame.
      for(const l of lights){const x=l.x*w+Math.sin(t*.17+l.p)*12,y=l.y*h-t*3%h,sz=l.r*(w<600?.65:1);const grad=g.createRadialGradient(x,y,0,x,y,sz);grad.addColorStop(0,'#ffe1a5');grad.addColorStop(.2,'#ffd28955');grad.addColorStop(1,'#ffd28900');g.globalAlpha=.18+Math.sin(t*.7+l.p)*.06;g.fillStyle=grad;g.fillRect(x-sz,y-sz,sz*2,sz*2);}
      for(const f of flakes){const x=(f.x*w+Math.sin(t*.3+f.p)*15+w)%w,y=((f.y+t*f.v)*h)%(h+16)-8;g.globalAlpha=.25+f.r*.15;g.fillStyle='#fff8e9';g.beginPath();g.arc(x,y,f.r*(lite?1:1.2),0,Math.PI*2);g.fill();}g.restore();
    }
    function exit(t,ex){
      const R=reveal(ex),fade=1-cl((ex-.6)/.85);g.save();
      if(R>1&&fade>0){g.globalAlpha=.5*fade;g.strokeStyle='#f5d5a0';g.lineWidth=2;g.beginPath();g.arc(w*.5,h*.44,R,0,Math.PI*2);g.stroke();g.globalAlpha=.12*fade;g.lineWidth=14;g.stroke();}
      for(let i=0;i<flakes.length;i++){const f=flakes[i],a=f.p+ex*.14,rr=R*(.8+f.x*.45),x=w*.5+Math.cos(a)*rr,y=h*.44+Math.sin(a)*rr+ex*ex*24;g.globalAlpha=fade*(.25+f.r*.18);g.fillStyle=i%4?'#fff7e7':'#f7d294';g.beginPath();g.arc(x,y,f.r,0,Math.PI*2);g.fill();}g.restore();
    }
    return {resize(W,H){w=W;h=H;},draw,exit:still?null:exit,len:1.6};
  }
  function christmasSound(ac,out,t0){const master=ac.createGain();master.gain.value=.25;master.connect(out);[659.25,783.99,987.77,783.99,1318.5].forEach((f,i)=>{const at=t0+.45+i*.52;for(const [ratio,amp] of [[1,.17],[2,.04],[3,.012]]){const o=ac.createOscillator(),e=ac.createGain();o.frequency.value=f*ratio;e.gain.setValueAtTime(0,at);e.gain.linearRampToValueAtTime(amp,at+.006);e.gain.exponentialRampToValueAtTime(.0001,at+2);o.connect(e);e.connect(master);o.start(at);o.stop(at+2.1);}});return master;}
  SOUNDS.christmas=christmasSound;
  const STYLES = { christmas, japan, newyear, cosmos, synthwave, ocean, aurora, crimson };
  function run(style, opt = {}) {
    if (style === 'comet' && window.PulseComet) return window.PulseComet.run(opt);
    const make = STYLES[style]; if (!make) return false;
    if (!document.getElementById('s2css')) { const st = document.createElement('style'); st.id = 's2css'; st.textContent = css; document.head.append(st); }
    document.getElementById('splash')?.remove();
    const el = document.createElement('div'); el.id = 'splash'; el.className = 'spl2 go spl-' + style; el.setAttribute('aria-hidden', 'true');
    const cv = document.createElement('canvas'); el.append(cv); (document.body || document.documentElement).append(el);
    const g = cv.getContext('2d');
    const RM = matchMedia('(prefers-reduced-motion: reduce)').matches, LITE = matchMedia('(pointer:coarse)').matches;
    const sc = make({ g, el, lite: LITE });
    let W, H, dpr;
    const fit = () => { dpr = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * dpr | 0; cv.height = H * dpr | 0; g.setTransform(dpr, 0, 0, dpr, 0, 0); sc.resize(W, H); };
    fit(); addEventListener('resize', fit);
    document.documentElement.classList.add('splashing');
    const FIX = +(location.search.match(/splt=([\d.]+)/) || [])[1] || 0;
    const t0 = performance.now(), XL = RM ? .25 : (sc.exit ? sc.len || 2.2 : 1.6); let exitAt = 0, raf, gone = false, ready = false, snd = null;
    if (sc.exit) el.classList.add('fx');
    // sound (only where the style has one, the user did not turn it off and the browser allows audio right now)
    let sOn = true; try { sOn = localStorage.getItem('pulse.splSound') !== '0'; } catch {}
    if (SOUNDS[style] && sOn && !RM && !FIX && !('__T' in window) && opt.sound !== false) {
      try {
        const ac = new (window.AudioContext || window.webkitAudioContext)();
        const go = () => { if (gone || performance.now() - t0 > 450) return ac.close(); snd = { ac, m: SOUNDS[style](ac, ac.destination, ac.currentTime + .03) }; };
        if (ac.state === 'running') go(); else ac.resume().then(() => ac.state === 'running' ? go() : ac.close()).catch(() => {});
        setTimeout(() => { try { if (!snd) ac.close(); } catch {} }, 1500);
      } catch {}
    }
    const frame = now => {
      if(!el.isConnected){removeEventListener('resize',fit);try{snd?.ac.close();}catch{}return;}
      const t = (window.__T ?? FIX) || (RM ? 3.2 : (now - t0) / 1000), ex = exitAt ? (now - exitAt) / 1000 : 0;
      g.setTransform(dpr, 0, 0, dpr, 0, 0); sc.draw(t, ex); if (ex && sc.exit) { sc.exit(t, ex); if (ex > XL - .35) el.style.opacity = String(cl((XL - ex) / .35)); }
      if (ex < XL && !(RM && !exitAt)) raf = requestAnimationFrame(frame);
    };
    raf = requestAnimationFrame(frame);
    const leave = () => {
      if (gone || !el.isConnected) return; gone = true; exitAt = performance.now(); if(RM)raf=requestAnimationFrame(frame);
      if (snd) { try { const n = snd.ac.currentTime; snd.m.gain.cancelScheduledValues(n); snd.m.gain.setValueAtTime(snd.m.gain.value, n); snd.m.gain.linearRampToValueAtTime(0, n + 1.1); if (sc.exit) exitSound(style, snd.ac, n + .02); } catch {} const a = snd.ac; setTimeout(() => { try { a.close(); } catch {} }, 2800); }
      if (sc.exit) el.style.background = 'transparent';
      el.classList.add('out'); document.documentElement.classList.add('splash-out');
      setTimeout(() => { cancelAnimationFrame(raf); removeEventListener('resize', fit); if(document.getElementById('splash')===el){el.remove();document.documentElement.classList.remove('splashing','splash-out');dispatchEvent(new Event('pulse:splash-dismissed'));} }, XL * 1000 + 80);
    };
    const MIN = RM ? 400 : (opt.preview ? 5200 : 3700);
    window.pulseSplashDone = () => { if (ready) return; ready = true; const left = MIN - (performance.now() - t0); setTimeout(leave, Math.max(0, left)); };
    el.addEventListener('pointerdown', () => { if (performance.now() - t0 > 600) leave(); });
    if (!FIX && !('__T' in window)) setTimeout(leave, opt.preview ? 9000 : 9000);
    if (opt.preview) window.pulseSplashDone();
    return true;
  }
  window.PulseSplash = { run, styles: Object.keys(STYLES), sounds: SOUNDS, exitSound, _make: STYLES, _css: css };
})();
