import { serveUpdate } from './updates.js';
/* Serein cloud: accounts (email / Google), library sync, YouTube proxy for the web version, static web app */
const ORIGINS = [/^http:\/\/localhost:47821$/, /^https:\/\/pulse\.local$/, /^http:\/\/localhost(:\d+)?$/, /^http:\/\/127\.0\.0\.1(:\d+)?$/];
const YT_ALLOW = /^https:\/\/(www\.youtube\.com\/youtubei\/|music\.youtube\.com\/youtubei\/|suggestqueries-clients6\.youtube\.com\/|suggestqueries\.google\.com\/|ntfy\.sh\/|lrclib\.net\/api\/|i\.ytimg\.com\/|[\w-]+\.googleusercontent\.com\/|[\w-]+\.ggpht\.com\/|api\.github\.com\/repos\/shadow1-ui\/)/;
const enc = new TextEncoder();
const b64u = b => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
const rnd = (n = 24) => b64u(crypto.getRandomValues(new Uint8Array(n)));
const sha = async s => b64u(await crypto.subtle.digest('SHA-256', enc.encode(s)));
async function hashPass(p, salt = rnd(16)) {
  const k = await crypto.subtle.importKey('raw', enc.encode(p), 'PBKDF2', false, ['deriveBits']);
  const bits = await crypto.subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt: enc.encode(salt), iterations: 100000 }, k, 256);
  return `pbkdf2$${salt}$${b64u(bits)}`;
}
async function checkPass(p, stored) { if (!stored) return false; const [, salt] = stored.split('$'); const h = await hashPass(p, salt); return h.length === stored.length && crypto.subtle.timingSafeEqual ? crypto.subtle.timingSafeEqual(enc.encode(h), enc.encode(stored)) : h === stored; }
function cors(req, env) {
  const o = req.headers.get('Origin') || '';
  const self = new URL(req.url).origin;
  const ok = o === self || ORIGINS.some(r => r.test(o)) || (env.WEB_ORIGIN && o === env.WEB_ORIGIN);
  return ok ? { 'Access-Control-Allow-Origin': o, 'Access-Control-Allow-Credentials': 'false', 'Access-Control-Allow-Headers': 'Authorization, Content-Type, X-Pulse-Rev, X-Pulse-Dev, X-Pulse-H, X-Pulse-Ver, X-Pulse-Plat, X-YouTube-Client-Name, X-YouTube-Client-Version, X-Goog-Visitor-Id', 'Access-Control-Allow-Methods': 'GET, POST, PUT, DELETE, OPTIONS', 'Access-Control-Expose-Headers': 'X-Pulse-Rev, X-Pulse-Updated, X-Pulse-Dev', 'Access-Control-Max-Age': '86400', Vary: 'Origin' } : { Vary: 'Origin' };
}
const J = (d, st = 200, h = {}) => new Response(JSON.stringify(d), { status: st, headers: { 'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', ...h } });
const E = (msg, st = 400, h) => J({ error: msg }, st, h);
const okEmail = e => /^[^\s@]{1,64}@[^\s@]{1,255}\.[^\s@]{2,}$/.test(e);
const pub = u => ({ id: u.id, email: u.email, name: u.name, google: !!u.google, avatar: u.avatar || u.gpic || null, own: !!u.avatar, since: u.created || 0 });
// "Have I Been Pwned" k-anonymity check: only the first 5 hex chars of the SHA-1 leave the server; on any error the password is allowed
async function pwned(p) {
  try {
    const h = [...new Uint8Array(await crypto.subtle.digest('SHA-1', enc.encode(p)))].map(b => b.toString(16).padStart(2, '0')).join('').toUpperCase();
    const ac = new AbortController(), t = setTimeout(() => ac.abort(), 3000);
    const r = await fetch('https://api.pwnedpasswords.com/range/' + h.slice(0, 5), { headers: { 'Add-Padding': 'true', 'User-Agent': 'Serein-cloud' }, signal: ac.signal }); clearTimeout(t);
    if (!r.ok) return 0;
    for (const l of (await r.text()).split('\n')) { const [suf, n] = l.trim().split(':'); if (suf === h.slice(5)) return +n || 0; }
  } catch {}
  return 0;
}
const PWNED = 'Этот пароль уже встречался в утечках данных других сайтов, его легко подобрать. Придумайте другой, уникальный пароль';

