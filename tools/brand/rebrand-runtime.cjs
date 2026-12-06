const fs=require('fs');const RE=require('./vendor/resedit/dist/index.js'),PE=require('./vendor/pe-library/dist/index.js');
const p=require('path').resolve(__dirname,'../..');const runtime=process.env.PULSE_RUNTIME_DIR||p+'/.build/runtime';const src=runtime+'/PULSE.exe',dst=runtime+'/Serein.exe';
const before=fs.readFileSync(src),exe=PE.NtExecutable.from(before,{ignoreCert:true}),res=PE.NtExecutableResource.from(exe);
const groups=RE.Resource.IconGroupEntry.fromEntries(res.entries);const icons=RE.Data.IconFile.from(fs.readFileSync(p+'/windows/app/icon.ico'));
for(const g of groups)RE.Resource.IconGroupEntry.replaceIconsForResource(res.entries,g.id,g.lang,icons.icons.map(x=>x.data));
for(const vi of RE.Resource.VersionInfo.fromEntries(res.entries)){
 const [major,minor,patch]=JSON.parse(fs.readFileSync(p+'/version.json')).version.split('.').map(Number);vi.setFileVersion(major,minor,patch,0,1033);vi.setProductVersion(major,minor,patch,0,1033);
 for(const lang of vi.getAvailableLanguages())vi.setStringValues(lang,{ProductName:'Serein',FileDescription:'Serein',InternalName:'Serein',OriginalFilename:'Serein.exe',CompanyName:'Serein',LegalCopyright:'Serein'});
 vi.outputToResourceEntries(res.entries);
}
res.outputResource(exe);fs.writeFileSync(dst,Buffer.from(exe.generate()));
const check=PE.NtExecutable.from(fs.readFileSync(dst)),checkRes=PE.NtExecutableResource.from(check);
for(const section of exe.getAllSections())if(section.info.name!=='.rsrc'){const old=PE.NtExecutable.from(before,{ignoreCert:true}).getAllSections().find(s=>s.info.name===section.info.name);if(old&&Buffer.compare(Buffer.from(old.data),Buffer.from(section.data)))throw Error('Code section changed '+section.info.name)}
console.log('Patched EXE icons/version; non-resource sections preserved',RE.Resource.IconGroupEntry.fromEntries(checkRes.entries).map(x=>x.id));
fs.unlinkSync(src);
