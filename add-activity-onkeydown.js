const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, 'naghme', 'native', 'android', 'MainActivity.java');

try {
    let java = fs.readFileSync(file, 'utf8');

    if (!java.includes('onKeyDown') && !java.includes('dispatchKeyEvent')) {
        // اضافه کردن dispatchKeyEvent برای دریافت دکمه‌های ریموت
        const keyCode = `
    @Override
    public boolean dispatchKeyEvent(android.view.KeyEvent event) {
        // ارسال رویدادهای ریموت به WebView
        try {
            if (getBridge() != null && getBridge().getWebView() != null) {
                if (getBridge().getWebView().dispatchKeyEvent(event)) {
                    return true;
                }
            }
        } catch (Exception e) {
            android.util.Log.e("NaghmeMain", "dispatchKeyEvent failed", e);
        }
        return super.dispatchKeyEvent(event);
    }

    @Override
    public boolean onKeyDown(int keyCode, android.view.KeyEvent event) {
        // اگر WebView نتوانست، خودمان رویداد را پردازش کنیم
        try {
            if (getBridge() != null && getBridge().getWebView() != null) {
                return getBridge().getWebView().dispatchKeyEvent(event);
            }
        } catch (Exception e) {
            android.util.Log.e("NaghmeMain", "onKeyDown failed", e);
        }
        return super.onKeyDown(keyCode, event);
    }
`;
        // اضافه کردن قبل از آکولاد بسته کلاس
        java = java.replace(/\n}$/, keyCode + '\n}');
        fs.writeFileSync(file, java);
        console.log('✅ dispatchKeyEvent و onKeyDown به MainActivity اضافه شد');
    } else {
        console.log('ℹ از قبل وجود دارد');
    }
} catch (e) {
    console.error('❌ خطا:', e.message);
}
