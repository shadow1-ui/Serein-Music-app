const { app, BrowserWindow, shell, session, ipcMain, net, globalShortcut, screen, Tray, Menu, nativeImage, powerMonitor } = require('electron');
const http = require('http'), fs = require('fs'), path = require('path');
// Keep PULSE's Electron profile, including IndexedDB, cookies and chosen icon.
app.setPath('userData', path.join(app.getPath('appData'), 'PULSE'));
const PORT = 47821; // fixed: library (IndexedDB) is tied to this address
const ROOT = path.join(__dirname, 'web');
const MIME = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json', '.png': 'image/png', '.svg': 'image/svg+xml', '.ico': 'image/x-icon', '.woff2': 'font/woff2', '.mp3': 'audio/mpeg', '.mp4': 'video/mp4', '.webm': 'video/webm', '.webp': 'image/webp' };

// Only validated track ids cross the protocol boundary; never execute a URI.
function trackLinkId(raw) { try { const u=new URL(String(raw));const id=u.searchParams.get('id');return u.protocol==='pulse:'&&u.hostname==='track'&&/^[A-Za-z0-9_-]{11}$/.test(id||'')?id:null; } catch{return null;} }
function playlistLink(raw){try{const u=new URL(String(raw));const d=u.searchParams.get('d');return ['pulse:','serein:'].includes(u.protocol)&&u.hostname==='playlist'&&/^[A-Za-z0-9_-]{1,3000}$/.test(d||'')?u.href:null;}catch{return null;}}
let pendingTrackLink = process.argv.map(x=>trackLinkId(x)||playlistLink(x)).find(Boolean) || null;
function receiveTrackLink(raw) { const id=trackLinkId(raw)||playlistLink(raw);if(!id)return;pendingTrackLink=id;if(win&&!win.isDestroyed()){showWin();if(!win.webContents.isLoading())deliverTrackLink();} }
function deliverTrackLink() { if(pendingTrackLink&&win&&!win.isDestroyed()){win.webContents.send(playlistLink(pendingTrackLink)?'playlist-link':'track-link',pendingTrackLink);pendingTrackLink=null;} }
app.on('open-url',(event,url)=>{event.preventDefault();receiveTrackLink(url);});
const gotLock = app.requestSingleInstanceLock();
if (!gotLock) app.quit();
app.setAppUserModelId('com.pulse.player');
app.userAgentFallback = app.userAgentFallback.replace(/\s?(Electron|pulse)\/\S+/gi, '');
app.commandLine.appendSwitch('autoplay-policy', 'no-user-gesture-required');
// media keys are handled by Serein itself (global shortcuts) — avoid double play/pause from Chromium
app.commandLine.appendSwitch('disable-features', 'HardwareMediaKeyHandling');
// Keep Chromium's default occlusion policy. Foreground-only wallpaper is handled explicitly.
const WindowActivity = require('./window-activity.cjs');

function serve() {
  return new Promise((res, rej) => {
    const srv = http.createServer((req, rsp) => {
      const u0 = new URL(req.url, 'http://x'); if (u0.pathname === '/__dl') return dlProxy(u0, rsp);
      let p = decodeURIComponent(u0.pathname); if (p === '/') p = '/index.html';
      const f = path.normalize(path.join(ROOT, p));
      if (!f.startsWith(ROOT)) { rsp.writeHead(403); return rsp.end(); }
      fs.readFile(f, (err, data) => {
        if (err) { rsp.writeHead(404); return rsp.end(); }
        rsp.writeHead(200, { 'Content-Type': MIME[path.extname(f)] || 'application/octet-stream', 'Cache-Control': 'no-cache' }); rsp.end(data);
      });
    });
    srv.on('error', rej); srv.listen(PORT, '127.0.0.1', res);
  });
}

