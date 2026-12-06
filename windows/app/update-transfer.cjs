'use strict';
const fs=require('node:fs'),fsp=fs.promises,path=require('node:path'),crypto=require('node:crypto'),https=require('node:https');
const MAX=500*1024*1024;
const failure=code=>Object.assign(new Error(code),{code});
function allowed(url){try{const u=new URL(url);if(u.protocol!=='https:'||u.username||u.password||(u.port&&u.port!=='443'))return false;return u.hostname==='music.pulse-apps.workers.dev'&&/^\/api\/update\/windows\/v\d+\.\d+\.\d+$/.test(u.pathname)||u.hostname==='github.com'&&/^\/shadow1-ui\/(?:PULSE-Music-app|Serein-Music-app)\/releases\/download\/v\d+\.\d+\.\d+\/(?:PULSE|Serein)-Setup-\d+\.\d+\.\d+\.exe$/.test(u.pathname)||['release-assets.githubusercontent.com','objects.githubusercontent.com'].includes(u.hostname)}catch{return false}}
function sourceInfo(url,name){const u=new URL(url),m=u.pathname.match(/^\/shadow1-ui\/(?:PULSE-Music-app|Serein-Music-app)\/releases\/download\/v(\d+\.\d+\.\d+)\/((?:PULSE|Serein)-Setup-(\d+\.\d+\.\d+)\.exe)$/);if(!allowed(url)||u.hostname!=='github.com'||u.search||u.hash||!m||m[1]!==m[3]||name!==m[2])throw failure('invalid');return{version:m[1],mirror:'https://music.pulse-apps.workers.dev/api/update/windows/v'+m[1]}}
async function hash(file){const h=crypto.createHash('sha256');for await(const chunk of fs.createReadStream(file))h.update(chunk);return h.digest('hex')}
async function length(file){try{return(await fsp.stat(file)).size}catch(e){if(e.code==='ENOENT')return 0;throw e}}
async function valid(file,size,sha){return await length(file)===size&&await hash(file)===sha}
async function remove(file){await fsp.rm(file,{force:true})}
async function response(url,offset,{request,allow,headerTimeout,readTimeout},hop=0){
 if(!allow(url)||hop>5)throw failure('blocked');
 return new Promise((resolve,reject)=>{
  let settled=false,req,timer;const fail=e=>{if(!settled){settled=true;clearTimeout(timer);reject(e)}};
  try{req=request(url,{headers:{'User-Agent':'PULSE-Updater','Accept-Encoding':'identity',...(offset?{Range:'bytes='+offset+'-'}:{})}},res=>{
   clearTimeout(timer);
   if(res.statusCode>=300&&res.statusCode<400){const next=res.headers.location;res.resume();if(!next){fail(failure('redirect'));return}settled=true;response(new URL(next,url).href,offset,{request,allow,headerTimeout,readTimeout},hop+1).then(resolve,reject);return}
   settled=true;res.setTimeout(readTimeout,()=>res.destroy(failure('timeout')));resolve(res);
  });timer=setTimeout(()=>req.destroy(failure('timeout')),headerTimeout);req.on('error',fail)}catch(e){fail(e)}
 });
}
async function download({file,urls,size,sha,progress=()=>{},allow=allowed,request=https.get,headerTimeout=8000,readTimeout=20000}){
 if(!Number.isSafeInteger(size)||size<=0||size>MAX||!/^[a-f0-9]{64}$/.test(sha||'')||!Array.isArray(urls)||!urls.length||urls.some(u=>!allow(u)))throw failure('invalid');
 await fsp.mkdir(path.dirname(file),{recursive:true});const part=file+'.part';
 if(await length(file)){if(await valid(file,size,sha)){progress(1,size,'verify');return file}await remove(file)}
 if(await length(part)>=size){if(await valid(part,size,sha)){await fsp.rename(part,file);progress(1,size,'verify');return file}await remove(part)}
 let last=failure('network');
 for(let attempt=0;attempt<3;attempt++){
  let res,handle;try{
   const offset=await length(part);if(attempt)progress(offset/size,offset,'retry');
   res=await response(urls[attempt%urls.length],offset,{request,allow,headerTimeout,readTimeout});const status=res.statusCode;
   if(status===416){await remove(part);throw failure('range')}
   if(status!==200&&status!==206)throw failure('network');
   const encoding=res.headers['content-encoding'];if(encoding&&encoding!=='identity')throw failure('integrity');
   let start=0;const contentLength=res.headers['content-length'];
   if(status===206){const m=String(res.headers['content-range']).match(/^bytes (\d+)-(\d+)\/(\d+)$/);if(!m||+m[1]!==offset||+m[2]<offset||+m[2]>=size||+m[3]!==size||(contentLength!==undefined&&+contentLength!==+m[2]-offset+1)){await remove(part);throw failure('range')}start=offset}
   else if(contentLength!==undefined&&+contentLength!==size){await remove(part);throw failure('integrity')}
   handle=await fsp.open(part,start?'r+':'w');let got=start,at=0;
   for await(const chunk of res){if(got+chunk.length>size)throw failure('integrity');let written=0;while(written<chunk.length){const r=await handle.write(chunk,written,chunk.length-written,got+written);if(!r.bytesWritten)throw failure('storage');written+=r.bytesWritten}got+=chunk.length;const now=Date.now();if(now-at>=200){progress(got/size,got,'download');at=now}}
   await handle.sync();await handle.close();handle=null;
   if(got!==size)throw failure('network');progress(1,got,'verify');
   if(!await valid(part,size,sha)){await remove(part);throw failure('integrity')}
   await fsp.rename(part,file);return file;
  }catch(e){last=e;if(handle){await handle.close().catch(()=>{});handle=null}if(e.code==='integrity')await remove(part)}
  finally{if(handle)await handle.close().catch(()=>{});if(res)res.destroy()}
 }
 throw failure(['integrity','invalid','storage'].includes(last.code)?last.code:'network');
}
module.exports={download,hash,allowed,sourceInfo,MAX};
