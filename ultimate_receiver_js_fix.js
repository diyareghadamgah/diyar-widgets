const fs = require('fs');

// ۱. اصلاح فایل جاوا (استفاده از createEvent برای اندروید ۷)
const javaFile = 'naghme/native/android/MainActivity.java';
let javaContent = fs.readFileSync(javaFile, 'utf8');

const newDispatch = `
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
`;

const pattern = /@Override\s*public boolean dispatchKeyEvent\(KeyEvent event\)\s*\{.*?\n    \}/s;
javaContent = javaContent.replace(pattern, '');
javaContent = javaContent.replace(/\}\s*$/, newDispatch + '\n}');
fs.writeFileSync(javaFile, javaContent, 'utf8');
console.log("✅ MainActivity.java (استفاده از createEvent) آپدیت شد.");

// ۲. اصلاح app.js (گوش دادن به window و document)
const jsFile = 'naghme/app.js';
let jsContent = fs.readFileSync(jsFile, 'utf8');

// حذف کدهای قبلی
const cutMarkers = ['// NAGHME NATIVE FOCUS ENABLER'];
for (let marker of cutMarkers) {
    let idx = jsContent.indexOf(marker);
    if (idx !== -1) {
        jsContent = jsContent.substring(0, idx - 43);
    }
}

const newJs = `
// ==========================================
// NAGHME LEGACY EVENT LISTENER (v2.3.82)
// ==========================================
function handleLegacyKey(e) {
    var keyCode = e.keyCode || e.which;
    var isUp = (keyCode === 38 || keyCode === 19);
    var isDown = (keyCode === 40 || keyCode === 20);
    var isLeft = (keyCode === 37 || keyCode === 21);
    var isRight = (keyCode === 39 || keyCode === 22);
    var isEnter = (keyCode === 13 || keyCode === 23);

    if (isEnter) {
        if (document.activeElement && document.activeElement.click) {
            document.activeElement.click();
        }
        return;
    }

    if (!isUp && !isDown && !isLeft && !isRight) return;

    var elementsNodeList = document.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"]), .channel-item, .nav-tab, .settings-item');
    var focusableElements = [];
    for (var i = 0; i < elementsNodeList.length; i++) {
        var el = elementsNodeList[i];
        if (el.offsetWidth > 0 && el.offsetHeight > 0 && !el.disabled && el.style.display !== 'none') {
            focusableElements.push(el);
        }
    }

    if (focusableElements.length === 0) return;

    var activeElement = document.activeElement;
    var currentIndex = focusableElements.indexOf(activeElement);

    if (currentIndex === -1) {
        focusableElements[0].focus();
        return;
    }

    var nextIndex = currentIndex;
    if (isDown || isRight) {
        nextIndex = (currentIndex + 1) % focusableElements.length;
    } else if (isUp || isLeft) {
        nextIndex = (currentIndex - 1 + focusableElements.length) % focusableElements.length;
    }

    if (nextIndex !== currentIndex) {
        focusableElements[nextIndex].focus();
        try { focusableElements[nextIndex].scrollIntoView(false); } catch(err) {}
    }
}

// گوش دادن همزمان به document و window
document.addEventListener('keydown', handleLegacyKey);
window.addEventListener('keydown', handleLegacyKey);
// ==========================================
`;

jsContent += newJs;
fs.writeFileSync(jsFile, jsContent, 'utf8');
console.log("✅ app.js (گوش دادن به window) آپدیت شد.");

// ۳. آپدیت SW
const swFile = 'naghme/sw.js';
let swContent = fs.readFileSync(swFile, 'utf8');
swContent = swContent.replace(/naghme-v[0-9.]+[a-zA-Z0-9-]*/g, 'naghme-v2.3.82-legacy-events');
fs.writeFileSync(swFile, swContent, 'utf8');
console.log("✅ نسخه sw.js آپدیت شد.");
