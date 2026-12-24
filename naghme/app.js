'use strict';
const $=s=>document.querySelector(s);let au=$('#au');   // عنصر فعال پخش (محلی یا لینک آنلاین)
const fa=n=>String(n).replace(/\d/g,d=>'۰۱۲۳۴۵۶۷۸۹'[d]);
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const fmt=s=>{s=Math.max(0,s|0);return fa(Math.floor(s/60)+':'+String(s%60).padStart(2,'0'))};
const MB=b=>fa((b/1048576).toFixed(b>1e9?0:1))+' مگابایت';
const toast=t=>{const e=$('#toast');e.textContent=t;e.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>e.classList.remove('on'),2600)};
/* ---------- IndexedDB ---------- */
const db=new Promise((res,rej)=>{const r=indexedDB.open('naghme',3);r.onupgradeneeded=()=>{const d=r.result;for(const n of ['songs','covers','files'])if(!d.objectStoreNames.contains(n))d.createObjectStore(n,{keyPath:'id'});if(!d.objectStoreNames.contains('kv'))d.createObjectStore('kv')};r.onsuccess=()=>res(r.result);r.onerror=()=>rej(r.error);r.onblocked=()=>rej(new Error('blocked'))});
const tx=async(st,m,f)=>{const d=await db;return new Promise((res,rej)=>{const t=d.transaction(st,m);let q;try{q=f(t.objectStore(st))}catch(e){t.abort();return rej(e)}t.oncomplete=()=>res(q&&q.result);t.onerror=()=>rej(t.error);t.onabort=()=>rej(t.error||new Error('abort'))})};
const kvGet=k=>tx('kv','readonly',s=>s.get(k)),kvSet=(k,v)=>tx('kv','readwrite',s=>s.put(v,k)).catch(e=>console.warn('kvSet',k,e));
const putMany=a=>tx('songs','readwrite',s=>{a.forEach(x=>s.put(x))}),delSong=id=>tx('songs','readwrite',s=>s.delete(id)),putCovers=a=>tx('covers','readwrite',s=>{a.forEach(x=>s.put(x))});
const replaceSongs=a=>tx('songs','readwrite',s=>{s.clear();a.forEach(x=>s.put(x))});
const delCovers=ids=>tx('covers','readwrite',s=>{ids.forEach(i=>s.delete(i))});
const putFile=o=>tx('files','readwrite',s=>s.put(o)),delFile=id=>tx('files','readwrite',s=>s.delete(id)),getStored=id=>tx('files','readonly',s=>s.get(id)),storedIds=()=>tx('files','readonly',s=>s.getAllKeys()),clearFiles=()=>tx('files','readwrite',s=>s.clear());

/* ---------- State ---------- */
const DEF_PATS='حلیه,حلیة,المتقین,halyat,quran,قرآن,voice,recorder,recording,ضبط,پیام صوتی,PTT';
const S={trees:[],songs:[],map:new Map(),files:new Map(),covers:new Map(),pl:[],imgs:{},hist:[],listen:0,q:[],qi:-1,shuffle:false,rep:0,view:{t:'home'},filter:'all',sort:'title',lim:100,dups:new Set(),eq:{on:true,p:'Normal',g:[0,0,0,0,0],pre:1,bal:0},cfg:{conc:3,skip:true,pats:DEF_PATS,min:0,copy:true},scan:null,counted:false,pos:null,resume:null,loadedId:null,tok:0,cache:new Map()};
/* ---------- تلویزیون اینترنتی (v2.2.8) ----------
   صفحه‌ی IPTV یک «پوسته‌ی ثابت» (#tvpage در index.html) است که فقط یک‌بار ساخته می‌شود؛ عنصر <video> هرگز از DOM حذف یا دوباره ساخته نمی‌شود.
   render() در این صفحه innerHTML را بازنویسی نمی‌کند؛ فقط بخش‌های تغییرکرده (فهرست/دسته‌ها/نام شبکه) به‌روز می‌شوند.
   انتخاب شبکه = فقط تعویض منبع ویدئو. فقط #iptvResults اسکرول می‌خورد. */
const IPTV_PAGE=150;
const IPTV_GROUP_FA={General:'عمومی',News:'خبر',Movies:'فیلم و سینما',Sports:'ورزشی',Entertainment:'سرگرمی',Documentary:'مستند',Kids:'کودک و نوجوان',Music:'موسیقی',Religious:'مذهبی',Lifestyle:'سبک زندگی',Education:'آموزشی',Business:'اقتصادی',Cooking:'آشپزی',Travel:'گردشگری',Weather:'آب‌وهوا',Legislative:'قانون‌گذاری',Shop:'فروشگاهی',Auto:'خودرو',Outdoor:'فضای باز',Series:'سریال',Comedy:'طنز',Family:'خانوادگی',Classic:'کلاسیک',Culture:'فرهنگی',Fashion:'مد و پوشاک',Health:'سلامت',History:'تاریخ',Hobby:'سرگرمی و علایق',Quiz:'مسابقه','Science Fiction':'علمی‌تخیلی','Sci-Fi':'علمی‌تخیلی',Other:'سایر'};
const IPTV_GROUP_EN=Object.fromEntries(Object.entries(IPTV_GROUP_FA).map(([en,fa])=>[fa,en]));
function iptvCategoryLabel(value){const v=String(value||'');if(v==='همه')return IPTV.lang==='en'?'All':'همه';if(v==='موردعلاقه‌ها')return IPTV.lang==='en'?'Favorites':'موردعلاقه‌ها';if(IPTV.lang==='en')return IPTV_GROUP_EN[v]||v;return IPTV_GROUP_FA[v]||v}
function iptvGroupDisplay(value){return String(value||'سایر').split(';').map(x=>iptvCategoryLabel(x.trim())).join('; ')}
function setIPTVLanguage(lang){IPTV.lang=lang==='en'?'en':'fa';kvSet('iptvLang',IPTV.lang);const b=$('#iptvLangToggle');if(b){b.textContent=IPTV.lang==='fa'?'EN':'فا';b.title=IPTV.lang==='fa'?'Switch IPTV categories to English':'تغییر دسته‌بندی‌های IPTV به فارسی';b.setAttribute('aria-label',b.title)}IPTV.chipSig='';IPTV.sig='';renderIPTV();}
const IPTV_DEFAULT_URL=getActivePlaylistUrl();
// فهرست‌های کشوری iptv-org به‌صورت تنبل و فقط هنگام انتخاب کشور دریافت می‌شوند.
const IPTV_COUNTRY_CODES='af dz am au al bh bb br bg kh ca cl cn co dk eg fi fr ge de gr hk hu is in id ir iq il it jp kw mo my mx mn ma nl nz no om pk ps pa pe ph pl pt qa ro ru sa rs sg sk ad ao ar aw at az bs bd by be bo ba bn bf cm cv cr hr cw cy cz cd do ec sv gq ee et fo fj gm gh gd gp gt gy ht hn'.split(' ');
const IPTV_COUNTRY_BASE='https://iptv-org.github.io/iptv/countries/';
const IPTV_EV_URL='https://eviptv.com/m3u/hasbahca_iptv.m3u';
// فهرست فارسی نکسا؛ منبع مکمل و مستقل، در صورت قطع‌شدن بدون اختلال در منابع اصلی.
const IPTV_NEXA_URL='https://raw.githubusercontent.com/itsyebekhe/nexa/main/playlist.m3u';
// دسته‌های مستقل جهانی از iptv-org؛ با انتخاب کاربر به فهرست اصلی اضافه می‌شوند.
const IPTV_GLOBAL_CATEGORY_SOURCES=[
 {url:'https://iptv-org.github.io/iptv/categories/sports.m3u',name:'شبکه‌های ورزشی جهانی'},
 {url:'https://iptv-org.github.io/iptv/categories/movies.m3u',name:'شبکه‌های فیلم و سینمای جهانی'},
 {url:'https://iptv-org.github.io/iptv/categories/news.m3u',name:'شبکه‌های خبری جهانی'}
];
// منابع مکمل M3U ارسالی؛ آدرس‌های تکراری در زمان ثبت حذف شده‌اند.
const IPTV_COMMUNITY_SOURCES=[
  "https://m3url.ru/avtomini.m3u",
  "https://m3url.ru/нашару_тв.m3u8",
  "https://m3url.ru/rain-6.m3u",
  "https://m3url.ru/545-tv.com.m3u8",
  "https://m3url.ru/vip-shara.m3u8",
  "https://m3url.ru/playlist.m3u8",
  "https://m3url.ru/Edos_edem.m3u",
  "https://m3url.ru/troya_tv.m3u",
  "https://m3url.ru/TV-nasha.m3u",
  "https://m3url.ru/pleylist_full.m3u",
  "https://m3url.ru/Iloock-591.m3u8",
  "https://m3url.ru/Iloock-3255.m3u8",
  "https://m3url.ru/Эдем-1911.m3u8",
  "https://m3url.ru/Эдем-3178.m3u8",
  "https://m3url.ru/Эдем-3255.m3u8",
  "https://m3url.ru/Эдем-3919.m3u8",
  "https://m3url.ru/castle-2.m3u",
  "https://m3url.ru/solyanka.m3u",
  "https://m3url.ru/multisource.m3u",
  "https://m3url.ru/546615.m3u",
  "https://m3url.ru/RU_тв.m3u",
  "https://m3url.ru/KZ_тв.m3u",
  "https://m3url.ru/yossotvt.m3u8",
  "https://m3url.ru/опiptv.m3u8",
  "https://m3url.ru/447689.m3u",
  "https://m3url.ru/63664.m3",
  "https://m3url.ru/Russia.m3u",
  "https://m3url.ru/mitv-_(2).m3u8",
  "https://m3url.ru/ott.m3u",
  "https://m3url.ru/753344.m3u",
  "https://m3url.ru/sport.m3u",
  "https://m3url.ru/400427.m3u",
  "https://iptvbest.ru/i/bestK.m3u",
  "http://178.124.210.172:8000/playlist.m3u8",
  "https://m3url.ru/fri-3.m3u",
  "https://m3url.ru/fri-4.m3u",
  "https://m3url.ru/fri-5.m3u",
  "https://m3url.ru/боевики.m3u",
  "https://m3url.ru/390к.m3u8",
  "https://m3url.ru/857к.m3u8",
  "https://m3url.ru/Sport_126к.m3u",
  "https://m3url.ru/802к.m3u8",
  "https://m3url.ru/sport_84k",
  "https://m3url.ru/788к.m3u8",
  "https://m3url.ru/кино_каналы_71к.m3u",
  "https://m3url.ru/Setanta_Event.m3u",
  "https://m3url.ru/1038к.m3u8",
  "https://m3url.ru/ru.single.m3u",
  "https://m3url.ru/multi.m3u",
  "https://m3url.ru/tv-1.m3u",
  "https://m3url.ru/tv-2.m3u",
  "https://m3url.ru/tv-3.m3u",
  "https://m3url.ru/Censor_(1).m3u8",
  "https://m3url.ru/Xxx.m3u8",
  "https://m3url.ru/TV2.m3u",
  "https://m3url.ru/TV3.m3u",
  "https://m3url.ru/Cinema.m3u",
  "https://m3url.ru/Sport.m3u",
  "https://m3url.ru/ТВ.m3u",
  "https://m3url.ru/ТВ2.m3u8",
  "https://m3url.ru/ТВ3.m3u",
  "https://m3url.ru/Спорт.m3u",
  "https://m3url.ru/Спорт2.m3u",
  "https://m3url.ru/спорт.m3u",
  "https://m3url.ru/Sports.m3u",
  "https://m3url.ru/1686к.m3u",
  "https://m3url.ru/474к.m3u",
  "https://m3url.ru/1577к.m3u",
  "https://m3url.ru/TROYA.m3u8",
  "https://m3url.ru/385к.m3u8",
  "https://m3url.ru/2218к.m3u",
  "https://m3url.ru/2437к.m3u",
  "https://m3url.ru/2617к.m3u",
  "https://m3url.ru/3828к.m3u",
  "https://m3url.ru/1415к.m3u",
  "https://m3url.ru/Тв.m3u8",
  "https://m3url.ru/Тв2.m3u8",
  "https://m3url.ru/Тв3.m3u8",
  "https://m3url.ru/Тв4.m3u",
  "https://m3url.ru/Тв5.m3u",
  "https://m3url.ru/Тв6.m3u",
  "https://m3url.ru/Тв7.m3u8",
  "https://m3url.ru/vault-1.m3u",
  "https://m3url.ru/vault-2.m3u",
  "https://m3url.ru/vault-3.m3u",
  "https://m3url.ru/vault-4.m3u",
  "https://m3url.ru/vault-5.m3u",
  "https://m3url.ru/vault-6.m3u",
  "https://m3url.ru/vault-7.m3u",
  "https://m3url.ru/vault-8.m3u",
  "https://m3url.ru/vault-9.m3u",
  "https://m3url.ru/vault-10.m3u",
  "https://m3url.ru/vault-11.m3u",
  "https://m3url.ru/Tv.m3u",
  "https://m3url.ru/Tv2.m3u8",
  "https://m3url.ru/Tv3.m3u8",
  "https://m3url.ru/Kino.m3u",
  "https://m3url.ru/Kino2.m3u8",
  "https://m3url.ru/Kino3.m3u8",
  "https://m3url.ru/Kino4.m3u",
  "https://m3url.ru/Kino5.m3u8",
  "https://m3url.ru/Тв.m3u",
  "https://m3url.ru/Тв2.m3u",
  "https://m3url.ru/Тв3.m3u"
];

// مرورگر برای فهرست‌های iptv-org از Worker دارای CORS استفاده می‌کند؛ APK بومی آدرس اصلی را می‌خواند.
const IPTV_WORKER_ORIGIN='https://diyar-widgets.diyareghadamgah.workers.dev';
function iptvPlaylistProxyUrl(raw){
 if(raw===IPTV_DEFAULT_URL)return IPTV_WORKER_ORIGIN+'/iptv/index.m3u';
 const country=String(raw).match(/^https:\/\/iptv-org\.github\.io\/iptv\/countries\/([a-z]{2})\.m3u$/i);
 if(country)return IPTV_WORKER_ORIGIN+'/iptv/countries/'+country[1].toLowerCase()+'.m3u';
 const category=String(raw).match(/^https:\/\/iptv-org\.github\.io\/iptv\/categories\/(sports|movies|news)\.m3u$/i);
 if(category)return IPTV_WORKER_ORIGIN+'/iptv/categories/'+category[1].toLowerCase()+'.m3u';
 try{const u=new URL(raw);if(['m3url.ru','www.m3url.ru','iptvbest.ru','178.124.210.172'].includes(u.hostname))return IPTV_WORKER_ORIGIN+'/iptv/external?url='+encodeURIComponent(u.href);if(['http:','https:'].includes(u.protocol))return IPTV_WORKER_ORIGIN+'/iptv/custom?url='+encodeURIComponent(u.href)}catch{}
 return raw;
}
const iptvCountryCache=new Map();
const iptvCountryAliases={IR:'ایران',US:'آمریکا',RU:'روسیه',SU:'شوروی',GB:'بریتانیا',UK:'بریتانیا',TR:'ترکیه',DE:'آلمان',CN:'چین',IN:'هند',BR:'برزیل',CA:'کانادا',AU:'استرالیا',FR:'فرانسه',IT:'ایتالیا',JP:'ژاپن',SA:'عربستان سعودی',AE:'امارات متحده عربی',EG:'مصر',IQ:'عراق',PK:'پاکستان',PS:'فلسطین',QA:'قطر',KW:'کویت',BH:'بحرین',OM:'عمان',NZ:'نیوزیلند',NL:'هلند',GR:'یونان',ES:'اسپانیا',PT:'پرتغال',PL:'لهستان',RO:'رومانی',RS:'صربستان',AL:'آلبانی',AM:'ارمنستان',GE:'گرجستان',DK:'دانمارک',FI:'فنلاند',IS:'ایسلند',NO:'نروژ',HU:'مجارستان',BG:'بلغارستان',CL:'شیلی',CO:'کلمبیا',MX:'مکزیک',MA:'مراکش',ID:'اندونزی',MY:'مالزی',PH:'فیلیپین',SG:'سنگاپور',HK:'هنگ‌کنگ'};
function iptvCountryLabel(code){code=String(code||'').toUpperCase();return iptvCountryAliases[code]||iptvCountryName(code).fa||code}
function iptvFlag(code){return [...String(code||'').toUpperCase()].map(c=>String.fromCodePoint(127397+c.charCodeAt(0))).join('')}
const IPTV={url:IPTV_DEFAULT_URL,iranUrl:getActivePlaylistUrl(),channels:[],iranChannels:[],loading:false,error:'',playError:'',loadedAt:0,active:'',current:null,category:'همه',country:'همه',lang:'fa',iranMode:false,iranPlaylistLoaded:false,countrySig:'',extraUrls:[],favorites:[],favLoaded:false,query:'',filtered:[],shown:0,sig:'',chipSig:''};
window.IPTV=IPTV; // دسترسی امن پلیر بومی به فهرست کانال‌ها
let iptvHls=null,iptvHlsLoader=null,iptvDash=null,iptvDashLoader=null,iptvAttached='',iptvToken=0,iptvLoadGeneration=0,iptvOn=false,iptvBuilt=false,iptvQT=0;
let iptvScreenWakeLock=null,iptvWakeBound=false;
async function iptvKeepScreenAwake(on){
 if(!on){if(iptvScreenWakeLock){try{await iptvScreenWakeLock.release()}catch{}iptvScreenWakeLock=null}return}
 if(!iptvOn||document.visibilityState==='hidden'||!('wakeLock' in navigator)||iptvScreenWakeLock)return;
 try{iptvScreenWakeLock=await navigator.wakeLock.request('screen');iptvScreenWakeLock.addEventListener('release',()=>{iptvScreenWakeLock=null;if(iptvOn&&document.visibilityState==='visible'){const v=$('#iptvVideo');if(v&&!v.paused&&!v.ended)iptvKeepScreenAwake(true)}})}catch(e){console.warn('[Naghme] Screen Wake Lock unavailable',e)}
}
function bindIPTVScreenWakeLock(){
 if(iptvWakeBound)return;iptvWakeBound=true;
 const v=$('#iptvVideo');if(!v)return;
 ['playing'].forEach(n=>v.addEventListener(n,()=>iptvKeepScreenAwake(true)));
 ['pause','ended','error','emptied'].forEach(n=>v.addEventListener(n,()=>iptvKeepScreenAwake(false)));
 document.addEventListener('visibilitychange',()=>{if(document.visibilityState==='visible'){if(iptvOn&&v&&!v.paused&&!v.ended)iptvKeepScreenAwake(true)}else iptvKeepScreenAwake(false)});
}
const IPTV_IMPORTED={channels:[],localFiles:[],disabled:new Set(),restored:false,restoring:null};
function allImportedIPTV(){return [...IPTV_IMPORTED.channels.filter(c=>!IPTV_IMPORTED.disabled.has('file:'+String(c.importedFile||''))),...IPTV_IMPORTED.localFiles.filter(x=>!IPTV_IMPORTED.disabled.has('local:'+String(x.key||''))).map(x=>x.channel).filter(Boolean)]}
function dedupeIPTVChannels(list){
 const out=[],byId=new Map(),byName=new Map();
 const norm=v=>String(v||'').toLocaleLowerCase().replace(/ي/g,'ی').replace(/ك/g,'ک').replace(/[\s._-]+/g,' ').trim();
 for(const c of list||[]){
  if(!c)continue;
  const id=norm(c.id),name=norm(c.name),country=norm(c.country||((String(c.id||'').match(/\.([a-z]{2})(?:@|$)/i)||[])[1]||'')),group=norm(c.group);
  const idKey=id?'id:'+id:'',nameKey=name?'name:'+name+'|'+(country||group):'';
  let index=idKey&&byId.has(idKey)?byId.get(idKey):nameKey&&byName.has(nameKey)?byName.get(nameKey):undefined;
  if(index!==undefined){
   const prior=out[index];
   const groups=[...new Set([...(prior.groups||[]),...(c.groups||[])])];
   out[index]={...prior,logo:prior.logo||c.logo||'',country:prior.country||c.country||'',language:prior.language||c.language||'',id:prior.id||c.id||'',groups,group:groups.join('; '),search:iptvNorm([prior.search,...groups].join(' '))};
   if(idKey)byId.set(idKey,index);if(nameKey)byName.set(nameKey,index);
   continue;
  }
  index=out.length;out.push(c);if(idKey)byId.set(idKey,index);if(nameKey)byName.set(nameKey,index);
 }
 return out;
}
function mergeIPTVChannels(remote){return dedupeIPTVChannels([...(remote||[]),...allImportedIPTV()])}
async function restoreImportedIPTV(){
 if(IPTV_IMPORTED.restored)return;
 if(IPTV_IMPORTED.restoring)return IPTV_IMPORTED.restoring;
 IPTV_IMPORTED.restoring=(async()=>{
  try{IPTV_IMPORTED.channels=await kvGet('iptvImportedChannels')||[]}catch(e){console.warn('iptvImportedChannels',e)}
  try{IPTV_IMPORTED.disabled=new Set(await kvGet('iptvDisabledImports')||[])}catch(e){IPTV_IMPORTED.disabled=new Set()}
  let files=[];try{files=await kvGet('iptvLocalM3U8')||[]}catch(e){console.warn('iptvLocalM3U8',e)}
  for(const item of files){
   try{if(!item||!item.blob||typeof URL.createObjectURL!=='function')continue;
    const url=URL.createObjectURL(item.blob);
    const channel=iptvDecorate({name:item.name||'رسانهٔ محلی',group:'فایل‌های محلی',url,key:item.key||('local-media|'+(item.name||'')),localBlob:true,mimeType:item.mimeType||''});
    IPTV_IMPORTED.localFiles.push({...item,url,channel});
   }catch(e){console.warn('restore local M3U8',e)}
  }
 })();
 try{await IPTV_IMPORTED.restoring}finally{IPTV_IMPORTED.restored=true;IPTV_IMPORTED.restoring=null}
}
const iptvNorm=s=>String(s||'').toLocaleLowerCase().replace(/ي/g,'ی').replace(/ك/g,'ک');
function loadHlsLibrary(){if(window.Hls)return Promise.resolve(window.Hls);if(!iptvHlsLoader){iptvHlsLoader=new Promise((resolve,reject)=>{const urls=['https://cdn.jsdelivr.net/npm/hls.js@1.5.20/dist/hls.min.js','https://unpkg.com/hls.js@1.5.20/dist/hls.min.js'];let i=0;const next=()=>{if(i>=urls.length){iptvHlsLoader=null;reject(new Error('کتابخانه پخش HLS بارگیری نشد؛ اتصال اینترنت یا دسترسی به CDN را بررسی کنید.'));return}const sc=document.createElement('script');sc.src=urls[i++];sc.async=true;sc.onload=()=>window.Hls?resolve(window.Hls):next();sc.onerror=()=>next();document.head.appendChild(sc)};next()})}return iptvHlsLoader}
function loadIPTVDashLibrary(){if(window.dashjs)return Promise.resolve(window.dashjs);if(!iptvDashLoader){iptvDashLoader=new Promise((resolve,reject)=>{const urls=['https://cdn.jsdelivr.net/npm/dashjs@4.7.4/dist/dash.all.min.js','https://unpkg.com/dashjs@4.7.4/dist/dash.all.min.js'];let i=0;const next=()=>{if(i>=urls.length){iptvDashLoader=null;reject(new Error('کتابخانه پخش DASH بارگیری نشد؛ اتصال اینترنت یا دسترسی به CDN را بررسی کنید.'));return}const sc=document.createElement('script');sc.src=urls[i++];sc.async=true;sc.onload=()=>window.dashjs?resolve(window.dashjs):next();sc.onerror=()=>next();document.head.appendChild(sc)};next()})}return iptvDashLoader}
const iptvRegion={fa:null,en:null,cache:new Map()};
function iptvCountryName(code){
 code=String(code||'').trim().toUpperCase();if(code==='UK')code='GB';
 if(!/^[A-Z]{2}$/.test(code)||code==='ZZ')return {fa:'',en:''};
 let r=iptvRegion.cache.get(code);if(r)return r;
 r={fa:'',en:''};
 try{iptvRegion.fa=iptvRegion.fa||new Intl.DisplayNames(['fa'],{type:'region'});iptvRegion.en=iptvRegion.en||new Intl.DisplayNames(['en'],{type:'region'});r={fa:iptvRegion.fa.of(code)||'',en:iptvRegion.en.of(code)||''}}catch{}
 iptvRegion.cache.set(code,r);return r}
/* گروه‌ها (group-title با «;» جدا می‌شود) و متن جست‌وجو: نام، گروه، کشور (کد + نام فارسی/انگلیسی؛ اگر فهرست tvg-country نداشت از پسوند tvg-id مثل .uk)، زبان، شناسه */
function iptvDecorate(c){
 const invalidGroup=v=>!String(v==null?'':v).trim()||/^(undefined|null|unknown)$/i.test(String(v).trim());
 const rawGroups=String(c.group==null?'':c.group).split(';').map(x=>x.trim()).filter(x=>!invalidGroup(x));
 c.groups=[...new Set(rawGroups.length?rawGroups:['سایر'])];
 c.group=c.groups.join('; ');c.country=c.country||'';c.language=c.language||'';c.id=c.id||'';
 const codes=String(c.country).split(/[;,\\s]+/).filter(Boolean);
 if(!codes.length){const m=c.id.match(/\\.([a-z]{2})(?:@|$)/i);if(m)codes.push(m[1])}
 const names=codes.map(iptvCountryName);
 if(!c.country&&names[0]&&names[0].fa)c.country=names[0].fa;
 c.search=iptvNorm([c.name,c.group,c.country,...codes,...names.flatMap(n=>[n.fa,n.en]),c.language,c.id].join(' '));
 return c}
