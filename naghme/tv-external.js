/* Naghme — open the selected IPTV stream in another app. */
(function(g){
 'use strict';
 if(g.NaghmeExternal)return;
 var doc=g.document,row=null,button=null,panel=null;
 function current(){try{return typeof g.NaghmeGetIPTVCurrent==='function'?g.NaghmeGetIPTVCurrent():null}catch(_){return null}}
 function status(message){var el=doc.getElementById('iptvStatus');if(el)el.textContent=message||''}
 function copy(value){
  if(g.navigator.clipboard&&g.navigator.clipboard.writeText)return g.navigator.clipboard.writeText(value);
  return new Promise(function(resolve,reject){var input=panel&&panel.querySelector('input');if(!input){reject(new Error('copy unavailable'));return}input.focus();input.select();try{if(doc.execCommand('copy'))resolve();else reject(new Error('copy failed'))}catch(e){reject(e)}});
 }
 function showLink(ch){
  if(!panel){panel=doc.createElement('div');panel.id='tvExtPanel';panel.dir='rtl';
   panel.innerHTML='<p>بازکردن مستقیم در دسترس نیست. نشانی را کپی کنید و در VLC، MX Player یا Kodi از بخش Network Stream باز کنید.</p><div class="row"><input type="text" readonly aria-label="نشانی پخش"><button type="button" class="btn-sm" data-ext-copy>کپی لینک</button><button type="button" class="btn-sm" data-ext-close>بستن</button></div>';
   row.parentNode.insertBefore(panel,row.nextSibling);
   panel.addEventListener('click',function(e){if(e.target.closest('[data-ext-copy]'))copy(panel.querySelector('input').value).then(function(){status('لینک کپی شد.')},function(){status('کپی خودکار انجام نشد؛ نشانی را دستی انتخاب و کپی کنید.')});if(e.target.closest('[data-ext-close]'))panel.hidden=true});
  }
  panel.querySelector('input').value=ch.url;panel.hidden=false;
 }
 function shareOrCopy(ch){if(g.navigator.share){try{Promise.resolve(g.navigator.share({title:ch.name||'شبکه',url:ch.url})).catch(function(e){if(!e||e.name!=='AbortError')showLink(ch)})}catch(_){showLink(ch)}}else showLink(ch)}
 function open(){
  var ch=current();if(!ch||!ch.url){status('ابتدا یک شبکه را انتخاب کنید.');return}
  if(!/^https?:\/\//i.test(ch.url)){status('این نوع فایل یا نشانی برای ارسال به برنامهٔ دیگر پشتیبانی نمی‌شود.');return}
  var p=g.NaghmeVideoPlayer,api=p&&p.isNative&&p.get?p.get():null;
  if(api&&typeof api.openExternal==='function'){try{if(p.pause)Promise.resolve(p.pause()).catch(function(){});Promise.resolve(p.openExternal(ch.url,ch.name||'شبکه',ch.userAgent||'')).then(function(){status('')}).catch(function(e){console.warn('[NaghmeExternal]',e);shareOrCopy(ch)})}catch(e){shareOrCopy(ch)}return}
  shareOrCopy(ch);
 }
 function refresh(){
  var ch=current(),page=doc.getElementById('tvpage'),browse=page&&page.querySelector('.tvbrowse');if(!browse)return;
  if(!row){row=doc.createElement('div');row.className='tv-external-row';row.hidden=true;button=doc.createElement('button');button.type='button';button.id='tvExternal';button.textContent='↗ باز کردن با برنامهٔ دیگر';button.setAttribute('aria-label','باز کردن شبکه با برنامهٔ دیگر');button.title='باز کردن در VLC، MX Player یا Kodi';row.appendChild(button);var head=browse.querySelector('.tvhead');if(head)browse.insertBefore(row,head.nextSibling);else browse.insertBefore(row,browse.firstChild);button.addEventListener('click',open)}
  row.hidden=!(ch&&ch.url);
 }
 function init(){refresh();doc.addEventListener('naghme:iptv-current',refresh);var page=doc.getElementById('tvpage');if(page&&g.MutationObserver)new MutationObserver(refresh).observe(page,{childList:true,subtree:true})}
 g.NaghmeExternal={open:open,refresh:refresh};
 if(doc.readyState==='loading')doc.addEventListener('DOMContentLoaded',init,{once:true});else init();
})(window);
