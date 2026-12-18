const fs = require('fs');
const file = 'naghme/app.js';
let content = fs.readFileSync(file, 'utf8');

if (content.includes('NAGHME DIRECT CHANNELS MANAGER')) {
    console.log('ℹ️ از قبل اعمال شده');
    process.exit(0);
}

const marker = 'async function manageIPTVPlaylist(){';
if (!content.includes(marker)) {
    console.log('❌ manageIPTVPlaylist پیدا نشد');
    process.exit(1);
}

const funcsCode = `
// ==========================================
// NAGHME DIRECT CHANNELS MANAGER
// ==========================================
async function toggleDirectChannel(key) {
    await restoreImportedIPTV();
    const dkey = 'direct:' + key;
    const wasDisabled = IPTV_IMPORTED.disabled.has(dkey);
    if (wasDisabled) {
        IPTV_IMPORTED.disabled.delete(dkey);
    } else {
        IPTV_IMPORTED.disabled.add(dkey);
    }
    await kvSet('iptvDisabledImports', [...IPTV_IMPORTED.disabled]);
    IPTV.channels = IPTV.channels.filter(c => c.key !== key);
    if (wasDisabled) {
        const channel = IPTV_IMPORTED.channels.find(c => c.key === key);
        if (channel) {
            IPTV.channels = mergeIPTVChannels([...IPTV.channels, channel]);
        }
    }
    IPTV.sig = ''; IPTV.chipSig = '';
    renderIPTV();
    toast(wasDisabled ? 'شبکه فعال شد.' : 'شبکه غیرفعال شد.');
}

async function manageDirectChannels() {
    await restoreImportedIPTV();
    const directs = IPTV_IMPORTED.channels.filter(c => String(c.key || '').startsWith('direct|'));
    if (!directs.length) {
        toast('شبکه دستی اضافه نشده است. از «افزودن شبکه با نشانی مستقیم» استفاده کنید.');
        return;
    }
    const actions = directs.map(ch => {
        const dkey = 'direct:' + ch.key;
        const isDisabled = IPTV_IMPORTED.disabled.has(dkey);
        const nm = ch.name || 'شبکه';
        return [
            (isDisabled ? '▶️ فعال‌کردن' : '⏸ غیرفعال‌کردن') + ' «' + nm + '»',
            async () => {
                await toggleDirectChannel(ch.key);
                await manageDirectChannels();
            }
        ];
    });
    actions.push(['🔙 بازگشت', () => {}]);
    sheet('شبکه‌های دستی (' + fa(directs.length) + ')', actions, 'شبکه‌های اضافه‌شده با نشانی مستقیم. غیرفعال‌سازی موقتی است.');
}

`;

let newContent = content.replace(marker, funcsCode + marker);

// پیدا کردن انتهای sourceActions با شمارش براکت‌ها
const saStart = newContent.indexOf('const sourceActions=[');
if (saStart < 0) {
    console.log('❌ sourceActions پیدا نشد');
    process.exit(1);
}

let depth = 0;
let i = saStart + 'const sourceActions='.length;
for (; i < newContent.length; i++) {
    const ch = newContent[i];
    if (ch === '[') depth++;
    else if (ch === ']') {
        depth--;
        if (depth === 0) break;
    }
}

if (depth !== 0) {
    console.log('❌ بسته شدن sourceActions پیدا نشد');
    process.exit(1);
}

const insertion = "\n    ['📁 مدیریت شبکه‌های دستی (' + fa(directCount) + ')', () => manageDirectChannels()],";
newContent = newContent.substring(0, i) + insertion + newContent.substring(i);

fs.writeFileSync(file, newContent, 'utf8');
console.log('✅ توابع شبکه‌های دستی اضافه شد');
console.log('✅ دکمه «📁 مدیریت شبکه‌های دستی» به sourceActions اضافه شد');

const swFile = 'naghme/sw.js';
let swContent = fs.readFileSync(swFile, 'utf8');
swContent = swContent.replace(/naghme-v[0-9.]+[a-zA-Z0-9-]*/g, 'naghme-v3.3.8-direct-channels-toggle');
fs.writeFileSync(swFile, swContent, 'utf8');
console.log('✅ sw.js آپدیت شد');
