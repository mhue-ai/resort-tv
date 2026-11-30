package com.tikicow.resorttv;
import org.junit.Test;
import static org.junit.Assert.*;
import org.json.*;
public class ParkNormalizerTest {
 @Test public void unknownWaitIsNotZero() throws Exception {
  JSONArray rows=ParkNormalizer.live(new JSONObject("{\"liveData\":[{\"entityType\":\"ATTRACTION\"},{\"entityType\":\"ATTRACTION\",\"queue\":{\"STANDBY\":{\"waitTime\":0}}},{\"entityType\":\"RESTAURANT\"}]}"));
  assertEquals(2,rows.length()); assertTrue(rows.getJSONObject(0).isNull("wait")); assertEquals("UNKNOWN",rows.getJSONObject(0).getString("status")); assertEquals(0,rows.getJSONObject(1).getInt("wait"));
 }
 @Test(expected=JSONException.class) public void malformedFeedCannotBecomeFreshEmptyData() throws Exception { ParkNormalizer.live(new JSONObject()); }
 @Test(expected=IllegalArgumentException.class) public void rejectsDuplicateIds() { String id="75ea578a-adc8-4116-a54d-dccb60765ef9";ParkNormalizer.validateIds(new String[]{id,id}); }
 @Test public void schedulePreservesOffsets() throws Exception {
  JSONArray rows=ParkNormalizer.schedule(new JSONObject("{\"schedule\":[{\"date\":\"2026-11-29\",\"type\":\"OPERATING\",\"openingTime\":\"2026-11-29T09:00:00+09:00\"}]}"));
  assertEquals("2026-11-29T09:00:00+09:00",rows.getJSONObject(0).getString("open"));
 }
}
