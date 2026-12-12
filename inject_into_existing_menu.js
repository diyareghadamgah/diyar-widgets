const fs = require('fs');

const jsFile = 'naghme/app.js';
let jsContent = fs.readFileSync(jsFile, 'utf8');

// ==========================================
// ۱. پاکسازی کامل کدهای قبلی
// ==========================================
const cleanMarker = '// ==========================================\n// NAGHME COMPLETE PLAYLIST MANAGER';
let cleanIndex = jsContent.indexOf(cleanMarker);
if (cleanIndex !== -1) {
    jsContent = jsContent.substring(0, cleanIndex);
}

// ==========================================
// ۲. کدهای جدید تزریق در منوی موجود
// ==========================================
const newJsCode = `
// ==========================================
// NAGHME PLAYLIST INTEGRATION (v3.1.0)
// ==========================================

function getPlaylists() {
    let lists = localStorage.getItem('naghme_playlists');
    if (!lists) {
        let defaultList = [{ id: 1, name: "پیش‌فرض (IPTV-org)", url: "https://iptv-org.github.io/iptv/index.m3u" }];
        localStorage.setItem('naghme_playlists', JSON.stringify(defaultList));
        localStorage.setItem('naghme_active_playlist', defaultList[0].url);
        return defaultList;
    }
    return JSON.parse(lists);
}

function getActivePlaylistUrl() {
    var active = localStorage.getItem('naghme_active_playlist');
    if (active && active.trim() !== '') return active;
    return 'https://iptv-org.github.io/iptv/index.m3u';
}

// تغییر موقت تابع fetch برای اعمال لیست فعال
const originalFetch = window.fetch;
window.fetch = function(url, options) {
    if (typeof url === 'string' && url.includes('iptv-org.github.io')) {
        var newUrl = getActivePlaylistUrl();
        if (url !== newUrl && !url.includes(newUrl)) {
            url = newUrl;
        }
    }
    return originalFetch.apply(this, arguments);
};

// ساخت HTML بخش مدیریت لیست‌ها
function getPlaylistHtml() {
    const lists = getPlaylists();
    const activeUrl = localStorage.getItem('naghme_active_playlist') || '';
    
    let listItemsHtml = '';
    lists.forEach(function(item) {
        let isActive = (item.url === activeUrl);
        let borderStyle = isActive ? '2px solid #4e9f3d' : '1px solid #333';
        let activeBadge = isActive ? '<span style="color: #4e9f3d; font-size: 12px; margin-right: 10px;">(فعال ✅)</span>' : '';

        listItemsHtml += '<div style="border: ' + borderStyle + '; padding: 10px; margin-bottom: 10px; border-radius: 8px; display: flex; justify-content: space-between; align-items: center; background: #0f3460;">' +
            '<div style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 60%;">' +
                '<strong style="color: white;">' + item.name + '</strong> ' + activeBadge + '<br>' +
                '<small style="color: #aaa;">' + item.url + '</small>' +
            '</div>' +
            '<div style="display: flex; gap: 5px;">' +
                (!isActive ? '<button onclick="setActivePlaylist(' + item.id + ')" style="background: #4e9f3d; color: white; border: none; padding: 5px 10px; border-radius: 5px; cursor: pointer;">فعال</button>' : '') +
                '<button onclick="deletePlaylist(' + item.id + ')" style="background: #e94560; color: white; border: none; padding: 5px 10px; border-radius: 5px; cursor: pointer;">حذف</button>' +
            '</div>' +
        '</div>';
    });

    return \`
    <div id="naghme-injected-playlist-section" style="margin-top: 20px; padding-top: 20px; border-top: 2px dashed #444;">
        <h3 style="color: #ffd700; margin-bottom: 15px;">📺 مدیریت لیست‌های پخش</h3>
        <div style="margin-bottom: 15px;">\${listItemsHtml}</div>
        
        <div style="display: flex; gap: 10px; flex-wrap: wrap;">
            <input type="text" id="new-pl-name" placeholder="نام لیست" style="flex: 1; padding: 10px; border-radius: 5px; border: 1px solid #444; background: #0f3460; color: white;">
            <input type="text" id="new-pl-url" placeholder="آدرس M3U" style="flex: 2; padding: 10px; border-radius: 5px; border: 1px solid #444; background: #0f3460; color: white;">
            <button onclick="addNewPlaylist()" style="background: #4e9f3d; color: white; border: none; padding: 10px 20px; border-radius: 5px; cursor: pointer;">➕ افزودن</button>
        </div>
    </div>
    \`;
}

window.addNewPlaylist = function() {
    const name = document.getElementById('new-pl-name').value.trim();
    const url = document.getElementById('new-pl-url').value.trim();
    if (!name || !url) { alert("نام و آدرس را وارد کنید."); return; }

    let lists = getPlaylists();
    let newId = lists.length > 0 ? Math.max(...lists.map(l => l.id)) + 1 : 1;
    lists.push({ id: newId, name: name, url: url });
    localStorage.setItem('naghme_playlists', JSON.stringify(lists));
    
    // بازسازی بخش تزریق شده بدون بستن منو
    document.getElementById('naghme-injected-playlist-section').outerHTML = getPlaylistHtml();
    alert("لیست اضافه شد.");
};

window.deletePlaylist = function(id) {
    if (!confirm("حذف شود؟")) return;
    let lists = getPlaylists().filter(l => l.id !== id);
    localStorage.setItem('naghme_playlists', JSON.stringify(lists));
    document.getElementById('naghme-injected-playlist-section').outerHTML = getPlaylistHtml();
};

window.setActivePlaylist = function(id) {
    let lists = getPlaylists();
    let target = lists.find(l => l.id === id);
    if (target) {
        localStorage.setItem('naghme_active_playlist', target.url);
        alert("لیست فعال شد. صفحه مجدداً بارگذاری می‌شود.");
        window.location.reload();
    }
};

// ==========================================
// ۳. تزریق به منوی موجود (با MutationObserver)
// ==========================================
// ما منتظر می‌مانیم تا کاربر دکمه تنظیمات را بزند و منوی اصلی باز شود
const observer = new MutationObserver(function(mutations) {
    mutations.forEach(function(mutation) {
        if (mutation.addedNodes.length) {
            // پیدا کردن منوی باز شده (با جستجوی متن "بررسی سلامت منابع IPTV")
            var menuItems = Array.from(document.querySelectorAll('div, button')).filter(el => 
                el.innerText && el.innerText.includes('بررسی سلامت منابع IPTV')
            );
            
            if (menuItems.length > 0) {
                var existingMenuContainer = menuItems[0].parentNode;
                // اگر هنوز بخش ما را اضافه نکرده‌ایم
                if (!document.getElementById('naghme-injected-playlist-section') && existingMenuContainer) {
                    var wrapper = document.createElement('div');
                    wrapper.innerHTML = getPlaylistHtml();
                    // اضافه کردن به انتهای منوی موجود
                    existingMenuContainer.appendChild(wrapper.firstElementChild);
                }
            }
        }
    });
});

// شروع رصد کردن تغییرات صفحه
observer.observe(document.body, { childList: true, subtree: true });


// ==========================================
// ۴. لیست کشویی در صفحه تلویزیون
// ==========================================
function injectInlineSelector() {
    if (document.getElementById('inline-playlist-selector')) return;
    
    // پیدا کردن نوار جستجو برای قرار دادن لیست زیر آن
    var searchInput = document.querySelector('input[placeholder*="جستجو"]');
    if (!searchInput) return;

    var container = document.createElement('div');
    container.style.cssText = 'padding: 10px 15px; display: flex; justify-content: center; width: 100%; box-sizing: border-box;';
    
    var lists = getPlaylists();
    var activeUrl = localStorage.getItem('naghme_active_playlist') || lists[0].url;

    var select = document.createElement('select');
    select.id = 'inline-playlist-selector';
    select.style.cssText = 'padding: 10px; border-radius: 8px; background: #16213e; color: white; border: 2px solid #4e9f3d; font-family: inherit; font-size: 14px; width: 90%; max-width: 500px; text-align: center; direction: rtl;';

    lists.forEach(function(item) {
        var option = document.createElement('option');
        option.value = item.url;
        option.text = '📡 ' + item.name;
        if (item.url === activeUrl) option.selected = true;
        select.appendChild(option);
    });

    select.onchange = function() {
        localStorage.setItem('naghme_active_playlist', this.value);
        alert("در حال بارگذاری کانال‌های جدید...");
        window.location.reload();
    };

    container.appendChild(select);
    // قرار دادن لیست درست زیر نوار جستجو
    searchInput.parentNode.insertBefore(container, searchInput.nextSibling);
}

// اجرای تزریق لیست کشویی بعد از لود
setInterval(injectInlineSelector, 2000); // هر ۲ ثانیه چک میکند تا اگر صفحه تلویزیون باز شد، لیست را اضافه کند

// ==========================================
`;

jsContent += newJsCode;
fs.writeFileSync(jsFile, jsContent, 'utf8');
console.log("✅ اسکریپت تزریق در منوی موجود با موفقیت اعمال شد.");

// آپدیت نسخه sw.js
const swFile = 'naghme/sw.js';
let swContent = fs.readFileSync(swFile, 'utf8');
swContent = swContent.replace(/naghme-v[0-9.]+[a-zA-Z0-9-]*/g, 'naghme-v3.1.0-injected-menu');
fs.writeFileSync(swFile, swContent, 'utf8');
console.log("✅ نسخه sw.js آپدیت شد.");
