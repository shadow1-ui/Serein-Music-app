package com.pulse.player;

import java.io.*;
import java.net.*;
import java.security.MessageDigest;
import java.util.*;
import java.util.function.Predicate;
import java.util.regex.*;

/** Bounded retries, resumable bytes and integrity checks; independent of Android for network tests. */
final class UpdateTransfer {
    interface Progress { void update(long got, long total, boolean retry); }
    static final long MAX = 200L * 1024 * 1024;
    static String hash(File file) throws Exception {
        MessageDigest md = MessageDigest.getInstance("SHA-256");
        try(InputStream in = new FileInputStream(file)){byte[] b=new byte[65536];int n;while((n=in.read(b))!=-1)md.update(b,0,n);}
        StringBuilder s=new StringBuilder();for(byte b:md.digest())s.append(String.format(Locale.ROOT,"%02x",b&255));return s.toString();
    }
    static boolean complete(File f,long size,String sha) throws Exception {
        return f.isFile() && f.length()>0 && (size<=0 || f.length()==size) && (sha.isEmpty() || hash(f).equalsIgnoreCase(sha));
    }
    static void download(File file,List<String> sources,long expected,String sha,Predicate<URL> allowed,Progress progress,int connect,int read) throws Exception {
        if(sources.isEmpty() || expected>MAX || expected<0 || (!sha.isEmpty()&&!sha.matches("[a-fA-F0-9]{64}")))throw new IOException("invalid");
        if(file.length()>MAX || (expected>0&&file.length()>expected))file.delete();
        if(expected>0 && file.length()==expected){if(complete(file,expected,sha)){progress.update(file.length(),expected,false);return;}file.delete();}
        Exception last=new IOException("network");
        for(int attempt=0;attempt<3;attempt++){
            String source=sources.get(attempt%sources.size());HttpURLConnection c=null;
            try{
                if(attempt>0)progress.update(file.length(),expected,true);
                long offset=file.length();URL u=new URL(source);
                for(int hops=0;;hops++){
                    if(!allowed.test(u))throw new IOException("blocked");
                    c=(HttpURLConnection)u.openConnection();c.setInstanceFollowRedirects(false);c.setConnectTimeout(connect);c.setReadTimeout(read);
                    c.setRequestProperty("User-Agent","PULSE-Updater");c.setRequestProperty("Accept-Encoding","identity");
                    if(offset>0)c.setRequestProperty("Range","bytes="+offset+"-");
                    int code=c.getResponseCode();
                    if(code>=300&&code<400){if(hops>=5)throw new IOException("redirect");String next=c.getHeaderField("Location");if(next==null)throw new IOException("redirect");URL nu=new URL(u,next);c.disconnect();c=null;u=nu;continue;}
                    break;
                }
                int status=c.getResponseCode();
                if(status==416 && expected>0 && file.length()==expected && complete(file,expected,sha))return;
                if(status!=200&&status!=206)throw new IOException("HTTP "+status);
                long total=expected, start=0;
                if(status==206){
                    Matcher m=Pattern.compile("bytes (\\d+)-(\\d+)/(\\d+)").matcher(String.valueOf(c.getHeaderField("Content-Range")));
                    if(!m.matches()||Long.parseLong(m.group(1))!=offset){file.delete();throw new IOException("range");}
                    start=offset;long remote=Long.parseLong(m.group(3)), end=Long.parseLong(m.group(2));if(end<start||end>=remote){file.delete();throw new IOException("range");}if(expected>0&&remote!=expected){file.delete();throw new IOException("size");}total=remote;
                }else{
                    long remote=c.getContentLengthLong();if(remote>0){if(expected>0&&remote!=expected){file.delete();throw new IOException("size");}total=remote;}
                }
                if(total>MAX){file.delete();throw new IOException("size");}
                try(InputStream in=c.getInputStream();RandomAccessFile out=new RandomAccessFile(file,"rw")){
                    if(start==0)out.setLength(0);out.seek(start);byte[] buf=new byte[65536];long got=start,lastAt=0;int n;
                    while((n=in.read(buf))!=-1){if(n==0)continue;got+=n;if(got>MAX||(total>0&&got>total)){out.setLength(0);throw new IOException("size");}out.write(buf,0,n);long now=System.currentTimeMillis();if(now-lastAt>200){lastAt=now;progress.update(got,total,false);}}
                    out.getFD().sync();
                }
                if(total>0&&file.length()!=total)throw new IOException("incomplete");
                if(!complete(file,expected,sha)){file.delete();throw new IOException("integrity");}
                progress.update(file.length(),total,false);return;
            }catch(Exception e){last=e;}
            finally{if(c!=null)c.disconnect();}
        }
        throw last;
    }
}
