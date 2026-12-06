package com.pulse.player;
import android.content.Context;
import android.content.ComponentName;
import android.content.pm.PackageManager;
/** Enable the chosen alias before disabling any other entry; safe on first launch and package replacement. */
public final class LauncherIcons {
    private LauncherIcons() {}
    public static boolean select(Context c, String id) { return IconChoices.supported(id) && apply(c, id); }
    public static boolean restore(Context c) { return apply(c, IconChoices.normalize(c.getSharedPreferences("pulse", Context.MODE_PRIVATE).getString("icon", "pulse"))); }
    private static synchronized boolean apply(Context c, String id) {
        try {
            PackageManager pm = c.getPackageManager();
            ComponentName chosen = new ComponentName(c, c.getPackageName() + ".Icon_" + id);
            if (pm.getComponentEnabledSetting(chosen) != PackageManager.COMPONENT_ENABLED_STATE_ENABLED)
                pm.setComponentEnabledSetting(chosen, PackageManager.COMPONENT_ENABLED_STATE_ENABLED, PackageManager.DONT_KILL_APP);
            for (String x : IconChoices.ALL) if (!x.equals(id)) {
                ComponentName other = new ComponentName(c, c.getPackageName() + ".Icon_" + x);
                int state = "pulse".equals(x) || "paw".equals(x) || "kawaii".equals(x) ? PackageManager.COMPONENT_ENABLED_STATE_DISABLED : PackageManager.COMPONENT_ENABLED_STATE_DEFAULT;
                if (pm.getComponentEnabledSetting(other) != state) pm.setComponentEnabledSetting(other, state, PackageManager.DONT_KILL_APP);
            }
            return c.getSharedPreferences("pulse", Context.MODE_PRIVATE).edit().putString("icon", id).commit();
        } catch (RuntimeException ignored) { return false; }
    }
}
