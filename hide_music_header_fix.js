const fs = require('fs');

// ۱. اضافه کردن CSS
const cssFile = 'naghme/style.css';
let css = fs.readFileSync(cssFile, 'utf8');

const cssMarker = 'NAGHME_HIDE_MUSIC_HEADER_V1';
if (css.includes(cssMarker)) {
  console.log('ℹ️ CSS already applied');
} else {
  css += `

/* ${cssMarker}: Hide music search header outside music mode */
body.mode-home main > header,
body.mode-tv main > header,
body.mode-video main > header {
  display: none !important;
}
`;
  fs.writeFileSync(cssFile, css, 'utf8');
  console.log('✅ CSS اضافه شد');
}

// ۲. اضافه کردن JS fallback (برای اطمینان)
const jsFile = 'naghme/app.js';
let js = fs.readFileSync(jsFile, 'utf8');

const jsMarker = 'NAGHME_HIDE_MUSIC_HEADER_JS_V1';
if (js.includes(jsMarker)) {
  console.log('ℹ️ JS already applied');
} else {
  js += `

// ${jsMarker}
(function(){
  var hideModes = ['mode-home', 'mode-tv', 'mode-video', 'mode-radio'];
  function shouldHideHeader(){
    var body = document.body;
    for (var i = 0; i < hideModes.length; i++) {
      if (body.classList.contains(hideModes[i])) return true;
    }
    return false;
  }
  function apply(){
    try {
      var headers = document.querySelectorAll('main > header');
      for (var i = 0; i < headers.length; i++) {
        var h = headers[i];
        if (!h.querySelector('#q')) continue;
        if (shouldHideHeader()) {
          h.style.setProperty('display', 'none', 'important');
        } else {
          if (h.style.getPropertyValue('display') === 'none') {
            h.style.removeProperty('display');
          }
        }
      }
    } catch(e) {}
  }
  function schedule(){
    clearTimeout(window.__naghmeMH);
    window.__naghmeMH = setTimeout(apply, 80);
  }
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', schedule);
  } else {
    schedule();
  }
  window.addEventListener('load', schedule);
  if (window.MutationObserver) {
    var obs = new MutationObserver(schedule);
    obs.observe(document.body, { attributes: true, attributeFilter: ['class'] });
  }
  setTimeout(apply, 500);
  setTimeout(apply, 1500);
  setTimeout(apply, 3000);
})();
`;
  fs.writeFileSync(jsFile, js, 'utf8');
  console.log('✅ JS اضافه شد');
}

// ۳. bump SW
const swFile = 'naghme/sw.js';
let sw = fs.readFileSync(swFile, 'utf8');
sw = sw.replace(/naghme-v[0-9.]+[a-zA-Z0-9-]*/, 'naghme-v3.3.20-hide-music-header');
fs.writeFileSync(swFile, sw, 'utf8');
console.log('✅ SW → v3.3.20-hide-music-header');
