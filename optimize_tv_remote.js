const fs = require('fs');
const file = 'naghme/tv-remote.js';
let content = fs.readFileSync(file, 'utf8');

// ۱. حذف getComputedStyle از isVisible
const oldIsVisible = "function isVisible(el){if(!el||el.disabled||el.type==='hidden'||el.getAttribute('aria-hidden')==='true')return false;if(el.closest&&el.closest('[hidden],[inert]'))return false;var r=el.getBoundingClientRect();if(r.width<2||r.height<2)return false;var cs=g.getComputedStyle(el);return !(cs.visibility==='hidden'||cs.display==='none');}";

const newIsVisible = "function isVisible(el){if(!el||el.disabled||el.type==='hidden'||el.getAttribute('aria-hidden')==='true')return false;if(el.closest&&el.closest('[hidden],[inert]'))return false;return el.offsetWidth>=2&&el.offsetHeight>=2;}";

if (!content.includes(oldIsVisible)) {
  console.log('❌ isVisible pattern not found');
  process.exit(1);
}
content = content.replace(oldIsVisible, newIsVisible);
console.log('✅ isVisible بهینه شد (getComputedStyle حذف شد)');

// ۲. بهینه‌سازی candidates با فیلتر viewport + کش
const oldCandidates = "function candidates(){var all=scope().querySelectorAll(FOC_SEL),out=[];for(var i=0;i<all.length;i++){var el=all[i];if(el.tabIndex<0)continue;if(isVisible(el))out.push({el:el,r:el.getBoundingClientRect()})}return out;}";

const newCandidates = "var _candCache=null,_candCacheTime=0;function candidates(forceFull){var now=Date.now();if(_candCache&&!forceFull&&now-_candCacheTime<150)return _candCache;var vh=g.innerHeight||600,minY=-vh*2,maxY=vh*3;var all=scope().querySelectorAll(FOC_SEL),out=[],large=all.length>500;for(var i=0;i<all.length;i++){var el=all[i];if(el.tabIndex<0)continue;if(!isVisible(el))continue;var r=el.getBoundingClientRect();if(large&&!forceFull&&(r.bottom<minY||r.top>maxY))continue;out.push({el:el,r:r})}if(!forceFull){_candCache=out;_candCacheTime=now}return out;}";

if (!content.includes(oldCandidates)) {
  console.log('❌ candidates pattern not found');
  process.exit(1);
}
content = content.replace(oldCandidates, newCandidates);
console.log('✅ candidates بهینه شد (فیلتر viewport + کش)');

// ۳. بهینه‌سازی move با fallback
const moveStart = content.indexOf('function move(dir){');
if (moveStart === -1) {
  console.log('❌ move function not found');
  process.exit(1);
}

let depth = 0, i = moveStart + 'function move(dir)'.length;
while (i < content.length) {
  const ch = content[i];
  if (ch === '{') depth++;
  else if (ch === '}') { depth--; if (depth === 0) break; }
  i++;
}

const oldMove = content.substring(moveStart, i + 1);
const newMove = `function move(dir){
 var items=candidates(false);
 if(!items.length)return false;
 var cur=doc.activeElement,found=false;
 for(var i=0;i<items.length;i++)if(items[i].el===cur){found=true;break}
 if(!cur||cur===doc.body||!found){var s=startPoint(items);if(s){focusEl(s);return true}return false}
 var next=pick(dir,cur,cur.getBoundingClientRect(),items);
 if(!next){
  var full=candidates(true);
  next=pick(dir,cur,cur.getBoundingClientRect(),full);
 }
 if(next){focusEl(next);return true}
 return false;
}`;
content = content.substring(0, moveStart) + newMove + content.substring(i + 1);
console.log('✅ move بهینه شد (با fallback)');

// ۴. اضافه کردن invalidate کش روی scroll
const touchAnchor = "doc.addEventListener('touchstart',function(){doc.body.classList.remove('remote-nav')},{capture:true,passive:true});";
if (content.includes(touchAnchor)) {
  content = content.replace(touchAnchor, touchAnchor + "\ng.addEventListener('scroll',function(){_candCache=null},{capture:true,passive:true});");
  console.log('✅ scroll cache invalidation اضافه شد');
} else {
  console.log('⚠️ touchstart anchor پیدا نشد - scroll listener اضافه نشد');
}

fs.writeFileSync(file, content, 'utf8');
console.log('✅ tv-remote.js بهینه شد');

// ۵. آپدیت نسخه SW
const swFile = 'naghme/sw.js';
let swContent = fs.readFileSync(swFile, 'utf8');
swContent = swContent.replace(/naghme-v[0-9.]+[a-zA-Z0-9-]*/, 'naghme-v3.3.17-perf-android7');
fs.writeFileSync(swFile, swContent, 'utf8');
console.log('✅ sw.js → v3.3.17-perf-android7');
