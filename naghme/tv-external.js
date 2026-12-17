/* نغمه — «باز کردن با برنامهٔ دیگر» + تلاش دوبارهٔ خودکار برای تلویزیون
   ۱) دکمهٔ «باز کردن با برنامهٔ دیگر» در ردیفی مستقل زیر کنترل‌های شبکه نمایش داده می‌شود.
   ۲) اگر پخش خطا بدهد، دو بار خودکار دوباره تلاش می‌کند؛ بعد دکمه برجسته می‌شود.
   روش باز کردن، به ترتیب: متد بومی openExternal (فایل native/…java.txt) ← منوی اشتراک‌گذاری سیستم ← کپی لینک. */
(function(g){
'use strict';
if(g.NaghmeExternal)return;
var doc=g.document,MAX_AUTO=2,tries=0,lastKey='',autoClick=false,failTimer=0,retryTimer=0,bound=false,vBound=false,polls=0;
function $(id){return doc.getElementById(id)}
function cur(){return g.IPTV&&g.IPTV.current||null}
function status(m){var el=$('iptvStatus');if(el)el.textContent=m||''}
function plugin(){try{var n=g.NaghmeVideoPlayer;return n&&n.isNative&&n.get?n.get():null}catch(_){return null}}
function byKey(k){
 var I=g.IPTV;if(!I||!k)return cur();
 var all=(I.channels||[]).concat(I.iranChannels||[]);
 for(var i=0;i<all.length;i++)if(all[i].key===k)return all[i];
 return cur();
}
function copyText(t){
 return new Promise(function(res,rej){
  function legacy(){try{var i=$('tvExtUrl');i.focus();i.select();i.setSelectionRange(0,t.length);doc.execCommand('copy')?res():rej()}catch(e){rej(e)}}
  if(g.navigator.clipboard&&g.navigator.clipboard.writeText)g.navigator.clipboard.writeText(t).then(res,legacy);else legacy();
 });
}
function showLink(ch){
 var host=$('iptvStatus');if(!host)return;
 var p=$('tvExtPanel');
 if(!p){
  p=doc.createElement('div');p.id='tvExtPanel';p.dir='rtl';
  p.innerHTML='<p></p><div class="row"><input id="tvExtUrl" type="text" readonly aria-label="نشانی جریان"><button type="button" id="tvExtCopy" class="btn-sm">کپی لینک</button><button type="button" id="tvExtClose" class="btn-sm">بستن</button></div>';
  host.insertAdjacentElement('afterend',p);
  p.querySelector('p').textContent='برنامه‌ای برای باز کردن مستقیم پیدا نشد. لینک را کپی کنید و در VLC، MX Player یا Kodi (بخش Network Stream) باز کنید.';
  $('tvExtCopy').addEventListener('click',function(){
   copyText($('tvExtUrl').value).then(function(){status('لینک کپی شد.')},function(){status('کپی خودکار انجام نشد؛ لینک را انتخاب و دستی کپی کنید.')});
  });
  $('tvExtClose').addEventListener('click',function(){p.hidden=true});
 }
 $('tvExtUrl').value=ch.url;p.hidden=false;
 try{$('tvExtCopy').focus()}catch(_){}
}
function pauseInternal(){
 try{var p=plugin();if(p&&typeof p.pause==='function')Promise.resolve(p.pause()).catch(function(){})}catch(_){}
 try{var v=$('iptvVideo');if(v&&!v.paused)v.pause()}catch(_){}
}
function openExternal(key){
 var ch=byKey(key);
 if(!ch||!ch.url){status('اول یک شبکه را انتخاب کنید.');return Promise.resolve()}
 if(/^(blob|file|content):/i.test(ch.url)){status('این شبکه فایل محلی است و برای برنامهٔ دیگر قابل ارسال نیست.');return Promise.resolve()}
 var p=plugin();
 function viaShare(){
  if(g.navigator.share){
   try{
    pauseInternal();
    return Promise.resolve(g.navigator.share({title:ch.name||'شبکه',url:ch.url})).catch(function(e){if(!(e&&e.name==='AbortError'))showLink(ch)});
   }catch(_){}
  }
  showLink(ch);return Promise.resolve();
 }
 if(p&&typeof p.openExternal==='function'){
  pauseInternal();
  return Promise.resolve(p.openExternal({url:ch.url,title:ch.name||'',userAgent:ch.userAgent||''})).then(function(){status('')},function(e){console.warn('[Naghme] openExternal',e);return viaShare()});
 }
 return viaShare();
}
function addButton(){
 var host=doc.querySelector('#tvpage .tvnow');
 if(!host||$('tvExternal'))return;
 /* دکمه در ردیف مستقل قرار می‌گیرد تا با کنترل‌های کیفیت، تکرار اتصال و تمام‌صفحه تداخل نکند. */
 var row=doc.createElement('div');
 row.id='tvExternalRow';row.className='tv-external-row';row.dir='rtl';
 var b=doc.createElement('button');
 b.type='button';b.id='tvExternal';b.className='btn-sm';b.setAttribute('data-ext','open');
 b.setAttribute('aria-label','باز کردن با برنامهٔ دیگر');b.title='باز کردن این شبکه با برنامهٔ دیگر (VLC، MX Player و…)';
 b.textContent='↗ باز کردن با برنامهٔ دیگر';
 row.appendChild(b);
 host.insertAdjacentElement('afterend',row);
}
function onOk(){
 tries=0;clearTimeout(failTimer);clearTimeout(retryTimer);
 var b=$('tvExternal');if(b)b.classList.remove('attn');
}
function onFail(){
 var c=cur();if(!c)return;
 if(c.key!==lastKey){lastKey=c.key;tries=0}
 clearTimeout(failTimer);
 failTimer=setTimeout(function(){
  var now=cur();if(!now||now.key!==lastKey)return;
  if(tries<MAX_AUTO){
   tries++;var n=tries;
   status('اتصال ناموفق بود؛ تلاش دوباره ('+n+' از '+MAX_AUTO+')…');
   clearTimeout(retryTimer);
   retryTimer=setTimeout(function(){
    var k=cur()&&cur().key;if(k!==lastKey)return;
    var rb=$('tvRetry');
    if(rb&&!rb.disabled){autoClick=true;try{rb.click()}finally{autoClick=false}}
   },1800*n);
  }else{
   status('پخش در این برنامه ممکن نشد. دکمهٔ «↗ برنامهٔ دیگر» را بزنید تا با برنامهٔ دیگری باز شود.');
   var b=$('tvExternal');if(b)b.classList.add('attn');
  }
 },80);
}
function bind(){
 polls++;
 var p=plugin();
 if(p&&!bound&&typeof p.addListener==='function'){
  bound=true;
  try{
   Promise.resolve(p.addListener('error',onFail)).catch(function(){});
   Promise.resolve(p.addListener('playing',onOk)).catch(function(){});
  }catch(_){bound=false}
 }
 var v=$('iptvVideo');
 if(v&&!vBound){vBound=true;v.addEventListener('error',onFail);v.addEventListener('playing',onOk)}
 if((bound&&vBound)||polls>60)clearInterval(pollTimer);
}
var pollTimer=0;
function init(){
 addButton();
 var page=$('tvpage');
 if(page&&g.MutationObserver)new MutationObserver(addButton).observe(page,{childList:true,subtree:true});
 doc.addEventListener('click',function(e){
  var t=e.target&&e.target.closest?e.target:null;if(!t)return;
  if(t.closest('[data-ext="open"]')){e.preventDefault();e.stopPropagation();openExternal();return}
  if(!autoClick&&t.closest('#tvRetry,[data-a="iptvplay"]'))tries=0;
 },true);
 bind();pollTimer=setInterval(bind,1500);
}
g.NaghmeExternal={open:openExternal};
if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',init,{once:true});else init();
})(window);
