const fs = require('fs');
const file = 'naghme/app.js';
let content = fs.readFileSync(file, 'utf8');

// ۱. حذف کد دیباگ
const debugStart = content.indexOf('\n\n// NAGHME SETTINGS DEBUG');
if (debugStart >= 0) {
    // پیدا کردن انتهای IIFE دیباگ
    const debugEnd = content.indexOf('\n})();', debugStart);
    if (debugEnd >= 0) {
        content = content.substring(0, debugStart) + content.substring(debugEnd + 6);
        console.log('✅ کد دیباگ حذف شد');
    }
} else {
    console.log('ℹ️ کد دیباگ پیدا نشد (قبلاً حذف شده)');
}

// ۲. اضافه کردن const actions بعد از sourceActions
if (content.includes('const actions=[...sourceActions]')) {
    console.log('ℹ️ فیکس از قبل اعمال شده');
} else {
    // پیدا کردن انتهای sourceActions array
    const saStart = content.indexOf('const sourceActions=[');
    if (saStart < 0) {
        console.log('❌ sourceActions پیدا نشد');
        process.exit(1);
    }
    
    // از saStart به بعد دنبال الگوی "toggleIPTVGlobalCategorySources()]," بگرد
    // (آخرین آیتم sourceActions) و بعدش "];"
    const searchFrom = content.indexOf('toggleIPTVGlobalCategorySources()]', saStart);
    if (searchFrom < 0) {
        console.log('❌ آخر آیتم sourceActions پیدا نشد');
        process.exit(1);
    }
    
    // از اینجا دنبال "];" بگرد
    const afterLast = searchFrom + 'toggleIPTVGlobalCategorySources()]'.length;
    const closeIdx = content.indexOf('];', afterLast);
    if (closeIdx < 0) {
        console.log('❌ بسته شدن sourceActions پیدا نشد');
        process.exit(1);
    }
    
    // نقطه درج: بعد از "];"
    const insertAt = closeIdx + 2;
    const insertion = '\n  const actions=[...sourceActions];';
    content = content.substring(0, insertAt) + insertion + content.substring(insertAt);
    console.log('✅ const actions=[...sourceActions]; اضافه شد در موقعیت ' + insertAt);
}

fs.writeFileSync(file, content, 'utf8');
console.log('✅ app.js به‌روزرسانی شد');

// ۳. آپدیت نسخه SW
const swFile = 'naghme/sw.js';
let swContent = fs.readFileSync(swFile, 'utf8');
swContent = swContent.replace(/naghme-v[0-9.]+[a-zA-Z0-9-]*/g, 'naghme-v3.3.5-fix-actions');
fs.writeFileSync(swFile, swContent, 'utf8');
console.log('✅ sw.js آپدیت شد به naghme-v3.3.5-fix-actions');