// offline downloads: the page pulls YouTube audio / covers through /__dl?u=… (same origin, no CORS)
const DL_OK = /^https:\/\/([\w-]+\.googlevideo\.com|i\.ytimg\.com|[\w-]+\.googleusercontent\.com|[\w-]+\.ggpht\.com)\//;
// googlevideo links are tied to the address the link was issued for (ip=…). On networks with both IPv4 and IPv6 the
// browser network stack may pick the other family for the file than for the player request → HTTP 403. So the file is
// fetched first over the same family as in the link (Node https), then through Chromium (system proxy / VPN) as a fallback.
const https = require('https');
function famOf(t) { try { const ip = new URL(t).searchParams.get('ip') || ''; return ip.includes(':') ? 6 : /^\d+\.\d+\.\d+\.\d+$/.test(ip) ? 4 : 0; } catch { return 0; } }
function nodeGet(t, ua, fam, hops = 0) {
  return new Promise((res, rej) => {
    const rq = https.get(t, { family: fam || undefined, headers: { 'User-Agent': ua || 'Mozilla/5.0', Accept: '*/*', 'Accept-Encoding': 'identity' }, timeout: 20000 }, r => {
      if (r.statusCode >= 300 && r.statusCode < 400 && r.headers.location && hops < 4) { r.resume(); const n = new URL(r.headers.location, t).href; return DL_OK.test(n) ? nodeGet(n, ua, fam, hops + 1).then(res, rej) : rej(new Error('redirect')); }
      res(r);
    });
    rq.on('timeout', () => rq.destroy(new Error('timeout'))); rq.on('error', rej);
  });
}
async function dlProxy(u0, rsp) {
  const t = u0.searchParams.get('u') || '', ua = u0.searchParams.get('ua') || '';
  if (!DL_OK.test(t)) { rsp.writeHead(403); return rsp.end(); }
  const head = (st, ct, how) => rsp.writeHead(st === 206 ? 200 : st, { 'Content-Type': ct || 'application/octet-stream', 'Cache-Control': 'no-store', 'X-Pulse-Via': how });
  const fam = /googlevideo\.com/.test(t) ? famOf(t) : 0;
  let first = 0;
  if (fam) {
    try {
      const r = await nodeGet(t, ua, fam);
      if (r.statusCode < 400) { head(r.statusCode, r.headers['content-type'], 'node' + fam); r.pipe(rsp); r.on('error', () => rsp.destroy()); return; }
      first = r.statusCode; r.resume();
    } catch (e) { first = -1; }
  }
  try {
    const r = await net.fetch(t, { headers: ua ? { 'User-Agent': ua } : {}, credentials: 'omit' });
    head(r.status, r.headers.get('content-type'), 'net' + (first ? ' after ' + first : ''));
    if (!r.body) return rsp.end();
    const rd = r.body.getReader();
    for (;;) { const { done, value } = await rd.read(); if (done) break; if (!rsp.write(Buffer.from(value))) await new Promise(ok => rsp.once('drain', ok)); }
    rsp.end();
  } catch (e) { try { rsp.writeHead(first > 0 ? first : 502); } catch {} rsp.end(); }
}

// Read the same named HKCU login item that we write; no startup without explicit opt-in.
const startupSetting = require('./startup-setting.cjs').create({execPath:process.execPath});
ipcMain.handle('startup-get', () => process.platform === 'win32' ? startupSetting.get() : false);
ipcMain.handle('startup-set', async (event,enabled) => {
  if(process.platform!=='win32'||typeof enabled!=='boolean')throw Error('Unsupported startup setting');
  if(!win||event.sender!==win.webContents)throw Error('Unknown sender');
  return startupSetting.set(enabled);
});
const stateFile = () => path.join(app.getPath('userData'), 'window.json');
function loadState() { try { return JSON.parse(fs.readFileSync(stateFile(), 'utf8')); } catch { return { width: 1480, height: 920 }; } }

