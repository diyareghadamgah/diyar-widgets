import re

js_file = "naghme/app.js"
with open(js_file, "r", encoding="utf-8") as f:
    content = f.read()

# ۱. حذف دکمه شناور (FAB) از کدهای قبلی
fab_pattern = r"// اضافه کردن دکمه تنظیمات به بالای صفحه.*?document\.body\.appendChild\(fab\);\s*\}\s*\}\s*\}, 2000\);\s*\}\);"
content = re.sub(fab_pattern, "// FAB removed", content, flags=re.DOTALL)

# ۲. اضافه کردن دکمه تنظیمات به منوی بالا (کنار دکمه بخش‌ها)
top_nav_patch = """
// ==========================================
// NAGHME TOP NAV SETTINGS BUTTON (v2.3.84)
// ==========================================
window.addEventListener('load', function() {
    setTimeout(function() {
        // پیدا کردن منوی بالا (جایی که دکمه بخش‌ها هست)
        var navMenu = document.querySelector('.nav-menu, header, .top-bar, #top-nav');
        if (navMenu && !document.getElementById('top-settings-btn')) {
            var btn = document.createElement('button');
            btn.id = 'top-settings-btn';
            btn.innerHTML = '⚙️ تنظیمات';
            btn.style.cssText = 'background: #4e9f3d; color: white; border: none; padding: 8px 15px; border-radius: 20px; margin-right: 15px; font-size: 14px; cursor: pointer; font-family: inherit;';
            btn.onclick = openSettings;
            // اضافه کردن به ابتدای منو
            navMenu.insertBefore(btn, navMenu.firstChild);
        }
    }, 1500);
});
"""
content += "\n\n" + top_nav_patch

# ۳. اتصال لیست فعال به بخش دریافت کانال‌های IPTV
# جستجو برای لینک پیش‌فرض iptv-org در کدها و جایگزینی با متغیر داینامیک
iptv_urls = [
    "https://iptv-org.github.io/iptv/index.m3u",
    "https://iptv-org.github.io/iptv/countries/ir.m3u",
    "https://iptv.org.ua/iptv/avto-full.m3u"
]

# پیدا کردن جایی که این لینک‌ها fetch می‌شوند و جایگزینی آن با خواندن از localStorage
for url in iptv_urls:
    content = content.replace(f"'{url}'", "getActivePlaylistUrl()")
    content = content.replace(f'"{url}"', "getActivePlaylistUrl()")

# تابع دریافت آدرس از localStorage (اگر از قبل وجود نداشته باشد)
if "function getActivePlaylistUrl()" not in content:
    get_url_func = """
function getActivePlaylistUrl() {
    var active = localStorage.getItem('naghme_active_playlist');
    if (active && active.trim() !== '') {
        return active;
    }
    return 'https://iptv-org.github.io/iptv/index.m3u'; // پیش‌فرض
}
"""
    content += "\n" + get_url_func

with open(js_file, "w", encoding="utf-8") as f:
    f.write(content)
print("✅ دکمه شناور حذف شد و دکمه تنظیمات به منوی بالا اضافه شد.")
print("✅ کدهای IPTV به لیست فعال (localStorage) متصل شدند.")

# ۴. آپدیت نسخه SW
sw_file = "naghme/sw.js"
with open(sw_file, "r", encoding="utf-8") as f:
    sw_content = f.read()
sw_content = re.sub(r"naghme-v[0-9.]+[a-zA-Z0-9-]*", "naghme-v2.3.84-settings-integrated", sw_content)
with open(sw_file, "w", encoding="utf-8") as f:
    f.write(sw_content)
print("✅ نسخه sw.js آپدیت شد.")
