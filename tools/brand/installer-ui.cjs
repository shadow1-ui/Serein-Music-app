// Reproducible NSIS dialog layout. Only resource geometry is edited, no executable code.
const fs=require('fs'),path=require('path'),PE=require('./vendor/pe-library/dist/index.js');
const root=path.resolve(__dirname,'../..'),home=process.env.NSIS_HOME||path.join(root,'.build/nsis67');
const e=PE.NtExecutable.from(fs.readFileSync(path.join(home,'Contrib/UIs/modern.exe'))),r=PE.NtExecutableResource.from(e);
function controls(b){let pos=26;function field(){let v=b.readUInt16LE(pos);if(v===65535){pos+=4;return;}if(v===0){pos+=2;return;}while(b.readUInt16LE(pos))pos+=2;pos+=2;}field();field();field();if(b.readUInt32LE(12)&64){pos+=6;field();}const out=[];for(let i=0;i<b.readUInt16LE(16);i++){pos=(pos+3)&~3;const off=pos,id=b.readUInt32LE(pos+20);pos+=24;field();field();let n=b.readUInt16LE(pos);pos+=2+n;out.push({id,off});}return out;}
function rect(b,off,a){a.forEach((v,i)=>b.writeInt16LE(v,off+i*2));}
for(const x of r.entries.filter(x=>x.type===5)){
 const b=Buffer.from(x.bin),cs=controls(b);
 if(x.id===105){
  rect(b,18,[0,0,584,336]);
  const map={1:[390,296,82,30],2:[482,296,78,30],3:[300,296,80,30],1018:[232,118,328,166],1037:[232,36,328,34],1038:[232,80,328,28],1034:[208,0,376,112],1044:[208,0,376,300],1035:[232,293,328,1],1036:[232,112,328,1],1045:[232,293,328,1],1256:[232,318,60,10],1028:[232,318,60,10],1039:[-100,-100,1,1]};
  for(const c of cs)if(map[c.id])rect(b,c.off+12,map[c.id]);
  // Persistent brand panel behind all pages, inherited by uninstall UI as well.
  let add=Buffer.alloc(36);add.writeUInt32LE(0x5000000E,8);rect(add,12,[0,0,208,336]);add.writeUInt32LE(5000,20);add.writeUInt16LE(65535,24);add.writeUInt16LE(130,26);
  const pad=Buffer.alloc((4-b.length%4)%4);b.writeUInt16LE(cs.length+1,16);x.bin=Buffer.concat([b,pad,add]);
 }else if([102,103,104,106,107,108,109].includes(x.id)){
  rect(b,18,[0,0,328,166]);
  if(x.id===106){const map={1006:[0,12,328,16],1004:[0,45,328,9],1027:[0,70,80,18],1016:[0,94,328,68]};for(const c of cs)if(map[c.id])rect(b,c.off+12,map[c.id]);}
  x.bin=b;
 }
}
r.outputResource(e);const out=path.join(root,'windows/installer/serein-ui.exe');fs.writeFileSync(out,Buffer.from(e.generate()));console.log('Custom NSIS UI resources: 584 × 336 dialog units; 208-unit persistent brand panel.');