const IconState = require('./icon-state.cjs');
const iconFile = () => path.join(app.getPath('userData'), 'icon.json');
const hasIcon = id => fs.existsSync(path.join(__dirname, 'icons', id + '.ico'));
function curIconId() { return IconState.read(iconFile(), hasIcon); }
function iconPath(id = curIconId()) { const p = path.join(__dirname, 'icons', id + '.ico'); return fs.existsSync(p) ? p : path.join(__dirname, 'icon.ico'); }
function applyShortcut(ico) {
  if (process.platform !== 'win32') return;
  IconState.repair([path.join(app.getPath('desktop'),'Serein.lnk'),path.join(app.getPath('appData'),'Microsoft','Windows','Start Menu','Programs','Serein.lnk')],{shell,exe:process.execPath,cwd:path.dirname(process.execPath),icon:ico});
}
ipcMain.on('get-icon', e => { e.returnValue = curIconId(); });
ipcMain.handle('set-icon', (e, id) => {
  if (!IconState.valid(id,hasIcon) || !IconState.save(iconFile(),id)) return false;
  const ico = iconPath(id);
  for (const w of BrowserWindow.getAllWindows()) { try { w.setIcon(ico); } catch {} }
  applyShortcut(ico); try { tray && tray.setImage(ico); } catch {}
  return true;
});
let win, windowActivity;
ipcMain.handle('visual-state', event => !!(win && event.sender===win.webContents && windowActivity?.active()));
async function create() {
  try { await serve(); } catch (e) { /* port busy — maybe old server; still try to load */ }
  const st = loadState();
  win = new BrowserWindow({
    ...st, minWidth: 900, minHeight: 600, show: false, backgroundColor: '#06050a', title: 'Serein',
    icon: iconPath(),
    titleBarStyle: 'hidden',
    titleBarOverlay: { color: '#0a0910', symbolColor: '#ffffff', height: 36 },
    webPreferences: { contextIsolation: true, sandbox: true, backgroundThrottling: false, preload: path.join(__dirname, 'preload.js') },
  });
  if (st.max) win.maximize();
  win.setMenu(null);
  win.webContents.setWindowOpenHandler(({ url }) => { shell.openExternal(url); return { action: 'deny' }; });
  win.webContents.on('will-navigate', (e, url) => { if (!url.startsWith(`http://localhost:${PORT}`)) { e.preventDefault(); shell.openExternal(url); } });
  win.webContents.on('before-input-event', (e, i) => {
    if (i.type !== 'keyDown') return;
    if (i.key === 'F12' || (i.control && i.shift && i.key.toLowerCase() === 'i')) { win.webContents.toggleDevTools(); e.preventDefault(); }
    else if (i.key === 'F11' || (i.alt && i.key === 'Enter')) { win.setFullScreen(!win.isFullScreen()); e.preventDefault(); }
    else if (i.key === 'Escape' && win.isFullScreen()) win.setFullScreen(false);
  });
  win.on('enter-full-screen', () => win.webContents.executeJavaScript("document.body.classList.add('fs')").catch(() => {}));
  win.on('leave-full-screen', () => win.webContents.executeJavaScript("document.body.classList.remove('fs')").catch(() => {}));
  win.once('ready-to-show', () => { win.show(); thumbKey = ''; thumbs(trayLast); });
  // Keep audio timers unthrottled; the visual-only controller pauses on blur, hide and sleep.
  windowActivity=WindowActivity.bind({window:win,powerMonitor,send:visible=>{
    if(!win.isDestroyed())win.webContents.send('app-visibility',visible);
  }});
  win.on('show', () => { thumbKey = ''; setTimeout(() => thumbs(trayLast), 50); });
  trayMake();
  // closing: the page plays its goodbye animation first (it calls exit-now when done; a timer is the safety net)
  win.on('close', e => {
    try { const b = win.getNormalBounds(); fs.writeFileSync(stateFile(), JSON.stringify({ ...b, max: win.isMaximized() })); } catch {}
    if (exitOK) return;
    if (trayOn && tray && !trayQuit) {
      e.preventDefault(); win.hide();
      if (!trayTold) { trayTold = true; saveTray(); try { tray.displayBalloon({ iconType: 'info', title: 'Serein', content: LBL.told }); } catch {} }
      return;
    }
    e.preventDefault(); if (exiting) return; exiting = true;
    if (win.isMinimized() || !win.isVisible()) return exitFinish();
    win.webContents.executeJavaScript('window.pulseExit ? window.pulseExit() : 0').then(ms => { if (!ms) exitFinish(); else setTimeout(exitFinish, ms + 900); }).catch(exitFinish);
    setTimeout(exitFinish, 4000);
  });
  win.webContents.on('did-finish-load', deliverTrackLink);
  win.loadURL(`http://localhost:${PORT}/?desktop`);
}
ipcMain.on('overlay', (e, clear) => { try { win && win.setTitleBarOverlay(clear ? { color: '#00000000', symbolColor: '#ffffffb0', height: 36 } : { color: '#0a0910', symbolColor: '#ffffff', height: 36 }); } catch {} });
ipcMain.on('fs-toggle', () => win && win.setFullScreen(!win.isFullScreen()));
const send = c => { if (win && !win.isDestroyed()) win.webContents.executeJavaScript(`window.pulseCmd && pulseCmd(${JSON.stringify(c)})`).catch(() => {}); };