function iptvResolvePlaylistUrl(raw,baseUrl){
 const value=String(raw||'').trim().replace(/^["']|["']$/g,'');if(!value)return '';
 try{const u=baseUrl?new URL(value,baseUrl):new URL(value);return /^(https?:|rtsp:|rtmp:|udp:|rtp:|srt:|mmsh:|mmst:)$/.test(u.protocol)?u.href:''}catch{return ''}
}
function iptvPlaylistChannel(name,url,meta={}){
 const streamUrl=iptvResolvePlaylistUrl(url,meta.baseUrl);if(!streamUrl)return null;
 const cleanName=String(name||'').trim()||(()=>{try{return decodeURIComponent(new URL(streamUrl).pathname.split('/').pop()||'شبکه بدون نام')}catch{return 'شبکه بدون نام'}})();
 const item={name:cleanName,logo:meta.logo||'',group:meta.group||'سایر',country:meta.country||'',language:meta.language||'',id:meta.id||'',url:streamUrl,key:(meta.id||cleanName)+'|'+streamUrl};
 if(meta.mimeType)item.mimeType=meta.mimeType;
 if(meta.userAgent)item.userAgent=String(meta.userAgent).slice(0,512);
 return iptvDecorate(item);
}
function parseM3U(text,baseUrl){
 const source=String(text||'').replace(/^\uFEFF/,'').trim();if(!source)return [];
 const out=[],seen=new Set(),add=(name,url,meta={})=>{const c=iptvPlaylistChannel(name,url,{...meta,baseUrl});if(c&&!seen.has(c.key)){seen.add(c.key);out.push(c)}};
 const lines=source.split(/\r?\n/).map(x=>x.trim()).filter(Boolean),head=lines.slice(0,8).join('\n');
 if(/^\[playlist\]/im.test(head)){
  const fields={};for(const line of lines){const m=line.match(/^(File|Title|Length)(\d+)\s*=\s*(.*)$/i);if(m){const n=m[2];fields[n]??={};fields[n][m[1].toLowerCase()]=m[3].trim()}}
  Object.keys(fields).sort((a,b)=>Number(a)-Number(b)).forEach(n=>add(fields[n].title,fields[n].file));return out;
 }
 if(/<(?:\w+:)?playlist\b|<(?:\w+:)?asx\b|<(?:\w+:)?smil\b/i.test(source)){
  const decode=v=>String(v||'').replace(/&amp;/gi,'&').replace(/&quot;/gi,'"').replace(/&apos;/gi,"'").replace(/&lt;/gi,'<').replace(/&gt;/gi,'>');
  if(/<(?:\w+:)?playlist\b/i.test(source)){
   const tracks=[...source.matchAll(/<(?:\w+:)?track\b[^>]*>([\s\S]*?)<\/(?:\w+:)?track\s*>/gi)];
   for(const m of tracks){const body=m[1],loc=(body.match(/<(?:\w+:)?location\b[^>]*>([\s\S]*?)<\/(?:\w+:)?location\s*>/i)||[])[1],title=(body.match(/<(?:\w+:)?title\b[^>]*>([\s\S]*?)<\/(?:\w+:)?title\s*>/i)||[])[1];if(loc)add(decode(title),decode(loc))}
  }
  const entries=[...source.matchAll(/<(?:\w+:)?entry\b([^>]*)>([\s\S]*?)<\/(?:\w+:)?entry\s*>/gi)];
  for(const m of entries){const href=(m[1].match(/\b(?:href|ref)\s*=\s*["']([^"']+)["']/i)||[])[1]||(m[2].match(/<(?:\w+:)?ref\b[^>]*\bhref\s*=\s*["']([^"']+)["']/i)||[])[1];const title=(m[2].match(/<(?:\w+:)?title\b[^>]*>([\s\S]*?)<\/(?:\w+:)?title\s*>/i)||[])[1];if(href)add(decode(title),decode(href))}
  if(!out.length){const refs=[...source.matchAll(/<(?:\w+:)?ref\b[^>]*\b(?:href|src)\s*=\s*["']([^"']+)["'][^>]*>/gi)];for(const m of refs)add('',decode(m[1]))}
  if(!out.length){const media=[...source.matchAll(/<(?:\w+:)?(?:video|audio|media)\b([^>]*)>/gi)];for(const m of media){const src=(m[1].match(/\b(?:src|href)\s*=\s*["']([^"']+)["']/i)||[])[1],title=(m[1].match(/\btitle\s*=\s*["']([^"']+)["']/i)||[])[1];if(src)add(title,decode(src))}}
  return out;
 }
 if(/^\s*[\[{]/.test(source)){
  try{
   const root=JSON.parse(source),items=[];
   const walk=(value,depth=0)=>{if(depth>8||value==null)return;if(Array.isArray(value)){value.forEach(x=>walk(x,depth+1));return}if(typeof value==='string'){if(/^(?:https?:|rtsp:|rtmp:|udp:|rtp:|srt:)/i.test(value.trim()))items.push({name:'',url:value.trim()});return}if(typeof value!=='object')return;
    const url=value.url||value.stream_url||value.streamUrl||value.file||value.src||value.uri||value.link||value.play_url||value.playUrl;
    if(typeof url==='string'&&url.trim()){items.push({name:value.name||value.title||value.channel||value.tvg_name||value.tvgName||'',url,logo:value.logo||value.tvg_logo||value.tvgLogo||'',group:value.group||value.category||value.group_title||value.groupTitle||'سایر',country:value.country||'',language:value.language||'',id:value.id||value.tvg_id||value.tvgId||'',mimeType:value.mimeType||value.mime_type||''});return}
    for(const [k,v] of Object.entries(value)){if(['channels','items','streams','playlist','data','results','categories'].includes(k.toLowerCase()))walk(v,depth+1)}
   };
   walk(root);for(const item of items)add(item.name,item.url,item);return out;
  }catch{/* continue with URL-list detection */}
 }
 if(/^#EXTM3U\b/i.test(head)||/^#EXTINF(?::|\s)/im.test(source)){
  if(/#EXT-X-(?:STREAM-INF|TARGETDURATION|MEDIA-SEQUENCE|PLAYLIST-TYPE|KEY|MAP)\b/i.test(source)&&!/#EXTINF:[^\r\n]*(?:tvg-|group-title)/i.test(source))return [];
  let meta=null;
  for(const line of lines){
   if(/^#EXTINF/i.test(line)){
    let comma=-1,quote='';for(let i=0;i<line.length;i++){const ch=line[i];if((ch==='"'||ch==="'")&&(!quote||quote===ch))quote=quote?'':ch;else if(ch===','&&!quote){comma=i;break}}
    const attrs=line.slice(0,comma<0?line.length:comma),name=comma<0?'شبکه بدون نام':line.slice(comma+1).trim();
    const get=k=>{const m=attrs.match(new RegExp('(?:^|\\s)'+k+'\\s*=\\s*(?:"([^"]*)"|\\x27([^\\x27]*)\\x27|([^\\s,]+))','i'));return m?(m[1]??m[2]??m[3]??''):''};
    const rawGroup=get('group-title')||'سایر',isBroadcastArea=/^(?:c\/)?[a-z]{2}(?:\s*[,;]\s*(?:c\/)?[a-z]{2})*$/i.test(rawGroup),area=rawGroup.replace(/c\//gi,'').trim();
    meta={name:name||get('tvg-name')||'شبکه بدون نام',logo:get('tvg-logo'),group:isBroadcastArea?'شبکه‌های فارسی':rawGroup,country:get('tvg-country')||(isBroadcastArea?area:''),language:get('tvg-language'),id:get('tvg-id')};
   }else if(line.startsWith('#')){if(/^#EXTGRP:/i.test(line)&&meta)meta.group=line.slice(line.indexOf(':')+1).trim()||meta.group;else if(/^#EXTVLCOPT:http-user-agent=/i.test(line)&&meta){const ua=line.slice(line.indexOf('=')+1).trim().replace(/^['"]|['"]$/g,'');if(ua&&!/[\r\n]/.test(ua))meta.userAgent=ua.slice(0,512)}}
   else{const m=meta||{name:line,group:'سایر'};add(m.name,line,m);meta=null}
  }
  return out;
 }
 // Plain text files containing one stream URL per line.
 for(const line of lines){if(line.startsWith('#'))continue;if(/^(?:https?:|rtsp:|rtmp:|udp:|rtp:|srt:|mmsh:|mmst:)/i.test(line))add('',line,{group:'سایر'})}
 return out;
}
function iptvIsDirectMediaUrl(raw){
 try{const u=new URL(raw);if(!/^(https?:|rtsp:|rtmp:|udp:|rtp:|srt:|mmsh:|mmst:)$/.test(u.protocol))return false;return /\.(?:mp4|m4v|mov|webm|mkv|ts|m2ts|mpg|mpeg|mp3|aac|m4a|ogg|oga|opus|wav|flac|mpd)$/i.test(u.pathname)||!/^https?:$/.test(u.protocol)}catch{return false}
}
function iptvDirectMediaChannel(raw){
 let name='پخش مستقیم';try{name=decodeURIComponent(new URL(raw).pathname.split('/').pop()||name).replace(/\.[^.]+$/,'')||name}catch{}
 return iptvPlaylistChannel(name,raw,{group:'پخش مستقیم'});
}
function isIPTVNative(){return !!(window.NaghmeVideoPlayer&&window.NaghmeVideoPlayer.isNative)}
function syncIPTVFileButton(){const b=$('#iptvFileBtn');if(b)b.hidden=true}
const iptvRefresh=()=>{if(iptvOn&&S.view.t==='iptv')renderIPTV()};
window.NaghmeIPTVDiagnostics={get:()=>JSON.parse(JSON.stringify(IPTV.loadStats||{message:'هنوز فهرست بارگذاری نشده است.'}))};
async function loadIPTV(force=false){
 if(IPTV.loading||(!force&&IPTV.channels.length&&Date.now()-IPTV.loadedAt<3600000))return;
 const generation=++iptvLoadGeneration;
 IPTV.loading=true;IPTV.error='';iptvRefresh();
 try{
  await restoreImportedIPTV();
  if(!IPTV.favLoaded){try{IPTV.favorites=await kvGet('iptvFav')||[]}catch{IPTV.favorites=[]}IPTV.favLoaded=true}
  try{IPTV.extraUrls=await kvGet('iptvExtraUrls')||[]}catch{IPTV.extraUrls=[]}
  const fetchTextWithTimeout=async requestUrl=>{
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),60000);
   try{
    const response=await fetch(requestUrl,{cache:'no-store',signal:controller.signal});
    if(!response.ok){const detail=(await response.text()).slice(0,240).trim();throw new Error('HTTP '+response.status+(detail?' — '+detail:''))}
    return await response.text();
   }catch(e){
    if(controller.signal.aborted)throw new Error('مهلت دریافت فهرست پس از ۲۰ ثانیه تمام شد.');
    throw e;
   }finally{clearTimeout(timer)}
  };
  const fetchPlaylistText=async url=>{
   if(window.NaghmeVideoPlayer&&window.NaghmeVideoPlayer.isNative&&typeof window.NaghmeVideoPlayer.fetchText==='function'){
    const result=await window.NaghmeVideoPlayer.fetchText(url);return {text:result.text,url:result.url||url};
   }
   const proxyUrl=iptvPlaylistProxyUrl(url);let proxyError=null;
   try{
    const text=await fetchTextWithTimeout(proxyUrl);
    if(url!==IPTV_DEFAULT_URL||parseM3U(text,url).length>=1000)return {text,url};
    console.warn('IPTV proxy returned a short main playlist; retrying official source directly');
   }catch(error){
    proxyError=error;console.warn('IPTV proxy failed; retrying official source directly',error);
   }
   // GitHub Pages serves the official M3U with CORS. Use it as a fallback
   // so a broken/stale Worker can never silently reduce the main list to extras.
   if(url===IPTV_DEFAULT_URL){
    const text=await fetchTextWithTimeout(url);
    return {text,url};
   }
   throw new Error('دریافت منبع فهرست ناموفق بود؛ ممکن است قالب پشتیبانی نشود، سرور پاسخ ندهد یا دسترسی محدود باشد. '+(proxyError&&proxyError.message?proxyError.message:''));
  };
  const urls=IPTV.url?[IPTV.url]:[];
  if(IPTV.url===IPTV_DEFAULT_URL){urls.push(IPTV.iranUrl);urls.push(IPTV_EV_URL);urls.push(IPTV_NEXA_URL)}
  for(const extra of IPTV.extraUrls||[])if(extra&&extra.url&&!urls.includes(extra.url))urls.push(extra.url);
  const uniqueUrls=[...new Set(urls)];
  const results=await Promise.allSettled(uniqueUrls.map(async url=>{
   if(iptvIsDirectMediaUrl(url)){const channels=[{...iptvDirectMediaChannel(url),sourceUrl:url}];return {channels,stats:{url,rawLines:1,extinf:0,parsed:1}}}
   const fetched=await fetchPlaylistText(url),body=typeof fetched==='string'?fetched:fetched.text,base=typeof fetched==='string'?url:(fetched.url||url);
   let parsed=parseM3U(body,base);
   if(!parsed.length&&url!==IPTV_DEFAULT_URL&&/^#EXTM3U\b/i.test(String(body||'').trimStart())&&/#EXT-X-(?:STREAM-INF|TARGETDURATION|MEDIA-SEQUENCE|PLAYLIST-TYPE)/i.test(body))parsed=[iptvDirectMediaChannel(url)];
   if(url===IPTV_DEFAULT_URL&&parsed.length<1000)throw new Error('فهرست اصلی جهانی ناقص است؛ فقط '+fa(parsed.length)+' شبکه دریافت شد. دریافت منابع مکمل جایگزین فهرست اصلی نمی‌شود.');
   const stats={url,rawLines:String(body||'').split(/\r?\n/).length,extinf:(String(body||'').match(/^#EXTINF:/gim)||[]).length,parsed:parsed.length};
   return {channels:parsed.map(channel=>({...channel,sourceUrl:url})),stats};
  }));
  const mainPlaylistIndex=uniqueUrls.indexOf(IPTV_DEFAULT_URL);
  const mainFailed=IPTV.url===IPTV_DEFAULT_URL&&mainPlaylistIndex>=0&&results[mainPlaylistIndex]?.status!=='fulfilled';
  if(generation!==iptvLoadGeneration)return;
  if(mainFailed){
   // Never replace the full historical list with a handful of successful extras.
   // Keep whatever was already displayed and report the primary-source failure.
   try{await restoreImportedIPTV()}catch{}
   IPTV.channels=mergeIPTVChannels(IPTV.channels);
   const reason=results[mainPlaylistIndex]?.reason;
   IPTV.error='منبع اصلی جهانی IPTV دریافت نشد یا ناقص بود: '+(reason?.message||'خطای نامشخص')+'؛ منابع مکمل جایگزین فهرست اصلی نشدند و فهرست قبلی حفظ شد.';
   IPTV.loadedAt=0;
   return;
  }
  const successful=results.filter(x=>x.status==='fulfilled').map(x=>x.value);
  const merged=successful.flatMap(x=>x.channels);
  const a=dedupeIPTVChannels(merged);
  IPTV.loadStats={at:Date.now(),sources:successful.map(x=>x.stats),failed:results.map((x,i)=>x.status==='rejected'?{url:uniqueUrls[i],error:String(x.reason?.message||x.reason||'خطا')}:null).filter(Boolean),rawParsed:merged.length,uniqueRemote:a.length,imported:allImportedIPTV().length,final:dedupeIPTVChannels([...a,...allImportedIPTV()]).length};
  if(!a.length&&!allImportedIPTV().length){const reason=results.find(x=>x.status==='rejected')?.reason;throw new Error(reason?.message||'هیچ کانالی از فهرست‌ها دریافت نشد')}
  IPTV.channels=mergeIPTVChannels(a);IPTV.loadedAt=Date.now();
  const failedExtra=(IPTV.extraUrls||[]).filter(extra=>{const i=uniqueUrls.indexOf(extra.url);return i<0||results[i]?.status!=='fulfilled'||!results[i]?.value?.channels?.length});
  if(failedExtra.length)IPTV.error='تعدادی از فهرست‌های مکمل دستی پاسخ ندادند ('+fa(failedExtra.length)+' مورد)؛ منابع موفق و شبکه‌های قبلی حفظ شدند.';
  if(!a.length&&allImportedIPTV().length)IPTV.error='فهرست اینترنتی کانالی برنگرداند؛ کانال‌های فایل‌های واردشده حفظ شده‌اند.';
 }catch(e){
  if(generation!==iptvLoadGeneration)return;
  try{await restoreImportedIPTV()}catch{}
  IPTV.channels=mergeIPTVChannels(IPTV.channels);
  IPTV.error=!IPTV.url?'آدرس فهرست تنظیم نشده است؛ از «مدیریت فهرست» آدرس تازه وارد کنید یا فایل M3U را بارگذاری کنید.':'دریافت فهرست ناموفق بود: '+(e.message||'خطای شبکه')+' — '+(IPTV.channels.length?'کانال‌های فایل‌های واردشده همچنان در دسترس‌اند.':'ممکن است دسترسی CORS یا اینترنت محدود باشد.');
 }
 finally{if(generation===iptvLoadGeneration){IPTV.loading=false;iptvRefresh()}}
}
let iptvCommunityPromise=null;
async function loadIPTVCommunitySources(){
 if(iptvCommunityPromise||IPTV.url!==IPTV_DEFAULT_URL)return iptvCommunityPromise;
 iptvCommunityPromise=(async()=>{
  const cacheKey='iptvCommunityM3UCache';
  try{
   const saved=await kvGet(cacheKey);
   if(saved&&Array.isArray(saved.channels)&&saved.channels.length&&Date.now()-Number(saved.savedAt||0)<6*60*60*1000){
    if(IPTV.url===IPTV_DEFAULT_URL){IPTV.channels=mergeIPTVChannels([...IPTV.channels,...saved.channels]);IPTV.loadStats=Object.assign({},IPTV.loadStats||{},{community:{cache:true,parsed:saved.channels.length,final:IPTV.channels.length}});IPTV.chipSig='';IPTV.countrySig='';iptvRefresh()}
    return saved.channels.length;
   }
  }catch(e){console.warn('community IPTV cache',e)}
  const collected=[],failed=[];
  for(let i=0;i<IPTV_COMMUNITY_SOURCES.length;i+=12){
   if(IPTV.url!==IPTV_DEFAULT_URL)break;
   const batch=IPTV_COMMUNITY_SOURCES.slice(i,i+12);
   const results=await Promise.allSettled(batch.map(async url=>{
    let body;
    if(window.NaghmeVideoPlayer&&window.NaghmeVideoPlayer.isNative&&typeof window.NaghmeVideoPlayer.fetchText==='function'){
     const result=await window.NaghmeVideoPlayer.fetchText(url);body=result.text;
    }else{
     const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),10000);
     try{
      const response=await fetch(iptvPlaylistProxyUrl(url),{cache:'no-store',signal:controller.signal});
      if(!response.ok)throw Error('HTTP '+response.status);
      body=await response.text();
     }finally{clearTimeout(timer)}
    }
    const parsed=parseM3U(body,url).map(channel=>({...channel,sourceUrl:url}));
    if(!parsed.length)throw Error('empty playlist');
    return parsed;
   }));
   results.forEach((result,index)=>{if(result.status==='fulfilled')collected.push(...result.value);else failed.push(batch[index])});
   if(collected.length&&IPTV.url===IPTV_DEFAULT_URL){
    IPTV.channels=mergeIPTVChannels([...IPTV.channels,...collected]);
    IPTV.chipSig='';IPTV.countrySig='';iptvRefresh();
   }
  }
  if(collected.length){
   const communityUnique=dedupeIPTVChannels(collected);
   try{await kvSet(cacheKey,{savedAt:Date.now(),channels:communityUnique})}catch(e){console.warn('community IPTV cache save',e)}
   if(IPTV.url===IPTV_DEFAULT_URL){IPTV.loadStats=Object.assign({},IPTV.loadStats||{},{community:{cache:false,parsed:collected.length,unique:communityUnique.length,final:IPTV.channels.length,failed:failed.length}});iptvRefresh()}
  }
  if(failed.length&&IPTV.url===IPTV_DEFAULT_URL){
   IPTV.error='تعدادی از فهرست‌های مکمل پاسخ ندادند ('+fa(failed.length)+' از '+fa(IPTV_COMMUNITY_SOURCES.length)+' مورد)؛ فهرست‌های موفق بارگذاری شدند.';
   iptvRefresh();
  }
  return collected.length;
 })();
 try{return await iptvCommunityPromise}finally{iptvCommunityPromise=null}
}
/* ----- پخش: یک عنصر <video> ثابت و حداکثر یک نمونه‌ی HLS ----- */
function setIPTVStatus(m){const s=$('#iptvStatus');if(s)s.textContent=m||''}
function iptvRelease(){   // آزادسازی کامل منابع پخش (خروج از صفحه / تغییر آدرس فهرست)
 iptvToken++;
 if(iptvHls){try{iptvHls.destroy()}catch{}iptvHls=null}
 if(iptvDash){try{iptvDash.destroy()}catch{}iptvDash=null}
 const v=$('#iptvVideo');
 if(v){v.onerror=v.onplaying=v.onwaiting=null;try{v.pause()}catch{}v.removeAttribute('src');try{v.load()}catch{}}
 iptvAttached='';setIPTVStatus('')}
async function setIPTVPlaylistUrl(raw){
 await restoreImportedIPTV();
 const value=String(raw==null?'':raw).trim();
 if(value){try{const parsed=new URL(value);if(!/^(https?:|rtsp:|rtmp:|udp:|rtp:|srt:|mmsh:|mmst:)$/.test(parsed.protocol))throw new Error();}catch{return toast('آدرس معتبر نیست؛ نشانی کامل http، https یا لینک پخش مستقیم معتبر وارد کنید.')}}
 if(window.NaghmeNativeIPTV)window.NaghmeNativeIPTV.hide();
 iptvLoadGeneration++;IPTV.loading=false;iptvRelease();
 // حذف موقت فقط وضعیت نمایش را خاموش می‌کند؛ آدرس ذخیره‌شده دست‌نخورده می‌ماند.
 if(value){IPTV.url=value;await kvSet('iptvUrl',value);await kvSet('iptvDefaultEnabled',true)}
 else{IPTV.url='';await kvSet('iptvDefaultEnabled',false)}
 IPTV.channels=mergeIPTVChannels([]);IPTV.current=null;IPTV.active='';IPTV.playError='';IPTV.loadedAt=0;
 IPTV.error=value?'':'فهرست اینترنتی موقتاً پنهان شده است؛ برای بازگرداندن فهرست پیش‌فرض از گزینهٔ «بازگشت به فهرست پیش‌فرض نغمه» استفاده کن.';
 IPTV.category='همه';IPTV.country='همه';IPTV.iranMode=false;IPTV.query='';const search=$('#iptvSearch');if(search)search.value='';IPTV.sig='';IPTV.chipSig='';IPTV.countrySig='';renderIPTV();
 if(value)loadIPTV(true);
}
function addIPTVDirectChannel(nameValue='GEM TV',urlValue='https://d2e40kvaojifd6.cloudfront.net/stream/gem_tv/playlist.m3u8'){
 if(dlg.open)dlg.close();dlg._t=Date.now();
 dlg.innerHTML='<h3>افزودن شبکه با آدرس مستقیم</h3><p class="d">نام شبکه و نشانی کامل پخش را وارد کن. لینک باید با http یا https شروع شود.</p><label for="iptvDirectName">نام شبکه</label><input id="iptvDirectName" type="text" dir="auto" maxlength="100" placeholder="مثلاً GEM TV"><label for="iptvDirectUrl">آدرس مستقیم پخش</label><textarea id="iptvDirectUrl" rows="3" dir="ltr" style="width:100%;box-sizing:border-box" placeholder="https://example.com/playlist.m3u8"></textarea><button data-k="0" class="pri">ذخیره شبکه</button><button data-k="1" class="ghost">لغو</button>';
 $('#iptvDirectName').value=nameValue;$('#iptvDirectUrl').value=urlValue;
 dlg._b=[['',async()=>{const name=String($('#iptvDirectName').value||'').trim(),raw=String($('#iptvDirectUrl').value||'').trim();if(!name)return toast('نام شبکه را وارد کن.');let parsed;try{parsed=new URL(raw);if(!/^https?:$/.test(parsed.protocol))throw new Error()}catch{return toast('آدرس معتبر نیست؛ نشانی کامل http یا https وارد کن.')}await restoreImportedIPTV();const key='direct|'+iptvNorm(name)+'|'+raw;const channel=iptvDecorate({name,group:'شبکه‌های افزوده‌شده',url:raw,key});const map=new Map(IPTV_IMPORTED.channels.map(c=>[c.key,c]));map.set(key,channel);IPTV_IMPORTED.channels=[...map.values()];await kvSet('iptvImportedChannels',IPTV_IMPORTED.channels);IPTV.channels=mergeIPTVChannels(IPTV.channels);IPTV.category='همه';IPTV.sig='';IPTV.chipSig='';IPTV.error='';renderIPTV();toast('شبکهٔ «'+name+'» اضافه شد؛ برای پخش آن را از فهرست انتخاب کن.')}],['',()=>{}]];dlg.showModal();
}
async function removeIPTVDirectChannel(key){
 await restoreImportedIPTV();const channel=IPTV_IMPORTED.channels.find(c=>c.key===key);if(!channel)return toast('این شبکهٔ دستی پیدا نشد.');
 if(!confirm('شبکهٔ «'+channel.name+'» از فهرست حذف شود؟'))return;
 if(IPTV.current&&IPTV.current.key===key){if(window.NaghmeNativeIPTV)try{window.NaghmeNativeIPTV.hide()}catch{}iptvRelease();IPTV.current=null;IPTV.active='';}
 IPTV_IMPORTED.channels=IPTV_IMPORTED.channels.filter(c=>c.key!==key);IPTV.favorites=IPTV.favorites.filter(k=>k!==key);await kvSet('iptvImportedChannels',IPTV_IMPORTED.channels);await kvSet('iptvFav',IPTV.favorites);
 IPTV.channels=mergeIPTVChannels(IPTV.channels.filter(c=>c.key!==key));IPTV.sig='';IPTV.chipSig='';renderIPTV();toast('شبکه حذف شد.');
}
async function removeIPTVImportedItem(key){
 await restoreImportedIPTV();
 const direct=IPTV_IMPORTED.channels.find(c=>c.key===key&&String(c.key).startsWith('direct|'));
 if(direct)return removeIPTVDirectChannel(key);
 const local=IPTV_IMPORTED.localFiles.find(x=>x.key===key);
 const channel=IPTV_IMPORTED.channels.find(c=>c.key===key);
 if(!local&&!channel)return toast('فایل واردشده پیدا نشد.');
 const fileName=local?local.name:channel.importedFile;
 if(local){
  if(!confirm('فایل «'+local.name+'» از فهرست نغمه حذف شود؟'))return;
  if(IPTV.current&&IPTV.current.key===key){if(window.NaghmeNativeIPTV)try{window.NaghmeNativeIPTV.hide()}catch{}iptvRelease();IPTV.current=null;IPTV.active='';}
  if(local.url)try{URL.revokeObjectURL(local.url)}catch{}
  IPTV_IMPORTED.localFiles=IPTV_IMPORTED.localFiles.filter(x=>x.key!==key);
  await kvSet('iptvLocalM3U8',IPTV_IMPORTED.localFiles.map(({url,channel,...item})=>item));
  IPTV.favorites=IPTV.favorites.filter(k=>k!==key);
  await kvSet('iptvFav',IPTV.favorites);
  IPTV.channels=mergeIPTVChannels(IPTV.channels.filter(c=>c.key!==key));
  IPTV.sig='';IPTV.chipSig='';renderIPTV();toast('فایل M3U8 حذف شد.');return;
 }
 if(!fileName)return toast('نام فایل واردشده مشخص نیست.');
 const keys=IPTV_IMPORTED.channels.filter(c=>c.importedFile===fileName).map(c=>c.key);
 if(!confirm('فایل «'+fileName+'» و '+fa(keys.length)+' شبکهٔ آن از فهرست حذف شوند؟'))return;
 if(IPTV.current&&keys.includes(IPTV.current.key)){if(window.NaghmeNativeIPTV)try{window.NaghmeNativeIPTV.hide()}catch{}iptvRelease();IPTV.current=null;IPTV.active='';}
 const removed=new Set(keys);
 IPTV_IMPORTED.channels=IPTV_IMPORTED.channels.filter(c=>c.importedFile!==fileName);
 IPTV.favorites=IPTV.favorites.filter(k=>!removed.has(k));
 await kvSet('iptvImportedChannels',IPTV_IMPORTED.channels);await kvSet('iptvFav',IPTV.favorites);
 IPTV.channels=mergeIPTVChannels(IPTV.channels.filter(c=>!removed.has(c.key)));
 IPTV.sig='';IPTV.chipSig='';renderIPTV();toast('فایل M3U و شبکه‌های آن حذف شدند.');
}
async function manageImportedIPTVFiles(){
 await restoreImportedIPTV();
 const groups=[...new Map(IPTV_IMPORTED.channels.filter(c=>c.importedFile).map(c=>[c.importedFile,{name:c.importedFile,keys:[]}])).values()];
 for(const g of groups)g.keys=IPTV_IMPORTED.channels.filter(c=>c.importedFile===g.name).map(c=>c.key);
 const locals=IPTV_IMPORTED.localFiles.map(x=>({name:x.name||'رسانهٔ محلی',keys:[x.key],local:true}));
 const files=[...groups,...locals];
 const actions=[
  ['📂 افزودن دائمی فایل فهرست یا رسانه از دستگاه',()=>{const input=$('#iptvFile');if(input){input.value='';input.click()}}],
  ['📄 فهرست پیش‌فرض نغمه (آنلاین)',()=>setIPTVPlaylistUrl(IPTV_DEFAULT_URL)]
 ];
 if(files.length){
  actions.push(...files.map(file=>[
   '🗑 حذف «'+file.name+'» ('+fa(file.keys.length)+' شبکه)',
   async()=>{await removeIPTVImportedItem(file.keys[0]);await manageImportedIPTVFiles()}
  ]));
  actions.push(['حذف همهٔ فایل‌های واردشده ('+fa(files.length)+' فایل)',async()=>{
   const keys=new Set([...groups.flatMap(g=>g.keys),...locals.flatMap(g=>g.keys)]);
   if(!keys.size)return;
   if(!confirm('همهٔ '+fa(files.length)+' فایل واردشده و تمام شبکه‌های داخل آن‌ها حذف شوند؟ فهرست پیش‌فرض و شبکه‌های دستی حذف نمی‌شوند.'))return;
   if(IPTV.current&&keys.has(IPTV.current.key)){if(window.NaghmeNativeIPTV)try{window.NaghmeNativeIPTV.hide()}catch{}iptvRelease();IPTV.current=null;IPTV.active='';}
   IPTV_IMPORTED.channels=IPTV_IMPORTED.channels.filter(c=>!c.importedFile);
   IPTV_IMPORTED.localFiles.forEach(x=>{if(x.url)try{URL.revokeObjectURL(x.url)}catch{}});
   IPTV_IMPORTED.localFiles=[];
   IPTV.favorites=IPTV.favorites.filter(k=>!keys.has(k));
   await kvSet('iptvImportedChannels',IPTV_IMPORTED.channels);
   await kvSet('iptvLocalM3U8',[]);
   await kvSet('iptvFav',IPTV.favorites);
   IPTV.channels=mergeIPTVChannels(IPTV.channels.filter(c=>!keys.has(c.key)));
   IPTV.sig='';IPTV.chipSig='';renderIPTV();toast('همهٔ فایل‌های واردشده و شبکه‌هایشان حذف شدند.');
   await manageImportedIPTVFiles();
  }]);
 }else actions.push(['هنوز فایلی وارد نشده است',()=>toast('برای شروع، گزینهٔ افزودن فایل M3U / M3U8 را بزنید.')]);
 sheet('مدیریت فایل‌های تلویزیون',actions,'فایل M3U همهٔ شبکه‌های داخل خودش را اضافه می‌کند و با حذف همان فایل، تمام شبکه‌هایش حذف می‌شوند. فایل M3U8 تکی هم از همین بخش قابل افزودن و حذف است. فهرست پیش‌فرض نغمه همیشه در دسترس می‌ماند و حذف نمی‌شود.');
}
async function manageDirectIPTVChannels(){
 await restoreImportedIPTV();
 const channels=IPTV_IMPORTED.channels.filter(c=>String(c.key||'').startsWith('direct|'));
 if(!channels.length)return toast('شبکهٔ دستی برای حذف وجود ندارد.');
 const actions=channels.map(c=>['🗑 حذف شبکهٔ «'+c.name+'»',()=>removeIPTVDirectChannel(c.key)]);
 sheet('مدیریت شبکه‌های دستی',actions,'شبکه‌هایی که با لینک مستقیم اضافه کرده‌ای در این بخش مدیریت و حذف می‌شوند.')}
async function toggleIPTVExtraSource(){
 await restoreImportedIPTV();try{IPTV.extraUrls=await kvGet('iptvExtraUrls')||[]}catch{IPTV.extraUrls=[]}
 const exists=IPTV.extraUrls.some(x=>x.url===IPTV_EV_URL);
 if(exists){
  if(!confirm('فهرست EVIPTV غیرفعال شود؟ فهرست پیش‌فرض نغمه، فهرست‌های قبلی و شبکه‌های واردشده حفظ می‌شوند.'))return;
  IPTV.extraUrls=IPTV.extraUrls.filter(x=>x.url!==IPTV_EV_URL);await kvSet('iptvExtraUrls',IPTV.extraUrls);
  IPTV.channels=IPTV.channels.filter(c=>c.sourceUrl!==IPTV_EV_URL);IPTV.loadedAt=0;IPTV.sig='';renderIPTV();toast('فهرست EVIPTV غیرفعال شد؛ فهرست قبلی باقی است.');return;
 }
 IPTV.extraUrls=[...IPTV.extraUrls,{url:IPTV_EV_URL,name:'EVIPTV جهانی'}];await kvSet('iptvExtraUrls',IPTV.extraUrls);
 IPTV.loadedAt=0;await loadIPTV(true);
 if(IPTV.channels.some(c=>c.sourceUrl===IPTV_EV_URL))toast('فهرست EVIPTV اضافه شد؛ فهرست قبلی هم حفظ شد.');
 else{IPTV.error='فهرست EVIPTV دریافت نشد؛ ممکن است نشانی HTTPS یا دسترسی CORS منبع در دسترس نباشد. فهرست قبلی حفظ شده است.';iptvRefresh();toast('EVIPTV دریافت نشد؛ منبع قبلی حذف نشده است.')}
}
async function toggleIPTVGlobalCategorySources(){
 await restoreImportedIPTV();
 try{IPTV.extraUrls=await kvGet('iptvExtraUrls')||[]}catch{IPTV.extraUrls=[]}
 const urls=new Set(IPTV_GLOBAL_CATEGORY_SOURCES.map(source=>source.url));
 const enabled=IPTV_GLOBAL_CATEGORY_SOURCES.every(source=>IPTV.extraUrls.some(x=>x.url===source.url));
 if(enabled){
  if(!confirm('دسته‌های جهانی ورزش، فیلم و خبر غیرفعال شوند؟ فهرست اصلی و سایر منابع حفظ می‌شوند.'))return;
  IPTV.extraUrls=IPTV.extraUrls.filter(x=>!urls.has(x.url));
  await kvSet('iptvExtraUrls',IPTV.extraUrls);
  if(IPTV.current&&urls.has(IPTV.current.sourceUrl)){
   if(window.NaghmeNativeIPTV)try{window.NaghmeNativeIPTV.hide()}catch{}
   iptvRelease();IPTV.current=null;IPTV.active='';
  }
  IPTV.channels=IPTV.channels.filter(c=>!urls.has(c.sourceUrl));
  IPTV.loadedAt=0;IPTV.sig='';IPTV.chipSig='';
  renderIPTV();toast('دسته‌های جهانی غیرفعال شدند؛ فهرست اصلی باقی است.');return;
 }
 const present=new Set(IPTV.extraUrls.map(x=>x.url));
 const missing=IPTV_GLOBAL_CATEGORY_SOURCES.filter(source=>!present.has(source.url));
 IPTV.extraUrls=[...IPTV.extraUrls,...missing];
 await kvSet('iptvExtraUrls',IPTV.extraUrls);
 IPTV.loadedAt=0;await loadIPTV(true);
 const count=IPTV.channels.filter(channel=>urls.has(channel.sourceUrl)).length;
 if(count)toast('دسته‌های جهانی اضافه شدند؛ '+fa(count)+' شبکه از منابع ورزش، فیلم و خبر دریافت شد.');
 else{IPTV.error='دسته‌های جهانی دریافت نشدند؛ فهرست اصلی و منابع قبلی حفظ شده‌اند.';iptvRefresh();toast('دریافت دسته‌های جهانی ناموفق بود؛ منابع قبلی حفظ شدند.')}
}
async function testTemporaryIPTVSources(mode){
 const run=async urls=>{
  const unique=[...new Set(urls.map(x=>String(x||'').trim()).filter(Boolean))];
  if(!unique.length){toast('آدرس معتبری برای آزمایش وارد نشده است.');return}
  toast('آزمایش موقت '+fa(unique.length)+' آدرس آغاز شد…');
  const testOne=async url=>{
   const started=Date.now();
   try{
    let body='';
    if(window.NaghmeVideoPlayer&&window.NaghmeVideoPlayer.isNative&&typeof window.NaghmeVideoPlayer.fetchText==='function'){
     const result=await Promise.race([window.NaghmeVideoPlayer.fetchText(url),new Promise((_,reject)=>setTimeout(()=>reject(new Error('مهلت ۱۲ ثانیه‌ای تمام شد')),12000))]);
     body=result.text||'';
    }else{
     const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
     try{const response=await fetch(iptvPlaylistProxyUrl(url),{cache:'no-store',signal:controller.signal});if(!response.ok)throw new Error('HTTP '+response.status);body=await response.text()}
     finally{clearTimeout(timer)}
    }
    const channels=parseM3U(body,url);
    return {url,count:channels.length,ms:Date.now()-started,status:channels.length?'active':'empty',error:''};
   }catch(e){return {url,count:0,ms:Date.now()-started,status:'failed',error:e&&e.name==='AbortError'?'مهلت دریافت تمام شد':(e.message||'خطای دریافت')}}
  };
  let cursor=0;const results=new Array(unique.length);
  const workers=Array.from({length:4},async()=>{while(cursor<unique.length){const i=cursor++;results[i]=await testOne(unique[i])}});
  await Promise.all(workers);showTemporaryIPTVReport(results);
 };
 if(mode==='url'){
  const value=prompt('آدرس فهرست‌های IPTV با قالب M3U، M3U8، PLS، XSPF، ASX، JSON یا TXT را وارد کن؛ هر آدرس در یک خط.\\nاین آزمایش هیچ آدرسی را ذخیره نمی‌کند:','');
  if(value===null)return;
  await run(value.split(/[\\r\\n,;\\s]+/).filter(Boolean));return;
 }
 const input=document.createElement('input');
 input.type='file';input.accept='.m3u,.m3u8,.pls,.xspf,.asx,.xml,.smil,.json,.txt,audio/x-mpegurl,application/vnd.apple.mpegurl,application/pls+xml,application/xspf+xml,application/json,text/plain,application/xml';input.multiple=true;
 input.onchange=async()=>{
  const files=[...(input.files||[])];if(!files.length)return;
  const results=[];
  for(const file of files){
   try{const body=await file.text(),channels=parseM3U(body,file.name);results.push({url:'📂 '+file.name,count:channels.length,ms:0,status:channels.length?'active':'empty',error:''})}
   catch(e){results.push({url:'📂 '+file.name,count:0,ms:0,status:'failed',error:e.message||'خواندن فایل ناموفق بود'})}
  }
  showTemporaryIPTVReport(results);
 };
 input.click();
}
function showTemporaryIPTVReport(results){
 const active=results.filter(x=>x.status==='active').length,empty=results.filter(x=>x.status==='empty').length,failed=results.filter(x=>x.status==='failed').length;
 const report=results.map((x,i)=>(i+1)+'. '+(x.status==='active'?'فعال':x.status==='empty'?'خالی':'ناموفق')+' | '+x.count+' کانال | '+x.ms+'ms | '+x.url+(x.error?' | '+x.error:'')).join('\\n');
 const actions=[
  ['📋 کپی گزارش آزمایش موقت',()=>{if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(report).then(()=>toast('گزارش کپی شد.')).catch(()=>toast('کپی در این دستگاه در دسترس نیست.'));else toast('کپی در این دستگاه در دسترس نیست.')}],
  ['🔄 بازگشت به انتخاب آدرس یا فایل',()=>sheet('آزمایش موقت منابع IPTV',[['🔗 آزمایش آدرس‌های دلخواه',()=>testTemporaryIPTVSources('url')],['📂 آزمایش فایل فهرست از دستگاه',()=>testTemporaryIPTVSources('file')]],'آدرس‌ها و فایل‌ها فقط برای همین آزمایش خوانده می‌شوند و به فهرست نغمه اضافه یا ذخیره نمی‌شوند.')]
 ];
 for(const x of results){
  const label=x.status==='active'?'🟢 فعال':x.status==='empty'?'🟡 خالی':'🔴 ناموفق';
  actions.push([label+' | '+fa(x.count)+' کانال | '+(x.url.length>58?x.url.slice(0,55)+'…':x.url),()=>{const detail=x.url+'\\nتعداد کانال: '+x.count+'\\nزمان پاسخ: '+x.ms+' ms'+(x.error?'\\nخطا: '+x.error:'');if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(detail).then(()=>toast('جزئیات کپی شد.')).catch(()=>toast(detail));else toast(detail)}]);
 }
 sheet('نتیجه آزمایش موقت IPTV',actions,'🟢 فعال: '+fa(active)+'  •  🟡 خالی: '+fa(empty)+'  •  🔴 ناموفق: '+fa(failed)+'\\n\\nاین آزمایش موقت است؛ هیچ آدرس، فایل یا کانالی به منابع نغمه اضافه و ذخیره نمی‌شود. نتیجه فقط دریافت فهرست و استخراج کانال‌هاست، نه تضمین پخش زنده.');
}
async function testIPTVSourceHealth(){
 const __cm=(localStorage.getItem('naghme_countries_mode')==='1'&&(IPTV.extraUrls||[]).length>0);const urls=__cm?[...(IPTV.extraUrls||[]).map(x=>x&&x.url)].filter(Boolean):[IPTV.url,IPTV.iranUrl,IPTV_EV_URL,IPTV_NEXA_URL,...IPTV_GLOBAL_CATEGORY_SOURCES.map(x=>x.url),...(IPTV.extraUrls||[]).map(x=>x&&x.url),...(IPTV_COMMUNITY_SOURCES||[])].filter(Boolean);
 const unique=[...new Set(urls)];
 if(!unique.length){toast('منبعی برای آزمایش وجود ندارد.');return}
 IPTV.sourceHealthResults=[];
 toast('آزمایش '+fa(unique.length)+' منبع آغاز شد؛ ممکن است چند دقیقه طول بکشد.');
 const testOne=async url=>{
  const started=Date.now();
  try{
   let body='';
   if(window.NaghmeVideoPlayer&&window.NaghmeVideoPlayer.isNative&&typeof window.NaghmeVideoPlayer.fetchText==='function'){
    const result=await Promise.race([window.NaghmeVideoPlayer.fetchText(url),new Promise((_,reject)=>setTimeout(()=>reject(new Error('مهلت ۱۲ ثانیه‌ای تمام شد')),12000))]);
    body=result.text||'';
   }else{
    const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),12000);
    try{const response=await fetch(iptvPlaylistProxyUrl(url),{cache:'no-store',signal:controller.signal});if(!response.ok)throw new Error('HTTP '+response.status);body=await response.text()}
    finally{clearTimeout(timer)}
   }
   const channels=parseM3U(body,url);
   return {url,count:channels.length,ms:Date.now()-started,status:channels.length?'active':'empty',error:''};
  }catch(e){return {url,count:0,ms:Date.now()-started,status:'failed',error:e&&e.name==='AbortError'?'مهلت دریافت تمام شد':(e.message||'خطای دریافت')}}
 };
 let cursor=0;
 const workers=Array.from({length:6},async()=>{while(cursor<unique.length){const index=cursor++;IPTV.sourceHealthResults[index]=await testOne(unique[index])}});
 await Promise.all(workers);
 const results=IPTV.sourceHealthResults;
 const active=results.filter(x=>x.status==='active').length,empty=results.filter(x=>x.status==='empty').length,failed=results.filter(x=>x.status==='failed').length;
 const report=results.map((x,i)=>(i+1)+'. '+(x.status==='active'?'فعال':x.status==='empty'?'خالی':'ناموفق')+' | '+x.count+' کانال | '+x.ms+'ms | '+x.url+(x.error?' | '+x.error:'')).join('\n');
 const actions=[
  ['📋 کپی گزارش کامل آزمایش ('+fa(results.length)+' منبع)',()=>{if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(report).then(()=>toast('گزارش آزمایش کپی شد.')).catch(()=>toast('کپی گزارش در این دستگاه در دسترس نیست.'));else toast('کپی گزارش در این دستگاه در دسترس نیست.')}],
  ['🔄 آزمایش دوباره همهٔ منابع',()=>testIPTVSourceHealth()]
 ];
 for(const x of results){
  const label=x.status==='active'?'🟢 فعال':x.status==='empty'?'🟡 خالی':'🔴 ناموفق';
  let host=x.url;try{host=new URL(x.url).host+new URL(x.url).pathname}catch{}
  actions.push([label+' | '+fa(x.count)+' کانال | '+fa(x.ms)+' ms | '+host,()=>{const detail=x.url+'\nنتیجه: '+(x.status==='active'?'فعال':x.status==='empty'?'دریافت شد اما بدون کانال':'ناموفق')+'\nتعداد کانال: '+x.count+'\nزمان پاسخ: '+x.ms+' ms'+(x.error?'\nخطا: '+x.error:'');if(navigator.clipboard&&navigator.clipboard.writeText)navigator.clipboard.writeText(detail).then(()=>toast('جزئیات منبع کپی شد.')).catch(()=>toast(detail));else toast(detail)}]);
 }
 sheet('گزارش سلامت منابع IPTV',actions,'پایان آزمایش '+fa(results.length)+' منبع\n🟢 فعال: '+fa(active)+'  •  🟡 خالی: '+fa(empty)+'  •  🔴 ناموفق: '+fa(failed)+'\n\nاین تست فقط دریافت فایل فهرست و استخراج کانال‌ها را بررسی می‌کند؛ پخش زندهٔ تک‌تک کانال‌ها را تضمین نمی‌کند.');
}
function iptvSettingsSheet(title,groups,summary){
 if(dlg.open)dlg.close();dlg.className='iptv-settings-dialog';dlg._t=Date.now();
 const actions=[];
 const sections=groups.map(group=>{
  const buttons=group.items.map(item=>{
   const index=actions.push(item)-1,danger=/حذف|غیرفعال‌کردن/.test(item[0]);
   return '<button type="button" data-k="'+index+'" class="'+(danger?'iptv-setting-danger':'')+'"><span>'+esc(item[0])+'</span><span class="iptv-setting-arrow">‹</span></button>';
  }).join('');
  return '<section class="iptv-setting-group"><h4>'+esc(group.title)+'</h4>'+buttons+'</section>';
 }).join('');
 dlg.innerHTML='<header class="iptv-settings-head"><div><h3>⚙ '+esc(title)+'</h3><p>'+esc(summary)+'</p></div><button type="button" data-k="x" class="iptv-settings-close" aria-label="بستن">✕</button></header><div class="iptv-settings-body">'+sections+'</div><footer class="iptv-settings-foot"><button type="button" data-k="x" class="ghost">بستن تنظیمات</button></footer>';
 dlg._b=actions;dlg.showModal();
}

// ==========================================
// NAGHME DIRECT CHANNELS MANAGER
// ==========================================
async function toggleDirectChannel(key) {
    await restoreImportedIPTV();
    const dkey = 'direct:' + key;
    const wasDisabled = IPTV_IMPORTED.disabled.has(dkey);
    if (wasDisabled) {
        IPTV_IMPORTED.disabled.delete(dkey);
    } else {
        IPTV_IMPORTED.disabled.add(dkey);
    }
    await kvSet('iptvDisabledImports', [...IPTV_IMPORTED.disabled]);
    IPTV.channels = IPTV.channels.filter(c => c.key !== key);
    if (wasDisabled) {
        const channel = IPTV_IMPORTED.channels.find(c => c.key === key);
        if (channel) {
            IPTV.channels = mergeIPTVChannels([...IPTV.channels, channel]);
        }
    }
    IPTV.sig = ''; IPTV.chipSig = '';
    renderIPTV();
    toast(wasDisabled ? 'شبکه فعال شد.' : 'شبکه غیرفعال شد.');
}

async function manageDirectChannels() {
    await restoreImportedIPTV();
    const directs = IPTV_IMPORTED.channels.filter(c => String(c.key || '').startsWith('direct|'));
    if (!directs.length) {
        toast('شبکه دستی اضافه نشده است. از «افزودن شبکه با نشانی مستقیم» استفاده کنید.');
        return;
    }
    const actions = directs.map(ch => {
        const dkey = 'direct:' + ch.key;
        const isDisabled = IPTV_IMPORTED.disabled.has(dkey);
        const nm = ch.name || 'شبکه';
        return [
            (isDisabled ? '▶️ فعال‌کردن' : '⏸ غیرفعال‌کردن') + ' «' + nm + '»',
            async () => {
                await toggleDirectChannel(ch.key);
                await manageDirectChannels();
            }
        ];
    });
    actions.push(['🔙 بازگشت', () => {}]);
    sheet('شبکه‌های دستی (' + fa(directs.length) + ')', actions, 'شبکه‌های اضافه‌شده با نشانی مستقیم. غیرفعال‌سازی موقتی است.');
}

async function manageIPTVPlaylist(){
 await restoreImportedIPTV();try{IPTV.extraUrls=await kvGet('iptvExtraUrls')||[]}catch{IPTV.extraUrls=[]}
 const groups=[...new Map(IPTV_IMPORTED.channels.filter(c=>c.importedFile).map(c=>[c.importedFile,{name:c.importedFile,keys:[]}])).values()];
 for(const g of groups)g.keys=IPTV_IMPORTED.channels.filter(c=>c.importedFile===g.name).map(c=>c.key);
 const locals=IPTV_IMPORTED.localFiles.map(x=>({name:x.name||'فایل M3U8 محلی',keys:[x.key],local:true}));
 const files=[...groups,...locals],directCount=IPTV_IMPORTED.channels.filter(c=>String(c.key||'').startsWith('direct|')).length;
 const active=IPTV.url===IPTV_DEFAULT_URL?'فهرست پیش‌فرض نغمه':IPTV.url||'فهرست اینترنتی غیرفعال';
 const sourceActions=[
  ['🧪 بررسی سلامت منابع IPTV ('+fa(IPTV_COMMUNITY_SOURCES.length)+' منبع مکمل)',()=>testIPTVSourceHealth()],
  ['🌐 دریافت شبکه‌های مکمل (اختیاری)',()=>loadIPTVCommunitySources().then(n=>toast(fa(n)+' شبکه از منابع مکمل دریافت شد.')).catch(e=>toast('بارگذاری منابع مکمل ناموفق بود.'))],
  ['🧪 آزمایش موقت لینک یا فایل (بدون ذخیره)',()=>sheet('آزمایش موقت منابع IPTV',[['🔗 آزمایش آدرس‌های دلخواه',()=>testTemporaryIPTVSources('url')],['📂 آزمایش فایل M3U / M3U8 از دستگاه',()=>testTemporaryIPTVSources('file')]],'آدرس‌ها و فایل‌ها فقط برای همین آزمایش خوانده می‌شوند و به فهرست نغمه اضافه یا ذخیره نمی‌شوند.')],
  ['🔗 افزودن یا تغییر نشانی فهرست آنلاین',()=>{const value=prompt('نشانی کامل فهرست IPTV (M3U/M3U8/PLS/XSPF/ASX/JSON/TXT):',IPTV.url||'');if(value!==null)setIPTVPlaylistUrl(value)}],
  ['⚡ افزودن سریع (دکمه‌های پنل)',()=>{
    const quickList=[
      ['🛰️ Nexus Best — آرشیو جهانی','https://dearbulut.github.io/iptv/playlists/best.m3u'],
      ['🌍 Nexus Index — جهانی','https://dearbulut.github.io/iptv/playlists/index.m3u'],
      ['📡 Nexus Online — آنلاین','https://dearbulut.github.io/iptv/playlists/online.m3u'],
      ['📺 Avto-Full — کانال','https://iptv.org.ua/iptv/avto-full.m3u'],
      ['🇮🇷 فارسی ایران (shayanline)','https://raw.githubusercontent.com/shayanline/iptv-iran/main/playlists/fa/iran.m3u'],
      ['🇮🇷 فقط ایران (IPTV-org)','https://iptv-org.github.io/iptv/countries/ir.m3u'],
      ['🌐 همه جهان (IPTV-org)','https://iptv-org.github.io/iptv/index.m3u'],
      ['⚽ ورزشی جهانی (IPTV-org)','https://iptv-org.github.io/iptv/categories/sports.m3u'],
      ['📰 خبری جهانی (IPTV-org)','https://iptv-org.github.io/iptv/categories/news.m3u']
    ];
    const acts=quickList.map(function(p){
      var n=p[0],u=p[1];
      return [n,function(){setIPTVPlaylistUrl(u);toast('فهرست «'+n+'» فعال شد.');}];
    });
    sheet('⚡ افزودن سریع لیست‌های پیشنهادی',acts,'روی هر لیست بزنید تا فوراً به عنوان فهرست فعال تنظیم شود.');
  }],
  ['🌍 انتخاب کشورها (سرعت بیشتر)',()=>ncpShow(false)],
  ['📂 افزودن دائمی فایل فهرست از دستگاه (ذخیره در نغمه)',()=>{const input=$('#iptvFile');if(input){input.value='';input.click()}}],
  ['🔐 مدیریت قفل دسته‌ها و شبکه‌ها',()=>{if(window.NaghmeIPTVSecurity)window.NaghmeIPTVSecurity.openManager();else toast('بخش قفل هنوز بارگذاری نشده است.')}],
  ...(IPTV.url ? [
    ['⏸ غیرفعال‌کردن موقت فهرست اینترنتی فعلی', async () => {
      if (!confirm('فهرست اینترنتی فعلی موقتاً غیرفعال شود؟ آدرس حفظ می‌شود و برای فعال‌سازی مجدد نیازی به وارد کردن مجدد نیست.')) return;
      await kvSet('iptvSavedUrl', IPTV.url);
      setIPTVPlaylistUrl('');
    }]
  ] : (await kvGet('iptvSavedUrl').catch(() => '') ? [
    ['▶️ فعال‌کردن فهرست اینترنتی ذخیره‌شده', async () => {
      const saved = await kvGet('iptvSavedUrl').catch(() => '');
      if (!saved) return;
      setIPTVPlaylistUrl(saved);
      await kvSet('iptvSavedUrl', '');
    }]
  ] : [])),
  ['🌍 '+(IPTV.extraUrls.some(x=>x.url===IPTV_EV_URL)?'غیرفعال‌کردن':'افزودن')+' فهرست EVIPTV جهانی',()=>toggleIPTVExtraSource()],
  ['🎬 '+(IPTV_GLOBAL_CATEGORY_SOURCES.every(source=>IPTV.extraUrls.some(x=>x.url===source.url))?'غیرفعال‌کردن':'افزودن')+' دسته‌های جهانی ورزش، فیلم و خبر',()=>toggleIPTVGlobalCategorySources()],

  ['📺 افزودن شبکه با نشانی مستقیم',()=>addIPTVDirectChannel()],
 
    ['📁 مدیریت شبکه‌های دستی (' + fa(directCount) + ')', () => manageDirectChannels()],];
  const actions=[...sourceActions];
 const extraActions=[
  ['🌍 '+(IPTV.extraUrls.some(x=>x.url===IPTV_EV_URL)?'غیرفعال‌کردن':'افزودن')+' فهرست EVIPTV جهانی',()=>toggleIPTVExtraSource()],
  ['🎬 '+(IPTV_GLOBAL_CATEGORY_SOURCES.every(source=>IPTV.extraUrls.some(x=>x.url===source.url))?'غیرفعال‌کردن':'افزودن')+' دسته‌های جهانی ورزش، فیلم و خبر',()=>toggleIPTVGlobalCategorySources()]
 ];
 if(files.length){
  actions.push(...files.map(file=>{
   const disabledKey=file.local?'local:'+String(file.keys[0]||''):'file:'+String(file.name||'');
   const disabled=IPTV_IMPORTED.disabled.has(disabledKey);
   return [(disabled?'▶️ فعال‌کردن':'⏸ غیرفعال‌کردن')+' «'+file.name+'» ('+fa(file.keys.length)+' شبکه)',async()=>{
    if(disabled)IPTV_IMPORTED.disabled.delete(disabledKey);else IPTV_IMPORTED.disabled.add(disabledKey);
    await kvSet('iptvDisabledImports',[...IPTV_IMPORTED.disabled]);
    const allKeys=new Set([...IPTV_IMPORTED.channels.map(c=>c.key),...IPTV_IMPORTED.localFiles.map(x=>x.key)]);
    IPTV.channels=mergeIPTVChannels(IPTV.channels.filter(c=>!allKeys.has(c.key)));
    IPTV.sig='';IPTV.chipSig='';renderIPTV();toast(disabled?'فهرست واردشده فعال شد.':'فهرست واردشده غیرفعال شد.');
    await manageIPTVPlaylist();
   }];
  }));
  actions.push(...files.map(file=>['🗑 حذف «'+file.name+'» ('+fa(file.keys.length)+' شبکه)',async()=>{await removeIPTVImportedItem(file.keys[0]);await manageIPTVPlaylist()}]));
  actions.push(['🗑 حذف همهٔ فایل‌های واردشده ('+fa(files.length)+')',async()=>{
   const keys=new Set([...groups.flatMap(g=>g.keys),...locals.flatMap(g=>g.keys)]);
   if(!keys.size||!confirm('همهٔ '+fa(files.length)+' فایل واردشده و تمام شبکه‌های داخل آن‌ها حذف شوند؟ فهرست‌های اینترنتی، فهرست پیش‌فرض و شبکه‌های دستی حفظ می‌شوند.'))return;
   if(IPTV.current&&keys.has(IPTV.current.key)){if(window.NaghmeNativeIPTV)try{window.NaghmeNativeIPTV.hide()}catch{}iptvRelease();IPTV.current=null;IPTV.active='';}
   IPTV_IMPORTED.channels=IPTV_IMPORTED.channels.filter(c=>!c.importedFile);
   IPTV_IMPORTED.localFiles.forEach(x=>{if(x.url)try{URL.revokeObjectURL(x.url)}catch{}});IPTV_IMPORTED.localFiles=[];
   IPTV.favorites=IPTV.favorites.filter(k=>!keys.has(k));
   await kvSet('iptvImportedChannels',IPTV_IMPORTED.channels);await kvSet('iptvLocalM3U8',[]);await kvSet('iptvFav',IPTV.favorites);
   IPTV.channels=mergeIPTVChannels(IPTV.channels.filter(c=>!keys.has(c.key)));
   IPTV.sig='';IPTV.chipSig='';renderIPTV();toast('همهٔ فایل‌های واردشده حذف شدند.');await manageIPTVPlaylist();
  }]);
 }else actions.push(['📂 هنوز فایل محلی وارد نشده است',()=>toast('برای افزودن فایل، گزینهٔ افزودن فایل M3U / M3U8 را انتخاب کن.')]);
 openTVSettings(actions,'منبع فعال: '+active+'\nفایل‌های واردشده: '+fa(files.length)+' • شبکه‌های دستی: '+fa(IPTV_IMPORTED.channels.filter(c=>String(c.key||'').startsWith('direct|')).length)+'\n\nفایل‌های واردشده در حافظهٔ برنامه باقی می‌مانند؛ حذف هر فایل فقط شبکه‌های متعلق به همان فایل را پاک می‌کند.');
}
// تشخیص نوع جریان از پسوند، پارامترهای URL یا metadata؛ برای لینک‌های امضاشده و بدون پسوند هم کاربرد دارد.
function iptvStreamMimeType(channel){
 const raw=String(channel&&channel.url||'');
 const explicit=String(channel&&(channel.mimeType||channel.mime_type||channel.contentType||'')||'').trim().toLowerCase();
 if(/^(application\/(?:vnd\.apple\.mpegurl|x-mpegurl|dash\+xml)|video\/(?:mp2t|mp4)|audio\/(?:mpeg|aac))$/.test(explicit))return explicit;
 let u;try{u=new URL(raw)}catch{return ''}
 const hint=(u.pathname+' '+u.search+' '+String(channel&&(channel.type||channel.format)||'')).toLowerCase();
 if(/\.m3u8(?:$|[?#&])|(?:format|type|output)=?(?:m3u8|hls)|mpegurl/.test(hint))return 'application/x-mpegURL';
 if(/\.mpd(?:$|[?#&])|(?:format|type|output)=?dash|dash\+xml/.test(hint))return 'application/dash+xml';
 return '';
}
function iptvIsHls(channel){return /mpegurl/i.test(iptvStreamMimeType(channel))||/\.m3u8(?:$|[?#])/i.test(String(channel&&channel.url||''))}
function iptvIsDash(channel){return /dash\+xml/i.test(iptvStreamMimeType(channel))||/\.mpd(?:$|[?#])/i.test(String(channel&&channel.url||''))}
// فقط در نسخهٔ وب، آدرس HLS تلوبیون از Worker عبور می‌کند؛ مسیر APK بومی دست‌نخورده می‌ماند.
function iptvWebStreamUrl(raw){
 try{
  const u=new URL(raw);
  // نسخهٔ CMAF/HEVC بی‌بی‌سی در مرورگرهای اندروید همیشه رمزگشایی نمی‌شود؛ نسخهٔ HLS سازگارتر AVC را ترجیح بده.
  if(/vs-cmaf-pushb-ww-live\.akamaized\.net$/i.test(u.hostname)&&/bbc_persian_tv/i.test(u.pathname)&&/\.mpd$/i.test(u.pathname)){
   u.hostname='vs-hls-pushb-ww-live.akamaized.net';
   u.pathname=u.pathname.replace(/(?:hevc_iptv_mse_v0|pc_hd_abr_v2_akamai_dash_live|pc_hd_abr_v2)\.mpd$/i,'pc_hd_abr_v2.m3u8');
   return u.href;
  }
  const host=u.hostname.toLowerCase();
  if(host==='068382c8.kazaktelekom.com'&&u.pathname.startsWith('/iptv/'))return IPTV_WORKER_ORIGIN+'/edem?url='+encodeURIComponent(u.href);
  // Telewebion's current IRIB streams use per-channel edge hosts; proxy the exact
  // manifest URL rather than rebuilding it against a different legacy origin.
  if(/(^|\.)telewebion\.(?:ir|net|com)$/i.test(host)&&/\.m3u8$/i.test(u.pathname)){
   return IPTV_WORKER_ORIGIN+'/telewebion?url='+encodeURIComponent(u.href);
  }
  return raw;
 }catch{return raw}
}
async function attachIPTVPlayer(force){
 const ch=IPTV.current,v=$('#iptvVideo');
 if(!ch||!v||(!force&&iptvAttached===ch.key))return;
 const my=++iptvToken,stale=()=>my!==iptvToken;   // هر اتصال جدید، اتصال ناتمام قبلی را باطل می‌کند
 iptvAttached=ch.key;IPTV.playError='';
 if(iptvHls){try{iptvHls.destroy()}catch{}iptvHls=null}
 if(iptvDash){try{iptvDash.destroy()}catch{}iptvDash=null}
 v.onerror=v.onplaying=v.onwaiting=null;try{v.pause()}catch{}
 v.removeAttribute('src');v.load();
 setIPTVStatus('در حال اتصال به جریان زنده…');
 const fail=m=>{if(stale())return;IPTV.playError=m;setIPTVStatus(m)};
 const mediaError=()=>{
  const e=v.error,code=e?e.code:0;
  const names={1:'پخش لغو شد',2:'خطای شبکه/دریافت',3:'خطای رمزگشایی یا کُدک',4:'منبع یا قالب رسانه پشتیبانی نمی‌شود'};
  const detail=e&&e.message?e.message:'';
  const host=(()=>{try{return new URL(v.currentSrc||v.src).host}catch{return ''}})();
  return 'خطای مرورگر '+(code?'MEDIA_ERR_'+code:'نامشخص')+(names[code]?' ('+names[code]+')':'')+(detail?' — '+detail:'')+(host?' — سرور: '+host:'')+' — networkState='+v.networkState+'، readyState='+v.readyState;
 };
 const hint=e=>{if(stale()||IPTV.playError)return;if(e&&e.name==='NotAllowedError')setIPTVStatus('برای شروع پخش، دکمهٔ ▶ را روی ویدئو بزنید.')};
 v.onerror=()=>{if(stale()||!v.getAttribute('src'))return;const nativeInfo=IPTV.nativePlayError?' | خطای پلیر بومی: '+IPTV.nativePlayError:'';fail(mediaError()+nativeInfo)};
 v.onplaying=()=>{if(!stale())setIPTVStatus('')};
 v.onwaiting=()=>{if(!stale()&&!IPTV.playError)setIPTVStatus('در حال بافر…')};
 const url=iptvWebStreamUrl(ch.url);
 try{
  if(!/^(?:https?:|blob:)/i.test(url)){fail('این پروتکل در پخش‌کنندهٔ وب پشتیبانی نمی‌شود؛ برای RTSP/UDP و پیوندهای مشابه از نسخهٔ بومی اندروید استفاده کنید.');return}
  if(ch.localBlob){
   // فایل‌های محلی را مثل قبل به پخش‌کنندهٔ خود مرورگر بسپار.
   v.src=url;await v.play().catch(hint);return;
  }
  if(iptvIsDash(ch)||/\.mpd(?:$|[?#])/i.test(url)){
   const dashjs=await loadIPTVDashLibrary();if(stale())return;
   const player=dashjs.MediaPlayer().create();iptvDash=player;
   player.updateSettings({streaming:{lowLatencyEnabled:false,buffer:{fastSwitchEnabled:true}}});
   player.on(dashjs.MediaPlayer.events.ERROR,event=>{
    if(stale()||iptvDash!==player)return;
    const detail=event&&event.error&& (event.error.message||event.error.code)||event&&event.event||'خطای دریافت یا رمزگشایی DASH';
    fail('خطای پخش DASH — '+String(detail));
   });
   player.initialize(v,url,true);
   return;
  }
  if(iptvIsHls(ch)){
   // در وب، حتی اگر canPlayType مقدار truthy بدهد، HLS را با hls.js بگیر
   // تا manifest از Worker بازنویسی شود و segmentها از مسیر مجاز دریافت شوند.
   const Hls=await loadHlsLibrary();if(stale())return;
   if(!Hls.isSupported())throw new Error('این دستگاه از پخش HLS پشتیبانی نمی‌کند.');
   const h=new Hls({enableWorker:true,lowLatencyMode:false,manifestLoadingTimeOut:20000,levelLoadingTimeOut:20000,maxBufferLength:30,backBufferLength:30});iptvHls=h;let tries=0;
   h.on(Hls.Events.ERROR,(_,d)=>{if(stale()||iptvHls!==h||!d.fatal)return;
    if(d.type===Hls.ErrorTypes.NETWORK_ERROR&&tries++<3){setIPTVStatus('خطای دریافت جریان؛ تلاش دوباره…');try{h.startLoad()}catch{}return}
    if(d.type===Hls.ErrorTypes.MEDIA_ERROR&&tries++<3){try{h.recoverMediaError()}catch{}return}
    const response=d.response&&d.response.code?' HTTP '+d.response.code:'';
    const detail=d.details||d.reason||d.error&&d.error.message||'';
    fail((d.type===Hls.ErrorTypes.NETWORK_ERROR?'خطای شبکه در دریافت HLS':d.type===Hls.ErrorTypes.MEDIA_ERROR?'خطای رمزگشایی/کُدک HLS':'خطای غیرقابل‌بازیابی HLS')+response+(detail?' — '+detail:'')+' — '+(d.type||''));
    try{h.destroy()}catch{}if(iptvHls===h)iptvHls=null});
   h.on(Hls.Events.MANIFEST_PARSED,()=>{if(!stale()){updateIPTVQualityOptions(h.levels||[]);applyIPTVWebQuality(h);v.play().catch(hint)}});
   h.on(Hls.Events.LEVELS_UPDATED,()=>{if(!stale())updateIPTVQualityOptions(h.levels||[])});
   h.loadSource(url);h.attachMedia(v);
  }else{v.src=url;await v.play().catch(hint)}
 }catch(e){if(stale())return;iptvAttached='';fail(e.message||'پخش این شبکه ممکن نشد.')}
}
function updateIPTVQualityOptions(levels){
 const sel=$('#iptvQuality');if(!sel)return;const current=sel.value;const heights=[...new Set((levels||[]).map(x=>Number(x.height)||0).filter(x=>x>0))].sort((a,b)=>a-b);
 if(!heights.length)return;sel.innerHTML='<option value="0">خودکار</option>'+heights.map(h=>'<option value="'+h+'">'+h+'p</option>').join('');if([...sel.options].some(o=>o.value===current))sel.value=current;else sel.value='0';
}
function applyIPTVWebQuality(hls){const sel=$('#iptvQuality');if(!hls||!sel)return;const max=Number(sel.value)||0;if(!max){hls.currentLevel=-1;return}let idx=0;(hls.levels||[]).forEach((l,i)=>{if(Number(l.height)<=max)idx=i});hls.currentLevel=idx;}
function playIPTV(key){
 const ch=IPTV.channels.find(x=>x.key===key)||IPTV.iranChannels.find(x=>x.key===key);if(!ch)return;
 if(IPTV.current&&IPTV.current.key===key&&iptvAttached===key&&!IPTV.playError)return;   // کلیک دوباره روی شبکه‌ی در حال پخش، پخش را ریست نمی‌کند
 const box=$('#iptvResults');
 box.querySelectorAll('.tvrow.on').forEach(r=>r.classList.remove('on'));
 [...box.querySelectorAll('.tvrow')].forEach(r=>{if(r.dataset.v===key)r.classList.add('on')});
 IPTV.active=key;IPTV.current=ch;IPTV.playError='';
 updateIPTVNow();
 // فایل M3U8 محلی با blob: در WebView پخش می‌شود؛ آدرس‌های شبکه در Android به پلیر بومی می‌روند.
 const native=!!(window.NaghmeVideoPlayer&&window.NaghmeVideoPlayer.isNative&&window.NaghmeNativeIPTV&&!ch.localBlob);
 if(native){iptvRelease();window.NaghmeNativeIPTV.play(ch)}
 else{if(window.NaghmeNativeIPTV)window.NaghmeNativeIPTV.hide();document.body.classList.remove('native-player-active');attachIPTVPlayer(true);}   // بدون render و بدون دست‌زدن به فهرست/اسکرول
}
const retryIPTV=()=>{if(IPTV.current){if(window.NaghmeVideoPlayer&&window.NaghmeVideoPlayer.isNative&&window.NaghmeNativeIPTV&&!IPTV.current.localBlob){iptvRelease();window.NaghmeNativeIPTV.play(IPTV.current)}else{if(window.NaghmeNativeIPTV)window.NaghmeNativeIPTV.hide();document.body.classList.remove('native-player-active');attachIPTVPlayer(true)}}};
function toggleIPTVFav(key){
 IPTV.favorites=IPTV.favorites.includes(key)?IPTV.favorites.filter(x=>x!==key):[...IPTV.favorites,key];kvSet('iptvFav',IPTV.favorites);
 if(IPTV.category==='موردعلاقه‌ها'){renderIPTVList(true);return}
 const on=IPTV.favorites.includes(key);
 document.querySelectorAll('#iptvResults [data-a="iptvfav"]').forEach(b=>{if(b.dataset.v===key)b.textContent=on?'♥':'♡'});
}
/* ----- تمام‌صفحه IPTV: دکمهٔ خروج بومی روی لایهٔ ExoPlayer و CSS برای تنظیم ابعاد ----- */
function iptvFullscreen(on){
 const b=$('#tvbox'),fs=document.fullscreenElement||document.webkitFullscreenElement;
 const native=!!(window.NaghmeVideoPlayer&&window.NaghmeVideoPlayer.isNative&&window.NaghmeNativeIPTV&&!(IPTV.current&&IPTV.current.localBlob));
 if(!b)return;
 if(on===undefined)on=!(fs||b.classList.contains('tvfull'));
 if(!on){
  b.classList.remove('tvfull');document.body.classList.remove('tv-fullscreen');$('#tvfsx').hidden=true;
  if(native)window.NaghmeNativeIPTV.fullscreen(false);
  if(fs){try{(document.exitFullscreen||document.webkitExitFullscreen).call(document)}catch{}}
  if(native)setTimeout(()=>window.NaghmeNativeIPTV.syncBounds(),80);
  return;
 }
 b.classList.add('tvfull');document.body.classList.add('tv-fullscreen');
 $('#tvfsx').hidden=native;
 if(native){
  window.NaghmeNativeIPTV.fullscreen(true).then(()=>window.NaghmeNativeIPTV.syncBounds());
 }else{
  const req=b.requestFullscreen||b.webkitRequestFullscreen;
  if(req){try{const r=req.call(b);if(r&&r.catch)r.catch(()=>{})}catch{}}
 }
}
window.NaghmeIPTVFullscreen=iptvFullscreen;
// تغییر جهت صفحه فقط چیدمان را عوض می‌کند؛ تمام‌صفحه فقط با فرمان صریح کاربر فعال می‌شود.
 function iptvFsSync(){if(!(document.fullscreenElement||document.webkitFullscreenElement)&&!(window.NaghmeVideoPlayer&&window.NaghmeVideoPlayer.isNative&&!(IPTV.current&&IPTV.current.localBlob)&&$('#tvbox')?.classList.contains('tvfull'))){const b=$('#tvbox');if(b){b.classList.remove('tvfull');document.body.classList.remove('tv-fullscreen');$('#tvfsx').hidden=true}}}
/* ----- فهرست، دسته‌ها و جست‌وجو ----- */
const iptvSig=()=>IPTV.channels.length+'|'+IPTV.iranChannels.length+'|'+IPTV.loadedAt+'|'+IPTV.category+'|'+IPTV.country+'|'+IPTV.query+'|'+IPTV.loading+'|'+(IPTV.error?1:0)+'|'+IPTV.iranMode;
function iptvCountryLabels(c){
 const raw=String(c.country||'').split(/[;,|]+/).map(x=>x.trim()).filter(Boolean);
 if(!raw.length){const m=String(c.id||'').match(/\.([a-z]{2})(?:@|$)/i);if(m)raw.push(m[1])}
 return [...new Set(raw.map(v=>{const code=v.toUpperCase();if(/^[A-Z]{2}$/.test(code))return iptvCountryLabel(code);return v}).filter(Boolean))];
}
function iptvCountryEntries(){const counts=new Map();(IPTV.iranMode?IPTV.iranChannels:IPTV.channels).forEach(c=>iptvCountryLabels(c).forEach(name=>counts.set(name,(counts.get(name)||0)+1)));return [...counts.entries()].sort((a,b)=>b[1]-a[1]||a[0].localeCompare(b[0],'fa'))}
function iptvCountryCatalog(){
 return IPTV_COUNTRY_CODES.map(code=>({code,name:iptvCountryLabel(code)})).filter(x=>x.name&&x.name!==x.code);
}
function renderIPTVCountries(){
 const entries=iptvCountryEntries(),counts=new Map(entries),catalog=iptvCountryCatalog(),total=(IPTV.iranMode?IPTV.iranChannels:IPTV.channels).length,summary=$('#iptvCountryTotals');
 if(summary)summary.textContent=fa(new Set([...entries.map(x=>x[0]),...catalog.map(x=>x.name)]).size)+' کشور • '+fa(total)+' شبکه';
 const valid=new Set([...entries.map(x=>x[0]),...catalog.map(x=>x.name)]);
 if(IPTV.country!=='همه'&&!valid.has(IPTV.country))IPTV.country='همه';
 const box=$('#iptvCountrySelect');
 if(box){
  const options=[['همه','🌍 همه کشورها ('+fa(total)+')'],...catalog.map(({code,name})=>[name,iptvFlag(code)+' '+name+' ('+(counts.has(name)?fa(counts.get(name))+' شبکه':'دریافت با انتخاب')+')'])];
  for(const [name,count] of entries)if(!catalog.some(x=>x.name===name))options.push([name,name+' ('+fa(count)+' شبکه)']);
  const sig=options.map(x=>x.join(':')).join('|');
  if(box.dataset.optionsSig!==sig){box.innerHTML=options.map(([v,label])=>'<option value="'+esc(v)+'">'+esc(label)+'</option>').join('');box.dataset.optionsSig=sig}
  box.value=IPTV.country;
 }
}
async function loadIPTVCountry(code){
 code=String(code||'').toLowerCase();if(!IPTV_COUNTRY_CODES.includes(code))return;
 if(iptvCountryCache.has(code)){
  const cached=await iptvCountryCache.get(code);
  IPTV.channels=mergeIPTVChannels([...IPTV.channels,...cached]);IPTV.chipSig='';IPTV.countrySig='';iptvRefresh();return cached.length;
 }
 const job=(async()=>{
  const cacheKey='iptvCountryM3U:'+code;
  try{const saved=await kvGet(cacheKey);if(saved&&Array.isArray(saved.channels)&&saved.channels.length&&Date.now()-Number(saved.savedAt||0)<6*60*60*1000)return saved.channels}catch(e){console.warn('country playlist cache',code,e)}
  let text;const url=IPTV_COUNTRY_BASE+code+'.m3u';
  if(isIPTVNative()&&window.NaghmeVideoPlayer&&typeof window.NaghmeVideoPlayer.fetchText==='function'){
   const result=await window.NaghmeVideoPlayer.fetchText(url);text=result.text;
  }else{
   const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),60000);
   try{const response=await fetch(iptvPlaylistProxyUrl(url),{cache:'no-store',signal:controller.signal});if(!response.ok)throw Error('HTTP '+response.status);text=await response.text()}
   finally{clearTimeout(timer)}
  }
  const parsed=parseM3U(text,url).map(c=>iptvDecorate({...c,country:c.country||code.toUpperCase(),sourceUrl:url}));
  if(!parsed.length)throw Error('فهرست این کشور خالی است یا ساختار M3U معتبر نیست.');
  await kvSet(cacheKey,{savedAt:Date.now(),channels:parsed});return parsed;
 })();
 iptvCountryCache.set(code,job);
 try{
  const parsed=await job;IPTV.channels=mergeIPTVChannels([...IPTV.channels,...parsed]);IPTV.loadedAt=Date.now();IPTV.error='';
  IPTV.chipSig='';IPTV.countrySig='';iptvRefresh();return parsed.length;
 }catch(e){iptvCountryCache.delete(code);throw e}
}
let iptvBulkCountryPromise=null;
async function loadAllIPTVCountries(){
 if(iptvBulkCountryPromise||IPTV.url!==IPTV_DEFAULT_URL)return iptvBulkCountryPromise;
 iptvBulkCountryPromise=(async()=>{
  const codes=IPTV_COUNTRY_CODES.filter(code=>!iptvCountryCache.has(code));
  for(let i=0;i<codes.length;i+=4){
   if(IPTV.url!==IPTV_DEFAULT_URL)break;
   await Promise.allSettled(codes.slice(i,i+4).map(code=>loadIPTVCountry(code)));
  }
  IPTV.chipSig='';IPTV.countrySig='';iptvRefresh();
 })();
 try{await iptvBulkCountryPromise}finally{iptvBulkCountryPromise=null}
}
async function setIPTVCountry(v){
 IPTV.country=v;renderIPTVCountries();renderIPTVList(false);
 const item=iptvCountryCatalog().find(x=>x.name===v);
 if(!item)return;
 IPTV.error='در حال دریافت شبکه‌های '+v+'…';iptvRefresh();
 try{const n=await loadIPTVCountry(item.code);toast(fa(n)+' شبکه از '+v+' اضافه شد.')}
 catch(e){IPTV.error='دریافت فهرست '+v+' ناموفق بود: '+(e.message||'خطای شبکه')+'؛ فهرست قبلی و شبکه‌های واردشده حفظ شدند.';iptvRefresh();toast('دریافت فهرست '+v+' ناموفق بود.')}
}
const IPTV_IRAN_PLAYLIST='https://raw.githubusercontent.com/shayanline/iptv-iran/main/playlists/fa/iran.m3u';
const IPTV_IRAN_PWA_PLAYLIST='data/iran.m3u';
let iptvIranLoadPromise=null;
function countIPTVIranChannels(){
 const iran=IPTV.iranChannels;
 return {
  national:iran.filter(c=>c.groups.includes('شبکه‌های سراسری سیما')).length,
  provincial:iran.filter(c=>c.groups.includes('شبکه‌های استانی')).length
 };
}
async function loadIPTVIranChannels(){
 if(iptvIranLoadPromise)return iptvIranLoadPromise;
 if(IPTV.iranPlaylistLoaded){
  const cached=countIPTVIranChannels();
  // کش ناقصِ نسخه‌های قبلی (مثلاً فقط یکی‌دو شبکه) نباید مانع بارگذاری فهرست کامل شود.
  if(cached.national+cached.provincial>=20)return cached;
  IPTV.iranPlaylistLoaded=false;
 }
 iptvIranLoadPromise=(async()=>{
  let body='',localError=null,playlistBase=IPTV_IRAN_PWA_PLAYLIST;
  // اول از فایل همراه برنامه بخوان؛ این مسیر در PWA و APK یکسان است و به CORS یا GitHub وابسته نیست.
  const controller=new AbortController(),timer=setTimeout(()=>controller.abort(),25000);
  try{
   const localUrl=new URL(IPTV_IRAN_PWA_PLAYLIST,document.baseURI).href;
   const response=await fetch(localUrl,{cache:'reload',signal:controller.signal});
   if(!response.ok)throw Error('HTTP '+response.status+' در دریافت فایل داخلی ('+localUrl+')');
   playlistBase=response.url||localUrl;
   body=await response.text();
  }catch(e){localError=e}
  finally{clearTimeout(timer)}
  // اگر فایل داخلی واقعاً قابل دریافت نبود، فقط در اندروید منبع پشتیبان را امتحان کن.
  if(!body.trim()){
   if(isIPTVNative()&&window.NaghmeVideoPlayer&&typeof window.NaghmeVideoPlayer.fetchText==='function'){
    const result=await window.NaghmeVideoPlayer.fetchText(IPTV_IRAN_PLAYLIST);body=result.text;playlistBase=result.url||IPTV_IRAN_PLAYLIST;
   }else{
    throw new Error('فایل داخلی شبکه‌های ایران در دسترس نیست: '+(localError?.message||'پاسخی دریافت نشد'));
   }
  }
  const allowed=new Set(['شبکه‌های سراسری سیما','شبکه‌های استانی']);
  const parsed=parseM3U(body,playlistBase).filter(c=>c.groups.some(g=>allowed.has(g))).map(c=>iptvDecorate({...c,country:'IR'}));
  const national=parsed.filter(c=>c.groups.includes('شبکه‌های سراسری سیما')).length;
  const provincial=parsed.filter(c=>c.groups.includes('شبکه‌های استانی')).length;
  if(national+provincial<57)throw Error('فهرست ایران ناقص است؛ فقط '+(national+provincial)+' شبکه شناسایی شد (انتظار: حداقل ۵۷). مسیر فایل: '+IPTV_IRAN_PWA_PLAYLIST);
  IPTV.iranChannels=dedupeIPTVChannels(parsed);
  IPTV.iranPlaylistLoaded=true;IPTV.loadedAt=Date.now();IPTV.error='';
  return countIPTVIranChannels();
 })();
 try{return await iptvIranLoadPromise}finally{iptvIranLoadPromise=null}
}
function syncIPTVIranButton(){
 const button=document.querySelector('.tvhead [data-a="iptviran"]');if(!button)return;
 button.classList.toggle('active',!!IPTV.iranMode);
 button.setAttribute('aria-pressed',IPTV.iranMode?'true':'false');
 button.textContent=IPTV.iranMode?'↩ همه شبکه‌ها':'🇮🇷 شبکه‌های ایران';
}
async function toggleIPTVIranMode(){
 if(IPTV.iranMode){
  IPTV.iranMode=false;IPTV.category='همه';IPTV.country='همه';IPTV.query='';
  const search=$('#iptvSearch');if(search)search.value='';
  renderIPTV();return;
 }
 IPTV.error='در حال دریافت شبکه‌های سراسری و استانی ایران…';iptvRefresh();
 try{
  const counts=await loadIPTVIranChannels();
  if(!counts||(!counts.national&&!counts.provincial))throw Error('هیچ شبکه‌ای پس از بارگذاری یافت نشد.');
  IPTV.iranMode=true;IPTV.category='همه';IPTV.country='همه';IPTV.query='';
  const search=$('#iptvSearch');if(search)search.value='';
  IPTV.chipSig='';IPTV.countrySig='';
  renderIPTV();
  toast(fa(counts.national)+' شبکهٔ سراسری و '+fa(counts.provincial)+' شبکهٔ استانی اضافه شد.');
 }catch(e){
  IPTV.error='دریافت شبکه‌های سراسری و استانی ناموفق بود: '+(e.message||'خطای شبکه');
  renderIPTV();toast('دریافت فهرست شبکه‌های ایران ناموفق بود.');
 }
}
function iptvFiltered(){
 const q=iptvNorm(IPTV.query).trim(),cat=IPTV.category,fav=cat==='موردعلاقه‌ها',all=cat==='همه'||fav,country=IPTV.country;
 const source=IPTV.iranMode?IPTV.iranChannels:IPTV.channels;
 const secured=window.NaghmeIPTVSecurity&&typeof window.NaghmeIPTVSecurity.filterChannels==='function'?window.NaghmeIPTVSecurity.filterChannels(source):source;
 return secured.filter(c=>(all||c.groups.includes(cat))&&(!fav||IPTV.favorites.includes(c.key))&&(country==='همه'||iptvCountryLabels(c).includes(country))&&(!q||c.search.includes(q)))
}
function iptvRowHtml(c){
 return `<div class="tvrow${IPTV.current&&c.key===IPTV.current.key?' on':''}" data-a="iptvplay" data-v="${esc(c.key)}">${c.logo?`<img src="${esc(c.logo)}" loading="lazy" onerror="this.style.display='none'">`:'<span class="tvlogo">📺</span>'}<div class="m"><b>${esc(c.name)}</b><span>${esc(iptvGroupDisplay(c.group||'سایر'))}${c.country?' • '+esc(c.country):''}</span></div><button class="ib" data-a="iptvfav" data-v="${esc(c.key)}" aria-label="علاقه‌مندی">${IPTV.favorites.includes(c.key)?'♥':'♡'}</button></div>`}
function iptvMore(){
 const box=$('#iptvResults');if(!box||IPTV.shown>=IPTV.filtered.length)return;
 const n=Math.min(IPTV.filtered.length,IPTV.shown+IPTV_PAGE);
 box.insertAdjacentHTML('beforeend',IPTV.filtered.slice(IPTV.shown,n).map(iptvRowHtml).join(''));IPTV.shown=n}
function renderIPTVList(keep){
 const box=$('#iptvResults');if(!box)return;
 const top=keep?box.scrollTop:0;
 IPTV.filtered=iptvFiltered();IPTV.shown=Math.min(IPTV.filtered.length,IPTV_PAGE);IPTV.sig=iptvSig();
 box.innerHTML=IPTV.filtered.slice(0,IPTV.shown).map(iptvRowHtml).join('')||`<p class="d tvempty">${IPTV.loading?'در حال دریافت فهرست شبکه‌ها…':!(IPTV.iranMode?IPTV.iranChannels.length:IPTV.channels.length)?'فهرستی در دسترس نیست؛ «دریافت» را بزنید.':IPTV.category==='موردعلاقه‌ها'&&!IPTV.query.trim()?'هنوز شبکه‌ای را به علاقه‌مندی‌ها اضافه نکرده‌اید.':'شبکه‌ای برای نمایش پیدا نشد.'}</p>`;
 if(box.clientHeight>0)for(let i=0;i<10&&box.scrollHeight<=box.clientHeight+300&&IPTV.shown<IPTV.filtered.length;i++)iptvMore();
 box.scrollTop=top;
 const c=$('#tvCount');c.textContent=fa(IPTV.filtered.length)+' شبکه';const st=IPTV.loadStats;c.title=(IPTV.loadedAt?'آخرین دریافت: '+new Date(IPTV.loadedAt).toLocaleString('fa-IR')+' • ':'')+'منبع: '+IPTV.url+(st?' • خامِ پردازش‌شده: '+st.rawParsed+' • یکتای منابع اصلی: '+st.uniqueRemote+' • واردشده: '+st.imported+' • نهایی: '+st.final+(st.community?' • مکمل‌ها: '+st.community.parsed+' خام / '+(st.community.unique||st.community.parsed)+' یکتا':'')+' • جزئیات منابع در window.NaghmeIPTVDiagnostics.get()':'')}
function renderIPTVChips(){
 const invalidGroup=v=>!String(v==null?'':v).trim()||/^(undefined|null|unknown)$/i.test(String(v).trim());
 const cnt=new Map();
 (IPTV.iranMode?IPTV.iranChannels:IPTV.channels).forEach(c=>{
  const groups=(Array.isArray(c.groups)?c.groups:String(c.group==null?'':c.group).split(';'))
   .map(g=>String(g==null?'':g).trim()).filter(g=>!invalidGroup(g));
  (groups.length?groups:['سایر']).forEach(g=>cnt.set(g,(cnt.get(g)||0)+1));
 });
 const groups=[...cnt.entries()].filter(([g])=>!invalidGroup(g)&&(!IPTV.iranMode||g==='شبکه‌های سراسری سیما'||g==='شبکه‌های استانی')).sort((a,b)=>b[1]-a[1]).slice(0,120).map(x=>x[0]);
 if(IPTV.category!=='همه'&&IPTV.category!=='موردعلاقه‌ها'&&!cnt.has(IPTV.category))IPTV.category='همه';
 $('#tvChips').innerHTML=['همه','موردعلاقه‌ها',...groups].map(x=>`<button data-a="iptvcat" data-v="${esc(x)}" class="${IPTV.category===x?'on':''}">${esc(iptvCategoryLabel(x))}</button>`).join('')}
function setIPTVCat(v){
 IPTV.category=v;document.querySelectorAll('#tvChips button').forEach(b=>b.classList.toggle('on',b.dataset.v===v));renderIPTVList(false)}

function setIPTVQuery(val){
 IPTV.query=val;const inp=$('#iptvSearch');if(inp&&inp.value!==val)inp.value=val;
 clearTimeout(iptvQT);iptvQT=setTimeout(()=>renderIPTVList(false),90)}
function updateIPTVNow(){window.NaghmeGetIPTVCurrent=function(){return IPTV.current};document.dispatchEvent(new CustomEvent('naghme:iptv-current'));if(window.NaghmeExternal&&window.NaghmeExternal.refresh)window.NaghmeExternal.refresh();
 const a=IPTV.current,v=$('#iptvVideo');
 v.hidden=!a;$('#tvph').hidden=!!a;
 $('#tvName').textContent=a?a.name:'شبکه‌ای انتخاب نشده';
 $('#tvGroup').textContent=a?iptvGroupDisplay(a.group||'سایر')+(a.country?' • '+a.country:''):'';
 $('#tvRetry').disabled=!a;$('#tvFs').disabled=!a;const overlay=$('#tvFsOverlay');if(overlay)overlay.disabled=!a}
function renderIPTV(){   // سبک و بدون بازنویسی ویدئو؛ فهرست فقط وقتی داده/فیلتر عوض شده بازسازی می‌شود
 syncIPTVIranButton();
 const m=$('#tvMsg'),txt=IPTV.loading?'در حال دریافت فهرست شبکه‌ها…':(IPTV.error||'');
 if(m.textContent!==txt)m.textContent=txt;m.hidden=!txt;m.classList.toggle('tverror',!!IPTV.error&&!IPTV.loading);
 const cs=IPTV.channels.length+'|'+IPTV.iranChannels.length+'|'+IPTV.loadedAt+'|'+IPTV.iranMode;if(cs!==IPTV.chipSig){IPTV.chipSig=cs;renderIPTVChips();IPTV.countrySig=cs;renderIPTVCountries()}else if(IPTV.countrySig!==cs){IPTV.countrySig=cs;renderIPTVCountries()}
 if(iptvSig()!==IPTV.sig)renderIPTVList(false);
 updateIPTVNow()}
function buildIPTV(){
 bindIPTVScreenWakeLock();
 syncIPTVFileButton();
 if(iptvBuilt)return;iptvBuilt=true;
 const box=$('#iptvResults'),inp=$('#iptvSearch'),countrySelect=$('#iptvCountrySelect'),quality=$('#iptvQuality');
 const langButton=$('#iptvLangToggle');if(langButton&&!langButton.dataset.bound){langButton.dataset.bound='1';langButton.addEventListener('click',()=>setIPTVLanguage(IPTV.lang==='fa'?'en':'fa'))}
 if(quality&&!quality.dataset.bound){quality.dataset.bound='1';quality.addEventListener('change',()=>{if(iptvHls)applyIPTVWebQuality(iptvHls);else if(window.NaghmeNativeIPTV&&IPTV.current)window.NaghmeNativeIPTV.setQuality(Number(quality.value)||0).catch(()=>{})})}
 if(countrySelect)countrySelect.addEventListener('change',()=>setIPTVCountry(countrySelect.value));
 box.addEventListener('scroll',()=>{if(box.scrollTop+box.clientHeight>=box.scrollHeight-600)iptvMore()},{passive:true});
 inp.addEventListener('input',()=>setIPTVQuery(inp.value));
 inp.addEventListener('keydown',e=>{if(e.key==='Enter')inp.blur()});
 const fileInput=$('#iptvFile');if(fileInput)fileInput.addEventListener('change',onIPTVFileSelected);
 document.addEventListener('fullscreenchange',iptvFsSync);document.addEventListener('webkitfullscreenchange',iptvFsSync);
 inp.value=IPTV.query}
function readIPTVFile(file){return new Promise((resolve,reject)=>{if(file&&typeof file.text==='function'){file.text().then(resolve,reject);return}const reader=new FileReader();reader.onload=()=>resolve(String(reader.result||''));reader.onerror=()=>reject(reader.error||new Error('خواندن فایل ناموفق بود'));reader.readAsText(file,'UTF-8')})}
async function onIPTVFileSelected(e){
 const file=e.target.files&&e.target.files[0];e.target.value='';if(!file)return;
 try{
  await restoreImportedIPTV();
  const name=String(file.name||'').trim(),ext=(name.split('.').pop()||'').toLowerCase();
  const playlistExts=['m3u','m3u8','pls','xspf','asx','xml','smil','json','txt'];
  const mediaExts=['mp4','m4v','mov','webm','mkv','ts','m2ts','mpg','mpeg','mp3','aac','m4a','ogg','oga','opus','wav','flac'];
  if(!playlistExts.includes(ext)&&!mediaExts.includes(ext))throw new Error('قالب فایل پشتیبانی نمی‌شود. فهرست‌ها: M3U، M3U8، PLS، XSPF، ASX، XML/SMIL، JSON و TXT؛ رسانه‌ها: MP4، TS، MP3، AAC، WebM و قالب‌های رایج دیگر.');
  const limit=mediaExts.includes(ext)?256*1024*1024:32*1024*1024;
  if(file.size>limit)throw new Error('حجم فایل بیش از حد مجاز است.');
  const text=mediaExts.includes(ext)?'':await readIPTVFile(file),clean=text.replace(/^\uFEFF/,'').trimStart();
  const parsed=clean?parseM3U(clean):[];
  const isHlsMedia=/^#EXTM3U(?:\s|$)/i.test(clean)&&/#EXT-X-(?:TARGETDURATION|MEDIA-SEQUENCE|PLAYLIST-TYPE|KEY|MAP)/i.test(clean)&&!/#EXTINF[^\r\n]*(?:tvg-|group-title)/i.test(clean);
  const isChannelList=parsed.length>0&&!isHlsMedia;
  if(isChannelList){

   if(!parsed.length)throw new Error('هیچ کانال معتبری در فایل پیدا نشد.');
   if(isChannelList){
    const stale=IPTV_IMPORTED.localFiles.filter(x=>x.name===name),staleKeys=new Set(stale.map(x=>x.key));
    stale.forEach(x=>{if(x.url)try{URL.revokeObjectURL(x.url)}catch{}});
    if(stale.length){IPTV_IMPORTED.localFiles=IPTV_IMPORTED.localFiles.filter(x=>x.name!==name);await tx('kv','readwrite',store=>store.put(IPTV_IMPORTED.localFiles.map(({url,channel,...item})=>item),'iptvLocalM3U8'));IPTV.favorites=IPTV.favorites.filter(k=>!staleKeys.has(k));await kvSet('iptvFav',IPTV.favorites)}
   }
   const map=new Map(IPTV_IMPORTED.channels.map(c=>[c.key,c]));
   let added=0;for(const c of parsed){if(!map.has(c.key))added++;map.set(c.key,{...c,importedFile:name})}
   IPTV_IMPORTED.channels=[...map.values()];
   await tx('kv','readwrite',store=>store.put(IPTV_IMPORTED.channels,'iptvImportedChannels'));
   IPTV.channels=mergeIPTVChannels(IPTV.channels);
   IPTV.error='';IPTV.category='همه';IPTV.sig='';IPTV.chipSig='';setIPTVStatus('');
   renderIPTV();toast(fa(added)+' کانال از فایل «'+name+'» اضافه شد');
  }else{
   if(!mediaExts.includes(ext)&&!['m3u8','m3u'].includes(ext))throw new Error('فهرست خالی یا نامعتبر است؛ فایل رسانه‌ای محلی نیز قابل تشخیص نیست.');
   const key='local-media|'+name+'|'+file.size+'|'+(file.lastModified||0);
   const mimeType=file.type||(ext==='m3u8'||ext==='m3u'?'application/vnd.apple.mpegurl':'application/octet-stream');
   const blob=new Blob([mediaExts.includes(ext)?file:clean],{type:mimeType});
   const url=URL.createObjectURL(blob);
   const old=IPTV_IMPORTED.localFiles.filter(x=>x.name!==name);
   old.forEach(x=>{if(x.url)try{URL.revokeObjectURL(x.url)}catch{}});
   const record={key,name,blob,size:file.size,lastModified:file.lastModified||0,mimeType};
   const channel=iptvDecorate({name:name.replace(/\.[^.]+$/,'')||'رسانهٔ محلی',group:'فایل‌های محلی',url,key,localBlob:true,mimeType});
   IPTV_IMPORTED.localFiles=[...old,{...record,url,channel}];
   await tx('kv','readwrite',store=>store.put(IPTV_IMPORTED.localFiles.map(({url,channel,...item})=>item),'iptvLocalM3U8'));
   IPTV.channels=mergeIPTVChannels(IPTV.channels);
   IPTV.error='';IPTV.category='همه';IPTV.sig='';IPTV.chipSig='';setIPTVStatus('');
   renderIPTV();toast('فایل رسانه‌ای به‌عنوان یک کانال اضافه شد');
  }
 }catch(err){const msg=err&&err.message?err.message:'خطای نامشخص';toast('بارگذاری ناموفق بود: '+msg);setIPTVStatus('بارگذاری فایل ناموفق بود: '+msg)}
}
function enterIPTV(){
 buildIPTV();
 if(!iptvOn){
  iptvOn=true;$('#tvpage').hidden=false;document.body.classList.add('tvmode');
  renderIPTV();
  const box=$('#iptvResults'),on=box.querySelector('.tvrow.on');if(on)box.scrollTop=Math.max(0,on.offsetTop-box.clientHeight/2);
  if(IPTV.current){
   if(window.NaghmeVideoPlayer&&window.NaghmeVideoPlayer.isNative&&window.NaghmeNativeIPTV&&!IPTV.current.localBlob)window.NaghmeNativeIPTV.play(IPTV.current);
   else{attachIPTVPlayer(false)}
  }
 }else renderIPTV();
 if(!IPTV.channels.length&&!IPTV.loading&&!IPTV.error)loadIPTV()}
function leaveIPTV(){   // خروج از IPTV: پلیر بومی مخفی و منابع HTML/HLS آزاد می‌شوند
 if(!iptvOn)return;iptvOn=false;iptvKeepScreenAwake(false);
 if(window.NaghmeNativeIPTV)window.NaghmeNativeIPTV.hide();
 iptvFullscreen(false);$('#tvpage').hidden=true;document.body.classList.remove('tvmode');iptvRelease()}
window.NaghmeLeaveIPTV=leaveIPTV;
const ctx={main:[],pop:[]};
const reidx=()=>{S.map=new Map(S.songs.map(s=>[s.id,s]));if(NaghmePlatform.isNative)for(const s of S.songs)if(s.uri&&!S.files.has(s.id)){const f=NaghmePlatform.fromSong(s);f&&S.files.set(s.id,f)}};   // اندروید: بعد از هر بازگشایی، آهنگ‌ها خودکار به فایل وصل می‌شوند
const cu=new Map();
const blobURL=(k,b)=>{let u=cu.get(k);if(!u){u=URL.createObjectURL(b);cu.set(k,u)}return u};
const freeURLs=keep=>{for(const [k,u] of [...cu]){if(!keep.has(k)){URL.revokeObjectURL(u);cu.delete(k)}}};   // آزادسازی URLهای موقت در هر رندر
const hue=t=>[...String(t)].reduce((a,c)=>a+c.charCodeAt(0),0)%360;
const ph=(t,g)=>`<div class="cv ph" style="--h:${hue(t)}">${esc(g)}</div>`;
const cov=(s)=>{const b=s&&s.cid&&S.covers.get(s.cid);return b?`<img class="cv" loading="lazy" alt="" src="${blobURL('c:'+s.cid,b)}">`:ph(s?s.title:'','♪')};
const aimg=n=>S.imgs[n]?`<img class="cv" loading="lazy" alt="" src="${blobURL('a:'+n,S.imgs[n])}">`:ph(n,[...String(n)][0]||'؟');   // تصویر هنرمند هرگز از کاور آلبوم گرفته نمی‌شود
const anyCov=a=>a.find(s=>s.cid&&S.covers.has(s.cid))||a[0];
const hash53=u=>{let h1=0xdeadbeef,h2=0x41c6ce57;for(let i=0;i<u.length;i++){const c=u[i];h1=Math.imul(h1^c,2654435761);h2=Math.imul(h2^c,1597334677)}h1=Math.imul(h1^(h1>>>16),2246822507)^Math.imul(h2^(h2>>>13),3266489909);h2=Math.imul(h2^(h2>>>16),2246822507)^Math.imul(h1^(h1>>>13),3266489909);return (4294967296*(2097151&h2)+(h1>>>0)).toString(36)};
const coverId=async b=>b.size.toString(36)+'-'+hash53(new Uint8Array(await b.arrayBuffer()));   // کاورهای یکسان فقط یک‌بار ذخیره می‌شوند
async function thumb(b){try{if(!window.createImageBitmap)return b.size<6e5?b:null;const bm=await createImageBitmap(b);const w=Math.min(300,bm.width),h=Math.max(1,Math.round(bm.height*w/bm.width));const c=document.createElement('canvas');c.width=w;c.height=h;const x=c.getContext('2d');x.fillStyle='#1c1c1c';x.fillRect(0,0,w,h);x.drawImage(bm,0,0,w,h);bm.close&&bm.close();return await new Promise(r=>c.toBlob(r,'image/jpeg',.85))}catch{return null}}
const asBlob=f=>f&&f.native?f.toBlob():f;
const probe=(f,ms=8000)=>(f&&f.native)?NaghmePlatform.duration(f):new Promise(r=>{const isU=typeof f==='string',a=new Audio(),u=isU?f:URL.createObjectURL(f);const done=v=>{clearTimeout(tm);a.onloadedmetadata=a.onerror=null;a.removeAttribute('src');a.load();if(!isU)URL.revokeObjectURL(u);r(v)};const tm=setTimeout(()=>done(null),isU?12000:ms);a.preload='metadata';a.onloadedmetadata=()=>done(isFinite(a.duration)?a.duration:0);a.onerror=()=>done(null);a.src=u});
/* ---------- Scan ---------- */
const EXT=/\.(mp3|m4a|aac|flac|ogg|opus|wav|wma)$/i;
const pats=()=>S.cfg.skip?S.cfg.pats.split(/[,،\n]/).map(x=>x.trim().toLowerCase()).filter(Boolean):[];
function prepare(list){const P=pats(),q=[];let skipped=0,noext=0;
 for(const f of list){if(!EXT.test(f.name)){noext++;continue}const p=(f.webkitRelativePath||f.name).toLowerCase();if(P.some(x=>p.includes(x))){skipped++;continue}q.push(f)}
 const roots=new Set([...list].map(f=>{const p=f.webkitRelativePath||'';return p.includes('/')?p.split('/')[0]:''}).filter(Boolean));
 return {q,skipped,noext,root:[...roots].join('، ')}}
async function start(list){list=[...list];if(!list.length)return toast('در این پوشه هیچ فایل صوتی قابل‌شناسایی پیدا نشد؛ دسترسی پوشه ذخیره شد. پوشه‌ای را انتخاب کنید که فایل‌های MP3، M4A، AAC، FLAC، OGG، OPUS، WAV یا WMA در آن یا زیرپوشه‌هایش باشد.');
 if(S.scan&&S.scan.running)return toast('اسکن در حال اجراست');
 const sig=list.length+'|'+list.slice(0,20).map(f=>f.name+f.size).join('|'),now=Date.now();if(S.lastSig===sig&&now-S.lastSigT<1500)return;S.lastSig=sig;S.lastSigT=now;   // جلوگیری از اجرای دوباره‌ی یک انتخاب
 const p=prepare(list);if(!p.q.length)return toast('فایل صوتی پشتیبانی‌شده‌ای پیدا نشد'+(p.skipped?' ('+fa(p.skipped)+' فایل با فیلتر محافظ رد شد)':''));
 const dl=/^(download|downloads|دانلود|دانلودها)$/i.test(p.root.trim());const tot=p.q.reduce((a,f)=>a+f.size,0);let free=null;try{const e=await navigator.storage.estimate();free=e.quota-e.usage}catch{}
 const warn=free!==null&&tot>free*0.9?'\n⚠ فضای خالی مرورگر ('+MB(free)+') ممکن است برای کپی کافی نباشد؛ در این صورت «بدون کپی» را بزنید.':'';
 const A=[['افزودن و کپی داخل برنامه (دیگر نیازی به انتخاب دوباره نیست؛ حدود '+MB(tot)+' فضا)',()=>runScan(p,false,true)],['افزودن بدون کپی (کم‌حجم؛ بعد از بستن مرورگر باید دوباره انتخاب کنید)',()=>runScan(p,false,false)],['لغو',()=>{}]];
 if(!S.cfg.copy)A.unshift(A.splice(1,1)[0]);
 sheet('تأیید افزودن به کتابخانه',A,`پوشه: ${p.root||'فایل‌های انتخاب‌شده'}\nفایل صوتی: ${fa(p.q.length)} — حجم: ${MB(tot)}\nردشده با فیلتر محافظ (قرآن/ضبط/گفتاری): ${fa(p.skipped)}\nفایل غیرصوتی: ${fa(p.noext)}`+(dl?'\n\n⚠ این پوشه‌ی دانلود است و ممکن است فایل غیرموسیقی داشته باشد.':'')+warn+'\nفایل‌های اصلی هرگز تغییر نمی‌کنند.')}
const scanStats=s=>`جدید: ${fa(s.ok)} • خراب: ${fa(s.bad)} • قبلاً در کتابخانه: ${fa(s.dup)} • ردشده: ${fa(s.skip+s.short)} • خطا: ${fa(s.err)}${s.copy?' • کپی‌شده: '+fa(s.copied):''}`;
async function runScan(p,resume,copy){
 if(!resume)S.scan={q:p.q,i:0,n:0,ok:0,bad:0,dup:0,skip:p.skipped,short:0,err:0,copied:0,copy:!!copy,t:p.q.length};
 const sc=S.scan;sc.running=true;sc.stop=false;sc.quota=sc.mem=false;S.view={t:'scan'};render();
 try{navigator.storage&&navigator.storage.persist&&navigator.storage.persist()}catch{}
 let buf=[],cbuf=[],last=0;
 const flush=async()=>{const b=buf,c=cbuf;buf=[];cbuf=[];if(c.length)await putCovers(c);if(b.length)await putMany(b)};
 const upd=(force)=>{const n=Date.now();if(!force&&n-last<150)return;last=n;const e=$('#sp');if(!e)return;e.value=sc.n;$('#sn').textContent=fa(Math.floor(sc.n/sc.t*100))+'٪ — '+fa(sc.n)+' از '+fa(sc.t);$('#sc').textContent=scanStats(sc)};
 const one=async f=>{const path=f.webkitRelativePath||f.name,id=path+'|'+f.size;S.files.set(id,f);
  if(S.map.has(id)){const o=S.map.get(id);if(f.native&&o.uri!==f.uri){o.uri=f.uri;o.tree=f.tree;await putMany([o])}   // مهاجرت: آهنگ‌های افزوده‌شده در نسخه‌ی وب به فایل بومی وصل می‌شوند
   if(sc.copy&&!o.stored){await putFile({id,blob:await asBlob(f)});o.stored=true;await putMany([o]);sc.copied++}sc.dup++;return}
  const parts=path.split('/'),dir=parts.slice(0,-1),tg=await window.NaghmeTags.readTags(f),dur=await probe(f);
  if(dur!==null&&dur>0&&dur<S.cfg.min){sc.short++;return}
  if(sc.copy&&dur!==null){await putFile({id,blob:await asBlob(f)});sc.copied++}                      // کپی داخل برنامه (IndexedDB)
  let cid='';if(tg.cover){const th=await thumb(tg.cover);if(th){cid=await coverId(th);if(!S.covers.has(cid)){S.covers.set(cid,th);cbuf.push({id:cid,blob:th})}}}
  const s={id,...(f.native?{uri:f.uri,tree:f.tree}:{}),name:f.name,path,dir:dir.join('/'),size:f.size,fmt:f.name.split('.').pop().toLowerCase(),title:tg.title||f.name.replace(/\.[^.]+$/,''),artist:tg.artist||dir[dir.length-1]||'نامشخص',album:tg.album||'',year:tg.year||'',track:tg.track||0,genre:tg.genre||'',composer:tg.composer||'',lyricist:tg.lyricist||'',cid,tagged:!!(tg.title||tg.artist),dur:dur||0,bad:dur===null,added:Date.now(),fav:false,plays:0,last:0,stored:!!(sc.copy&&dur!==null)};
  S.songs.push(s);S.map.set(id,s);buf.push(s);dur===null?sc.bad++:sc.ok++;if(buf.length>=25)await flush()};
 const work=async()=>{while(sc.i<sc.q.length&&!sc.stop){const f=sc.q[sc.i++];
  try{await one(f)}catch(e){sc.err++;if(e&&e.name==='QuotaExceededError'){sc.stop=true;sc.quota=true}else if(e instanceof RangeError){sc.stop=true;sc.mem=true}}   // خطای یک فایل اسکن بقیه را متوقف نمی‌کند
  sc.n++;upd()}};
 await Promise.all(Array.from({length:S.cfg.conc},work));
 try{await flush()}catch(e){sc.quota=true}
 sc.running=false;upd(true);
 if(sc.quota)toast('فضای ذخیره‌سازی مرورگر پر است؛ اطلاعات تا این‌جا ذخیره شد. فضا آزاد کنید و «ادامه» را بزنید');
 else if(sc.mem)toast('حافظه‌ی مرورگر کم است؛ اسکن متوقف شد. برنامه‌های دیگر را ببندید و «ادامه» را بزنید');
 if(sc.i>=sc.q.length&&!sc.stop){const msg='اسکن کامل شد — '+scanStats(sc);S.scan=null;S.view={t:'songs'};S.lim=100;render();toast(msg)}
 else render()}
/* ---------- Audio / EQ ---------- */
const BANDS=[60,230,910,3600,14000],PRE={Normal:[0,0,0,0,0],Pop:[-1,2,4,2,-1],Rock:[4,2,-1,3,4],Classical:[4,3,-2,3,4],Jazz:[3,2,-2,2,4],Vocal:[-2,0,4,3,0],'Bass Boost':[7,5,1,0,0],Acoustic:[4,3,2,3,2]};
function ensureAudio(){if(S.ctx){S.ctx.resume();return}const C=window.AudioContext||window.webkitAudioContext;if(!C)return;const c=S.ctx=new C(),src=c.createMediaElementSource(AU[0]);
 S.f=BANDS.map((f,i)=>{const n=c.createBiquadFilter();n.type=i===0?'lowshelf':i===4?'highshelf':'peaking';n.frequency.value=f;n.Q.value=1;return n});
 S.gain=c.createGain();S.pan=c.createStereoPanner?c.createStereoPanner():null;const lim=c.createDynamicsCompressor();
 let n=src;[...S.f,S.gain,...(S.pan?[S.pan]:[]),lim].forEach(x=>{n.connect(x);n=x});n.connect(c.destination);applyEQ()}
function applyEQ(){if(!S.ctx)return;const e=S.eq;S.f.forEach((n,i)=>n.gain.value=e.on?e.g[i]:0);S.gain.gain.value=e.on?e.pre:1;if(S.pan)S.pan.pan.value=e.on?e.bal:0;kvSet('eq',e)}
/* ---------- Player ---------- */
const cur=()=>S.map.get(S.q[S.qi]);
const AU=[au,Object.assign(new Audio(),{preload:'metadata'})];     // AU[0]: فایل محلی (با اکولایزر) — AU[1]: لینک آنلاین (بدون Web Audio، چون CORS صدا را بی‌صدا می‌کند)
function useEl(el){if(au===el)return;const o=au;el.volume=o.volume;el.muted=o.muted;au=el;o.pause();if(o!==AU[0]){o.removeAttribute('src');o.load()}}
async function getFile(s){let f=S.files.get(s.id)||S.cache.get(s.id);
 if(f&&f.native){try{if(f.size>3e7)toast('در حال بارگذاری فایل…');return await f.toBlob()}catch(e){console.warn('native read',e);S.files.delete(s.id);f=null}}else if(f)return f;
 if(s.stored){try{const r=await getStored(s.id);if(r&&r.blob){S.cache.set(s.id,r.blob);return r.blob}}catch{}s.stored=false;putMany([s])}return null}
function play(ids,i=0){S.q=ids.slice();S.qi=i;S.resume=null;load(true)}
let lastT=0,sv=0,warnedEQ=false;
async function load(go){const s=cur();if(!s)return;const tok=++S.tok,isU=!!s.url;let f=null;
 if(isU){if(location.protocol==='https:'&&/^http:/i.test(s.url)){au.pause();S.loadedId=null;ui();return toast('این لینک http است و روی صفحه‌ی https مسدود می‌شود؛ لینک https لازم است')}}
 else{f=await getFile(s);if(tok!==S.tok)return;
  if(!f){au.pause();au.removeAttribute('src');S.loadedId=null;ui();return toast('فایل این آهنگ در دسترس نیست؛ از «＋ افزودن» همان پوشه را دوباره انتخاب کنید')}}
 if(S.resume&&S.resume.id!==s.id)S.resume=null;                       // زمان ذخیره‌شده‌ی آهنگ دیگر روی این آهنگ اعمال نمی‌شود
 useEl(AU[isU?1:0]);if(S.url){URL.revokeObjectURL(S.url);S.url=''}
 let src=s.url;if(!isU){S.url=URL.createObjectURL(f);src=S.url}
 S.loadedId=s.id;S.pos=null;lastT=0;au.src=src;S.counted=false;if(!isU)ensureAudio();
 if(isU&&!warnedEQ&&S.eq.on){warnedEQ=true;toast('اکولایزر روی لینک‌های آنلاین اعمال نمی‌شود')}
 if(go)au.play().catch(()=>{});ui();media(s);saveLast()}
function next(auto){if(!S.q.length)return;if(S.rep===2&&auto){au.currentTime=0;au.play();return}let i;
 if(S.shuffle&&S.q.length>1){do i=Math.floor(Math.random()*S.q.length);while(i===S.qi)}else i=S.qi+1;
 if(i>=S.q.length){if(S.rep===1)i=0;else{au.pause();return}}S.qi=i;S.resume=null;load(true)}
function prev(){if(au.currentTime>3){au.currentTime=0;return}S.qi=Math.max(0,S.qi-1);S.resume=null;load(true)}
function tog(){if(!S.q.length)return toast('ابتدا آهنگی را انتخاب کنید');const s=cur();if(!au.getAttribute('src')||!s||S.loadedId!==s.id)load(true);else au.paused?(ensureAudio(),au.play().catch(()=>{})):au.pause()}
function saveLast(){const s=cur();let t=0;if(s){if(S.resume&&S.resume.id===s.id)t=S.resume.t;else if(S.pos&&S.pos.id===s.id)t=S.pos.t}
 kvSet('last',{q:S.q,qi:S.qi,id:s?s.id:null,t,shuffle:S.shuffle,rep:S.rep,vol:au.volume})}
function media(s){if(!('mediaSession'in navigator)||!s)return;try{const art=(s.cid&&S.covers.get(s.cid))?[{src:blobURL('c:'+s.cid,S.covers.get(s.cid)),sizes:'300x300',type:'image/jpeg'}]:[];navigator.mediaSession.metadata=new MediaMetadata({title:s.title,artist:s.artist,album:s.album,artwork:art});
 const h=(a,f)=>{try{navigator.mediaSession.setActionHandler(a,f)}catch{}};h('play',()=>{au.paused&&tog()});h('pause',()=>{au.paused||au.pause()});h('previoustrack',prev);h('nexttrack',()=>next());h('seekto',e=>{au.currentTime=e.seekTime});h('seekbackward',()=>{au.currentTime-=10});h('seekforward',()=>{au.currentTime+=10})}catch{}}
function ui(){const s=cur();$('#mt').textContent=s?s.title:'—';$('#ma').textContent=s?s.artist:'';$('#mc').innerHTML=cov(s);$('#nc').innerHTML=cov(s);$('#nt').textContent=s?s.title:'';$('#na').textContent=s?[s.artist,s.album].filter(Boolean).join(' • '):'';
 document.querySelectorAll('.pt').forEach(b=>b.textContent=au.paused?'▶':'⏸');$('#bs').classList.toggle('act',S.shuffle);$('#br').classList.toggle('act',S.rep>0);$('#br').textContent=S.rep===2?'⟳¹':'⟳';
 $('#qu').innerHTML=S.q.map((id,i)=>{const x=S.map.get(id);return x?`<div class="row ${i===S.qi?'cur':''}"><div class="m" data-a="qplay" data-i="${i}"><b>${esc(x.title)}</b><span>${esc(x.artist)}</span></div><button class="ib" data-a="qup" data-i="${i}" aria-label="بالا">▲</button><button class="ib" data-a="qdn" data-i="${i}" aria-label="پایین">▼</button><button class="ib" data-a="qrm" data-i="${i}" aria-label="حذف از صف">✕</button></div>`:''}).join('')}
function wire(a){   // رویدادها فقط از عنصر فعال پذیرفته می‌شوند
 a.onplay=a.onpause=()=>{if(a===au)ui()};a.onended=()=>{if(a===au)next(true)};
 a.onerror=()=>{if(a!==au||!a.getAttribute('src'))return;const s=S.map.get(S.loadedId);toast(s&&s.url?'پخش لینک ناموفق بود؛ اتصال اینترنت یا لینک را بررسی کنید':'خطا در پخش این فایل');if(s&&!s.url){s.bad=true;putMany([s])}};
 a.onloadedmetadata=()=>{if(a!==au)return;const r=S.resume,s=cur();                      // اعمال زمان فقط وقتی شناسه، metadata و مدت معتبرند
  if(r&&s&&r.id===s.id&&S.loadedId===s.id&&isFinite(a.duration)&&r.t>0&&r.t<a.duration-1)a.currentTime=r.t;
  if(r&&s&&r.id===S.loadedId)S.resume=null};
 a.ontimeupdate=()=>{if(a!==au)return;const d=a.duration||0,t=a.currentTime,s=cur();if(d&&isFinite(d)){$('#seek').value=t/d*1000;$('#mp').style.width=t/d*100+'%'}$('#te').textContent=fmt(t);$('#tr').textContent='-'+fmt((isFinite(d)?d:0)-t);
  if(!s||S.loadedId!==s.id)return;if(!S.resume)S.pos={id:s.id,t};
  const dt=t-lastT;if(dt>0&&dt<2)S.listen+=dt;lastT=t;
  if(!S.counted&&t>=Math.min(30,(d&&isFinite(d)?d:60)/2)){S.counted=true;s.plays++;s.last=Date.now();putMany([s]);S.hist.push({id:s.id,t:s.last});S.hist=S.hist.slice(-500);kvSet('hist',S.hist)}
  if(Date.now()-sv>5000){sv=Date.now();saveLast();kvSet('listen',S.listen)}
  if('mediaSession'in navigator&&navigator.mediaSession.setPositionState&&d&&isFinite(d)){try{navigator.mediaSession.setPositionState({duration:d,position:Math.min(t,d),playbackRate:a.playbackRate})}catch{}}};
 a.onvolumechange=()=>{if(a===au)saveLast()}}
AU.forEach(wire);
$('#seek').oninput=e=>{if(au.duration&&isFinite(au.duration))au.currentTime=e.target.value/1000*au.duration};$('#vol').oninput=e=>{au.volume=+e.target.value;au.muted=false};
addEventListener('pagehide',()=>{saveLast();kvSet('listen',S.listen)});
document.addEventListener('visibilitychange',()=>{if(document.hidden){saveLast();kvSet('listen',S.listen)}});

/* ---------- Views ---------- */
const row=(s)=>`<div class="row ${cur()&&cur().id===s.id?'cur':''}" data-a="play" data-id="${esc(s.id)}">${cov(s)}<div class="m"><b>${esc(s.title)}</b><span>${esc(s.artist)}${s.album?' • '+esc(s.album):''}</span></div><span class="d">${s.dur?fmt(s.dur):''}</span><button class="ib" data-a="fav" data-id="${esc(s.id)}" aria-label="موردعلاقه">${s.fav?'♥':'♡'}</button><button class="ib" data-a="menu" data-id="${esc(s.id)}" aria-label="گزینه‌ها">⋮</button></div>`;
const list=(a,c='main',bar=true)=>{ctx[c]=a.map(s=>s.id);return (bar?`<div class="bar"><button class="pri" data-a="playall" data-c="${c}">▶ پخش همه</button><button data-a="shufall" data-c="${c}">⤮ تصادفی</button><span class="d">${fa(a.length)} آهنگ</span></div>`:'')+`<div data-ctx="${c}">`+a.slice(0,S.lim).map(row).join('')+'</div>'+(a.length>S.lim?'<button class="more" data-a="more">نمایش بیشتر</button>':'')};
const card=(img,t,sub,ty,v,c='')=>`<div class="card ${c}" data-a="open" data-t="${ty}" data-v="${esc(v)}">${img}<b>${esc(t)}</b><span>${esc(sub)}</span></div>`;
const group=(k)=>{const g=new Map();S.songs.forEach(s=>{const key=k(s);if(key)(g.get(key)||g.set(key,[]).get(key)).push(s)});return g};
const albKey=s=>s.album?s.artist+'\u0001'+s.album:'';
function filtered(){let a=S.songs;const q=$('#q').value.trim().toLowerCase();if(q)a=a.filter(s=>[s.title,s.artist,s.album,s.dir,s.year,s.genre,s.fmt,s.name].join('\u0001').toLowerCase().includes(q));
 const F={fav:s=>s.fav,new:s=>Date.now()-s.added<7*864e5,recent:s=>s.last,top:s=>s.plays>0,nocover:s=>!s.cover,notag:s=>!s.tagged,dup:s=>S.dups.has(s.id),bad:s=>s.bad,online:s=>!!s.url}[S.filter];if(F)a=a.filter(F);
 const l=(x,y,k)=>String(x[k]).localeCompare(String(y[k]),'fa');const C={title:(x,y)=>l(x,y,'title'),artist:(x,y)=>l(x,y,'artist'),album:(x,y)=>l(x,y,'album'),year:(x,y)=>(+x.year||0)-(+y.year||0),dur:(x,y)=>x.dur-y.dur,added:(x,y)=>y.added-x.added,plays:(x,y)=>y.plays-x.plays};
 return [...a].sort(S.filter==='recent'?(x,y)=>y.last-x.last:S.filter==='top'?C.plays:C[S.sort])}
const CH=[['all','همه'],['fav','♥ موردعلاقه'],['new','تازه‌ها'],['recent','اخیراً پخش‌شده'],['top','پرپخش'],['nocover','بدون کاور'],['notag','بدون اطلاعات'],['dup','تکراری'],['bad','خراب'],['online','آنلاین']];
const empty=()=>`<div style="text-align:center;margin-top:12vh"><h2>کتابخانه خالی است</h2><p class="d">پوشه یا فایل‌های موسیقی را اضافه کنید. فایل‌ها هرگز آپلود نمی‌شوند.</p><div class="bar" style="justify-content:center"><button class="pri" data-a="add">＋ افزودن موسیقی</button></div></div>`;
const V={
 home(){if(!S.songs.length)return empty();const h=new Date().getHours(),g=h<12?'صبح بخیر':h<18?'روز بخیر':'شب بخیر';
  const rec=[...S.songs].filter(s=>s.last).sort((a,b)=>b.last-a.last).slice(0,12),nw=[...S.songs].sort((a,b)=>b.added-a.added).slice(0,12);
  const ta=[...group(s=>s.plays?s.artist:'')].map(([n,a])=>[n,a.reduce((x,s)=>x+s.plays,0)]).sort((a,b)=>b[1]-a[1]).slice(0,8);
  const sec=(t,a)=>a.length?`<h3>${t}</h3><div class="grid">${a.map(s=>card(cov(s),s.title,s.artist,'play',s.id)).join('')}</div>`:'';
  const sg=ta[0]?[...S.songs.filter(s=>s.artist===ta[0][0]&&!s.plays)].slice(0,12):[];
  return `<h2>${g} 👋</h2>`+(S.q.length&&cur()?`<div class="bar"><button class="pri" data-a="tog">▶ ادامه پخش: ${esc(cur().title)}</button></div>`:'')+sec('اخیراً پخش‌شده‌ها',rec)+(ta.length?`<h3>هنرمندان محبوب</h3><div class="grid">${ta.map(([n])=>card(aimg(n),n,'','artist',n,'ar')).join('')}</div>`:'')+sec('تازه اضافه‌شده‌ها',nw)+sec('پیشنهاد از تاریخچه‌ی شما (شنیده‌نشده‌ها از محبوب‌ترین هنرمند)',sg)},
 songs(){return `<div class="chips">${CH.map(([k,n])=>`<button data-a="chip" data-f="${k}" class="${S.filter===k?'on':''}">${n}</button>`).join('')}</div><div class="bar"><select id="sort">${[['title','الفبایی'],['artist','خواننده'],['album','آلبوم'],['year','سال'],['dur','مدت'],['added','تاریخ افزودن'],['plays','تعداد پخش']].map(([k,n])=>`<option value="${k}" ${S.sort===k?'selected':''}>${n}</option>`).join('')}</select></div>`+(S.songs.length?list(filtered()):empty())},
 artists(){const g=group(s=>s.artist);return `<div class="grid">${[...g].sort((a,b)=>a[0].localeCompare(b[0],'fa')).map(([n,a])=>card(aimg(n),n,fa(a.length)+' آهنگ','artist',n,'ar')).join('')}</div>`||empty()},
 artist(){const n=S.view.v,a=S.songs.filter(s=>s.artist===n),al=[...group(albKey)].filter(([k])=>k.startsWith(n+'\u0001'));
  return `<div class="hero ar">${aimg(n)}<div><h2>${esc(n)}</h2><p class="d">${fa(a.length)} آهنگ • ${fa(al.length)} آلبوم</p><div class="bar"><button data-a="aimg" data-v="${esc(n)}">انتخاب تصویر</button>${S.imgs[n]?`<button data-a="aimgx" data-v="${esc(n)}">حذف تصویر</button>`:''}</div></div></div>`+
  (al.length?`<h3>آلبوم‌ها</h3><div class="grid">${al.map(([k,x])=>card(cov(anyCov(x)),x[0].album,x[0].year,'album',k)).join('')}</div>`:'')+(a.some(s=>s.plays)?'<h3>محبوب‌ترین‌ها</h3>'+list(a.filter(s=>s.plays).sort((x,y)=>y.plays-x.plays).slice(0,5),'pop',false):'')+'<h3>همه آثار</h3>'+list(a)},
 albums(){return `<div class="grid">${[...group(albKey)].sort((a,b)=>a[1][0].album.localeCompare(b[1][0].album,'fa')).map(([k,x])=>card(cov(anyCov(x)),x[0].album,x[0].artist,'album',k)).join('')}</div>`},
 album(){const a=S.songs.filter(s=>albKey(s)===S.view.v).sort((x,y)=>x.track-y.track),f=a[0];if(!f)return '';
  return `<div class="hero">${cov(anyCov(a))}<div><h2>${esc(f.album)}</h2><p class="d">${esc(f.artist)} • ${fa(f.year||'—')} • ${fa(a.length)} آهنگ • ${fmt(a.reduce((x,s)=>x+s.dur,0))}</p></div></div>`+list(a)},
 folders(){const p=S.view.v||'',pre=p?p+'/':'',kids=new Map();S.songs.forEach(s=>{if(s.dir===p||s.dir.startsWith(pre)){if(p&&s.dir===p)return;const r=s.dir.slice(pre.length).split('/')[0];if(r)kids.set(r,(kids.get(r)||0)+1)}});
  const here=S.songs.filter(s=>s.dir===p).sort((a,b)=>a.name.localeCompare(b.name,'fa',{numeric:true}));return `<div class="bar">${p?`<button data-a="fopen" data-v="${esc(p.split('/').slice(0,-1).join('/'))}">↩ بازگشت</button>`:''}<span class="d">${esc(p||'ریشه')}</span></div>`+[...kids].map(([n,c])=>`<div class="row" data-a="fopen" data-v="${esc(pre+n)}"><div class="cv">📁</div><div class="m"><b>${esc(n)}</b><span>${fa(c)} آهنگ</span></div></div>`).join('')+(here.length?list(here):(ctx.main=[],''))},
 playlists(){return `<div class="bar"><button class="pri" data-a="plnew">＋ فهرست جدید</button><button data-a="plimp">وارد کردن</button></div><div class="grid">${[['fav','♥ موردعلاقه‌ها'],['recent','اخیراً پخش‌شده'],['top','پرپخش‌ترین‌ها'],['new','آهنگ‌های جدید']].map(([f,n])=>card('<div class="cv">★</div>',n,'خودکار','smart',f)).join('')}${S.pl.map(p=>card(p.img?`<img class="cv" alt="" src="${blobURL('p'+p.id,p.img)}">`:'<div class="cv">♫</div>',p.name,fa(p.ids.length)+' آهنگ','pl',p.id)).join('')}</div>`},
 pl(){const p=S.pl.find(x=>x.id===S.view.v);if(!p)return '';const a=p.ids.map(i=>S.map.get(i)).filter(Boolean);
  return `<h2>${esc(p.name)}</h2><p class="d">${esc(p.desc||'')}</p><div class="bar"><button data-a="plren">تغییر نام/توضیح</button><button data-a="plimg">تصویر</button><button data-a="plcopy">کپی</button><button data-a="plmerge">ادغام</button><button data-a="plexp">خروجی</button><button data-a="pldel">حذف فهرست</button></div>`+list(a)+'<p class="d">برای حذف آهنگ از فهرست: ⋮ ← حذف از این فهرست</p>'},
 stats(){const ar=[...group(s=>s.plays?s.artist:'')].map(([n,a])=>[n,a.reduce((x,s)=>x+s.plays,0)]).sort((a,b)=>b[1]-a[1]).slice(0,8),ge=[...group(s=>s.genre)].map(([n,a])=>[n,a.length]).sort((a,b)=>b[1]-a[1]).slice(0,8);
  const bars=a=>a.length?a.map(([n,c])=>`<div class="st"><span>${esc(n)}</span><div class="bw"><i style="width:${c/a[0][1]*100}%"></i></div><span>${fa(c)}</span></div>`).join(''):'<p class="d">هنوز داده‌ای نیست</p>';
  const tot=S.songs.reduce((x,s)=>x+s.size,0);return `<h2>آمار</h2><p>${fa(S.songs.length)} آهنگ • ${fa(group(s=>s.artist).size)} هنرمند • ${fa(group(albKey).size)} آلبوم • ${MB(tot)}</p><p>مدت گوش‌دادن: ${fa(Math.floor(S.listen/3600))} ساعت و ${fa(Math.floor(S.listen%3600/60))} دقیقه</p><h3>هنرمندان پرشنیده</h3>${bars(ar)}<h3>سبک‌ها</h3>${bars(ge)}<h3>تاریخچه‌ی پخش</h3>`+[...S.hist].reverse().slice(0,20).map(h=>{const s=S.map.get(h.id);return s?`<div class="m"><b>${esc(s.title)}</b><span>${esc(s.artist)} — ${new Date(h.t).toLocaleString('fa-IR')}</span></div>`:''}).join('')},
 settings(){const e=S.eq,c=S.cfg,cp=CAPS();const yn=(b,t,f)=>`<li>${b?'✓':'✗'} ${b?t:f}</li>`;
  return `<h2>اکولایزر</h2>${cp.audio?'':'<p class="d">⚠ اکولایزر در این مرورگر پشتیبانی نمی‌شود (Web Audio ندارد)؛ پخش عادی کار می‌کند.</p>'}<div class="bar"><label><input type="checkbox" id="eqon" ${e.on?'checked':''}> فعال</label><select id="eqp">${Object.keys(PRE).map(k=>`<option ${e.p===k?'selected':''}>${k}</option>`).join('')}<option ${e.p==='Custom'?'selected':''} value="Custom">Custom</option></select><button data-a="eqsave">ذخیره به‌عنوان Custom</button></div>
  <div class="eq">${BANDS.map((f,i)=>`<label>${fa(e.g[i])}<input type="range" min="-12" max="12" step="1" value="${e.g[i]}" data-eq="${i}" orient="vertical" aria-label="${f}Hz">${fa(f)}Hz</label>`).join('')}</div>
  <div class="bar"><label>تقویت <input type="range" id="eqpre" min="0.5" max="1.5" step="0.05" value="${e.pre}"></label><label>بالانس <input type="range" id="eqbal" min="-1" max="1" step="0.1" value="${e.bal}"></label></div>
  <h2>کتابخانه و اسکن</h2><div class="bar"><button class="pri" data-a="add">＋ افزودن موسیقی</button><button data-a="dups">یافتن تکراری‌ها (SHA-256)</button><button data-a="clear">پاک‌کردن کتابخانه</button></div>
  <div class="bar"><label>هم‌زمانی اسکن <select id="cfgconc">${[1,2,3,4,6].map(n=>`<option ${c.conc===n?'selected':''}>${n}</option>`).join('')}</select></label><label>حداقل مدت (ثانیه) <input type="number" id="cfgmin" min="0" max="600" value="${c.min}" style="width:80px"></label><label><input type="checkbox" id="cfgskip" ${c.skip?'checked':''}> فیلتر محافظ فایل‌های غیرموسیقی</label></div>
  <textarea id="cfgpats" rows="2" style="width:100%" aria-label="الگوهای ردشده">${esc(c.pats)}</textarea><p class="d">فایلی که مسیرش شامل یکی از این عبارت‌ها (با کاما جدا) باشد وارد کتابخانه نمی‌شود. فقط فایل‌هایی که خودتان انتخاب می‌کنید بررسی می‌شوند؛ پوشه‌ی Download هرگز خودکار اسکن نمی‌شود.</p>
  <h2>ذخیره‌سازی و کپی آهنگ‌ها</h2><p id="stg" class="d">…</p><div class="bar"><label><input type="checkbox" id="cfgcopy" ${c.copy?'checked':''}> پیشنهاد پیش‌فرض: کپی آهنگ‌ها داخل برنامه</label><button data-a="freecopy">حذف فایل‌های کپی‌شده (آزادسازی فضا)</button></div><p class="d">آهنگ‌های کپی‌شده بعد از بستن مرورگر بدون انتخاب دوباره پخش می‌شوند؛ فایل‌های اصلی دست‌نخورده می‌مانند. اکولایزر روی لینک‌های آنلاین اعمال نمی‌شود.</p>
  ${nativeSettings()}${webFolderSettings()}<h2>پشتیبان‌گیری</h2><div class="bar"><button class="pri" data-a="bk">خروجی JSON</button><button data-a="rs">بازیابی</button><select id="rem" aria-label="یادآوری"><option value="0">بدون یادآوری</option><option value="7">یادآوری هفتگی</option><option value="30">یادآوری ماهانه</option></select></div><p class="d">پشتیبان شامل اطلاعات آهنگ‌ها، هنرمندان و آلبوم‌ها (که از اطلاعات آهنگ‌ها ساخته می‌شوند)، فهرست‌ها، علاقه‌مندی‌ها، تصویر هنرمندان، کاورها (با کنترل حجم) و تنظیمات است. <b>فایل‌های صوتی اصلی در پشتیبان نیستند.</b></p>
  <h2>وضعیت پشتیبانی این مرورگر</h2><ul class="d">${yn(cp.dir,'انتخاب پوشه','انتخاب پوشه پشتیبانی نمی‌شود؛ از «انتخاب چند فایل» استفاده کنید')}${yn(cp.audio,'اکولایزر (Web Audio)','اکولایزر پشتیبانی نمی‌شود')}${yn(cp.ms,'کنترل از اعلان/صفحه‌ی قفل (Media Session)','کنترل از صفحه‌ی قفل پشتیبانی نمی‌شود')}${yn(cp.sw,'حالت آفلاین/نصب PWA','سرویس‌ورکر در دسترس نیست (نیاز به HTTPS یا localhost)')}${yn(cp.persist,'درخواست ذخیره‌سازی پایدار','ذخیره‌سازی پایدار پشتیبانی نمی‌شود')}</ul><div class="bar"><button data-a="inst">نصب برنامه</button></div>`},
 scan(){const s=S.scan;if(!s)return V.songs();return `<h2>${s.running?'در حال اسکن…':'اسکن متوقف شد'}</h2><progress id="sp" max="${s.t}" value="${s.n}" style="width:100%"></progress><p id="sn">${fa(Math.floor(s.n/s.t*100))}٪ — ${fa(s.n)} از ${fa(s.t)}</p><p id="sc" class="d">${scanStats(s)}</p><div class="bar">${s.running?'<button data-a="stop">⏹ توقف</button>':'<button class="pri" data-a="scont">▶ ادامه</button><button data-a="srestart">شروع مجدد از اول</button><button data-a="sclose">بستن</button>'}</div>`}
};
const NAV=[['home','خانه'],['songs','آهنگ‌ها'],['artists','هنرمندان'],['albums','آلبوم‌ها'],['folders','پوشه‌ها'],['playlists','فهرست‌ها'],['stats','آمار'],['iptv','تلویزیون'],['settings','تنظیمات']];
$('#nav').innerHTML=NAV.map(([k,n])=>`<button data-a="nav" data-v="${k}">${n}</button>`).join('');
const CAPS=()=>({dir:'webkitdirectory' in document.createElement('input'),audio:!!(window.AudioContext||window.webkitAudioContext),ms:'mediaSession' in navigator,sw:'serviceWorker' in navigator,persist:!!(navigator.storage&&navigator.storage.persist)});
let vsT;function render(){const t=S.view.t,c=cur();freeURLs(new Set(c&&c.cid?['c:'+c.cid]:[]));document.querySelectorAll('#nav button').forEach(b=>b.classList.toggle('on',b.dataset.v===t||(t==='artist'&&b.dataset.v==='artists')||(t==='album'&&b.dataset.v==='albums')||(t==='pl'&&b.dataset.v==='playlists')));if(t==='iptv')enterIPTV();else{leaveIPTV();$('#view').innerHTML=(V[t]||V.home)()}if(t==='settings')updateStorage();
 if(t!=='scan'){clearTimeout(vsT);vsT=setTimeout(()=>kvSet('view',{v:S.view,filter:S.filter,sort:S.sort}),300)}}
/* ---------- Dialogs & helpers ---------- */
const dlg=$('#dlg');
const sheet=(t,b,body='')=>{if(dlg.open)dlg.close();dlg.className='';dlg._t=Date.now();dlg.innerHTML=`<h3>${esc(t)}</h3>`+(body?`<p class="d" style="white-space:pre-line;margin-bottom:8px">${esc(body)}</p>`:'')+b.map((x,i)=>`<button data-k="${i}">${esc(x[0])}</button>`).join('')+'<button data-k="x" class="ghost">بستن</button>';dlg._b=b;dlg.showModal()};
function openTVSettings(actions,summary){
 if(dlg.open)dlg.close();
 const groups=[
  {id:'playlists',title:'فهرست‌های پخش',sub:'انتخاب منبع تلویزیون و مدیریت فهرست‌های آنلاین و فایل‌های دستگاه',items:[]},
  {id:'sources',title:'منابع و شبکه‌های مکمل',sub:'افزودن و بررسی منابع تکمیلی و وضعیت دسترسی آن‌ها',items:[]},
  {id:'channels',title:'مدیریت کانال‌ها',sub:'افزودن شبکه با نشانی مستقیم و مدیریت شبکه‌های دستی',items:[]},
  {id:'security',title:'امنیت و حریم دسترسی',sub:'تنظیم رمز و کنترل دسترسی به دسته‌ها و شبکه‌ها',items:[]}
 ];
 actions.forEach((action,index)=>{
  const label=String(action[0]||'');let group=groups[0];
  if(/قفل|امنیت/.test(label))group=groups[3];
  else if(/سلامت منابع|شبکه‌های مکمل|آزمایش موقت|EVIPTV|دسته‌های جهانی/.test(label))group=groups[1];
  else if(/افزودن شبکه با نشانی مستقیم|شبکه‌های دستی/.test(label))group=groups[2];
  const desc=/بازگشت به فهرست/.test(label)?'بازگرداندن فهرست اصلی و همهٔ کانال‌های پیش‌فرض نغمه':/نشانی فهرست آنلاین/.test(label)?'ثبت یا جایگزینی نشانی اینترنتی فهرست کانال‌ها':/افزودن دائمی فایل/.test(label)?'انتخاب فایل M3U از حافظه و نگهداری آن در برنامه':/آزمایش موقت/.test(label)?'بررسی یک نشانی یا فایل بدون ذخیره‌کردن آن':/سلامت منابع/.test(label)?'بررسی دسترسی و پاسخ‌گویی منابع تعریف‌شده':/قفل/.test(label)?'قفل‌گذاری دسته‌ها و کانال‌ها و تغییر رمز ورود':/غیرفعال‌کردن|فعال‌کردن/.test(label)?'تغییر وضعیت این فهرست بدون حذف اطلاعات آن':/حذف/.test(label)?'پاک‌کردن مورد انتخاب‌شده از حافظهٔ برنامه':/شبکه‌های دستی/.test(label)?'مشاهده و ویرایش شبکه‌هایی که دستی اضافه کرده‌اید':/شبکه با نشانی/.test(label)?'ثبت یک کانال با آدرس مستقیم پخش':'مدیریت و تنظیم منبع انتخاب‌شده';
  group.items.push({label,index,desc});
 });
 const icons={playlists:'▤',sources:'◉',channels:'▦',security:'⌑'};
 dlg.className='tv-settings-dialog';dlg._t=Date.now();dlg._b=actions;
 dlg.innerHTML='<header class="tv-settings-head"><div class="tv-settings-mark">TV</div><div class="tv-settings-title"><h2>تنظیمات تلویزیون</h2><p>مدیریت حرفه‌ای فهرست‌ها، منابع و دسترسی کانال‌ها</p></div><button type="button" class="tv-settings-close" data-k="x" aria-label="بستن">×</button></header>'+
 '<div class="tv-settings-summary"><span class="tv-settings-live"></span><div><b>وضعیت فعلی</b><p>'+esc(summary.split('\n')[0]||'آمادهٔ مدیریت تلویزیون')+'</p></div></div>'+
 '<div class="tv-settings-body">'+groups.filter(g=>g.items.length).map(g=>'<section class="tv-settings-group" aria-labelledby="tv-settings-'+g.id+'"><div class="tv-settings-group-head"><span class="tv-settings-icon">'+icons[g.id]+'</span><div><h3 id="tv-settings-'+g.id+'">'+g.title+'</h3><p>'+g.sub+'</p></div></div><div class="tv-settings-items">'+g.items.map(item=>'<button type="button" class="tv-settings-item" data-k="'+item.index+'"><span class="tv-settings-item-copy"><b>'+esc(item.label)+'</b><small>'+esc(item.desc)+'</small></span><span class="tv-settings-chevron">‹</span></button>').join('')+'</div></section>').join('')+'</div>'+
 '<footer class="tv-settings-footer"><span>نغمه · تنظیمات IPTV</span><button type="button" data-k="x">بازگشت</button></footer>';
 dlg.showModal();
}
dlg.onclick=e=>{const button=e.target.closest&&e.target.closest('button[data-k]');const k=button?button.dataset.k:undefined;if(k===undefined){if(e.target===dlg&&Date.now()-(dlg._t||0)>500)dlg.close();return}   // کلیک دوم یک دبل‌کلیک پنجره را نمی‌بندد
 dlg.close();if(k!=='x'&&dlg._b[k])dlg._b[k][1]()};
const savePl=()=>kvSet('pl',S.pl),uid=()=>Date.now().toString(36)+Math.random().toString(36).slice(2,6);
const dl=(o,n)=>{const u=URL.createObjectURL(new Blob([JSON.stringify(o)],{type:'application/json'})),a=document.createElement('a');a.href=u;a.download=n;a.click();setTimeout(()=>URL.revokeObjectURL(u),5000)};
const b2d=b=>new Promise((r,j)=>{const f=new FileReader();f.onload=()=>r(f.result);f.onerror=()=>j(f.error);f.readAsDataURL(b)});
const d2b=async d=>(await fetch(d)).blob();
const pick=s=>{const i=$(s);i.value='';i.click()};
async function webMusicFolderShortcut(){try{const r=await NaghmeFolderShortcuts.pick('music');if(r.files.length)start(r.files);else toast('پوشه ذخیره شد، اما فایل صوتی پشتیبانی‌شده‌ای پیدا نشد.')}catch(e){if(e&&e.name==='AbortError')return;toast('افزودن میان‌بُر ناموفق بود: '+(e.message||e))}}
function openAdd(){if(dlg.open)return;const b=[];const cp=CAPS();
 if(NaghmePlatform.isNative){b.push(['انتخاب پوشه (دسترسی دائمی)',nativeFolder]);b.push(['انتخاب چند فایل (دسترسی دائمی)',nativeFiles])}
 else{if(NaghmeFolderShortcuts&&NaghmeFolderShortcuts.supported())b.push(['📌 میان‌بُر پوشه (بدون کپی و ماندگار)',webMusicFolderShortcut]);if(cp.dir)b.push(['انتخاب پوشه (انتخاب معمولی)',()=>pick('#fDir')]);
 b.push(['انتخاب چند فایل',()=>pick('#fFiles')])}b.push(['افزودن از لینک آنلاین…',linkDialog]);
 sheet('افزودن موسیقی',b,NaghmePlatform.isNative?'دسترسی به پوشه یا فایل‌های انتخاب‌شده دائمی می‌شود؛ بعد از بستن برنامه نیازی به انتخاب دوباره نیست.':(NaghmeFolderShortcuts&&NaghmeFolderShortcuts.supported()?'با «میان‌بُر پوشه» فقط مجوز پوشه ذخیره می‌شود و فایل‌ها کپی نمی‌شوند. مرورگر ممکن است گاهی تأیید دسترسی بخواهد.':'این مرورگر میان‌بُر دائمی پوشه را پشتیبانی نمی‌کند؛ از انتخاب پوشه یا چند فایل استفاده کنید.'))}
const addToPl=id=>sheet('افزودن به فهرست',[...S.pl.map(p=>[p.name,()=>{if(!p.ids.includes(id))p.ids.push(id);savePl();toast('اضافه شد')}]),['＋ فهرست جدید',()=>{const n=prompt('نام فهرست:');if(n){S.pl.push({id:uid(),name:n,desc:'',ids:[id]});savePl();toast('فهرست ساخته شد')}}]]);
/* ---------- آهنگ آنلاین (لینک مستقیم) ---------- */
function linkDialog(){if(dlg.open)dlg.close();dlg._t=Date.now();dlg.innerHTML='<h3>افزودن از لینک آنلاین</h3><p class="d">آدرس مستقیم فایل صوتی (https://…/song.mp3) — هر لینک در یک خط. سرویس‌هایی مثل یوتیوب/اسپاتیفای پشتیبانی نمی‌شوند.</p><textarea id="lnk" rows="5" style="width:100%;direction:ltr" placeholder="https://example.com/song.mp3"></textarea><button data-k="0" class="pri">افزودن</button><button data-k="1" class="ghost">لغو</button>';dlg._b=[['',()=>addLinks($('#lnk').value)],['',()=>{}]];dlg.showModal()}
async function remoteTags(url){try{const r0=await fetch(url,{headers:{Range:'bytes=0-9'}});if(r0.status!==206){r0.body&&r0.body.cancel&&r0.body.cancel();return {}}
 const total=+((r0.headers.get('content-range')||'').split('/')[1])||0;await r0.arrayBuffer();if(!total)return {};
 const rf=async(a,b)=>{const r=await fetch(url,{headers:{Range:`bytes=${a}-${b-1}`}});if(r.status!==206){r.body&&r.body.cancel&&r.body.cancel();throw 0}return r.arrayBuffer()};   // اگر سرور Range را نپذیرد، فایل کامل دانلود نمی‌شود
 return await window.NaghmeTags.readTags({name:new URL(url).pathname,size:total,slice:(a,b)=>({arrayBuffer:()=>rf(a,b==null?total:Math.min(b,total))})})}catch{return {}}}
async function addLinks(text){const urls=[...new Set(text.split(/[\s,،]+/).filter(Boolean))];if(!urls.length)return;let ok=0,dup=0,fail=0;const cb=[],nw=[];toast('در حال بررسی '+fa(urls.length)+' لینک…');
 for(const u of urls){let U;try{U=new URL(u);if(!/^https?:$/.test(U.protocol))throw 0}catch{fail++;continue}
  const id='url:'+U.href;if(S.map.has(id)){dup++;continue}if(location.protocol==='https:'&&U.protocol==='http:'){fail++;continue}
  const dur=await probe(U.href);if(dur===null){fail++;continue}
  const tg=await remoteTags(U.href);let cid='';if(tg.cover){const th=await thumb(tg.cover);if(th){cid=await coverId(th);if(!S.covers.has(cid)){S.covers.set(cid,th);cb.push({id:cid,blob:th})}}}
  let name=U.pathname.split('/').pop()||U.hostname;try{name=decodeURIComponent(name)}catch{}
  const s={id,url:U.href,name,path:U.href,dir:'',size:0,fmt:((name.match(/\.(\w{2,5})$/)||[])[1]||'link').toLowerCase(),title:tg.title||name.replace(/\.[^.]+$/,''),artist:tg.artist||U.hostname,album:tg.album||'',year:tg.year||'',track:tg.track||0,genre:tg.genre||'',composer:tg.composer||'',lyricist:tg.lyricist||'',cid,tagged:!!(tg.title||tg.artist),dur:dur||0,bad:false,added:Date.now(),fav:false,plays:0,last:0,stored:false};
  S.songs.push(s);S.map.set(id,s);nw.push(s);ok++}
 try{if(cb.length)await putCovers(cb);if(nw.length)await putMany(nw)}catch{toast('ذخیره‌سازی ناموفق بود')}
 S.filter='online';S.view={t:'songs'};S.lim=100;render();toast(`لینک: ${fa(ok)} افزوده • ${fa(dup)} تکراری • ${fa(fail)} ناموفق (در دسترس نبود یا فایل صوتی نیست)`)}
async function updateStorage(){const e=$('#stg');if(!e)return;const st=S.songs.filter(s=>s.stored);let u='',p='';try{const m=await navigator.storage.estimate();u=` • فضای مرورگر: ${MB(m.usage)} از ${MB(m.quota)}`}catch{}try{p=' • ذخیره‌سازی پایدار: '+(await navigator.storage.persisted()?'فعال':'غیرفعال (مرورگر ممکن است در کمبود فضا پاک کند)')}catch{}
 const e2=$('#stg');if(e2)e2.textContent=`${fa(st.length)} آهنگ کپی‌شده (${MB(st.reduce((a,x)=>a+x.size,0))})${u}${p}`}
async function gcCovers(){const used=new Set(S.songs.map(s=>s.cid).filter(Boolean)),dead=[...S.covers.keys()].filter(k=>!used.has(k));if(dead.length){dead.forEach(k=>S.covers.delete(k));try{await delCovers(dead)}catch{}}}
function menu(id){const s=S.map.get(id);if(!s)return;const inPl=S.view.t==='pl';sheet(s.title,[['پخش',()=>play([id])],['پخش بعدی',()=>{S.q.splice(S.qi+1,0,id);if(S.qi<0)S.qi=0;ui();toast('به‌عنوان بعدی اضافه شد')}],['افزودن به صف',()=>{S.q.push(id);if(S.qi<0)S.qi=0;ui();toast('به صف اضافه شد')}],[s.fav?'حذف از موردعلاقه‌ها':'افزودن به موردعلاقه‌ها',()=>fav(id)],['افزودن به فهرست…',()=>addToPl(id)],
 ...(inPl?[['حذف از این فهرست',()=>{const p=S.pl.find(x=>x.id===S.view.v);p.ids=p.ids.filter(x=>x!==id);savePl();render()}]]:[]),['اطلاعات',()=>alert(`${s.title}\n${s.artist} — ${s.album}\n${s.year} ${s.genre}\n${s.path}\n${s.fmt} • ${MB(s.size)} • ${fmt(s.dur)}`)],['حذف از کتابخانه (فایل حذف نمی‌شود)',async()=>{if(confirm('فقط از کتابخانه‌ی نغمه حذف شود؟ فایل روی گوشی دست‌نخورده می‌ماند.')){S.songs=S.songs.filter(x=>x.id!==id);reidx();await delSong(id);await delFile(id).catch(()=>{});S.cache.delete(id);await gcCovers();render()}}]])}
const fav=id=>{const s=S.map.get(id);s.fav=!s.fav;putMany([s]);render()};
async function sha(f){const h=await crypto.subtle.digest('SHA-256',await f.arrayBuffer());return [...new Uint8Array(h)].map(x=>x.toString(16).padStart(2,'0')).join('')}
async function findDups(){if(!(window.crypto&&crypto.subtle))return toast('SHA-256 در این مرورگر در دسترس نیست (نیاز به HTTPS یا localhost)');
 const g=group(s=>S.files.has(s.id)?s.size:'');const cand=[...g.values()].filter(a=>a.length>1).flat();if(!cand.length)return toast('فایل تکراری پیدا نشد (فقط فایل‌های انتخاب‌شده در همین نشست بررسی می‌شوند)');
 toast('در حال محاسبه‌ی SHA-256 برای '+fa(cand.length)+' فایل هم‌اندازه…');const h=new Map(),ch=[];
 for(const s of cand){try{if(s.size>3e8)continue;if(!s.hash){s.hash=await sha(S.files.get(s.id));ch.push(s)}(h.get(s.hash)||h.set(s.hash,[]).get(s.hash)).push(s.id)}catch{}}   // هش ذخیره می‌شود و دوباره محاسبه نمی‌شود
 if(ch.length)await putMany(ch);S.dups=new Set([...h.values()].filter(a=>a.length>1).flat());S.filter='dup';S.view={t:'songs'};render();toast(fa(S.dups.size)+' فایل تکراری')}
async function backup(){try{const imgs={},covers={};let total=0;for(const b of S.covers.values())total+=b.size;let withCov=true;
 if(total>25e6)withCov=confirm('حجم کاورها حدود '+MB(total)+' است. کاورها هم در پشتیبان قرار بگیرند؟ (لغو = بدون کاور)');
 for(const k in S.imgs)imgs[k]=await b2d(S.imgs[k]);if(withCov)for(const [k,b] of S.covers)covers[k]=await b2d(b);
 const pl=[];for(const p of S.pl)pl.push({...p,img:p.img?await b2d(p.img):null});
 dl({naghme:1,v:2,app:'NAGHME MUSIC STUDIO',date:Date.now(),songs:S.songs,pl,eq:S.eq,cfg:S.cfg,imgs,covers,hist:S.hist,listen:S.listen},'naghme-backup-'+new Date().toISOString().slice(0,10)+'.json');kvSet('lastBackup',Date.now());toast('پشتیبان ساخته شد')}catch(e){toast('ساخت پشتیبان ناموفق بود')}}
function validBackup(o){if(!o||o.naghme!==1||![1,2].includes(o.v)||!Array.isArray(o.songs))return 'نسخه یا ساختار فایل پشتیبان ناسازگار است';
 if(!o.songs.every(s=>s&&typeof s.id==='string'&&typeof s.title==='string'&&typeof s.artist==='string'))return 'اطلاعات آهنگ‌ها در فایل پشتیبان نامعتبر است';
 if(o.pl&&!(Array.isArray(o.pl)&&o.pl.every(p=>p&&typeof p.id==='string'&&typeof p.name==='string'&&Array.isArray(p.ids))))return 'فهرست‌های پخش در فایل پشتیبان نامعتبر است';return ''}
async function restore(file){let o;try{o=JSON.parse(await file.text())}catch{return toast('فایل پشتیبان نامعتبر است؛ اطلاعات فعلی دست‌نخورده ماند')}
 const bad=validBackup(o);if(bad)return toast(bad+'؛ اطلاعات فعلی دست‌نخورده ماند');
 sheet('بازیابی از پشتیبان',[['ادغام با اطلاعات فعلی (پیشنهادی)',()=>applyRestore(o,'merge')],['جایگزینی کامل اطلاعات فعلی',()=>{if(confirm('همه‌ی اطلاعات فعلی کتابخانه، فهرست‌ها و تنظیمات جایگزین می‌شود. ادامه می‌دهید؟'))applyRestore(o,'replace')}],['لغو',()=>{}]],
  `پشتیبان شامل ${fa(o.songs.length)} آهنگ، ${fa((o.pl||[]).length)} فهرست و ${fa(Object.keys(o.imgs||{}).length)} تصویر هنرمند است.\nتاریخ: ${o.date?new Date(o.date).toLocaleString('fa-IR'):'نامشخص'}`)}
async function applyRestore(o,mode){try{
 const cv=new Map(),im={};for(const k in o.covers||{})cv.set(k,await d2b(o.covers[k]));for(const k in o.imgs||{})im[k]=await d2b(o.imgs[k]);
 const pl=[];for(const p of o.pl||[])pl.push({...p,img:p.img?await d2b(p.img):null});
 const have=new Set(await storedIds());const songs=o.songs.map(s=>{const x={...s};delete x.cover;x.stored=have.has(x.id);return x});            // کاورِ نسخه‌ی ۱ در پشتیبان وجود ندارد؛ با اسکن دوباره بازسازی می‌شود
 if(mode==='replace'){await replaceSongs(songs);S.songs=songs;S.map=new Map(songs.map(s=>[s.id,s]));S.pl=pl;S.imgs=im;S.hist=o.hist||[];S.listen=o.listen||0;if(o.eq)Object.assign(S.eq,o.eq);if(o.cfg)Object.assign(S.cfg,o.cfg);
  const add=[];for(const [k,b] of cv)if(!S.covers.has(k)){S.covers.set(k,b);add.push({id:k,blob:b})}if(add.length)await putCovers(add)}
 else{const add=[],ac=[];for(const s of songs){const old=S.map.get(s.id);if(!old){S.songs.push(s);S.map.set(s.id,s);add.push(s)}else{old.fav=old.fav||s.fav;old.plays=Math.max(old.plays||0,s.plays||0);if(!old.cid&&s.cid)old.cid=s.cid;add.push(old)}}
  for(const [k,b] of cv)if(!S.covers.has(k)){S.covers.set(k,b);ac.push({id:k,blob:b})}if(ac.length)await putCovers(ac);if(add.length)await putMany(add);
  for(const p of pl)if(!S.pl.some(x=>x.id===p.id))S.pl.push(p);for(const k in im)if(!S.imgs[k])S.imgs[k]=im[k];
  const seen=new Set(S.hist.map(h=>h.id+'@'+h.t));for(const h of o.hist||[])if(!seen.has(h.id+'@'+h.t))S.hist.push(h);S.hist.sort((a,b)=>a.t-b.t);S.listen=Math.max(S.listen,o.listen||0)}
 S.songs=[...S.map.values()];S.hist=S.hist.slice(-500);savePl();kvSet('imgs',S.imgs);kvSet('hist',S.hist);kvSet('listen',S.listen);kvSet('eq',S.eq);kvSet('cfg',S.cfg);reidx();await gcCovers();S.view={t:'songs'};render();toast('بازیابی انجام شد؛ برای پخش، پوشه‌ی موسیقی را دوباره اضافه کنید')}
 catch(e){console.error(e);toast('بازیابی ناموفق بود؛ اطلاعات پیشین حفظ شد')}}
/* ---------- Native (Capacitor) ---------- */
const nativeErr=e=>/not_registered|not implemented|not available/i.test(String(e&&e.message||e))?'پلاگین بومی نغمه (NaghmeStorage) ثبت نشده است؛ APK را با نسخه‌ی درست MainActivity دوباره بسازید':/permission|persist/i.test(String(e&&e.message||e))?'مجوز دسترسی به پوشه داده نشد یا از دست رفته است؛ دوباره انتخاب کنید':'خطا در دسترسی به حافظه‌ی گوشی: '+String(e&&e.message||e).slice(0,80);
const addTree=(l,t)=>[...(l||[]).filter(x=>x.uri!==t.uri),t];
const isNotReg=e=>/not_registered|not implemented|not available/i.test(String(e&&e.message||e));
function nativeFail(e){toast(nativeErr(e));if(isNotReg(e))showDiag()}
async function showDiag(){const d=NaghmePlatform.diagnose(),pg=await NaghmePlatform.ping();let bi='—';try{const r=await fetch('build-info.json',{cache:'no-store'});if(r.ok){const j=await r.json();bi=j.version+' @ '+j.built}}catch{}
 const y=v=>v?'✓':'✗';
 const hint=!d.native?'برنامه در حالت وب است (Capacitor بومی شناسایی نشد).':!d.inHeaders&&!d.pluginsEntry?'تفسیر: پلاگین سمت جاوا ثبت نشده است (MainActivity، ترتیب registerPlugin قبل از super.onCreate، یا APK قدیمی).':pg&&pg.error?'تفسیر: پلاگین در لیست هست ولی صدا زدن آن خطا داد: '+pg.error:'تفسیر: پلاگین بومی سالم است.';
 sheet('تشخیص پلاگین بومی',[],[`native=${d.native} platform=${d.platform}`,`registerPlugin ${y(d.registerPlugin)} | nativePromise ${y(d.nativePromise)}`,`Capacitor.Plugins: ${d.pluginsKeys.join(', ')||'—'}`,`PluginHeaders: ${d.headerNames.join(', ')||'—'}`,`NaghmeStorage در PluginHeaders: ${y(d.inHeaders)} | در Plugins: ${y(d.pluginsEntry)}`,`ping: ${pg&&pg.ok?'ok (SDK '+pg.sdk+')':'خطا: '+(pg&&pg.error)}`,`نسخه‌ی وب داخل APK: ${bi}`,'',hint].join('\n'))}
async function nativeFolder(){try{const r=await NaghmePlatform.pickFolder();if(!r)return;S.trees=addTree(S.trees,r.tree);kvSet('trees',S.trees);start(r.files)}catch(e){nativeFail(e)}}
async function nativeFiles(){try{const l=await NaghmePlatform.pickFiles();if(l&&l.length)start(l)}catch(e){nativeFail(e)}}
async function rescanTrees(){if(!S.trees.length)return toast('پوشه‌ی ذخیره‌شده‌ای نیست');
 try{const all=[],lost=[];for(const t of S.trees){try{all.push(...await NaghmePlatform.rescan(t))}catch(e){lost.push(t.name)}}
  if(lost.length)toast('دسترسی این پوشه‌ها از دست رفته است: '+lost.join('، '));if(all.length)start(all)}catch(e){nativeFail(e)}}
async function untree(uri){try{await NaghmePlatform.releaseTree(uri)}catch{}S.trees=S.trees.filter(t=>t.uri!==uri);kvSet('trees',S.trees);render();toast('دسترسی پوشه حذف شد (آهنگ‌های کتابخانه می‌مانند ولی پخششان نیاز به انتخاب دوباره دارد)')}
function nativeSettings(){if(!NaghmePlatform.isNative)return '';
 return `<h2>پوشه‌های دائمی (اندروید)</h2><div class="bar"><button data-a="diag">تشخیص پلاگین بومی</button></div><p class="d">دسترسی این پوشه‌ها بعد از بستن برنامه هم حفظ می‌شود.</p>${(S.trees||[]).map(t=>`<div class="bar"><b>${esc(t.name)}</b><button data-a="untree" data-v="${esc(t.uri)}">حذف دسترسی</button></div>`).join('')||'<p class="d">هنوز پوشه‌ای انتخاب نشده است.</p>'}<div class="bar"><button class="pri" data-a="rescan">اسکن مجدد پوشه‌های ذخیره‌شده</button></div>`}
async function manageWebFolders(){if(!window.NaghmeFolderShortcuts)return toast('مدیریت میان‌بُر در دسترس نیست');const records=await NaghmeFolderShortcuts.list('music');if(!records.length)return toast('هنوز میان‌بُر پوشه‌ای ذخیره نشده است');const actions=[];for(const r of records){actions.push(['اتصال مجدد: '+r.name,async()=>{try{const x=await NaghmeFolderShortcuts.reconnect(r.id);if(x.files.length)start(x.files);else toast('در این پوشه آهنگی پیدا نشد')}catch(e){toast(e.message||'اتصال ناموفق بود')}}]);actions.push(['حذف میان‌بُر: '+r.name,async()=>{if(confirm('فقط میان‌بُر حذف شود؟ فایل‌های اصلی و اطلاعات کتابخانه دست‌نخورده می‌مانند.')){await NaghmeFolderShortcuts.remove(r.id);toast('میان‌بُر حذف شد')}}])}sheet('میان‌بُرهای پوشهٔ موسیقی',actions,'برای اتصال دوباره، مجوز همان پوشه درخواست می‌شود؛ نیازی به انتخاب مسیر از ابتدا نیست.') }
function webFolderSettings(){if(NaghmePlatform.isNative)return '';return `<h2>میان‌بُر پوشه‌ها</h2><p class="d">در مرورگرهای سازگار، پوشه‌ها بدون کپی فایل ذخیره می‌شوند. اگر مرورگر اجازه را دوباره بخواهد، از اینجا اتصال را برقرار کنید.</p><div class="bar"><button data-a="webfolders">مدیریت میان‌بُرهای پوشه</button></div>`}
/* ---------- Events ---------- */
const guard={};const once=(k,ms=300)=>{const n=Date.now();if(guard[k]&&n-guard[k]<ms)return false;guard[k]=n;return true};   // جلوگیری از دوبار کلیک ناخواسته
let dip;addEventListener('beforeinstallprompt',e=>{e.preventDefault();dip=e});
document.addEventListener('click',e=>{const el=e.target.closest('[data-a]');if(!el)return;const a=el.dataset.a,d=el.dataset,id=d.id;if(['tog','next','prev','add'].includes(a)&&!once(a))return;
 const A={nav(){S.view={t:d.v};S.lim=100;if(d.v==='songs'){}render()},play(){const c=el.closest('[data-ctx]'),ids=ctx[(c&&c.dataset.ctx)||'main'],i=ids.indexOf(id);i<0?play([id]):play(ids,i)},   // انتخاب با شناسه‌ی یکتا، نه اندیس
 fav(){e.stopPropagation();fav(id)},menu(){e.stopPropagation();menu(id)},more(){S.lim+=200;render()},
 playall(){const l=ctx[d.c||'main'];if(l.length)play(l,0)},shufall(){const l=ctx[d.c||'main'];if(l.length){S.shuffle=true;play(l,Math.floor(Math.random()*l.length))}},chip(){S.filter=d.f;S.lim=100;render()},
 open(){if(d.t==='play')return play([d.v]);if(d.t==='smart'){S.filter=d.v;S.view={t:'songs'}}else S.view={t:d.t,v:d.v};S.lim=100;render();$('#view').scrollTop=0},fopen(){S.view={t:'folders',v:d.v};S.lim=100;render()},
 add:openAdd,stop(){S.scan&&(S.scan.stop=true)},scont(){S.scan&&!S.scan.running&&runScan(null,true)},srestart(){if(S.scan&&!S.scan.running){S.scan.i=0;S.scan.n=S.scan.ok=S.scan.bad=S.scan.dup=S.scan.short=S.scan.err=0;runScan(null,true)}},sclose(){S.scan=null;S.view={t:'songs'};render()},
 freecopy(){if(confirm('نسخه‌های کپی‌شده‌ی آهنگ‌ها از برنامه حذف شود؟ فایل‌های اصلی روی گوشی دست‌نخورده می‌مانند، ولی برای پخش باید دوباره انتخاب شوند.'))clearFiles().then(()=>{S.songs.forEach(s=>s.stored=false);S.cache.clear();return putMany(S.songs)}).then(()=>{updateStorage();toast('فایل‌های کپی‌شده حذف شدند')})},
 diag(){showDiag()}, rescan(){rescanTrees()},untree(){untree(d.v)},webfolders(){manageWebFolders()},
 iptvload(){loadIPTV(true)},iptviran(){toggleIPTVIranMode()},famopen(){const p=window.NaghmeVideoPlayer;if(p&&p.isNative&&p.openOfficialPage){p.openOfficialPage('https://www.fam.ir/channels').catch(e=>toast('بازکردن فام ناموفق بود: '+(e.message||'خطا')))}else{const w=window.open('https://www.fam.ir/channels','_blank','noopener');if(!w)toast('مرورگر اجازه بازکردن صفحه فام را نداد')}} ,iptvplay(){playIPTV(d.v)},iptvfav(){e.stopPropagation();toggleIPTVFav(d.v)},iptvremove(){e.stopPropagation();removeIPTVImportedItem(d.v)},iptvcat(){setIPTVCat(d.v)},iptvcountry(){setIPTVCountry(d.v)},iptvretry(){retryIPTV()},iptvfs(){iptvFullscreen()},iptvfsx(){iptvFullscreen(false)},iptvfile(){syncIPTVFileButton();const input=$('#iptvFile');if(input){input.value='';input.click()}},iptvfiles(){manageImportedIPTVFiles()},iptvurl(){manageIPTVPlaylist()},iptvdefault(){setIPTVPlaylistUrl(IPTV_DEFAULT_URL)},
 inst(){dip?dip.prompt():toast('نصب: منوی Chrome ← Install app / افزودن به صفحه‌ی اصلی')},
 np(){$('#np').hidden=false;ui()},npx(){$('#np').hidden=true},tog,prev,next(){next()},shuf(){S.shuffle=!S.shuffle;ui();saveLast()},rep(){S.rep=(S.rep+1)%3;ui();saveLast()},b10(){au.currentTime-=10},f10(){au.currentTime+=10},mute(){au.muted=!au.muted;$('#bm').textContent=au.muted?'🔇':'🔊'},
 qplay(){S.qi=+d.i;load(true)},qrm(){const i=+d.i,was=!au.paused;S.q.splice(i,1);if(i<S.qi)S.qi--;else if(i===S.qi){if(!S.q.length){au.pause();au.removeAttribute('src');S.qi=-1;S.loadedId=null;S.resume=null}else{S.qi=Math.min(i,S.q.length-1);S.resume=null;load(was)}}ui();saveLast()},
 qup(){const i=+d.i;if(i>0){[S.q[i-1],S.q[i]]=[S.q[i],S.q[i-1]];if(S.qi===i)S.qi--;else if(S.qi===i-1)S.qi++;ui()}},qdn(){const i=+d.i;if(i<S.q.length-1){[S.q[i+1],S.q[i]]=[S.q[i],S.q[i+1]];if(S.qi===i)S.qi++;else if(S.qi===i+1)S.qi--;ui()}},
 aimg(){S.target=d.v;$('#fImg').click()},aimgx(){delete S.imgs[d.v];kvSet('imgs',S.imgs);render()},
 plnew(){const n=prompt('نام فهرست:');if(n){S.pl.push({id:uid(),name:n,desc:'',ids:[]});savePl();render()}},plimp(){S.imp='pl';$('#fJson').click()},
 plren(){const p=S.pl.find(x=>x.id===S.view.v),n=prompt('نام:',p.name);if(n){p.name=n;p.desc=prompt('توضیحات:',p.desc)||'';savePl();render()}},plimg(){S.target='pl';$('#fImg').click()},
 plcopy(){const p=S.pl.find(x=>x.id===S.view.v);S.pl.push({...p,id:uid(),name:p.name+' (کپی)',ids:[...p.ids]});savePl();toast('کپی شد')},
 plmerge(){const p=S.pl.find(x=>x.id===S.view.v);sheet('ادغام با…',S.pl.filter(x=>x!==p).map(x=>[x.name,()=>{x.ids.forEach(i=>p.ids.includes(i)||p.ids.push(i));savePl();render()}]))},
 plexp(){const p=S.pl.find(x=>x.id===S.view.v);dl({naghme:1,type:'playlist',name:p.name,desc:p.desc,items:p.ids.map(i=>{const s=S.map.get(i);return s&&{id:s.id,title:s.title,artist:s.artist}}).filter(Boolean)},'playlist-'+p.name+'.json')},
 pldel(){if(confirm('این فهرست حذف شود؟ (آهنگ‌ها حذف نمی‌شوند)')){S.pl=S.pl.filter(x=>x.id!==S.view.v);savePl();S.view={t:'playlists'};render()}},
 eqsave(){S.eq.p='Custom';applyEQ();render()},dups(){findDups()},bk(){backup()},rs(){S.imp='bk';$('#fJson').click()},
 clear(){if(confirm('اطلاعات کتابخانه‌ی نغمه پاک شود؟ فایل‌های موسیقی دست‌نخورده می‌مانند.')){replaceSongs([]).then(()=>clearFiles()).then(()=>{S.songs=[];S.files.clear();S.cache.clear();reidx();return gcCovers()}).then(render)}}};
 A[a]&&A[a]()});
document.addEventListener('change',e=>{const t=e.target,E=S.eq;
 if(t.id==='sort'){S.sort=t.value;render()}else if(t.id==='eqon'){E.on=t.checked;applyEQ()}else if(t.id==='eqp'){if(PRE[t.value])E.g=[...PRE[t.value]];E.p=t.value;applyEQ();render()}else if(t.id==='rem')kvSet('rem',+t.value);
 else if(t.id==='cfgconc'){S.cfg.conc=+t.value;kvSet('cfg',S.cfg)}else if(t.id==='cfgmin'){S.cfg.min=Math.max(0,+t.value||0);kvSet('cfg',S.cfg)}else if(t.id==='cfgcopy'){S.cfg.copy=t.checked;kvSet('cfg',S.cfg)}else if(t.id==='cfgskip'){S.cfg.skip=t.checked;kvSet('cfg',S.cfg)}else if(t.id==='cfgpats'){S.cfg.pats=t.value;kvSet('cfg',S.cfg)}});
document.addEventListener('input',e=>{const t=e.target,E=S.eq;if(t.dataset.eq!==undefined){E.g[+t.dataset.eq]=+t.value;E.p='Custom';applyEQ()}else if(t.id==='eqpre'){E.pre=+t.value;applyEQ()}else if(t.id==='eqbal'){E.bal=+t.value;applyEQ()}});
const onPick=e=>{const l=[...e.target.files];e.target.value='';if(l.length)start(l)};$('#fDir').onchange=onPick;$('#fFiles').onchange=onPick;   // لغو پنجره‌ی انتخاب = بدون رویداد و بدون خطا
$('#fImg').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;const b=(await thumb(f))||(f.type.startsWith('image/')&&f.size<4e6?f:null);if(!b)return toast('این تصویر خوانده نشد');
 if(S.target==='pl'){S.pl.find(x=>x.id===S.view.v).img=b;savePl()}else{S.imgs[S.target]=b;kvSet('imgs',S.imgs)}render()};
$('#fJson').onchange=async e=>{const f=e.target.files[0];e.target.value='';if(!f)return;if(S.imp==='bk')return restore(f);
 try{const o=JSON.parse(await f.text());if(o.type!=='playlist')throw 0;const ids=[];let miss=0;o.items.forEach(it=>{const s=S.map.get(it.id)||S.songs.find(x=>x.title===it.title&&x.artist===it.artist);s?ids.push(s.id):miss++});S.pl.push({id:uid(),name:o.name,desc:o.desc||'',ids});savePl();render();toast(miss?fa(miss)+' آهنگ در کتابخانه پیدا نشد':'وارد شد')}catch{toast('فایل فهرست نامعتبر است')}};
$('#add').onclick=openAdd;
$('#q').oninput=()=>{if(S.view.t==='iptv'){setIPTVQuery($('#q').value);return}if(!['songs'].includes(S.view.t))S.view={t:'songs'};S.lim=100;render()};
$('#theme').onclick=()=>{const l=document.documentElement.dataset.theme!=='light';document.documentElement.dataset.theme=l?'light':'dark';kvSet('theme',l?'light':'dark')};
addEventListener('keydown',e=>{if(e.target.matches('input,select'))return;if(e.code==='Space'){e.preventDefault();tog()}});

addEventListener('error',e=>{const x=e.target;if(x&&x.tagName==='IMG'&&x.classList.contains('cv')){const d=document.createElement('div');d.className='cv ph';d.textContent='♪';x.replaceWith(d)}},true);   // تصویر خراب = تصویر جایگزین
addEventListener('offline',()=>toast('آفلاین هستید؛ همه‌ی امکانات برنامه بدون اینترنت کار می‌کند'));
/* ---------- Boot ---------- */
(async()=>{try{
 S.songs=await tx('songs','readonly',s=>s.getAll())||[];
 for(const c of await tx('covers','readonly',s=>s.getAll())||[])S.covers.set(c.id,c.blob);
 const mig=[],cb=[];                                    // مهاجرت از نسخه‌ی ۱: کاورِ داخل رکورد آهنگ ← مخزن کاورهای یکتا
 for(const s of S.songs){if('cover' in s){try{if(s.cover instanceof Blob){const cid=await coverId(s.cover);if(!S.covers.has(cid)){S.covers.set(cid,s.cover);cb.push({id:cid,blob:s.cover})}s.cid=cid}else s.cid=s.cid||''}catch{s.cid=''}delete s.cover;mig.push(s)}}
 if(cb.length)await putCovers(cb);if(mig.length)await putMany(mig);reidx();
 IPTV.lang=(await kvGet('iptvLang'))==='en'?'en':'fa';S.pl=await kvGet('pl')||[];S.trees=await kvGet('trees')||[];{const savedIptvUrl=await kvGet('iptvUrl'),defaultEnabled=await kvGet('iptvDefaultEnabled');IPTV.url=defaultEnabled===false?'':(savedIptvUrl||IPTV_DEFAULT_URL);if(!IPTV.url)IPTV.error='فهرست اینترنتی موقتاً پنهان شده است؛ برای بازگرداندن آن، گزینهٔ «بازگشت به فهرست پیش‌فرض نغمه» را بزنید.';}Object.assign(S.eq,await kvGet('eq')||{});Object.assign(S.cfg,await kvGet('cfg')||{});S.imgs=await kvGet('imgs')||{};S.hist=await kvGet('hist')||[];S.listen=await kvGet('listen')||0;
 document.documentElement.dataset.theme=await kvGet('theme')||'dark';
 const l=await kvGet('last');
 if(l&&Array.isArray(l.q)){S.q=l.q.filter(i=>S.map.has(i));const ci=l.id?S.q.indexOf(l.id):-1;S.shuffle=!!l.shuffle;S.rep=[0,1,2].includes(l.rep)?l.rep:0;
  if(ci>=0){S.qi=ci;if(typeof l.t==='number'&&isFinite(l.t)&&l.t>0)S.resume={id:l.id,t:l.t}}else S.qi=S.q.length?0:-1;   // آهنگ ذخیره‌شده پیدا نشد ← بدون خطا رد می‌شود
  if(typeof l.vol==='number'&&l.vol>=0&&l.vol<=1){au.volume=l.vol;$('#vol').value=l.vol}}
 const v=await kvGet('view');
 if(v&&v.v&&V[v.v.t]&&v.v.t!=='scan'){const t=v.v;const ok=t.t==='artist'?S.songs.some(s=>s.artist===t.v):t.t==='album'?S.songs.some(s=>albKey(s)===t.v):t.t==='pl'?S.pl.some(p=>p.id===t.v):true;if(ok){S.view=t;S.filter=v.filter||'all';S.sort=v.sort||'title'}}
 const r=await kvGet('rem'),lb=await kvGet('lastBackup')||0;if(r&&S.songs.length&&Date.now()-lb>r*864e5)setTimeout(()=>toast('زمان پشتیبان‌گیری رسیده است (تنظیمات ← پشتیبان‌گیری)'),1500);
 
}catch(e){console.error(e);toast('خطا در خواندن پایگاه داده')}
 render();ui();
 if(NaghmePlatform.isNative){if(S.trees.length)rescanTrees()}
 else if(window.NaghmeFolderShortcuts){NaghmeFolderShortcuts.restore('music').then(r=>{if(r.files.length)start(r.files);if(r.pending.length)toast('برای اتصال دوبارهٔ پوشه‌های موسیقی، تنظیمات ← مدیریت میان‌بُرهای پوشه را باز کنید.')}).catch(e=>console.warn('[NaghmeFolders] restore failed',e))}
 if('serviceWorker'in navigator&&location.protocol!=='file:'&&!NaghmePlatform.isNative){const had=!!navigator.serviceWorker.controller;
  navigator.serviceWorker.register('sw.js').then(reg=>{
   const ask=w=>sheet('نسخه‌ی جدید برنامه آماده است',[['به‌روزرسانی اکنون',()=>w.postMessage('skip')],['بعداً',()=>{}]],'پس از به‌روزرسانی، صفحه دوباره بارگذاری می‌شود.');
   if(reg.waiting&&navigator.serviceWorker.controller)ask(reg.waiting);
   reg.addEventListener('updatefound',()=>{const w=reg.installing;w&&w.addEventListener('statechange',()=>{if(w.state==='installed'&&navigator.serviceWorker.controller)ask(w)})});
   let rf=false;navigator.serviceWorker.addEventListener('controllerchange',()=>{if(!had||rf)return;rf=true;location.reload()});
   reg.update().catch(()=>{})}).catch(()=>{})}
})();






















// // 
// 
// 


// ==========================================
// NAGHME PLAYLIST INTEGRATION (v3.1.0)
// ==========================================

function getPlaylists() {
    let lists = localStorage.getItem('naghme_playlists');
    if (!lists) {
        let defaultList = [{ id: 1, name: "پیش‌فرض (IPTV-org)", url: "https://iptv-org.github.io/iptv/index.m3u" }];
        localStorage.setItem('naghme_playlists', JSON.stringify(defaultList));
        localStorage.setItem('naghme_active_playlist', defaultList[0].url);
        return defaultList;
    }
    return JSON.parse(lists);
}

function getActivePlaylistUrl() {
    var active = localStorage.getItem('naghme_active_playlist');
    if (active && active.trim() !== '') return active;
    return 'https://iptv-org.github.io/iptv/index.m3u';
}

// تغییر موقت تابع fetch برای اعمال لیست فعال
const originalFetch = window.fetch;
window.fetch = function(url, options) {
    if (typeof url === 'string' && url.includes('iptv-org.github.io')) {
        var newUrl = getActivePlaylistUrl();
        if (url !== newUrl && !url.includes(newUrl)) {
            url = newUrl;
        }
    }
    return originalFetch.apply(this, arguments);
};

// ساخت HTML بخش مدیریت لیست‌ها
function getPlaylistHtml() {
    const lists = getPlaylists();
    const activeUrl = localStorage.getItem('naghme_active_playlist') || '';
    
    let listItemsHtml = '';
    lists.forEach(function(item) {
        let isActive = (item.url === activeUrl);
        let borderStyle = isActive ? '2px solid #4e9f3d' : '1px solid #333';
        let activeBadge = isActive ? '<span style="color: #4e9f3d; font-size: 12px; margin-right: 10px;">(فعال ✅)</span>' : '';

        listItemsHtml += '<div style="border: ' + borderStyle + '; padding: 10px; margin-bottom: 10px; border-radius: 8px; display: flex; justify-content: space-between; align-items: center; background: #0f3460;">' +
            '<div style="overflow: hidden; text-overflow: ellipsis; white-space: nowrap; max-width: 60%;">' +
                '<strong style="color: white;">' + item.name + '</strong> ' + activeBadge + '<br>' +
                '<small style="color: #aaa;">' + item.url + '</small>' +
            '</div>' +
            '<div style="display: flex; gap: 5px;">' +
                (!isActive ? '<button onclick="setActivePlaylist(' + item.id + ')" style="background: #4e9f3d; color: white; border: none; padding: 5px 10px; border-radius: 5px; cursor: pointer;">فعال</button>' : '') +
                '<button onclick="deletePlaylist(' + item.id + ')" style="background: #e94560; color: white; border: none; padding: 5px 10px; border-radius: 5px; cursor: pointer;">حذف</button>' +
            '</div>' +
        '</div>';
    });

    return `
    <div id="naghme-injected-playlist-section" style="margin-top: 20px; padding-top: 20px; border-top: 2px dashed #444;">
        <h3 style="color: #ffd700; margin-bottom: 15px;">📺 مدیریت لیست‌های پخش</h3>
        <div style="margin-bottom: 15px;">${listItemsHtml}</div>
        
        <div style="display: flex; gap: 10px; flex-wrap: wrap;">
            <input type="text" id="new-pl-name" placeholder="نام لیست" style="flex: 1; padding: 10px; border-radius: 5px; border: 1px solid #444; background: #0f3460; color: white;">
            <input type="text" id="new-pl-url" placeholder="آدرس M3U" style="flex: 2; padding: 10px; border-radius: 5px; border: 1px solid #444; background: #0f3460; color: white;">
            <button onclick="addNewPlaylist()" style="background: #4e9f3d; color: white; border: none; padding: 10px 20px; border-radius: 5px; cursor: pointer;">➕ افزودن</button>
        </div>
    </div>
    `;
}

window.addNewPlaylist = function() {
    const name = document.getElementById('new-pl-name').value.trim();
    const url = document.getElementById('new-pl-url').value.trim();
    if (!name || !url) { alert("نام و آدرس را وارد کنید."); return; }

    let lists = getPlaylists();
    let newId = lists.length > 0 ? Math.max(...lists.map(l => l.id)) + 1 : 1;
    lists.push({ id: newId, name: name, url: url });
    localStorage.setItem('naghme_playlists', JSON.stringify(lists));
    
    // بازسازی بخش تزریق شده بدون بستن منو
    document.getElementById('naghme-injected-playlist-section').outerHTML = getPlaylistHtml();
    alert("لیست اضافه شد.");
};

window.deletePlaylist = function(id) {
    if (!confirm("حذف شود؟")) return;
    let lists = getPlaylists().filter(l => l.id !== id);
    localStorage.setItem('naghme_playlists', JSON.stringify(lists));
    document.getElementById('naghme-injected-playlist-section').outerHTML = getPlaylistHtml();
};

window.setActivePlaylist = function(id) {
    let lists = getPlaylists();
    let target = lists.find(l => l.id === id);
    if (target) {
        localStorage.setItem('naghme_active_playlist', target.url);
        alert("لیست فعال شد. صفحه مجدداً بارگذاری می‌شود.");
        window.location.reload();
    }
};

// ==========================================
// ۳. تزریق به منوی موجود (با MutationObserver)
// ==========================================
// ما منتظر می‌مانیم تا کاربر دکمه تنظیمات را بزند و منوی اصلی باز شود
const observer = new MutationObserver(function(mutations) {
    mutations.forEach(function(mutation) {
        if (mutation.addedNodes.length) {
            // پیدا کردن منوی باز شده (با جستجوی متن "بررسی سلامت منابع IPTV")
            var menuItems = Array.from(document.querySelectorAll('div, button')).filter(el => 
                el.innerText && el.innerText.includes('بررسی سلامت منابع IPTV')
            );
            
            if (menuItems.length > 0) {
                var existingMenuContainer = menuItems[0].parentNode;
                // اگر هنوز بخش ما را اضافه نکرده‌ایم
                if (!document.getElementById('naghme-injected-playlist-section') && existingMenuContainer) {
                    var wrapper = document.createElement('div');
                    wrapper.innerHTML = getPlaylistHtml();
                    // اضافه کردن به انتهای منوی موجود
                    existingMenuContainer.appendChild(wrapper.firstElementChild);
                }
            }
        }
    });
});

// شروع رصد کردن تغییرات صفحه
observer.observe(document.body, { childList: true, subtree: true });


// ==========================================
// ۴. لیست کشویی در صفحه تلویزیون
// ==========================================
function injectInlineSelector() {
    if (document.getElementById('inline-playlist-selector')) return;
    
    // پیدا کردن نوار جستجو برای قرار دادن لیست زیر آن
    var searchInput = document.querySelector('input[placeholder*="جستجو"]');
    if (!searchInput) return;

    var container = document.createElement('div');
    container.style.cssText = 'padding: 10px 15px; display: flex; justify-content: center; width: 100%; box-sizing: border-box;';
    
    var lists = getPlaylists();
    var activeUrl = localStorage.getItem('naghme_active_playlist') || lists[0].url;

    var select = document.createElement('select');
    select.id = 'inline-playlist-selector';
    select.style.cssText = 'padding: 10px; border-radius: 8px; background: #16213e; color: white; border: 2px solid #4e9f3d; font-family: inherit; font-size: 14px; width: 90%; max-width: 500px; text-align: center; direction: rtl;';

    lists.forEach(function(item) {
        var option = document.createElement('option');
        option.value = item.url;
        option.text = '📡 ' + item.name;
        if (item.url === activeUrl) option.selected = true;
        select.appendChild(option);
    });

    select.onchange = function() {
        localStorage.setItem('naghme_active_playlist', this.value);
        alert("در حال بارگذاری کانال‌های جدید...");
        window.location.reload();
    };

    container.appendChild(select);
    // قرار دادن لیست درست زیر نوار جستجو
    searchInput.parentNode.insertBefore(container, searchInput.nextSibling);
}

// اجرای تزریق لیست کشویی بعد از لود
setInterval(injectInlineSelector, 2000); // هر ۲ ثانیه چک میکند تا اگر صفحه تلویزیون باز شد، لیست را اضافه کند

// ==========================================

// ==========================================
// NAGHME QUICK ADD PLAYLISTS (v3.2.0)
// ==========================================
function naghmeNotifyQuickAdd(msg) {
    try {
        if (typeof toast === 'function') {
            toast(msg);
            return;
        }
    } catch(e) {}
    alert(msg);
}

window.quickAddPlaylist = function(name, url) {
    let lists = getPlaylists();
    if (lists.some(l => l.url === url)) {
        naghmeNotifyQuickAdd("این لیست از قبل اضافه شده است: " + name);
        return;
    }
    let newId = lists.length > 0 ? Math.max(...lists.map(l => l.id)) + 1 : 1;
    lists.push({ id: newId, name: name, url: url });
    localStorage.setItem('naghme_playlists', JSON.stringify(lists));

    naghmeNotifyQuickAdd("لیست " + name + " اضافه شد. برای فعال‌سازی، دکمه «فعال» را بزنید.");

    let sec = document.getElementById('naghme-injected-playlist-section');
    if (sec) {
        sec.outerHTML = getPlaylistHtml();
        let newSec = document.getElementById('naghme-injected-playlist-section');
        if (newSec && !document.getElementById('naghme-quick-add')) {
            newSec.insertAdjacentHTML('beforeend', getQuickAddHtml());
        }
    }
};

function getQuickAddHtml() {
    return `
    <div id="naghme-quick-add" style="margin-top: 15px; padding-top: 15px; border-top: 1px dashed #444;">
        <h4 style="color: #4e9f3d; margin-bottom: 10px; font-size: 15px;">⚡ افزودن سریع لیست‌های پیشنهادی</h4>
        <div style="display: flex; gap: 8px; flex-wrap: wrap;">
            <button onclick="quickAddPlaylist('آرشیو جهانی Nexus (Best)', 'https://dearbulut.github.io/iptv/playlists/best.m3u')" style="background: #0f3460; color: white; border: 1px solid #4e9f3d; padding: 8px 12px; border-radius: 5px; cursor: pointer; font-size: 13px;">🛰️ Nexus Best</button>
            <button onclick="quickAddPlaylist('جهانی Nexus (Index)', 'https://dearbulut.github.io/iptv/playlists/index.m3u')" style="background: #0f3460; color: white; border: 1px solid #4e9f3d; padding: 8px 12px; border-radius: 5px; cursor: pointer; font-size: 13px;">🌍 Nexus Index</button>
            <button onclick="quickAddPlaylist('آنلاین Nexus', 'https://dearbulut.github.io/iptv/playlists/online.m3u')" style="background: #0f3460; color: white; border: 1px solid #4e9f3d; padding: 8px 12px; border-radius: 5px; cursor: pointer; font-size: 13px;">📡 Nexus Online</button>
            <button onclick="quickAddPlaylist('کانال (Avto-Full)', 'https://iptv.org.ua/iptv/avto-full.m3u')" style="background: #0f3460; color: white; border: 1px solid #4e9f3d; padding: 8px 12px; border-radius: 5px; cursor: pointer; font-size: 13px;">📺 Avto-Full</button>
            <button onclick="quickAddPlaylist('فارسی ایران', 'https://raw.githubusercontent.com/shayanline/iptv-iran/main/playlists/fa/iran.m3u')" style="background: #0f3460; color: white; border: 1px solid #4e9f3d; padding: 8px 12px; border-radius: 5px; cursor: pointer; font-size: 13px;">🇮🇷 فارسی ایران</button>
            <button onclick="quickAddPlaylist('فقط ایران (IPTV-org)', 'https://iptv-org.github.io/iptv/countries/ir.m3u')" style="background: #0f3460; color: white; border: 1px solid #4e9f3d; padding: 8px 12px; border-radius: 5px; cursor: pointer; font-size: 13px;">🇮🇷 ایران</button>
            <button onclick="quickAddPlaylist('همه جهان (IPTV-org)', 'https://iptv-org.github.io/iptv/index.m3u')" style="background: #0f3460; color: white; border: 1px solid #4e9f3d; padding: 8px 12px; border-radius: 5px; cursor: pointer; font-size: 13px;">🌐 همه جهان</button>
            <button onclick="quickAddPlaylist('ورزشی جهانی (IPTV-org)', 'https://iptv-org.github.io/iptv/categories/sports.m3u')" style="background: #0f3460; color: white; border: 1px solid #4e9f3d; padding: 8px 12px; border-radius: 5px; cursor: pointer; font-size: 13px;">⚽ ورزشی</button>
            <button onclick="quickAddPlaylist('خبری جهانی (IPTV-org)', 'https://iptv-org.github.io/iptv/categories/news.m3u')" style="background: #0f3460; color: white; border: 1px solid #4e9f3d; padding: 8px 12px; border-radius: 5px; cursor: pointer; font-size: 13px;">📰 خبری</button>
        </div>
    </div>
    `;
}

const quickAddObserver = new MutationObserver(function(mutations) {
    mutations.forEach(function(mutation) {
        mutation.addedNodes.forEach(function(node) {
            if (node.nodeType === 1 && node.id === 'naghme-injected-playlist-section') {
                setTimeout(function() {
                    let sec = document.getElementById('naghme-injected-playlist-section');
                    if (sec && !document.getElementById('naghme-quick-add')) {
                        sec.insertAdjacentHTML('beforeend', getQuickAddHtml());
                    }
                }, 50);
            }
        });
    });
});
quickAddObserver.observe(document.body, { childList: true, subtree: true });
// ==========================================



// ==========================================
// NAGHME COUNTRY PICKER (v3.3.18)
// ==========================================
const NAGHME_COUNTRIES_LIST = [
  {code:'ir',name:'ایران',flag:'🇮🇷'},
  {code:'tr',name:'ترکیه',flag:'🇹🇷'},
  {code:'us',name:'آمریکا',flag:'🇺🇸'},
  {code:'gb',name:'انگلیس',flag:'🇬🇧'},
  {code:'sa',name:'عربستان',flag:'🇸🇦'},
  {code:'iq',name:'عراق',flag:'🇮🇶'},
  {code:'af',name:'افغانستان',flag:'🇦🇫'},
  {code:'ae',name:'امارات',flag:'🇦🇪'},
  {code:'de',name:'آلمان',flag:'🇩🇪'},
  {code:'fr',name:'فرانسه',flag:'🇫🇷'},
  {code:'it',name:'ایتالیا',flag:'🇮🇹'},
  {code:'es',name:'اسپانیا',flag:'🇪🇸'},
  {code:'ru',name:'روسیه',flag:'🇷🇺'},
  {code:'cn',name:'چین',flag:'🇨🇳'},
  {code:'jp',name:'ژاپن',flag:'🇯🇵'},
  {code:'in',name:'هند',flag:'🇮🇳'},
  {code:'pk',name:'پاکستان',flag:'🇵🇰'},
  {code:'eg',name:'مصر',flag:'🇪🇬'},
  {code:'ca',name:'کانادا',flag:'🇨🇦'},
  {code:'au',name:'استرالیا',flag:'🇦🇺'},
  {code:'br',name:'برزیل',flag:'🇧🇷'},
  {code:'ar',name:'آرژانتین',flag:'🇦🇷'},
  {code:'mx',name:'مکزیک',flag:'🇲🇽'},
  {code:'nl',name:'هلند',flag:'🇳🇱'},
  {code:'be',name:'بلژیک',flag:'🇧🇪'},
  {code:'ch',name:'سوئیس',flag:'🇨🇭'},
  {code:'at',name:'اتریش',flag:'🇦🇹'},
  {code:'se',name:'سوئد',flag:'🇸🇪'},
  {code:'no',name:'نروژ',flag:'🇳🇴'},
  {code:'dk',name:'دانمارک',flag:'🇩🇰'},
  {code:'fi',name:'فنلاند',flag:'🇫🇮'},
  {code:'pl',name:'لهستان',flag:'🇵🇱'},
  {code:'gr',name:'یونان',flag:'🇬🇷'},
  {code:'pt',name:'پرتغال',flag:'🇵🇹'},
  {code:'il',name:'اسرائیل',flag:'🇮🇱'},
  {code:'jo',name:'اردن',flag:'🇯🇴'},
  {code:'lb',name:'لبنان',flag:'🇱🇧'},
  {code:'sy',name:'سوریه',flag:'🇸🇾'},
  {code:'kw',name:'کویت',flag:'🇰🇼'},
  {code:'qa',name:'قطر',flag:'🇶🇦'},
  {code:'om',name:'عمان',flag:'🇴🇲'},
  {code:'ye',name:'یمن',flag:'🇾🇪'},
  {code:'az',name:'آذربایجان',flag:'🇦🇿'},
  {code:'am',name:'ارمنستان',flag:'🇦🇲'},
  {code:'ge',name:'گرجستان',flag:'🇬🇪'},
  {code:'kz',name:'قزاقستان',flag:'🇰🇿'},
  {code:'uz',name:'ازبکستان',flag:'🇺🇿'},
  {code:'tm',name:'ترکمنستان',flag:'🇹🇲'},
  {code:'tj',name:'تاجیکستان',flag:'🇹🇯'},
  {code:'kg',name:'قرقیزستان',flag:'🇰🇬'},
  {code:'ua',name:'اوکراین',flag:'🇺🇦'},
  {code:'ro',name:'رومانی',flag:'🇷🇴'},
  {code:'cz',name:'چک',flag:'🇨🇿'},
  {code:'hu',name:'مجارستان',flag:'🇭🇺'},
  {code:'bg',name:'بلغارستان',flag:'🇧🇬'},
  {code:'hr',name:'کرواسی',flag:'🇭🇷'},
  {code:'rs',name:'صربستان',flag:'🇷🇸'},
  {code:'za',name:'آفریقای جنوبی',flag:'🇿🇦'},
  {code:'ng',name:'نیجریه',flag:'🇳🇬'},
  {code:'ke',name:'کنیا',flag:'🇰🇪'},
  {code:'id',name:'اندونزی',flag:'🇮🇩'},
  {code:'my',name:'مالزی',flag:'🇲🇾'},
  {code:'th',name:'تایلند',flag:'🇹🇭'},
  {code:'ph',name:'فیلیپین',flag:'🇵🇭'},
  {code:'vn',name:'ویتنام',flag:'🇻🇳'},
  {code:'kr',name:'کره جنوبی',flag:'🇰🇷'}
];

function ncpGetSaved(){
  try{
    const raw=localStorage.getItem('naghme_countries');
    if(raw===null)return null;
    return JSON.parse(raw);
  }catch(e){return null}
}

function ncpSave(arr){
  try{localStorage.setItem('naghme_countries',JSON.stringify(arr))}catch(e){}
}

async function ncpApply(countries){
  try{localStorage.setItem('naghme_countries_mode',(countries&&countries.length)?'1':'0')}catch(e){}
  const countryBase=(typeof IPTV_COUNTRY_BASE!=='undefined')?IPTV_COUNTRY_BASE:'https://iptv-org.github.io/iptv/countries/';
  if(typeof IPTV!=='undefined'){
    if(!countries||!countries.length){
      IPTV.url=(typeof IPTV_DEFAULT_URL!=='undefined')?IPTV_DEFAULT_URL:'';
      IPTV.extraUrls=[];
    }else{
      IPTV.url='';
      IPTV.extraUrls=countries.map(function(code){
        return {url:countryBase+code+'.m3u',name:(NAGHME_COUNTRIES_LIST.find(c=>c.code===code)||{name:code}).name};
      });
    }
    if(typeof IPTV.country!=='undefined')IPTV.country='';
    IPTV.loadedAt=0;IPTV.sig='';IPTV.chipSig='';
  }
  if(typeof kvSet==='function'){try{await kvSet('iptvExtraUrls',(IPTV&&IPTV.extraUrls)||[])}catch(e){}}
  if(typeof renderIPTV==='function'){try{renderIPTV()}catch(e){}}
  if(typeof loadIPTV==='function'){try{await loadIPTV(true)}catch(e){}}
  if(typeof toast==='function'){try{toast(countries&&countries.length?('کانال‌های '+countries.length+' کشور لود شد.'):'همه کشورها لود شد.')}catch(e){}}
}

function ncpShow(force){
  if(document.getElementById('naghme-country-picker'))return;
  const saved=ncpGetSaved()||[];
  const selectedSet=new Set(saved);
  const modal=document.createElement('div');
  modal.id='naghme-country-picker';
  modal.style.cssText='position:fixed;top:0;left:0;right:0;bottom:0;background:rgba(0,0,0,0.95);z-index:10001;overflow:auto;color:white;padding:15px;direction:rtl;font-family:Tahoma,sans-serif;';
  modal.innerHTML='<div style="max-width:600px;margin:0 auto;background:#16213e;padding:20px;border-radius:12px;">'+
    '<h2 style="color:#ffd700;margin-top:0;">🌍 انتخاب کشورها</h2>'+
    '<p style="color:#aaa;font-size:14px;line-height:1.6;">برای سرعت بیشتر، کشورهایی که می‌خواهید کانال‌هایشان نمایش داده شود را انتخاب کنید. هرچه کشورهای کمتری انتخاب کنید، لیست سریع‌تر لود می‌شود.</p>'+
    '<input type="text" id="ncp-search" placeholder="🔎 جستجو..." style="width:100%;padding:10px;border-radius:8px;border:1px solid #444;background:#0f3460;color:white;margin:10px 0;box-sizing:border-box;font-size:15px;direction:rtl;">'+
    '<div id="ncp-list" style="max-height:50vh;overflow:auto;background:#0f3460;border-radius:8px;padding:5px;"></div>'+
    '<div style="display:flex;gap:10px;margin-top:15px;flex-wrap:wrap;">'+
    '<button id="ncp-confirm" style="flex:1;min-width:140px;background:#4e9f3d;color:white;border:none;padding:14px;border-radius:8px;font-size:15px;cursor:pointer;font-weight:bold;">✓ تأیید و لود کانال‌ها</button>'+
    '<button id="ncp-all" style="background:#0f3460;color:white;border:1px solid #4e9f3d;padding:14px 20px;border-radius:8px;cursor:pointer;">🌐 همه کشورها</button>'+
    (!force?'<button id="ncp-cancel" style="background:#444;color:white;border:none;padding:14px 20px;border-radius:8px;cursor:pointer;">✖ انصراف</button>':'')+
    '</div>'+
    '<p id="ncp-count" style="color:#4e9f3d;text-align:center;margin-top:10px;font-size:14px;"></p>'+
    '</div>';
  document.body.appendChild(modal);
  function renderList(){
    const s=(document.getElementById('ncp-search')||{}).value||'';
    const q=s.trim().toLowerCase();
    const el=document.getElementById('ncp-list');
    if(!el)return;
    let html='';
    NAGHME_COUNTRIES_LIST.forEach(function(c){
      if(q&&!c.name.toLowerCase().includes(q)&&!c.code.includes(q))return;
      const checked=selectedSet.has(c.code)?'checked':'';
      html+='<label style="display:flex;align-items:center;padding:10px;border-bottom:1px solid #1a1a2e;cursor:pointer;">'+
        '<input type="checkbox" data-code="'+c.code+'" '+checked+' style="width:22px;height:22px;margin-left:12px;accent-color:#4e9f3d;flex-shrink:0;">'+
        '<span style="flex:1;font-size:15px;">'+c.flag+' '+c.name+'</span>'+
        '</label>';
    });
    el.innerHTML=html||'<p style="padding:20px;text-align:center;color:#aaa;">موردی پیدا نشد</p>';
    updateCount();
  }
  function updateCount(){
    const el=document.getElementById('ncp-count');
    if(el)el.textContent=selectedSet.size?selectedSet.size+' کشور انتخاب شده':'هیچ کشوری انتخاب نشده';
  }
  renderList();
  const si=document.getElementById('ncp-search');
  if(si)si.addEventListener('input',renderList);
  const li=document.getElementById('ncp-list');
  if(li)li.addEventListener('change',function(e){
    if(e.target.type==='checkbox'){
      const code=e.target.dataset.code;
      if(e.target.checked)selectedSet.add(code);else selectedSet.delete(code);
      updateCount();
    }
  });
  document.getElementById('ncp-confirm').addEventListener('click',async function(){
    const list=Array.from(selectedSet);
    if(!list.length){alert('حداقل یک کشور انتخاب کنید.');return}
    ncpSave(list);
    modal.remove();
    await ncpApply(list);
  });
  document.getElementById('ncp-all').addEventListener('click',async function(){
    if(!confirm('همه کشورها لود شوند؟ این حالت ممکن است روی دستگاه‌های قدیمی کند باشد.'))return;
    ncpSave([]);
    modal.remove();
    await ncpApply([]);
  });
  if(!force){
    const cb=document.getElementById('ncp-cancel');
    if(cb)cb.addEventListener('click',function(){modal.remove()});
  }
}

(function(){
  function checkPicker(){
    const tvPage=document.getElementById('tvpage');
    if(!tvPage||tvPage.hidden)return;
    if(ncpGetSaved()!==null)return;
    if(document.getElementById('naghme-country-picker'))return;
    ncpShow(true);
  }
  function setup(){
    const tvPage=document.getElementById('tvpage');
    if(!tvPage)return;
    const obs=new MutationObserver(checkPicker);
    obs.observe(tvPage,{attributes:true,attributeFilter:['hidden']});
    if(!tvPage.hidden)setTimeout(checkPicker,1500);
  }
  if(document.readyState==='loading'){
    document.addEventListener('DOMContentLoaded',setup);
  }else{
    setup();
  }
})();


// NAGHME_HIDE_MUSIC_HEADER_JS_V1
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
