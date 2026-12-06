package com.pulse.player;

import android.content.Context;
import android.graphics.*;
import android.os.Build;
import android.widget.FrameLayout;

/* Launch splash container. For "Япония" and "Новый год" its exit is a reveal: a hole opens from the ensō / the clock face
   over the last video frame, with a glowing rim; petals or golden sparks then fly over the app (same idea as web/splash.js). */
public class SplashFx extends FrameLayout {
    String style = ""; float ex = -1f; int vw = 1080, vh = 2400;
    final Paint pp = new Paint(Paint.ANTI_ALIAS_FLAG), rim = new Paint(Paint.ANTI_ALIAS_FLAG);
    final Path hole = new Path(), petal = new Path();
    Bitmap glowGold, glowChamp, glowWhite;
    final Paint linePaint = new Paint(Paint.ANTI_ALIAS_FLAG), bubblePaint = new Paint(Paint.ANTI_ALIAS_FLAG);
    final Path pathA = new Path(), pathB = new Path();
    final RectF particleRect = new RectF();
    final LinearGradient petalGradient = new LinearGradient(-1, 0, 1, 0, Color.rgb(255, 217, 231), Color.rgb(255, 143, 184), Shader.TileMode.CLAMP);
    RectF rect(float l, float t, float r, float b) { particleRect.set(l, t, r, b); return particleRect; }
    float[][] P; // particles: angle, delay, speed, size, spin/twinkle, flutter, kind
    public SplashFx(Context c) { super(c); setWillNotDraw(false); rim.setStyle(Paint.Style.STROKE); rim.setStrokeJoin(Paint.Join.ROUND); }

    static float cl(float x) { return x < 0 ? 0 : x > 1 ? 1 : x; }
    static float ease(float t) { t = cl(t); return 1 - (1 - t) * (1 - t) * (1 - t); }
    static float easeIO(float t) { t = cl(t); return t < .5f ? 4 * t * t * t : 1 - (float) Math.pow(-2 * t + 2, 3) / 2; }
    static Bitmap glow(int r, int g, int b, int R) {
        Bitmap bm = Bitmap.createBitmap(R * 2, R * 2, Bitmap.Config.ARGB_8888); Canvas c = new Canvas(bm); Paint p = new Paint(Paint.ANTI_ALIAS_FLAG);
        p.setShader(new RadialGradient(R, R, R, new int[]{ Color.argb(255, 255, 255, 255), Color.argb(242, r, g, b), Color.argb(72, r, g, b), Color.argb(0, r, g, b) }, new float[]{ 0f, .18f, .45f, 1f }, Shader.TileMode.CLAMP));
        c.drawCircle(R, R, R, p); return bm;
    }
    // screen position of a point given as a fraction of the 360×800 video (the video is centre-cropped to fill the screen)
    float sx(float f) { float w = getWidth(), h = getHeight(), k = Math.max(w / vw, h / vh); return w / 2 + (f * vw - vw / 2f) * k; }
    float sy(float f) { float w = getWidth(), h = getHeight(), k = Math.max(w / vw, h / vh); return h / 2 + (f * vh - vh / 2f) * k; }
    float vs() { float w = getWidth(), h = getHeight(); return Math.max(w / vw, h / vh) * vw; } // video width on screen

