import re

file = "naghme/iptv-security.js"
with open(file, "r", encoding="utf-8") as f:
    content = f.read()

# ۱. اضافه کردن Set ها
content = content.replace(
    "var locks={categories:[],channels:[]},ready=false;",
    "var locks={categories:[],channels:[]},lockSet={categories:new Set(),channels:new Set()},ready=false;"
)

# ۲. ساخت Set ها در readLocks
content = re.sub(
    r"(function readLocks\(\)\{[^}]*?)ready=true\}",
    r"\1lockSet.categories=new Set(locks.categories);lockSet.channels=new Set(locks.channels);ready=true}",
    content
)

# ۳. به‌روزرسانی Set ها در saveLocks
content = content.replace(
    "function saveLocks(){try{localStorage.setItem(LOCK_KEY,JSON.stringify(locks))}catch(_){}}",
    "function saveLocks(){try{localStorage.setItem(LOCK_KEY,JSON.stringify(locks));lockSet.categories=new Set(locks.categories);lockSet.channels=new Set(locks.channels)}catch(_){}}"
)

# ۴. استفاده از Set به جای includes در filterChannels (نکته اصلی!)
content = content.replace(
    "if(locks.channels.includes(key)&&!unlocked.channels.has(key))return false;",
    "if(lockSet.channels.has(key)&&!unlocked.channels.has(key))return false;"
)
content = content.replace(
    "if(locks.categories.includes(gs[i])&&!unlocked.categories.has(gs[i]))return false;",
    "if(lockSet.categories.has(gs[i])&&!unlocked.categories.has(gs[i]))return false;"
)

# ۵. استفاده از Set در allow
content = content.replace(
    "if(!locks[kind].includes(key))return true;",
    "if(!lockSet[kind].has(key))return true;"
)

with open(file, "w", encoding="utf-8") as f:
    f.write(content)

print("✅ بهینه‌سازی سرعت اعمال شد (Set به جای Array)")
print("   - filterChannels: ۱۱٬۷۰۹ × O(1) به جای ۱۱٬۷۰۹ × O(n)")
print("   - پیش‌بینی: کندی برطرف می‌شود")
