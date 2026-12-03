const fs = require('fs');
const file = 'naghme/app.js';
let js = fs.readFileSync(file, 'utf8');

if (!js.includes('// --- NAGHME_REMOTE_DEBUG ---')) {
    const debugCode = `
// --- NAGHME_REMOTE_DEBUG ---
document.addEventListener('keydown', function(event) {
    const debugBox = document.getElementById('iptvStatus') || document.getElementById('radioStatus');
    if (debugBox) {
        debugBox.textContent = 'DEBUG: key=' + event.key + ' code=' + event.keyCode + ' focus=' + (document.activeElement ? document.activeElement.tagName + '.' + document.activeElement.className : 'none');
    }
    console.log('[REMOTE DEBUG]', event.key, event.keyCode, document.activeElement);
}, true);
// --- END NAGHME_REMOTE_DEBUG ---
`;
    fs.writeFileSync(file, js + debugCode);
    console.log('✅ کد دیباگ ریموت اضافه شد');
} else {
    console.log('ℹ از قبل وجود دارد');
}
