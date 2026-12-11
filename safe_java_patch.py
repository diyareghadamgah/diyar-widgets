import os
file = "naghme/native/android/MainActivity.java"
with open(file, "r", encoding="utf-8") as f:
    content = f.read()

# ۱. اضافه کردن Toast به dispatchKeyEvent (با جستجوی دقیق)
needle = "if (event.getAction() == KeyEvent.ACTION_DOWN) {\n            int keyCode = event.getKeyCode();"
replacement = "if (event.getAction() == KeyEvent.ACTION_DOWN) {\n            android.widget.Toast.makeText(this, \"Dispatch: \" + event.getKeyCode(), android.widget.Toast.LENGTH_SHORT).show();\n            int keyCode = event.getKeyCode();"
if needle in content:
    content = content.replace(needle, replacement)
    print("✅ Toast به dispatchKeyEvent اضافه شد.")
else:
    print("⚠️ رشته دقیق پیدا نشد (شاید فایل تغییر کرده باشد).")

# ۲. اضافه کردن متد onKeyDown درست قبل از آکولاد نهایی کلاس
if "public boolean onKeyDown" not in content:
    new_method = """
    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        android.widget.Toast.makeText(this, "KeyDown: " + keyCode, android.widget.Toast.LENGTH_SHORT).show();
        if (getBridge() != null && getBridge().getWebView() != null) {
            if (getBridge().getWebView().dispatchKeyEvent(event)) {
                return true;
            }
        }
        return super.onKeyDown(keyCode, event);
    }
"""
    last_brace = content.rfind('}')
    content = content[:last_brace] + new_method + "\n" + content[last_brace:]
    print("✅ متد onKeyDown اضافه شد.")
else:
    print("ℹ️ متد onKeyDown از قبل وجود دارد.")

with open(file, "w", encoding="utf-8") as f:
    f.write(content)
