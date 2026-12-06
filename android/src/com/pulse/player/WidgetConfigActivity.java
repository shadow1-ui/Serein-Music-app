package com.pulse.player;
import android.app.Activity;
import android.app.AlertDialog;
import android.appwidget.AppWidgetManager;
import android.content.Intent;
import android.os.Bundle;
import org.json.JSONArray;
public class WidgetConfigActivity extends Activity {
    @Override public void onCreate(Bundle b) {
        super.onCreate(b);setResult(RESULT_CANCELED);
        int id=getIntent().getIntExtra(AppWidgetManager.EXTRA_APPWIDGET_ID,AppWidgetManager.INVALID_APPWIDGET_ID);
        android.appwidget.AppWidgetProviderInfo info=AppWidgetManager.getInstance(this).getAppWidgetInfo(id);
        if(info==null || !info.provider.equals(new android.content.ComponentName(this,PulseWidgetPlaylists.class))){finish();return;}
        JSONArray list=PulseWidget.state(this).optJSONArray("lists");
        if(list==null || list.length()==0) {
            list=new JSONArray();try{list.put(new org.json.JSONObject().put("id","@liked").put("name",L.t(this,"Любимое","Улюблене","Liked")).put("count",0));}catch(Exception ignored){}
        }
        final JSONArray items=list; String[] labels=new String[items.length()];boolean[] checked=new boolean[labels.length];
        JSONArray saved;try{saved=new JSONArray(getSharedPreferences("pulse",0).getString("widget_lists_"+id,"[\"@liked\"]"));}catch(Exception e){saved=new JSONArray();}
        for(int k=0;k<labels.length;k++) {labels[k]=items.optJSONObject(k).optString("name")+" · "+items.optJSONObject(k).optInt("count");for(int j=0;j<saved.length();j++)if(saved.optString(j).equals(items.optJSONObject(k).optString("id")))checked[k]=true;}
        AlertDialog dialog=new AlertDialog.Builder(this,android.app.AlertDialog.THEME_DEVICE_DEFAULT_DARK)
            .setTitle(L.t(this,"До 4 плейлистов","До 4 плейлістів","Up to 4 playlists"))
            .setMultiChoiceItems(labels,checked,(d,which,on)->{int count=0;for(boolean v:checked)if(v)count++;if(count>4){checked[which]=false;((AlertDialog)d).getListView().setItemChecked(which,false);}})
            .setPositiveButton(L.t(this,"Сохранить","Зберегти","Save"),(d,w)->{
                JSONArray out=new JSONArray();for(int k=0;k<checked.length;k++)if(checked[k])out.put(items.optJSONObject(k).optString("id"));
                if(out.length()==0)out.put("@liked");
                getSharedPreferences("pulse",0).edit().putString("widget_lists_"+id,out.toString()).apply();
                PulseWidget.refreshAll(this);setResult(RESULT_OK,new Intent().putExtra(AppWidgetManager.EXTRA_APPWIDGET_ID,id));finish();
            }).setNegativeButton(L.t(this,"Отмена","Скасувати","Cancel"),(d,w)->finish()).setOnCancelListener(d->finish()).create();
        dialog.show();
    }
}
