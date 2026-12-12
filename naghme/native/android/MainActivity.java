package ir.diyareghadamgah.naghme;

import android.os.Bundle;
import android.view.KeyEvent;
import android.webkit.WebSettings;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
                

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        // پشتیبان: اگر dispatchKeyEvent جواب نداد، WebView را مستقیم فراخوانی کن
        try {
            if (getBridge() != null && getBridge().getWebView() != null) {
                if (getBridge().getWebView().dispatchKeyEvent(event)) {
                    return true;
                }
            }
        } catch (Exception e) {
            android.util.Log.e("NaghmeMain", "onKeyDown to WebView failed", e);
        }
        return super.onKeyDown(keyCode, event);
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
    

    


    


    


    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        if (event.getAction() == KeyEvent.ACTION_DOWN) {
            int keyCode = event.getKeyCode();
            if (keyCode >= 19 && keyCode <= 23) {
                if (getBridge() != null && getBridge().getWebView() != null) {
                    final android.webkit.WebView wv = getBridge().getWebView();
                    wv.setFocusable(true);
                    wv.setFocusableInTouchMode(true);
                    wv.requestFocus();

                    String keyName = "ArrowDown";
                    if (keyCode == 19) keyName = "ArrowUp";
                    else if (keyCode == 21) keyName = "ArrowLeft";
                    else if (keyCode == 22) keyName = "ArrowRight";
                    else if (keyCode == 23) keyName = "Enter";

                    final String jsKeyName = keyName;
                    final int jsKeyCode = keyCode;

                    wv.post(new Runnable() {
                        @Override
                        public void run() {
                            // استفاده از createEvent برای مرورگرهای قدیمی
                            String js = "javascript:(function(){" +
                                "var e = document.createEvent('Event');" +
                                "e.initEvent('keydown', true, true);" +
                                "e.keyCode = " + jsKeyCode + ";" +
                                "e.which = " + jsKeyCode + ";" +
                                "e.key = '" + jsKeyName + "';" +
                                "e.code = '" + jsKeyName + "';" +
                                "document.dispatchEvent(e);" +
                                "window.dispatchEvent(e);" +
                                "document.body.style.backgroundColor = '#003300';" + // تغییر رنگ برای تست
                                "})()";
                            wv.evaluateJavascript(js, null);
                        }
                    });
                    return true;
                }
            }
        }
        return super.dispatchKeyEvent(event);
    }

}