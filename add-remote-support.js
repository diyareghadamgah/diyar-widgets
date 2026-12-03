const fs = require('fs');
const path = require('path');
const appFile = path.join(__dirname, 'naghme', 'app.js');

try {
    let js = fs.readFileSync(appFile, 'utf8');

    if (!js.includes('// --- NAGHME_REMOTE_SUPPORT ---')) {
        const remoteCode = `

// --- NAGHME_REMOTE_SUPPORT ---
// پشتیبانی از ریموت کنترل (D-Pad) برای پرژکتور و مانیتور ماشین
document.addEventListener('keydown', function(event) {
    // فقط اگر روی تب رادیو هستیم
    const radioPage = document.getElementById('radioPage');
    if (!radioPage || radioPage.hidden) return;

    const stations = document.querySelectorAll('#radioStations .radio-station');
    if (stations.length === 0) return;

    // پیدا کردن ایستگاه فعلی
    let currentIndex = -1;
    stations.forEach((el, idx) => {
        if (el.classList.contains('playing')) currentIndex = idx;
    });

    switch(event.key) {
        case 'ArrowDown':
            event.preventDefault();
            if (currentIndex < stations.length - 1) {
                stations[currentIndex + 1].focus();
                stations[currentIndex + 1].scrollIntoView({ block: 'nearest' });
            }
            break;
        case 'ArrowUp':
            event.preventDefault();
            if (currentIndex > 0) {
                stations[currentIndex - 1].focus();
                stations[currentIndex - 1].scrollIntoView({ block: 'nearest' });
            }
            break;
        case 'Enter':
            event.preventDefault();
            // اگر روی یک ایستگاه فوکوس است، آن را پخش کن
            if (document.activeElement && document.activeElement.classList.contains('radio-station')) {
                document.activeElement.click();
            } else if (currentIndex >= 0) {
                // اگر فوکوس روی ایستگاه نیست، ایستگاه فعلی را پخش/توقف کن
                const playBtn = document.getElementById('radioPlayToggle');
                if (playBtn) playBtn.click();
            }
            break;
    }
});
// --- END NAGHME_REMOTE_SUPPORT ---
`;

        js += remoteCode;
        fs.writeFileSync(appFile, js);
        console.log('✅ پشتیبانی از ریموت (D-Pad) به app.js اضافه شد');
    } else {
        console.log('ℹ کد ریموت از قبل وجود دارد');
    }
} catch (e) {
    console.error('❌ خطا:', e.message);
}
