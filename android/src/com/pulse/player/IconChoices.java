package com.pulse.player;
/** Stable launcher alias IDs. Removed choices remain only for update migration. */
public final class IconChoices {
    private IconChoices() {}
    public static final String[] ALL = {"pulse","neon","sakurapulse","onigirip","nekopulse","nekonoir","neko","catears","paw","kawaii","onigiri","magical","usagi","sakura","tokyo","oto","japan","torii","fuji","seigaiha","gold","cyber","aurora","fire","lofi","space","sunset","vinyl","ocean","matrix","mono","dark","luna","ember","ruby","graphite","pearl","volt","frost","festive"};
    public static boolean supported(String id) { if (id == null || "paw".equals(id) || "kawaii".equals(id)) return false; for (String x : ALL) if (x.equals(id)) return true; return false; }
    public static String normalize(String id) { return supported(id) ? id : "pulse"; }
}