    void start(String sty, int videoW, int videoH) {
        style = sty; if (videoW > 0 && videoH > 0) { vw = videoW; vh = videoH; }
        java.util.Random r = new java.util.Random(sty.equals("japan") ? 900 : 4000);
        int n = sty.equals("japan") ? 110 : 200; P = new float[n][7];
        for (float[] q : P) { q[0] = (float) (r.nextFloat() * Math.PI * 2); q[1] = r.nextFloat() * (sty.equals("japan") ? .35f : .12f); q[2] = sty.equals("japan") ? .5f + r.nextFloat() * .9f : .35f + r.nextFloat() * .75f;
            q[3] = sty.equals("japan") ? .5f + r.nextFloat() * .9f : .6f + r.nextFloat() * 1.1f; q[4] = (r.nextFloat() - .5f) * 9f; q[5] = 2 + r.nextFloat() * 5; q[6] = r.nextFloat(); }
        if (!sty.equals("japan") && !sty.equals("newyear")) { r = new java.util.Random(sty.hashCode()); P = new float[140][7]; for (float[] q : P) for (int i = 0; i < 7; i++) q[i] = r.nextFloat();
            if (sty.equals("aurora")) { glowGold = glow(140, 255, 200, 24); glowChamp = glow(190, 140, 255, 24); } setBackgroundColor(Color.TRANSPARENT); ex = 0f; return; }
        if (!sty.equals("japan")) { glowGold = glow(255, 200, 110, 32); glowChamp = glow(255, 236, 196, 32); glowWhite = glow(240, 244, 255, 32); }
        setBackgroundColor(Color.TRANSPARENT); ex = 0f;
    }
    float cx() { return sx(.5f); }
    float cy() { return sy(style.equals("japan") ? .43f : .4f); }
    float r0() { return vs() * (style.equals("japan") ? .22f * .8f : .33f * .9f); }
    float far() { float x = cx(), y = cy(), w = getWidth(), h = getHeight(); return (float) Math.hypot(Math.max(x, w - x), Math.max(y, h - y)) * 1.12f; }
    float radius() {
        boolean j = style.equals("japan"); float R0 = r0();
        return R0 * ease((ex - (j ? .03f : .05f)) / (j ? .3f : .25f)) + easeIO((ex - (j ? .14f : .12f)) / (j ? 1.25f : 1.15f)) * (far() - R0);
    }
    void ring(Path p, float R, float k, boolean wob) {
        p.reset(); float x = cx(), y = cy();
        for (int i = 0; i <= 120; i++) { double a = i / 120.0 * Math.PI * 2; float rr = R * k * (wob ? 1 + (float) (Math.sin(a * 3 + ex * 2) * .022 + Math.sin(a * 7 - ex * 4) * .014 + Math.sin(a * 17 + 1) * .007) : 1);
            float px = x + (float) Math.cos(a) * rr, py = y + (float) Math.sin(a) * rr; if (i == 0) p.moveTo(px, py); else p.lineTo(px, py); }
        p.close();
    }

