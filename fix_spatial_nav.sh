#!/bin/bash
JS_FILE="naghme/app.js"
SW_FILE="naghme/sw.js"

cp "$JS_FILE" "${JS_FILE}.bak2"
echo "💾 بکاپ دوم ذخیره شد: ${JS_FILE}.bak2"

# ۱. پاک کردن کد قبلی (Smart Focus Manager)
python3 - << 'PYEOF'
import re
file_path = "naghme/app.js"
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# حذف بلوک کد قبلی
pattern = r'// ==========================================\n// NAGHME SMART FOCUS MANAGER \(v2\.3\.72\)\n// ==========================================.*?// ==========================================\n'
new_content = re.sub(pattern, '', content, flags=re.DOTALL)

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(new_content)
print("🗑️ کد قبلی Smart Focus با موفقیت پاک شد.")
PYEOF

# ۲. اضافه کردن سیستم ناوبری فضایی (Spatial Navigation)
cat << 'JS' >> "$JS_FILE"

// ==========================================
// NAGHME SPATIAL NAVIGATION (v2.3.73)
// ==========================================
document.addEventListener('keydown', function(e) {
    // کلیدهای جهت‌دار (بر اساس keyCode برای سازگاری با اندروید)
    var keyCode = e.keyCode || e.which;
    var isUp = (keyCode === 38 || e.key === 'ArrowUp');
    var isDown = (keyCode === 40 || e.key === 'ArrowDown');
    var isLeft = (keyCode === 37 || e.key === 'ArrowLeft');
    var isRight = (keyCode === 39 || e.key === 'ArrowRight');

    if (!isUp && !isDown && !isLeft && !isRight) return;
    
    e.preventDefault(); 

    // پیدا کردن همه عناصر قابل فوکوس در صفحه
    var focusableElements = Array.from(document.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"]), .channel-item, .nav-tab, .settings-item'
    )).filter(function(el) {
        return el.offsetWidth > 0 && el.offsetHeight > 0 && !el.disabled && el.style.display !== 'none' && el.style.visibility !== 'hidden';
    });

    if (focusableElements.length === 0) return;

    var activeElement = document.activeElement;
    
    // اگر هیچ چیز فوکوس نبود، اولین عنصر را انتخاب کن
    if (!activeElement || activeElement === document.body || focusableElements.indexOf(activeElement) === -1) {
        focusableElements[0].focus();
        return;
    }

    var currentRect = activeElement.getBoundingClientRect();
    var bestMatch = null;
    var minDistance = Infinity;

    focusableElements.forEach(function(el) {
        if (el === activeElement) return;
        
        var rect = el.getBoundingClientRect();
        var dx = 0, dy = 0;
        var isInDirection = false;

        // محاسبه فاصله بین مرکز عناصر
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
            // محاسبه فاصله با وزن‌دهی (اولویت به جهت اصلی)
            var distance = (isUp || isDown) ? (dy * 2 + dx) : (dx * 2 + dy);
            if (distance < minDistance) {
                minDistance = distance;
                bestMatch = el;
            }
        }
    });

    if (bestMatch) {
        bestMatch.focus();
        bestMatch.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    }
});
// ==========================================
JS

echo "✅ سیستم ناوبری فضایی (Spatial Navigation) به app.js اضافه شد."

# ۳. آپدیت نسخه SW
if [ -f "$SW_FILE" ]; then
  sed -i -E "s/(naghme-v[0-9.]+[a-zA-Z0-9-]*)/naghme-v2.3.73-spatial-nav/g" "$SW_FILE"
  echo "✅ نسخه sw.js آپدیت شد به: naghme-v2.3.73-spatial-nav"
fi
