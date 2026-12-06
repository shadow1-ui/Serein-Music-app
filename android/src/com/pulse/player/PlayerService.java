package com.pulse.player;

import android.app.Notification;
import android.app.NotificationChannel;
import android.app.NotificationManager;
import android.app.PendingIntent;
import android.app.Service;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.IntentFilter;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.drawable.Icon;
import android.media.AudioManager;
import android.media.MediaMetadata;
import android.media.session.MediaSession;
import android.media.session.PlaybackState;
import android.net.wifi.WifiManager;
import android.os.Build;
import android.os.Handler;
import android.os.IBinder;
import android.os.Looper;
import android.os.PowerManager;
import java.io.InputStream;
import java.io.ByteArrayOutputStream;
import android.util.Base64;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import java.net.HttpURLConnection;
import java.net.URL;

public class PlayerService extends Service {
    static Bitmap appIcon, art;
    static String trackId = "", artist = "", cover = "", title = "Serein";
    static boolean playing = false;
    static long pos = -1, dur = 0, posAt = 0, metaDur = -1;
    static PlayerService inst;
    MediaSession session;
    static final Handler main = new Handler(Looper.getMainLooper());
    final Handler ui = main;
    final ArtworkState<Bitmap> artwork = new ArtworkState<>();
    final ThreadPoolExecutor artWorkers = new ThreadPoolExecutor(2, 2, 20, TimeUnit.SECONDS,
        new ArrayBlockingQueue<Runnable>(1), new ThreadPoolExecutor.DiscardOldestPolicy());
    String metadataKey=""; Bitmap metadataArt; long metadataDuration=Long.MIN_VALUE;
    int artAttempts;
    boolean artLoading, destroyed;
    PowerManager.WakeLock wake;
    WifiManager.WifiLock wifi;
    // headphones unplugged / bluetooth disconnected -> pause
    final BroadcastReceiver noisy = new BroadcastReceiver() {
        @Override public void onReceive(Context c, Intent i) { if (playing) MainActivity.cmd("pause"); }
    };

    @Override public IBinder onBind(Intent i) { return null; }

    // Every state mutation and artwork commit is serialized on the main thread.
    static void push(Context c, String t, String a, boolean p, String cov) {
        pushTrack(c, t + "\n" + a, t, a, p, cov);
    }

    static void pushTrack(Context c, String id, String t, String a, boolean p, String cov) {
        main.post(() -> {
            String next = id == null ? "" : id;
            if (!next.equals(trackId)) { art = null; pos = -1; dur = 0; posAt = 0; }
            String nextCover=cov==null?"":cov;
            boolean unchanged=next.equals(trackId)&&java.util.Objects.equals(title,t)&&java.util.Objects.equals(artist,a)&&playing==p&&cover.equals(nextCover);
            trackId = next; title = t; artist = a; playing = p; cover = nextCover;
            if(unchanged&&inst!=null)return;
            PlayerService s = inst;
            if (s != null) s.refresh();
            else if (p) {
                Intent i = new Intent(c, PlayerService.class);
                try { if (Build.VERSION.SDK_INT >= 26) c.startForegroundService(i); else c.startService(i); } catch (Exception ignored) {}
            }
        });
    }

    static void progress(long p, long d, boolean pl) {
        main.post(() -> {
            pos = p; dur = d; posAt = android.os.SystemClock.elapsedRealtime();
            if (MainActivity.inst != null) PulseWidget.refreshProgress(MainActivity.inst.getApplicationContext());
            PlayerService s = inst;
            if (s == null) return;
            if (pl != playing) { playing = pl; s.refresh(); }
            else { if (d != metaDur) s.meta(); s.state(); }
        });
    }

    void meta() {
        Bitmap bm = art != null ? art : appIcon;
        metaDur = dur;
        String key=trackId+"\n"+title+"\n"+artist;
        if(key.equals(metadataKey)&&bm==metadataArt&&dur==metadataDuration)return;
        metadataKey=key;metadataArt=bm;metadataDuration=dur;
        MediaMetadata.Builder mb = new MediaMetadata.Builder()
            .putString(MediaMetadata.METADATA_KEY_MEDIA_ID, trackId)
            .putString(MediaMetadata.METADATA_KEY_TITLE, title)
            .putString(MediaMetadata.METADATA_KEY_ARTIST, artist)
            .putString(MediaMetadata.METADATA_KEY_DISPLAY_TITLE, title)
            .putString(MediaMetadata.METADATA_KEY_DISPLAY_SUBTITLE, artist)
            .putBitmap(MediaMetadata.METADATA_KEY_ALBUM_ART, bm)
            .putBitmap(MediaMetadata.METADATA_KEY_ART, bm)
            .putBitmap(MediaMetadata.METADATA_KEY_DISPLAY_ICON, bm);
        if (dur > 0) mb.putLong(MediaMetadata.METADATA_KEY_DURATION, dur);
        session.setMetadata(mb.build());
    }