    @Override public void draw(Canvas c) {
        if (ex < 0) { super.draw(c); return; }
        if (style.equals("christmas")) { drawChristmas(c); return; }
        if (!style.equals("japan") && !style.equals("newyear")) { drawNew(c); return; }
        boolean j = style.equals("japan"); float R = radius();
        int s = c.save();
        if (R > 1) { ring(hole, R, j ? .9f : 1f, j); if (Build.VERSION.SDK_INT >= 26) c.clipOutPath(hole); else c.clipPath(hole, Region.Op.DIFFERENCE); }
        super.draw(c);
        c.restoreToCount(s);
        float S = Math.min(getWidth(), getHeight()), x0 = cx(), y0 = cy();
        // flash
        float fl = cl(ex * (j ? 7 : 9)) * (1 - cl((ex - (j ? .05f : .04f)) / (j ? .55f : .5f)));
        if (fl > 0) { Paint g = new Paint(); float gr = j ? r0() * 3.2f : S * (.5f + ex * 1.4f);
            g.setShader(new RadialGradient(x0, y0, gr, j ? new int[]{ Color.argb((int) (140 * fl), 255, 214, 228), Color.argb((int) (56 * fl), 255, 150, 190), 0 } : new int[]{ Color.argb((int) (240 * fl), 255, 252, 236), Color.argb((int) (128 * fl), 255, 214, 130), 0 }, new float[]{ 0f, j ? .4f : .25f, 1f }, Shader.TileMode.CLAMP));
            c.drawCircle(x0, y0, gr, g); }
        // rim
        if (R > 1) { float k = 1 - easeIO((ex - .12f) / 1.2f);
            if (j) { rim.setColor(Color.argb((int) (128 * k), 255, 120, 170)); rim.setStrokeWidth(S * .05f * k + 2); c.drawPath(hole, rim);
                rim.setColor(Color.argb((int) (140 * k), 255, 226, 196)); rim.setStrokeWidth(S * .012f * k + 1); c.drawPath(hole, rim); }
            else { float[][] rr = { { .97f, .045f, 90 }, { .97f, .012f, 240 }, { .84f, .006f, 150 } }; int[] col = { Color.rgb(255, 190, 90), Color.rgb(255, 236, 190), Color.rgb(255, 248, 225) };
                for (int i = 0; i < 3; i++) { rim.setColor(col[i]); rim.setAlpha((int) (rr[i][2] * k)); rim.setStrokeWidth(S * rr[i][1] * k + 1); c.drawCircle(x0, y0, R * rr[i][0], rim); } }
        }
        float D = far();
        if (j) { // petal storm
            for (float[] f : P) {
                float u = ex - .05f - f[1]; if (u <= 0) continue;
                float r = (float) (1 - Math.exp(-u * 1.6 * f[2])) * D * (.35f + f[2] * .4f) + r0() * .75f, a = f[0] + u * .9f * (f[6] - .5f) + u * .5f;
                float px = x0 + (float) Math.cos(a) * r + u * u * getWidth() * .16f, py = y0 + (float) Math.sin(a) * r * .8f + u * u * getHeight() * .05f + (float) Math.sin(u * f[5] + f[0]) * S * .02f;
                float al = cl(u * 5) * (1 - cl((u - 1.05f) / .65f)); if (al <= 0) continue;
                float sz = S * .02f * f[3] * (1 + u * .6f);
                int sv = c.save(); c.translate(px, py); c.rotate((float) Math.toDegrees(f[0] + u * f[4])); c.scale((float) Math.cos(u * f[5]) * sz, sz);
                petal.reset(); petal.moveTo(0, -.9f); petal.cubicTo(.9f, -.5f, .7f, .7f, 0, .9f); petal.cubicTo(-.7f, .7f, -.9f, -.5f, 0, -.9f);
                pp.setShader(petalGradient); pp.setAlpha((int) (255 * al * (.65f + .35f * f[6])));
                c.drawPath(petal, pp); c.restoreToCount(sv);
            }
        } else { // golden sparks
            Paint ln = linePaint; ln.setStrokeCap(Paint.Cap.ROUND);
            for (float[] f : P) {
                float u = ex - .06f - f[1]; if (u <= 0) continue;
                float u0 = Math.max(0, u - .07f), r = (float) (1 - Math.exp(-u * 2.2)) * D * f[2], r1 = (float) (1 - Math.exp(-u0 * 2.2)) * D * f[2];
                float px = x0 + (float) Math.cos(f[0]) * r, py = y0 + (float) Math.sin(f[0]) * r + u * u * S * .35f, qx = x0 + (float) Math.cos(f[0]) * r1, qy = y0 + (float) Math.sin(f[0]) * r1 + u0 * u0 * S * .35f;
                float al = cl((1 - cl((u - .6f) / (.9f + f[2] * .5f))) * (.55f + .45f * (float) Math.sin(u * 30 + f[4]))); if (al <= 0) continue;
                ln.setColor(f[6] < .18f ? Color.rgb(255, 248, 234) : Color.rgb(255, 210, 122)); ln.setAlpha((int) (128 * al)); ln.setStrokeWidth(S * .0035f * f[3]); c.drawLine(qx, qy, px, py, ln);
                Bitmap b = f[6] < .18f ? glowWhite : f[6] < .45f ? glowChamp : glowGold; float sz = S * .02f * f[3] * (1 - cl(u / 2.2f) * .5f);
                pp.setShader(null); pp.setAlpha((int) (255 * al)); c.drawBitmap(b, null, rect(px - sz, py - sz, px + sz, py + sz), pp);
            }
        }
    }

    // Snow portal over the real WebView: no opaque fade-to-black between scenes.
    void drawChristmas(Canvas c) {
        float w=getWidth(), h=getHeight(), x=w*.5f, y=h*.44f, S=Math.min(w,h);
        float t=cl((ex-.08f)/1.14f), e=t*t*(3-2*t), R=(float)Math.hypot(w,h)*.72f*e;
        int sv=c.save();
        if(R>0){pathA.reset();pathA.addCircle(x,y,R,Path.Direction.CW);clipOut(c,pathA);}
        super.draw(c);c.restoreToCount(sv);
        float fade=1-cl((ex-.6f)/.85f);
        if(R>1&&fade>0){rim.setColor(Color.argb((int)(128*fade),245,213,160));rim.setStrokeWidth(2);c.drawCircle(x,y,R,rim);rim.setColor(Color.argb((int)(30*fade),245,213,160));rim.setStrokeWidth(S*.035f);c.drawCircle(x,y,R,rim);}
        pp.setShader(null);pp.setStyle(Paint.Style.FILL);
        for(int i=0;i<P.length;i++){float[] f=P[i];double a=f[0]*Math.PI*2+ex*.14f;float rr=R*(.8f+f[1]*.45f);pp.setColor(Color.argb((int)(fade*(64+f[3]*100)),255,247,231));c.drawCircle(x+(float)Math.cos(a)*rr,y+(float)Math.sin(a)*rr+ex*ex*24,1+f[3]*2,pp);}
    }

