const fs = require('fs');
const path = require('path');
const appFile = path.join(__dirname, 'naghme', 'app.js');

try {
    let js = fs.readFileSync(appFile, 'utf8');

    // حذف کد tabindex قبلی
    js = js.replace(/\/\/ --- NAGHME_TABINDEX_FIX ---[\s\S]*?\/\/ --- END NAGHME_TABINDEX_FIX ---/g, '');

    const fixCode = `
// --- NAGHME_TABINDEX_FIX ---
// اضافه کردن tabindex به همه آیتم‌های قابل فوکوس + ریموت برای همه بخش‌ها
(function() {
    'use strict';
    
    // آیتم‌های قابل فوکوس در همه بخش‌ها
    const SELECTORS = [
        '#radioStations .radio-station',      // رادیو
        '#iptvResults [data-a="iptvplay"]',   // تلویزیون (کانال‌ها)
        '#tvChips button',                    // دسته‌بندی‌های TV
        '.video-item',                        // ویدیو
        '.song-row',                          // آهنگ‌ها
        '.card',                              // کارت‌ها
        '#nav button',                        // نوار ناوبری
        'button',                             // همه دکمه‌ها
        'a',                                  // لینک‌ها
        'input',                              // ورودی‌ها
        'select'                              // انتخاب‌ها
    ];
    
    function applyTabindex() {
        SELECTORS.forEach(sel => {
            document.querySelectorAll(sel).forEach(el => {
                if (!el.hasAttribute('tabindex') && !el.disabled && !el.hidden) {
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
    
    // بعد از هر تغییر DOM دوباره اعمال کن (چون ChatGPT با render() محتوا را بازسازی می‌کند)
    const observer = new MutationObserver(() => {
        clearTimeout(window.__tabindexTimer);
        window.__tabindexTimer = setTimeout(applyTabindex, 50);
    });
    if (document.body) {
        observer.observe(document.body, { childList: true, subtree: true });
    }
    
    // هندلر اصلی ریموت (D-Pad)
    function getActiveSection() {
        if (document.getElementById('tvpage') && !document.getElementById('tvpage').hidden) return 'tv';
        if (document.getElementById('radioPage') && !document.getElementById('radioPage').hidden) return 'radio';
        if (document.getElementById('videoPage') && !document.getElementById('videoPage').hidden) return 'video';
        return 'music';
    }
    
    function getItems(section) {
        if (section === 'tv') return Array.from(document.querySelectorAll('#iptvResults [data-a="iptvplay"]'));
        if (section === 'radio') return Array.from(document.querySelectorAll('#radioStations .radio-station'));
        if (section === 'video') return Array.from(document.querySelectorAll('.video-item'));
        return Array.from(document.querySelectorAll('.song-row, .card'));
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
        items[idx].scrollIntoView({ block: 'center', behavior: 'smooth' });
    }
    
    document.addEventListener('keydown', function(event) {
        applyTabindex();
        const section = getActiveSection();
        const items = getItems(section);
        
        if (event.key === 'ArrowDown') {
            event.preventDefault();
            moveFocus(items, 1);
        } else if (event.key === 'ArrowUp') {
            event.preventDefault();
            moveFocus(items, -1);
        } else if (event.key === 'Enter') {
            event.preventDefault();
            const active = document.activeElement;
            if (active && active !== document.body) {
                active.click();
            }
        }
    }, true);
    
    // استایل فوکوس
    const style = document.createElement('style');
    style.textContent = \`
        *:focus {
            outline: 3px solid #10b981 !important;
            outline-offset: 2px !important;
            border-radius: 4px !important;
            background: rgba(16, 185, 129, 0.15) !important;
        }
    \`;
    if (!document.getElementById('naghme-focus-style')) {
        style.id = 'naghme-focus-style';
        document.head.appendChild(style);
    }
    
    console.log('[Remote] D-Pad + tabindex loaded for all sections');
})();
// --- END NAGHME_TABINDEX_FIX ---
`;

    js += fixCode;
    fs.writeFileSync(appFile, js);
    console.log('✅ tabindex + ریموت برای همه بخش‌ها اضافه شد');
} catch (e) {
    console.error('❌ خطا:', e.message);
}
