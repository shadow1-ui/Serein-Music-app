package com.pulse.player;
public class PulseWidgetPlaylists extends PulseWidget {
    @Override public void onDeleted(android.content.Context c,int[] ids) {
        android.content.SharedPreferences.Editor e=c.getSharedPreferences("pulse",0).edit();
        for(int id:ids)e.remove("widget_lists_"+id); e.apply();
    }
}
