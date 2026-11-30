package com.tikicow.resorttv;

import android.app.*;
import android.content.*;
import android.graphics.Color;
import android.media.*;
import android.net.Uri;
import android.os.*;
import android.view.*;
import android.webkit.*;
import android.widget.*;
import androidx.webkit.WebViewAssetLoader;
import androidx.media3.common.*;
import androidx.media3.exoplayer.ExoPlayer;
import androidx.media3.ui.PlayerView;
import java.io.*;
import java.nio.charset.StandardCharsets;
import org.json.JSONObject;

/** Packaged, origin-restricted UI plus native HLS player; no runtime computer/server. */
@androidx.annotation.OptIn(markerClass = androidx.media3.common.util.UnstableApi.class)
public final class MainActivity extends Activity {
    private static final String HOST = "appassets.androidplatform.net";
    private static final String HOME = "https://" + HOST + "/index.html";
    private WebView web;
    private FrameLayout root, playerLayer;
    private ExoPlayer player;
    private ParkRepository parks;
    private ValueCallback<Uri[]> fileResult;
    private String exportPayload;
    private boolean playerWasPlaying, foreground;
    private AudioManager audioManager;
    private AudioFocusRequest focusRequest;

    @Override public void onCreate(Bundle state) {
        super.onCreate(state);
        getWindow().setFlags(WindowManager.LayoutParams.FLAG_FULLSCREEN, WindowManager.LayoutParams.FLAG_FULLSCREEN);
        getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
        root = new FrameLayout(this); setContentView(root);
        audioManager = (AudioManager) getSystemService(AUDIO_SERVICE);
        focusRequest = new AudioFocusRequest.Builder(AudioManager.AUDIOFOCUS_GAIN)
            .setAudioAttributes(new android.media.AudioAttributes.Builder().setUsage(android.media.AudioAttributes.USAGE_MEDIA).build())
            .setOnAudioFocusChangeListener(change -> {
                if (change < 0) { js("window.resortTV?.suspend()"); if (player != null) player.pause(); }
                else if (change == AudioManager.AUDIOFOCUS_GAIN && foreground && player == null) js("window.resortTV?.resume()");
            }).build();
        parks = new ParkRepository(getApplicationContext());
        web = new WebView(this); root.addView(web, new FrameLayout.LayoutParams(-1, -1));
        web.setBackgroundColor(Color.rgb(16,43,80));
        WebSettings settings = web.getSettings();
        settings.setJavaScriptEnabled(true); settings.setDomStorageEnabled(true);
        settings.setAllowFileAccess(false); settings.setAllowContentAccess(true);
        settings.setMixedContentMode(WebSettings.MIXED_CONTENT_NEVER_ALLOW);
        settings.setMediaPlaybackRequiresUserGesture(false);
        settings.setJavaScriptCanOpenWindowsAutomatically(false); settings.setSupportMultipleWindows(false);
        if (BuildConfig.DEBUG) WebView.setWebContentsDebuggingEnabled(true);
        web.addJavascriptInterface(new Host(), "AndroidHost");
        WebViewAssetLoader loader = new WebViewAssetLoader.Builder().addPathHandler("/", new WebViewAssetLoader.AssetsPathHandler(this)).build();
        web.setWebViewClient(new WebViewClient() {
            @Override public WebResourceResponse shouldInterceptRequest(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (HOST.equals(uri.getHost()) && "https".equals(uri.getScheme())) {
                    if (uri.getPath().startsWith("/api/")) return parks.handle(uri);
                    WebResourceResponse response = loader.shouldInterceptRequest(uri);
                    if (response != null) response.setResponseHeaders(java.util.Map.of(
                        "Content-Security-Policy", "default-src 'self'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' https: data:; media-src 'self' https: blob:; connect-src 'self' https:; frame-src 'none'; object-src 'none'; base-uri 'none'",
                        "X-Content-Type-Options", "nosniff"));
                    return response;
                }
                return null;
            }
            @Override public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                if (request.isForMainFrame() && HOME.equals(uri.toString())) return false;
                if (request.isForMainFrame() && "https".equals(uri.getScheme())) runOnUiThread(() -> showLink(uri));
                return true;
            }
            @Override public void onPageFinished(WebView view, String url) {
                if (HOME.equals(url)) { js("document.documentElement.classList.add('android-tv')"); web.requestFocus(); }
            }
            @Override public boolean onRenderProcessGone(WebView view, RenderProcessGoneDetail detail) {
                root.removeView(view); view.destroy(); web = null;
                new AlertDialog.Builder(MainActivity.this).setTitle("Restart Resort TV")
                    .setMessage("The display stopped. Your saved settings are retained.")
                    .setPositiveButton("Restart", (d,w) -> recreate()).setNegativeButton("Exit", (d,w) -> finish()).show(); return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override public boolean onShowFileChooser(WebView view, ValueCallback<Uri[]> callback, FileChooserParams params) {
                if (fileResult != null) fileResult.onReceiveValue(null);
                fileResult = callback;
                Intent choose = new Intent(Intent.ACTION_OPEN_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE);
                String accepts = String.join(",", params.getAcceptTypes()); choose.setType(accepts.contains("image") ? "image/*" : "application/json");
                try { startActivityForResult(choose, 10); }
                catch (ActivityNotFoundException e) { fileResult.onReceiveValue(null); fileResult = null; toast("No file picker is installed. Use image URLs in settings."); }
                return true;
            }
            @Override public boolean onConsoleMessage(ConsoleMessage message) {
                if (BuildConfig.DEBUG) android.util.Log.d("ResortTV", message.message()); return true;
            }
        });
        android.content.pm.PackageInfo provider = WebView.getCurrentWebViewPackage();
        int major = 0; try { major = Integer.parseInt(provider.versionName.split("\\.")[0]); } catch (Exception ignored) {}
        if (major < 111) new AlertDialog.Builder(this).setTitle("Update Android System WebView")
            .setMessage("Resort TV needs Android System WebView 111 or newer. Update your TV's system components, then reopen Resort TV.")
            .setPositiveButton("Exit", (d,w)->finish()).setCancelable(false).show();
        else web.loadUrl(HOME);
    }
    private void js(String code) { if (web != null) web.evaluateJavascript(code, null); }
    private void toast(String text) { Toast.makeText(this, text, Toast.LENGTH_LONG).show(); }
    private void showLink(Uri uri) {
        new AlertDialog.Builder(this).setTitle("Source / license").setMessage(uri.toString())
            .setPositiveButton("Open link", (d,w) -> { try { startActivity(new Intent(Intent.ACTION_VIEW, uri)); } catch (ActivityNotFoundException e) { toast("Open this address on your phone or computer."); } })
            .setNegativeButton("Back", null).show();
    }
    private final class Host {
        @JavascriptInterface public void playChannel() { runOnUiThread(() -> openPlayer()); }
        @JavascriptInterface public void exitApp() { runOnUiThread(() -> finish()); }
        @JavascriptInterface public void musicFocus(boolean wanted) { runOnUiThread(() -> {
            if (wanted && foreground && player == null) {
                int result = audioManager.requestAudioFocus(focusRequest);
                if (result != AudioManager.AUDIOFOCUS_REQUEST_GRANTED) js("window.resortTV?.suspend()");
            } else if (!wanted && player == null) audioManager.abandonAudioFocusRequest(focusRequest);
        }); }
        @JavascriptInterface public void exportTheme(String json) { if (json == null || json.length() > 3_500_000) return; runOnUiThread(() -> {
            try { new JSONObject(json); } catch (Exception e) { toast("Invalid theme"); return; }
            exportPayload = json;
            Intent save = new Intent(Intent.ACTION_CREATE_DOCUMENT).addCategory(Intent.CATEGORY_OPENABLE).setType("application/json").putExtra(Intent.EXTRA_TITLE, "resort-tv-theme.json");
            try { startActivityForResult(save, 11); } catch (ActivityNotFoundException e) { exportPayload = null; toast("No document provider is installed on this TV."); }
        }); }
    }
    private void openPlayer() {
        if (player != null || !foreground) return;
        audioManager.abandonAudioFocusRequest(focusRequest);
        playerLayer = new FrameLayout(this); playerLayer.setBackgroundColor(Color.BLACK); root.addView(playerLayer, new FrameLayout.LayoutParams(-1,-1));
        PlayerView view = new PlayerView(this); playerLayer.addView(view, new FrameLayout.LayoutParams(-1,-1));
        view.setShowSubtitleButton(true); view.setShowNextButton(false); view.setShowPreviousButton(false); view.setControllerShowTimeoutMs(5000);
        player = new ExoPlayer.Builder(this).build();
        player.setAudioAttributes(new androidx.media3.common.AudioAttributes.Builder().setUsage(C.USAGE_MEDIA).setContentType(C.AUDIO_CONTENT_TYPE_MOVIE).build(), true);
        view.setPlayer(player);
        Button back = new Button(this); back.setText("← Back to resort"); back.setContentDescription("Back to resort channel");
        FrameLayout.LayoutParams bp = new FrameLayout.LayoutParams(-2, dp(52), Gravity.TOP | Gravity.START); bp.setMargins(dp(24),dp(24),0,0); playerLayer.addView(back,bp); back.setOnClickListener(v -> closePlayer());
        player.addListener(new Player.Listener() {
            @Override public void onPlayerError(PlaybackException error) {
                if (isFinishing()) return;
                new AlertDialog.Builder(MainActivity.this).setTitle("Channel 4 unavailable").setMessage("Check your connection and try again.")
                    .setPositiveButton("Retry",(d,w)->{ if(player!=null){player.prepare();player.play();}})
                    .setNegativeButton("Back to resort",(d,w)->closePlayer()).show();
            }
        });
        player.setMediaItem(MediaItem.fromUri("https://www.tikicow.com/live/program/index.m3u8")); player.prepare(); player.play(); back.requestFocus();
    }
    private int dp(int value) { return Math.round(value * getResources().getDisplayMetrics().density); }
    private void closePlayer() {
        if (player == null) return;
        player.release(); player = null; root.removeView(playerLayer); playerLayer = null;
        web.requestFocus(); js("window.resortTV?.channelClosed()");
    }
    @Override public void onBackPressed() {
        if (player != null) { closePlayer(); return; }
        web.evaluateJavascript("window.resortTV ? window.resortTV.back() : false", handled -> { if (!"true".equals(handled)) finish(); });
    }
    @Override public boolean dispatchKeyEvent(KeyEvent event) {
        if (player != null) return super.dispatchKeyEvent(event);
        String key = switch(event.getKeyCode()) {
            case KeyEvent.KEYCODE_DPAD_UP -> "ArrowUp"; case KeyEvent.KEYCODE_DPAD_DOWN -> "ArrowDown";
            case KeyEvent.KEYCODE_DPAD_LEFT -> "ArrowLeft"; case KeyEvent.KEYCODE_DPAD_RIGHT -> "ArrowRight";
            case KeyEvent.KEYCODE_DPAD_CENTER -> "Enter";
            case KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE -> "MediaPlayPause";
            case KeyEvent.KEYCODE_MEDIA_PLAY -> "MediaPlay"; case KeyEvent.KEYCODE_MEDIA_PAUSE -> "MediaPause";
            default -> null;
        };
        if (key == null || web == null) return super.dispatchKeyEvent(event);
        if (event.getAction() == KeyEvent.ACTION_DOWN) {
            KeyEvent nativeEvent = new KeyEvent(event);
            web.evaluateJavascript("window.resortTV ? window.resortTV.key(" + JSONObject.quote(key) + ") : false", handled -> {
                if (!"true".equals(handled)) { web.dispatchKeyEvent(nativeEvent); web.dispatchKeyEvent(KeyEvent.changeAction(nativeEvent, KeyEvent.ACTION_UP)); }
            });
        }
        return true;
    }
    @Override protected void onResume() {
        super.onResume(); foreground = true;
        if (web != null) { web.onResume(); js("window.resortTV?.resume()"); }
        if (player != null && playerWasPlaying) player.play();
    }
    @Override protected void onPause() {
        foreground = false;
        if (web != null) { js("window.resortTV?.suspend()"); web.onPause(); }
        if (player != null) { playerWasPlaying = player.isPlaying(); player.pause(); }
        audioManager.abandonAudioFocusRequest(focusRequest); super.onPause();
    }
    @Override protected void onDestroy() {
        if (player != null) { player.release(); player = null; }
        if (web != null) { root.removeView(web); web.removeJavascriptInterface("AndroidHost"); web.destroy(); web = null; }
        if (parks != null) parks.close(); super.onDestroy();
    }
    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request,result,data);
        if (request == 10 && fileResult != null) { fileResult.onReceiveValue(result == RESULT_OK && data != null ? new Uri[]{data.getData()} : null); fileResult = null; }
        if (request == 11) {
            if (result == RESULT_OK && data != null && exportPayload != null) {
                try (OutputStream out = getContentResolver().openOutputStream(data.getData())) { out.write(exportPayload.getBytes(StandardCharsets.UTF_8)); toast("Theme exported"); }
                catch (Exception e) { toast("Could not export theme"); }
            }
            exportPayload = null;
        }
    }
}