    void state() {
        long p = pos < 0 ? PlaybackState.PLAYBACK_POSITION_UNKNOWN : pos;
        session.setPlaybackState(new PlaybackState.Builder().setActions(822L)
            .setState(playing ? PlaybackState.STATE_PLAYING : PlaybackState.STATE_PAUSED, p, playing ? 1f : 0f, posAt == 0 ? android.os.SystemClock.elapsedRealtime() : posAt).build());
    }

    @Override
    public void onCreate() {
        super.onCreate();
        inst = this;
        appIcon = IconArt.get(this);
        NotificationManager nm = getSystemService(NotificationManager.class);
        if (Build.VERSION.SDK_INT >= 26) {
            NotificationChannel ch = new NotificationChannel("pulse", L.t(this,"Плеер","Плеєр","Player"), NotificationManager.IMPORTANCE_LOW);
            ch.setShowBadge(false);
            nm.createNotificationChannel(ch);
        }
        session = new MediaSession(this, "Serein");
        session.setCallback(new MediaSession.Callback() {
            @Override public void onPlay() { MainActivity.cmd("play"); }
            @Override public void onPause() { MainActivity.cmd("pause"); }
            @Override public void onSkipToNext() { MainActivity.cmd("next"); }
            @Override public void onSkipToPrevious() { MainActivity.cmd("prev"); }
            @Override public void onStop() { MainActivity.cmd("pause"); }
            @Override public void onSeekTo(long ms) { pos = ms; posAt = android.os.SystemClock.elapsedRealtime(); state(); MainActivity.cmd("seek:" + (ms / 1000.0)); }
        });
        session.setActive(true);
        wake = ((PowerManager) getSystemService(POWER_SERVICE)).newWakeLock(PowerManager.PARTIAL_WAKE_LOCK, "pulse:play");
        wake.setReferenceCounted(false);
        WifiManager wm = (WifiManager) getApplicationContext().getSystemService(WIFI_SERVICE);
        if (wm != null) { wifi = wm.createWifiLock(WifiManager.WIFI_MODE_FULL_HIGH_PERF, "pulse:wifi"); wifi.setReferenceCounted(false); }
        IntentFilter f = new IntentFilter(AudioManager.ACTION_AUDIO_BECOMING_NOISY);
        if (Build.VERSION.SDK_INT >= 33) registerReceiver(noisy, f, Context.RECEIVER_NOT_EXPORTED); else registerReceiver(noisy, f);
    }

    @Override
    public int onStartCommand(Intent i, int flags, int id) {
        String a = i == null ? null : i.getAction();
        if ("close".equals(a)) { MainActivity.cmd("pause"); stopForeground(STOP_FOREGROUND_REMOVE); stopSelf(); return START_NOT_STICKY; }
        if (a != null) MainActivity.cmd(a);
        refresh();
        return START_NOT_STICKY;
    }

