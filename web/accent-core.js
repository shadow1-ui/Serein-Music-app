/* Strict, DOM-free palette model. Imported colors are data, never arbitrary CSS. */
(function(root) {
  'use strict';
  const clamp=(n,a,b)=>Math.max(a,Math.min(b,Number.isFinite(+n)?+n:a));
  function hex(v) { if(typeof v!=='string')return null; const s=v.trim().replace(/^#/,''); if(/^[a-f\d]{3}$/i.test(s))return '#'+[...s].map(c=>c+c).join('').toLowerCase(); return /^[a-f\d]{6}$/i.test(s)?'#'+s.toLowerCase():null; }
  const defaults=()=>({colors:['#ff3d81','#7c5cff','#00e0ff'],mode:'gradient',angle:135,glow:25});
  function validate(v) {
    const d=defaults(); if(!v||typeof v!=='object'||Array.isArray(v))return d;
    return {colors:[0,1,2].map(i=>hex(v.colors?.[i])||d.colors[i]),mode:v.mode==='solid'?'solid':'gradient',angle:Math.round(clamp(v.angle??135,0,360)),glow:Math.round(clamp(v.glow??25,0,70))};
  }
  const palette=v=>{const p=validate(v);return p.mode==='solid'?[p.colors[0],p.colors[0],p.colors[0]]:p.colors;};
  const rgb=v=>{const c=hex(v)||'#000000';return [1,3,5].map(i=>parseInt(c.slice(i,i+2),16));};
  const fromRGB=v=>'#'+[0,1,2].map(i=>Math.round(clamp(v[i],0,255)).toString(16).padStart(2,'0')).join('');
  function hsl(v) { let [r,g,b]=rgb(v).map(n=>n/255),a=Math.max(r,g,b),z=Math.min(r,g,b),d=a-z,l=(a+z)/2,h=0,s=0;if(d){s=d/(1-Math.abs(2*l-1));h=(a===r?(g-b)/d+(g<b?6:0):a===g?(b-r)/d+2:(r-g)/d+4)*60;}return [Math.round(h),Math.round(s*100),Math.round(l*100)]; }
  function fromHSL(h,s,l) {h=((+h%360)+360)%360;s=clamp(s,0,100)/100;l=clamp(l,0,100)/100;const c=(1-Math.abs(2*l-1))*s,x=c*(1-Math.abs(h/60%2-1)),m=l-c/2;const a=h<60?[c,x,0]:h<120?[x,c,0]:h<180?[0,c,x]:h<240?[0,x,c]:h<300?[x,0,c]:[c,0,x];return fromRGB(a.map(v=>(v+m)*255));}
  const lum=v=>rgb(v).map(n=>{n/=255;return n<=.04045?n/12.92:((n+.055)/1.055)**2.4;}).reduce((a,n,i)=>a+n*[.2126,.7152,.0722][i],0);
  const contrast=(a,b)=>{let x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);};
  function tokens(colors) {
    const c=hex(colors[0])||defaults().colors[0],dark='#000000',light='#ffffff';
    let ui=c;const [h,s,l]=hsl(c);for(let n=l;n<100&&contrast(ui,'#121016')<4.5;n++)ui=fromHSL(h,s,n);
    // Main action uses a solid accessible first stop, not an unpredictable gradient under its label.
    return {ui,ink:contrast(c,dark)>=contrast(c,light)?dark:light,ratio:Math.max(contrast(c,dark),contrast(c,light))};
  }
  function harmony(v,kind) {const [h,s,l]=hsl(v),offset=kind==='triad'?[0,120,240]:kind==='complement'?[0,180,200]:[0,30,65];return offset.map(x=>fromHSL(h+x,s,l));}
  function parse(text) {if(typeof text!=='string'||text.length>8192)throw Error('palette');const x=JSON.parse(text);if(x?.app!=='Serein'||x?.type!=='accent'||x.version!==1||!Array.isArray(x.palette?.colors)||x.palette.colors.length!==3||!x.palette.colors.every(hex))throw Error('palette');return validate(x.palette);}
  const api={hex,rgb,fromRGB,hsl,fromHSL,validate,palette,defaults,tokens,contrast,harmony,parse};
  if(typeof module!=='undefined')module.exports=api;else root.PulseColors=api;
})(typeof window!=='undefined'?window:globalThis);