async function limit(env, key, max, win) { // simple fixed-window rate limit
  const now = Date.now(), r = await env.DB.prepare('SELECT n, t FROM hits WHERE k=?').bind(key).first();
  if (!r || now - r.t > win) { await env.DB.prepare('INSERT OR REPLACE INTO hits (k,n,t) VALUES (?,1,?)').bind(key, now).run(); return true; }
  if (r.n >= max) return false;
  await env.DB.prepare('UPDATE hits SET n=n+1 WHERE k=?').bind(key).run(); return true;
}
// anonymous usage stats for the owner: one row per user · day · platform (no names, no emails)
const day = t => new Date(t).toISOString().slice(0, 10);
async function track(req, env, uid) {
  const ua = req.headers.get('User-Agent') || '', hp = req.headers.get('X-Pulse-Plat') || '';
  const plat = /^(Android|Windows|Web)$/.test(hp) ? hp : /Electron/.test(ua) ? 'Windows' : /; wv\)|Android.*Version\/[\d.]+ Chrome/.test(ua) ? 'Android' : 'Web';
  const ver = (req.headers.get('X-Pulse-Ver') || '').replace(/[^\d.]/g, '').slice(0, 12) || '?';
  try { await env.DB.prepare('INSERT OR REPLACE INTO act (day,uid,plat,ver) VALUES (?,?,?,?)').bind(day(Date.now()), uid, plat, ver).run(); } catch {}
}
const isAdmin = (env, u) => !!(u && u.email && env.ADMIN_EMAIL && String(env.ADMIN_EMAIL).toLowerCase().split(/[\s,]+/).includes(u.email.toLowerCase()));
async function adminStats(env) {
  const now = Date.now(), d = n => day(now - n * 864e5), q = (sql, ...b) => env.DB.prepare(sql).bind(...b);
  const one = async (sql, ...b) => Object.values(await q(sql, ...b).first() || { n: 0 })[0] || 0;
  const all = async (sql, ...b) => (await q(sql, ...b).all()).results || [];
  return {
    users: await one('SELECT COUNT(*) FROM users'), google: await one('SELECT COUNT(*) FROM users WHERE google IS NOT NULL'),
    today: await one('SELECT COUNT(DISTINCT uid) FROM act WHERE day=?', d(0)),
    week: await one('SELECT COUNT(DISTINCT uid) FROM act WHERE day>?', d(7)),
    month: await one('SELECT COUNT(DISTINCT uid) FROM act WHERE day>?', d(30)),
    daily: await all('SELECT day, COUNT(DISTINCT uid) n FROM act WHERE day>? GROUP BY day ORDER BY day', d(30)),
    signups: await all("SELECT date(created/1000,'unixepoch') day, COUNT(*) n FROM users WHERE created>? GROUP BY day ORDER BY day", now - 30 * 864e5),
    plats: await all('SELECT plat, COUNT(DISTINCT uid) n FROM act WHERE day>? GROUP BY plat ORDER BY n DESC', d(7)),
    vers: await all('SELECT ver, COUNT(*) n FROM (SELECT uid, ver, MAX(day) md FROM act WHERE day>? GROUP BY uid) GROUP BY ver ORDER BY n DESC', d(7)),
  };
}
async function newSession(env, uid, dev) { const tok = rnd(32); await env.DB.prepare('INSERT INTO sessions (tok,uid,created,seen,dev) VALUES (?,?,?,?,?)').bind(await sha(tok), uid, Date.now(), Date.now(), String(dev || '').slice(0, 40)).run(); return tok; }
async function auth(req, env) {
  const h = req.headers.get('Authorization') || ''; const tok = h.startsWith('Bearer ') ? h.slice(7) : ''; if (!tok) return null;
  const s = await env.DB.prepare('SELECT s.tok, s.seen, u.* FROM sessions s JOIN users u ON u.id = s.uid WHERE s.tok=?').bind(await sha(tok)).first();
  if (!s) return null;
  const now = Date.now();
  if (now - s.seen > 3600e3 || day(s.seen) !== day(now)) { await env.DB.prepare('UPDATE sessions SET seen=? WHERE tok=?').bind(now, s.tok).run(); await track(req, env, s.id); }
  return s;
}
// pages shown in the browser during Google sign-in: Russian / Ukrainian / English by the browser language
const PG = { 'Открыть Serein': ['Відкрити Serein', 'Open Serein'], 'Вход через Google недоступен': ['Вхід через Google недоступний', 'Google sign-in is unavailable'], 'Он ещё не настроен на сервере. Войдите по почте и паролю.': ['Його ще не налаштовано на сервері. Увійдіть поштою й паролем.', 'It is not set up on the server yet. Please sign in with email and password.'],
  'Вход отменён': ['Вхід скасовано', 'Sign-in cancelled'], 'Можно закрыть эту вкладку и вернуться в Serein.': ['Можна закрити цю вкладку й повернутися в Serein.', 'You can close this tab and return to Serein.'],
  'Не удалось войти': ['Не вдалося увійти', "Couldn't sign in"], 'Google не подтвердил вход. Попробуйте ещё раз.': ['Google не підтвердив вхід. Спробуйте ще раз.', "Google didn't confirm the sign-in. Please try again."], 'Google не вернул данные профиля.': ['Google не повернув дані профілю.', "Google didn't return the profile data."],
  'Вы вошли в Serein': ['Ви увійшли в Serein', "You're signed in to Serein"], 'Вернитесь в приложение — вход завершится сам. Эту вкладку можно закрыть.': ['Поверніться в застосунок — вхід завершиться сам. Цю вкладку можна закрити.', 'Return to the app — sign-in will finish automatically. You can close this tab.'] };