    PendingIntent pi(String a, int code) {
        return PendingIntent.getService(this, code, new Intent(this, PlayerService.class).setAction(a), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
    }
    Notification.Action act(int icon, String label, String a, int code) {
        return new Notification.Action.Builder(Icon.createWithResource(this, icon), label, pi(a, code)).build();
    }

    void refresh() {
        if (destroyed) return;
        if (artwork.select(trackId, cover)) { art = null; artAttempts = 0; artLoading = false; }
        if (!cover.isEmpty() && artwork.value == null && !artLoading && artAttempts < 3) loadArt(cover);
        art = artwork.value;
        Bitmap bm = art != null ? art : appIcon;
        meta();
        state();
        PulseWidget.refreshAll(this);
        PendingIntent open = PendingIntent.getActivity(this, 0, new Intent(this, MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP), PendingIntent.FLAG_UPDATE_CURRENT | PendingIntent.FLAG_IMMUTABLE);
        Notification.Builder b = Build.VERSION.SDK_INT >= 26 ? new Notification.Builder(this, "pulse") : new Notification.Builder(this);
        b.setSmallIcon(R.drawable.ic_note).setContentTitle(title).setContentText(artist).setLargeIcon(bm).setContentIntent(open)
            .setOngoing(playing).setShowWhen(false).setVisibility(Notification.VISIBILITY_PUBLIC).setColor(0xFFFF3D81)
            .addAction(act(R.drawable.ic_prev, L.t(this,"Назад","Назад","Previous"), "prev", 1))
            .addAction(act(playing ? R.drawable.ic_pause : R.drawable.ic_play, playing ? L.t(this,"Пауза","Пауза","Pause") : L.t(this,"Играть","Грати","Play"), "toggle", 2))
            .addAction(act(R.drawable.ic_next, L.t(this,"Вперёд","Вперед","Next"), "next", 3))
            .addAction(act(R.drawable.ic_close, L.t(this,"Закрыть","Закрити","Close"), "close", 4))
            .setStyle(new Notification.MediaStyle().setMediaSession(session.getSessionToken()).setShowActionsInCompactView(0, 1, 2));
        Notification n = b.build();
        try {
            if (Build.VERSION.SDK_INT >= 29) startForeground(1, n, 2); else startForeground(1, n);
        } catch (Exception e) {
            getSystemService(NotificationManager.class).notify(1, n);
        }
        if (playing) { if(!wake.isHeld())wake.acquire(6 * 3600 * 1000L); if (wifi != null&&!wifi.isHeld()) wifi.acquire(); }
        else { if (wake.isHeld()) wake.release(); if (wifi != null && wifi.isHeld()) wifi.release(); }
    }

    void loadArt(final String source) {
        final long ticket = artwork.generation;
        artLoading = true; artAttempts++;
        artWorkers.execute(() -> {
            Bitmap decoded = null;
            try { decoded = readArt(source); } catch (Exception | OutOfMemoryError ignored) {}
            final Bitmap result = decoded;
            ui.post(() -> {
                if (destroyed || !artwork.matches(ticket)) return;
                artLoading = false;
                if (result != null) { artwork.complete(ticket, result); refresh(); }
                else if (artAttempts < 3) ui.postDelayed(() -> {
                    if (!destroyed && artwork.matches(ticket)) refresh();
                }, artAttempts * 1500L);
            });
        });
    }

    // WebView blob: URLs are not Java URLs. JS sends local covers as a small data URI.
    static Bitmap readArt(String source) throws Exception {
        byte[] bytes;
        if (source.startsWith("data:image/")) {
            int comma = source.indexOf(',');
            if (comma < 0 || comma > 80 || !source.substring(0, comma).endsWith(";base64") || source.length() > 1500000) return null;
            bytes = Base64.decode(source.substring(comma + 1), Base64.DEFAULT);
        } else {
            URL url = new URL(source);
            if (!"https".equals(url.getProtocol()) && !"http".equals(url.getProtocol())) return null;
            HttpURLConnection c = (HttpURLConnection) url.openConnection();
            c.setConnectTimeout(6000); c.setReadTimeout(6000);
            try (InputStream in = c.getInputStream(); ByteArrayOutputStream out = new ByteArrayOutputStream()) {
                byte[] buf = new byte[8192]; int n, total = 0;
                while ((n = in.read(buf)) != -1) {
                    total += n; if (total > 4 * 1024 * 1024) return null;
                    out.write(buf, 0, n);
                }
                bytes = out.toByteArray();
            } finally { c.disconnect(); }
        }
        BitmapFactory.Options opts = new BitmapFactory.Options(); opts.inJustDecodeBounds = true;
        BitmapFactory.decodeByteArray(bytes, 0, bytes.length, opts);
        if (opts.outWidth <= 0 || opts.outHeight <= 0) return null;
        opts.inJustDecodeBounds = false; opts.inSampleSize = 1;
        while (Math.max(opts.outWidth, opts.outHeight) / opts.inSampleSize > 1024) opts.inSampleSize *= 2;
        Bitmap b = BitmapFactory.decodeByteArray(bytes, 0, bytes.length, opts);
        if (b == null) return null;
        int sz = Math.min(b.getWidth(), b.getHeight());
        // YouTube thumbnails often have letterboxing. Center-crop without distorting.
        if (Math.abs(b.getWidth() - b.getHeight()) >= 4) sz = Math.min(sz, (int) (b.getHeight() * .75f));
        sz = Math.max(1, sz);
        Bitmap square = Bitmap.createBitmap(b, (b.getWidth() - sz) / 2, (b.getHeight() - sz) / 2, sz, sz);
        return sz > 512 ? Bitmap.createScaledBitmap(square, 512, 512, true) : square;
    }

    @Override
    public void onDestroy() {
        destroyed = true; artwork.invalidate(); artWorkers.shutdownNow();
        inst = null; art = null;
        playing = false;
        PulseWidget.refreshAll(getApplicationContext());
        try { unregisterReceiver(noisy); } catch (Exception ignored) {}
        if (wake != null && wake.isHeld()) wake.release();
        if (wifi != null && wifi.isHeld()) wifi.release();
        if (session != null) session.release();
        super.onDestroy();
    }
}
