#!/bin/bash
JAVA_FILE="naghme/native/android/MainActivity.java"

if [ ! -f "$JAVA_FILE" ]; then
  echo "❌ فایل پیدا نشد: $JAVA_FILE"
  exit 1
fi

cp "$JAVA_FILE" "${JAVA_FILE}.bak"
echo "💾 بکاپ ذخیره شد: ${JAVA_FILE}.bak"

python3 - << 'PYEOF'
import re
file_path = "naghme/native/android/MainActivity.java"
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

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
                case KeyEvent.KEYCODE_MEDIA_PLAY_PAUSE:
                case KeyEvent.KEYCODE_MEDIA_PLAY:
                case KeyEvent.KEYCODE_MEDIA_PAUSE:
                case KeyEvent.KEYCODE_MEDIA_NEXT:
                case KeyEvent.KEYCODE_MEDIA_PREVIOUS:
                    if (webView != null) {
                        String js = "javascript:(function(){" +
                            "var e=new KeyboardEvent('keydown',{keyCode:" + keyCode + ",which:" + keyCode + ",bubbles:true,cancelable:true});" +
                            "document.activeElement.dispatchEvent(e);" +
                            "document.dispatchEvent(e);" +
                            "})()";
                        webView.evaluateJavascript(js, null);
                    }
                    return true;
            }
        }
        return super.dispatchKeyEvent(event);
    }'''

# جستجوی متد قبلی و جایگزینی
pattern = r'@Override\s*public boolean dispatchKeyEvent\(KeyEvent event\)\s*\{.*?\n    \}'
new_content, count = re.subn(pattern, new_method, content, flags=re.DOTALL)

if count > 0:
    with open(file_path, 'w', encoding='utf-8') as f:
        f.write(new_content)
    print("✅ فایل MainActivity.java با موفقیت اصلاح شد.")
else:
    print("❌ متد dispatchKeyEvent پیدا نشد! (ممکن است نام آن متفاوت باشد)")
PYEOF
