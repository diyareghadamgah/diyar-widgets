package ir.diyareghadamgah.naghme;

import android.os.Bundle;
import android.view.KeyEvent;
import android.webkit.WebSettings;
import android.webkit.WebView;
import com.getcapacitor.BridgeActivity;

public class MainActivity extends BridgeActivity {
        @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        if (event.getAction() == KeyEvent.ACTION_DOWN) {
            int keyCode = event.getKeyCode();
            switch (keyCode) {
                case KeyEvent.KEYCODE_DPAD_UP:
                case KeyEvent.KEYCODE_DPAD_DOWN:
                case KeyEvent.KEYCODE_DPAD_LEFT:
                case KeyEvent.KEYCODE_DPAD_RIGHT:
                case KeyEvent.KEYCODE_DPAD_CENTER:
                case KeyEvent.KEYCODE_ENTER:
                case KeyEvent.KEYCODE_BACK:
                case KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE:
                case KeyEvent.KEYCODE_MEDIA_PLAY:
                case KeyEvent.KEYCODE_MEDIA_PAUSE:
                case KeyEvent.KEYCODE_MEDIA_NEXT:
                case KeyEvent.KEYCODE_MEDIA_PREVIOUS:
                    try {
                        WebView webView = getBridge() != null ? getBridge().getWebView() : null;
                        if (webView != null) {
                            String js = "(function(){" +
                                "var e=new KeyboardEvent('keydown',{keyCode:" + keyCode + ",which:" + keyCode + ",bubbles:true,cancelable:true});" +
                                "document.activeElement.dispatchEvent(e);" +
                                "document.dispatchEvent(e);" +
                                "})()";
                            webView.evaluateJavascript(js, null);
                        }
                    } catch (Exception e) {
                        android.util.Log.e("NaghmeMain", "dispatchKeyEvent to WebView failed", e);
                    }
                    return true;
            }
        }
        return super.dispatchKeyEvent(event);
    }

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
}
