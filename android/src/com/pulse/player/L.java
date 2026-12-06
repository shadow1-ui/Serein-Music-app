package com.pulse.player;

import android.content.Context;

/** Tiny translation helper for native texts (notification, widget, toasts). Language is set from the web UI. */
public class L {
    static String lang;
    static String get(Context c) { if (lang == null) lang = c.getSharedPreferences("pulse", Context.MODE_PRIVATE).getString("lang", "ru"); return lang; }
    static void set(Context c, String l) { lang = l; c.getSharedPreferences("pulse", Context.MODE_PRIVATE).edit().putString("lang", l).apply(); }
    public static String t(Context c, String ru, String uk, String en) { String l = get(c); return "uk".equals(l) ? uk : "en".equals(l) ? en : ru; }
}
