const fs = require('fs');

// ۱. اضافه کردن HTML به index.html
const htmlFile = 'naghme/index.html';
let htmlContent = fs.readFileSync(htmlFile, 'utf8');

const settingsHtml = `
<!-- NAGHME SETTINGS UI -->
<div id="naghme-settings-modal" style="display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: #1a1a2e; z-index: 10000; overflow-y: auto; color: white; padding: 20px; box-sizing: border-box; font-family: Tahoma, sans-serif;">
    <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #333; padding-bottom: 15px; margin-bottom: 20px;">
        <h2 style="margin: 0; color: #ffd700;">⚙️ تنظیمات</h2>
        <button onclick="closeSettings()" style="background: #e94560; color: white; border: none; padding: 8px 15px; border-radius: 5px; cursor: pointer; font-size: 16px;">بستن ✖</button>
    </div>

    <div style="background: #16213e; padding: 15px; border-radius: 10px; margin-bottom: 20px;">
        <h3 style="margin-top: 0; color: #4e9f3d;">📺 لیست‌های پخش (Playlists)</h3>
        <div id="playlists-container" style="margin-bottom: 15px;"></div>
        
        <div style="display: flex; gap: 10px; flex-wrap: wrap;">
            <input type="text" id="new-pl-name" placeholder="نام لیست (مثلاً: فارسی)" style="flex: 1; padding: 10px; border-radius: 5px; border: 1px solid #444; background: #0f3460; color: white;">
            <input type="text" id="new-pl-url" placeholder="آدرس M3U (مثلاً: https://...)" style="flex: 2; padding: 10px; border-radius: 5px; border: 1px solid #444; background: #0f3460; color: white;">
            <button onclick="addPlaylist()" style="background: #4e9f3d; color: white; border: none; padding: 10px 20px; border-radius: 5px; cursor: pointer;">➕ افزودن</button>
        </div>
    </div>
</div>
`;

if (!htmlContent.includes('id="naghme-settings-modal"')) {
    htmlContent = htmlContent.replace('</body>', settingsHtml + '\n</body>');
    fs.writeFileSync(htmlFile, htmlContent, 'utf8');
    console.log("✅ HTML منوی تنظیمات اضافه شد.");
}

// ۲. اضافه کردن کدهای JS به app.js
const jsFile = 'naghme/app.js';
let jsContent = fs.readFileSync(jsFile, 'utf8');

const settingsJs = `
// ==========================================
// NAGHME SETTINGS MANAGER (v2.3.83)
// ==========================================
function getPlaylists() {
    let lists = localStorage.getItem('naghme_playlists');
    if (!lists) {
        // لیست پیش‌فرض
        let defaultList = [{ id: 1, name: "پیش‌فرض (IPTV-org)", url: "https://iptv-org.github.io/iptv/index.m3u" }];
        localStorage.setItem('naghme_playlists', JSON.stringify(defaultList));
        localStorage.setItem('naghme_active_playlist', defaultList[0].url);
        return defaultList;
    }
    return JSON.parse(lists);
}

function openSettings() {
    document.getElementById('naghme-settings-modal').style.display = 'block';
    renderPlaylists();
}

function closeSettings() {
    document.getElementById('naghme-settings-modal').style.display = 'none';
}

function renderPlaylists() {
    const container = document.getElementById('playlists-container');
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
    alert("لیست با موفقیت اضافه شد.");
}

function deletePlaylist(id) {
    if (!confirm("آیا از حذف این لیست مطمئن هستید؟")) return;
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
        alert("لیست '" + target.name + "' فعال شد. لطفاً برنامه را یک بار ببندید و باز کنید تا کانال‌ها لود شوند.");
    }
}

// اضافه کردن دکمه تنظیمات به بالای صفحه (اگر دکمه‌ای وجود نداشت)
window.addEventListener('load', function() {
    setTimeout(function() {
        // تلاش برای پیدا کردن دکمه تنظیمات فعلی
        let existingSettingsBtn = document.querySelector('button[onclick*="settings"], .settings-btn, #btn-settings');
        if (existingSettingsBtn) {
            existingSettingsBtn.onclick = openSettings;
        } else {
            // اگر پیدا نشد، یک دکمه شناور اضافه میکنیم
            let fab = document.createElement('button');
            fab.innerText = '⚙️';
            fab.style.cssText = 'position: fixed; bottom: 20px; right: 20px; z-index: 9999; background: #4e9f3d; color: white; border: none; border-radius: 50%; width: 60px; height: 60px; font-size: 24px; cursor: pointer; box-shadow: 0 4px 10px rgba(0,0,0,0.5);';
            fab.onclick = openSettings;
            document.body.appendChild(fab);
        }
    }, 2000);
});
// ==========================================
`;

jsContent += settingsJs;
fs.writeFileSync(jsFile, jsContent, 'utf8');
console.log("✅ کدهای مدیریت لیست‌های پخش به app.js اضافه شد.");

// ۳. آپدیت sw.js
const swFile = 'naghme/sw.js';
let swContent = fs.readFileSync(swFile, 'utf8');
swContent = swContent.replace(/naghme-v[0-9.]+[a-zA-Z0-9-]*/g, 'naghme-v2.3.83-settings-playlists');
fs.writeFileSync(swFile, swContent, 'utf8');
console.log("✅ نسخه sw.js آپدیت شد.");
