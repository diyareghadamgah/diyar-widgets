const fs = require('fs');
const path = require('path');
const appFile = path.join(__dirname, 'naghme', 'app.js');

try {
    let js = fs.readFileSync(appFile, 'utf8');

    // اضافه کردن کد tabindex به انتهای app.js
    if (!js.includes('// --- NAGHME_TABINDEX_FIX ---')) {
        const fixCode = `

// --- NAGHME_TABINDEX_FIX ---
// اضافه کردن tabindex به همه آیتم‌های قابل فوکوس (برای ریموت)
(function() {
    'use strict';
    
    function applyTabindex() {
        const selectors = [
            '#radioStations .radio-station',
            '[data-a="iptvplay"]',
            '.video-item',
            '.song-row',
            '.card',
            '.nav-item',
            '#nav button'
        ];
        
        selectors.forEach(sel => {
            document.querySelectorAll(sel).forEach(el => {
                if (!el.hasAttribute('tabindex')) {
                    el.setAttribute('tabindex', '0');
                }
            });
        });
    }
    
    // اجرا در بارگذاری اولیه
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', applyTabindex);
    } else {
        applyTabindex();
    }
    
    // اجرای مجدد بعد از هر تغییر در DOM (چون ChatGPT با render() محتوا را بازسازی می‌کند)
    const observer = new MutationObserver(() => {
        applyTabindex();
    });
    observer.observe(document.body, { childList: true, subtree: true });
    
    // همچنین با هر کلید ریموت، tabindex را دوباره اعمال کن (برای اطمینان)
    document.addEventListener('keydown', function(e) {
        if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', 'Enter'].includes(e.key)) {
            applyTabindex();
        }
    }, true);
    
    console.log('[Tabindex] Applied to all focusable items');
})();
// --- END NAGHME_TABINDEX_FIX ---
`;

        js += fixCode;
        fs.writeFileSync(appFile, js);
        console.log('✅ tabindex به آیتم‌ها اضافه شد');
    } else {
        console.log('ℹ کد tabindex از قبل وجود دارد');
    }
} catch (e) {
    console.error('❌ خطا:', e.message);
}