/* ---------- native HTTP for YouTube search / mixes / big playlists (no CORS) ---------- */
const ALLOW = /^https:\/\/(www\.youtube\.com|music\.youtube\.com|suggestqueries-clients6\.youtube\.com|lrclib\.net|ntfy\.sh|api\.github\.com)\//;
const httpRequests = new Map();
ipcMain.on('http-cancel', (e,id) => { httpRequests.get(e.sender.id + ':' + id)?.abort(); });
ipcMain.handle('http', async (e, url, method, body, hdrs, id) => {
  if (!ALLOW.test(String(url))) return { status: 0, text: 'blocked' };
  const key = id ? e.sender.id + ':' + id : null, controller = new AbortController();
  if(key) httpRequests.set(key,controller);
  try {
    const h = JSON.parse(hdrs || '{}'), anon = !!h['X-Pulse-Anon']; delete h['X-Pulse-Anon'];
    // requests for offline downloads go without the app's YouTube cookies (they belong to the web player, not to the app clients)
    const r = await net.fetch(url, { method: method || 'GET', body: body || undefined, headers: h, signal: controller.signal, ...(anon ? { credentials: 'omit' } : {}) });
    return { status: r.status, text: await r.text() };
  } catch (err) { return { status: 0, text: String(err && err.message || err) }; }
  finally { if(key && httpRequests.get(key) === controller) httpRequests.delete(key); }
});

/* ---------- always-on-top mini player ---------- */
let mini = null, miniLast = null;
let MW = 436, MH = 220, miniMode = 'card'; const MM = 14; // window size; the card sits inside with a transparent margin MM (room for the shadow)
const miniFile = () => path.join(app.getPath('userData'), 'mini.json');
function toggleMini(requested) {
  if (mini && !mini.isDestroyed()) { if (requested === 'strip' || requested === 'card') { setMiniMode(requested); mini.showInactive(); } else mini.close(); return; }
  const wa = screen.getPrimaryDisplay().workArea; let pos = {};
  try { pos = JSON.parse(fs.readFileSync(miniFile(), 'utf8')); } catch {}
  miniMode = requested === 'strip' || requested === 'card' ? requested : pos.mode === 'strip' ? 'strip' : 'card';
  [MW, MH] = miniMode === 'strip' ? [568, 112] : [436, 220];
  const W = MW, H = MH;
  const onScreen = pos.x != null && screen.getAllDisplays().some(d => pos.x >= d.workArea.x - 40 && pos.y >= d.workArea.y - 40 && pos.x + W <= d.workArea.x + d.workArea.width + 40 && pos.y + H <= d.workArea.y + d.workArea.height + 40);
  mini = new BrowserWindow({
    width: W, height: H, x: onScreen ? pos.x : wa.x + wa.width - W - 4, y: onScreen ? pos.y : wa.y + wa.height - H - 4,
    frame: false, resizable: false, maximizable: false, minimizable: false, fullscreenable: false, skipTaskbar: true,
    alwaysOnTop: true, transparent: true, backgroundColor: '#00000000', hasShadow: false, show: false, title: 'Serein mini',
    icon: iconPath(),
    webPreferences: { contextIsolation: true, sandbox: true, backgroundThrottling: false, preload: path.join(__dirname, 'preload.js') },
  });
  mini.setAlwaysOnTop(true, 'floating'); mini.setMenu(null);
  mini.loadURL(`http://localhost:${PORT}/mini.html?mode=${miniMode}`);
  mini.once('ready-to-show', () => { miniSave(); mini.showInactive(); if (miniLast) mini.webContents.send('state', miniLast); });
  mini.webContents.on('did-finish-load', () => miniLast && mini.webContents.send('state', miniLast));
  mini.on('moved', () => { try { const [x, y] = mini.getPosition(); fs.writeFileSync(miniFile(), JSON.stringify({ x, y, mode: miniMode })); } catch {} });
  mini.on('close', () => miniSave());
  mini.on('closed', () => { mini = null; });
}
function setMiniMode(mode) {
  if (!mini || mini.isDestroyed() || !['strip', 'card'].includes(mode)) return;
  if (mFly) { clearInterval(mFly); mFly = null; } mDrag = null;
  miniMode = mode; [MW, MH] = mode === 'strip' ? [568, 112] : [436, 220];
  const [x,y] = mini.getPosition(), a = miniArea(x + MW/2,y + MH/2);
  mini.setBounds({x:Math.round(Math.max(a.x0,Math.min(a.x1,x))),y:Math.round(Math.max(a.y0,Math.min(a.y1,y))),width:MW,height:MH});
  mini.webContents.send('mini-mode', mode); miniSave();
}
ipcMain.on('mini-toggle', (e, mode) => toggleMini(mode));
/* dragging and throwing the mini player: the card follows the cursor, keeps inside the screen it is on (it can be carried
   to another monitor), and when thrown it flies on with inertia and bounces off the edges with a squash */
