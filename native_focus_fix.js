const fs = require('fs');

// ۱. اصلاح فایل جاوا (استفاده از requestFocus بومی)
const javaFile = 'naghme/native/android/MainActivity.java';
let javaContent = fs.readFileSync(javaFile, 'utf8');

const newDispatch = `
    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        if (event.getAction() == KeyEvent.ACTION_DOWN) {
            int keyCode = event.getKeyCode();
            if (getBridge() != null && getBridge().getWebView() != null) {
                android.webkit.WebView wv = getBridge().getWebView();
                wv.setFocusable(true);
                wv.setFocusableInTouchMode(true);
                wv.requestFocus();

                // استفاده از فوکوس بومی اندروید
                if (keyCode == KeyEvent.KEYCODE_DPAD_UP) return wv.requestFocus(android.view.View.FOCUS_UP);
                if (keyCode == KeyEvent.KEYCODE_DPAD_DOWN) return wv.requestFocus(android.view.View.FOCUS_DOWN);
                if (keyCode == KeyEvent.KEYCODE_DPAD_LEFT) return wv.requestFocus(android.view.View.FOCUS_LEFT);
                if (keyCode == KeyEvent.KEYCODE_DPAD_RIGHT) return wv.requestFocus(android.view.View.FOCUS_RIGHT);
                
                if (keyCode == KeyEvent.KEYCODE_DPAD_CENTER || keyCode == KeyEvent.KEYCODE_ENTER) {
                    // برای دکمه OK، از loadUrl استفاده می‌کنیم (مطمئن‌ترین روش در اندروید ۷)
                    wv.loadUrl("javascript:if(document.activeElement){document.activeElement.click();}");
                    return true;
                }
            }
        }
        return super.dispatchKeyEvent(event);
    }
`;

const pattern = /@Override\s*public boolean dispatchKeyEvent\(KeyEvent event\)\s*\{.*?\n    \}/s;
javaContent = javaContent.replace(pattern, '');
javaContent = javaContent.replace(/\}\s*$/, newDispatch + '\n}');
fs.writeFileSync(javaFile, javaContent, 'utf8');
console.log("✅ MainActivity.java (استفاده از Native Focus) آپدیت شد.");

// ۲. اصلاح app.js (افزودن tabindex به زور و فعال کردن فوکوس)
const jsFile = 'naghme/app.js';
let jsContent = fs.readFileSync(jsFile, 'utf8');

// پاک کردن کدهای مزاحم قبلی
const cutMarkers = ['// NAGHME JS EXECUTION TEST', '// NAGHME DIRECT FOCUS CONTROLLER', '// NAGHME SPATIAL NAVIGATION'];
for (let marker of cutMarkers) {
    let idx = jsContent.indexOf(marker);
    if (idx !== -1) {
        jsContent = jsContent.substring(0, idx - 43);
    }
}

const newJs = `
// ==========================================
// NAGHME NATIVE FOCUS ENABLER (v2.3.81)
// ==========================================
window.addEventListener('load', function() {
    setTimeout(function() {
        // پیدا کردن تمام عناصری که کاربر ممکن است روی آن‌ها کلیک کند
        var clickables = document.querySelectorAll('div, button, a, [onclick], .channel-item, .nav-tab, .card');
        var focusable = [];
        
        for (var i = 0; i < clickables.length; i++) {
            var el = clickables[i];
            // اگر قابل مشاهده بود و خودش یا والدش کلیک‌پذیر بود
            if (el.offsetWidth > 0 && el.offsetHeight > 0) {
                el.setAttribute('tabindex', '0');
                focusable.push(el);
            }
        }

        // فوکوس اولیه روی اولین دکمه
        if (focusable.length > 0) {
            focusable[0].focus();
        }
    }, 1500); // صبر میکنیم تا صفحه کامل لود شود
});
// ==========================================
`;

jsContent += newJs;
fs.writeFileSync(jsFile, jsContent, 'utf8');
console.log("✅ app.js (فعال‌سازی Native Focus) آپدیت شد.");

// ۳. آپدیت sw.js
const swFile = 'naghme/sw.js';
let swContent = fs.readFileSync(swFile, 'utf8');
swContent = swContent.replace(/naghme-v[0-9.]+[a-zA-Z0-9-]*/g, 'naghme-v2.3.81-native-focus');
fs.writeFileSync(swFile, swContent, 'utf8');
console.log("✅ نسخه sw.js آپدیت شد.");
