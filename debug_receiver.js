const fs = require('fs');

// ۱. اصلاح فایل جاوا برای نمایش Toast
const javaFile = 'naghme/native/android/MainActivity.java';
let javaContent = fs.readFileSync(javaFile, 'utf8');

if (!javaContent.includes('android.widget.Toast')) {
    // اضافه کردن Toast در ابتدای dispatchKeyEvent
    const regex = /(public boolean dispatchKeyEvent\(KeyEvent event\)\s*\{)/;
    javaContent = javaContent.replace(regex, `$1\n        if (event.getAction() == KeyEvent.ACTION_DOWN) {\n            android.widget.Toast.makeText(this, "Key: " + event.getKeyCode(), android.widget.Toast.LENGTH_SHORT).show();\n        }`);
    fs.writeFileSync(javaFile, javaContent, 'utf8');
    console.log("✅ Toast به MainActivity.java اضافه شد.");
} else {
    console.log("ℹ️ Toast از قبل در MainActivity.java وجود دارد.");
}

// ۲. اصلاح app.js برای فوکوس اولیه و کادر قرمز
const jsFile = 'naghme/app.js';
let jsContent = fs.readFileSync(jsFile, 'utf8');

const debugCode = `
// ==========================================
// NAGHME DEBUG OVERLAY (v2.3.75)
// ==========================================
window.addEventListener('load', function() {
    setTimeout(function() {
        var dbg = document.createElement('div');
        dbg.id = 'naghme-debug';
        dbg.style.cssText = 'position:fixed; top:10px; right:10px; background:red; color:white; padding:10px; z-index:99999; font-family:monospace; font-size:16px; border-radius:5px;';
        dbg.innerText = 'Debug Active';
        document.body.appendChild(dbg);

        var firstBtn = document.querySelector('button, .nav-tab, [tabindex="0"]');
        if (firstBtn) {
            firstBtn.focus();
            dbg.innerText += ' | Focused!';
        } else {
            dbg.innerText += ' | No Focus!';
        }
    }, 1000);
});

document.addEventListener('keydown', function(e) {
    var dbg = document.getElementById('naghme-debug');
    if (dbg) {
        dbg.innerText = 'KeyCode: ' + (e.keyCode || e.which);
    }
});
// ==========================================
`;
jsContent += debugCode;
fs.writeFileSync(jsFile, jsContent, 'utf8');
console.log("✅ کادر دیباگ و فوکوس به app.js اضافه شد.");

// ۳. آپدیت نسخه sw.js
const swFile = 'naghme/sw.js';
let swContent = fs.readFileSync(swFile, 'utf8');
swContent = swContent.replace(/naghme-v[0-9.]+[a-zA-Z0-9-]*/g, 'naghme-v2.3.75-debug');
fs.writeFileSync(swFile, swContent, 'utf8');
console.log("✅ نسخه sw.js آپدیت شد.");
