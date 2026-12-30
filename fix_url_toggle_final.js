const fs = require('fs');
const file = 'naghme/app.js';
let content = fs.readFileSync(file, 'utf8');

if (content.includes('iptvSavedUrl')) {
    console.log('ℹ️ فیکس URL toggle از قبل اعمال شده');
    process.exit(0);
}

const oldLine = "  ['🗑 غیرفعال‌کردن موقت فهرست اینترنتی فعلی',()=>{if(!IPTV.url)return toast('فهرست اینترنتی فعالی وجود ندارد.');if(confirm('فهرست اینترنتی فعلی موقتاً غیرفعال شود؟ فایل‌ها و شبکه‌های واردشده باقی می‌مانند.'))setIPTVPlaylistUrl('')}],";

if (!content.includes(oldLine)) {
    console.log('❌ خط قدیمی پیدا نشد. شاید شکل متفاوتی دارد.');
    process.exit(1);
}

const newLines = `  ...(IPTV.url ? [
    ['⏸ غیرفعال‌کردن موقت فهرست اینترنتی فعلی', async () => {
      if (!confirm('فهرست اینترنتی فعلی موقتاً غیرفعال شود؟ آدرس حفظ می‌شود و برای فعال‌سازی مجدد نیازی به وارد کردن مجدد نیست.')) return;
      await kvSet('iptvSavedUrl', IPTV.url);
      setIPTVPlaylistUrl('');
    }]
  ] : (await kvGet('iptvSavedUrl').catch(() => '') ? [
    ['▶️ فعال‌کردن فهرست اینترنتی ذخیره‌شده', async () => {
      const saved = await kvGet('iptvSavedUrl').catch(() => '');
      if (!saved) return;
      setIPTVPlaylistUrl(saved);
      await kvSet('iptvSavedUrl', '');
    }]
  ] : [])),`;

content = content.replace(oldLine, newLines);
fs.writeFileSync(file, content, 'utf8');
console.log('✅ toggle غیرمخرب برای فهرست اینترنتی اضافه شد');

const swFile = 'naghme/sw.js';
let swContent = fs.readFileSync(swFile, 'utf8');
swContent = swContent.replace(/naghme-v[0-9.]+[a-zA-Z0-9-]*/g, 'naghme-v3.3.13-final-clean');
fs.writeFileSync(swFile, swContent, 'utf8');
console.log('✅ sw.js → naghme-v3.3.13-final-clean');
