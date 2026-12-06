/* Serein immersive scenes: bounded canvas work, no timers, no audio or DOM ownership. */
(function(root){
'use strict';
const TAU=Math.PI*2;
// Beat ripples are bounded and use the real analyser's onset signal, never the YouTube clock.
const state={sakuraWaves:[]};
const rnd=i=>{let n=Math.sin(i*127.1+54.83)*43758.5453;return n-Math.floor(n);};
function color(hex,alpha=1){const x=String(hex).replace('#','');if(!/^[0-9a-f]{6}$/i.test(x))return `rgba(190,180,210,${alpha})`;return `rgba(${parseInt(x.slice(0,2),16)},${parseInt(x.slice(2,4),16)},${parseInt(x.slice(4,6),16)},${alpha})`;}
function glow(c,x,y,r,hex,alpha){const g=c.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,color(hex,alpha));g.addColorStop(.45,color(hex,alpha*.3));g.addColorStop(1,color(hex,0));c.fillStyle=g;c.fillRect(x-r,y-r,r*2,r*2);}
function band(s,a,b){let n=0;for(let i=a;i<b;i++)n+=s[i]||0;return n/Math.max(1,b-a);}
function sakura(o){
 const {c,w,h,d,cx,cy,R,t,colors,low,mid,high,quality,kick=0,kickNow,reduced}=o;
 glow(c,cx-R*1.7,cy-R*.6,R*2.8,'#e77aa6',.17);glow(c,cx+R*1.9,cy+R*.4,R*2.9,colors[1],.12);
 // Expanding petals of light are triggered only by real musical onsets.
 if(!reduced && kickNow && (!state.sakuraWaves.length || t-state.sakuraWaves[state.sakuraWaves.length-1]>.20)) {
   state.sakuraWaves.push(t); if(state.sakuraWaves.length>4)state.sakuraWaves.shift();
 }
 state.sakuraWaves=state.sakuraWaves.filter(start=>t>=start && t-start<1.5);
 for(const start of state.sakuraWaves){const phase=(t-start)/1.5, radius=R*(1.12+phase*.92),fade=(1-phase)*(1-phase);
   for(let layer=0;layer<2;layer++){c.beginPath();c.arc(cx,cy,radius+layer*7*d,0,TAU);
     c.strokeStyle=color(layer?'#ffe9f3':'#f7a9ce',fade*(layer?.15:.34));c.lineWidth=(layer?1:2)*d;c.stroke();}}
 // A very fine double halo frames the cover without competing with the artwork.
 for(let k=0;k<2;k++){c.beginPath();c.ellipse(cx,cy,R*(1.34+k*.15),R*(1.34+k*.15),0,0,TAU);c.strokeStyle=color('#ffd8e8',.09-k*.025);c.lineWidth=d;c.stroke();}
 const count=quality===0?36:quality===1?22:12;
 for(let i=0;i<count;i++){
  const z=.36+rnd(i+10)*.8,speed=11+z*17,phase=rnd(i+40),x0=rnd(i+67)*w;
  const y=((phase*h+t*speed*d)%(h+80*d))-40*d;
  const x=((x0+Math.sin(t*(.35+z*.12)+i)*22*d+t*6*d+mid*8*d+kick*(9+z*10)*d+w*2)%(w+60*d))-30*d;
  // Keep fine detail at the edges and let some petals pass behind the cover.
  const size=(3.3+z*5.6)*d,angle=Math.sin(t*.7+i*1.7)*.7+i;
  c.save();c.translate(x,y);c.rotate(angle);c.scale(.6+.4*Math.abs(Math.sin(t*.5+i)),1);
  c.beginPath();c.moveTo(0,-size);c.bezierCurveTo(size*.9,-size*.65,size*.9,size*.35,0,size);c.bezierCurveTo(-size*.75,size*.28,-size*.8,-size*.55,0,-size);
  c.fillStyle=color(i%3===0?'#fff1f6':i%3===1?'#f8b7d1':'#e892b6',.35+z*.42);c.fill();
  if(z>.9){c.beginPath();c.moveTo(0,-size*.64);c.lineTo(0,size*.65);c.lineWidth=.55*d;c.strokeStyle=color('#fff5fa',.42+high*.18);c.stroke();}c.restore();
 }
}
function aurora(o){
 const {c,w,h,d,cx,cy,R,t,colors,low,mid,high,quality,kick=0}=o;
 glow(c,w*.22,h*.13,Math.max(w,h)*.54,colors[2],.12);glow(c,w*.75,h*.2,Math.max(w,h)*.49,'#a181df',.13);
 if(kick>.015)glow(c,cx,cy-R*.5,Math.max(w,h)*.48,'#a4f8e7',kick*.065);
 // The ribbons are layered translucent curtains, not separate particles or a bright full-screen flash.
 const layers=quality===0?5:quality===1?4:3, step=Math.max(10*d,w/64);
 const tones=['#75e5c5','#69a8db','#b39be8','#a7f3d9','#8c9de9'];
 for(let k=layers-1;k>=0;k--){
  const center=h*(.19+k*.055),amp=h*(.035+mid*.025+k*.005),depth=h*(.12+k*.015);
  const y=x=>center+Math.sin(x/w*TAU*1.05+t*(.12+k*.015)+k*.9)*amp+Math.sin(x/w*TAU*2.1-t*.17+k)*amp*.23;
  c.beginPath();c.moveTo(0,y(0));for(let x=step;x<=w+step;x+=step)c.lineTo(Math.min(w,x),y(Math.min(w,x)));for(let x=w;x>=0;x-=step)c.lineTo(x,y(x)+depth*(.5+.5*Math.sin(Math.PI*x/w)));c.closePath();
  const g=c.createLinearGradient(0,center-amp,0,center+depth+amp);g.addColorStop(0,color(tones[k],.015));g.addColorStop(.27,color(tones[k],.18+low*.08));g.addColorStop(.7,color(tones[(k+1)%tones.length],.10));g.addColorStop(1,color(tones[k],0));c.fillStyle=g;c.fill();
  c.beginPath();for(let x=0;x<=w+step;x+=step){const xx=Math.min(w,x),yy=y(xx);x?c.lineTo(xx,yy):c.moveTo(xx,yy);}c.strokeStyle=color(tones[k],.22+high*.08);c.lineWidth=(1+k*.35)*d;c.stroke();
 }
 // Fine luminous folds drifting through the curtains give the sky depth.
 const folds=quality===0?46:quality===1?26:12;
 for(let i=0;i<folds;i++){const x=(i+.5)*w/folds, wave=Math.sin(x/w*TAU*1.05+t*.12)*h*.035;
   const top=h*.17+wave, len=h*(.10+rnd(i+2000)*.11);const g=c.createLinearGradient(x,top,x,top+len);
   g.addColorStop(0,color('#b9fff0',0));g.addColorStop(.23,color(i%2?'#86e9d5':'#c4b8ff',.075));g.addColorStop(1,color('#86e9d5',0));
   c.strokeStyle=g;c.lineWidth=(1+rnd(i+2010)*3)*d;c.beginPath();c.moveTo(x,top);c.lineTo(x+Math.sin(t*.12+i)*5*d,top+len);c.stroke();}
 const stars=quality===0?65:quality===1?32:15;for(let i=0;i<stars;i++){const x=rnd(i+200)*w,y=rnd(i+300)*h*.78,r=(.4+rnd(i+410)*.9)*d;c.globalAlpha=.15+rnd(i+50)*.35*(.75+.25*Math.sin(t*.5+i));c.fillStyle='#e7f8ff';c.beginPath();c.arc(x,y,r,0,TAU);c.fill();}c.globalAlpha=1;
}
function living(o){
 const {c,w,h,d,cx,cy,R,t,colors,low,mid,high,quality,spec,kick=0}=o;
 const size=Math.max(w,h);glow(c,cx-R*.65,cy-R*.35,size*.54,colors[0],.21);glow(c,cx+R,cy+R*.38,size*.48,colors[1],.19);glow(c,cx-R*.2,cy+R,size*.42,colors[2],.12);
 // An organic line follows the frequency bands; small enough to preserve the cover's visual hierarchy.
 const N=quality===0?112:quality===1?80:48;
 for(let layer=1;layer>=0;layer--){c.beginPath();for(let i=0;i<=N;i++){
   const a=i/N*TAU,v=spec[Math.floor(Math.abs(i/N-.5)*1.7*63)]||0;
   const wob=Math.sin(a*3+t*.32+layer)*.018+Math.sin(a*5-t*.24)*.012;
   const r=R*(1.28+layer*.15+wob+v*(layer?.065:.11)+low*.025+kick*.012);
   const x=cx+Math.cos(a)*r,y=cy+Math.sin(a)*r;i?c.lineTo(x,y):c.moveTo(x,y);
  }c.closePath();c.lineWidth=(layer?1.3:2.4)*d;c.strokeStyle=color(colors[layer?1:0],layer?.38:.78+high*.12);c.stroke();}
 // Sparse glints make the field feel alive without creating a busy ring of dots.
 const count=quality===0?22:quality===1?12:6;for(let i=0;i<count;i++){const a=rnd(i+800)*TAU,rr=R*(1.65+rnd(i+90)*1.75),x=cx+Math.cos(a)*rr,y=cy+Math.sin(a)*rr;c.fillStyle=color(i%2?colors[1]:'#ffffff',.15+.22*(.5+.5*Math.sin(t*.55+i)));c.beginPath();c.arc(x,y,(.6+rnd(i+20))*d,0,TAU);c.fill();}
}
function rain(o){
 const {c,w,h,d,cx,cy,R,t,colors,low,mid,high,quality,kick=0}=o;
 glow(c,w*.14,h*.23,Math.max(w,h)*.37,'#405b91',.16);glow(c,w*.84,h*.33,Math.max(w,h)*.35,colors[1],.15);glow(c,w*.48,h*.85,Math.max(w,h)*.38,'#e2a8b7',.075);
 // Distant out-of-focus lights, deliberately quiet behind the title and controls.
 const lights=quality===0?19:quality===1?12:7;
 for(let i=0;i<lights;i++){const x=rnd(i+440)*w,y=(.16+rnd(i+540)*.64)*h,r=(3+rnd(i+640)*13)*d;glow(c,x,y,r*3,i%3===0?'#e8ad89':i%3===1?'#869edc':colors[0],.18+.05*Math.sin(t*.2+i));}
 const drops=quality===0?100:quality===1?54:26;
 for(let i=0;i<drops;i++){
  const z=.3+rnd(i+920)*.9, x=rnd(i+1200)*w, y=((rnd(i+1050)*h+t*(24+z*80)*d)%(h+90*d))-45*d,len=(9+z*29)*d;
  // A drop catches the cover's actual palette more strongly as it nears the art.
  const proximity=Math.max(0,1-Math.hypot(x-cx,y+len-cy)/(R*3.1));
  c.beginPath();c.moveTo(x,y);c.lineTo(x-3*z*d,y+len);c.lineWidth=(.45+z*.6)*d;
  c.strokeStyle=color(proximity>.18?colors[i%2]:i%7===0?'#ffd4cd':'#bbd8f5',.08+z*.13+proximity*(.20+low*.08)+high*.04);c.stroke();
  if(i%5===0&&z>.7){const dx=x-3*z*d,dy=y+len;c.beginPath();c.ellipse(dx,dy,1.5*d,2.4*d,0,0,TAU);c.fillStyle=color(proximity>.18?colors[i%2]:'#d8e9ff',.13+proximity*(.32+kick*.08));c.fill();
    c.beginPath();c.ellipse(dx-.45*d,dy-.65*d,.45*d,.8*d,0,0,TAU);c.fillStyle=color('#ffffff',.2+proximity*.22);c.fill();}

 }
 // A few slow rivulets on the foreground glass.
 for(let i=0;i<(quality===2?3:7);i++){const x=rnd(i+1610)*w,y=((rnd(i+1700)*h+t*13*d)%(h+120*d))-60*d;c.beginPath();c.moveTo(x,y);c.bezierCurveTo(x+3*d,y+18*d,x-2*d,y+37*d,x+1*d,y+62*d);c.lineWidth=1.1*d;const light=Math.max(0,1-Math.hypot(x-cx,y-cy)/(R*3));c.strokeStyle=color(light>.2?colors[i%2]:'#e1edf9',.1+light*.22);c.stroke();}
}
const scenes={sakura,aurora,living,rain};
function draw(name,opts){if(!scenes[name])return false;const {ctx:c,spec=[]}=opts;const o={...opts,c,t:(opts.reduced?0:opts.time)/1000,low:band(spec,0,9),mid:band(spec,9,32),high:band(spec,32,60)};c.save();try{scenes[name](o);}finally{c.restore();}return true;}
function reset(){state.sakuraWaves.length=0;}
root.SereinVisualScenes={draw,reset,names:Object.keys(scenes)};
})(typeof window==='undefined'?globalThis:window);
