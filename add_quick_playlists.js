const fs = require('fs');

const jsFile = 'naghme/app.js';
const swFile = 'naghme/sw.js';

let jsContent = fs.readFileSync(jsFile, 'utf8');

if (jsContent.includes('NAGHME QUICK ADD PLAYLISTS')) {
    console.log("ℹ️ کدهای افزودن سریع از قبل وجود دارند.");
    process.exit(0);
}

const quickAddCode = `
// ==========================================
// NAGHME QUICK ADD PLAYLISTS (v3.2.0)
// ==========================================
function naghmeNotifyQuickAdd(msg) {
    try {
        if (typeof toast === 'function') {
            toast(msg);
            return;
        }
    } catch(e) {}
    alert(msg);
}

window.quickAddPlaylist = function(name, url) {
    let lists = getPlaylists();
    if (lists.some(l => l.url === url)) {
        naghmeNotifyQuickAdd("این لیست از قبل اضافه شده است: " + name);
        return;
    }
    let newId = lists.length > 0 ? Math.max(...lists.map(l => l.id)) + 1 : 1;
    lists.push({ id: newId, name: name, url: url });
    localStorage.setItem('naghme_playlists', JSON.stringify(lists));

    naghmeNotifyQuickAdd("لیست " + name + " اضافه شد. برای فعال‌سازی، دکمه «فعال» را بزنید.");

    let sec = document.getElementById('naghme-injected-playlist-section');
    if (sec) {
        sec.outerHTML = getPlaylistHtml();
        let newSec = document.getElementById('naghme-injected-playlist-section');
        if (newSec && !document.getElementById('naghme-quick-add')) {
            newSec.insertAdjacentHTML('beforeend', getQuickAddHtml());
        }
    }
};

function getQuickAddHtml() {
    return \`
    <div id="naghme-quick-add" style="margin-top: 15px; padding-top: 15px; border-top: 1px dashed #444;">
        <h4 style="color: #4e9f3d; margin-bottom: 10px; font-size: 15px;">⚡ افزودن سریع لیست‌های پیشنهادی</h4>
        <div style="display: flex; gap: 8px; flex-wrap: wrap;">
            <button onclick="quickAddPlaylist('آرشیو جهانی Nexus (Best)', 'https://dearbulut.github.io/iptv/playlists/best.m3u')" style="background: #0f3460; color: white; border: 1px solid #4e9f3d; padding: 8px 12px; border-radius: 5px; cursor: pointer; font-size: 13px;">🛰️ Nexus Best</button>
            <button onclick="quickAddPlaylist('جهانی Nexus (Index)', 'https://dearbulut.github.io/iptv/playlists/index.m3u')" style="background: #0f3460; color: white; border: 1px solid #4e9f3d; padding: 8px 12px; border-radius: 5px; cursor: pointer; font-size: 13px;">🌍 Nexus Index</button>
            <button onclick="quickAddPlaylist('آنلاین Nexus', 'https://dearbulut.github.io/iptv/playlists/online.m3u')" style="background: #0f3460; color: white; border: 1px solid #4e9f3d; padding: 8px 12px; border-radius: 5px; cursor: pointer; font-size: 13px;">📡 Nexus Online</button>
            <button onclick="quickAddPlaylist('کانال (Avto-Full)', 'https://iptv.org.ua/iptv/avto-full.m3u')" style="background: #0f3460; color: white; border: 1px solid #4e9f3d; padding: 8px 12px; border-radius: 5px; cursor: pointer; font-size: 13px;">📺 Avto-Full</button>
            <button onclick="quickAddPlaylist('فارسی ایران', 'https://raw.githubusercontent.com/shayanline/iptv-iran/main/playlists/fa/iran.m3u')" style="background: #0f3460; color: white; border: 1px solid #4e9f3d; padding: 8px 12px; border-radius: 5px; cursor: pointer; font-size: 13px;">🇮🇷 فارسی ایران</button>
            <button onclick="quickAddPlaylist('فقط ایران (IPTV-org)', 'https://iptv-org.github.io/iptv/countries/ir.m3u')" style="background: #0f3460; color: white; border: 1px solid #4e9f3d; padding: 8px 12px; border-radius: 5px; cursor: pointer; font-size: 13px;">🇮🇷 ایران</button>
            <button onclick="quickAddPlaylist('همه جهان (IPTV-org)', 'https://iptv-org.github.io/iptv/index.m3u')" style="background: #0f3460; color: white; border: 1px solid #4e9f3d; padding: 8px 12px; border-radius: 5px; cursor: pointer; font-size: 13px;">🌐 همه جهان</button>
            <button onclick="quickAddPlaylist('ورزشی جهانی (IPTV-org)', 'https://iptv-org.github.io/iptv/categories/sports.m3u')" style="background: #0f3460; color: white; border: 1px solid #4e9f3d; padding: 8px 12px; border-radius: 5px; cursor: pointer; font-size: 13px;">⚽ ورزشی</button>
            <button onclick="quickAddPlaylist('خبری جهانی (IPTV-org)', 'https://iptv-org.github.io/iptv/categories/news.m3u')" style="background: #0f3460; color: white; border: 1px solid #4e9f3d; padding: 8px 12px; border-radius: 5px; cursor: pointer; font-size: 13px;">📰 خبری</button>
        </div>
    </div>
    \`;
}

const quickAddObserver = new MutationObserver(function(mutations) {
    mutations.forEach(function(mutation) {
        mutation.addedNodes.forEach(function(node) {
            if (node.nodeType === 1 && node.id === 'naghme-injected-playlist-section') {
                setTimeout(function() {
                    let sec = document.getElementById('naghme-injected-playlist-section');
                    if (sec && !document.getElementById('naghme-quick-add')) {
                        sec.insertAdjacentHTML('beforeend', getQuickAddHtml());
                    }
                }, 50);
            }
        });
    });
});
quickAddObserver.observe(document.body, { childList: true, subtree: true });
// ==========================================
`;

jsContent += quickAddCode;
fs.writeFileSync(jsFile, jsContent, 'utf8');
console.log("✅ دکمه‌های افزودن سریع به app.js اضافه شدند.");

let swContent = fs.readFileSync(swFile, 'utf8');
swContent = swContent.replace(/naghme-v[0-9.]+[a-zA-Z0-9-]*/g, 'naghme-v3.2.0-quick-playlists');
fs.writeFileSync(swFile, swContent, 'utf8');
console.log("✅ نسخه sw.js آپدیت شد به naghme-v3.2.0-quick-playlists");
