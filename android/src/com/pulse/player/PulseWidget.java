package com.pulse.player;

import android.app.PendingIntent;
import android.appwidget.AppWidgetManager;
import android.appwidget.AppWidgetProvider;
import android.content.ComponentName;
import android.content.Context;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.BitmapShader;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.RectF;
import android.graphics.Shader;
import android.widget.RemoteViews;

public class PulseWidget extends AppWidgetProvider {
    static final String ACT = "com.pulse.player.WIDGET_";
    static Bitmap roundFor; static Bitmap roundSrc;
    static int[] col = null; static Bitmap bgBmp, btnBmp;

    static void setColors(int a, int b, int c) { col = new int[]{a, b, c}; bgBmp = null; btnBmp = null; }
    static int mix(int x, int y, float t) {
        return android.graphics.Color.rgb((int) (android.graphics.Color.red(x) * (1 - t) + android.graphics.Color.red(y) * t),
            (int) (android.graphics.Color.green(x) * (1 - t) + android.graphics.Color.green(y) * t), (int) (android.graphics.Color.blue(x) * (1 - t) + android.graphics.Color.blue(y) * t));
    }
    static void loadColors(Context c) {
        if (col != null) return;
        android.content.SharedPreferences sp = c.getSharedPreferences("pulse", Context.MODE_PRIVATE);
        col = new int[]{sp.getInt("w1", 0xFFFF3D81), sp.getInt("w2", 0xFF7C5CFF), sp.getInt("w3", 0xFF00E0FF)};
    }
    // theme-tinted rounded background, drawn as a bitmap (RemoteViews can't recolor drawables)
    static Bitmap bg() {
        if (bgBmp != null) return bgBmp;
        int W = 840, H = 200; float r = 64;
        Bitmap b = Bitmap.createBitmap(W, H, Bitmap.Config.ARGB_8888); Canvas cv = new Canvas(b);
        int base = 0xFF0B0912;
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setShader(new android.graphics.LinearGradient(0, 0, W, H, new int[]{mix(base, col[0], .34f), mix(base, col[1], .22f), mix(base, col[2], .26f)}, null, Shader.TileMode.CLAMP));
        p.setAlpha(245);
        cv.drawRoundRect(new RectF(0, 0, W, H), r, r, p);
        Paint gl = new Paint(Paint.ANTI_ALIAS_FLAG);
        gl.setShader(new android.graphics.RadialGradient(W * .12f, H * .1f, W * .45f, (col[0] & 0x00FFFFFF) | 0x55000000, 0, Shader.TileMode.CLAMP));
        cv.drawRoundRect(new RectF(0, 0, W, H), r, r, gl);
        Paint st = new Paint(Paint.ANTI_ALIAS_FLAG); st.setStyle(Paint.Style.STROKE); st.setStrokeWidth(3);
        st.setColor((col[0] & 0x00FFFFFF) | 0x66000000);
        cv.drawRoundRect(new RectF(1.5f, 1.5f, W - 1.5f, H - 1.5f), r, r, st);
        return bgBmp = b;
    }
    static Bitmap btn() {
        if (btnBmp != null) return btnBmp;
        int S = 132; Bitmap b = Bitmap.createBitmap(S, S, Bitmap.Config.ARGB_8888); Canvas cv = new Canvas(b);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setShader(new android.graphics.LinearGradient(0, 0, S, S, col[0], col[1], Shader.TileMode.CLAMP));
        cv.drawCircle(S / 2f, S / 2f, S / 2f, p);
        return btnBmp = b;
    }

    @Override public void onUpdate(Context c, AppWidgetManager m, int[] ids) { refreshAll(c); }

    @Override
    public void onReceive(Context c, Intent i) {
        String a = i.getAction();
        if (a != null && a.startsWith(ACT)) {
            String cmd = a.substring(ACT.length());
            if (validCommand(cmd)) {
                if (MainActivity.inst != null) MainActivity.cmd(cmd);
                else try { c.startActivity(new Intent(c,MainActivity.class)
                    .addFlags(Intent.FLAG_ACTIVITY_NEW_TASK|Intent.FLAG_ACTIVITY_SINGLE_TOP)
                    .putExtra("pulse_widget_cmd",cmd)); } catch(Exception ignored) {}
            }
            return;
        }
        super.onReceive(c, i);
    }

    static Bitmap rounded(Bitmap src) {
        if (src == null) return null;
        if (src == roundSrc && roundFor != null) return roundFor;
        int sz = 192;
        int side = Math.min(src.getWidth(),src.getHeight());
        Bitmap crop=Bitmap.createBitmap(src,(src.getWidth()-side)/2,(src.getHeight()-side)/2,side,side);
        Bitmap sc = Bitmap.createScaledBitmap(crop, sz, sz, true);
        Bitmap out = Bitmap.createBitmap(sz, sz, Bitmap.Config.ARGB_8888);
        Canvas cv = new Canvas(out);
        Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setShader(new BitmapShader(sc, Shader.TileMode.CLAMP, Shader.TileMode.CLAMP));
        cv.drawRoundRect(new RectF(0, 0, sz, sz), 36, 36, p);
        roundSrc = src; roundFor = out;
        return out;
    }

