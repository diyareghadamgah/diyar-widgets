const fs = require('fs');

// ۱. اصلاح فایل جاوا (فراخوانی مستقیم تابع جاوااسکریپت)
const javaFile = 'naghme/native/android/MainActivity.java';
let javaContent = fs.readFileSync(javaFile, 'utf8');

const newDispatch = `
    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        if (event.getAction() == KeyEvent.ACTION_DOWN) {
            int keyCode = event.getKeyCode();
            if (keyCode >= 19 && keyCode <= 23) { // D-Pad & OK
                if (getBridge() != null && getBridge().getWebView() != null) {
                    // فراخوانی مستقیم تابع جاوااسکریپت به جای شبیه‌سازی کیبورد
                    String js = "javascript:if(window.remoteNavigation){window.remoteNavigation(" + keyCode + ");}";
                    getBridge().getWebView().evaluateJavascript(js, null);
                }
                return true;
            }
        }
        return super.dispatchKeyEvent(event);
    }
`;

// جایگزینی متد قبلی
const pattern = /@Override\s*public boolean dispatchKeyEvent\(KeyEvent event\)\s*\{.*?\n    \}/s;
javaContent = javaContent.replace(pattern, '');
javaContent = javaContent.replace(/\}\s*$/, newDispatch + '\n}');
fs.writeFileSync(javaFile, javaContent, 'utf8');
console.log("✅ MainActivity.java (فراخوانی مستقیم JS) آپدیت شد.");

// ۲. اصلاح app.js (افزودن تابع ناوبری مستقیم)
const jsFile = 'naghme/app.js';
let jsContent = fs.readFileSync(jsFile, 'utf8');

// حذف کدهای ناوبری قدیمی
const cutMarkers = ['// NAGHME SPATIAL NAVIGATION', '// NAGHME SMART FOCUS MANAGER', '// NAGHME DEBUG OVERLAY'];
for (let marker of cutMarkers) {
    let idx = jsContent.indexOf(marker);
    if (idx !== -1) {
        jsContent = jsContent.substring(0, idx - 43);
    }
}

const newJs = `
// ==========================================
// NAGHME DIRECT FOCUS CONTROLLER (v2.3.79)
// ==========================================
window.remoteNavigation = function(keyCode) {
    var elements = document.querySelectorAll('button, .nav-tab, [tabindex="0"], .channel-item, .settings-item, a');
    var focusable = [];
    
    // فیلتر کردن عناصری که قابل مشاهده و فوکوس هستند
    for (var i = 0; i < elements.length; i++) {
        var el = elements[i];
        if (el.offsetWidth > 0 && el.offsetHeight > 0 && !el.disabled) {
            focusable.push(el);
        }
    }
    
    if (focusable.length === 0) return;

    var active = document.activeElement;
    var currentIndex = focusable.indexOf(active);

    // اگر هیچ چیز فوکوس نبود، اولین عنصر را انتخاب کن
    if (currentIndex === -1) {
        focusable[0].focus();
        highlightElement(focusable[0]);
        return;
    }

    var nextIndex = currentIndex;

    // ۱۹=بالا، ۲۰=پایین، ۲۱=چپ، ۲۲=راست، ۲۳=اوکی
    if (keyCode === 20 || keyCode === 22) { // پایین / راست
        nextIndex = (currentIndex + 1) % focusable.length;
    } else if (keyCode === 19 || keyCode === 21) { // بالا / چپ
        nextIndex = (currentIndex - 1 + focusable.length) % focusable.length;
    } else if (keyCode === 23) { // دکمه OK
        if (active && active.click) {
            active.click();
        }
        return;
    }

    if (nextIndex !== currentIndex) {
        focusable[nextIndex].focus();
        highlightElement(focusable[nextIndex]);
        // اسکرول ساده و سازگار با اندروید ۷
        try { focusable[nextIndex].scrollIntoView(false); } catch(e) {}
    }
};

function highlightElement(el) {
    // پاک کردن هایلایت قبلی
    var prev = document.querySelectorAll('.remote-highlight');
    for (var i = 0; i < prev.length; i++) {
        prev[i].style.outline = 'none';
        prev[i].classList.remove('remote-highlight');
    }
    // اعمال هایلایت جدید (چون استایل :focus در اندروید ۷ گاهی کار نمیکند)
    if (el) {
        el.style.outline = '3px solid #FFD700'; // حاشیه زرد طلایی
        el.style.outlineOffset = '2px';
        el.classList.add('remote-highlight');
    }
}
// ==========================================
`;

jsContent += newJs;
fs.writeFileSync(jsFile, jsContent, 'utf8');
console.log("✅ app.js (تابع Direct Focus) آپدیت شد.");

// ۳. آپدیت SW
const swFile = 'naghme/sw.js';
let swContent = fs.readFileSync(swFile, 'utf8');
swContent = swContent.replace(/naghme-v[0-9.]+[a-zA-Z0-9-]*/g, 'naghme-v2.3.79-direct-focus');
fs.writeFileSync(swFile, swContent, 'utf8');
console.log("✅ نسخه sw.js آپدیت شد.");
