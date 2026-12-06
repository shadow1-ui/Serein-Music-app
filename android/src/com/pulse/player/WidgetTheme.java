package com.pulse.player;
final class WidgetTheme {
    private WidgetTheme() {}
    static double linear(int c){double v=c/255.0;return v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4);}
    static double lum(int c){return .2126*linear((c>>16)&255)+.7152*linear((c>>8)&255)+.0722*linear(c&255);}
    static double contrast(int a,int b){double x=lum(a),y=lum(b);return (Math.max(x,y)+.05)/(Math.min(x,y)+.05);}
    static int foreground(int a,int b){int dark=0xFF0B0912,light=0xFFFFFFFF;return Math.min(contrast(dark,a),contrast(dark,b))>=Math.min(contrast(light,a),contrast(light,b))?dark:light;}
}