    // ---- exits of "Космос", "Синтвейв", "Океан", "Северное сияние" (same geometry as web/splash.js on a 360×800 screen)
    final Paint fp = new Paint(Paint.ANTI_ALIAS_FLAG);
    static void clipOut(Canvas c, Path p) { if (Build.VERSION.SDK_INT >= 26) c.clipOutPath(p); else c.clipPath(p, Region.Op.DIFFERENCE); }
    void glowLine(Canvas c, float y, int r, int g, int b, float k, float S) {
        float w = getWidth(); fp.setStyle(Paint.Style.FILL);
        fp.setShader(new LinearGradient(0, y - S * .04f, 0, y + S * .04f, new int[]{ Color.argb(0, r, g, b), Color.argb((int) (128 * k), r, g, b), Color.argb(0, r, g, b) }, null, Shader.TileMode.CLAMP));
        c.drawRect(0, y - S * .04f, w, y + S * .04f, fp); fp.setShader(null); fp.setColor(Color.argb((int) (216 * k), 255, 255, 255)); c.drawRect(0, y - 1.5f, w, y + 1.5f, fp);
    }
    void drawNew(Canvas c) {
        float w = getWidth(), h = getHeight(), S = Math.min(w, h), vS = vs();
        int sv = c.save();
        if (style.equals("synthwave")) {
            float hy = sy(.6f), M = Math.max(hy, h - hy) * 1.04f, p = easeIO((ex - .12f) / 1.05f), hh = p * M;
            if (hh > .5f) { Path rp = pathA; rp.reset(); rp.addRect(0, hy - hh, w, hy + hh, Path.Direction.CW); clipOut(c, rp); }
            super.draw(c); c.restoreToCount(sv);
            if (hh > .5f) { float k = 1 - p * .7f; glowLine(c, hy - hh, 255, 60, 210, k, S); glowLine(c, hy + hh, 60, 230, 255, k, S); }
            float fl = cl(ex / .06f) * (1 - cl((ex - .06f) / .3f));
            if (fl > 0) { fp.setShader(new LinearGradient(0, hy - S * .12f, 0, hy + S * .12f, new int[]{ 0x00FFFFFF, Color.argb((int) (255 * fl), 255, 255, 255), 0x00FFFFFF }, null, Shader.TileMode.CLAMP)); c.drawRect(0, hy - S * .12f, w, hy + S * .12f, fp); fp.setShader(null); }
            return;
        }
        if (style.equals("aurora")) {
            float p = easeIO((ex - .05f) / 1.35f), M = h * 1.25f;
            Path e = pathA, top = pathB; e.reset(); top.reset();
            for (int i = 0; i <= 60; i++) { float x = w * i / 60f, y = M * p - h * .12f + (float) (Math.sin(x / w * 7 + ex * 3) * h * .035 + Math.sin(x / w * 17 - ex * 5) * h * .015); if (i == 0) e.moveTo(x, y); else e.lineTo(x, y); }
            top.addPath(e); top.lineTo(w + 5, -5); top.lineTo(-5, -5); top.close();
            if (p > 0) clipOut(c, top);
            super.draw(c); c.restoreToCount(sv);
            if (p > 0) { float k = 1 - p * .6f; rim.setStrokeCap(Paint.Cap.ROUND);
                rim.setColor(Color.argb((int) (90 * k), 150, 90, 255)); rim.setStrokeWidth(S * .09f * k + 2); c.drawPath(e, rim);
                rim.setColor(Color.argb((int) (150 * k), 80, 255, 170)); rim.setStrokeWidth(S * .025f * k + 2); c.drawPath(e, rim);
                rim.setColor(Color.argb((int) (230 * k), 230, 255, 240)); rim.setStrokeWidth(2); c.drawPath(e, rim); }
            for (float[] q : P) { float u = ex - .05f - q[1] * .8f; if (u <= 0) continue;
                float x = q[0] * w + (float) Math.sin(u * 3 + q[6] * 6) * S * .03f, y0 = M * p - h * .12f + (float) (Math.sin(x / w * 7 + ex * 3) * h * .035 + Math.sin(x / w * 17 - ex * 5) * h * .015), y = y0 - u * S * .35f * (.4f + q[2] * .8f);
                float al = cl(u * 4) * (1 - cl((u - .5f) / .6f)) * (.6f + .4f * (float) Math.sin(u * 20 + q[6] * 6)); if (al <= 0) continue;
                float sz = S * .016f * (.4f + q[3]); fp.setAlpha((int) (255 * cl(al))); c.drawBitmap(q[4] < .3f ? glowChamp : glowGold, null, rect(x - sz, y - sz, x + sz, y + sz), fp); }
            fp.setAlpha(255); return;
        }
        if (style.equals("crimson")) { // the blood moon opens: a crimson ring grows from it, red petals fly out over the app
            float x0 = sx(.5f), y0 = sy(.36f), D = (float) Math.hypot(Math.max(x0, w - x0), Math.max(y0, h - y0)) * 1.1f, R0 = vS * .27f * .97f;
            float p = easeIO((ex - .08f) / 1.15f), R = R0 * ease(ex / .2f) + p * D;
            Path hole = pathA; hole.reset(); hole.addCircle(x0, y0, Math.max(R, .1f), Path.Direction.CW);
            if (R > 1) clipOut(c, hole);
            super.draw(c); c.restoreToCount(sv);
            float fl = cl(ex / .08f) * (1 - cl((ex - .08f) / .45f));
            if (fl > 0) { int s2 = c.save(); if (R > 1) clipOut(c, hole); fp.setShader(new RadialGradient(x0, y0, D * .7f, new int[]{ Color.argb((int) (216 * fl), 255, 220, 210), Color.argb((int) (115 * fl), 255, 40, 60), 0 }, new float[]{ 0, .3f, 1 }, Shader.TileMode.CLAMP)); c.drawRect(0, 0, w, h, fp); fp.setShader(null); c.restoreToCount(s2); }
            if (R > 1) { float k = 1 - p;
                rim.setColor(Color.argb((int) (128 * k), 255, 30, 60)); rim.setStrokeWidth(S * .06f * k + 2); c.drawCircle(x0, y0, R * .97f, rim);
                rim.setColor(Color.argb((int) (216 * k), 255, 120, 110)); rim.setStrokeWidth(S * .014f * k + 1); c.drawCircle(x0, y0, R, rim);
                rim.setColor(Color.argb((int) (230 * k), 255, 235, 225)); rim.setStrokeWidth(1.5f); c.drawCircle(x0, y0, R * 1.005f, rim); }
            Paint ln = linePaint; ln.setStrokeCap(Paint.Cap.ROUND);
            for (float[] q : P) { float u = ex - .1f - q[1] * .2f; if (u <= 0) continue; float v = .6f + q[2] * 1.2f;
                float r1 = R0 * .8f + (float) Math.pow(u, 1.5) * D * 1.15f * v, r0 = Math.max(0, r1 - S * (.05f + u * .3f) * v), al = cl(u * 6) * (1 - cl((u - .5f) / .7f)); if (al <= 0) continue;
                double a = q[0] * Math.PI * 2 + Math.sin(u * 3 + q[6] * 6.28) * .12 * u; ln.setColor(q[4] < .62f ? Color.rgb(255, 40, 64) : q[4] < .88f ? Color.rgb(255, 140, 110) : Color.rgb(255, 236, 228)); ln.setAlpha((int) (216 * al)); ln.setStrokeWidth(S * .0045f * (.5f + q[3]));
                c.drawLine(x0 + (float) Math.cos(a) * r0, y0 + (float) Math.sin(a) * r0, x0 + (float) Math.cos(a) * r1, y0 + (float) Math.sin(a) * r1, ln); }
            return;
        }
        boolean oc = style.equals("ocean");
        float x0 = sx(.5f), y0 = oc ? sy(.327f) : sy(.38f), D = (float) Math.hypot(Math.max(x0, w - x0), Math.max(y0, h - y0)) * (oc ? 1.12f : 1.1f);
        float p = oc ? easeIO((ex - .05f) / 1.3f) : easeIO((ex - .22f) / 1.15f), R = oc ? vS * .231f * ease(ex / .25f) + p * D : p * D;
        Path hole = pathA; hole.reset();
        if (oc) { for (int i = 0; i <= 90; i++) { double a = i / 90.0 * Math.PI * 2; float rr = R * (1 + (float) ((Math.sin(a * 3 + ex * 5) * .025 + Math.sin(a * 5 - ex * 7) * .015) * (1 - p * .6))); float px = x0 + (float) Math.cos(a) * rr, py = y0 + (float) Math.sin(a) * rr; if (i == 0) hole.moveTo(px, py); else hole.lineTo(px, py); } hole.close(); }
        else hole.addCircle(x0, y0, R * .9f, Path.Direction.CW);
        if (R > 1) clipOut(c, hole);
        super.draw(c); c.restoreToCount(sv);
        if (!oc) {
            float fl = cl((ex - .1f) / .12f) * (1 - cl((ex - .22f) / .55f));
            if (fl > 0) { fp.setShader(new RadialGradient(x0, y0, D * .8f, new int[]{ Color.argb((int) (242 * fl), 255, 255, 255), Color.argb((int) (128 * fl), 150, 220, 255), 0 }, new float[]{ 0, .3f, 1 }, Shader.TileMode.CLAMP)); c.drawRect(0, 0, w, h, fp); fp.setShader(null); }
            if (R > 1) { float k = 1 - p;
                rim.setColor(Color.argb((int) (140 * k), 255, 70, 200)); rim.setStrokeWidth(S * .05f * k + 2); c.drawCircle(x0, y0, R * .93f, rim);
                rim.setColor(Color.argb((int) (204 * k), 110, 225, 255)); rim.setStrokeWidth(S * .014f * k + 1); c.drawCircle(x0, y0, R * .97f, rim); }
            Paint ln = linePaint; ln.setStrokeCap(Paint.Cap.ROUND);
            for (float[] q : P) { float u = ex - .15f - q[1] * .2f; if (u <= 0) continue; float v = .6f + q[2] * 1.2f;
                float r1 = S * .05f + (float) Math.pow(u, 1.6) * D * 1.4f * v, r0 = Math.max(0, r1 - S * (.08f + u * .5f) * v), al = cl(u * 6) * (1 - cl((u - .45f) / .7f)); if (al <= 0) continue;
                double a = q[0] * Math.PI * 2; ln.setColor(q[3] < .3f ? Color.rgb(255, 120, 220) : q[3] < .7f ? Color.rgb(130, 220, 255) : Color.WHITE); ln.setAlpha((int) (216 * al)); ln.setStrokeWidth(S * .004f * (.5f + q[4]));
                c.drawLine(x0 + (float) Math.cos(a) * r0, y0 + (float) Math.sin(a) * r0, x0 + (float) Math.cos(a) * r1, y0 + (float) Math.sin(a) * r1, ln); }
            return;
        }
        if (R > 1) { float k = 1 - p * .8f;
            rim.setColor(Color.argb((int) (90 * k), 120, 230, 255)); rim.setStrokeWidth(S * .04f * k + 2); c.drawPath(hole, rim);
            rim.setColor(Color.argb((int) (216 * k), 235, 255, 255)); rim.setStrokeWidth(S * .005f + 1); c.drawPath(hole, rim);
            rim.setStrokeCap(Paint.Cap.ROUND); rim.setColor(Color.argb((int) (180 * k), 255, 255, 255)); rim.setStrokeWidth(S * .012f * k + 1);
            c.drawArc(rect(x0 - R * .9f, y0 - R * .9f, x0 + R * .9f, y0 + R * .9f), (float) Math.toDegrees(-2.6), (float) Math.toDegrees(.7), false, rim); }
        Paint bp = bubblePaint; bp.setStyle(Paint.Style.STROKE);
        for (float[] q : P) { float u = ex - .1f - q[1] * .35f; if (u <= 0) continue; float v = .5f + q[2] * .9f;
            float y = h + S * .05f - u * u * h * 1.1f * v - u * h * .25f * v, x = q[0] * w + (float) Math.sin(u * 6 + q[6] * 6) * S * .02f, sz = S * .02f * (.3f + q[3] * 1.1f) * (1 + u * .3f), al = cl(u * 4) * (1 - cl((u - 1) / .6f));
            if (al <= 0 || y < -sz) continue;
            bp.setStrokeWidth(sz * .12f); bp.setColor(Color.argb((int) (190 * al), 200, 245, 255)); c.drawCircle(x, y, sz * .86f, bp);
            fp.setColor(Color.argb((int) (220 * al), 255, 255, 255)); c.drawCircle(x - sz * .3f, y - sz * .35f, sz * .16f, fp); }
    }
}
