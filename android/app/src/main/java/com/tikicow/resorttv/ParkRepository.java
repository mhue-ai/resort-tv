package com.tikicow.resorttv;

import android.content.Context;
import android.content.SharedPreferences;
import android.net.Uri;
import android.webkit.WebResourceResponse;
import java.io.*;
import java.net.*;
import java.nio.charset.StandardCharsets;
import java.time.ZoneId;
import java.util.*;
import java.util.concurrent.*;
import org.json.*;

/** Fixed upstream, bounded on-device cache. No localhost listener or arbitrary URL proxy. */
final class ParkRepository {
    private final SharedPreferences cache;
    private final ExecutorService workers = Executors.newFixedThreadPool(12);
    private final Context context;
    ParkRepository(Context context) { this.context = context; cache = context.getSharedPreferences("park-cache", Context.MODE_PRIVATE); }
    void close() { workers.shutdownNow(); }
    private JSONObject read(String key) {
        try { return new JSONObject(cache.getString(key, "{}")); } catch (JSONException e) { return new JSONObject(); }
    }
    private synchronized void store(String key, JSONObject entry) {
        if (cache.getAll().size() >= 160 && !cache.contains(key)) {
            String oldest = null; long oldestAt = Long.MAX_VALUE;
            for (String candidate : cache.getAll().keySet()) { long at = read(candidate).optLong("at"); if (at < oldestAt) { oldest = candidate; oldestAt = at; } }
            if (oldest != null) cache.edit().remove(oldest).apply();
        }
        cache.edit().putString(key, entry.toString()).apply();
    }
    private JSONObject fetch(String path) throws Exception {
        URL url = new URL("https://api.themeparks.wiki/v1/" + path);
        HttpURLConnection connection = (HttpURLConnection) url.openConnection();
        connection.setConnectTimeout(10000); connection.setReadTimeout(12000); connection.setInstanceFollowRedirects(false);
        connection.setRequestProperty("Accept", "application/json");
        try {
            if (connection.getResponseCode() != 200) throw new IOException("Park service HTTP " + connection.getResponseCode());
            try (InputStream stream = connection.getInputStream(); ByteArrayOutputStream bytes = new ByteArrayOutputStream()) {
                byte[] buffer = new byte[8192]; int n;
                while ((n = stream.read(buffer)) != -1) { bytes.write(buffer, 0, n); if (bytes.size() > 3_000_000) throw new IOException("Park response too large"); }
                return new JSONObject(bytes.toString("UTF-8"));
            }
        } finally { connection.disconnect(); }
    }
    private static String readStream(InputStream in) throws IOException { ByteArrayOutputStream out = new ByteArrayOutputStream(); byte[] buffer = new byte[8192]; int n; while ((n=in.read(buffer))!=-1) out.write(buffer,0,n); return out.toString("UTF-8"); }
    private JSONArray catalog() throws Exception {
        JSONObject old = read("catalog");
        if (System.currentTimeMillis() - old.optLong("at") < 86400000 && old.has("value")) return old.getJSONArray("value");
        try {
            JSONArray destinations = fetch("destinations").getJSONArray("destinations"), parks = new JSONArray();
            for (int i = 0; i < destinations.length(); i++) {
                JSONObject d = destinations.getJSONObject(i); JSONArray list = d.optJSONArray("parks");
                if (list != null) for (int j = 0; j < list.length(); j++) {
                    JSONObject p = list.getJSONObject(j);
                    parks.put(new JSONObject().put("id", p.getString("id")).put("name", p.getString("name")).put("destination", d.optString("name")).put("symbol", "✦"));
                }
            }
            store("catalog", new JSONObject().put("at", System.currentTimeMillis()).put("value", parks)); return parks;
        } catch (Exception e) {
            if (old.has("value")) return old.getJSONArray("value");
            // Bundled known parks keep first launch useful without a connection.
            try (InputStream in = context.getAssets().open("android-catalog.json")) { return new JSONArray(readStream(in)); }
        }
    }
    private JSONObject feed(String id, String kind) throws Exception {
        String key = id + "/" + kind; JSONObject old = read(key);
        if (System.currentTimeMillis() - old.optLong("at") < 60000 && old.has("value")) return old;
        try {
            JSONObject raw = fetch("entity/" + key);
            JSONArray value = kind.equals("live") ? ParkNormalizer.live(raw) : ParkNormalizer.schedule(raw);
            JSONObject result = new JSONObject().put("at", System.currentTimeMillis()).put("value", value).put("error", JSONObject.NULL);
            store(key, result); return result;
        } catch (Exception e) { return new JSONObject().put("at", old.has("at") ? old.get("at") : JSONObject.NULL).put("value", old.optJSONArray("value") == null ? new JSONArray() : old.getJSONArray("value")).put("error", "Park feed unavailable"); }
    }
    private JSONObject park(JSONObject original) throws Exception {
        JSONObject p = new JSONObject(original.toString()); String id = p.getString("id");
        JSONObject meta = read("zone/" + id);
        if (!meta.has("value")) try {
            String zone = fetch("entity/" + id).getString("timezone"); ZoneId.of(zone);
            meta = new JSONObject().put("at", System.currentTimeMillis()).put("value", zone); store("zone/" + id, meta);
        } catch (Exception e) { p.put("timezoneUnavailable", true); }
        p.put("timezone", meta.optString("value", p.optString("timezone", "UTC")));
        JSONObject live = feed(id, "live"), schedule = feed(id, "schedule");
        return p.put("live", live.get("value")).put("liveAt", live.get("at")).put("liveError", live.opt("error"))
            .put("schedule", schedule.get("value")).put("scheduleAt", schedule.get("at")).put("scheduleError", schedule.opt("error"));
    }
    WebResourceResponse handle(Uri uri) {
        try {
            JSONArray directory = catalog(); JSONObject result = new JSONObject();
            if (uri.getPath().equals("/api/catalog")) result.put("parks", directory);
            else if (uri.getPath().equals("/api/parks")) {
                String raw = uri.getQueryParameter("ids"); if (raw == null) throw new IllegalArgumentException("Missing park IDs");
                String[] ids = raw.split(",", -1); ParkNormalizer.validateIds(ids);
                ArrayList<Future<JSONObject>> futures = new ArrayList<>();
                for (String id : ids) {
                    JSONObject match = null;
                    for (int i = 0; i < directory.length(); i++) if (directory.getJSONObject(i).getString("id").equals(id)) { match = directory.getJSONObject(i); break; }
                    if (match == null) throw new IllegalArgumentException("Unknown park");
                    final JSONObject selected = match; futures.add(workers.submit(() -> park(selected)));
                }
                JSONArray parks = new JSONArray();
                try { for (Future<JSONObject> pending : futures) parks.put(pending.get(38, TimeUnit.SECONDS)); }
                finally { for (Future<?> pending : futures) if (!pending.isDone()) pending.cancel(true); }
                result.put("parks", parks).put("fetchedAt", java.time.Instant.now().toString());
            } else return response(404, "Not Found", "{}");
            return response(200, "OK", result.toString());
        } catch (IllegalArgumentException e) { return response(400, "Bad Request", "{\"error\":\"Invalid park selection\"}"); }
        catch (Exception e) { return response(503, "Unavailable", "{\"error\":\"Park service unavailable\"}"); }
    }
    private static WebResourceResponse response(int status, String reason, String json) {
        return new WebResourceResponse("application/json", "UTF-8", status, reason, Map.of("Cache-Control", "no-store"), new ByteArrayInputStream(json.getBytes(StandardCharsets.UTF_8)));
    }
}
