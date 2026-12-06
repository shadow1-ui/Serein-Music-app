'use strict';
/* Serein: bounded, single-flight loading of the official YouTube IFrame API. */
(function (root, factory) {
  if (typeof module === 'object' && module.exports) module.exports = factory;
  else root.PulseYTLoader = factory(root);
})(typeof window === 'object' ? window : globalThis, function createYouTubeLoader(w, options = {}) {
  const timeout = options.timeoutMs ?? 8000, maxAttempts = options.maxAttempts ?? 3;
  const backoff = options.retryDelayMs ?? 800, poll = options.pollMs ?? 100;
  let flight = null, attempt = 0, state = 'idle', lastError = null;
  const available = () => typeof w.YT?.Player === 'function';
  function ensure() {
    if (available()) { state = 'ready'; return Promise.resolve(w.YT); }
    if (flight) return flight;
    const job = (async () => {
      for (attempt = 1; attempt <= maxAttempts; attempt++) {
        state = 'loading';
        try {
          await new Promise((resolve, reject) => {
            if (available()) { resolve(); return; }
            const tag = w.document.createElement('script');
            let done = false, timer, watcher;
            const previous = w.onYouTubeIframeAPIReady;
            const callback = () => { try { if (typeof previous === 'function') previous(); } catch (_) {} check(); };
            function finish(error) {
              if (done) return; done = true;
              w.clearTimeout(timer); w.clearInterval(watcher);
              tag.onerror = tag.onload = null; tag.remove();
              if (w.onYouTubeIframeAPIReady === callback) w.onYouTubeIframeAPIReady = previous;
              error ? reject(error) : resolve();
            }
            function check() { if (available()) finish(); }
            // iframe_api may leave YT.loading=1 after its widget script fails.
            // Reset only the incomplete bootstrap, never an existing Player implementation.
            if (w.YT && !available()) w.YT.loading = 0;
            w.onYouTubeIframeAPIReady = callback;
            tag.src = 'https://www.youtube.com/iframe_api'; tag.async = true;
            tag.dataset.pulseYoutube = 'loader';
            tag.onerror = () => finish(new Error('YouTube API script failed'));
            tag.onload = check;
            timer = w.setTimeout(() => finish(new Error('YouTube API timed out')), timeout);
            watcher = w.setInterval(check, poll);
            try { (w.document.head || w.document.documentElement).appendChild(tag); }
            catch (error) { finish(error); }
          });
          state = 'ready'; lastError = null; return w.YT;
        } catch (error) {
          lastError = error;
          if (attempt < maxAttempts) {
            state = 'retrying';
            await new Promise(resolve => w.setTimeout(resolve, backoff * attempt));
          }
        }
      }
      state = 'failed'; throw lastError || new Error('YouTube API unavailable');
    })();
    flight = job;
    const clear = () => { if (flight === job) flight = null; };
    job.then(clear, clear);
    return job;
  }
  return { ensure, status: () => ({ state, attempt: Math.min(attempt, maxAttempts), error: lastError?.message || null }) };
});
