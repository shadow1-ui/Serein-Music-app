'use strict';
const fs=require('node:fs');
const removed=new Set(['paw','kawaii']);
const valid=(id,exists)=>typeof id==='string'&&/^[a-z]+$/.test(id)&&!removed.has(id)&&exists(id);
function save(file,id,io=fs){const tmp=file+'.tmp';try{io.writeFileSync(tmp,JSON.stringify({id}));io.renameSync(tmp,file);return true}catch{try{io.unlinkSync(tmp)}catch{}return false}}
function read(file,exists,io=fs){try{const id=JSON.parse(io.readFileSync(file,'utf8')).id;if(valid(id,exists))return id;if(removed.has(id))save(file,'pulse',io)}catch{}return 'pulse'}
function repair(links,{io=fs,shell,exe,cwd,icon}){for(const link of new Set(links)){if(!io.existsSync(link))continue;try{shell.writeShortcutLink(link,'replace',{target:exe,cwd,icon,iconIndex:0,description:'Serein'})}catch{}}}
module.exports={valid,save,read,repair};
