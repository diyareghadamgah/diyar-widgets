const fs = require('fs');
const jsFile = 'naghme/app.js';
let content = fs.readFileSync(jsFile, 'utf8');

// ۱. پاک کردن تمام کدهای تنظیمات قبلی (از NAGHME SETTINGS MANAGER تا انتها یا تا کدهای دیگر)
const startMarker = "// ==========================================\n// NAGHME SETTINGS MANAGER";
const startIndex = content.indexOf(startMarker);
if (startIndex !== -1) {
    // پیدا کردن انتهای کدهای تنظیمات (جایی که کدهای دیگر شروع می‌شوند)
    // برای اطمینان، از یک نشانگر دیگر استفاده می‌کنیم
    let endIndex = content.indexOf("// ==========================================\n// NAGHME NATIVE FOCUS", startIndex);
    if (endIndex === -1) endIndex = content.length;
    content = content.substring(0, startIndex) + content.substring(endIndex);
}
// پاک کردن کدهای دکمه بالای صفحه هم اگر مونده باشد
const navMarker = "// ==========================================\n// NAGHME TOP NAV SETTINGS BUTTON";
const navIndex = content.indexOf(navMarker);
if (navIndex !== -1) {
    content = content.substring(0, navIndex);
}

// ۲. کدهای جدید و تمیز
const newSettingsCode = `
// ==========================================
// NAGHME SETTINGS & PLAYLIST MANAGER (v2.3.85)
// ==========================================
function getActivePlaylistUrl() {
    var active = localStorage.getItem('naghme_active_playlist');
    if (active && active.trim() !== '') {
        return active;
    }
    return 'https://iptv-org.github.io/iptv/index.m3u'; // پیش‌فرض
}

// تغییر موقت (Monkey Patch) تابع fetch برای استفاده از لیست فعال
const originalFetch = window.fetch;
window.fetch = function(url, options) {
    if (typeof url === 'string' && url.includes('iptv-org.github.io')) {
        var newUrl = getActivePlaylistUrl();
        // اگر لیست فعال با پیش‌فرض فرق داشت، آدرس را عوض کن
        if (!url.includes(newUrl)) {
            console.log("Fetch intercepted: Using active playlist -> " + newUrl);
            url = newUrl;
        }
    }
    return originalFetch.apply(this, arguments);
};

function openSettings() {
    document.getElementById('naghme-settings-modal').style.display = 'block';
    renderPlaylists();
}

function closeSettings() {
    document.getElementById('naghme-settings-modal').style.display = 'none';
}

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

function renderPlaylists() {
    const container = document.getElementById('playlists-container');
    if (!container) return;
    const lists = getPlaylists();
    const activeUrl = localStorage.getItem('naghme_active_playlist') || '';

    let html = '';
    lists.forEach(function(item) {
        let isActive = (item.url === activeUrl);
        let borderStyle = isActive ? '2px solid #4e9f3d' : '1px solid #333';
        let activeBadge = isActive ? '<span style="color: #4e9f3d; font-size: 12px; margin-right: 10px;">(فعال ✅)</span>' : '';

        html += '<div style="border: ' + borderStyle + '; padding: 10px; margin-bottom: 10px; border-radius: 8px; display: flex; justify-content: space-between; align-items: center; background: #0f3460;">' +
            '<div style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 70%;">' +
                '<strong>' + item.name + '</strong> ' + activeBadge + '<br>' +
                '<small style="color: #aaa;">' + item.url + '</small>' +
            '</div>' +
            '<div style="display: flex; gap: 5px;">' +
                (!isActive ? '<button onclick="setActivePlaylist(' + item.id + ')" style="background: #4e9f3d; color: white; border: none; padding: 5px 10px; border-radius: 5px; cursor: pointer;">فعال‌سازی</button>' : '') +
                '<button onclick="deletePlaylist(' + item.id + ')" style="background: #e94560; color: white; border: none; padding: 5px 10px; border-radius: 5px; cursor: pointer;">حذف</button>' +
            '</div>' +
        '</div>';
    });
    container.innerHTML = html;
}

function addPlaylist() {
    const nameInput = document.getElementById('new-pl-name');
    const urlInput = document.getElementById('new-pl-url');
    const name = nameInput.value.trim();
    const url = urlInput.value.trim();

    if (!name || !url) {
        alert("لطفاً نام و آدرس لیست را وارد کنید.");
        return;
    }

    let lists = getPlaylists();
    let newId = lists.length > 0 ? Math.max(...lists.map(l => l.id)) + 1 : 1;
    lists.push({ id: newId, name: name, url: url });
    
    localStorage.setItem('naghme_playlists', JSON.stringify(lists));
    nameInput.value = '';
    urlInput.value = '';
    renderPlaylists();
}

function deletePlaylist(id) {
    if (!confirm("حذف شود؟")) return;
    let lists = getPlaylists();
    lists = lists.filter(l => l.id !== id);
    localStorage.setItem('naghme_playlists', JSON.stringify(lists));
    renderPlaylists();
}

function setActivePlaylist(id) {
    let lists = getPlaylists();
    let target = lists.find(l => l.id === id);
    if (target) {
        localStorage.setItem('naghme_active_playlist', target.url);
        renderPlaylists();
        alert("لیست فعال شد. برنامه را ببندید و دوباره باز کنید.");
    }
}

// اضافه کردن دکمه تنظیمات به نوار بالا (سمت راست کنار بخش‌ها)
window.addEventListener('load', function() {
    setTimeout(function() {
        // حذف دکمه شناور قبلی اگر وجود دارد
        var oldFab = document.querySelector('button[style*="bottom: 20px"]');
        if (oldFab) oldFab.remove();

        // پیدا کردن نوار بالا و دکمه بخش‌ها
        var navHeader = document.querySelector('header') || document.querySelector('.top-bar');
        var menuButton = Array.from(document.querySelectorAll('button, div')).find(el => el.innerText.includes('بخش‌ها'));
        
        if (!document.getElementById('top-settings-btn')) {
            var btn = document.createElement('button');
            btn.id = 'top-settings-btn';
            btn.innerHTML = '⚙️ تنظیمات';
            btn.style.cssText = 'background: #4e9f3d; color: white; border: none; padding: 8px 15px; border-radius: 20px; font-size: 14px; cursor: pointer; font-family: inherit; margin-left: 10px;';
            btn.onclick = openSettings;
            
            if (menuButton && menuButton.parentNode) {
                menuButton.parentNode.insertBefore(btn, menuButton);
            } else if (navHeader) {
                navHeader.appendChild(btn);
            }
        }
    }, 1000);
});
// ==========================================
`;

content += newSettingsCode;
fs.writeFileSync(jsFile, content, 'utf8');
console.log("✅ کدهای تنظیمات پاکسازی و به درستی جایگزین شدند. دکمه شناور حذف شد.");

// ۳. آپدیت sw.js
const swFile = 'naghme/sw.js';
let swContent = fs.readFileSync(swFile, 'utf8');
swContent = swContent.replace(/naghme-v[0-9.]+[a-zA-Z0-9-]*/g, 'naghme-v2.3.85-fixed-settings');
fs.writeFileSync(swFile, swContent, 'utf8');
console.log("✅ نسخه sw.js آپدیت شد.");
