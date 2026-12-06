'use strict';
// Foreground-only decoration. Music/media scheduling must not depend on this policy.
function bind({window:win,powerMonitor,send}){
  let disposed=false,locked=false,suspended=false,last;
  const bindings=[];
  function active(){return !disposed&&!locked&&!suspended&&!win.isDestroyed()&&win.isVisible()&&!win.isMinimized()&&win.isFocused();}
  function notify(force=false){const value=active();if(force||last!==value){last=value;send(value);}}
  function on(target,event,fn){target.on(event,fn);bindings.push([target,event,fn]);}
  for(const event of ['show','hide','minimize','restore','focus','blur'])on(win,event,()=>notify());
  on(win.webContents,'did-finish-load',()=>notify(true));
  if(powerMonitor){for(const [event,key,value]of [['lock-screen','lock',true],['unlock-screen','lock',false],['suspend','suspend',true],['resume','suspend',false]])on(powerMonitor,event,()=>{if(key==='lock')locked=value;else suspended=value;notify();});}
  function dispose(){if(disposed)return;disposed=true;for(const [target,event,fn]of bindings)target.removeListener(event,fn);bindings.length=0;}
  on(win,'closed',dispose);
  return {active,notify,dispose};
}
module.exports={bind};
