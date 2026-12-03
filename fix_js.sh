#!/bin/bash
JS_FILE="naghme/app.js"
SW_FILE="naghme/sw.js"

if [ ! -f "$JS_FILE" ]; then
  echo "❌ فایل پیدا نشد: $JS_FILE"
  exit 1
fi

cp "$JS_FILE" "${JS_FILE}.bak"
echo "💾 بکاپ ذخیره شد: ${JS_FILE}.bak"

cat << 'JS' >> "$JS_FILE"

// ==========================================
// NAGHME SMART FOCUS MANAGER (v2.3.72)
// ==========================================
document.addEventListener('keydown', function(e) {
    var keys = ['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight'];
    if (keys.indexOf(e.key) === -1) return;
    
    e.preventDefault(); 

    var focusableElements = Array.from(document.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
    )).filter(function(el) {
        return el.offsetWidth > 0 && el.offsetHeight > 0 && !el.disabled && el.style.display !== 'none' && el.style.visibility !== 'hidden';
    });

    if (focusableElements.length === 0) return;
    var activeElement = document.activeElement;
    var currentIndex = focusableElements.indexOf(activeElement);

    if (currentIndex === -1) {
        focusableElements[0].focus();
        return;
    }

    var nextIndex = currentIndex;
    if (e.key === 'ArrowDown' || e.key === 'ArrowRight') {
        nextIndex = (currentIndex + 1) % focusableElements.length;
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowLeft') {
        nextIndex = (currentIndex - 1 + focusableElements.length) % focusableElements.length;
    }

    if (nextIndex !== currentIndex) {
        focusableElements[nextIndex].focus();
        focusableElements[nextIndex].scrollIntoView({ behavior: 'smooth', block: 'center' });
    }
});
// ==========================================
JS

echo "✅ کد Smart Focus به app.js اضافه شد."

if [ -f "$SW_FILE" ]; then
  sed -i -E "s/(naghme-v[0-9.]+[a-zA-Z0-9-]*)/naghme-v2.3.72-focus-fix/g" "$SW_FILE"
  echo "✅ نسخه sw.js آپدیت شد به: naghme-v2.3.72-focus-fix"
else
  echo "⚠️ فایل sw.js پیدا نشد."
fi
