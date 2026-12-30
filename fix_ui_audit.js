const fs = require('fs');
const cssFile = 'naghme/style.css';

// ===== ۱. تم روشن: !important روی متغیرها در انتهای فایل =====
let css = fs.readFileSync(cssFile, 'utf8');

if (!css.includes('/* NAGHME_LIGHT_THEME_FIX */')) {
  // پیدا کردن بلوک [data-theme="light"]
  const lightMatch = css.match(/\[data-theme=["']?light["']?\]\s*\{([^}]*)\}/);
  if (lightMatch) {
    const body = lightMatch[1];
    const props = body.split(';').map(p => p.trim()).filter(p => p.includes(':'));
    const importantProps = props.map(p => {
      if (p.includes('!important')) return p;
      const idx = p.indexOf(':');
      if (idx === -1) return p;
      return p.slice(0, idx) + ': ' + p.slice(idx + 1).trim() + ' !important';
    }).join('; ');

    css += `\n\n/* NAGHME_LIGHT_THEME_FIX: high-specificity override */\n` +
           `html[data-theme="light"], body[data-theme="light"],\n` +
           `:root[data-theme="light"] {\n  ${importantProps};\n}\n`;
    console.log('✅ تم روشن با !important اعمال شد');
  } else {
    console.log('⚠️ بلوک [data-theme="light"] پیدا نشد');
  }
}

// ===== ۲. شکاف ۶px =====
if (!css.includes('/* NAGHME_GAP_FIX */')) {
  const before = css;
  css = css.replace(/bottom:\s*46px/g, 'bottom: 40px');
  if (css !== before) {
    css += `\n/* NAGHME_GAP_FIX: keep mini-player above 40px tab bar */\n`;
    console.log('✅ شکاف ۶px اصلاح شد (bottom:46 → 40)');
  } else {
    console.log('⚠️ bottom:46px پیدا نشد');
  }
}

// ===== ۳. مخفی کردن <audio controls> بومی رادیو =====
if (!css.includes('/* NAGHME_HIDE_NATIVE_AUDIO */')) {
  css += `\n/* NAGHME_HIDE_NATIVE_AUDIO: hide native browser audio controls */\n#radioAudio { display: none !important; }\n`;
  console.log('✅ <audio controls> بومی رادیو مخفی شد');
}

// ===== ۴. accent-color سراسری =====
if (!css.includes('/* NAGHME_ACCENT_FIX */')) {
  css += `\n/* NAGHME_ACCENT_FIX: apply theme accent to sliders and checkboxes */\n` +
         `input[type=range], input[type=checkbox] { accent-color: var(--ac, #ffd700); }\n`;
  console.log('✅ accent-color روی اسلایدر/چک‌باکس اضافه شد');
}

// ===== ۵. عرض برابر دکمه‌های افزودن رادیو =====
if (!css.includes('/* NAGHME_RADIO_BTN_FIX */')) {
  css += `\n/* NAGHME_RADIO_BTN_FIX: equal width radio add buttons */\n` +
         `.radio-custom-tools { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }\n` +
         `.radio-custom-tools .btn-sm { width: 100%; text-align: center; }\n`;
  console.log('✅ دکمه‌های افزودن رادیو با عرض برابر');
}

fs.writeFileSync(cssFile, css, 'utf8');

// ===== ۶. HLS kbps در radio.js =====
const radioFile = 'naghme/radio.js';
if (fs.existsSync(radioFile)) {
  let radio = fs.readFileSync(radioFile, 'utf8');
  if (!radio.includes('NAGHME_HLS_KBPS_FIX')) {
    const before = radio;

    // الگوی اول: codec+' '+(bitrate||'')+' kbps'
    radio = radio.replace(
      /(\w+)\s*\+\s*'\s*'\s*\+\s*\((\w+)\s*\|\|\s*''\s*\)\s*\+\s*' kbps'/g,
      "($2 ? $1 + ' ' + $2 + ' kbps' : $1)"
    );

    // الگوی دوم: `'${codec} ${bitrate||''} kbps'`
    radio = radio.replace(
      /`\$\{(\w+)\}\s*\$\{(\w+)\s*\|\|\s*''\}\s*kbps`/g,
      "($2 ? `${$1} ${$2} kbps` : $1)"
    );

    if (radio !== before) {
      radio += `\n// NAGHME_HLS_KBPS_FIX: omit "kbps" when no bitrate\n`;
      fs.writeFileSync(radioFile, radio, 'utf8');
      console.log('✅ HLS kbps در radio.js اصلاح شد');
    } else {
      console.log('⚠️ الگوی kbps در radio.js پیدا نشد — دستی چک کن');
    }
  }
}

// ===== ۷. bump نسخه SW =====
const swFile = 'naghme/sw.js';
let sw = fs.readFileSync(swFile, 'utf8');
sw = sw.replace(/naghme-v[0-9.]+[a-zA-Z0-9-]*/, 'naghme-v3.3.21-ui-audit-fixes');
fs.writeFileSync(swFile, sw, 'utf8');
console.log('✅ SW → v3.3.21-ui-audit-fixes');
