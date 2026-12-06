package com.pulse.player;

import android.app.Activity;
import android.content.Context;
import android.content.Intent;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.view.View;
import android.webkit.CookieManager;
import android.webkit.JavascriptInterface;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;
import android.widget.FrameLayout;
import android.content.ContentValues;
import android.provider.MediaStore;
import android.util.Base64;
import android.widget.Toast;
import java.io.ByteArrayOutputStream;
import java.io.File;
import java.io.FileOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.util.Iterator;
import java.io.IOException;
import java.util.HashMap;
import java.util.concurrent.ConcurrentHashMap;
import org.json.JSONObject;

public class MainActivity extends Activity {
    private static final class HttpTask {
        private boolean cancelled;
        private HttpURLConnection connection;
        synchronized boolean attach(HttpURLConnection c) { if (cancelled) { c.disconnect(); return false; } connection = c; return true; }
        synchronized void cancel() { cancelled = true; if (connection != null) connection.disconnect(); }
        synchronized boolean isCancelled() { return cancelled; }
    }
    private final ConcurrentHashMap<String,HttpTask> httpTasks = new ConcurrentHashMap<>();
    static final String HOST = "pulse.local";
    static final String START = "https://pulse.local/index.html";
    // offline downloads: the page pulls YouTube audio / covers through https://pulse.local/__dl?u=…  (same origin, no CORS)
    static WebResourceResponse dlProxy(Uri u) {
        HashMap<String, String> h = new HashMap<>();
        h.put("Cache-Control", "no-store");
        int first = 0;
        try {
            String target = u.getQueryParameter("u"), ua = u.getQueryParameter("ua");
            if (ua == null || ua.isEmpty()) ua = "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36";
            URL t = new URL(target);
            if (!dlHostOK(t)) throw new IOException("host not allowed");
            // googlevideo links are tied to the address family they were issued for (ip=…): with both IPv4 and IPv6 the
            // system may connect over the other one → HTTP 403. Then the file is fetched again over the right family.
            String ip = Uri.parse(target).getQueryParameter("ip");
            int fam = ip == null ? 0 : ip.contains(":") ? 6 : ip.matches("\\d+\\.\\d+\\.\\d+\\.\\d+") ? 4 : 0;
            HttpURLConnection c = (HttpURLConnection) t.openConnection();
            c.setConnectTimeout(15000); c.setReadTimeout(30000); c.setInstanceFollowRedirects(true);
            c.setRequestProperty("User-Agent", ua);
            int st = c.getResponseCode();
            if (st == 403 && fam != 0 && host(t).endsWith(".googlevideo.com")) {
                first = st; try { c.disconnect(); } catch (Exception ignored) {}
                WebResourceResponse r = rawGet(t, ua, fam, h, 0);
                if (r != null) return r;
                return new WebResourceResponse("text/plain", "utf-8", 403, "Forbidden", h, null);
            }
            InputStream in = st >= 400 ? c.getErrorStream() : c.getInputStream();
            String ct = c.getContentType(); if (ct == null) ct = "application/octet-stream";
            if (st == 206) st = 200;
            if (st >= 300 && st < 400) st = 502;
            h.put("X-Pulse-Via", "java");
            return new WebResourceResponse(ct.split(";")[0].trim(), null, st, st >= 400 ? "Error" : "OK", h, in);
        } catch (Exception e) {
            return new WebResourceResponse("text/plain", "utf-8", first > 0 ? first : 502, "Bad Gateway", h, null);
        }
    }
    static String host(URL t) { return t.getHost() == null ? "" : t.getHost().toLowerCase(); }
    static boolean dlHostOK(URL t) {
        String host = host(t);
        return "https".equals(t.getProtocol()) && (host.endsWith(".googlevideo.com") || host.equals("i.ytimg.com") || host.endsWith(".googleusercontent.com") || host.endsWith(".ggpht.com"));
    }
    // minimal HTTPS GET over a chosen address family (IPv4 / IPv6), with SNI and hostname check
    static WebResourceResponse rawGet(URL t, String ua, int fam, HashMap<String, String> h, int hops) throws Exception {
        String host = host(t);
        java.net.InetAddress addr = null;
        for (java.net.InetAddress a : java.net.InetAddress.getAllByName(host))
            if (fam == 6 ? a instanceof java.net.Inet6Address : a instanceof java.net.Inet4Address) { addr = a; break; }
        if (addr == null) return null;
        java.net.Socket raw = new java.net.Socket();
        raw.connect(new java.net.InetSocketAddress(addr, 443), 15000);
        raw.setSoTimeout(30000);
        javax.net.ssl.SSLSocket s = (javax.net.ssl.SSLSocket) ((javax.net.ssl.SSLSocketFactory) javax.net.ssl.SSLSocketFactory.getDefault()).createSocket(raw, host, 443, true);
        try { javax.net.ssl.SSLParameters sp = s.getSSLParameters(); sp.setServerNames(java.util.Collections.singletonList(new javax.net.ssl.SNIHostName(host))); s.setSSLParameters(sp); } catch (Throwable ignored) {}
        s.startHandshake();
        if (!javax.net.ssl.HttpsURLConnection.getDefaultHostnameVerifier().verify(host, s.getSession())) { s.close(); throw new IOException("bad certificate"); }
        String path = t.getFile(); if (path == null || path.isEmpty()) path = "/";
        OutputStream os = s.getOutputStream();
        os.write(("GET " + path + " HTTP/1.1\r\nHost: " + host + "\r\nUser-Agent: " + ua + "\r\nAccept: */*\r\nAccept-Encoding: identity\r\nConnection: close\r\n\r\n").getBytes("ISO-8859-1"));
        os.flush();
        final InputStream in = new java.io.BufferedInputStream(s.getInputStream(), 65536);
        String line = readLine(in); if (line == null) throw new IOException("empty");
        String[] p = line.split(" "); int st = p.length > 1 ? Integer.parseInt(p[1]) : 502;
        String ct = "application/octet-stream", loc = null; long len = -1; boolean chunked = false;
        while ((line = readLine(in)) != null && !line.isEmpty()) {
            int k = line.indexOf(':'); if (k < 0) continue;
            String n = line.substring(0, k).trim().toLowerCase(), v = line.substring(k + 1).trim();
            if (n.equals("content-type")) ct = v.split(";")[0].trim();
            else if (n.equals("content-length")) try { len = Long.parseLong(v); } catch (Exception ignored) {}
            else if (n.equals("transfer-encoding") && v.toLowerCase().contains("chunked")) chunked = true;
            else if (n.equals("location")) loc = v;
        }
        if (st >= 300 && st < 400 && loc != null && hops < 4) { s.close(); URL n = new URL(t, loc); if (!dlHostOK(n)) throw new IOException("redirect"); return rawGet(n, ua, fam, h, hops + 1); }
        InputStream body = chunked ? new ChunkedIn(in) : len >= 0 ? new LimitIn(in, len) : in;
        if (st == 206) st = 200;
        h.put("X-Pulse-Via", "raw" + fam);
        return new WebResourceResponse(ct, null, st, st >= 400 ? "Error" : "OK", h, body);
    }
    static String readLine(InputStream in) throws IOException {
        StringBuilder b = new StringBuilder(); int c;
        while ((c = in.read()) != -1) { if (c == '\n') break; if (c != '\r') b.append((char) c); if (b.length() > 16384) throw new IOException("header too long"); }
        return c == -1 && b.length() == 0 ? null : b.toString();
    }
    static class LimitIn extends java.io.FilterInputStream {
        long left; LimitIn(InputStream in, long n) { super(in); left = n; }
        @Override public int read() throws IOException { if (left <= 0) return -1; int c = super.read(); if (c >= 0) left--; return c; }
        @Override public int read(byte[] b, int o, int n) throws IOException { if (left <= 0) return -1; int r = super.read(b, o, (int) Math.min(n, left)); if (r > 0) left -= r; return r; }
    }
    static class ChunkedIn extends InputStream {
        final InputStream in; long left = 0; boolean end = false;
        ChunkedIn(InputStream in) { this.in = in; }
        boolean next() throws IOException {
            if (end) return false;
            if (left == 0) {
                String l = readLine(in); if (l != null && l.isEmpty()) l = readLine(in);
                if (l == null) { end = true; return false; }
                int k = l.indexOf(';'); left = Long.parseLong((k >= 0 ? l.substring(0, k) : l).trim(), 16);
                if (left == 0) { end = true; return false; }
            }
            return true;
        }
        @Override public int read() throws IOException { if (!next()) return -1; int c = in.read(); if (c >= 0) left--; return c; }
        @Override public int read(byte[] b, int o, int n) throws IOException { if (!next()) return -1; int r = in.read(b, o, (int) Math.min(n, left)); if (r > 0) left -= r; return r; }
        @Override public void close() throws IOException { in.close(); }
    }
    static MainActivity inst;
    WebChromeClient.CustomViewCallback customCb;
    View customView;
    ValueCallback<Uri[]> fileCb;
    boolean pageReady = false, widgetsReady = false;
    boolean activityResumed=false;
    int visibilityEpoch=0;
    String pendingWidget = null;
    String pendingShare;
    FrameLayout root;
    WebView web;

