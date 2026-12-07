#!/bin/bash
GRADLE_FILE="naghme/android/app/build.gradle" # اگر مسیر متفاوت بود، اینجا اصلاح کنید

if [ ! -f "$GRADLE_FILE" ]; then
  echo "❌ فایل پیدا نشد. لطفاً مسیر را بررسی کنید."
  exit 1
fi

cp "$GRADLE_FILE" "${GRADLE_FILE}.bak"
echo "💾 بکاپ ذخیره شد."

# حذف تنظیمات قبلی abiFilters و اضافه کردن تنظیمات جدید
sed -i '/ndk {/,/}/d' "$GRADLE_FILE"
sed -i '/abiFilters/d' "$GRADLE_FILE"

# اضافه کردن تنظیمات جدید برای پشتیبانی از ۳۲ و ۶۴ بیتی
sed -i '/android {/a\    defaultConfig {\n        ndk {\n            abiFilters "armeabi-v7a", "arm64-v8a", "x86", "x86_64"\n        }\n    }' "$GRADLE_FILE"

echo "✅ تنظیمات معماری پردازنده اضافه شد."
