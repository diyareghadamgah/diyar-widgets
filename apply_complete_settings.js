const fs = require('fs');

const jsFile = 'naghme/app.js';
const swFile = 'naghme/sw.js';
const htmlFile = 'naghme/index.html';

let jsContent = fs.readFileSync(jsFile, 'utf8');
let htmlContent = fs.readFileSync(htmlFile, 'utf8');

// ==========================================
// ۱. پاکسازی کدهای مزاحم قبلی
// ==========================================
// هر کدی که از علامت NAGHME شروع شده را پاک میکنیم تا فایل کاملا تمیز شود
const cleanMarker = '// ==========================================\n// NAGHME';
let cleanIndex = jsContent.indexOf(cleanMarker);
if (cleanIndex !== -1) {
    jsContent = jsContent.substring(0, cleanIndex);
}

// پاک کردن دکمه شناور از HTML اگر وجود دارد
htmlContent = htmlContent.replace(/<div id="naghme-settings-modal".*?<\/div>\s*<\/div>\s*<\/div>/s, '');


// ==========================================
// ۲. اضافه کردن HTML منوی تنظیمات
// ==========================================
const settingsHtml = `
<!-- NAGHME SETTINGS UI -->
<div id="naghme-settings-modal" style="display: none; position: fixed; top: 0; left: 0; width: 100%; height: 100%; background: rgba(26, 26, 46, 0.98); z-index: 10000; overflow-y: auto; color: white; padding: 20px; box-sizing: border-box; font-family: Tahoma, sans-serif;">
    <div style="display: flex; justify-content: space-between; align-items: center; border-bottom: 1px solid #333; padding-bottom: 15px; margin-bottom: 20px;">
        <h2 style="margin: 0; color: #ffd700;">⚙️ مدیریت لیست‌های پخش</h2>
        <button onclick="document.getElementById('naghme-settings-modal').style.display='none'" style="background: #e94560; color: white; border: none; padding: 8px 15px; border-radius: 5px; cursor: pointer; font-size: 16px;">بستن ✖</button>
    </div>

    <div style="background: #16213e; padding: 15px; border-radius: 10px; margin-bottom: 20px;">
        <div id="playlists-container" style="margin-bottom: 15px;"></div>
        
        <div style="display: flex; gap: 10px; flex-wrap: wrap;">
            <input type="text" id="new-pl-name" placeholder="نام لیست (مثلاً: فارسی)" style="flex: 1; padding: 10px; border-radius: 5px; border: 1px solid #444; background: #0f3460; color: white; min-width: 150px;">
            <input type="text" id="new-pl-url" placeholder="آدرس M3U (https://...)" style="flex: 2; padding: 10px; border-radius: 5px; border: 1px solid #444; background: #0f3460; color: white; min-width: 200px;">
            <button onclick="addPlaylist()" style="background: #4e9f3d; color: white; border: none; padding: 10px 20px; border-radius: 5px; cursor: pointer;">➕ افزودن</button>
        </div>
    </div>
</div>
`;
if (!htmlContent.includes('id="naghme-settings-modal"')) {
    htmlContent = htmlContent.replace('</body>', settingsHtml + '\n</body>');
    fs.writeFileSync(htmlFile, htmlContent, 'utf8');
}

