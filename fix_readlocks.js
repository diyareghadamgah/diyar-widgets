const fs = require('fs');
const file = 'naghme/iptv-security.js';
let content = fs.readFileSync(file, 'utf8');

const needle = 'catch(_){locks={categories:[],channels:[]}}ready=true}';
const replacement = 'catch(_){locks={categories:[],channels:[]}}lockSet.categories=new Set(locks.categories);lockSet.channels=new Set(locks.channels);ready=true}';

if (content.includes('lockSet.categories=new Set(locks.categories);lockSet.channels=new Set(locks.channels);ready=true}')) {
    console.log('ℹ️ readLocks از قبل درست است.');
} else if (content.includes(needle)) {
    content = content.replace(needle, replacement);
    console.log('✅ readLocks اصلاح شد - حالا lockSet هم در لود اولیه پر می‌شود.');
} else {
    console.log('❌ الگو پیدا نشد. باید دستی بررسی کنیم.');
    process.exit(1);
}

fs.writeFileSync(file, content, 'utf8');
console.log('✅ فایل ذخیره شد.');

const swFile = 'naghme/sw.js';
let swContent = fs.readFileSync(swFile, 'utf8');
swContent = swContent.replace(/naghme-v[0-9.]+[a-zA-Z0-9-]*/g, 'naghme-v3.3.6-fix-readlocks');
fs.writeFileSync(swFile, swContent, 'utf8');
console.log('✅ sw.js آپدیت شد به naghme-v3.3.6-fix-readlocks');
