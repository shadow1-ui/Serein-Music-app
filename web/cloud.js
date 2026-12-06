/* Serein · account & library sync (email / Google). Server: Serein cloud (see backend/). Shown only when an API address is configured
   (window.PULSE_API in config.js) or in the web version (same site). Synced: YouTube tracks, playlists, «Любимое», look settings.
   Own audio files stay on the device. Merge is 3-way (last synced copy = base), tracks are matched by YouTube id. */
'use strict';
const Cloud = (() => {
  const ON = WEB || !!API;
  const LS = 'pulse.cloud';
  let st = {}; try { st = JSON.parse(localStorage.getItem(LS) || '{}') || {}; } catch {}
  const C = { busy: false, visibleBusy: false, again: false, at: 0, err: '', google: null, applying: false, timer: 0, last: 0 };
  const saveSt = () => { try { localStorage.setItem(LS, JSON.stringify(st)); } catch {} };
  const dev = () => window.PulseNative ? 'Android' : window.PulseDesktop ? 'Windows' : 'Web';
  async function req(path, { method = 'GET', body, raw, headers = {}, authToken = st.token } = {}) {
    if (authToken !== st.token) throw new Error('Сеанс изменился');
    const h = { ...headers, 'X-Pulse-Plat': dev(), 'X-Pulse-Ver': typeof VERSION !== 'undefined' ? VERSION : '' }; if (authToken) h.Authorization = 'Bearer ' + authToken;
    if (body !== undefined && !raw) h['Content-Type'] = 'application/json';
    const ac = new AbortController(), timeout = setTimeout(() => ac.abort(), 25000), token = st.token;
    let r; try { r = await fetch(API + '/api' + path, { method, headers: h, body: raw || (body !== undefined ? JSON.stringify(body) : undefined), cache: 'no-store', signal: ac.signal });
      // Keep the timeout active until the body is consumed, not just until headers arrive.
      const bytes = [204, 205, 304].includes(r.status) ? null : await r.arrayBuffer();
      r = new Response(bytes, { status: r.status, statusText: r.statusText, headers: r.headers });
    }
    catch { throw new Error('Нет связи с сервером Serein. Проверьте интернет'); }
    finally { clearTimeout(timeout); }
    if (r.status === 401 && st.token === token && st.token && !/^\/auth\//.test(path)) { drop(); throw new Error('Сеанс завершён. Войдите снова'); }
    return r;
  }
  async function jreq(path, o) { const r = await req(path, o); let j = {}; try { j = await r.json(); } catch {} if (!r.ok) throw new Error(j.error || 'Сервер ответил ' + r.status); return j; }
  const gz = async (u8, K) => new Uint8Array(await new Response(new Blob([u8]).stream().pipeThrough(new K('gzip'))).arrayBuffer());
  const canon = o => JSON.stringify(o, (k, v) => v && typeof v === 'object' && !Array.isArray(v) ? Object.keys(v).sort().reduce((a, x) => (a[x] = v[x], a), {}) : v);
  const empty = () => ({ app: 'Serein', v: 3, t: {}, p: {}, l: [], cfg: {} });
  // PULSE and Serein v3 use the same wire schema. Branding is NOT a schema change.
  function normalizeDoc(d) {
    const record = x => !!x && typeof x === 'object' && !Array.isArray(x);
    if (!record(d) || !['PULSE', 'Serein'].includes(d.app) || d.v !== 3 ||
        !record(d.t) || !record(d.p) || !record(d.cfg) || !Array.isArray(d.l) ||
        !d.l.every(x => typeof x === 'string') ||
        !Object.values(d.t).every(record) ||
        !Object.values(d.p).every(x => record(x) && Array.isArray(x.i) && x.i.every(y => typeof y === 'string')))
      throw new Error('Некорректный формат облачной медиатеки. Данные на устройстве не изменены');
    return { ...d, app: 'Serein' };
  }


  /* ---------- library ⇄ document ---------- */
  function toDoc() {
    const d = empty(), ref = new Set([...S.liked, ...S.playlists.flatMap(p => p.trackIds)]);
    const yid = new Map();
    for (const t of S.tracks.values()) {
      if (t.kind !== 'yt' || !t.ytId || (t.temp && !ref.has(t.id))) continue;
      yid.set(t.id, t.ytId);
      if (!d.t[t.ytId]) d.t[t.ytId] = { ti: t.title || '', ar: t.artist || '', al: t.album || '', du: t.duration || 0, art: t.art || '', a: t.addedAt || 0 };
    }
    for (const p of S.playlists) { const { trackIds, ...rest } = p; d.p[p.id] = { ...rest, i: [...new Set(trackIds.map(id => yid.get(id)).filter(Boolean))] }; }
    d.l = [...new Set([...S.liked].map(id => yid.get(id)).filter(Boolean))];
    for (const k of syncKeys()) if (k in S.cfg) d.cfg[k] = S.cfg[k];
    return d;
  }
  // the look (theme, colours, font, animations) is per device unless the user asks for the same look everywhere
  const LOOK = ['theme', 'accent', 'customAccent', 'customAccentPresets', 'dynColors', 'font', 'anim', 'vizStyle'];
  const syncKeys = () => S.cfg.syncLook ? CFG_SYNC : CFG_SYNC.filter(k => !LOOK.includes(k));
  // keep key k? — present on both sides, or added on one side since the last sync
  const keep = (b, l, r) => (l && r) || (l && !b) || (r && !b);
  // order: the side that reordered since the last sync wins (before 1.9.35 the local order always won, so a track moved on
  // another device never moved here); items added on the other side go right after their neighbour there
  function mergeList(B, L, R) {
    const b = new Set(B), l = new Set(L), r = new Set(R);
    const seq = (X, inB) => X.filter(x => inB.has(x)).join('\n');
    const common = new Set(B.filter(x => l.has(x) && r.has(x)));
    const lMoved = seq(L, common) !== seq(B, common), rMoved = seq(R, common) !== seq(B, common);
    const [P, Q] = rMoved && !lMoved ? [R, L] : [L, R];
    const inP = P === L ? l : r, inQ = P === L ? r : l, out = [];
    for (const x of P) if (keep(b.has(x), true, inQ.has(x))) out.push(x);
    const have = new Set(out);
    Q.forEach((x, i) => { if (have.has(x) || !keep(b.has(x), inP.has(x), true)) return;
      let at = out.length; for (let k = i - 1; k >= 0; k--) { const j = out.indexOf(Q[k]); if (j > -1) { at = j + 1; break; } }
      if (at === out.length && i === 0 && out.length) at = 0;
      out.splice(at, 0, x); have.add(x); });
    return out;
  }
  const pick = (b, l, r) => canon(l) !== canon(b) ? l : r;
  function merge(B, L, R) {
    const M = empty();
    for (const k of new Set([...Object.keys(L.t), ...Object.keys(R.t)])) if (keep(k in B.t, k in L.t, k in R.t)) M.t[k] = L.t[k] && R.t[k] ? pick(B.t[k], L.t[k], R.t[k]) : (L.t[k] || R.t[k]);
    for (const k of new Set([...Object.keys(L.p), ...Object.keys(R.p)])) {
      const b = B.p[k], l = L.p[k], r = R.p[k]; if (!keep(!!b, !!l, !!r)) continue;
      if (!l || !r) { M.p[k] = l || r; continue; }
      const o = {}; for (const f of new Set([...Object.keys(l), ...Object.keys(r)])) if (f !== 'i') o[f] = pick(b && b[f], l[f], r[f]);
      o.i = mergeList(b ? b.i : [], l.i, r.i); M.p[k] = o;
    }
    for (const k in M.p) M.p[k].i = M.p[k].i.filter(v => v in M.t);
    M.l = mergeList(B.l, L.l, R.l).filter(v => v in M.t);
    for (const k of new Set([...Object.keys(L.cfg), ...Object.keys(R.cfg)])) { const v = k in L.cfg && k in R.cfg ? pick(B.cfg[k], L.cfg[k], R.cfg[k]) : (k in L.cfg ? L.cfg[k] : R.cfg[k]); if (v !== undefined) M.cfg[k] = v; }
    return M;
  }
  async function apply(M, L) {
    C.applying = true;
    try {
      const idx = ytIndex(), gone = [];
      for (const v in M.t) {
        const x = M.t[v];
        if (idx.has(v)) { const t = S.tracks.get(idx.get(v)); if (t.temp) keepTrack(t.id); if (L.t[v] && canon(L.t[v]) !== canon(x)) { Object.assign(t, { title: x.ti || t.title, artist: x.ar || t.artist, album: x.al || '', duration: x.du || t.duration }); if (x.art) t.art = x.art; DB.put('tracks', t); } continue; }
        const id = ytTrack({ v, title: x.ti || 'YouTube · ' + v, artist: x.ar || 'YouTube', album: x.al, duration: x.du, art: x.art || undefined }, false, idx), t = S.tracks.get(id);
        if (x.a) { t.addedAt = x.a; DB.put('tracks', t); }
      }
      for (const v in L.t) if (!(v in M.t) && idx.has(v)) gone.push(idx.get(v));
      const map = v => idx.get(v), own = id => S.tracks.get(id)?.kind === 'local';
      const pl = [];
      for (const pid in M.p) {
        const { i, ...rest } = M.p[pid], ex = S.playlists.find(p => p.id === pid), ids = i.map(map).filter(Boolean);
        if (ex) ex.trackIds.forEach((id, k) => { if (own(id)) ids.splice(Math.min(k, ids.length), 0, id); }); // own files stay where they were
        pl.push({ ...(ex || {}), ...rest, id: pid, trackIds: ids });
      }
      const order = new Map(S.playlists.map((p, k) => [p.id, k]));
      S.playlists = pl.sort((a, b) => (order.has(a.id) ? order.get(a.id) : 1e9 + (a.createdAt || 0)) - (order.has(b.id) ? order.get(b.id) : 1e9 + (b.createdAt || 0)));
      S.liked = new Set([...M.l.map(map).filter(Boolean), ...[...S.liked].filter(own)]);
      savePlaylists(); saveKV('liked', [...S.liked]);
      let look = false; for (const k of syncKeys()) if (k in M.cfg && canon(M.cfg[k]) !== canon(S.cfg[k])) { S.cfg[k] = M.cfg[k]; look = true; }
      if (look) { saveCfg(); applyLook(); }
      if (gone.length) await deleteTracks(gone); else { renderQueue(); render(true); }
    } finally { C.applying = false; }
  }
  /* ---------- sync ---------- */
  async function loadBase() { try { return (await DB.get('kv', 'cloudBase')) || null; } catch { return null; } }
  async function sync(manual) {
    if (!ON || !st.token) return;
    if (C.busy) { C.again = true; return; }
    C.busy = true; C.visibleBusy = !!manual || !(C.at || st.at); paint();
    const sessionToken = st.token; let completed = false;
    try {
      for (let n = 0; n < 4; n++) {
        const saved = await loadBase(), B = saved && saved.uid === st.user?.id ? normalizeDoc(saved.doc) : empty(), rev0 = saved && saved.uid === st.user?.id ? saved.rev : 0;
        const r = await req('/library' + (rev0 ? '?since=' + rev0 : ''), { authToken: sessionToken });
        let R, rev = +r.headers.get('X-Pulse-Rev') || 0;
        if (r.status === 304) R = B; else if (r.status === 204) R = empty();
        else if (r.ok) R = JSON.parse(new TextDecoder().decode(await gz(new Uint8Array(await r.arrayBuffer()), DecompressionStream)));
        else { let j = {}; try { j = await r.json(); } catch {} throw new Error(j.error || 'Сервер ответил ' + r.status); }
        if (st.token !== sessionToken) return;
        R = normalizeDoc(R);
        const L = toDoc(), M = merge(B, L, R);
        if (canon(M) !== canon(R) || canon(M) !== canon(L)) { C.visibleBusy = true; paint(); }
        if (canon(M) !== canon(R)) {
          const p = await req('/library', { authToken: sessionToken, method: 'PUT', raw: await gz(new TextEncoder().encode(JSON.stringify(M)), CompressionStream), headers: { 'Content-Type': 'application/octet-stream', 'X-Pulse-Rev': String(rev), 'X-Pulse-Dev': dev() } });
          if (p.status === 409) continue; // another device was faster — merge once more
          if (!p.ok) { let j = {}; try { j = await p.json(); } catch {} throw new Error(j.error || 'Сервер ответил ' + p.status); }
          rev = +p.headers.get('X-Pulse-Rev') || rev + 1;
        }
        if (st.token !== sessionToken) return;
        // Edits made while uploading belong to the next revision, not the uploaded base.
        const latest = toDoc(), visible = merge(L, latest, M);
        if (canon(visible) !== canon(latest)) await apply(visible, latest);
        await DB.put('kv', { uid: st.user.id, rev, doc: M }, 'cloudBase');
        if (canon(toDoc()) !== canon(M)) C.again = true;
        completed = true;
        C.err = ''; C.at = Date.now(); st.at = C.at; saveSt();
        if (manual) toast('Медиатека синхронизирована');
        break;
      }
      if (!completed) throw new Error('Медиатека меняется на другом устройстве. Повторите синхронизацию');
    } catch (e) { C.err = e.message || 'ошибка'; if (manual) toast('Не удалось синхронизировать: ' + C.err); console.warn('cloud', e); }
    finally { C.busy = false; C.visibleBusy = false; paint(); if (C.again) { C.again = false; later(1500); } }
  }
  function later(ms = 4000) { if (!st.token) return; clearTimeout(C.timer); C.timer = setTimeout(() => sync(), ms); }
  // any change of the library (tracks, playlists, likes, look) → push a bit later
  const put0 = DB.put.bind(DB);
  DB.put = function (store, val, key) { const r = put0(store, val, key); if (st.token && !C.applying && (store === 'tracks' || (store === 'kv' && /^(playlists|liked|cfg)$/.test(key)))) later(); return r; };
  const del0 = DB.del.bind(DB);
  DB.del = function (store, key) { const r = del0(store, key); if (st.token && !C.applying && store === 'tracks') later(); return r; };
  function wake() { if (st.token && !document.hidden && Date.now() - C.last >= 30000) { C.last = Date.now(); sync(); } }
  // Pull changes even when this tab remains focused; never rely only on local writes.
  setInterval(wake, 30000);
  addEventListener('focus', wake); document.addEventListener('visibilitychange', wake); addEventListener('online', () => later(1000));

  /* ---------- account ---------- */
  function signed(tok, user, how) {
    clearTimeout(authTimer);
    st = { token: tok, user, at: 0 }; saveSt(); closeModal();
    welcome(user, how === 'new' || (user && user.since && Date.now() - user.since < 180e3));
    if (S.view.name === 'settings') render(true); paintMe(); C.last = Date.now(); sync();
  }
  function drop() { st = {}; saveSt(); try { DB.del('kv', 'cloudBase'); } catch {} if (S.view.name === 'settings') render(true); paintMe(); setTimeout(() => gate(), 400); }
  async function logout() { try { await req('/logout', { method: 'POST' }); } catch {} drop(); toast('Вы вышли из аккаунта. Медиатека осталась на этом устройстве'); }
  async function ping() { if (C.google !== null) return C.google; try { const j = await jreq('/ping'); C.google = !!j.google; C.reach = true; } catch { C.google = false; C.reach = false; } return C.google; }
  const uname = u => (u && (u.name || (u.email || '').split('@')[0])) || 'Serein';
  // avatar: own photo → Google photo → coloured circle with the first letter
  function avHTML(u, cls = 'acc-av') {
    const nm = uname(u);
    return u && u.avatar ? `<i class="${cls} img" style="background-image:url('${esc(u.avatar)}')"></i>` : `<i class="${cls}" style="background:${gradFor((u && u.id) || nm)}">${esc(nm.trim()[0] || 'P').toUpperCase()}</i>`;
  }
  const G_IC = '<svg viewBox="0 0 48 48" width="20" height="20"><path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z"/><path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z"/><path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z"/><path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z"/></svg>';
  /* ---------- sign-in screen: shown over the app until the user signs in (skipped only when the server is unreachable) ---------- */
  const PULSE_PATH = '<img src="brand/Serein-mark.svg" alt="Serein" width="64" height="64">';
  const EYE = '<svg data-ui-name="eye" viewBox="0 0 24 24"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  let G = null; // the gate element
  function gate(mode) {
    if (!ON || st.token || C.skip) return;
    if (G && document.body.contains(G)) { if (mode) gateMode(mode); return; }
    G = document.createElement('div'); G.id = 'gate'; G.className = 'gate';
    const bars = Array.from({ length: 48 }, (_, i) => `<i style="--i:${i};--h:${(0.25 + 0.75 * Math.abs(Math.sin(i * 0.55) * Math.cos(i * 0.21))).toFixed(2)}"></i>`).join('');
    const legal = API ? `<a href="${API}/privacy" target="_blank" rel="noopener">Политика конфиденциальности</a><span>·</span><a href="${API}/terms" target="_blank" rel="noopener">Условия использования</a>` : '';
    G.innerHTML = `<div class="gate-bg" aria-hidden="true"><i class="g-orb a"></i><i class="g-orb b"></i><i class="g-orb c"></i><div class="g-grid"></div><div class="g-eq">${bars}</div></div>
      <div class="gate-in">
        <div class="gate-hero">
          <div class="gate-logo">${PULSE_PATH}</div>
          <h1 class="gate-name">Serein</h1>
          <p class="gate-tag">Вся ваша музыка — на всех устройствах</p>
          <ul class="gate-feat">
            <li style="--d:0"><b>☁</b><span>Медиатека и плейлисты одинаковые на телефоне, ПК и в браузере</span></li>
            <li style="--d:1"><b>♥</b><span>«Любимое» и оформление синхронизируются сами</span></li>
            <li style="--d:2"><b>🔒</b><span>Сервер не хранит пароль в открытом виде</span></li>
          </ul>
        </div>
        <div class="gate-card"><div class="gate-body"></div></div>
      </div>
      <div class="gate-legal">${legal}</div>`;
    document.body.append(G); document.documentElement.classList.add('gated');
    gateMode(mode || (localStorage.getItem('pulse.wasUser') ? 'login' : 'reg'), true);
    ping().then(() => { if (!G) return; G.querySelectorAll('[data-g]').forEach(b => b.hidden = !C.google); G.querySelectorAll('.acc-or').forEach(b => b.hidden = !C.google); const off = G.querySelector('.gate-off'); if (off) off.hidden = C.reach !== false; });
  }
  function gateMode(mode, first) {
    const reg = mode === 'reg', box = G.querySelector('.gate-body');
    const html = `<h2>${reg ? 'Создайте аккаунт' : 'С возвращением'}</h2><p class="gate-sub">${reg ? 'Аккаунт нужен для синхронизации медиатеки между устройствами' : 'Войдите, чтобы продолжить слушать'}</p>
      <button class="btn acc-g" data-g${C.google ? '' : ' hidden'}>${G_IC}<span>Продолжить с Google</span></button><div class="acc-or"${C.google ? '' : ' hidden'}><span>или по почте</span></div>
      <div class="acc-tabs gate-tabs" data-on="${reg ? 1 : 0}"><i class="gate-tab-ind"></i><button class="${reg ? '' : 'on'}" data-tab="login">Вход</button><button class="${reg ? 'on' : ''}" data-tab="reg">Регистрация</button></div>
      <div class="gate-fields">
        ${reg ? '<label class="gate-f"><input class="inp" id="accName" placeholder="Как вас зовут (необязательно)" autocomplete="nickname" maxlength="40"></label>' : ''}
        <label class="gate-f"><input class="inp" id="accMail" type="email" placeholder="Электронная почта" autocomplete="${reg ? 'email' : 'username'}" autocapitalize="off" spellcheck="false"></label>
        <label class="gate-f pw"><input class="inp" id="accPass" type="password" placeholder="${reg ? 'Пароль (минимум 6 символов)' : 'Пароль'}" autocomplete="${reg ? 'new-password' : 'current-password'}"><button type="button" class="gate-eye" title="Показать пароль" aria-label="Показать пароль">${EYE}</button></label>
        ${reg ? '<div class="gate-hint">Придумайте пароль, который вы не используете на других сайтах</div>' : ''}
      </div>
      <div class="acc-err" id="accErr"></div>
      <button class="btn pri gate-go" data-ok><span>${reg ? 'Создать аккаунт' : 'Войти'}</span><i class="gate-spin"></i></button>
      <p class="acc-note">Свои аудиофайлы остаются на устройстве — синхронизируются треки с YouTube, плейлисты, «Любимое» и оформление.</p>
      <div class="gate-off"${C.reach === false ? '' : ' hidden'}><span>Нет связи с сервером Serein.</span><button class="gate-skip" data-skip>Продолжить без аккаунта</button></div>`;
    const put = (swap) => {
      box.innerHTML = html;
      if (!swap) { box.classList.remove('swap-out'); box.classList.add('swap-in'); setTimeout(() => box.classList.remove('swap-in'), 500); }
      box.querySelectorAll('[data-tab]').forEach(b => b.onclick = () => { if (b.dataset.tab !== mode) gateMode(b.dataset.tab); });
      box.querySelector('[data-g]').onclick = () => google(box);
      box.querySelector('.gate-eye').onclick = e => { const i = box.querySelector('#accPass'); i.type = i.type === 'password' ? 'text' : 'password'; e.currentTarget.classList.toggle('on', i.type === 'text'); i.focus(); };
      const sk = box.querySelector('[data-skip]'); if (sk) sk.onclick = () => { C.skip = true; gateClose(); };
      const err = t => { const e = box.querySelector('#accErr'); e.textContent = t; if (t) { box.classList.remove('shake'); void box.offsetWidth; box.classList.add('shake'); } };
      const go = async () => {
        const email = box.querySelector('#accMail').value.trim(), password = box.querySelector('#accPass').value, name = box.querySelector('#accName')?.value.trim() || '';
        if (!email || !password) return err('Укажите почту и пароль');
        if (reg && password.length < 6) return err('Пароль должен содержать минимум 6 символов');
        const b = box.querySelector('[data-ok]'); b.disabled = true; b.classList.add('busy'); err('');
        try { const j = await jreq(reg ? '/auth/register' : '/auth/login', { method: 'POST', body: { email, password, name, dev: dev() } }); signed(j.token, j.user, reg ? 'new' : ''); }
        catch (e) { err(e.message); b.disabled = false; b.classList.remove('busy'); }
      };
      box.querySelector('[data-ok]').onclick = go;
      box.querySelectorAll('.inp').forEach(i => i.onkeydown = e => { if (e.key === 'Enter') { e.preventDefault(); go(); } });
      if (!first && !matchMedia('(pointer:coarse)').matches) box.querySelector('#accName, #accMail')?.focus();
    };
    mode = reg ? 'reg' : 'login';
    if (first || !box.children.length) return put();
    // switching tabs: the indicator slides right away, the form leaves to one side and the new one comes from the other
    // (Вход → Регистрация: everything moves left, the new form comes from the right; back — the opposite)
    const tabs = box.querySelector('.gate-tabs');
    if (tabs) { tabs.dataset.on = reg ? 1 : 0; tabs.querySelectorAll('[data-tab]').forEach(b => b.classList.toggle('on', b.dataset.tab === mode)); }
    if (matchMedia('(prefers-reduced-motion: reduce)').matches || !box.animate) { box.classList.add('swap-out'); return setTimeout(put, 170); }
    const dir = reg ? 1 : -1, kids = el => [...el.children].filter(x => !x.classList.contains('gate-tabs') && !x.hidden);
    const h0 = box.offsetHeight, gen = (box._gen = (box._gen || 0) + 1);
    box.querySelectorAll('button, input').forEach(x => x.disabled = true);
    const outs = kids(box).map((k, i) => k.animate([{ opacity: 1, transform: 'none', filter: 'blur(0)' }, { opacity: 0, transform: `translateX(${-dir * 46}px) scale(.98)`, filter: 'blur(3px)' }], { duration: 190, delay: i * 14, easing: 'cubic-bezier(.55,0,.8,.3)', fill: 'forwards' }).finished);
    Promise.all(outs).catch(() => {}).then(() => {
      if (gen !== box._gen) return;
      put(true);
      const h1 = box.offsetHeight;
      if (Math.abs(h1 - h0) > 2) { box.style.overflow = 'hidden'; box.animate([{ height: h0 + 'px' }, { height: h1 + 'px' }], { duration: 460, easing: 'cubic-bezier(.3,1.15,.4,1)' }).finished.catch(() => {}).then(() => { box.style.overflow = ''; }); }
      kids(box).forEach((k, i) => k.animate([{ opacity: 0, transform: `translateX(${dir * 64}px) scale(.98)`, filter: 'blur(4px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }], { duration: 560, delay: 20 + i * 38, easing: 'cubic-bezier(.2,1.15,.3,1)', fill: 'backwards' }));
      if (!matchMedia('(pointer:coarse)').matches) box.querySelector('#accName, #accMail')?.focus({ preventScroll: true });
    });
  }
  function gateClose() {
    if (!G) return; const g = G; G = null; g.classList.add('gate-out'); document.documentElement.classList.remove('gated');
    setTimeout(() => g.remove(), 900);
  }
  // after sign-in: a short welcome with the avatar, then the screen dissolves into the app
  function welcome(u, isNew) {
    try { localStorage.setItem('pulse.wasUser', '1'); } catch {}
    let g = G; if (!g) { g = document.createElement('div'); g.className = 'gate solo'; g.innerHTML = '<div class="gate-bg" aria-hidden="true"><i class="g-orb a"></i><i class="g-orb b"></i><i class="g-orb c"></i></div>'; document.body.append(g); G = g; }
    const nm = uname(u).split(/\s+/)[0];
    const sparks = Array.from({ length: 14 }, (_, i) => `<i style="--a:${i * 360 / 14}deg;--d:${(i % 3) * 60}ms"></i>`).join('');
    const w = document.createElement('div'); w.className = 'gate-wel';
    w.innerHTML = `<div class="gw-av"><span class="gw-ring"></span><span class="gw-ring b"></span><span class="gw-sparks">${sparks}</span>${avHTML(u, 'acc-av gw-pic')}</div>
      <h2 class="gw-t">${isNew ? 'Добро пожаловать в Serein' : 'С возвращением'}${nm && nm !== 'Serein' ? `, <em>${esc(nm)}</em>` : ''}!</h2>
      <p class="gw-s">${isNew ? 'Аккаунт создан. Можно синхронизировать медиатеку.' : 'Медиатека синхронизируется'}</p>`;
    g.classList.add('gate-done'); g.append(w);
    setTimeout(gateClose, 2600);
  }
  /* ---------- sidebar profile chip ---------- */
  function paintMe() {
    const side = document.querySelector('.side'); if (!side || !ON) return;
    let el = document.getElementById('sideMe');
    if (!st.token || !st.user) { el && el.remove(); return; }
    if (!el) { el = document.createElement('button'); el.id = 'sideMe'; el.className = 'side-me'; el.onclick = () => go2({ name: 'settings' }); side.append(el); }
    const markup = `${avHTML(st.user, 'acc-av sm')}<span class="side-me-t"><b>${esc(uname(st.user))}</b><small>${C.visibleBusy ? 'Синхронизация…' : C.err ? 'Нет синхронизации' : C.at || st.at ? 'Синхронизировано' : 'Аккаунт Serein'}</small></span>`;
    if (el._pulseMarkup !== markup) { el._pulseMarkup = markup; el.innerHTML = markup; }
  }
  /* ---------- avatar ---------- */
  function avModal() {
    const u = st.user || {};
    modal(`<div class="acc-m"><div class="av-big">${avHTML(u, 'acc-av xl')}</div><h3>Фото профиля</h3><p>${u.own ? 'Ваше фото видно только вам — на ваших устройствах' : u.avatar ? 'Сейчас стоит фото из Google. Можно загрузить своё' : 'Загрузите фото — оно появится на всех ваших устройствах'}</p>
      <div class="acc-err" id="accErr"></div>
      <div class="row">${u.own ? '<button class="btn" data-rm>Убрать фото</button>' : '<button class="btn" data-x>Отмена</button>'}<button class="btn pri" data-up>Загрузить фото</button></div></div>`, m => {
      const err = t => { m.querySelector('#accErr').textContent = t; };
      const x = m.querySelector('[data-x]'); if (x) x.onclick = closeModal;
      const save = async a => { try { const j = await jreq('/me', { method: 'PUT', body: { avatar: a } }); st.user = j.user; saveSt(); closeModal(); paintMe(); if (S.view.name === 'settings') render(true); toast(a ? 'Фото профиля обновлено' : 'Фото профиля убрано'); } catch (e) { err(e.message); } };
      const rm = m.querySelector('[data-rm]'); if (rm) rm.onclick = () => save(null);
      m.querySelector('[data-up]').onclick = () => {
        const i = Object.assign(document.createElement('input'), { type: 'file', accept: 'image/*' });
        i.onchange = async () => {
          const f = i.files[0]; if (!f) return; err('');
          try {
            const bmp = await createImageBitmap(f), n = 256, c = Object.assign(document.createElement('canvas'), { width: n, height: n }), k = Math.min(bmp.width, bmp.height);
            c.getContext('2d').drawImage(bmp, (bmp.width - k) / 2, (bmp.height - k) / 2, k, k, 0, 0, n, n);
            let q = 0.86, d = c.toDataURL('image/jpeg', q); while (d.length > 150000 && q > 0.4) { q -= 0.12; d = c.toDataURL('image/jpeg', q); }
            await save(d);
          } catch { err('Не удалось открыть картинку. Выберите другую'); }
        };
        i.click();
      };
    });
  }
  // Persist only a random rendezvous nonce, never a Google credential.
  const OAUTH = 'pulse.oauth.pending';
  let authTimer = 0, authFlight = false, authAgain = false;
  function authRead() {
    try { const p = JSON.parse(localStorage.getItem(OAUTH) || 'null');
      return p && /^[a-zA-Z0-9_-]{24,64}$/.test(p.state) && Number.isFinite(p.until) ? p : null;
    } catch { return null; }
  }
  function authCancel() { clearTimeout(authTimer); try { localStorage.removeItem(OAUTH); } catch {} }
  function authWait(box) {
    const html = `<div class="gate-wait"><div class="acc-logo g">${G_IC}</div><h2>Вход через Google</h2><p class="gate-sub">Выберите аккаунт в браузере и вернитесь в Serein. Мы завершим вход автоматически.</p><div class="sync-spin"></div><button class="btn" data-check>Проверить вход</button><button class="btn" data-x>Отмена</button></div>`;
    const bind = el => {
      el.querySelector('[data-check]').onclick = () => authCheck();
      el.querySelector('[data-x]').onclick = () => { authCancel(); if (G) gateMode('login'); else closeModal(); };
    };
    if (box) { box._gen = (box._gen || 0) + 1; box.innerHTML = html; bind(box); }
    else modal(html, bind);
  }
  async function authCheck() {
    clearTimeout(authTimer);
    const p = authRead(); if (!p || st.token) return;
    if (Date.now() >= p.until) { authCancel(); if (G) gateMode('login'); else closeModal(); toast('Время ожидания входа истекло. Попробуйте ещё раз'); return; }
    if (authFlight) { authAgain = true; return; }
    authFlight = true;
    try {
      const j = await jreq('/auth/poll?resume=1&state=' + encodeURIComponent(p.state));
      if (authRead()?.state !== p.state || st.token) return;
      if (j.token && j.user) {
        signed(j.token, j.user);
        // A lost poll response is retryable. Acknowledge only after the app saved its session.
        let saved = false; try { saved = JSON.parse(localStorage.getItem(LS) || '{}').token === j.token; } catch {}
        if (saved) { authCancel(); jreq('/auth/ack', { method: 'POST', body: { state: p.state } }).catch(() => {}); }
      }
    } catch { /* Resume/online/manual retry keeps the same nonce until its deadline. */ }
    finally {
      authFlight = false;
      if (authAgain) { authAgain = false; authTimer = setTimeout(authCheck, 0); }
      else if (authRead() && !st.token) authTimer = setTimeout(authCheck, 2000);
    }
  }
  function authWake(e) {
    if (e?.type === 'visibilitychange' && document.hidden) return;
    if (e?.type === 'pulse:auth-return' && e.detail !== authRead()?.state) return;
    if (authRead() && !st.token) authCheck();
  }
  addEventListener('focus', authWake); addEventListener('online', authWake);
  addEventListener('pulse:resume', authWake); addEventListener('pulse:auth-return', authWake);
  document.addEventListener('visibilitychange', authWake);
  async function google(box) {
    if (WEB) { location.href = API + '/api/auth/google/start'; return; }
    authCancel();
    const state = Array.from(crypto.getRandomValues(new Uint8Array(24)), b => b.toString(16).padStart(2, '0')).join('');
    try { localStorage.setItem(OAUTH, JSON.stringify({ state, until: Date.now() + 600e3 })); }
    catch { toast('Не удалось сохранить вход. Разрешите хранение данных приложения'); return; }
    authWait(box && G?.contains(box) ? box : null);
    // Browser sign-in is required by Google; Android explicitly opens it outside WebView.
    const url = `${API}/api/auth/google/start?app=1&state=${state}${window.PulseNative ? '&return=android' : ''}`;
    try { if (window.PulseNative?.openAuth) PulseNative.openAuth(url); else open(url, '_blank'); } catch {}
    authCheck();
  }
  function passModal() {
    modal(`<h3>Пароль</h3><p>${st.user?.google ? 'Задайте пароль, чтобы входить и по почте. Если пароль уже есть, укажите текущий' : 'Укажите текущий пароль и новый'}</p>
      <input class="inp" id="pOld" type="password" placeholder="Текущий пароль" autocomplete="current-password"><input class="inp" id="pNew" type="password" placeholder="Новый пароль (минимум 6 символов)" autocomplete="new-password" style="margin-top:8px">
      <div class="acc-err" id="accErr"></div><div class="row"><button class="btn" data-x>Отмена</button><button class="btn pri" data-ok>Сохранить</button></div>`, m => {
      m.querySelector('[data-x]').onclick = closeModal;
      m.querySelector('[data-ok]').onclick = async () => { try { await jreq('/password', { method: 'POST', body: { old: m.querySelector('#pOld').value, password: m.querySelector('#pNew').value } }); closeModal(); toast('Пароль сохранён'); } catch (e) { m.querySelector('#accErr').textContent = e.message; } };
    });
  }
  function delModal() {
    confirmModal('Удалить аккаунт?', 'Аккаунт и копия медиатеки на сервере будут удалены навсегда. Медиатека на этом устройстве останется', async () => {
      try { await jreq('/account', { method: 'DELETE' }); drop(); toast('Аккаунт удалён'); } catch (e) { toast('Не удалось удалить аккаунт: ' + e.message); }
    }, 'Удалить аккаунт');
  }
  /* ---------- settings section ---------- */
  function when() {
    const at = C.at || st.at; if (!at) return 'ещё не синхронизировано';
    const s = (Date.now() - at) / 1000; if (s < 60) return 'только что';
    if (s < 3600) return Math.round(s / 60) + ' мин назад'; if (s < 86400) return Math.round(s / 3600) + ' ч назад';
    return new Date(at).toLocaleDateString();
  }
  function statusText() { return C.visibleBusy ? 'Синхронизация…' : C.err ? 'Ошибка: ' + C.err : C.at || st.at ? 'Синхронизировано' : 'ещё не синхронизировано'; }
  function section() {
    if (!ON) return '';
    const u = st.user;
    if (!st.token || !u) return `<section class="set-group"><h2>Аккаунт</h2><div class="set-card"><div class="set-row col-m"><div class="lbl"><b>Аккаунт Serein</b><small>Войдите через Google или по почте — медиатека, плейлисты, «Любимое» и оформление будут одинаковыми на телефоне, ПК и в браузере</small></div><div class="set-btns"><button class="btn pri" data-act="cloudlogin">Войти</button><button class="btn" data-act="cloudreg">Создать аккаунт</button></div></div></div></section>`;
    const nm = uname(u);
    return `<section class="set-group"><h2>Аккаунт</h2><div class="set-card">
      <div class="set-row col-m"><div class="acc-me"><button class="acc-av-btn" data-act="cloudav" title="Фото профиля" aria-label="Фото профиля">${avHTML(u)}<span class="acc-cam"><svg viewBox="0 0 24 24"><path d="M9 4h6l1.5 2H20a1 1 0 0 1 1 1v11a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h3.5zm3 4.5a4 4 0 1 0 0 8 4 4 0 0 0 0-8z"/></svg></span></button><div class="lbl"><b class="t-title">${esc(nm)}</b><small><span class="t-title">${esc(u.email || '')}</span>${u.google ? ' · Google' : ''}</small></div></div>
        <div class="set-btns"><button class="btn" data-act="cloudsync">Синхронизировать</button><button class="btn" data-act="cloudout">Выйти</button></div></div>
      <div class="set-row"><div class="lbl"><b>Синхронизация</b><small id="cloudStat">${esc(statusText())}</small></div></div>
      <div class="set-row"><div class="lbl"><b>Одинаковое оформление на всех устройствах</b><small>${S.cfg.syncLook ? 'Тема, цвета, шрифт и анимации меняются сразу на всех ваших устройствах' : 'На каждом устройстве своя тема. Треки, плейлисты и «Любимое» синхронизируются как обычно'}</small></div><div class="switch${S.cfg.syncLook ? ' on' : ''}" data-set="syncLook" role="switch" aria-checked="${!!S.cfg.syncLook}"></div></div>
      ${u.admin ? `<div class="set-row col-m"><div class="lbl"><b>Статистика Serein</b><small>Сколько людей пользуются приложением. Видите только вы</small></div><div class="set-btns"><button class="btn" data-act="cloudstats">Открыть</button></div></div>` : ''}
      <div class="set-row"><div class="set-btns"><button class="btn" data-act="cloudpass">Пароль</button><button class="btn danger" data-act="clouddel">Удалить аккаунт</button></div></div>
    </div></section>`;
  }
  function paint() { const el = document.getElementById('cloudStat'); if (el && el.textContent !== statusText()) el.textContent = statusText(); paintMe(); }
  // owner-only usage stats (the server answers only to the admin account)
  async function statsModal() {
    modal(`<h3>Статистика Serein</h3><div class="ast" id="ast"><div class="ast-load"><span class="spin"></span></div></div><div class="row"><button class="btn" data-x>Закрыть</button></div>`, m => { m.querySelector('[data-x]').onclick = closeModal; });
    const el = () => document.getElementById('ast');
    let d, gh = null;
    try { [d, gh] = await Promise.all([jreq('/admin/stats'), fetch('https://api.github.com/repos/shadow1-ui/PULSE-Music-app/releases?per_page=100').then(r => r.ok ? r.json() : null).catch(() => null)]); }
    catch (e) { if (el()) el().innerHTML = `<div class="q-empty" style="font-size:15px">⚠ ${esc(e.message)}</div>`; return; }
    if (!el()) return;
    const card = (n, l) => `<div class="ast-c"><b>${n}</b><small>${l}</small></div>`;
    const days = []; for (let i = 29; i >= 0; i--) days.push(new Date(Date.now() - i * 864e5).toISOString().slice(0, 10));
    const dm = Object.fromEntries((d.daily || []).map(x => [x.day, x.n])), sm = Object.fromEntries((d.signups || []).map(x => [x.day, x.n]));
    const mx = Math.max(1, ...days.map(k => dm[k] || 0));
    const bars = days.map(k => `<i style="height:${Math.max(3, (dm[k] || 0) / mx * 100)}%" class="${dm[k] ? '' : 'z'}" title="${k.slice(8)}.${k.slice(5, 7)}: ${dm[k] || 0}${sm[k] ? ' · +' + sm[k] : ''}"></i>`).join('');
    const list = (rows, key) => rows && rows.length ? rows.map(r => `<div class="ast-r"><span>${esc(String(r[key]))}</span><b>${r.n}</b></div>`).join('') : '<div class="ast-r"><span>—</span></div>';
    let dl = '';
    if (gh && Array.isArray(gh)) {
      const a = gh.flatMap(r => r.assets || []), sum = f => a.filter(x => f.test(x.name)).reduce((s, x) => s + x.download_count, 0), last = gh[0];
      dl = `<h4>Скачивания на GitHub</h4><div class="ast-r"><span>Android (APK)</span><b>${sum(/\.apk$/i)}</b></div><div class="ast-r"><span>Windows</span><b>${sum(/\.exe$/i)}</b></div>${last ? `<div class="ast-r"><span>${esc(last.tag_name)}</span><b>${(last.assets || []).reduce((s, x) => s + x.download_count, 0)}</b></div>` : ''}<small class="ast-n">Это загрузки файлов, а не люди: обновление тоже считается</small>`;
    }
    el().innerHTML = `<div class="ast-cards">${card(d.today, 'сегодня')}${card(d.week, 'за 7 дней')}${card(d.month, 'за 30 дней')}${card(d.users, 'аккаунтов')}</div>
      <h4>Пользователи по дням</h4><div class="ast-bars">${bars}</div><div class="ast-ax"><span>30 дней назад</span><span>сегодня</span></div>
      <div class="ast-two"><div><h4>Платформы · 7 дней</h4>${list(d.plats, 'plat')}</div><div><h4>Версии · 7 дней</h4>${list(d.vers, 'ver')}</div></div>
      <div class="ast-r"><span>Вход через Google</span><b>${d.google} из ${d.users}</b></div>${dl}
      <small class="ast-n">Только числа, без имён и почт. Считается каждый, кто открыл приложение со своим аккаунтом</small>`;
  }
  function act(a) {
    if (a === 'cloudlogin' || a === 'cloudreg') { C.skip = false; C.reach = null; C.google = null; gate(a === 'cloudreg' ? 'reg' : 'login'); }
    else if (a === 'cloudav') avModal();
    else if (a === 'cloudsync') sync(true); else if (a === 'cloudout') logout();
    else if (a === 'cloudpass') passModal(); else if (a === 'clouddel') delModal();
    else if (a === 'cloudstats') statsModal();
  }
  function start() {
    if (!ON) return;
    const m = location.hash.match(/[#&]auth=([^&]+)/);
    if (m) { history.replaceState(null, '', location.pathname + location.search); st.token = decodeURIComponent(m[1]); jreq('/me').then(j => signed(st.token, j.user)).catch(e => { st = {}; saveSt(); toast('Не удалось войти: ' + e.message); gate(); }); return; }
    if (st.token) { paintMe(); C.last = Date.now(); setTimeout(() => sync(), 1500); jreq('/me').then(j => { if (j.user) { st.user = j.user; saveSt(); paintMe(); } }).catch(() => {}); }
    else {
      gate();
      const pending = authRead();
      if (pending) { authWait(G?.querySelector('.gate-body')); authCheck(); }
    }
  }
  setInterval(paint, 30000);
  return { ON, section, act, start, sync, shareCreate: data => jreq('/playlist-share',{method:'POST',body:data}), shareRevoke: id => jreq('/playlist-share?id='+encodeURIComponent(id),{method:'DELETE'}), shareLoad: id => jreq('/playlist-share?id='+encodeURIComponent(id)), get user() { return st.user; } };
})();
