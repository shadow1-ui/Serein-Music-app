package com.pulse.player;

/** Main-thread-owned request identity. A -> B -> A must reject the first A result. */
final class ArtworkState<T> {
    String track = "", source = "";
    long generation;
    T value;
    boolean select(String nextTrack, String nextSource) {
        if (track.equals(nextTrack) && source.equals(nextSource)) return false;
        track = nextTrack; source = nextSource; invalidate(); return true;
    }
    void invalidate() { generation++; value = null; }
    boolean matches(long ticket) { return ticket == generation; }
    boolean complete(long ticket, T result) {
        if (!matches(ticket)) return false;
        value = result; return true;
    }
}
