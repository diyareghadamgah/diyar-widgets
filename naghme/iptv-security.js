(function(g){
 'use strict';
 var PASS_KEY='naghme-iptv-lock-pass-v1',LOCK_KEY='naghme-iptv-locks-v1';
 var locks={categories:[],channels:[]},ready=false;
 function readLocks(){try{var x=JSON.parse(localStorage.getItem(LOCK_KEY)||'{}');locks={categories:Array.isArray(x.categories)?x.categories:[],channels:Array.isArray(x.channels)?x.channels:[]}}catch(_){locks={categories:[],channels:[]}}ready=true}
 function saveLocks(){try{localStorage.setItem(LOCK_KEY,JSON.stringify(locks))}catch(_){}}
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
 async function toggle(kind,key,label){
  if(!key){g.alert(kind==='categories'?'ابتدا یک دسته‌بندی را انتخاب کنید.':'ابتدا یک کانال را انتخاب کنید.');return}
  var arr=locks[kind],i=arr.indexOf(key);
  if(i>=0){if(!await verify())return;arr.splice(i,1);saveLocks();g.alert(label+' از حالت قفل خارج شد.');}
  else{if(!getPass()&&!await setPassword())return;arr.push(key);saveLocks();g.alert(label+' قفل شد.');}
 }
 async function openManager(){
  if(!ready)readLocks();
  var tv=g.IPTV||{},cat=String(tv.category||''),channel=tv.current;
  var choice=g.prompt('مدیریت قفل IPTV\n۱: قفل/بازکردن دستهٔ انتخاب‌شده\n۲: قفل/بازکردن کانال در حال پخش\n۳: تغییر رمز قفل\n\nشمارهٔ گزینه را وارد کنید:','1');
  if(choice===null)return;
  if(choice==='1'){if(cat==='همه'||cat==='موردعلاقه‌ها'){g.alert('ابتدا دسته‌بندی موردنظر را انتخاب کنید.');return}await toggle('categories',cat,'دستهٔ «'+cat+'»')}
  else if(choice==='2'){if(!channel){g.alert('ابتدا یک کانال را انتخاب و پخش کنید.');return}await toggle('channels',String(channel.key||''),'کانال «'+String(channel.name||'')+'»')}
  else if(choice==='3')await setPassword();
 }
 async function allow(kind,key){
  if(!ready)readLocks();
  if(!locks[kind].includes(key))return true;
  return verify();
 }
 document.addEventListener('click',function(e){
  var cat=e.target&&e.target.closest&&e.target.closest('[data-a="iptvcat"]');
  if(cat){var key=String(cat.getAttribute('data-v')||'');if(!locks.categories.includes(key))return;e.preventDefault();e.stopImmediatePropagation();allow('categories',key).then(function(ok){if(ok&&g.setIPTVCat)g.setIPTVCat(key)});return}
  var row=e.target&&e.target.closest&&e.target.closest('[data-a="iptvplay"]');
  if(row&&!(e.target.closest&&e.target.closest('button'))){var key=String(row.getAttribute('data-v')||'');if(!locks.channels.includes(key))return;e.preventDefault();e.stopImmediatePropagation();allow('channels',key).then(function(ok){if(ok&&g.playIPTV)g.playIPTV(key)})}
 },true);
 readLocks();
 g.NaghmeIPTVSecurity={openManager:openManager,allow:allow};
})(window);