    static boolean validCommand(String c) {
        return c != null && (c.matches("toggle|play|pause|prev|next|like") || c.matches("playlist:[a-zA-Z0-9_@-]{1,128}"));
    }
    static void store(Context c,String data) {
        if(data==null || data.length()>60000)return;
        try { org.json.JSONObject j=new org.json.JSONObject(data);
            if(j.optJSONArray("lists")==null || j.getJSONArray("lists").length()>101)return;
            c.getSharedPreferences("pulse",0).edit().putString("widget_state",j.toString()).apply();
            PlayerService.main.post(() -> refreshAll(c));
        } catch(Exception ignored){}
    }
    static org.json.JSONObject state(Context c) {
        try{return new org.json.JSONObject(c.getSharedPreferences("pulse",0).getString("widget_state","{}"));}
        catch(Exception e){return new org.json.JSONObject();}
    }
    static PendingIntent action(Context c,String cmd,int code) {
        Intent i;
        if(MainActivity.inst != null && MainActivity.inst.widgetsReady && !cmd.startsWith("playlist:")) {
            i=new Intent(c,PulseWidget.class).setAction(ACT+cmd);
            return PendingIntent.getBroadcast(c,code,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
        }
        i=new Intent(c,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP|Intent.FLAG_ACTIVITY_CLEAR_TOP)
            .setAction(ACT+cmd).putExtra("pulse_widget_cmd",cmd);
        return PendingIntent.getActivity(c,code,i,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    }
    static PendingIntent open(Context c) {
        return PendingIntent.getActivity(c,10,new Intent(c,MainActivity.class).addFlags(Intent.FLAG_ACTIVITY_SINGLE_TOP),PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE);
    }
    static final Class<?>[] PROVIDERS={PulseWidget.class,PulseWidgetLarge.class,PulseWidgetCompact.class,PulseWidgetPlaylists.class};
    // A position tick must not resend covers, gradients and all playlist widgets over Binder.
    static void refreshProgress(Context c) {
        AppWidgetManager manager=AppWidgetManager.getInstance(c);
        long duration=PlayerService.dur,position=Math.max(0,PlayerService.pos);
        if(PlayerService.playing&&PlayerService.posAt>0)position+=android.os.SystemClock.elapsedRealtime()-PlayerService.posAt;
        int progress=duration>0?(int)Math.min(1000,1000.0*position/duration):0;
        for(int type=1;type<=2;type++) {
            int[] ids=manager.getAppWidgetIds(new ComponentName(c,PROVIDERS[type]));
            if(ids==null||ids.length==0)continue;
            RemoteViews update=new RemoteViews(c.getPackageName(),type==1?R.layout.widget_large:R.layout.widget_compact);
            update.setProgressBar(R.id.w_progress,1000,progress,false);
            update.setContentDescription(R.id.w_progress,progress/10+"%");
            manager.partiallyUpdateAppWidget(ids,update);
        }
    }
    static void refreshAll(Context c) {
        AppWidgetManager m=AppWidgetManager.getInstance(c);
        loadColors(c);
        for(int type=0;type<PROVIDERS.length;type++) {
            int[] ids=m.getAppWidgetIds(new ComponentName(c,PROVIDERS[type]));
            if(ids==null || ids.length==0)continue;
            for(int id:ids)try {
                if(type==3) { playlists(c,m,id);continue; }
                RemoteViews v=playerViews(c,type,MainActivity.inst!=null);
                m.updateAppWidget(id,v);
            }catch(Exception e){android.util.Log.w("PulseWidget","Widget update failed: "+id,e);}
        }
    }
    static RemoteViews playerViews(Context c,int type,boolean alive) {
        loadColors(c);
                int layout=type==1?R.layout.widget_large:type==2?R.layout.widget_compact:R.layout.widget;
                RemoteViews v=new RemoteViews(c.getPackageName(),layout);
                if(type==0)v.setImageViewBitmap(R.id.w_bg,bg());
                else {v.setImageViewResource(R.id.w_bg,R.drawable.widget_surface);v.setInt(R.id.w_bg,"setColorFilter",mix(0xFF100E19,col[0],.12f));}
                v.setImageViewBitmap(R.id.w_playbg,btn());
                boolean has=alive && PlayerService.trackId!=null && !PlayerService.trackId.isEmpty();
                v.setTextViewText(R.id.w_title,has?PlayerService.title:"Serein");
                v.setTextViewText(R.id.w_artist,has?PlayerService.artist:L.t(c,"Нажмите, чтобы открыть","Натисніть, щоб відкрити","Tap to open"));
                Bitmap art=has && PlayerService.art!=null?rounded(PlayerService.art):IconArt.get(c);
                if(art!=null)v.setImageViewBitmap(R.id.w_cover,art);
                v.setImageViewResource(R.id.w_play,alive&&PlayerService.playing?R.drawable.ic_pause:R.drawable.ic_play);
                v.setInt(R.id.w_play,"setColorFilter",WidgetTheme.foreground(col[0],col[1]));
                v.setOnClickPendingIntent(R.id.w_root,open(c));
                v.setOnClickPendingIntent(R.id.w_prev,action(c,"prev",11));
                v.setOnClickPendingIntent(R.id.w_playbox,action(c,"toggle",12));
                v.setOnClickPendingIntent(R.id.w_next,action(c,"next",13));
                v.setContentDescription(R.id.w_prev,L.t(c,"Предыдущий трек","Попередній трек","Previous track"));
                v.setContentDescription(R.id.w_next,L.t(c,"Следующий трек","Наступний трек","Next track"));
                v.setContentDescription(R.id.w_playbox,L.t(c,"Воспроизведение / пауза","Відтворення / пауза","Play / pause"));
                if(type>0) {
                    if(type==1) {
                    org.json.JSONObject st=state(c);
                    boolean liked=has && PlayerService.trackId.equals(st.optString("track")) && st.optBoolean("liked");
                    v.setImageViewResource(R.id.w_like,liked?R.drawable.ic_heart_filled:R.drawable.ic_heart_outline);
                    v.setInt(R.id.w_like,"setColorFilter",liked?mix(col[0],0xFFFFFFFF,.4f):0xFFB8B5C4);
                    v.setContentDescription(R.id.w_like,L.t(c,liked?"Убрать из любимого":"В любимое",liked?"Прибрати з улюбленого":"В улюблене",liked?"Unlike":"Like"));
                    v.setOnClickPendingIntent(R.id.w_like,action(c,"like",14));
                    }
                    long dur=has?PlayerService.dur:0, pos=has?Math.max(0,PlayerService.pos):0;
                    if(has && PlayerService.playing && PlayerService.posAt>0)pos+=android.os.SystemClock.elapsedRealtime()-PlayerService.posAt;
                    int progress=dur>0?(int)Math.min(1000,1000.0*pos/dur):0;
                    v.setProgressBar(R.id.w_progress,1000,progress,false);
                    v.setContentDescription(R.id.w_progress,progress/10+"%");
                }
        return v;
    }
    static void playlists(Context c,AppWidgetManager m,int id) throws Exception { m.updateAppWidget(id,playlistViews(c,id)); }
    static RemoteViews playlistViews(Context c,int id) throws Exception {
        loadColors(c);
        RemoteViews v=new RemoteViews(c.getPackageName(),R.layout.widget_playlists);
        v.setImageViewResource(R.id.w_bg,R.drawable.widget_surface);v.setInt(R.id.w_bg,"setColorFilter",mix(0xFF100E19,col[0],.12f));v.setOnClickPendingIntent(R.id.w_root,open(c));
        v.setTextViewText(R.id.wp_title,L.t(c,"Быстрый запуск","Швидкий запуск","Quick launch"));
        v.setContentDescription(R.id.wp_edit,L.t(c,"Выбрать плейлисты","Вибрати плейлісти","Choose playlists"));
        Intent cfg=new Intent(c,WidgetConfigActivity.class).setData(android.net.Uri.parse("pulse-widget://config/"+id)).putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID,id);
        v.setOnClickPendingIntent(R.id.wp_edit,PendingIntent.getActivity(c,id,cfg,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE));
        org.json.JSONArray lists=state(c).optJSONArray("lists");
        org.json.JSONArray chosen;
        try{chosen=new org.json.JSONArray(c.getSharedPreferences("pulse",0).getString("widget_lists_"+id,"[\"@liked\"]"));}catch(Exception e){chosen=new org.json.JSONArray();}
        int[] rows={R.id.wp_0,R.id.wp_1,R.id.wp_2,R.id.wp_3};
        int[] labels={R.id.wp_name_0,R.id.wp_name_1,R.id.wp_name_2,R.id.wp_name_3};
        int[] counts={R.id.wp_count_0,R.id.wp_count_1,R.id.wp_count_2,R.id.wp_count_3};
        for(int k=0;k<4;k++) {
            String key=chosen.optString(k,"");org.json.JSONObject item=null;
            if(lists!=null)for(int j=0;j<lists.length();j++)if(key.equals(lists.getJSONObject(j).optString("id")))item=lists.getJSONObject(j);
            String name=item!=null?item.optString("name"):L.t(c,"Выбрать плейлист","Вибрати плейліст","Choose playlist");
            v.setTextViewText(labels[k],name);
            v.setTextViewText(counts[k],item!=null?L.t(c,"Треки: ","Треки: ","Tracks: ")+item.optInt("count"):"");
            v.setOnClickPendingIntent(rows[k],item!=null&&validCommand("playlist:"+key)?action(c,"playlist:"+key,100+id*4+k):PendingIntent.getActivity(c,id,cfg,PendingIntent.FLAG_UPDATE_CURRENT|PendingIntent.FLAG_IMMUTABLE));
        }
        return v;
    }
}
