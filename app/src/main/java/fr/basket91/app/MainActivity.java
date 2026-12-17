package fr.basket91.app;

import android.annotation.SuppressLint;
import android.app.Activity;
import android.content.Intent;
import android.net.Uri;
import android.os.Bundle;
import android.webkit.JavascriptInterface;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import org.json.JSONObject;

import java.io.ByteArrayOutputStream;
import java.io.InputStream;
import java.io.OutputStream;
import java.net.HttpURLConnection;
import java.net.URL;
import java.nio.charset.StandardCharsets;
import java.util.Iterator;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;

public class MainActivity extends Activity {

    private WebView webView;
    private final ExecutorService pool = Executors.newFixedThreadPool(4);

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle savedInstanceState) {
        super.onCreate(savedInstanceState);
        AiaTrustManager.init(getApplicationContext());
        NotifJob.createChannels(this);
        NotifJob.schedule(getApplicationContext());
        webView = new WebView(this);
        setContentView(webView);
        registerBack();
        webView.setOnApplyWindowInsetsListener((v, ins) -> { sendSafeInsets(ins); return v.onApplyWindowInsets(ins); });
        pleinEcran();
        applyMaxRefreshRate();

        WebSettings s = webView.getSettings();
        s.setJavaScriptEnabled(true);
        // taille du texte : suit le réglage « Taille de police » du téléphone (limitée pour garder la mise en page)
        s.setTextZoom(Math.round(Math.max(0.85f, Math.min(1.4f, getResources().getConfiguration().fontScale)) * 100));
        s.setAllowFileAccess(true);
        s.setAllowContentAccess(false);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setLoadsImagesAutomatically(true);
        s.setMixedContentMode(WebSettings.MIXED_CONTENT_COMPATIBILITY_MODE);
        s.setCacheMode(WebSettings.LOAD_DEFAULT);
        // Respecte la taille de texte choisie dans les réglages Android (bornée pour garder la mise en page lisible)
        float scale = getResources().getConfiguration().fontScale;
        s.setTextZoom(Math.max(85, Math.min(130, Math.round(scale * 100))));

        webView.setWebChromeClient(new WebChromeClient());
        webView.setWebViewClient(new WebViewClient() {
            @Override
            public boolean shouldOverrideUrlLoading(WebView view, WebResourceRequest request) {
                Uri uri = request.getUrl();
                String scheme = uri.getScheme();
                if ("file".equals(scheme)) return false;
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, uri));
                } catch (Exception ignored) { }
                return true;
            }
        });
        webView.addJavascriptInterface(new Bridge(), "AndroidBridge");
        webView.loadUrl("file:///android_asset/index.html");
    }

    @Override
    public void onRequestPermissionsResult(int requestCode, String[] permissions, int[] grantResults) {
        super.onRequestPermissionsResult(requestCode, permissions, grantResults);
        if (requestCode == 42) {
            boolean ok = grantResults.length > 0 && grantResults[0] == android.content.pm.PackageManager.PERMISSION_GRANTED;
            webView.evaluateJavascript("window.onNotifPerm && window.onNotifPerm(" + ok + ")", null);
        }
    }

    /** Demande la fréquence d'affichage la plus élevée de l'écran (ex. 120 Hz), à résolution identique. */
    @SuppressWarnings("deprecation")
    private void applyMaxRefreshRate() {
        try {
            android.view.Display d = android.os.Build.VERSION.SDK_INT >= 30 ? getDisplay() : getWindowManager().getDefaultDisplay();
            if (d == null) return;
            android.view.Display.Mode cur = d.getMode(), best = cur;
            for (android.view.Display.Mode m : d.getSupportedModes()) {
                if (m.getPhysicalWidth() == cur.getPhysicalWidth() && m.getPhysicalHeight() == cur.getPhysicalHeight()
                        && m.getRefreshRate() > best.getRefreshRate()) best = m;
            }
            android.view.WindowManager.LayoutParams lp = getWindow().getAttributes();
            lp.preferredDisplayModeId = best.getModeId();
            lp.preferredRefreshRate = best.getRefreshRate();
            getWindow().setAttributes(lp);
        } catch (Exception ignored) { }
    }

    @SuppressWarnings("deprecation")
    private float currentHz() {
        try {
            android.view.Display d = android.os.Build.VERSION.SDK_INT >= 30 ? getDisplay() : getWindowManager().getDefaultDisplay();
            return d == null ? 0 : d.getRefreshRate();
        } catch (Exception e) { return 0; }
    }

    @SuppressWarnings("deprecation")
    private float maxHz() {
        try {
            android.view.Display d = android.os.Build.VERSION.SDK_INT >= 30 ? getDisplay() : getWindowManager().getDefaultDisplay();
            float mx = 0;
            for (android.view.Display.Mode m : d.getSupportedModes()) mx = Math.max(mx, m.getRefreshRate());
            return mx;
        } catch (Exception e) { return 0; }
    }

    @Override
    protected void onResume() {
        super.onResume();
        applyMaxRefreshRate();
        pleinEcran();
    }

    private boolean systemDark() {
        int m = getResources().getConfiguration().uiMode & android.content.res.Configuration.UI_MODE_NIGHT_MASK;
        return m == android.content.res.Configuration.UI_MODE_NIGHT_YES;
    }

    @SuppressWarnings("deprecation")
    private void applyBars(boolean light) {
        int color = light ? 0xFFF2F5FA : 0xFF0F1B2D;
        getWindow().setStatusBarColor(color);
        getWindow().setNavigationBarColor(color);
        webView.setBackgroundColor(color);
        if (android.os.Build.VERSION.SDK_INT >= 30) {
            android.view.WindowInsetsController c = getWindow().getInsetsController();
            if (c != null) {
                int ap = android.view.WindowInsetsController.APPEARANCE_LIGHT_STATUS_BARS | android.view.WindowInsetsController.APPEARANCE_LIGHT_NAVIGATION_BARS;
                c.setSystemBarsAppearance(light ? ap : 0, ap);
            }
        } else {
            android.view.View d = getWindow().getDecorView();
            int f = d.getSystemUiVisibility();
            int lightFlags = android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | android.view.View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR;
            d.setSystemUiVisibility(light ? (f | lightFlags) : (f & ~lightFlags));
        }
    }

    @Override
    public void onConfigurationChanged(android.content.res.Configuration newConfig) {
        super.onConfigurationChanged(newConfig);
        pleinEcran();   // rotation portrait <-> paysage
        if (webView != null) webView.evaluateJavascript("window.onSystemTheme && window.onSystemTheme(" + systemDark() + ")", null);
    }

    /** Retour : la page gère d'abord (fermer une fiche, revenir à l'accueil), sinon on quitte. */
    private void handleBack() {
        webView.evaluateJavascript("window.onAndroidBack ? window.onAndroidBack() : false", value -> {
            if (!"true".equals(value)) finish();
        });
    }

    private void registerBack() {
        // Android 13+ (obligatoire avec le « retour prédictif » d'Android 16)
        if (android.os.Build.VERSION.SDK_INT >= 33) {
            getOnBackInvokedDispatcher().registerOnBackInvokedCallback(
                    android.window.OnBackInvokedDispatcher.PRIORITY_DEFAULT, this::handleBack);
        }
    }

    @SuppressWarnings("deprecation")
    @Override
    public void onBackPressed() {
        handleBack();   // Android 12 et moins
    }

    @Override
    protected void onDestroy() {
        pool.shutdownNow();
        super.onDestroy();
    }

    /** Requêtes HTTP faites côté natif : pas de restriction CORS. */
    private class Bridge {
        @JavascriptInterface
        public void request(final String id, final String method, final String url,
                            final String headersJson, final String body) {
            pool.submit(() -> {
                int status = 0;
                String text;
                HttpURLConnection c = null;
                try {
                    c = (HttpURLConnection) new URL(url).openConnection();
                    if (c instanceof javax.net.ssl.HttpsURLConnection) {
                        ((javax.net.ssl.HttpsURLConnection) c).setSSLSocketFactory(AiaTrustManager.socketFactory());
                    }
                    c.setRequestMethod(method);
                    c.setConnectTimeout(15000);
                    c.setReadTimeout(30000);
                    c.setRequestProperty("User-Agent", "okhttp/4.12.0");
                    c.setRequestProperty("Accept", "application/json");
                    if (headersJson != null && !headersJson.isEmpty()) {
                        JSONObject h = new JSONObject(headersJson);
                        Iterator<String> keys = h.keys();
                        while (keys.hasNext()) {
                            String k = keys.next();
                            c.setRequestProperty(k, h.getString(k));
                        }
                    }
                    if (body != null && !body.isEmpty()) {
                        c.setDoOutput(true);
                        byte[] b = body.getBytes(StandardCharsets.UTF_8);
                        try (OutputStream os = c.getOutputStream()) { os.write(b); }
                    }
                    status = c.getResponseCode();
                    InputStream is = status >= 400 ? c.getErrorStream() : c.getInputStream();
                    text = is == null ? "" : readAll(is);
                } catch (Exception e) {
                    text = "Erreur réseau : " + e.getMessage();
                } finally {
                    if (c != null) c.disconnect();
                }
                final String js = "window.__nativeCb(" + JSONObject.quote(id) + "," + status + ","
                        + JSONObject.quote(text) + ")";
                webView.post(() -> webView.evaluateJavascript(js, null));
            });
        }

        @JavascriptInterface
        public void setNotifConfig(String json) {
            getSharedPreferences(NotifJob.PREFS, MODE_PRIVATE).edit().putString("config", json).apply();
            NotifJob.schedule(getApplicationContext());
        }

        @JavascriptInterface
        public boolean notifAllowed() {
            if (android.os.Build.VERSION.SDK_INT < 33) return true;
            return checkSelfPermission(android.Manifest.permission.POST_NOTIFICATIONS) == android.content.pm.PackageManager.PERMISSION_GRANTED;
        }

        @JavascriptInterface
        public void askNotifPermission() {
            runOnUiThread(() -> {
                if (android.os.Build.VERSION.SDK_INT >= 33 && !notifAllowed()) {
                    requestPermissions(new String[]{android.Manifest.permission.POST_NOTIFICATIONS}, 42);
                } else {
                    webView.evaluateJavascript("window.onNotifPerm && window.onNotifPerm(true)", null);
                }
            });
        }

        @JavascriptInterface
        public void testNotif() {
            NotifJob.notify(getApplicationContext(), 777, NotifJob.CHANNEL_RESULT, "🏀 Notifications activées",
                    "Tu seras prévenu des matchs et résultats de tes équipes favorites.");
        }

        @JavascriptInterface
        public void checkNow() {
            pool.submit(() -> { try { NotifJob.check(getApplicationContext()); } catch (Exception ignored) { } });
        }

        /** Ouvre l'agenda du téléphone avec le match pré-rempli (aucune autorisation nécessaire). */
        @JavascriptInterface
        public void addToCalendar(String title, double beginMs, double endMs, String location, String desc) {
            runOnUiThread(() -> {
                try {
                    Intent i = new Intent(Intent.ACTION_INSERT)
                            .setData(android.provider.CalendarContract.Events.CONTENT_URI)
                            .putExtra(android.provider.CalendarContract.EXTRA_EVENT_BEGIN_TIME, (long) beginMs)
                            .putExtra(android.provider.CalendarContract.EXTRA_EVENT_END_TIME, (long) endMs)
                            .putExtra(android.provider.CalendarContract.Events.TITLE, title)
                            .putExtra(android.provider.CalendarContract.Events.EVENT_LOCATION, location)
                            .putExtra(android.provider.CalendarContract.Events.DESCRIPTION, desc);
                    startActivity(i);
                } catch (Exception e) {
                    webView.evaluateJavascript("window.toast && toast('Aucune application d\u2019agenda trouvée')", null);
                }
            });
        }

        /** Menu de partage Android (WhatsApp, SMS, Messenger…). */
        @JavascriptInterface
        public void share(String text) {
            runOnUiThread(() -> {
                Intent i = new Intent(Intent.ACTION_SEND).setType("text/plain").putExtra(Intent.EXTRA_TEXT, text);
                startActivity(Intent.createChooser(i, "Partager"));
            });
        }

        /** Données du widget d'écran d'accueil (prochain match / dernier résultat). */
        @JavascriptInterface
        public void setWidgetData(String json) {
            MatchWidget.save(getApplicationContext(), json);
            NotifJob.schedule(getApplicationContext());
        }

        @JavascriptInterface
        public boolean isFullscreen() { return fullscreenOn(); }

        @JavascriptInterface
        public void setFullscreen(final boolean on) {
            getSharedPreferences("ui", MODE_PRIVATE).edit().putBoolean("fullscreen", on).apply();
            runOnUiThread(() -> pleinEcran());
        }

        @JavascriptInterface
        public String displayHz() {
            return Math.round(currentHz()) + "|" + Math.round(maxHz());
        }

        @JavascriptInterface
        public String appVersion() {
            try { return getPackageManager().getPackageInfo(getPackageName(), 0).versionName; }
            catch (Exception e) { return ""; }
        }

        @JavascriptInterface
        public void clearData() {
            getSharedPreferences(NotifJob.PREFS, MODE_PRIVATE).edit().clear().apply();
            android.app.job.JobScheduler js = (android.app.job.JobScheduler) getSystemService(JOB_SCHEDULER_SERVICE);
            if (js != null) js.cancel(NotifJob.JOB_ID);
            runOnUiThread(() -> {
                android.webkit.WebStorage.getInstance().deleteAllData();
                android.webkit.CookieManager.getInstance().removeAllCookies(null);
                webView.clearCache(true);
                webView.clearHistory();
            });
        }

        @JavascriptInterface
        public boolean isSystemDark() {
            return systemDark();
        }

        @JavascriptInterface
        public void setLightBars(final boolean light) {
            runOnUiThread(() -> applyBars(light));
        }

        @JavascriptInterface
        public void openUrl(String url) {
            runOnUiThread(() -> {
                try {
                    startActivity(new Intent(Intent.ACTION_VIEW, Uri.parse(url)));
                } catch (Exception ignored) { }
            });
        }
    }

    private static String readAll(InputStream is) throws Exception {
        ByteArrayOutputStream bos = new ByteArrayOutputStream();
        byte[] buf = new byte[16384];
        int n;
        while ((n = is.read(buf)) > 0) bos.write(buf, 0, n);
        is.close();
        return bos.toString("UTF-8");
    }

    // Plein écran immersif (portrait et paysage) : barres masquées, contenu jusque sous l'encoche.
    // Glisser depuis le bord affiche les barres un instant.
    private boolean fullscreenOn() {
        return getSharedPreferences("ui", MODE_PRIVATE).getBoolean("fullscreen", true);
    }

    @SuppressWarnings("deprecation")
    private void pleinEcran() {
        android.view.Window w = getWindow();
        boolean on = fullscreenOn();
        if (android.os.Build.VERSION.SDK_INT >= 28) {
            android.view.WindowManager.LayoutParams lp = w.getAttributes();
            lp.layoutInDisplayCutoutMode = !on ? android.view.WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_DEFAULT
                    : (android.os.Build.VERSION.SDK_INT >= 30 ? android.view.WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_ALWAYS
                                                              : android.view.WindowManager.LayoutParams.LAYOUT_IN_DISPLAY_CUTOUT_MODE_SHORT_EDGES);
            w.setAttributes(lp);
        }
        if (android.os.Build.VERSION.SDK_INT >= 30) {
            w.setDecorFitsSystemWindows(false);   // bord-à-bord partout : la page gère les marges (Android 15+ l'impose)
            android.view.WindowInsetsController c = w.getInsetsController();
            if (c != null) {
                int bars = android.view.WindowInsets.Type.statusBars() | android.view.WindowInsets.Type.navigationBars();
                if (on) {
                    c.hide(bars);
                    c.setSystemBarsBehavior(android.view.WindowInsetsController.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE);
                } else c.show(bars);
            }
        } else {
            android.view.View d = w.getDecorView();
            int keep = d.getSystemUiVisibility() & (android.view.View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | android.view.View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR);
            int f = on ? (android.view.View.SYSTEM_UI_FLAG_FULLSCREEN | android.view.View.SYSTEM_UI_FLAG_HIDE_NAVIGATION
                    | android.view.View.SYSTEM_UI_FLAG_IMMERSIVE_STICKY | android.view.View.SYSTEM_UI_FLAG_LAYOUT_STABLE
                    | android.view.View.SYSTEM_UI_FLAG_LAYOUT_FULLSCREEN | android.view.View.SYSTEM_UI_FLAG_LAYOUT_HIDE_NAVIGATION) : 0;
            d.setSystemUiVisibility(f | keep);
        }
        if (webView != null) webView.requestApplyInsets();
    }

    /** Transmet à la page les marges de l'encoche (en px CSS), pour que rien ne soit caché dessous. */
    private void sendSafeInsets(android.view.WindowInsets ins) {
        if (webView == null || ins == null) return;
        int t = 0, l = 0, r = 0, b = 0;
        if (android.os.Build.VERSION.SDK_INT >= 30) {
            // plein écran : seulement l'encoche ; barres visibles : encoche + barres système (bord-à-bord d'Android 15+)
            int types = android.view.WindowInsets.Type.displayCutout() | (fullscreenOn() ? 0 : android.view.WindowInsets.Type.systemBars());
            android.graphics.Insets i = ins.getInsets(types);
            t = i.top; l = i.left; r = i.right; b = i.bottom;
        } else if (fullscreenOn() && android.os.Build.VERSION.SDK_INT >= 28) {
            android.view.DisplayCutout c = ins.getDisplayCutout();
            if (c != null) { t = c.getSafeInsetTop(); l = c.getSafeInsetLeft(); r = c.getSafeInsetRight(); b = c.getSafeInsetBottom(); }
        }
        float dp = getResources().getDisplayMetrics().density;
        final String js = "(function(s){s.setProperty('--sat','" + Math.round(t / dp) + "px');s.setProperty('--sal','" + Math.round(l / dp)
                + "px');s.setProperty('--sar','" + Math.round(r / dp) + "px');s.setProperty('--sab','" + Math.round(b / dp) + "px');})(document.documentElement.style)";
        webView.post(() -> webView.evaluateJavascript(js, null));
    }

    @Override
    public void onWindowFocusChanged(boolean hasFocus) {
        super.onWindowFocusChanged(hasFocus);
        if (hasFocus) pleinEcran();
    }
}
