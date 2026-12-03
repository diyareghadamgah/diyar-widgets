const fs = require('fs');
const path = require('path');
const file = path.join(__dirname, 'naghme', 'native', 'android', 'MainActivity.java');

try {
    let java = fs.readFileSync(file, 'utf8');

    if (!java.includes('requestFocus') && java.includes('setMixedContentMode')) {
        // اضافه کردن فوکوس به WebView بعد از تنظیم MixedContent
        java = java.replace(
            'settings.setMediaPlaybackRequiresUserGesture(false);',
            `settings.setMediaPlaybackRequiresUserGesture(false);
                settings.setJavaScriptEnabled(true);
                settings.setDomStorageEnabled(true);
                // فوکوس خودکار WebView برای دریافت رویدادهای ریموت
                webView.setFocusable(true);
                webView.setFocusableInTouchMode(true);
                webView.requestFocus();`
        );
        fs.writeFileSync(file, java);
        console.log('✅ فوکوس WebView اضافه شد');
    } else if (java.includes('requestFocus')) {
        console.log('ℹ فوکوس از قبل وجود دارد');
    } else {
        console.log('⚠️ setMixedContentMode پیدا نشد. جستجوی دستی:');
        console.log(java.substring(0, 500));
    }
} catch (e) {
    console.error('❌ خطا:', e.message);
}