// ==========================================
// ۳. کدهای اصلی و یکپارچه جاوااسکریپت
// ==========================================
const completeJsCode = `
// ==========================================
// NAGHME COMPLETE PLAYLIST MANAGER (v3.0.0)
// ==========================================

// --- ابزارهای پایه ---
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

// --- رهگیری دانلود (Monkey Patch) ---
const originalFetch = window.fetch;
window.fetch = function(url, options) {
    if (typeof url === 'string' && (url.includes('iptv-org') || url.includes('m3u') || url.includes('iptv'))) {
        var newUrl = getActivePlaylistUrl();
        if (url !== newUrl && !url.includes(newUrl)) {
            console.log("Fetch intercepted: Using active playlist -> " + newUrl);
            url = newUrl;
        }
    }
    return originalFetch.apply(this, arguments);
};

// --- مدیریت UI تنظیمات ---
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

    if (!name || !url) { alert("لطفاً نام و آدرس لیست را وارد کنید."); return; }

    let lists = getPlaylists();
    let newId = lists.length > 0 ? Math.max(...lists.map(l => l.id)) + 1 : 1;
    lists.push({ id: newId, name: name, url: url });
    
    localStorage.setItem('naghme_playlists', JSON.stringify(lists));
    nameInput.value = ''; urlInput.value = '';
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
        alert("لیست فعال شد. صفحه مجدداً بارگذاری می‌شود.");
        window.location.reload();
    }
}

// --- هوک کردن به دکمه تنظیمات اصلی ---
function hookSettingsButton() {
    var elements = document.querySelectorAll('button, div, span, a');
    var found = false;
    for (var i = 0; i < elements.length; i++) {
        var el = elements[i];
        if (el.innerText && el.innerText.trim() === 'تنظیمات' && !el.closest('#naghme-settings-modal')) {
            el.onclick = function(e) {
                e.preventDefault(); e.stopPropagation();
                document.getElementById('naghme-settings-modal').style.display = 'block';
                renderPlaylists();
            };
            found = true;
            break;
        }
    }
    if (!found) {
        // اگر دکمه تنظیمات پیدا نشد، یک دکمه شناور تمیز در بالا-چپ میسازیم
        if (!document.getElementById('naghme-fallback-settings-btn')) {
            var btn = document.createElement('button');
            btn.id = 'naghme-fallback-settings-btn';
            btn.innerHTML = '⚙️';
            btn.style.cssText = 'position: fixed; top: 15px; left: 15px; background: #4e9f3d; color: white; border: none; border-radius: 50%; width: 45px; height: 45px; font-size: 22px; z-index: 99999; cursor: pointer;';
            btn.onclick = function() {
                document.getElementById('naghme-settings-modal').style.display = 'block';
                renderPlaylists();
            };
            document.body.appendChild(btn);
        }
    }
}

// --- لیست کشویی داخل صفحه تلویزیون ---
function injectInlineSelector() {
    if (document.getElementById('inline-playlist-selector')) return; // اگر قبلا ساخته شده برنگرد

    // پیدا کردن مکانی برای قرار دادن لیست
    var firstChannel = document.querySelector('.channel-item, .channel-list');
    if (!firstChannel) return; // اگر در صفحه تلویزیون نیستیم

    var container = document.createElement('div');
    container.style.cssText = 'padding: 10px; display: flex; justify-content: center; width: 100%; box-sizing: border-box;';
    
    var lists = getPlaylists();
    var activeUrl = localStorage.getItem('naghme_active_playlist') || lists[0].url;

    var select = document.createElement('select');
    select.id = 'inline-playlist-selector';
    select.style.cssText = 'padding: 10px; border-radius: 8px; background: #16213e; color: white; border: 2px solid #4e9f3d; font-family: inherit; font-size: 16px; width: 80%; max-width: 400px; text-align: center; direction: rtl;';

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

    // قرار دادن قبل از اولین کانال
    if (firstChannel.parentNode) {
        firstChannel.parentNode.insertBefore(container, firstChannel);
    }
}

// --- پشتیبانی از کلیدهای ریموت (Next/Prev) ---
document.addEventListener('keydown', function(e) {
    var keyCode = e.keyCode || e.which;
    var isNext = (keyCode === 166 || keyCode === 176 || keyCode === 22); // کانال بعدی / Media Next
    var isPrev = (keyCode === 167 || keyCode === 177 || keyCode === 21); // کانال قبلی / Media Prev

    if (!isNext && !isPrev) return;

    var selectEl = document.getElementById('inline-playlist-selector');
    if (!selectEl) return; // فقط در صفحه تلویزیون کار میکند

    e.preventDefault();
    var lists = getPlaylists();
    var currentUrl = localStorage.getItem('naghme_active_playlist') || lists[0].url;
    var currentIndex = lists.findIndex(l => l.url === currentUrl);
    if (currentIndex === -1) currentIndex = 0;

    var nextIndex = currentIndex;
    if (isNext) nextIndex = (currentIndex + 1) % lists.length;
    else if (isPrev) nextIndex = (currentIndex - 1 + lists.length) % lists.length;

    if (nextIndex !== currentIndex) {
        var nextList = lists[nextIndex];
        localStorage.setItem('naghme_active_playlist', nextList.url);
        alert("تغییر لیست به: " + nextList.name);
        window.location.reload();
    }
});

// --- اجرای اولیه هنگام لود صفحه ---
window.addEventListener('load', function() {
    setTimeout(function() {
        hookSettingsButton();
        injectInlineSelector();
    }, 1000);
});
// ==========================================
`;

jsContent += completeJsCode;
fs.writeFileSync(jsFile, jsContent, 'utf8');
console.log("✅ اسکریپت کامل و یکپارچه با موفقیت روی app.js اعمال شد.");

// ۴. آپدیت نسخه sw.js
let swContent = fs.readFileSync(swFile, 'utf8');
swContent = swContent.replace(/naghme-v[0-9.]+[a-zA-Z0-9-]*/g, 'naghme-v3.0.0-complete');
fs.writeFileSync(swFile, swContent, 'utf8');
console.log("✅ نسخه sw.js آپدیت شد.");
