package ir.diyareghadamgah.naghme;

import android.os.Bundle;
import android.view.KeyEvent;
import android.view.View;
import android.view.ViewParent;
import android.webkit.WebSettings;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
                

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        // فقط وقتی WebView فوکوس دارد، کلید را به آن بسپار؛ منوی بومی کانال و پلیر باید کلیدهای خود را دریافت کنند.
        try {
            WebView webView = getBridge() != null ? getBridge().getWebView() : null;
            View focused = getCurrentFocus();
            if (webView != null && (focused == null || isInsideWebView(webView, focused))) {
                if (webView.dispatchKeyEvent(event)) {
                    return true;
                }
            }
        } catch (Exception e) {
            android.util.Log.e("NaghmeMain", "onKeyDown to WebView failed", e);
        }
        return super.onKeyDown(keyCode, event);
    }

    @Override
    public void onBackPressed() {
        try {
            WebView webView = getBridge() != null ? getBridge().getWebView() : null;
            if (webView != null) {
                webView.evaluateJavascript("(function(){try{var R=window.NaghmeRemote,M=window.NaghmeMode;var handled=R&&typeof R.goBack==='function'&&R.goBack();if(!handled&&M&&M.current&&M.current!=='home'&&typeof M.home==='function'){M.home();return;}if(!handled&&(!M||!M.current||M.current==='home')&&window.confirm('از برنامهٔ نغمه خارج می‌شوید؟')){try{if(window.NaghmeExit){window.NaghmeExit.exitApp();return}}catch(e){}var A=window.Capacitor&&window.Capacitor.Plugins&&window.Capacitor.Plugins.App;if(A&&A.exitApp)A.exitApp();}}catch(e){console.error('Back navigation failed',e);}})()", null);
                return;
            }
        } catch (Exception e) {
            android.util.Log.e("NaghmeMain", "Back navigation dispatch failed", e);
        }
        super.onBackPressed();
    }

    @Override
    public void onCreate(Bundle savedInstanceState) {
        // مهم: ثبت پلاگین سفارشی باید «قبل از» super.onCreate باشد. Bridge داخل super.onCreate ساخته می‌شود
        // و پلاگینی که بعد از آن ثبت شود هرگز به Bridge نمی‌رسد (نتیجه: «plugin is not implemented» یا null در جاوااسکریپت).
        registerPlugin(NaghmeStoragePlugin.class);
        registerPlugin(NaghmeVideoPlayerPlugin.class);
        registerPlugin(NaghmeLibraryVideoPlayerPlugin.class);
        super.onCreate(savedInstanceState);
        // Allow HTTP (mixed content) in WebView — needed for IRIB radio (http://s1.cdn1.iranseda.ir:1935)
        try {
            WebView webView = getBridge().getWebView();
            if (webView != null) {
                WebSettings settings = webView.getSettings();
                settings.setMixedContentMode(WebSettings.MIXED_CONTENT_ALWAYS_ALLOW);
                settings.setAllowContentAccess(true);
                settings.setAllowFileAccess(true);
                settings.setMediaPlaybackRequiresUserGesture(false);
                settings.setJavaScriptEnabled(true);
                settings.setDomStorageEnabled(true);
                // فوکوس خودکار WebView برای دریافت رویدادهای ریموت
                webView.setFocusable(true);
                webView.setFocusableInTouchMode(true);
                webView.requestFocus();

            // JavaScript interface for reliable app exit (Capacitor App plugin workaround)
            webView.addJavascriptInterface(new Object() {
                @android.webkit.JavascriptInterface
                public void exitApp() {
                    runOnUiThread(new Runnable() {
                        @Override
                        public void run() {
                            finishAffinity();
                        }
                    });
                }
            }, "NaghmeExit");
            }
        } catch (Exception e) {
            android.util.Log.e("NaghmeMain", "Failed to enable mixed content", e);
        }

    }

    @Override
    public void onResume() {
        super.onResume();
        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().setFocusable(true);
            getBridge().getWebView().setFocusableInTouchMode(true);
            getBridge().getWebView().requestFocus();
        }
    }
    

    


    


    


    /* کلیدهای جهت‌نما و OK:
       ۱) اگر ویوی بومی (منوی کانال، پلیر تمام‌صفحه، صفحهٔ فام) فوکوس دارد، خودش کلید را می‌گیرد.
       ۲) وگرنه فوکوس به WebView داده می‌شود و کلید «واقعی» به آن می‌رسد.
       ۳) فقط اگر WebView کلید را نپذیرفت (WebViewهای خیلی قدیمی)، همان کلید با کدهای استاندارد DOM شبیه‌سازی می‌شود. */
    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        int code = event.getKeyCode();
        boolean dpad = code >= KeyEvent.KEYCODE_DPAD_UP && code <= KeyEvent.KEYCODE_DPAD_CENTER;
        if (!dpad || getBridge() == null || getBridge().getWebView() == null) {
            return super.dispatchKeyEvent(event);
        }
        final WebView wv = getBridge().getWebView();
        View focused = getCurrentFocus();
        if (focused != null && !isInsideWebView(wv, focused)) {
            return super.dispatchKeyEvent(event);
        }
        if (!wv.hasFocus()) {
            wv.setFocusable(true);
            wv.setFocusableInTouchMode(true);
            wv.requestFocus();
        }
        if (wv.dispatchKeyEvent(event)) {
            return true;
        }
        if (event.getAction() == KeyEvent.ACTION_DOWN && event.getRepeatCount() == 0) {
            injectDomKey(wv, code);
        }
        return true;
    }

    private static boolean isInsideWebView(View webView, View v) {
        View cur = v;
        while (cur != null) {
            if (cur == webView) return true;
            ViewParent p = cur.getParent();
            cur = (p instanceof View) ? (View) p : null;
        }
        return false;
    }

    private void injectDomKey(final WebView wv, int androidCode) {
        String key;
        int dom;
        switch (androidCode) {
            case KeyEvent.KEYCODE_DPAD_UP:    key = "ArrowUp";    dom = 38; break;
            case KeyEvent.KEYCODE_DPAD_DOWN:  key = "ArrowDown";  dom = 40; break;
            case KeyEvent.KEYCODE_DPAD_LEFT:  key = "ArrowLeft";  dom = 37; break;
            case KeyEvent.KEYCODE_DPAD_RIGHT: key = "ArrowRight"; dom = 39; break;
            default:                          key = "Enter";      dom = 23; break; // tv-remote.js کد ۲۳ را کلیک دستی می‌کند
        }
        final String js = "(function(){var e=document.createEvent('Event');e.initEvent('keydown',true,true);"
                + "e.key='" + key + "';e.keyCode=" + dom + ";e.which=" + dom + ";"
                + "(document.activeElement||document).dispatchEvent(e);})()";
        wv.post(new Runnable() {
            @Override
            public void run() {
                wv.evaluateJavascript(js, null);
            }
        });
    }

}
