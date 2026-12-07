import re

file_path = "naghme/scripts/setup-android.js"
with open(file_path, 'r', encoding='utf-8') as f:
    content = f.read()

# ۱. اضافه کردن قابلیت عدم نیاز به Touchscreen به بخش مانیفست
manifest_needle = "wr(mp,m);console.log('✓ مجوزهای مانیفست"
manifest_replace = "if(!m.includes('android.hardware.touchscreen')){m=m.replace('</manifest>', '    <uses-feature android:name=\"android.hardware.touchscreen\" android:required=\"false\" />\\n</manifest>');}\nwr(mp,m);console.log('✓ مجوزهای مانیفست"

if manifest_needle in content and 'android.hardware.touchscreen' not in content:
    content = content.replace(manifest_needle, manifest_replace)
    print("✅ Touchscreen disabled in Manifest")
else:
    print("⚠️ Touchscreen config skipped or already exists")

# ۲. اضافه کردن ABI Filters به فایل build.gradle
gradle_needle = "if (!ag.includes('media3-exoplayer')) {"
gradle_replace = """if (!ag.includes('abiFilters')) {
        ag = ag.replace(/defaultConfig\\s*\\{/, 'defaultConfig {\\n        ndk {\\n            abiFilters \"armeabi-v7a\", \"arm64-v8a\", \"x86\", \"x86_64\"\\n        }');
      }
      if (!ag.includes('media3-exoplayer')) {"""

if gradle_needle in content and 'abiFilters' not in content:
    content = content.replace(gradle_needle, gradle_replace)
    print("✅ ABI Filters added to app/build.gradle")
else:
    print("⚠️ ABI Filters skipped or already exists")

with open(file_path, 'w', encoding='utf-8') as f:
    f.write(content)
