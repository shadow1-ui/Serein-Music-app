package com.pulse.player;

import android.content.Intent;
import android.net.Uri;

/** Validates pulse://track links; preserves cold-start delivery until the WebView is ready. */
final class TrackLink {
    static boolean route(MainActivity mainActivity, Intent intent) {
        Uri data;
        if (intent == null || (data = intent.getData()) == null) return false;
        if ("https".equals(data.getScheme()) && "music.pulse-apps.workers.dev".equals(data.getHost()) && data.getPath() != null && data.getPath().startsWith("/shared/")) {
            String fragment=data.getFragment();
            if(fragment != null && fragment.matches("share=[A-Za-z0-9_-]{24}")) {
                String link=data.toString();
                if(mainActivity.pageReady) mainActivity.sendShare(link); else mainActivity.pendingShare=link;
            }
            return true;
        }
        if (!"pulse".equals(data.getScheme()) && !("serein".equals(data.getScheme()) && "playlist".equals(data.getHost()))) return false;
        if ("playlist".equals(data.getHost())) {
            String value=data.getQueryParameter("d");
            if(value!=null && value.matches("[A-Za-z0-9_-]{1,3000}")) {
                String link=data.toString();
                if(mainActivity.pageReady) mainActivity.sendShare(link); else mainActivity.pendingShare=link;
            }
            return true;
        }
        if (!"track".equals(data.getHost())) return false;
        String queryParameter = data.getQueryParameter("id");
        if (queryParameter == null || !queryParameter.matches("[A-Za-z0-9_-]{11}")) {
            return true;
        }
        String string = data.toString();
        if (mainActivity.pageReady) {
            mainActivity.sendShare(string);
            return true;
        }
        mainActivity.pendingShare = string;
        return true;
    }
}
