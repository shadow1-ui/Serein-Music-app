package com.pulse.player;

import android.content.Context;
import android.graphics.Bitmap;
import android.graphics.BitmapFactory;
import android.graphics.Canvas;
import android.graphics.Paint;
import android.graphics.PorterDuff;
import android.graphics.PorterDuffXfermode;
import android.graphics.RectF;
import android.graphics.Rect;

/** Bitmap of the app icon the user picked (same crop as the launcher icon). */
public class IconArt {
    private static String cachedId; private static Bitmap cached;
    public static String id(Context c) { return IconChoices.normalize(c.getSharedPreferences("pulse", Context.MODE_PRIVATE).getString("icon", "pulse")); }
    public static synchronized Bitmap get(Context c) {
        String id = id(c);
        if (cached != null && id.equals(cachedId)) return cached;
        Bitmap out = null;
        try {
            int res = c.getResources().getIdentifier("icbg_" + id, "drawable", c.getPackageName());
            if (res != 0) {
                Bitmap full = BitmapFactory.decodeResource(c.getResources(), res);
                int W = full.getWidth(), m = Math.round(W * 54f / 432f), s = W - 2 * m, S = 256;
                out = Bitmap.createBitmap(S, S, Bitmap.Config.ARGB_8888);
                Canvas cv = new Canvas(out); Paint p = new Paint(Paint.ANTI_ALIAS_FLAG | Paint.FILTER_BITMAP_FLAG);
                cv.drawRoundRect(new RectF(0, 0, S, S), S * 0.235f, S * 0.235f, p);
                p.setXfermode(new PorterDuffXfermode(PorterDuff.Mode.SRC_IN));
                cv.drawBitmap(full, new Rect(m, m, m + s, m + s), new RectF(0, 0, S, S), p);
                full.recycle();
            }
        } catch (Throwable ignored) {}
        if (out == null) out = BitmapFactory.decodeResource(c.getResources(), R.drawable.app_art);
        cached = out; cachedId = id; return out;
    }
}
