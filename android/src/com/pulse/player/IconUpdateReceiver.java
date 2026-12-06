package com.pulse.player;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
/** Reapply the saved launcher choice after an APK update, even before the UI is opened. */
public class IconUpdateReceiver extends BroadcastReceiver {
    @Override public void onReceive(Context context, Intent intent) {
        if (intent != null && Intent.ACTION_MY_PACKAGE_REPLACED.equals(intent.getAction())) LauncherIcons.restore(context);
    }
}