let mDrag = null, mFly = null;
const miniArea = (x, y) => { const d = screen.getDisplayNearestPoint({ x: Math.round(x), y: Math.round(y) }).workArea; return { x0: d.x - MM, y0: d.y - MM, x1: d.x + d.width - MW + MM, y1: d.y + d.height - MH + MM }; };
const miniSave = () => { try { const [x, y] = mini.getPosition(); fs.writeFileSync(miniFile(), JSON.stringify({ x, y, mode: miniMode })); } catch {} };
function miniDrag(ph) {
  if (!mini || mini.isDestroyed()) return;
  const c = screen.getCursorScreenPoint(), now = Date.now();
  if (ph === 'start') { if (mFly) { clearInterval(mFly); mFly = null; } const [x, y] = mini.getPosition(); mDrag = { dx: c.x - x, dy: c.y - y, s: [[now, x, y]] }; return; }
  if (!mDrag) return;
  const a = miniArea(c.x, c.y);
  let x = Math.min(a.x1, Math.max(a.x0, c.x - mDrag.dx)), y = Math.min(a.y1, Math.max(a.y0, c.y - mDrag.dy));
  if (ph === 'move') { mini.setPosition(Math.round(x), Math.round(y)); mDrag.s.push([now, x, y]); if (mDrag.s.length > 8) mDrag.s.shift(); return; }
  // release: speed from the last ~90 ms of movement
  const s = mDrag.s.filter(q => now - q[0] < 90); mDrag = null;
  if (s.length < 2) return miniSave();
  const [t0, x0, y0] = s[0], [, xl, yl] = s[s.length - 1], dt = Math.max(16, now - t0);
  let vx = (xl - x0) / dt * 16, vy = (yl - y0) / dt * 16; // px per frame
  if (Math.hypot(vx, vy) < 6) return miniSave();
  const cap = 90, sp = Math.hypot(vx, vy); if (sp > cap) { vx *= cap / sp; vy *= cap / sp; }
  let px = xl, py = yl; const ar = miniArea(px + MW / 2, py + MH / 2);
  try { mini.webContents.send('mini-bump', 'fly', 0); } catch {}
  mFly = setInterval(() => {
    if (!mini || mini.isDestroyed()) { clearInterval(mFly); mFly = null; return; }
    px += vx; py += vy; vx *= .93; vy *= .93;
    const hit = (k, axis) => { try { mini.webContents.send('mini-bump', axis, Math.abs(k) / 300); } catch {} };
    if (px < ar.x0) { px = ar.x0; hit(vx, 'x'); vx = -vx * .5; } else if (px > ar.x1) { px = ar.x1; hit(vx, 'x'); vx = -vx * .5; }
    if (py < ar.y0) { py = ar.y0; hit(vy, 'y'); vy = -vy * .5; } else if (py > ar.y1) { py = ar.y1; hit(vy, 'y'); vy = -vy * .5; }
    try { mini.setPosition(Math.round(px), Math.round(py)); } catch {}
    if (Math.hypot(vx, vy) < .6) { clearInterval(mFly); mFly = null; try { mini.webContents.send('mini-bump', 'stop', 0); } catch {} miniSave(); }
  }, 16);
}
ipcMain.on('mini-state', (e, st) => { if (!win || e.sender !== win.webContents || !st || typeof st !== 'object') return; miniLast = st; if (mini && !mini.isDestroyed()) mini.webContents.send('state', st); thumbs(st); trayState(st); });

