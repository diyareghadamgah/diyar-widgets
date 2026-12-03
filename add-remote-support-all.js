const fs = require('fs');
const path = require('path');
const appFile = path.join(__dirname, 'naghme', 'app.js');

try {
    let js = fs.readFileSync(appFile, 'utf8');

    // حذف کد ریموت قبلی (اگر وجود دارد)
    js = js.replace(/\/\/ --- NAGHME_REMOTE_SUPPORT ---[\s\S]*?\/\/ --- END NAGHME_REMOTE_SUPPORT ---/g, '');

    // اضافه کردن کد کامل ریموت برای همه بخش‌ها
    const remoteCode = `
// --- NAGHME_REMOTE_SUPPORT_ALL ---
// پشتیبانی از ریموت کنترل (D-Pad) برای همه بخش‌های نغمه
(function() {
    'use strict';
    
    function getActiveSection() {
        if (document.getElementById('iptvPage') && !document.getElementById('iptvPage').hidden) return 'tv';
        if (document.getElementById('radioPage') && !document.getElementById('radioPage').hidden) return 'radio';
        if (document.getElementById('videoPage') && !document.getElementById('videoPage').hidden) return 'video';
        return 'music';
    }
    
    function getFocusableItems(selector) {
        return Array.from(document.querySelectorAll(selector)).filter(el => !el.hidden && el.offsetParent !== null);
    }
    
    function moveFocus(items, direction) {
        if (items.length === 0) return;
        const active = document.activeElement;
        let idx = items.indexOf(active);
        if (idx < 0) idx = 0;
        else {
            idx += direction;
            if (idx < 0) idx = 0;
            if (idx >= items.length) idx = items.length - 1;
        }
        items[idx].focus();
        items[idx].scrollIntoView({ block: 'nearest', behavior: 'smooth' });
    }
    
    function clickActive() {
        const active = document.activeElement;
        if (active && active !== document.body && (active.tagName === 'BUTTON' || active.tagName === 'A' || active.classList.contains('radio-station') || active.classList.contains('iptv-channel-card') || active.classList.contains('video-item'))) {
            active.click();
            return true;
        }
        return false;
    }
    
    document.addEventListener('keydown', function(event) {
        const section = getActiveSection();
        
        // تلویزیون (IPTV)
        if (section === 'tv') {
            const cards = getFocusableItems('[data-a="iptvplay"]');
            if (event.key === 'ArrowDown') { event.preventDefault(); moveFocus(cards, 1); }
            else if (event.key === 'ArrowUp') { event.preventDefault(); moveFocus(cards, -1); }
            else if (event.key === 'Enter') { event.preventDefault(); clickActive(); }
        }
        // رادیو
        else if (section === 'radio') {
            const stations = getFocusableItems('#radioStations .radio-station');
            if (event.key === 'ArrowDown') { event.preventDefault(); moveFocus(stations, 1); }
            else if (event.key === 'ArrowUp') { event.preventDefault(); moveFocus(stations, -1); }
            else if (event.key === 'Enter') { event.preventDefault(); clickActive(); }
        }
        // ویدیو
        else if (section === 'video') {
            const items = getFocusableItems('.video-item');
            if (event.key === 'ArrowDown') { event.preventDefault(); moveFocus(items, 1); }
            else if (event.key === 'ArrowUp') { event.preventDefault(); moveFocus(items, -1); }
            else if (event.key === 'Enter') { event.preventDefault(); clickActive(); }
        }
        // موزیک (پیش‌فرض)
        else {
            const items = getFocusableItems('.song-row, .card, .nav-item');
            if (event.key === 'ArrowDown') { event.preventDefault(); moveFocus(items, 1); }
            else if (event.key === 'ArrowUp') { event.preventDefault(); moveFocus(items, -1); }
            else if (event.key === 'Enter') { event.preventDefault(); clickActive(); }
        }
    });
    
    // اضافه کردن استایل فوکوس
    const style = document.createElement('style');
    style.textContent = \`
        :focus {
            outline: 3px solid #10b981 !important;
            outline-offset: 2px !important;
            border-radius: 4px !important;
        }
        .radio-station:focus, .iptv-channel-card:focus, .video-item:focus {
            background: rgba(16, 185, 129, 0.15) !important;
        }
    \`;
    document.head.appendChild(style);
    
    console.log('[Remote] D-Pad support loaded for all sections');
})();
// --- END NAGHME_REMOTE_SUPPORT_ALL ---
`;

    js += remoteCode;
    fs.writeFileSync(appFile, js);
    console.log('✅ پشتیبانی ریموت برای همه بخش‌ها اضافه شد');
    console.log('   - تلویزیون (IPTV)');
    console.log('   - رادیو');
    console.log('   - ویدیو');
    console.log('   - موزیک');
} catch (e) {
    console.error('❌ خطا:', e.message);
}