let LANG = -1; const L = s => (LANG < 0 ? s : (PG[s] || [])[LANG] || s);
const page = (title, text, extra = '') => new Response(`<!doctype html><html lang="${['ru', 'uk', 'en'][LANG + 1]}"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Serein</title><style>body{margin:0;min-height:100vh;display:grid;place-items:center;background:radial-gradient(circle at 30% 20%,#ff3d8133,transparent 40%),radial-gradient(circle at 70% 80%,#7c5cff33,transparent 45%),#07050d;color:#fff;font:16px/1.5 system-ui,Segoe UI,sans-serif;text-align:center}main{padding:40px 28px;max-width:420px}b{display:block;font-size:26px;margin:14px 0 6px}p{color:#ffffffa0;margin:0}.l{width:64px;height:64px;margin:auto;border-radius:20px;background:linear-gradient(135deg,#ff3d81,#7c5cff);display:grid;place-items:center}</style></head><body><main><div class="l"><svg width="40" height="40" viewBox="0 0 64 64"><path d="M8 34h10l5-15 9 30 6-21 4 6h14" fill="none" stroke="#fff" stroke-width="5" stroke-linecap="round" stroke-linejoin="round"/></svg></div><b>${L(title)}</b><p>${L(text)}</p>${extra}</main></body></html>`, { headers: { 'Content-Type': 'text/html; charset=utf-8', 'Cache-Control': 'no-store' } });

async function upsertGoogle(env, prof) {
  let u = await env.DB.prepare('SELECT * FROM users WHERE google=?').bind(prof.sub).first();
  if (!u && prof.email && prof.email_verified) { u = await env.DB.prepare('SELECT * FROM users WHERE email=?').bind(prof.email.toLowerCase()).first(); if (u) await env.DB.prepare('UPDATE users SET google=? WHERE id=?').bind(prof.sub, u.id).run(); }
  if (!u) { u = { id: rnd(12), email: (prof.email || '').toLowerCase() || null, name: (prof.name || prof.given_name || 'Serein').slice(0, 40), google: prof.sub, created: Date.now() }; await env.DB.prepare('INSERT INTO users (id,email,name,pass,google,created) VALUES (?,?,?,?,?,?)').bind(u.id, u.email, u.name, null, u.google, Date.now()).run(); }
  const pic = /^https:\/\/[\w.-]+\.googleusercontent\.com\//.test(prof.picture || '') ? String(prof.picture).slice(0, 500) : null;
  if (pic && pic !== u.gpic) { await env.DB.prepare('UPDATE users SET gpic=? WHERE id=?').bind(pic, u.id).run(); u.gpic = pic; }
  return u;
}

