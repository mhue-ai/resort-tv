package com.tikicow.resorttv;

import org.json.JSONArray;
import org.json.JSONException;
import org.json.JSONObject;

/** Provider data is never fabricated: missing waits remain JSON null. */
public final class ParkNormalizer {
    private ParkNormalizer() {}
    public static JSONArray live(JSONObject input) throws JSONException {
        JSONArray source = input.getJSONArray("liveData"), out = new JSONArray();
        for (int i = 0; i < source.length(); i++) {
            JSONObject r = source.getJSONObject(i);
            String type = r.optString("entityType");
            if (!type.equals("ATTRACTION") && !type.equals("SHOW")) continue;
            JSONObject queue = r.optJSONObject("queue");
            JSONObject standby = queue == null ? null : queue.optJSONObject("STANDBY");
            Object wait = standby == null ? null : standby.opt("waitTime");
            JSONArray shows = new JSONArray(), sourceShows = r.optJSONArray("showtimes");
            if (sourceShows != null) for (int j = 0; j < sourceShows.length(); j++) {
                JSONObject t = sourceShows.getJSONObject(j);
                shows.put(new JSONObject().put("start", t.opt("startTime")).put("end", t.opt("endTime")).put("type", t.opt("type")));
            }
            out.put(new JSONObject().put("id", r.optString("id")).put("name", r.optString("name"))
                .put("type", type).put("status", r.optString("status", "UNKNOWN"))
                .put("wait", wait instanceof Number ? wait : JSONObject.NULL)
                .put("updated", r.opt("lastUpdated") == null ? JSONObject.NULL : r.opt("lastUpdated"))
                .put("showtimes", shows));
        }
        return out;
    }
    public static JSONArray schedule(JSONObject input) throws JSONException {
        JSONArray source = input.getJSONArray("schedule"), out = new JSONArray();
        for (int i = 0; i < source.length(); i++) {
            JSONObject s = source.getJSONObject(i);
            out.put(new JSONObject().put("date", s.optString("date")).put("type", s.optString("type"))
                .put("description", s.optString("description"))
                .put("open", s.opt("openingTime")).put("close", s.opt("closingTime")));
        }
        return out;
    }
    public static void validateIds(String[] ids) {
        if (ids.length == 0 || ids.length > 12) throw new IllegalArgumentException("Choose 1–12 parks");
        java.util.HashSet<String> seen = new java.util.HashSet<>();
        for (String id : ids) if (!id.matches("[a-fA-F0-9-]{36}") || !seen.add(id)) throw new IllegalArgumentException("Invalid park selection");
    }
}
