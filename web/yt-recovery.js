/* Small shared rules: an embed refusal is not proof that a video was removed. */
(function (root) {
  'use strict';
  const valid = v => typeof v === 'string' && /^[\w-]{11}$/.test(v);
  function videoId(input) {
    const s = String(input || '').trim(); if (valid(s)) return s;
    let u; try { u = new URL(/^https?:\/\//i.test(s) ? s : 'https://' + s); } catch { return null; }
    if (!['http:', 'https:'].includes(u.protocol) || !/^(?:(?:www|m|music)\.)?youtube\.com$|^(?:www\.)?youtu\.be$|^(?:www\.)?youtube-nocookie\.com$/i.test(u.hostname)) return null;
    const v = /(?:^|\.)youtu\.be$/i.test(u.hostname) ? u.pathname.split('/')[1] : u.searchParams.get('v') || u.pathname.match(/^\/(?:shorts|embed|live|v)\/([\w-]{11})(?:\/|$)/)?.[1];
    return valid(v) ? v : null;
  }
  function classify(error) {
    const m = String(error?.message || error || '');
    // Restrictions and anti-abuse answers must not be presented as a deleted video.
    if (/not a bot|confirm you|LOGIN_REQUIRED|sign.?in|log.?in|age.?restrict|inappropriate|country|region|location|copyright|members.only|premium|HTTP (?:401|403|429)|rate|embedding|embed|other websites|error (?:101|150|153)/i.test(m)) return 'restricted';
    if (/error 100\b|video (?:is )?(?:unavailable|removed|deleted|private)|this video is not available|has been removed|private video|recording is not available|видео (?:удалено|недоступно|приватное)/i.test(m)) return 'unavailable';
    if (/network|timeout|timed? ?out|fetch|AbortError|HTTP (?:0|5\d\d)|сеть|сети|нет ответа|интернет/i.test(m)) return 'network';
    return 'unknown';
  }
  function replacement(track, v, duration) {
    if (!track || track.kind !== 'yt' || !valid(v) || v === track.ytId) throw Error('invalid replacement');
    if (track.dl) throw Error('downloaded track');
    const out = { ...track, ytId: v, duration: Number.isFinite(+duration) && +duration > 0 ? +duration : 0, art: 'https://i.ytimg.com/vi/' + v + '/hqdefault.jpg' };
    for (const k of ['noEmbed', 'audioFallback', 'cover', 'titleUnknown']) delete out[k];
    return out;
  }
  const api = { videoId, classify, replacement };
  if (typeof module === 'object' && module.exports) module.exports = api; else root.PulseYTRecovery = api;
})(typeof globalThis === 'object' ? globalThis : this);
