'use strict';
// HKCU only, no elevation, no shell interpolation and no execution-policy changes.
// Electron's setter accepted name=Serein, but its getter can look up the package
// name (pulse) instead. Read/write/verify one explicit value for every operation.
const {execFile} = require('child_process');
const path = require('path');
function create({execPath, env=process.env, run=execFile}) {
  if(typeof execPath!=='string'||!execPath||/["\r\n]/.test(execPath))throw Error('Invalid executable path');
  const command='"'+execPath+'"';
  const powershell=path.win32.join(env.SystemRoot||'C:\\Windows','System32','WindowsPowerShell','v1.0','powershell.exe');
  function invoke(enabled) {
    const encodedPath=Buffer.from(command,'utf8').toString('base64');
    const write=typeof enabled==='boolean';
    const script=`$ErrorActionPreference='Stop';$key=$null;try{`+
      `$wanted=[Text.Encoding]::UTF8.GetString([Convert]::FromBase64String('${encodedPath}'));`+
      `$root=[Microsoft.Win32.Registry]::CurrentUser;$sub='Software\\Microsoft\\Windows\\CurrentVersion\\Run';`+
      (write?`$key=$root.CreateSubKey($sub);if($null -eq $key){throw 'Startup registry unavailable'};`+
        (enabled?`$key.SetValue('Serein',$wanted,[Microsoft.Win32.RegistryValueKind]::String);`:
          `$current=[string]$key.GetValue('Serein','');if($current -ieq $wanted){$key.DeleteValue('Serein',$false)};`):`$key=$root.OpenSubKey($sub);`)+
      `$actual=if($null -eq $key){''}else{[string]$key.GetValue('Serein','')};`+
      `$result=($actual -ieq $wanted);`+
      (write?`if($result -ne $${enabled?'true':'false'}){throw 'Startup setting was not saved'};`:'')+
      `if($result){[Console]::Out.Write('true')}else{[Console]::Out.Write('false')}}finally{if($null -ne $key){$key.Dispose()}}`;
    return new Promise((resolve,reject)=>run(powershell,['-NoLogo','-NoProfile','-NonInteractive','-EncodedCommand',Buffer.from(script,'utf16le').toString('base64')],{windowsHide:true,timeout:15000,maxBuffer:65536},(error,stdout)=>{
      if(error)return reject(Error('Windows startup registry request failed',{cause:error}));
      const value=String(stdout).replace(/^\uFEFF/,'').trim();
      if(value!=='true'&&value!=='false')return reject(Error('Invalid startup registry response'));
      resolve(value==='true');
    }));
  }
  return {get:()=>invoke(),set:enabled=>typeof enabled==='boolean'?invoke(enabled):Promise.reject(Error('Unsupported startup setting'))};
}
module.exports={create};
