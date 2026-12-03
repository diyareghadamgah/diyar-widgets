const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, 'naghme', 'native', 'android', 'MainActivity.java');

try {
    let java = fs.readFileSync(file, 'utf8');

    // جایگزینی dispatchKeyEvent فعلی با نسخه‌ای که همه کلیدها را به WebView می‌فرستد
    const oldDispatch = `    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        if (event.getAction() == KeyEvent.ACTION_DOWN &&
                (event.getKeyCode() == KeyEvent.KEYCODE_VOLUME_UP ||
                 event.getKeyCode() == KeyEvent.KEYCODE_VOLUME_DOWN) &&
                NaghmeVideoPlayerPlugin.handleHardwareVolumeKey(event.getKeyCode())) {
            return true;
        }
        return super.dispatchKeyEvent(event);
    }`;

    const newDispatch = `    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        // ۱. اول برای Volume (پلاگین صدا)
        if (event.getAction() == KeyEvent.ACTION_DOWN &&
                (event.getKeyCode() == KeyEvent.KEYCODE_VOLUME_UP ||
                 event.getKeyCode() == KeyEvent.KEYCODE_VOLUME_DOWN) &&
                NaghmeVideoPlayerPlugin.handleHardwareVolumeKey(event.getKeyCode())) {
            return true;
        }
        // ۲. همه کلیدهای دیگر را به WebView بفرست (برای ریموت D-Pad)
        try {
            if (getBridge() != null && getBridge().getWebView() != null) {
                if (getBridge().getWebView().dispatchKeyEvent(event)) {
                    return true;
                }
            }
        } catch (Exception e) {
            android.util.Log.e("NaghmeMain", "dispatchKeyEvent to WebView failed", e);
        }
        // ۳. بقیه کلیدها به رفتار پیش‌فرض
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
    }`;

    if (java.includes(oldDispatch)) {
        java = java.replace(oldDispatch, newDispatch);
        fs.writeFileSync(file, java);
        console.log('✅ dispatchKeyEvent اصلاح شد (همه کلیدها به WebView)');
        console.log('✅ onKeyDown اضافه شد (پشتیبان)');
    } else {
        console.log('⚠️ الگوی dispatchKeyEvent پیدا نشد. جستجوی دستی:');
        const idx = java.indexOf('dispatchKeyEvent');
        if (idx >= 0) console.log(java.substring(idx - 50, idx + 400));
    }
} catch (e) {
    console.error('❌ خطا:', e.message);
}