/* ---------- taskbar thumbnail buttons: previous / play-pause / next ---------- */
const TI = n => { try { return nativeImage.createFromPath(path.join(__dirname, 'thumb', n + '.png')); } catch { return nativeImage.createEmpty(); } };
let thumbKey = '', LBL = { prev: 'Предыдущий', next: 'Следующий', play: 'Играть', pause: 'Пауза', show: 'Открыть Serein', quit: 'Выйти', tip: 'Serein', told: 'Serein продолжает играть в трее. Чтобы выйти, нажмите на значок правой кнопкой' };
function thumbs(st) {
  if (!win || win.isDestroyed() || process.platform !== 'win32') return;
  const playing = !!(st && st.playing), key = (playing ? 1 : 0) + LBL.play;
  if (key === thumbKey) return; thumbKey = key;
  try {
    win.setThumbarButtons([
      { tooltip: LBL.prev, icon: TI('prev'), click: () => send('prev') },
      { tooltip: playing ? LBL.pause : LBL.play, icon: TI(playing ? 'pause' : 'play'), click: () => send('toggle') },
      { tooltip: LBL.next, icon: TI('next'), click: () => send('next') },
    ]);
  } catch {}
}
/* ---------- tray: closing the window can hide Serein to the tray, music keeps playing ---------- */
let tray = null, trayOn = false, trayLast = null, trayTold = false;
const trayFile = () => path.join(app.getPath('userData'), 'tray.json');
try { const j = JSON.parse(fs.readFileSync(trayFile(), 'utf8')); trayOn = !!j.on; trayTold = !!j.told; } catch {}
const saveTray = () => { try { fs.writeFileSync(trayFile(), JSON.stringify({ on: trayOn, told: trayTold })); } catch {} };
function showWin() { if (!win || win.isDestroyed()) return; if (win.isMinimized()) win.restore(); win.show(); win.focus(); }
function trayMenu() {
  if (!tray) return;
  const st = trayLast || {}, playing = !!st.playing;
  tray.setToolTip(st.title && st.title !== 'Serein' ? `${st.title} — ${st.artist || ''}`.slice(0, 120) : LBL.tip);
  tray.setContextMenu(Menu.buildFromTemplate([
    ...(st.title && st.title !== 'Serein' ? [{ label: String(st.title).slice(0, 60), enabled: false }, { type: 'separator' }] : []),
    { label: playing ? LBL.pause : LBL.play, click: () => send('toggle') },
    { label: LBL.next, click: () => send('next') },
    { label: LBL.prev, click: () => send('prev') },
    { type: 'separator' },
    { label: LBL.show, click: showWin },
    { label: LBL.quit, click: () => { trayQuit = true; if (win && !win.isDestroyed()) { win.show(); win.close(); } else app.quit(); } },
  ]));
}
let trayQuit = false, trayMenuKey = '';
function trayState(st) { trayLast = st; const k = (st && st.playing ? 1 : 0) + (st && st.title) + LBL.play; if (tray && k !== trayMenuKey) { trayMenuKey = k; trayMenu(); } }
function trayMake() {
  if (tray || !trayOn) return;
  try { tray = new Tray(iconPath()); } catch { tray = null; return; }
  tray.on('click', () => { if (win && win.isVisible() && !win.isMinimized()) win.hide(); else showWin(); });
  tray.on('double-click', showWin);
  trayMenuKey = ''; trayState(trayLast);
}
function trayDrop() { if (tray) { try { tray.destroy(); } catch {} tray = null; } }
ipcMain.on('tray', (e, on, labels) => {
  if (labels && typeof labels === 'object') { for (const k of Object.keys(LBL)) if (typeof labels[k] === 'string') LBL[k] = labels[k].slice(0, 60); thumbKey = ''; trayMenuKey = ''; thumbs(trayLast); }
  trayOn = !!on; saveTray();
  if (trayOn) trayMake(); else trayDrop();
  if (tray) trayState(trayLast);
});
ipcMain.on('mini-cmd', (e, c) => {
  if (String(c).startsWith('mode:')) { if (mini && e.sender === mini.webContents) setMiniMode(String(c).slice(5)); return; }
  if (c === 'restore') { if (win) { if (win.isMinimized()) win.restore(); win.show(); win.focus(); } if (mini && !mini.isDestroyed()) mini.close(); return; }
  if (String(c).startsWith('drag:')) return miniDrag(String(c).slice(5));
  if (c === 'close') { if (mini && !mini.isDestroyed()) mini.close(); return; }
  send(String(c));
});

