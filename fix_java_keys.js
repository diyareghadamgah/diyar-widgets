const fs = require('fs');
const javaFile = 'naghme/native/android/MainActivity.java';
let content = fs.readFileSync(javaFile, 'utf8');

// حذف کدهای قبلی dispatchKeyEvent (اگر وجود دارد)
const pattern = /@Override\s*public boolean dispatchKeyEvent\(KeyEvent event\)\s*\{.*?\n    \}/s;
content = content.replace(pattern, '');

const newMethods = `
    @Override
    public boolean dispatchKeyEvent(KeyEvent event) {
        if (event.getAction() == KeyEvent.ACTION_DOWN) {
            android.widget.Toast.makeText(this, "Dispatch: " + event.getKeyCode(), android.widget.Toast.LENGTH_SHORT).show();
            if (getBridge() != null && getBridge().getWebView() != null) {
                getBridge().getWebView().setFocusable(true);
                getBridge().getWebView().setFocusableInTouchMode(true);
                getBridge().getWebView().requestFocus();
                if (getBridge().getWebView().dispatchKeyEvent(event)) {
                    return true;
                }
            }
        }
        return super.dispatchKeyEvent(event);
    }

    @Override
    public boolean onKeyDown(int keyCode, KeyEvent event) {
        android.widget.Toast.makeText(this, "KeyDown: " + keyCode, android.widget.Toast.LENGTH_SHORT).show();
        if (getBridge() != null && getBridge().getWebView() != null) {
            getBridge().getWebView().setFocusable(true);
            getBridge().getWebView().setFocusableInTouchMode(true);
            getBridge().getWebView().requestFocus();
            if (getBridge().getWebView().dispatchKeyEvent(event)) {
                return true;
            }
        }
        return super.onKeyDown(keyCode, event);
    }
`;

// قرار دادن متدهای جدید در انتهای کلاس (قبل از آخرین })
content = content.replace(/\}\s*$/, newMethods + '\n}');

fs.writeFileSync(javaFile, content, 'utf8');
console.log("✅ فایل MainActivity.java برای دریافت مطمئن کلیدها (onKeyDown + dispatchKeyEvent) بازنویسی شد.");

// آپدیت نسخه sw.js
const swFile = 'naghme/sw.js';
let swContent = fs.readFileSync(swFile, 'utf8');
swContent = swContent.replace(/naghme-v[0-9.]+[a-zA-Z0-9-]*/g, 'naghme-v2.3.76-receiver-keys');
fs.writeFileSync(swFile, swContent, 'utf8');
console.log("✅ نسخه sw.js آپدیت شد.");
