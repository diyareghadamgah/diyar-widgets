/* نغمه — ناوبری با ریموت / دکمه‌های جهت‌نما (D-pad) برای همهٔ بخش‌ها
   جایگزین سه هندلر قدیمی app.js (NAGHME_REMOTE_SUPPORT_ALL، NAGHME_TABINDEX_FIX، NAGHME_REMOTE_DEBUG).
   • حرکت بر اساس موقعیت واقعی عناصر روی صفحه (چپ/راست/بالا/پایین) — به همهٔ دکمه‌ها، دسته‌ها، جست‌وجو و تنظیمات می‌رسد
   • Enter/OK روی ردیف شبکه‌ها پخش می‌کند
   • Back/Escape: بستن پنجره ← خروج از تمام‌صفحه ← بازگشت به خانه
   • کلیدهای کانال/صفحه: شبکهٔ بعدی و قبلی؛ کلیدهای مدیا: پخش/توقف؛ Menu: باز کردن با برنامهٔ دیگر */
(function(g){
'use strict';
if(g.NaghmeRemote)return;
var doc=g.document;
var TAB_SEL='.tvrow,.radio-station,.video-item,.song-row,.card,label[for],[data-a]:not(button):not(a):not(input):not(select):not(textarea):not(label)';
var FOC_SEL='button,a[href],input,select,textarea,[tabindex]';
var TEXT_INPUT=/^(text|search|url|email|password|number|tel)$/i;
var NATIVE_CLICK={BUTTON:1,A:1,INPUT:1,SELECT:1,TEXTAREA:1,SUMMARY:1};

function gap(a1,a2,b1,b2){return Math.max(0,Math.max(a1,b1)-Math.min(a2,b2))}
function overlapRatio(a1,a2,b1,b2){
 var ov=Math.min(a2,b2)-Math.max(a1,b1),m=Math.min(a2-a1,b2-b1);
 return m>0?ov/m:(ov>=0?1:0);
}
function pickPass(dir,curEl,c,list,mode){
 var cx=c.left+c.width/2,cy=c.top+c.height/2,best=null,bs=Infinity;
 for(var i=0;i<list.length;i++){
  var it=list[i],r=it.r;
  if(it.el===curEl)continue;
  var vertical=(dir==='up'||dir==='down');
  if(vertical&&curEl&&curEl.contains&&(curEl.contains(it.el)||it.el.contains(curEl)))continue;
  var dx=r.left+r.width/2-cx,dy=r.top+r.height/2-cy,primary,cross,off,ratio;
  if(dir==='up'){if(dy>-2)continue;primary=-dy;cross=gap(c.left,c.right,r.left,r.right);off=Math.abs(dx);ratio=overlapRatio(c.left,c.right,r.left,r.right)}
  else if(dir==='down'){if(dy<2)continue;primary=dy;cross=gap(c.left,c.right,r.left,r.right);off=Math.abs(dx);ratio=overlapRatio(c.left,c.right,r.left,r.right)}
  else if(dir==='left'){if(dx>-2)continue;primary=-dx;cross=gap(c.top,c.bottom,r.top,r.bottom);off=Math.abs(dy);ratio=overlapRatio(c.top,c.bottom,r.top,r.bottom)}
  else{if(dx<2)continue;primary=dx;cross=gap(c.top,c.bottom,r.top,r.bottom);off=Math.abs(dy);ratio=overlapRatio(c.top,c.bottom,r.top,r.bottom)}
  if(mode===1&&ratio<.3)continue;
  if(mode===2&&cross>primary*1.5+8)continue;
  var s=primary+cross*4+off*.25;
  if(s<bs){bs=s;best=it.el}
 }
 return best;
}
function pick(dir,curEl,c,list){
 var best=pickPass(dir,curEl,c,list,1);
 if(!best)best=pickPass(dir,curEl,c,list,2);
 if(!best&&(dir==='up'||dir==='down'))best=pickPass(dir,curEl,c,list,3);
 return best;
}
function isVisible(el){
 if(!el||el.disabled||el.type==='hidden'||el.getAttribute('aria-hidden')==='true')return false;
 if(el.closest&&el.closest('[hidden],[inert]'))return false;
 var r=el.getBoundingClientRect();
 if(r.width<2||r.height<2)return false;
 var cs=g.getComputedStyle(el);
 return !(cs.visibility==='hidden'||cs.display==='none');
}
function scope(){
 var d=doc.querySelector('dialog[open]');
 if(d)return d;
 var rp=doc.getElementById('radioSettingsPanel');
 if(rp&&!rp.hidden&&isVisible(rp))return rp;
 return doc;
}
function candidates(){
 var all=scope().querySelectorAll(FOC_SEL),out=[];
 for(var i=0;i<all.length;i++){var el=all[i];if(el.tabIndex<0)continue;if(isVisible(el))out.push({el:el,r:el.getBoundingClientRect()})}
 return out;
}
function focusEl(el){
 try{el.focus({preventScroll:true})}catch(_){el.focus()}
 doc.body.classList.add('remote-nav');
 var inList=el.closest&&el.closest('.tvlist,#radioStations,.radio-list,.video-list');
 try{el.scrollIntoView({block:inList?'center':'nearest',inline:'nearest'})}catch(_){}
}
function startPoint(items){
 var on=doc.querySelector('#iptvResults .tvrow.on');
 if(on&&isVisible(on))return on;
 var vh=g.innerHeight||600;
 for(var i=0;i<items.length;i++){var r=items[i].r;if(r.bottom>0&&r.top<vh)return items[i].el}
 return items.length?items[0].el:null;
}
function move(dir){
 var items=candidates();
 if(!items.length)return false;
 var cur=doc.activeElement,found=false;
 for(var i=0;i<items.length;i++)if(items[i].el===cur){found=true;break}
 if(!cur||cur===doc.body||!found){var s=startPoint(items);if(s){focusEl(s);return true}return false}
 var next=pick(dir,cur,cur.getBoundingClientRect(),items);
 if(next){focusEl(next);return true}
 return false;
}
function tvVisible(){var p=doc.getElementById('tvpage');return !!(p&&!p.hidden)}
function zap(step){
 if(!tvVisible())return false;
 var all=doc.querySelectorAll('#iptvResults [data-a="iptvplay"]'),rows=[],idx=-1;
 for(var i=0;i<all.length;i++){if(isVisible(all[i])){rows.push(all[i]);if(all[i].classList.contains('on'))idx=rows.length-1}}
 if(!rows.length||typeof g.playIPTV!=='function')return false;
 var n=idx<0?0:(idx+step+rows.length)%rows.length;
 var key=rows[n].getAttribute('data-v');
 g.playIPTV(key);
 try{rows[n].scrollIntoView({block:'center'})}catch(_){}
 return true;
}

/* پلیر بومی (ExoPlayer) روی WebView کشیده می‌شود و پنجرهٔ تنظیمات را می‌پوشاند؛
   تا وقتی پنجره باز است پلیر پنهان می‌شود (پخش و صدا ادامه دارد) و بعد از بستن برمی‌گردد. */
var guardHidden=false;
function nativePlayer(){try{var n=g.NaghmeVideoPlayer;return n&&n.isNative&&n.get?n.get():null}catch(_){return null}}
function syncDialogGuard(){
 var p=nativePlayer();
 if(!p||typeof p.setVisible!=='function')return;
 var open=!!doc.querySelector('dialog[open]');
 var quiet=function(){};
 if(open&&!guardHidden&&tvVisible()){guardHidden=true;try{Promise.resolve(p.setVisible({visible:false})).catch(quiet)}catch(_){}}
 else if(!open&&guardHidden){guardHidden=false;if(tvVisible()){try{Promise.resolve(p.setVisible({visible:true})).catch(quiet)}catch(_){}}}
}
var paused=false;
function togglePlay(want){
 if(!tvVisible())return false;
 if(want===undefined)want=paused;
 var np=g.NaghmeVideoPlayer;
 try{
  if(np&&np.isNative&&typeof np.pause==='function'){Promise.resolve(want?np.resume():np.pause()).catch(function(){})}
  else{var v=doc.getElementById('iptvVideo');if(v){if(want)v.play();else v.pause()}}
  paused=!want;return true;
 }catch(_){return false}
}
function goBack(){
 var d=doc.querySelector('dialog[open]');
 if(d){
  var close=d.querySelector('.iptv-settings-close,[data-close],[data-a="close"]');
  if(close)close.click();else{try{d.close()}catch(_){}}
  return true;
 }
 var rp=doc.getElementById('radioSettingsPanel');
 if(rp&&!rp.hidden&&isVisible(rp)){
  var tb=doc.querySelector('#radioPage [data-radio="settings"],#radioPage .radio-settings-btn');
  if(tb){tb.click();try{tb.focus()}catch(_){}}else rp.hidden=true;
  return true;
 }
 var fsx=doc.getElementById('tvfsx');
 if(fsx&&!fsx.hidden&&isVisible(fsx)){fsx.click();return true}
 if(doc.body.classList.contains('tv-fullscreen')&&typeof g.NaghmeIPTVFullscreen==='function'){g.NaghmeIPTVFullscreen(false);return true}
 var ae=doc.activeElement;
 if(ae&&(ae.tagName==='TEXTAREA'||(ae.tagName==='INPUT'&&TEXT_INPUT.test(ae.type||'text')))){ae.blur();return true}
 var legacy=doc.getElementById('naghme-settings-modal');
 if(legacy&&legacy.style.display!=='none'&&isVisible(legacy)){legacy.style.display='none';return true}
 var visibleOverlay=doc.querySelector('[data-back-close][aria-hidden="false"],.modal.show,.overlay.show,.sheet.show');
 if(visibleOverlay){var closer=visibleOverlay.querySelector('[data-close],.close,.btn-close');if(closer)closer.click();else visibleOverlay.hidden=true;return true}
 var mode=g.NaghmeMode&&g.NaghmeMode.current;
 if(mode&&mode!=='home'){
  var b=doc.getElementById('modeBack');
  if(b&&isVisible(b))b.click();
  else if(g.NaghmeMode&&typeof g.NaghmeMode.home==='function')g.NaghmeMode.home();
  return true;
 }
 /* در حالت IPTV هرگز اجازه نده Back بدون مدیریت به خروج پیش‌فرض اندروید برسد. */
 if(tvVisible()){
  if(g.NaghmeMode&&typeof g.NaghmeMode.home==='function')g.NaghmeMode.home();
  else{var home=doc.querySelector('[data-mode="home"],#modeBack');if(home)home.click()}
  return true;
 }
 return false;
}
function dirOf(e){
 var k=e.key,c=e.keyCode;
 if(k==='ArrowUp'||k==='Up'||c===38)return 'up';
 if(k==='ArrowDown'||k==='Down'||c===40)return 'down';
 if(k==='ArrowLeft'||k==='Left'||c===37)return 'left';
 if(k==='ArrowRight'||k==='Right'||c===39)return 'right';
 return '';
}
function isVerticalRange(el){
 try{
  if(el.getAttribute('orient')==='vertical')return true;
  if(/^vertical/.test(g.getComputedStyle(el).writingMode||''))return true;
  var r=el.getBoundingClientRect();return r.height>r.width*1.5;
 }catch(_){return false}
}
function onKey(e){
 if(e.altKey||e.ctrlKey||e.metaKey)return;
 var k=e.key,c=e.keyCode,t=doc.activeElement,tag=t&&t.tagName;
 var typing=tag==='TEXTAREA'||(tag==='INPUT'&&TEXT_INPUT.test(t.type||'text'));
 var isRange=tag==='INPUT'&&t.type==='range';
 var dir=dirOf(e);
 if(dir){
  if(isRange){
   var vert=isVerticalRange(t);
   if(vert?(dir==='up'||dir==='down'):(dir==='left'||dir==='right'))return;
  }else if((dir==='left'||dir==='right')&&typing)return;
  if(move(dir)){e.preventDefault();e.stopPropagation()}
  return;
 }
 if(k==='Enter'||c===13||c===23){
  if(!t||t===doc.body)return;
  if(e.repeat){e.preventDefault();return}
  if(tag==='SELECT'){e.preventDefault();try{if(t.showPicker)t.showPicker();else t.click()}catch(_){t.click()}return}
  if(!NATIVE_CLICK[tag]){e.preventDefault();t.click();return}
  if(c===23&&(tag==='BUTTON'||tag==='A')){e.preventDefault();t.click()}
  return;
 }
 if(k==='Escape'||k==='GoBack'||k==='BrowserBack'||c===27||c===4||((k==='Backspace'||c===8)&&!typing)){
  if(goBack()){e.preventDefault();e.stopPropagation()}
  return;
 }
 if(typing)return;
 if(k==='ChannelUp'||c===427||k==='PageDown'||c===34||k==='MediaTrackNext'||c===176){if(zap(1))e.preventDefault();return}
 if(k==='ChannelDown'||c===428||k==='PageUp'||c===33||k==='MediaTrackPrevious'||c===177){if(zap(-1))e.preventDefault();return}
 if(k==='MediaPlayPause'||c===179){if(togglePlay())e.preventDefault();return}
 if(k==='MediaPlay'||c===126){if(togglePlay(true))e.preventDefault();return}
 if(k==='MediaPause'||c===127){if(togglePlay(false))e.preventDefault();return}
 if(k==='ContextMenu'||k==='Menu'||c===93||c===82){
  if(g.NaghmeExternal&&tvVisible()){
   var row=t&&t.closest?t.closest('[data-a="iptvplay"]'):null;
   g.NaghmeExternal.open(row?row.getAttribute('data-v'):'');e.preventDefault();
  }
 }
}
var tabTimer=0;
function ensureTabindex(){
 tabTimer=0;
 var list=doc.querySelectorAll(TAB_SEL);
 for(var i=0;i<list.length;i++)if(!list[i].hasAttribute('tabindex'))list[i].setAttribute('tabindex','0');
}
function scheduleTab(){if(!tabTimer)tabTimer=setTimeout(ensureTabindex,120)}
function init(){
 ensureTabindex();
 try{
  var np=g.NaghmeVideoPlayer,p=np&&np.isNative&&np.get?np.get():null;
  if(p&&typeof p.addListener==='function'){
   var a=p.addListener('playing',function(){paused=false});
   var b=p.addListener('paused',function(){paused=true});
   if(a&&a.catch)a.catch(function(){});
   if(b&&b.catch)b.catch(function(){});
  }
  var video=doc.getElementById('iptvVideo');
  if(video){
   video.addEventListener('playing',function(){paused=false});
   video.addEventListener('pause',function(){paused=true});
  }
 }catch(_){}
 if(g.MutationObserver){
  var mo=new MutationObserver(scheduleTab);
  ['tvpage','radioPage','videoPage','view'].forEach(function(id){var el=doc.getElementById(id);if(el)mo.observe(el,{childList:true,subtree:true})});
  new MutationObserver(syncDialogGuard).observe(doc.documentElement,{attributes:true,attributeFilter:['open'],subtree:true});
 }
 doc.addEventListener('click',scheduleTab,true);
 doc.addEventListener('keydown',onKey,true);
 doc.addEventListener('pointerdown',function(){doc.body.classList.remove('remote-nav')},true);
 doc.addEventListener('touchstart',function(){doc.body.classList.remove('remote-nav')},{capture:true,passive:true});
 try{
  var A=g.Capacitor&&g.Capacitor.Plugins&&g.Capacitor.Plugins.App;
  if(A&&typeof A.addListener==='function'){
   var r=A.addListener('backButton',function(){if(goBack())return;if(tvVisible())return;if(g.NaghmeMode&&g.NaghmeMode.current!=='home'&&typeof g.NaghmeMode.home==='function')g.NaghmeMode.home();else if(typeof A.exitApp==='function')A.exitApp()});
   if(r&&r.catch)r.catch(function(){});
  }
 }catch(_){}
}
g.NaghmeRemote={move:move,goBack:goBack,zap:zap,_pick:pick};
if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',init,{once:true});else init();
})(window);