/* ---------- Discord Rich Presence (minimal IPC client, no dependencies) ---------- */
const netSock = require('net');
const RPC = { sock: null, ready: false, id: null, want: null, busy: false, retry: null, bad: new Set() };
const pipePath = i => process.platform === 'win32' ? `\\\\?\\pipe\\discord-ipc-${i}` : path.join(process.env.XDG_RUNTIME_DIR || process.env.TMPDIR || '/tmp', `discord-ipc-${i}`);
function rpcWrite(op, obj) { if (!RPC.sock) return; const d = Buffer.from(JSON.stringify(obj), 'utf8'), h = Buffer.alloc(8); h.writeInt32LE(op, 0); h.writeInt32LE(d.length, 4); try { RPC.sock.write(Buffer.concat([h, d])); } catch {} }
function rpcClose() { RPC.ready = false; RPC.busy = false; if (RPC.sock) { try { RPC.sock.destroy(); } catch {} } RPC.sock = null; }
function tryPipe(i) { return new Promise((res, rej) => { const s = netSock.createConnection(pipePath(i)); const t = setTimeout(() => { s.destroy(); rej(new Error('timeout')); }, 1500); s.once('connect', () => { clearTimeout(t); res(s); }); s.once('error', e => { clearTimeout(t); rej(e); }); }); }
async function rpcOpen(id) {
  if (RPC.busy || RPC.bad.has(id)) return; RPC.busy = true;
  let s = null; for (let i = 0; i < 10 && !s; i++) { try { s = await tryPipe(i); } catch {} }
  RPC.busy = false;
  if (!s) { scheduleRetry(); return; }
  RPC.sock = s; RPC.id = id; let buf = Buffer.alloc(0);
  s.on('data', d => {
    buf = Buffer.concat([buf, d]);
    while (buf.length >= 8) {
      const op = buf.readInt32LE(0), len = buf.readInt32LE(4); if (buf.length < 8 + len) break;
      let msg = {}; try { msg = JSON.parse(buf.slice(8, 8 + len).toString('utf8')); } catch {}
      buf = buf.slice(8 + len);
      if (op === 3) rpcWrite(4, msg); // ping -> pong
      else if (op === 2) { if (msg && (msg.code === 4000 || /client id/i.test(msg.message || ''))) RPC.bad.add(id); rpcClose(); }
      else if (op === 1 && msg.evt === 'READY') { RPC.ready = true; rpcApply(); }
    }
  });
  s.on('error', () => {}); s.on('close', () => { RPC.sock = null; RPC.ready = false; if (RPC.want) scheduleRetry(); });
  rpcWrite(0, { v: 1, client_id: id });
}
function scheduleRetry() { clearTimeout(RPC.retry); RPC.retry = setTimeout(() => { if (RPC.want && !RPC.sock) rpcOpen(RPC.want.clientId); }, 20000); }
const clip = (s, n = 128) => { s = String(s || '').trim(); if (s.length < 2) s = (s + '  ').slice(0, 2); return s.length > n ? s.slice(0, n - 1) + '…' : s; };
function rpcApply() {
  if (!RPC.ready) return;
  const a = RPC.want; let activity = undefined;
  if (a) {
    activity = { type: 2, details: clip(a.title), state: clip(a.playing ? a.artist : '⏸ ' + a.artist), assets: { large_image: a.cover || 'https://music.pulse-apps.workers.dev/pulse-discord.png', large_text: clip(a.playing ? 'Serein' : 'Serein · ' + ({ uk: 'на паузі', en: 'paused' }[a.lang] || 'на паузе')) }, instance: false };
    if (a.playing && a.start) activity.timestamps = a.end ? { start: Math.round(a.start), end: Math.round(a.end) } : { start: Math.round(a.start) };
    const vid = /^https:\/\/www\.youtube\.com\/watch\?v=([A-Za-z0-9_-]{11})$/.exec(a.url || '');
    const pulseUrl = 'https://music.pulse-apps.workers.dev/' + (vid ? '?play=' + vid[1] : '');
    activity.buttons = [{ label: { uk: 'Відкрити в Serein', en: 'Open in Serein' }[a.lang] || 'Перейти в Serein', url: pulseUrl }];
  }
  rpcWrite(1, { cmd: 'SET_ACTIVITY', args: { pid: process.pid, activity }, nonce: Date.now().toString(36) + Math.random().toString(36).slice(2) });
}
ipcMain.on('presence', (e, a) => {
  RPC.want = a && a.clientId ? a : null;
  if (!RPC.want) { if (RPC.ready) rpcApply(); return; }
  if (RPC.sock && RPC.id !== a.clientId) rpcClose();
  if (!RPC.sock) rpcOpen(a.clientId); else rpcApply();
});
app.on('second-instance', (event, argv) => { for(const arg of argv)receiveTrackLink(arg);if(win)showWin(); });
app.whenReady().then(() => {
  if (!gotLock) return;
  applyShortcut(iconPath()); // Repair existing shortcuts after updates, never resurrect a removed shortcut.
  if(process.platform==='win32')app.setAsDefaultProtocolClient('pulse');
  // YouTube embeds need a Referer
  session.defaultSession.webRequest.onBeforeSendHeaders({ urls: ['*://*.youtube.com/*', '*://*.youtube-nocookie.com/*', '*://*.googlevideo.com/*'] }, (d, cb) => {
    if (!d.requestHeaders.Referer && d.webContentsId) d.requestHeaders.Referer = `http://localhost:${PORT}/`;
    cb({ requestHeaders: d.requestHeaders });
  });
  create();
  // global media keys (work even when Serein is in the background)
  for (const [k, c] of Object.entries({ MediaPlayPause: 'toggle', MediaNextTrack: 'next', MediaPreviousTrack: 'prev', MediaStop: 'pause' })) { try { globalShortcut.register(k, () => send(c)); } catch {} }
});
app.on('will-quit', () => { try { globalShortcut.unregisterAll(); } catch {} rpcClose(); trayDrop(); });
let exitOK = false, exiting = false;
function exitFinish() {
  if (exitOK || !win || win.isDestroyed()) return; exitOK = true;
  try { if (mini && !mini.isDestroyed()) mini.close(); } catch {}
  let o = 1; const t = setInterval(() => { o -= .2; try { if (o <= 0) { clearInterval(t); win.close(); } else win.setOpacity(o); } catch { clearInterval(t); try { win.close(); } catch {} } }, 16);
}
ipcMain.on('exit-now', exitFinish);
app.on('window-all-closed', () => app.quit());
// closing the main window closes the mini player too
app.on('browser-window-created', (e, w) => { if (!win || w === win) w.on('closed', () => { if (w === win && mini && !mini.isDestroyed()) mini.close(); }); });