    // keeps media playing when the app goes to background / screen is off
    static class BgWebView extends WebView {
        BgWebView(Context c) { super(c); }
        @Override protected void onWindowVisibilityChanged(int v) { super.onWindowVisibilityChanged(View.VISIBLE); }
    }

    // ---- launch splash: pre-rendered video, native composition; keep WebView effects idle behind it.
    volatile FrameLayout splash; String splSty = ""; 
    android.media.MediaPlayer splMp;
    float splVol = 0f;
    boolean splWeb, splVid;
    long splT0;
    void splCrop(android.view.TextureView tv, int vw, int vh) {
        int w = tv.getWidth(), h = tv.getHeight();
        if (vw <= 0 || vh <= 0 || w <= 0 || h <= 0) return;
        float k = Math.max((float) w / vw, (float) h / vh);
        android.graphics.Matrix m = new android.graphics.Matrix();
        m.setScale(vw * k / w, vh * k / h, w / 2f, h / 2f);
        tv.setTransform(m);
    }
    void showSplash() {
        try {
            String l = L.get(this), sty = getSharedPreferences("pulse", MODE_PRIVATE).getString("splashStyle", "pulse");
            String name = fxStyle(sty) ? sty : ("uk".equals(l) || "en".equals(l) ? l : "ru");
            android.content.res.AssetFileDescriptor fd0;
            try { fd0 = getAssets().openFd("splash/splash_" + name + ".mp4"); }
            catch (Exception e) { try { fd0 = getAssets().openFd("splash/splash_" + name + ".mp4"); } catch (Exception ignored) { fd0 = getAssets().openFd("splash/splash_ru.mp4"); } }
            final android.content.res.AssetFileDescriptor fd = fd0;
            final SplashFx sp = new SplashFx(this); splSty = sty;
            sp.setBackgroundColor(Color.parseColor("#07050d"));
            sp.setClickable(true);
            final android.view.TextureView tv = new android.view.TextureView(this);
            sp.addView(tv, new FrameLayout.LayoutParams(-1, -1));
            root.addView(sp, new FrameLayout.LayoutParams(-1, -1));
            splash = sp; splT0 = android.os.SystemClock.uptimeMillis();
            tv.setSurfaceTextureListener(new android.view.TextureView.SurfaceTextureListener() {
                @Override public void onSurfaceTextureAvailable(android.graphics.SurfaceTexture st, int w, int h) {
                    try {
                        if (splash != sp) { fd.close(); return; }
                        android.media.MediaPlayer mp = new android.media.MediaPlayer(); splMp = mp;
                        mp.setAudioAttributes(new android.media.AudioAttributes.Builder().setUsage(android.media.AudioAttributes.USAGE_MEDIA).setContentType(android.media.AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
                        mp.setDataSource(fd.getFileDescriptor(), fd.getStartOffset(), fd.getLength());
                        try { fd.close(); } catch (Exception ignored) {}
                        android.view.Surface surface = new android.view.Surface(st);
                        try { mp.setSurface(surface); } finally { surface.release(); }
                        // "Japan" and "New Year" splashes have a soundtrack: played only if the user keeps it on and the phone is not on silent / vibrate
                        boolean snd = fxStyle(sty) && getSharedPreferences("pulse", MODE_PRIVATE).getBoolean("splashSound", true);
                        try { android.media.AudioManager am = (android.media.AudioManager) getSystemService(AUDIO_SERVICE); if (am.getRingerMode() != android.media.AudioManager.RINGER_MODE_NORMAL) snd = false; } catch (Exception ignored) {}
                        splVol = snd ? 0.6f : 0f;
                        mp.setVolume(splVol, splVol);
                        mp.setOnPreparedListener(p -> { if (splash != sp || splMp != p) { try { p.release(); } catch (Exception ignored) {} return; } splCrop(tv, p.getVideoWidth(), p.getVideoHeight()); p.start(); });
                        mp.setOnVideoSizeChangedListener((p, vw, vh) -> splCrop(tv, vw, vh));
                        mp.setOnCompletionListener(p -> { splVid = true; splMaybeHide(); });
                        mp.setOnErrorListener((p, a, c) -> { splVid = true; splMaybeHide(); return true; });
                        mp.prepareAsync();
                    } catch (Exception e) { hideSplash(); }
                }
                @Override public void onSurfaceTextureSizeChanged(android.graphics.SurfaceTexture st, int w, int h) { if (splMp != null) try { splCrop(tv, splMp.getVideoWidth(), splMp.getVideoHeight()); } catch (Exception ignored) {} }
                @Override public boolean onSurfaceTextureDestroyed(android.graphics.SurfaceTexture st) { return true; }
                @Override public void onSurfaceTextureUpdated(android.graphics.SurfaceTexture st) {}
            });
            sp.setOnClickListener(v -> { if (android.os.SystemClock.uptimeMillis() - splT0 > 600) hideSplash(); });
            root.postDelayed(this::hideSplash, 9000);
        } catch (Exception e) { splash = null; }
    }
    // splashes with their own video, soundtrack and reveal exit
    static boolean fxStyle(String s) { return s != null && java.util.Arrays.asList("japan", "newyear", "cosmos", "synthwave", "ocean", "aurora", "crimson", "christmas").contains(s); }
    static float cl01(float x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
    void splMaybeHide() { if (splWeb && splVid) hideSplash(); }
    void splashDismissed() {
        if (web != null) try { web.evaluateJavascript("document.documentElement.classList.remove('native-splash');window.dispatchEvent(new Event('pulse:splash-dismissed'))", null); } catch (Exception ignored) {}
    }
    void hideSplash() {
        final FrameLayout sp = splash;
        if (sp == null) return;
        splash = null;
        // The app becomes visible during the reveal; resume its existing effects at this point.
        // Keep heavy WebView effects parked until the reveal has finished.
        // The existing splashDismissed event wakes the visual loop, not the audio engine.
        sp.setClickable(false);
        final android.media.MediaPlayer fmp = splMp; final float v0 = splVol;
        if (fmp != null && v0 > 0f) {
            android.animation.ValueAnimator va = android.animation.ValueAnimator.ofFloat(1f, 0f); va.setDuration(900);
            va.addUpdateListener(a -> { try { float k = (float) a.getAnimatedValue(); fmp.setVolume(v0 * k * k, v0 * k * k); } catch (Exception ignored) {} }); va.start();
        }
        if (sp instanceof SplashFx && fxStyle(splSty)) {
            // the reveal: a hole opens from the ensō / clock face over the last frame, petals or sparks fly over the app
            final SplashFx fx = (SplashFx) sp; int w = 0, h = 0; try { if (fmp != null) { w = fmp.getVideoWidth(); h = fmp.getVideoHeight(); } } catch (Exception ignored) {}
            fx.start(splSty, w, h);
            if (v0 > 0f) try { android.content.res.AssetFileDescriptor af = getAssets().openFd("splash/exit_" + splSty + ".m4a"); android.media.MediaPlayer em = new android.media.MediaPlayer();
                em.setAudioAttributes(new android.media.AudioAttributes.Builder().setUsage(android.media.AudioAttributes.USAGE_MEDIA).setContentType(android.media.AudioAttributes.CONTENT_TYPE_SONIFICATION).build());
                em.setDataSource(af.getFileDescriptor(), af.getStartOffset(), af.getLength()); af.close(); em.setVolume(v0, v0); em.setOnCompletionListener(q -> { try { q.release(); } catch (Exception ignored) {} }); em.setOnPreparedListener(android.media.MediaPlayer::start); em.prepareAsync(); } catch (Exception ignored) {}
            android.animation.ValueAnimator va = android.animation.ValueAnimator.ofFloat(0f, 2.2f); va.setDuration(2200); va.setInterpolator(new android.view.animation.LinearInterpolator());
            va.addUpdateListener(a -> { fx.ex = (float) a.getAnimatedValue(); if (fx.ex > 1.85f) fx.setAlpha(cl01((2.2f - fx.ex) / .35f)); fx.invalidate(); });
            va.addListener(new android.animation.AnimatorListenerAdapter() { @Override public void onAnimationEnd(android.animation.Animator a) { root.removeView(sp); splashDismissed(); android.media.MediaPlayer mp = splMp; splMp = null; if (mp != null) try { mp.release(); } catch (Exception ignored) {} } });
            va.start(); return;
        }
        sp.animate().alpha(0f).scaleX(1.12f).scaleY(1.12f).setDuration(480).setInterpolator(new android.view.animation.DecelerateInterpolator(1.6f))
            .withEndAction(() -> { root.removeView(sp); splashDismissed(); android.media.MediaPlayer mp = splMp; splMp = null; if (mp != null) root.postDelayed(() -> { try { mp.release(); } catch (Exception ignored) {} }, v0 > 0f ? 500 : 0); }).start();
    }

    void applyTaskIcon() {
        try { setTaskDescription(new android.app.ActivityManager.TaskDescription("Serein", IconArt.get(this), Color.parseColor("#06050A"))); } catch (Throwable ignored) {}
    }
    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        inst = this;
        LauncherIcons.restore(this);
        getWindow().setStatusBarColor(Color.parseColor("#06050A"));
        applyTaskIcon();
        getWindow().setNavigationBarColor(Color.parseColor("#09080F"));
        root = new FrameLayout(this);
        web = new BgWebView(this);
        web.setBackgroundColor(Color.parseColor("#06050A"));
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        // no forced hardware layer: it made the WebView render into an extra off-screen texture every frame (lower fps); default GPU compositing is faster
        root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        // keep the WebView renderer at high priority even when the screen is off / app in background: a waived renderer
        // process got less CPU and the Web Audio thread underran (sound dipped and stuttered on the phone only)
        if (android.os.Build.VERSION.SDK_INT >= 26) try { web.setRendererPriorityPolicy(WebView.RENDERER_PRIORITY_IMPORTANT, false); } catch (Exception ignored) {}
        setContentView(root);
        if (b == null && getSharedPreferences("pulse", MODE_PRIVATE).getBoolean("splash", true)) showSplash();
        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setAllowContentAccess(true);
        s.setLoadWithOverviewMode(true);
        s.setUseWideViewPort(true);
        s.setSupportMultipleWindows(false);
        CookieManager.getInstance().setAcceptCookie(true);
        CookieManager.getInstance().setAcceptThirdPartyCookies(web, true);
        web.addJavascriptInterface(new Bridge(), "PulseNative");
        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest req) {
                Uri u = req.getUrl();
                if (!HOST.equals(u.getHost())) return null;
                String path = u.getPath();
                if ("/__dl".equals(path)) return dlProxy(u);
                if (path == null || path.equals("/")) path = "/index.html";
                String mime = path.endsWith(".html") ? "text/html" : path.endsWith(".js") ? "text/javascript" : path.endsWith(".css") ? "text/css"
                        : path.endsWith(".png") ? "image/png" : path.endsWith(".svg") ? "image/svg+xml" : path.endsWith(".mp3") ? "audio/mpeg" : "application/octet-stream";
                HashMap<String, String> h = new HashMap<>();
                h.put("Cache-Control", "no-cache");
                try {
                    return new WebResourceResponse(mime, "utf-8", 200, "OK", h, getAssets().open("www" + path));
                } catch (IOException e) {
                    return new WebResourceResponse("text/plain", "utf-8", 404, "Not Found", h, null);
                }
            }
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest req) {
                Uri u = req.getUrl();
                if (HOST.equals(u.getHost()) || !req.isForMainFrame()) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception ignored) {}
                return true;
            }
            @Override
            public void onPageFinished(WebView v, String url) {
                pageReady = true;
                if(!activityResumed)v.evaluateJavascript("window.pulseVis && pulseVis(false)",null);
                if (pendingShare != null) {
                    final String t = pendingShare; pendingShare = null;
                    v.postDelayed(() -> sendShare(t), 1200);
                }
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (fileCb != null) fileCb.onReceiveValue(null);
                fileCb = cb;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                String type = "audio/*";
                String[] acc = p.getAcceptTypes();
                if (acc != null && acc.length > 0 && acc[0] != null && !acc[0].isEmpty()) {
                    String a0 = acc[0].trim().toLowerCase();
                    if (a0.startsWith("image")) type = "image/*";
                    else if (a0.startsWith("video")) type = "video/*";
                    else if (a0.contains("json") || a0.startsWith(".")) type = "*/*";
                    if (a0.contains("image") && a0.contains("video")) { type = "*/*"; i.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"image/*", "video/*"}); }
                }
                i.setType(type);
                if (type.equals("audio/*")) i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                else if (p.getMode() == FileChooserParams.MODE_OPEN_MULTIPLE) i.putExtra(Intent.EXTRA_ALLOW_MULTIPLE, true);
                try { startActivityForResult(Intent.createChooser(i, type.equals("audio/*") ? L.t(MainActivity.this,"Выберите треки","Виберіть треки","Choose tracks") : L.t(MainActivity.this,"Выберите файл","Виберіть файл","Choose a file")), 1); return true; }
                catch (Exception e) { fileCb = null; return false; }
            }
            @Override
            public void onShowCustomView(View view, CustomViewCallback cb) {
                if (customView != null) { cb.onCustomViewHidden(); return; }
                customView = view; customCb = cb;
                root.addView(view, new FrameLayout.LayoutParams(-1, -1));
                web.setVisibility(View.GONE);
                getWindow().getDecorView().setSystemUiVisibility(View.SYSTEM_UI_FLAG_FULLSCREEN | View.SYSTEM_UI_FLAG_HIDE_NAVIGATION | View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY);
            }
            @Override
            public void onHideCustomView() {
                if (customView == null) return;
                root.removeView(customView); customView = null;
                web.setVisibility(View.VISIBLE);
                getWindow().getDecorView().setSystemUiVisibility(0);
                if (customCb != null) customCb.onCustomViewHidden();
            }
        });
        handleIntent(getIntent());
        web.loadUrl(START);
        PulseWidget.refreshAll(getApplicationContext());
        if (Build.VERSION.SDK_INT >= 33 && checkSelfPermission("android.permission.POST_NOTIFICATIONS") != 0)
            requestPermissions(new String[]{"android.permission.POST_NOTIFICATIONS"}, 2);
    }

    @Override protected void onNewIntent(Intent i) { super.onNewIntent(i); handleIntent(i); }

    void handleIntent(Intent i) {
        if (TrackLink.route(this,i)) return;
        if (i == null) return;
        String wc = i.getStringExtra("pulse_widget_cmd");
        if (wc != null && PulseWidget.validCommand(wc)) { pendingWidget = wc; i.removeExtra("pulse_widget_cmd"); dispatchWidget(); }
        if (Intent.ACTION_VIEW.equals(i.getAction())) {
            Uri u = i.getData();
            if (u != null && "pulse".equals(u.getScheme()) && "auth".equals(u.getHost())) {
                String nonce = u.getQueryParameter("state");
                if (nonce != null && nonce.matches("[a-zA-Z0-9_-]{24,64}") && pageReady)
                    web.evaluateJavascript("window.dispatchEvent(new CustomEvent('pulse:auth-return',{detail:" + JSONObject.quote(nonce) + "}))", null);
            }
            return;
        }
        if (!Intent.ACTION_SEND.equals(i.getAction())) return;
        String t = i.getStringExtra(Intent.EXTRA_TEXT);
        if (t == null) return;
        if (pageReady) sendShare(t); else pendingShare = t;
    }

    void sendShare(String t) { web.evaluateJavascript("window.openYTModal && openYTModal(" + JSONObject.quote(t) + ")", null); }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req != 1 || fileCb == null) return;
        Uri[] out = null;
        if (res == RESULT_OK && data != null) {
            if (data.getClipData() != null) {
                int n = data.getClipData().getItemCount();
                out = new Uri[n];
                for (int k = 0; k < n; k++) out[k] = data.getClipData().getItemAt(k).getUri();
            } else if (data.getData() != null) out = new Uri[]{data.getData()};
        }
        fileCb.onReceiveValue(out);
        fileCb = null;
    }

    @Override
    public void onBackPressed() {
        if (customView != null) { web.getWebChromeClient().onHideCustomView(); return; }
        web.evaluateJavascript("(window.pulseBack && pulseBack()) ? 'y' : 'n'", r -> { if (r == null || !r.contains("y")) moveTaskToBack(true); });
    }

    // Stop decorative work at onPause, before launcher/unlock animations compete for CPU.
    // Never call WebView.onPause()/pauseTimers(): they can disrupt the media renderer.
    @Override protected void onPause() {
        activityResumed=false;++visibilityEpoch;
        if(web!=null&&pageReady)web.evaluateJavascript("window.pulseVis && pulseVis(false)",null);
        super.onPause();
    }
    @Override protected void onResume() {
        super.onResume();activityResumed=true;final int epoch=++visibilityEpoch;
        if(web!=null&&pageReady) {
            web.evaluateJavascript("window.pulseVis && pulseVis(true)",null);
            web.postDelayed(()->{if(activityResumed&&epoch==visibilityEpoch&&web!=null)web.evaluateJavascript("window.dispatchEvent(new Event('pulse:resume'))",null);},750);
        }
    }
    @Override protected void onStop() {super.onStop();}
    @Override protected void onStart() {super.onStart();}

    @Override
    protected void onDestroy() {
        inst = null;
        splash = null; android.media.MediaPlayer intro = splMp; splMp = null; if (intro != null) try { intro.release(); } catch (Exception ignored) {}
        PulseWidget.refreshAll(getApplicationContext());
        stopService(new Intent(this, PlayerService.class));
        super.onDestroy();
    }

    static void cmd(final String c) {
        MainActivity a=inst; if(a==null)return;
        a.runOnUiThread(() -> { a.pendingWidget=c; a.dispatchWidget(); });
    }
    void dispatchWidget() {
        if(!widgetsReady || pendingWidget==null || web==null)return;
        String c=pendingWidget;pendingWidget=null;
        web.evaluateJavascript("window.pulseCmd && pulseCmd("+JSONObject.quote(c)+")",null);
    }

    class Bridge {
        // 0: no validated internet, 1: validated internet, -1: unknown.
        @JavascriptInterface
        public int networkState() {
            try {
                android.net.ConnectivityManager cm = (android.net.ConnectivityManager)getSystemService(Context.CONNECTIVITY_SERVICE);
                if (cm == null) return -1;
                android.net.Network network = cm.getActiveNetwork();
                if (network == null) return 0;
                android.net.NetworkCapabilities caps = cm.getNetworkCapabilities(network);
                return caps != null && caps.hasCapability(android.net.NetworkCapabilities.NET_CAPABILITY_INTERNET)
                    && caps.hasCapability(android.net.NetworkCapabilities.NET_CAPABILITY_VALIDATED) ? 1 : 0;
            } catch (Exception e) { return -1; }
        }
        // -1 means unknown; never infer Wi-Fi from signal strength.
        @JavascriptInterface
        public int networkMetered() {
            try {
                android.net.ConnectivityManager cm=(android.net.ConnectivityManager)getSystemService(Context.CONNECTIVITY_SERVICE);
                if(cm==null || cm.getActiveNetwork()==null)return -1;
                return cm.isActiveNetworkMetered() ? 1 : 0;
            } catch(Exception e) { return -1; }
        }
        @JavascriptInterface
        public void update(String title, String artist, boolean playing, String cover) {
            PlayerService.push(getApplicationContext(), title, artist, playing, cover);
        }
        @JavascriptInterface
        public void updateTrack(String id, String title, String artist, boolean playing, String cover) {
            PlayerService.pushTrack(getApplicationContext(), id, title, artist, playing, cover);
        }
        @JavascriptInterface
        public void theme(String c1, String c2, String c3) {
            try {
                int a = android.graphics.Color.parseColor(c1), b = android.graphics.Color.parseColor(c2), c = android.graphics.Color.parseColor(c3);
                getSharedPreferences("pulse", MODE_PRIVATE).edit().putInt("w1", a).putInt("w2", b).putInt("w3", c).apply();
                PulseWidget.setColors(a, b, c);
                runOnUiThread(() -> PulseWidget.refreshAll(getApplicationContext()));
            } catch (Exception ignored) {}
        }
        @JavascriptInterface
        public void openAuth(String url) {
            Uri u = Uri.parse(url);
            if (!"https".equals(u.getScheme()) || !"music.pulse-apps.workers.dev".equals(u.getHost()) || !"/api/auth/google/start".equals(u.getPath())) return;
            runOnUiThread(() -> { try { startActivity(new Intent(Intent.ACTION_VIEW, u).addCategory(Intent.CATEGORY_BROWSABLE)); } catch (Exception ignored) {} });
        }
        @JavascriptInterface
        public boolean nativeSplash() { return splash != null; }
        @JavascriptInterface
        public void splashDone() { runOnUiThread(() -> { splWeb = true; splMaybeHide(); }); }
        @JavascriptInterface
        public void setSplash(boolean on) { getSharedPreferences("pulse", MODE_PRIVATE).edit().putBoolean("splash", on).apply(); }
        @JavascriptInterface
        public void setSplashSound(boolean on) { getSharedPreferences("pulse", MODE_PRIVATE).edit().putBoolean("splashSound", on).apply(); }
        @JavascriptInterface
        public void setEffects(String mode) { if ("auto".equals(mode) || "lite".equals(mode) || "min".equals(mode)) getSharedPreferences("pulse", MODE_PRIVATE).edit().putString("effects", mode).apply(); }
        @JavascriptInterface
        public void setSplashStyle(String s) { getSharedPreferences("pulse", MODE_PRIVATE).edit().putString("splashStyle", s == null ? "pulse" : s).apply(); }
        @JavascriptInterface
        public void installUpdate(String url) { Updater.start(MainActivity.this, url); }
        @JavascriptInterface
        public void installUpdateChecked(String url, String fallback, long size, String sha) { Updater.start(MainActivity.this, url, fallback, size, sha); }
        @JavascriptInterface
        public String version() { try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; } catch (Exception e) { return ""; } }
        @JavascriptInterface
        public boolean canInstall() { return android.os.Build.VERSION.SDK_INT < 26 || getPackageManager().canRequestPackageInstalls(); }
        @JavascriptInterface
        public void allowInstall() { try { startActivity(new Intent(android.provider.Settings.ACTION_MANAGE_UNKNOWN_APP_SOURCES, android.net.Uri.parse("package:" + getPackageName()))); } catch (Exception ignored) {} }
        @JavascriptInterface
        public void setLang(String l) {
            L.set(getApplicationContext(), l);
            runOnUiThread(() -> { PulseWidget.refreshAll(getApplicationContext()); PlayerService s = PlayerService.inst; if (s != null) s.refresh(); });
        }
        @JavascriptInterface
        public String getIcon() {
            return IconChoices.normalize(getSharedPreferences("pulse", MODE_PRIVATE).getString("icon", "pulse"));
        }
        @JavascriptInterface
        public boolean setIcon(String id) {
            if (!LauncherIcons.select(MainActivity.this, id)) return false;
            runOnUiThread(() -> {
                applyTaskIcon();
                PlayerService.appIcon = IconArt.get(getApplicationContext());
                if (PlayerService.inst != null) try { PlayerService.inst.refresh(); } catch (Throwable ignored) {}
                PulseWidget.refreshAll(getApplicationContext());
            });
            return true;
        }
        @JavascriptInterface
        public void widgetsReady() { runOnUiThread(() -> { widgetsReady=true;dispatchWidget(); }); }
        @JavascriptInterface
        public void widgetState(String data) { PulseWidget.store(getApplicationContext(),data); }
        @JavascriptInterface
        public void progress(long pos, long dur, boolean playing) {
            PlayerService.progress(pos, dur, playing);
        }
        @JavascriptInterface
        public void cancelHttp(String id) { HttpTask task = httpTasks.remove(id); if (task != null) task.cancel(); }
        @JavascriptInterface
        public void http(final String id, final String method, final String url, final String body, final String headers) {
            final HttpTask task = new HttpTask(); httpTasks.put(id, task);
            new Thread(() -> {
                int status = 0; String text;
                HttpURLConnection c = null;
                try {
                    URL u = new URL(url);
                    String h = u.getHost();
                    if (!"https".equals(u.getProtocol()) || !(h.equals("youtube.com") || h.endsWith(".youtube.com") || h.equals("lrclib.net") || h.endsWith(".lrclib.net") || h.equals("suggestqueries.google.com") || h.equals("ntfy.sh") || h.equals("api.github.com")))
                        throw new IOException("host not allowed");
                    c = (HttpURLConnection) u.openConnection();
                    if (!task.attach(c)) return;
                    c.setConnectTimeout(12000); c.setReadTimeout(20000);
                    c.setRequestMethod(method == null || method.isEmpty() ? "GET" : method);
                    c.setRequestProperty("User-Agent", "Mozilla/5.0 (Linux; Android 13) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0 Mobile Safari/537.36");
                    c.setRequestProperty("Accept-Language", "ru-RU,ru;q=0.9,en;q=0.8");
                    try {
                        JSONObject hj = new JSONObject(headers == null || headers.isEmpty() ? "{}" : headers);
                        Iterator<String> it = hj.keys();
                        while (it.hasNext()) { String k = it.next(); if (!k.startsWith("X-Pulse-")) c.setRequestProperty(k, hj.optString(k)); }
                    } catch (Exception ignored) {}
                    if (body != null && !body.isEmpty() && !"GET".equalsIgnoreCase(method)) {
                        c.setDoOutput(true);
                        if (c.getRequestProperty("Content-Type") == null) c.setRequestProperty("Content-Type", "application/json");
                        OutputStream os = c.getOutputStream(); os.write(body.getBytes("UTF-8")); os.close();
                    }
                    status = c.getResponseCode();
                    InputStream in = status >= 400 ? c.getErrorStream() : c.getInputStream();
                    ByteArrayOutputStream bo = new ByteArrayOutputStream();
                    if (in != null) { byte[] buf = new byte[16384]; int n; while ((n = in.read(buf)) > 0) bo.write(buf, 0, n); in.close(); }
                    text = bo.toString("UTF-8");
                } catch (Exception e) {
                    status = 0; text = String.valueOf(e.getMessage());
                } finally { httpTasks.remove(id, task); if (c != null) c.disconnect(); }
                if (task.isCancelled()) return;
                final String js = "window.pulseNet && pulseNet(" + JSONObject.quote(id) + "," + status + "," + JSONObject.quote(text) + ")";
                runOnUiThread(() -> { if (web != null) web.evaluateJavascript(js, null); });
            }).start();
        }
        @JavascriptInterface
        public void saveImage(String b64, String name) {
            Uri u = writeMedia(b64, name == null || name.isEmpty() ? "serein.png" : name, "image/png", true);
            toast(u != null ? L.t(MainActivity.this,"Сохранено в галерею (Pictures/Serein)","Збережено в галерею (Pictures/Serein)","Saved to gallery (Pictures/Serein)") : L.t(MainActivity.this,"Не удалось сохранить","Не вдалося зберегти","Failed to save"));
        }
        @JavascriptInterface
        public void shareImage(String b64) {
            Uri u = writeMedia(b64, "serein-" + System.currentTimeMillis() + ".png", "image/png", true);
            if (u == null) { toast(L.t(MainActivity.this,"Не удалось поделиться","Не вдалося поділитися","Failed to share")); return; }
            Intent i = new Intent(Intent.ACTION_SEND).setType("image/png").putExtra(Intent.EXTRA_STREAM, u).addFlags(Intent.FLAG_GRANT_READ_URI_PERMISSION);
            runOnUiThread(() -> { try { startActivity(Intent.createChooser(i, L.t(MainActivity.this,"Поделиться итогами","Поділитися підсумками","Share recap"))); } catch (Exception e) { toast(L.t(MainActivity.this,"Нет приложений, чтобы поделиться","Немає застосунків, щоб поділитися","No apps to share with")); } });
        }
        @JavascriptInterface
        public void saveFile(String name, String mime, String b64) {
            Uri u = writeMedia(b64, name, mime == null || mime.isEmpty() ? "application/octet-stream" : mime, false);
            toast(u != null ? L.t(MainActivity.this,"Сохранено в Загрузки: ","Збережено в Завантаження: ","Saved to Downloads: ") + name : L.t(MainActivity.this,"Не удалось сохранить","Не вдалося зберегти","Failed to save"));
        }
    }

    void toast(final String t) { runOnUiThread(() -> Toast.makeText(this, t, Toast.LENGTH_LONG).show()); }

    Uri writeMedia(String b64, String name, String mime, boolean image) {
        try {
            byte[] data = Base64.decode(b64, Base64.DEFAULT);
            if (Build.VERSION.SDK_INT >= 29) {
                ContentValues v = new ContentValues();
                v.put(MediaStore.MediaColumns.DISPLAY_NAME, name);
                v.put(MediaStore.MediaColumns.MIME_TYPE, mime);
                v.put(MediaStore.MediaColumns.RELATIVE_PATH, image ? "Pictures/Serein" : "Download/Serein");
                Uri col = image ? MediaStore.Images.Media.EXTERNAL_CONTENT_URI : MediaStore.Downloads.EXTERNAL_CONTENT_URI;
                Uri u = getContentResolver().insert(col, v);
                if (u == null) return null;
                OutputStream os = getContentResolver().openOutputStream(u);
                os.write(data); os.close();
                return u;
            }
            if (image) {
                android.graphics.Bitmap bm = android.graphics.BitmapFactory.decodeByteArray(data, 0, data.length);
                String s = MediaStore.Images.Media.insertImage(getContentResolver(), bm, name, "Serein");
                return s == null ? null : Uri.parse(s);
            }
            File dir = getExternalFilesDir(null);
            File f = new File(dir, name);
            FileOutputStream fo = new FileOutputStream(f); fo.write(data); fo.close();
            return Uri.fromFile(f);
        } catch (Exception e) { return null; }
    }
}
