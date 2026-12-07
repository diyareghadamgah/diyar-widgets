#!/bin/bash
JAVA_FILE="naghme/native/android/MainActivity.java"
JS_FILE="naghme/app.js"
SW_FILE="naghme/sw.js"

echo "🔧 در حال اعمال تغییرات برای سازگاری با اندروید ۷..."

# ۱. اصلاح فایل جاوا برای گرفتن فوکوس ماوس و کنترل
python3 - << 'PYEOF'
import re
file_path = "naghme/native/android/MainActivity.java"
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

if "public void onResume()" not in content:
    on_resume = '''
    @Override
    public void onResume() {
        super.onResume();
        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().setFocusable(true);
            getBridge().getWebView().setFocusableInTouchMode(true);
            getBridge().getWebView().requestFocus();
        }
    }
    '''
    content = content[:content.rfind('}')] + on_resume + '\n}\n'

new_method = '''    @Override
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
                    if (getBridge() != null && getBridge().getWebView() != null) {
                        getBridge().getWebView().setFocusable(true);
                        getBridge().getWebView().requestFocus();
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
    }'''

pattern = r'@Override\s*public boolean dispatchKeyEvent\(KeyEvent event\)\s*\{.*?\n    \}'
new_content, count = re.subn(pattern, new_method, content, flags=re.DOTALL)

if count > 0:
    with open(file_path, 'w', encoding='utf-8') as f:
        f.write(new_content)
    print("✅ MainActivity.java آپدیت شد (فوکوس و کلیدها).")
else:
    print("❌ خطا در تغییر MainActivity.java")
PYEOF

# ۲. اصلاح فایل app.js برای سازگاری با اندروید ۷ (حذف Array.from)
python3 - << 'PYEOF'
import re
file_path = "naghme/app.js"
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

pattern = r"// ==========================================\n// NAGHME SPATIAL NAVIGATION \(v2\.3\.73\).*?// ==========================================\n"

new_js = """// ==========================================
// NAGHME SPATIAL NAVIGATION (v2.3.74 - Android 7 Compatible)
// ==========================================
document.addEventListener('keydown', function(e) {
    var keyCode = e.keyCode || e.which;
    var isUp = (keyCode === 38 || e.key === 'ArrowUp');
    var isDown = (keyCode === 40 || e.key === 'ArrowDown');
    var isLeft = (keyCode === 37 || e.key === 'ArrowLeft');
    var isRight = (keyCode === 39 || e.key === 'ArrowRight');

    if (!isUp && !isDown && !isLeft && !isRight) return;
    
    e.preventDefault(); 

    var elementsNodeList = document.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"]), .channel-item, .nav-tab, .settings-item'
    );
    
    var focusableElements = [];
    for (var i = 0; i < elementsNodeList.length; i++) {
        var el = elementsNodeList[i];
        if (el.offsetWidth > 0 && el.offsetHeight > 0 && !el.disabled && el.style.display !== 'none' && el.style.visibility !== 'hidden') {
            focusableElements.push(el);
        }
    }

    if (focusableElements.length === 0) return;

    var activeElement = document.activeElement;
    
    if (!activeElement || activeElement === document.body || focusableElements.indexOf(activeElement) === -1) {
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
        bestMatch.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    }
});
// ==========================================
"""
    new_content, count = re.subn(pattern, new_js, content, flags=re.DOTALL)
    if count > 0:
        with open(file_path, 'w', encoding='utf-8') as f:
            f.write(new_content)
        print("✅ app.js آپدیت شد (سازگار با اندروید ۷).")
    else:
        print("⚠️ بلوک کد در app.js پیدا نشد.")
PYEOF

# ۳. آپدیت نسخه SW
sed -i -E "s/(naghme-v[0-9.]+[a-zA-Z0-9-]*)/naghme-v2.3.74-android7-fix/g" "$SW_FILE"
echo "✅ sw.js آپدیت شد به: naghme-v2.3.74-android7-fix"
