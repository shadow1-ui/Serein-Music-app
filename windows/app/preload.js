const { contextBridge, ipcRenderer } = require('electron');
contextBridge.exposeInMainWorld('PulseDesktop', {
  getStartup: () => ipcRenderer.invoke('startup-get'),
  setStartup: enabled => ipcRenderer.invoke('startup-set', enabled === true),
  onVisibility: cb => {
    let revision=0;
    const listener=(e,visible)=>{revision++;cb(visible===true);};
    ipcRenderer.on('app-visibility',listener);
    const requested=revision;
    ipcRenderer.invoke('visual-state').then(visible=>{if(revision===requested)cb(visible===true);}).catch(()=>{});
    return ()=>{revision++;ipcRenderer.removeListener('app-visibility',listener);};
  },
  overlay: clear => ipcRenderer.send('overlay', !!clear),
  toggleFullscreen: () => ipcRenderer.send('fs-toggle'),
  http: (url, method, body, headers, id) => ipcRenderer.invoke('http', url, method, body, headers, id),
  cancelHttp: id => ipcRenderer.send('http-cancel', id),
  onPlaylistLink: cb => ipcRenderer.on('playlist-link', (e, raw) => { if (typeof raw==='string' && /^(?:pulse|serein):\/\/playlist\?d=[A-Za-z0-9_-]{1,3000}$/.test(raw)) cb(raw); }),
  onTrackLink: cb => ipcRenderer.on('track-link', (e, id) => { if (/^[A-Za-z0-9_-]{11}$/.test(id || '')) cb(id); }),
  presence: a => ipcRenderer.send('presence', a),
  miniState: st => ipcRenderer.send('mini-state', st),
  mini: mode => ipcRenderer.send('mini-toggle', mode),
  onMiniMode: cb => ipcRenderer.on('mini-mode', (e, mode) => cb(mode)),
  onState: cb => ipcRenderer.on('state', (e, st) => cb(st)),
  onBump: cb => ipcRenderer.on('mini-bump', (e, kind, k) => cb(kind, k)),
  getIcon: () => ipcRenderer.sendSync('get-icon'),
  setIcon: id => ipcRenderer.invoke('set-icon', String(id)),
  cmd: c => ipcRenderer.send('mini-cmd', String(c)),
  updDownload: (url, name, info) => ipcRenderer.invoke('upd-download', String(url), String(name || ''), info || {}),
  onUpdProgress: cb => ipcRenderer.on('upd-progress', (e, f, b, s) => cb(f, b, s)),
  onUpdError: cb => ipcRenderer.on('upd-error', (e, code) => cb(code)),
  updInstall: file => ipcRenderer.send('upd-install', String(file)),
  version: () => ipcRenderer.sendSync('app-version'),
  exitNow: () => ipcRenderer.send('exit-now'),
  tray: (on, labels) => ipcRenderer.send('tray', !!on, labels || null),
});
