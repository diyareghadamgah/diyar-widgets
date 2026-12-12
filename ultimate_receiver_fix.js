const fs = require('fs');

// ۱. اصلاح فایل جاوا برای ارسال مطمئن کلیدها
const javaFile = 'naghme/native/android/MainActivity.java';
let javaContent = fs.readFileSync(javaFile, 'utf8');

const newDispatch = `
    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        if (event.getAction() == KeyEvent.ACTION_DOWN) {
            int keyCode = event.getKeyCode();
            if (keyCode >= 19 && keyCode <= 23) { // فقط کلیدهای جهت‌دار و OK
                if (getBridge() != null && getBridge().getWebView() != null) {
                    getBridge().getWebView().setFocusable(true);
                    getBridge().getWebView().setFocusableInTouchMode(true);
                    getBridge().getWebView().requestFocus();
                    // تزریق مستقیم کلید به جاوااسکریپت
                    String js = "javascript:(function(){" +
                        "var e=new KeyboardEvent('keydown',{keyCode:" + keyCode + ",which:" + keyCode + ",bubbles:true,cancelable:true});" +
                        "document.dispatchEvent(e);" +
                        "})()";
                    getBridge().getWebView().evaluateJavascript(js, null);
                }
                return true;
            }
        }
        return super.dispatchKeyEvent(event);
    }
`;

// حذف متدهای قبلی و اضافه کردن متد جدید
const pattern = /@Override\s*public boolean dispatchKeyEvent\(KeyEvent event\)\s*\{.*?\n    \}/s;
javaContent = javaContent.replace(pattern, '');
javaContent = javaContent.replace(/\}\s*$/, newDispatch + '\n}');

fs.writeFileSync(javaFile, javaContent, 'utf8');
console.log("✅ MainActivity.java برای تزریق مستقیم کلیدها آپدیت شد.");

// ۲. اصلاح app.js (حذف کدهای قدیمی و افزودن نسخه سازگار با اندروید ۷)
const jsFile = 'naghme/app.js';
let jsContent = fs.readFileSync(jsFile, 'utf8');

// حذف هر کد ناوبری قبلی
const cutMarkers = ['// NAGHME SPATIAL NAVIGATION', '// NAGHME SMART FOCUS MANAGER', '// NAGHME DEBUG OVERLAY'];
for (let marker of cutMarkers) {
    let idx = jsContent.indexOf(marker);
    if (idx !== -1) {
        jsContent = jsContent.substring(0, idx - 43); // 43 حذف خطوط راهنما
    }
}

const newJs = `// ==========================================
// NAGHME SPATIAL NAVIGATION (v2.3.78 - Ultra Compatible)
// ==========================================
document.addEventListener('keydown', function(e) {
    var keyCode = e.keyCode || e.which;
    var isUp = (keyCode === 38 || keyCode === 19 || e.key === 'ArrowUp');
    var isDown = (keyCode === 40 || keyCode === 20 || e.key === 'ArrowDown');
    var isLeft = (keyCode === 37 || keyCode === 21 || e.key === 'ArrowLeft');
    var isRight = (keyCode === 39 || keyCode === 22 || e.key === 'ArrowRight');
    var isEnter = (keyCode === 13 || keyCode === 23 || e.key === 'Enter');

    if (isEnter) {
        if (document.activeElement && document.activeElement.click) {
            document.activeElement.click();
        }
        return;
    }

    if (!isUp && !isDown && !isLeft && !isRight) return;
    e.preventDefault();

    var elementsNodeList = document.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"]), .channel-item, .nav-tab, .settings-item');
    var focusableElements = [];
    for (var i = 0; i < elementsNodeList.length; i++) {
        var el = elementsNodeList[i];
        if (el.offsetWidth > 0 && el.offsetHeight > 0 && !el.disabled && el.style.display !== 'none' && el.style.visibility !== 'hidden') {
            focusableElements.push(el);
        }
    }

    if (focusableElements.length === 0) return;

    var activeElement = document.activeElement;
    var currentIndex = -1;
    for (var k = 0; k < focusableElements.length; k++) {
        if (focusableElements[k] === activeElement) {
            currentIndex = k;
            break;
        }
    }

    if (currentIndex === -1) {
        focusableElements[0].focus();
        return;
    }

    var currentRect = activeElement.getBoundingClientRect();
    var bestMatch = null;
    var minDistance = Infinity;

    for (var j = 0; j < focusableElements.length; j++) {
        var targetEl = focusableElements[j];
        if (targetEl === activeElement) continue;

        var rect = targetEl.getBoundingClientRect();
        var dx = 0, dy = 0;
        var isInDirection = false;

        var currentCenterX = currentRect.left + currentRect.width / 2;
        var currentCenterY = currentRect.top + currentRect.height / 2;
        var targetCenterX = rect.left + rect.width / 2;
        var targetCenterY = rect.top + rect.height / 2;

        if (isUp && targetCenterY < currentCenterY - 5) {
            isInDirection = true;
            dy = Math.abs(currentCenterY - targetCenterY);
            dx = Math.abs(currentCenterX - targetCenterX);
        } else if (isDown && targetCenterY > currentCenterY + 5) {
            isInDirection = true;
            dy = Math.abs(currentCenterY - targetCenterY);
            dx = Math.abs(currentCenterX - targetCenterX);
        } else if (isLeft && targetCenterX < currentCenterX - 5) {
            isInDirection = true;
            dx = Math.abs(currentCenterX - targetCenterX);
            dy = Math.abs(currentCenterY - targetCenterY);
        } else if (isRight && targetCenterX > currentCenterX + 5) {
            isInDirection = true;
            dx = Math.abs(currentCenterX - targetCenterX);
            dy = Math.abs(currentCenterY - targetCenterY);
        }

        if (isInDirection) {
            var distance = (isUp || isDown) ? (dy * 2 + dx) : (dx * 2 + dy);
            if (distance < minDistance) {
                minDistance = distance;
                bestMatch = targetEl;
            }
        }
    }

    if (bestMatch) {
        bestMatch.focus();
        try {
            bestMatch.scrollIntoView(false); // سازگار با اندروید ۷
        } catch(err) {}
    }
});
// ==========================================
`;

jsContent += newJs;
fs.writeFileSync(jsFile, jsContent, 'utf8');
console.log("✅ کد ناوبری app.js به نسخه کاملاً سازگار با اندروید ۷ تغییر کرد.");

// ۳. آپدیت نسخه SW
const swFile = 'naghme/sw.js';
let swContent = fs.readFileSync(swFile, 'utf8');
swContent = swContent.replace(/naghme-v[0-9.]+[a-zA-Z0-9-]*/g, 'naghme-v2.3.78-ultra-compat');
fs.writeFileSync(swFile, swContent, 'utf8');
console.log("✅ نسخه sw.js آپدیت شد.");
