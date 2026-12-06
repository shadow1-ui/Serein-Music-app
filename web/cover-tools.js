/* Conservative display-only removal of embedded black letterboxing. Originals stay untouched. */
(function(root){
  'use strict';
  function bounds(data,w,h) {
    const black=(x,y)=>{const i=(y*w+x)*4;return data[i+3]>240&&Math.max(data[i],data[i+1],data[i+2])<25;};
    const row=y=>{let n=0,total=0;for(let x=Math.floor(w*.1);x<Math.ceil(w*.9);x++){total++;if(black(x,y))n++;}return n/total>=.985;};
    const col=x=>{let n=0,total=0;for(let y=Math.floor(h*.1);y<Math.ceil(h*.9);y++){total++;if(black(x,y))n++;}return n/total>=.985;};
    let top=0,bottom=0,left=0,right=0;
    while(top<h*.23&&row(top))top++;
    while(bottom<h*.23&&row(h-1-bottom))bottom++;
    while(left<w*.23&&col(left))left++;
    while(right<w*.23&&col(w-1-right))right++;
    const pair=(a,b,dim)=>a>=2&&b>=2&&a<dim*.23&&b<dim*.23&&Math.abs(a-b)<=Math.max(3,dim*.035);
    if(!pair(top,bottom,h))top=bottom=0;
    if(!pair(left,right,w))left=right=0;
    // An almost entirely dark cover is not evidence of letterboxing.
    let content=0,total=0;
    for(let y=Math.floor(h*.3);y<h*.7;y+=2)for(let x=Math.floor(w*.3);x<w*.7;x+=2){total++;if(!black(x,y))content++;}
    if(!total||content/total<.2)return {x:0,y:0,w,h};
    return {x:left,y:top,w:w-left-right,h:h-top-bottom};
  }
  async function prepare(url) {
    if(typeof Image==='undefined')return url;
    const image=await new Promise(resolve=>{const i=new Image();let done=false;const end=v=>{if(done)return;done=true;clearTimeout(timer);i.onload=i.onerror=null;resolve(v);};const timer=setTimeout(()=>end(null),6000);i.crossOrigin='anonymous';i.onload=()=>end(i.naturalWidth>120?i:null);i.onerror=()=>end(null);i.src=url;});
    if(!image)return url;
    try {
      const sample=document.createElement('canvas'),scale=Math.min(1,256/Math.max(image.width,image.height));sample.width=Math.max(1,Math.round(image.width*scale));sample.height=Math.max(1,Math.round(image.height*scale));
      const g=sample.getContext('2d',{willReadFrequently:true});g.drawImage(image,0,0,sample.width,sample.height);
      const b=bounds(g.getImageData(0,0,sample.width,sample.height).data,sample.width,sample.height);
      if(!b.x&&!b.y&&b.w===sample.width&&b.h===sample.height)return url;
      const sx=b.x/sample.width*image.width,sy=b.y/sample.height*image.height,sw=b.w/sample.width*image.width,sh=b.h/sample.height*image.height;
      const out=document.createElement('canvas'),k=Math.min(1,768/Math.max(sw,sh));out.width=Math.round(sw*k);out.height=Math.round(sh*k);out.getContext('2d').drawImage(image,sx,sy,sw,sh,0,0,out.width,out.height);
      const blob=await new Promise(r=>out.toBlob(r,'image/jpeg',.92));return blob?URL.createObjectURL(blob):url;
    }catch{return url;}
  }
  const api={bounds,prepare};if(typeof module!=='undefined'&&module.exports)module.exports=api;else root.PulseCover=api;
})(typeof window==='undefined'?globalThis:window);
