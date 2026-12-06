package com.pulse.player;

import android.app.PendingIntent;
import android.content.BroadcastReceiver;
import android.content.Context;
import android.content.Intent;
import android.content.pm.*;
import android.os.Build;
import java.io.*;
import java.net.URL;
import java.security.MessageDigest;
import java.util.*;

/** Downloads privately, verifies the original app identity, then asks Android to update in place. */
public class Updater {
    static volatile boolean busy;
    static final String MIRROR = "https://music.pulse-apps.workers.dev/api/update/android/";
    static void js(String s) {
        MainActivity a = MainActivity.inst; if (a == null) return;
        a.runOnUiThread(() -> { try { a.web.evaluateJavascript("window.pulseUpd && pulseUpd(" + s + ")", null); } catch (Exception ignored) {} });
    }
    static boolean allowed(URL u) {
        if(!"https".equals(u.getProtocol()) || u.getUserInfo()!=null || (u.getPort()!=-1&&u.getPort()!=443))return false;
        String h=u.getHost(),p=u.getPath();
        return (h.equals("music.pulse-apps.workers.dev") && p.matches("/api/update/android/v\\d+\\.\\d+\\.\\d+"))
            || (h.equals("github.com") && (p.startsWith("/shadow1-ui/PULSE-Music-app/releases/download/") || p.startsWith("/shadow1-ui/Serein-Music-app/releases/download/")))
            || h.equals("release-assets.githubusercontent.com") || h.equals("objects.githubusercontent.com");
    }
    static String mirror(String url) {
        try { URL u=new URL(url);if(u.getHost().equals("github.com")){String[] a=u.getPath().split("/");if(a.length==7&&a[1].equals("shadow1-ui")&&(a[2].equals("PULSE-Music-app")||a[2].equals("Serein-Music-app"))&&a[3].equals("releases")&&a[4].equals("download")&&a[5].matches("v\\d+\\.\\d+\\.\\d+"))return MIRROR+a[5];}}catch(Exception ignored){}
        return url;
    }
    static synchronized void start(Context ctx, String url) { start(ctx,mirror(url),url,0,""); }
    static synchronized void start(Context ctx,String url,String fallback,long size,String sha) {
        if (busy) return; busy=true;
        final Context c=ctx.getApplicationContext();
        new Thread(() -> {
            PackageInstaller.Session session=null;int sid=-1;PackageInstaller pi=null;
            File file=null;String phase="network";
            try {
                if(sha==null)throw new IOException("invalid");
                List<String> sources=new ArrayList<>();sources.add(url);if(fallback!=null&&!fallback.isEmpty()&&!fallback.equals(url))sources.add(fallback);
                for(String source:sources)if(!allowed(new URL(source)))throw new IOException("blocked");
                File dir=new File(c.getCacheDir(),"updates");if(!dir.isDirectory()&&!dir.mkdirs())throw new IOException("storage");
                byte[] digest=MessageDigest.getInstance("SHA-256").digest((url+":"+size+":"+sha).getBytes("UTF-8"));
                StringBuilder key=new StringBuilder();for(byte b:digest)key.append(String.format(Locale.ROOT,"%02x",b&255));
                file=new File(dir,key+".part");File[] old=dir.listFiles();if(old!=null)for(File f:old)if(!f.equals(file)&&f.lastModified()<System.currentTimeMillis()-86400000L)f.delete();
                UpdateTransfer.download(file,sources,size,sha,Updater::allowed,(got,total,retry)->js("{p:"+(total>0?(double)got/total:0)+(retry?",stage:'retry'":"")+"}"),8000,20000);
                phase="integrity";js("{p:1,stage:'verify'}");
                PackageManager pm=c.getPackageManager();int flags=Build.VERSION.SDK_INT>=28?PackageManager.GET_SIGNING_CERTIFICATES:PackageManager.GET_SIGNATURES;
                PackageInfo current=pm.getPackageInfo(c.getPackageName(),flags), next=pm.getPackageArchiveInfo(file.getAbsolutePath(),flags);
                if(next==null||!c.getPackageName().equals(next.packageName))throw new IOException("package");
                long oldVersion=Build.VERSION.SDK_INT>=28?current.getLongVersionCode():current.versionCode,newVersion=Build.VERSION.SDK_INT>=28?next.getLongVersionCode():next.versionCode;
                if(newVersion<=oldVersion)throw new IOException("version");
                Signature[] a=Build.VERSION.SDK_INT>=28?current.signingInfo.getApkContentsSigners():current.signatures,b=Build.VERSION.SDK_INT>=28?next.signingInfo.getApkContentsSigners():next.signatures;
                if(a==null||b==null||a.length==0||!new HashSet<>(Arrays.asList(a)).equals(new HashSet<>(Arrays.asList(b))))throw new IOException("signature");
                phase="install";pi=pm.getPackageInstaller();
                PackageInstaller.SessionParams sp=new PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL);sp.setAppPackageName(c.getPackageName());sp.setSize(file.length());
                // Always require user confirmation. Updating never clears the app's data.
                if(Build.VERSION.SDK_INT>=31)sp.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_REQUIRED);
                sid=pi.createSession(sp);session=pi.openSession(sid);
                try(InputStream in=new FileInputStream(file);OutputStream out=session.openWrite("PULSE.apk",0,file.length())){byte[] buf=new byte[65536];int n;while((n=in.read(buf))!=-1)out.write(buf,0,n);session.fsync(out);}
                js("{p:1,stage:'install'}");Intent i=new Intent(c,Updater.Done.class);
                int fl=PendingIntent.FLAG_UPDATE_CURRENT|(Build.VERSION.SDK_INT>=31?PendingIntent.FLAG_MUTABLE:0);
                PendingIntent pend=PendingIntent.getBroadcast(c,sid,i,fl);session.commit(pend.getIntentSender());session.close();session=null;sid=-1;file.delete();
            }catch(Exception e){
                if(session!=null){try{session.abandon();session.close();}catch(Exception ignored){}}
                else if(sid>=0&&pi!=null){try{pi.abandonSession(sid);}catch(Exception ignored){}}
                if(phase.equals("integrity")&&file!=null)file.delete();
                busy=false;js("{error:"+org.json.JSONObject.quote(phase)+"}");
            }
        },"PULSE-update").start();
    }
    public static class Done extends BroadcastReceiver {
        @Override public void onReceive(Context c,Intent it) {
            int st=it.getIntExtra(PackageInstaller.EXTRA_STATUS,-999);
            if(st==PackageInstaller.STATUS_PENDING_USER_ACTION){
                Intent confirm=it.getParcelableExtra(Intent.EXTRA_INTENT);
                if(confirm!=null){confirm.addFlags(Intent.FLAG_ACTIVITY_NEW_TASK);try{c.startActivity(confirm);js("{stage:'confirm'}");return;}catch(Exception ignored){}}
                busy=false;js("{error:'confirm'}");return;
            }
            busy=false;if(st==PackageInstaller.STATUS_SUCCESS)js("{stage:'done'}");else js("{error:'install',status:"+st+"}");
        }
    }
}