const DL_CLIENTS = [
      { n: 'VISIONOS', id: 101, v: '1.02', ua: 'Mozilla/5.0 (Macintosh; Intel Mac OS X 15_7_3) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/26.0 Safari/605.1.15', x: { deviceMake: 'Apple', deviceModel: 'RealityDevice17,1', osName: 'visionOS', osVersion: '26.5.23O471' } },
      { n: 'IOS', id: 5, v: '20.10.4', ua: 'com.google.ios.youtube/20.10.4 (iPhone16,2; U; CPU iOS 18_3_2 like Mac OS X;)', x: { deviceMake: 'Apple', deviceModel: 'iPhone16,2', osName: 'iPhone', osVersion: '18.3.2.22D82' } },
      { n: 'ANDROID_VR', id: 28, v: '1.60.19', ua: 'com.google.android.apps.youtube.vr.oculus/1.60.19 (Linux; U; Android 12L; eureka-user Build/SQ3A.220605.009.A1) gzip', x: { deviceMake: 'Oculus', deviceModel: 'Quest 3', androidSdkVersion: 32, osName: 'Android', osVersion: '12L' } }];
async function api(req, env, url, H) {
  const al = (req.headers.get('Accept-Language') || '').toLowerCase(); LANG = /^(ru|be|kk)/.test(al) ? -1 : /^uk/.test(al) ? 0 : /^[a-z]/.test(al) && !/^ru/.test(al) ? 1 : -1;
  const p = url.pathname.slice(4), m = req.method, ip = req.headers.get('CF-Connecting-IP') || 'x';
  const body = async () => { try { return await req.json(); } catch { return {}; } };
  if (p.startsWith('/update/')) return serveUpdate(req, url, H);
  if (p === '/ping') return J({ ok: true, google: !!env.GOOGLE_ID }, 200, H);
  if (p === '/auth/register' && m === 'POST') {
    if (!await limit(env, 'reg:' + ip, 10, 3600e3)) return E('Слишком много попыток. Повторите позже', 429, H);
    const { email = '', password = '', name = '', dev } = await body(), em = String(email).trim().toLowerCase();
    if (!okEmail(em)) return E('Проверьте адрес почты', 400, H);
    if (String(password).length < 6) return E('Пароль должен содержать минимум 6 символов', 400, H);
    if (await env.DB.prepare('SELECT id FROM users WHERE email=?').bind(em).first()) return E('Аккаунт с этой почтой уже есть. Войдите', 409, H);
    if (await pwned(String(password))) return E(PWNED, 400, H);
    const u = { id: rnd(12), email: em, name: String(name || em.split('@')[0]).trim().slice(0, 40), created: Date.now() };
    await env.DB.prepare('INSERT INTO users (id,email,name,pass,google,created) VALUES (?,?,?,?,?,?)').bind(u.id, u.email, u.name, await hashPass(String(password)), null, Date.now()).run();
    return J({ token: await newSession(env, u.id, dev), user: pub(u) }, 200, H);
  }
  if (p === '/auth/login' && m === 'POST') {
    if (!await limit(env, 'login:' + ip, 20, 900e3)) return E('Слишком много попыток. Повторите через 15 минут', 429, H);
    const { email = '', password = '', dev } = await body(), em = String(email).trim().toLowerCase();
    const u = await env.DB.prepare('SELECT * FROM users WHERE email=?').bind(em).first();
    if (!u || !await checkPass(String(password), u.pass)) return E(u && !u.pass ? 'Этот аккаунт создан через Google. Войдите через Google' : 'Неверная почта или пароль', 401, H);
    return J({ token: await newSession(env, u.id, dev), user: pub(u) }, 200, H);
  }
  // Google sign-in: apps open it in the system browser and poll for the result with a one-time state
  if (p === '/auth/google/start') {
    if (!env.GOOGLE_ID) return page('Вход через Google недоступен', 'Он ещё не настроен на сервере. Войдите по почте и паролю.');
    const st = (url.searchParams.get('state') || '').replace(/[^\w-]/g, '').slice(0, 64), app = url.searchParams.get('app') === '1';
    const state = (app ? (url.searchParams.get('return') === 'android' ? 'd.' : 'a.') : 'w.') + (st || rnd(16));
    const q = new URLSearchParams({ client_id: env.GOOGLE_ID, redirect_uri: url.origin + '/api/auth/google/cb', response_type: 'code', scope: 'openid email profile', state, prompt: 'select_account' });
    return Response.redirect('https://accounts.google.com/o/oauth2/v2/auth?' + q, 302);
  }
  if (p === '/auth/google/cb') {
    const code = url.searchParams.get('code'), state = url.searchParams.get('state') || '';
    if (!code) return page('Вход отменён', 'Можно закрыть эту вкладку и вернуться в Serein.');
    const tr = await fetch('https://oauth2.googleapis.com/token', { method: 'POST', headers: { 'Content-Type': 'application/x-www-form-urlencoded' }, body: new URLSearchParams({ code, client_id: env.GOOGLE_ID, client_secret: env.GOOGLE_SECRET, redirect_uri: url.origin + '/api/auth/google/cb', grant_type: 'authorization_code' }) });
    const tj = await tr.json().catch(() => ({}));
    if (!tj.access_token) return page('Не удалось войти', 'Google не подтвердил вход. Попробуйте ещё раз.');
    const prof = await (await fetch('https://openidconnect.googleapis.com/v1/userinfo', { headers: { Authorization: 'Bearer ' + tj.access_token } })).json();
    if (!prof.sub) return page('Не удалось войти', 'Google не вернул данные профиля.');
    const u = await upsertGoogle(env, prof), tok = await newSession(env, u.id, /^[ad]\./.test(state) ? 'app' : 'web');
    if (/^[ad]\./.test(state)) {
      const nonce = state.slice(2);
      if (!/^[a-zA-Z0-9_-]{24,64}$/.test(nonce)) return page('Не удалось войти', 'Google не подтвердил вход. Попробуйте ещё раз.');
      await env.DB.prepare('DELETE FROM pending WHERE created < ?').bind(Date.now() - 600e3).run();
      await env.DB.prepare('INSERT OR REPLACE INTO pending (state,tok,created) VALUES (?,?,?)').bind(nonce, tok, Date.now()).run();
      const back = state.startsWith('d.') ? `<p style="margin-top:24px"><a style="display:inline-block;padding:12px 24px;border-radius:14px;background:#7c5cff;color:white;text-decoration:none" href="pulse://auth?state=${encodeURIComponent(nonce)}">${L('Открыть Serein')}</a></p>` : '';
      return page('Вы вошли в Serein', 'Вернитесь в приложение — вход завершится сам. Эту вкладку можно закрыть.', back);
    }
    return new Response(null, { status: 302, headers: { Location: '/#auth=' + encodeURIComponent(tok) } });
  }
  if (p === '/auth/poll') {
    const state = url.searchParams.get('state') || '';
    if (!/^[a-zA-Z0-9_-]{24,64}$/.test(state)) return E('Некорректный запрос', 400, H);
    const r = await env.DB.prepare('SELECT tok, created FROM pending WHERE state=?').bind(state).first();
    if (!r) return J({ wait: true }, 200, H);
    if (r.created < Date.now() - 600e3) {
      await env.DB.prepare('DELETE FROM pending WHERE state=?').bind(state).run();
      return J({ wait: true }, 200, H);
    }
    const u = await env.DB.prepare('SELECT u.* FROM sessions s JOIN users u ON u.id=s.uid WHERE s.tok=?').bind(await sha(r.tok)).first();
    if (!u) return J({ wait: true }, 200, H);
    // Old clients still consume once; new clients explicitly acknowledge durable delivery.
    if (url.searchParams.get('resume') !== '1') await env.DB.prepare('DELETE FROM pending WHERE state=?').bind(state).run();
    return J({ token: r.tok, user: pub(u) }, 200, H);
  }
  if (p === '/auth/ack' && req.method === 'POST') {
    const { state } = await req.json();
    if (!/^[a-zA-Z0-9_-]{24,64}$/.test(state || '')) return E('Некорректный запрос', 400, H);
    const token = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
    const r = await env.DB.prepare('SELECT tok, created FROM pending WHERE state=?').bind(state).first();
    if (r && (!token || await sha(token) !== await sha(r.tok))) return E('Нет доступа', 403, H);
    if (r) await env.DB.prepare('DELETE FROM pending WHERE state=? AND tok=?').bind(state, r.tok).run();
    return J({ ok: true }, 200, H);
  }
  // YouTube & co for the web version (the browser cannot call them because of CORS)
  if (p === '/yt') {
    const t = url.searchParams.get('u') || '';
    if (!YT_ALLOW.test(t)) return E('blocked', 403, H);
    if (!await limit(env, 'yt:' + ip, 600, 600e3)) return E('rate', 429, H);
    const hd = {}; for (const [k, v] of req.headers) if (/^(content-type|x-youtube-client-name|x-youtube-client-version|x-goog-visitor-id|accept|user-agent)$/i.test(k)) hd[k] = v;
    if (!hd['user-agent']) hd['user-agent'] = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Safari/537.36';
    const xh = req.headers.get('X-Pulse-H'); if (xh) try { Object.assign(hd, JSON.parse(xh)); } catch {}
    const r = await fetch(t, { method: m === 'POST' ? 'POST' : 'GET', body: m === 'POST' ? await req.arrayBuffer() : undefined, headers: hd });
    const rh = new Headers(H); rh.set('Content-Type', r.headers.get('content-type') || 'application/octet-stream'); rh.set('Cache-Control', /ytimg|ggpht|googleusercontent/.test(t) ? 'public, max-age=86400' : 'no-store');
    return new Response(r.body, { status: r.status, headers: rh });
  }
  // offline download for the web version: player request + audio bytes in one go (the link is tied to the address that asked for it)
  if (p === '/dl') {
    const v = url.searchParams.get('v') || ''; if (!/^[\w-]{11}$/.test(v)) return E('bad id', 400, H);
    if (!await limit(env, 'dl:' + ip, 200, 3600e3)) return E('rate', 429, H);
    const low = url.searchParams.get('q') === 'low', want = low ? [139, 249, 140, 250, 251] : [140, 251, 250, 139, 249];
    const rank = m => /bot|LOGIN_REQUIRED/i.test(m) ? 3 : /HTTP 4/.test(m) ? 2 : 1; let last = '';
    const keep = m => { if (!last || rank(m) >= rank(last)) last = m; };
    const get = async (u, ua, a, z) => { for (let k = 0; ; k++) { try { const r = await fetch(u + `&range=${a}-${z}`, { headers: { 'User-Agent': ua } }); if (r.ok || r.status === 403 || k >= 2) return r; } catch (e) { if (k >= 2) throw e; } await new Promise(r => setTimeout(r, 400 * (k + 1))); } };
    for (const c of DL_CLIENTS) {
      try {
        const r = await fetch('https://www.youtube.com/youtubei/v1/player?prettyPrint=false', { method: 'POST', headers: { 'Content-Type': 'application/json', 'User-Agent': c.ua, 'X-YouTube-Client-Name': String(c.id), 'X-YouTube-Client-Version': c.v }, body: JSON.stringify({ context: { client: { clientName: c.n, clientVersion: c.v, hl: 'en', gl: 'US', userAgent: c.ua, ...c.x } }, videoId: v, contentCheckOk: true, racyCheckOk: true }) });
        const j = await r.json(), ps = j.playabilityStatus || {};
        if (ps.status !== 'OK') { keep(ps.status + ': ' + (ps.reason || '')); continue; }
        const fm = (j.streamingData?.adaptiveFormats || []).filter(f => f.url && /^audio\//.test(f.mimeType || '') && !f.isDrc && !/drc/i.test(f.audioTrack?.id || ''));
        let f = null; for (const it of want) { f = fm.find(x => x.itag === it); if (f) break; } f = f || fm[0]; if (!f) { keep('нет аудиодорожки'); continue; }
        const len = +f.contentLength || 0, mime = String(f.mimeType).split(';')[0];
        if (!len) { keep('no length'); continue; }
        // without a "PO token" some clients only give the first ~1 MB, so the end of the file is checked before answering
        const pz = await get(f.url, c.ua, Math.max(0, len - 4096), len - 1); await pz.arrayBuffer();
        if (!pz.ok) { keep('HTTP ' + pz.status); continue; }
        const { readable, writable } = new TransformStream(); const w = writable.getWriter();
        (async () => { try { const CH = 2 << 20; for (let o = 0; o < len; o += CH) { const z = Math.min(len, o + CH) - 1, pr = await get(f.url, c.ua, o, z); if (!pr.ok) throw new Error('HTTP ' + pr.status); let n = 0; const rd = pr.body.getReader(); for (;;) { const { done, value } = await rd.read(); if (done) break; n += value.length; await w.write(value); } if (n !== z - o + 1) throw new Error('short part'); } await w.close(); } catch (e) { try { await w.abort(e); } catch {} } })();
        return new Response(readable, { headers: { ...H, 'Content-Type': mime, 'Content-Length': String(len), 'X-Pulse-Len': String(len), 'X-Pulse-Client': c.n, 'X-Pulse-Itag': String(f.itag), 'X-Pulse-Dur': String(j.videoDetails?.lengthSeconds || 0), 'Access-Control-Expose-Headers': 'X-Pulse-Client, X-Pulse-Itag, X-Pulse-Dur, X-Pulse-Len, Content-Length', 'Cache-Control': 'no-store' } });
      } catch (e) { keep(String(e.message || e)); }
    }
    return E(last || 'нет ответа', 502, H);
  }
  // Possession of the unguessable ID grants read-only access. Revocation removes the row.
  if (p === '/playlist-share' && m === 'GET') {
    const id=url.searchParams.get('id')||''; if(!/^[A-Za-z0-9_-]{24}$/.test(id))return E('Ссылка некорректна',400,H);
    if(!await limit(env,'share-read:'+ip,300,600e3))return E('Слишком много запросов',429,H);
    const row=await env.DB.prepare('SELECT name,tracks FROM playlist_shares WHERE id=?').bind(id).first();
    if(!row)return E('Ссылка отозвана или плейлист недоступен',404,H);
    return J({name:row.name,ids:JSON.parse(row.tracks)},200,H);
  }
  // everything below needs a session
  const me = await auth(req, env);
  if (!me) return E('Войдите в аккаунт', 401, H);
  if (p === '/playlist-share' && m === 'POST') {
    if(!await limit(env,'share-write:'+me.id,120,3600e3))return E('Слишком много запросов',429,H);
    const b=await body(),name=typeof b.name==='string'?b.name.trim().slice(0,80):'',ids=b.ids;
    if(!name||!Array.isArray(ids)||!ids.length||ids.length>2000||!ids.every(v=>typeof v==='string'&&/^[A-Za-z0-9_-]{11}$/.test(v)))return E('Плейлист не подходит для публикации',400,H);
    let id=typeof b.id==='string'?b.id:'';
    if(id){if(!/^[A-Za-z0-9_-]{24}$/.test(id))return E('Некорректная ссылка',400,H);const owned=await env.DB.prepare('SELECT id FROM playlist_shares WHERE id=? AND uid=?').bind(id,me.id).first();if(!owned)return E('Нет доступа к ссылке',403,H);await env.DB.prepare('UPDATE playlist_shares SET name=?,tracks=?,updated=? WHERE id=? AND uid=?').bind(name,JSON.stringify(ids),Date.now(),id,me.id).run();}
    else {const count=await env.DB.prepare('SELECT COUNT(*) AS n FROM playlist_shares WHERE uid=?').bind(me.id).first();if((count?.n||0)>=100)return E('Слишком много общих ссылок',429,H);id=rnd(18);await env.DB.prepare('INSERT INTO playlist_shares(id,uid,name,tracks,updated) VALUES (?,?,?,?,?)').bind(id,me.id,name,JSON.stringify(ids),Date.now()).run();}
    return J({id},200,H);
  }
  if (p === '/playlist-share' && m === 'DELETE') {
    const id=url.searchParams.get('id')||'';if(!/^[A-Za-z0-9_-]{24}$/.test(id))return E('Некорректная ссылка',400,H);
    await env.DB.prepare('DELETE FROM playlist_shares WHERE id=? AND uid=?').bind(id,me.id).run();return J({ok:true},200,H);
  }
  if (p === '/me') {
    if (m === 'PUT') {
      const b = await body(); if (b.name) await env.DB.prepare('UPDATE users SET name=? WHERE id=?').bind(String(b.name).trim().slice(0, 40), me.id).run();
      if ('avatar' in b) {
        const a = b.avatar ? String(b.avatar) : null;
        if (a && (!/^data:image\/(jpeg|webp|png);base64,[\w+/=]+$/.test(a) || a.length > 200000)) return E('Картинка не подходит. Выберите другую', 400, H);
        await env.DB.prepare('UPDATE users SET avatar=? WHERE id=?').bind(a, me.id).run();
      }
    }
    const u = await env.DB.prepare('SELECT * FROM users WHERE id=?').bind(me.id).first(), l = await env.DB.prepare('SELECT rev, updated, length(data) AS size, dev FROM libs WHERE uid=?').bind(me.id).first();
    await track(req, env, me.id);
    return J({ user: { ...pub(u), admin: isAdmin(env, u) || undefined }, lib: l || null }, 200, H);
  }
  if (p === '/admin/stats') {
    const u = await env.DB.prepare('SELECT * FROM users WHERE id=?').bind(me.id).first();
    if (!isAdmin(env, u)) return E('Not found', 404, H);
    return J(await adminStats(env), 200, H);
  }
  if (p === '/logout' && m === 'POST') { await env.DB.prepare('DELETE FROM sessions WHERE tok=?').bind(me.tok).run(); return J({ ok: true }, 200, H); }
  if (p === '/password' && m === 'POST') {
    const { old = '', password = '' } = await body();
    if (me.pass && !await checkPass(String(old), me.pass)) return E('Текущий пароль указан неверно', 401, H);
    if (String(password).length < 6) return E('Пароль должен содержать минимум 6 символов', 400, H);
    if (await pwned(String(password))) return E(PWNED, 400, H);
    await env.DB.prepare('UPDATE users SET pass=? WHERE id=?').bind(await hashPass(String(password)), me.id).run(); return J({ ok: true }, 200, H);
  }
  if (p === '/account' && m === 'DELETE') { for (const t of ['sessions', 'libs', 'act', 'playlist_shares']) await env.DB.prepare(`DELETE FROM ${t} WHERE uid=?`).bind(me.id).run(); await env.DB.prepare('DELETE FROM users WHERE id=?').bind(me.id).run(); return J({ ok: true }, 200, H); }
  // library: gzip-compressed JSON, optimistic concurrency by revision number
  if (p === '/library') {
    if (m === 'GET') {
      const l = await env.DB.prepare('SELECT rev, data, updated, dev FROM libs WHERE uid=?').bind(me.id).first();
      if (!l) return new Response(null, { status: 204, headers: { ...H, 'X-Pulse-Rev': '0' } });
      const since = +url.searchParams.get('since') || 0;
      if (since && since >= l.rev) return new Response(null, { status: 304, headers: { ...H, 'X-Pulse-Rev': String(l.rev) } });
      return new Response(new Uint8Array(l.data), { headers: { ...H, 'Content-Type': 'application/octet-stream', 'X-Pulse-Rev': String(l.rev), 'X-Pulse-Updated': String(l.updated), 'X-Pulse-Dev': l.dev || '', 'Cache-Control': 'no-store' } });
    }
    if (m === 'PUT') {
      const base = +req.headers.get('X-Pulse-Rev') || 0, data = await req.arrayBuffer();
      if (data.byteLength > 1.9e6) return E('Медиатека слишком большая для синхронизации', 413, H);
      // One compare-and-swap statement: two clients cannot both overwrite revision N.
      const row = await env.DB.prepare(`INSERT INTO libs (uid,rev,data,updated,dev)
        SELECT ?,1,?,?,? WHERE ?=0 OR EXISTS(SELECT 1 FROM libs WHERE uid=?)
        ON CONFLICT(uid) DO UPDATE SET rev=libs.rev+1,data=excluded.data,updated=excluded.updated,dev=excluded.dev
        WHERE libs.rev=? RETURNING rev`).bind(me.id, data, Date.now(), String(req.headers.get('X-Pulse-Dev') || '').slice(0, 40), base, me.id, base).first();
      if (!row) return E('conflict', 409, H);
      return J({ rev: row.rev }, 200, { ...H, 'X-Pulse-Rev': String(row.rev) });
    }
  }
  return E('not found', 404, H);
}

export default {
  async fetch(req, env) {
    const url = new URL(req.url);
    if (url.pathname.startsWith('/api/')) {
      const H = cors(req, env);
      if (req.method === 'OPTIONS') return new Response(null, { status: 204, headers: H });
      try { return await api(req, env, url, H); } catch (e) { return E('Ошибка сервера: ' + (e.message || e), 500, H); }
    }
    return env.ASSETS.fetch(req);
  },
};
