(function(g){
 'use strict';
 var PASS_KEY='naghme-iptv-lock-pass-v1',LOCK_KEY='naghme-iptv-locks-v1';
 var locks={categories:[],channels:[]},lockSet={categories:new Set(),channels:new Set()},ready=false;
 var unlocked={categories:new Set(),channels:new Set()};
 var doc=g.document;
 function readLocks(){try{var x=JSON.parse(localStorage.getItem(LOCK_KEY)||'{}');locks={categories:Array.isArray(x.categories)?x.categories:[],channels:Array.isArray(x.channels)?x.channels:[]}}catch(_){locks={categories:[],channels:[]}}lockSet.categories=new Set(locks.categories);lockSet.channels=new Set(locks.channels);ready=true}
 function saveLocks(){try{localStorage.setItem(LOCK_KEY,JSON.stringify(locks));lockSet.categories=new Set(locks.categories);lockSet.channels=new Set(locks.channels)}catch(_){}}
 function getPass(){try{return JSON.parse(localStorage.getItem(PASS_KEY)||'null')}catch(_){return null}}
 function hex(a){return Array.prototype.map.call(new Uint8Array(a),function(x){return x.toString(16).padStart(2,'0')}).join('')}
 function salt(){var a=new Uint8Array(16);g.crypto.getRandomValues(a);return hex(a)}
 async function hash(value,s){if(!g.crypto||!g.crypto.subtle)throw new Error('رمزگذاری امن در این دستگاه در دسترس نیست.');var data=new TextEncoder().encode(s+':'+value);return hex(await g.crypto.subtle.digest('SHA-256',data))}
 async function setPassword(){
  var old=getPass();if(old){var previous=g.prompt('برای تغییر رمز، رمز فعلی را وارد کنید:');if(previous===null)return false;if(await hash(previous,old.salt)!==old.hash){g.alert('رمز فعلی نادرست است.');return false}}
  var a=g.prompt('رمز جدید را وارد کنید (حداقل ۴ نویسه):');if(a===null)return false;if(a.length<4){g.alert('رمز باید حداقل ۴ نویسه باشد.');return false}
  var b=g.prompt('رمز جدید را دوباره وارد کنید:');if(b!==a){g.alert('تکرار رمز مطابقت ندارد.');return false}
  var s=salt();localStorage.setItem(PASS_KEY,JSON.stringify({salt:s,hash:await hash(a,s)}));g.alert('رمز قفل IPTV ثبت شد.');return true;
 }
 async function verify(){
  var p=getPass();if(!p)return setPassword();
  var value=g.prompt('برای دسترسی به این بخش، رمز IPTV را وارد کنید:');if(value===null)return false;
  try{var ok=await hash(value,p.salt)===p.hash;if(!ok)g.alert('رمز واردشده صحیح نیست.');return ok}catch(e){g.alert(e.message||'بررسی رمز ناموفق بود.');return false}
 }
 function groupsOf(c){var a=Array.isArray(c&&c.groups)?c.groups:String(c&&c.group||'').split(';');return a.map(function(x){return String(x||'').trim()}).filter(Boolean)}
 function channelName(c){return String(c&&c.name||c&&c.key||'شبکه')}
 function esc(s){return String(s).replace(/[&<>"']/g,function(c){return {'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]})}
 function filterChannels(list){
  if(!ready)readLocks();
  return (list||[]).filter(function(c){
   var key=String(c&&c.key||'');
   if(lockSet.channels.has(key)&&!unlocked.channels.has(key))return false;
   var gs=groupsOf(c);
   for(var i=0;i<gs.length;i++)if(lockSet.categories.has(gs[i])&&!unlocked.categories.has(gs[i]))return false;
   return true;
  });
 }
 async function allow(kind,key){
  if(!ready)readLocks();
  key=String(key||'');
  if(!lockSet[kind].has(key))return true;
  if(unlocked[kind].has(key))return true;
  var ok=await verify();if(ok)unlocked[kind].add(key);return ok;
 }
 var dataCache=null;
 function currentData(){
  var tv=g.IPTV||{},mainList=tv.channels||[],iranList=tv.iranChannels||[];
  if(dataCache&&dataCache.mainList===mainList&&dataCache.iranList===iranList)return dataCache.data;
  var map=new Map(),cats=new Set();
  mainList.forEach(function(c){if(c&&c.key!==undefined)map.set(String(c.key),c);groupsOf(c).forEach(function(x){cats.add(x)})});
  iranList.forEach(function(c){if(c&&c.key!==undefined)map.set(String(c.key),c);groupsOf(c).forEach(function(x){cats.add(x)})});
  var data={channels:Array.from(map.values()),categories:Array.from(cats).sort(function(a,b){return a.localeCompare(b,'fa')})};
  dataCache={mainList:mainList,iranList:iranList,data:data};return data;
 }
 function openManager(){
  if(!ready)readLocks();
  var dlg=doc.getElementById('dlg');if(!dlg){g.alert('پنجرهٔ مدیریت در دسترس نیست.');return}
  if(dlg.open)dlg.close();
  var data=currentData();
  function rows(kind,items){
   return items.map(function(item){
    var key=kind==='categories'?item:String(item.key||''),label=kind==='categories'?item:channelName(item),extra=kind==='channels'?' <small>— '+esc(groupsOf(item).join('، ')||'بدون دسته')+'</small>':'';
    var locked=locks[kind].includes(key);
    return '<label class="iptv-lock-row"><input type="checkbox" data-lock-select="'+kind+'" value="'+esc(key)+'"><span>'+esc(label)+extra+'</span><b>'+(locked?'🔒 قفل':'🔓 آزاد')+'</b></label>';
   }).join('');
  }
  dlg.className='tv-settings-dialog iptv-lock-manager';
  dlg.innerHTML='<header class="tv-settings-head iptv-lock-head"><div><h3>مدیریت گروهی قفل‌ها</h3><p>موارد دلخواه را تیک بزنید؛ سپس قفل یا باز کنید.</p></div><button type="button" data-lock-close aria-label="بستن">✕</button></header>'+
   '<div class="iptv-lock-body">'+
   '<section class="iptv-lock-section"><h4>دسته‌ها <span>('+data.categories.length+')</span></h4><div class="iptv-lock-tools"><label><input type="checkbox" data-lock-all="categories"> انتخاب همهٔ دسته‌ها</label><small>🔒 یعنی قفل فعال است</small></div><div class="iptv-lock-list">'+(rows('categories',data.categories)||'<p>دسته‌ای موجود نیست.</p>')+'</div><div class="iptv-lock-actions"><button type="button" data-lock-apply="lock" data-lock-kind="categories">🔒 قفل انتخاب‌شده‌ها</button><button type="button" data-lock-apply="unlock" data-lock-kind="categories">🔓 بازکردن قفل</button></div></section>'+
   '<section class="iptv-lock-section"><h4>دسترسی سریع به کانال‌ها <span>('+data.channels.length+')</span></h4><div class="iptv-lock-tools"><select data-lock-category aria-label="انتخاب دسته برای مشاهده کانال‌ها"><option value="">همهٔ دسته‌ها — ابتدا جست‌وجو کنید</option>'+data.categories.map(function(c){return '<option value="'+esc(c)+'">'+esc(c)+'</option>'}).join('')+'</select><input type="search" data-lock-search placeholder="حداقل ۲ حرف از نام کانال…" aria-label="جست‌وجوی کانال‌ها"></div><div class="iptv-lock-tools"><label><input type="checkbox" data-lock-all="channels"> انتخاب همهٔ نتایج فعلی</label><small data-lock-result-count>برای سبک ماندن صفحه، هنوز کانالی بارگذاری نشده است.</small></div><div class="iptv-lock-list iptv-lock-channel-list" data-lock-channel-list><p>برای مشاهده، یک دسته انتخاب کنید یا نام کانال را جست‌وجو کنید.</p></div><button type="button" class="iptv-lock-more" data-lock-more hidden>نمایش کانال‌های بعدی</button><div class="iptv-lock-actions"><button type="button" data-lock-apply="lock" data-lock-kind="channels">🔒 قفل انتخاب‌شده‌ها</button><button type="button" data-lock-apply="unlock" data-lock-kind="channels">🔓 بازکردن قفل</button></div></section></div>'+
   '<footer class="iptv-lock-footer"><button type="button" data-lock-password>🔑 تغییر رمز</button><button type="button" data-lock-close class="ghost">بازگشت</button></footer>';
  dlg.showModal();
  var selectedChannels=new Set(),channelQuery='',channelCategory='',channelLimit=50,channelList=dlg.querySelector('[data-lock-channel-list]'),more=dlg.querySelector('[data-lock-more]'),resultCount=dlg.querySelector('[data-lock-result-count]');
  function matchingChannels(){var q=channelQuery.toLocaleLowerCase();if(!channelCategory&&q.length<2)return [];return data.channels.filter(function(c){var gs=groupsOf(c);var catOk=!channelCategory||gs.includes(channelCategory);var qOk=!q||channelName(c).toLocaleLowerCase().includes(q)||gs.join(' ').toLocaleLowerCase().includes(q);return catOk&&qOk})}
  function renderChannelPage(reset){if(reset)channelLimit=50;var found=matchingChannels(),slice=found.slice(0,channelLimit);channelList.innerHTML=slice.length?rows('channels',slice):'<p>'+(channelCategory||channelQuery.length>=2?'موردی پیدا نشد.':'برای مشاهده، یک دسته انتخاب کنید یا حداقل دو حرف جست‌وجو کنید.')+'</p>';channelList.querySelectorAll('[data-lock-select="channels"]').forEach(function(x){x.checked=selectedChannels.has(x.value)});more.hidden=channelLimit>=found.length;more.textContent='نمایش '+Math.min(50,found.length-channelLimit)+' کانال بعدی';resultCount.textContent=found.length?('نمایش '+slice.length+' از '+found.length+' نتیجه'):'';var all=dlg.querySelector('[data-lock-all="channels"]');all.checked=found.length>0&&found.every(function(c){return selectedChannels.has(String(c.key||''))});all.disabled=!found.length;}
  channelList.innerHTML='<p>برای مشاهده، یک دسته انتخاب کنید یا حداقل دو حرف جست‌وجو کنید.</p>';
  more.addEventListener('click',function(){channelLimit+=100;renderChannelPage(false)});
  dlg.addEventListener('cancel',function(e){e.preventDefault();dlg.close()},{once:true});
  dlg.querySelectorAll('[data-lock-close]').forEach(function(b){b.addEventListener('click',function(){dlg.close()})});
  dlg.querySelectorAll('[data-lock-all]').forEach(function(b){b.addEventListener('change',function(){dlg.querySelectorAll('[data-lock-select="'+b.dataset.lockAll+'"]').forEach(function(x){if(x.closest('label').hidden)return;x.checked=b.checked})})});
  var search=dlg.querySelector('[data-lock-search]'),categorySelect=dlg.querySelector('[data-lock-category]'),searchTimer=0;if(search)search.addEventListener('input',function(){channelQuery=search.value;clearTimeout(searchTimer);searchTimer=setTimeout(function(){renderChannelPage(true)},180)});if(categorySelect)categorySelect.addEventListener('change',function(){channelCategory=categorySelect.value;renderChannelPage(true)});
  channelList.addEventListener('change',function(e){var x=e.target.closest('[data-lock-select="channels"]');if(x){if(x.checked)selectedChannels.add(x.value);else selectedChannels.delete(x.value)}});
  dlg.querySelector('[data-lock-all="channels"]').addEventListener('change',function(e){matchingChannels().forEach(function(c){var k=String(c.key||'');if(e.target.checked)selectedChannels.add(k);else selectedChannels.delete(k)});renderChannelPage(false)});
  dlg.querySelector('[data-lock-password]').addEventListener('click',async function(){await setPassword()});
  dlg.querySelectorAll('[data-lock-apply]').forEach(function(b){b.addEventListener('click',async function(){
   var kind=b.dataset.lockKind,locking=b.dataset.lockApply==='lock',selected=kind==='channels'?Array.from(selectedChannels):Array.from(dlg.querySelectorAll('[data-lock-select="'+kind+'"]:checked')).map(function(x){return x.value});
   if(!selected.length){g.alert('ابتدا حداقل یک مورد را انتخاب کنید.');return}
   var changed=selected.filter(function(k){return locking?!locks[kind].includes(k):locks[kind].includes(k)});
   if(!changed.length){g.alert(locking?'همهٔ موارد انتخاب‌شده از قبل قفل هستند.':'مورد قفل‌شده‌ای در انتخاب شما وجود ندارد.');return}
   if(locking){if(!getPass()&&!await setPassword())return}
   else if(!await verify())return;
   changed.forEach(function(k){var i=locks[kind].indexOf(k);if(locking){if(i<0)locks[kind].push(k);unlocked[kind].delete(k)}else{if(i>=0)locks[kind].splice(i,1);unlocked[kind].delete(k)}});
   saveLocks();g.alert(changed.length+' مورد '+(locking?'قفل شد.':'از قفل خارج شد.'));
   openManager();
  })});
  var first=dlg.querySelector('[data-lock-select]');if(first)first.focus();
  dlg.querySelectorAll('[data-lock-select="categories"]').forEach(function(x){x.addEventListener('change',function(){var all=dlg.querySelector('[data-lock-all="categories"]');if(all){var list=dlg.querySelectorAll('[data-lock-select="categories"]');all.checked=Array.from(list).length>0&&Array.from(list).every(function(y){return y.checked})}})});
 }
 doc.addEventListener('click',function(e){
  var cat=e.target&&e.target.closest&&e.target.closest('[data-a="iptvcat"]');
  if(cat){var key=String(cat.getAttribute('data-v')||'');if(!locks.categories.includes(key))return;e.preventDefault();e.stopImmediatePropagation();allow('categories',key).then(function(ok){if(ok&&g.setIPTVCat)g.setIPTVCat(key)});return}
  var row=e.target&&e.target.closest&&e.target.closest('[data-a="iptvplay"]');
  if(row&&!(e.target.closest&&e.target.closest('button'))){var key=String(row.getAttribute('data-v')||'');if(!locks.channels.includes(key))return;e.preventDefault();e.stopImmediatePropagation();allow('channels',key).then(function(ok){if(ok&&g.playIPTV)g.playIPTV(key)})}
 },true);
 readLocks();
 g.NaghmeIPTVSecurity={openManager:openManager,allow:allow,filterChannels:filterChannels,isLocked:function(kind,key){return locks[kind].includes(String(key||''))}};
})(window);