// ---------- in-app update: download the new installer and run it silently ----------
const os = require('os');
const updateTransfer = require('./update-transfer.cjs');
const verifiedUpdates = new Map(); let downloadingUpdate = false;
const newerVersion = (a,b) => { const x=a.split('.').map(Number), y=b.split('.').map(Number); for(let i=0;i<3;i++){if(x[i]!==y[i])return x[i]>y[i]}return false; };
const updateError = code => new Error(['invalid','integrity','storage','install'].includes(code)?code:'network');
ipcMain.handle('upd-download', async (e, url, name, info = {}) => {
  if (!win || win.isDestroyed() || e.sender !== win.webContents || downloadingUpdate) throw updateError('invalid');
  downloadingUpdate = true;
  try {
    const source = updateTransfer.sourceInfo(String(url),String(name));
    if(!info || info.ver !== source.version || !newerVersion(source.version,app.getVersion()) || !/^[a-f0-9]{64}$/.test(info.sha || '')) throw updateError('invalid');
    const file = path.join(app.getPath('userData'),'updates',String(name));
    const result = await updateTransfer.download({file,urls:[source.mirror,url],size:info.size,sha:info.sha,progress:(f,bytes,stage)=>{try{e.sender.send('upd-progress',f,bytes,stage)}catch{}}});
    verifiedUpdates.set(result,{sha:info.sha,version:source.version}); return result;
  } catch(err) { throw updateError(err.code || err.message); }
  finally { downloadingUpdate = false; }
});
ipcMain.on('upd-install', async (e, file) => {
  try {
    const known=verifiedUpdates.get(file);
    if(!win || win.isDestroyed() || e.sender!==win.webContents || !known || !newerVersion(known.version,app.getVersion()) || await updateTransfer.hash(file)!==known.sha) throw updateError('integrity');
    const { spawn } = require('child_process');
    const child=spawn(file, ['/S', '/RELAUNCH=1'], { detached: true, stdio: 'ignore' });
    child.once('error',()=>{try{e.sender.send('upd-error','install')}catch{}});
    child.once('spawn',()=>{child.unref();setTimeout(()=>app.exit(0),400)});
  } catch (err) { try{e.sender.send('upd-error',err.message==='integrity'?'integrity':'install')}catch{} }
});
ipcMain.on('app-version', e => { e.returnValue = app.getVersion(); });
