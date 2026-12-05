'use strict';

const WD=['یکشنبه','دوشنبه','سه‌شنبه','چهارشنبه','پنجشنبه','جمعه','شنبه'];
const DHIKR=[
 ['یَا ذَا الجَلالِ وَالإِکرام','ای صاحب شکوه و بزرگواری'],
 ['یَا قَاضِيَ الحَاجَات','ای برآورندهٔ حاجت‌ها'],
 ['یَا أَرحَمَ الرَّاحِمِین','ای مهربان‌ترین مهربانان'],
 ['یَا حَیُّ یَا قَیُّوم','ای زنده و پایدار'],
 ['لَا إِلٰهَ إِلَّا اللهُ الْمَلِكُ الْحَقُّ الْمُبِينُ','نیست خدایی جز الله، فرمانروای حق و آشکار'],
 ['اللَّهُمَّ صَلِّ عَلَی مُحَمَّدٍ وَآلِ مُحَمَّدٍ وَعَجِّلْ فَرَجَهُم','خدایا بر محمد و آل محمد درود فرست و در فرجشان تعجیل کن'],
 ['یَا رَبَّ الْعَالَمِین','ای پروردگار جهانیان']
];
const FA_M=['فروردین','اردیبهشت','خرداد','تیر','مرداد','شهریور','مهر','آبان','آذر','دی','بهمن','اسفند'];
const AR_M=['محرم','صفر','ربیع‌الاول','ربیع‌الثانی','جمادی‌الاول','جمادی‌الثانی','رجب','شعبان','رمضان','شوال','ذی‌القعده','ذی‌الحجه'];
const EN_M=['ژانویه','فوریه','مارس','آوریل','مه','ژوئن','ژوئیه','اوت','سپتامبر','اکتبر','نوامبر','دسامبر'];
const fa = n => String(n).replace(/\d/g, d => '۰۱۲۳۴۵۶۷۸۹'[d]);

const cv = document.getElementById('c');
const ctx = cv.getContext('2d');

const dateEl=document.getElementById('date'),jYearEl=document.getElementById('jYear'),jMonthEl=document.getElementById('jMonth'),jDayEl=document.getElementById('jDay'),offEl=document.getElementById('off'),chEl=document.getElementById('channel'),chUrlEl=document.getElementById('channelUrl'),phEl=document.getElementById('phone'),nEl=document.getElementById('n'),noteEl=document.getElementById('note');
const zoomEl=document.getElementById('photoZoom'),photoXEl=document.getElementById('photoX'),photoYEl=document.getElementById('photoY'),zoomValEl=document.getElementById('zoomVal'),resetPhotoBtn=document.getElementById('resetPhoto');
const dhikrDayEl=document.getElementById('dhikrDay'),dhikrArabicEl=document.getElementById('dhikrArabic'),dhikrTranslationEl=document.getElementById('dhikrTranslation');
const dhikrArabicSizeEl=document.getElementById('dhikrArabicSize'),dhikrTranslationSizeEl=document.getElementById('dhikrTranslationSize'),dhikrTitleSizeEl=document.getElementById('dhikrTitleSize');
const customEventTextEl=document.getElementById('customEventText'),replaceOfficialEventsEl=document.getElementById('replaceOfficialEvents'),saveCustomEventBtn=document.getElementById('saveCustomEvent'),clearCustomEventBtn=document.getElementById('clearCustomEvent');
const dhikrArabicSizeValEl=document.getElementById('dhikrArabicSizeVal'),dhikrTranslationSizeValEl=document.getElementById('dhikrTranslationSizeVal'),dhikrTitleSizeValEl=document.getElementById('dhikrTitleSizeVal');
const resetDhikrDayBtn=document.getElementById('resetDhikrDay'),resetDhikrAllBtn=document.getElementById('resetDhikrAll');
const chLink=document.getElementById('channelLink'),phLink=document.getElementById('phoneLink'),showQREl=document.getElementById('showQR');
const templateSelectEl=document.getElementById('templateSelect');
const templateGridEl=document.getElementById('templateGrid');
const GROUP_ORDER=['عمومی','مناسبتی'];
const sortedTemplates=[...TEMPLATE_LIST].sort((a,b)=>GROUP_ORDER.indexOf(a.group||'عمومی')-GROUP_ORDER.indexOf(b.group||'عمومی'));
let lastGroup=null,optGroup=null;
sortedTemplates.forEach(t=>{
  const g=t.group||'عمومی';
  if(g!==lastGroup){
    lastGroup=g;
    optGroup=document.createElement('optgroup');optGroup.label=g;templateSelectEl.appendChild(optGroup);
    const h=document.createElement('div');h.className='tpl-group';h.textContent=g;templateGridEl.appendChild(h);
  }
  const o=document.createElement('option');o.value=t.id;o.textContent=t.label;optGroup.appendChild(o);
  const c=document.createElement('div');c.className='template-card';c.dataset.template=t.id;
  const sw=document.createElement('div');sw.className='template-swatch';sw.style.background=t.swatch;
  c.title=t.label;c.setAttribute('role','button');c.setAttribute('tabindex','0');c.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();templateSelectEl.value=c.dataset.template;templateChanged();}});c.appendChild(sw);c.appendChild(document.createTextNode(t.short||t.label));templateGridEl.appendChild(c);
});
templateSelectEl.value=DEFAULT_TEMPLATE;
const templateCards=[...templateGridEl.querySelectorAll('.template-card')];
templateCards.forEach(c=>c.classList.toggle('active',c.dataset.template===DEFAULT_TEMPLATE));

phEl.style.direction='ltr';phEl.style.textAlign='left';
chUrlEl.style.direction='ltr';chUrlEl.style.textAlign='left';

let logo=null,defaultLogo=null,photo=null;
let photoZoom=1,photoX=0,photoY=0;
const DHIKR_DEFAULT=DHIKR.map(v=>[...v]);
const dhikrSettings=Array.from({length:7},()=>({arabicSize:31,translationSize:24,titleSize:29}));
let templateMode=DEFAULT_TEMPLATE;

/* ===== پشتیبانی چندصفحه‌ای برای قالب A4 ===== */
window.__a4PreviewPage = 1;   // شمارهٔ صفحهٔ در حال پیش‌نمایش (فقط در قالب‌های multipage)
window.__a4PageInfo = null;   // {current, total, totalNoteLines} توسط خود قالب پر می‌شود
/* ============================================ */

function TS(){return (TEMPLATES[templateMode]||TEMPLATES.classic).style;}

/* ابعاد canvas را با قالب فعلی هم‌تراز می‌کند (پیش‌فرض 1050×1180، برای قالب A4 = 1240×1754) */
function applyCanvasDimensions(){
  const d = dimsOf(templateMode);
  if (cv.width !== d.w || cv.height !== d.h) {
    cv.width = d.w;
    cv.height = d.h;
  }
}

function templateChanged(){
  window.__a4PreviewPage = 1;   // ← تغییر ۲: با تغییر قالب به صفحهٔ ۱ برگرد
  window.__a4PageInfo = null;   // ← تغییر ۲: اطلاعات صفحهٔ قبلی را پاک کن
  templateMode=templateSelectEl.value;
  templateCards.forEach(c=>c.classList.toggle('active',c.dataset.template===templateMode));
  applyCanvasDimensions();
  render();
}

const S={frame:'#d4a437',inner:'#f7f1d9',panel:'#063d35',goldText:'#f0c34f',darkText:'#10201c',canvasBg:'#edf2ef'};

const IMG_AREA={x:73,y:73,w:339,h:520};
const CLICK_PHONE_DEFAULT={x:70,y:1005,w:410,h:130};
function phoneRegion(){
  if(templateMode==='a4notes')return {x:80,y:1640,w:380,h:84};
  return CLICK_PHONE_DEFAULT;
}

function jalaliToGregorian(jy,jm,jd){
  jy=Number(jy);jm=Number(jm);jd=Number(jd);const gy=jy+621;
  const breaks=[-61,9,38,199,426,686,756,818,1111,1181,1210,1635,2060,2097,2192,2262,2324,2394,2456,3178];
  let leapJ=-14,jp=breaks[0],jump=0;
  for(let i=1;i<breaks.length;i++){
    const jm0=breaks[i]; jump=jm0-jp;
    if(jy<jm0) break;
    leapJ += Math.floor(jump/33)*8 + Math.floor((jump%33)/4);
    jp=jm0;
  }
  const n=jy-jp;
  leapJ += Math.floor(n/33)*8 + Math.floor((n%33+3)/4);
  if(jump%33===4 && jump-n===4) leapJ++;
  const leapG=Math.floor(gy/4)-Math.floor((Math.floor(gy/100)+1)*3/4)-150;
  const march=20+leapJ-leapG;
  const gday=jm<=6?(jm-1)*31+jd-1:(jm-7)*30+jd-1+186;
  return new Date(Date.UTC(gy,2,march,12)+gday*864e5);
}
const JMONTHS=FA_M;
function fillJalaliSelectors(){
  if(!jYearEl)return;for(let y=1300;y<=1500;y++){const o=document.createElement('option');o.value=y;o.textContent=fa(y);jYearEl.appendChild(o);}
  JMONTHS.forEach((name,i)=>{const o=document.createElement('option');o.value=i+1;o.textContent=name;jMonthEl.appendChild(o);});
}
function jalaliMonthLength(y,m){if(m<=6)return 31;if(m<=11)return 30;const r=y%33;return [1,5,9,13,17,22,26,30].includes(r)?30:29;}
function refreshJalaliDays(){
  const y=+jYearEl.value||1405,m=+jMonthEl.value||1,old=+jDayEl.value||1,max=jalaliMonthLength(y,m);jDayEl.innerHTML='';
  for(let d=1;d<=max;d++){const o=document.createElement('option');o.value=d;o.textContent=fa(d);jDayEl.appendChild(o);}jDayEl.value=Math.min(old,max);
}
function setGregorianISOFromJalali(){const d=jalaliToGregorian(+jYearEl.value,+jMonthEl.value,+jDayEl.value);dateEl.value=d.getUTCFullYear()+'-'+String(d.getUTCMonth()+1).padStart(2,'0')+'-'+String(d.getUTCDate()).padStart(2,'0');}
function syncJalaliFromISO(){
  const v=dateEl.value;if(!v)return;
  const [y,m,d]=v.split('-').map(Number);
  const p=new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn',{
    day:'numeric',month:'numeric',year:'numeric',timeZone:'UTC'
  }).formatToParts(new Date(Date.UTC(y,m-1,d,12)));
  const val=t=>Number(p.find(x=>x.type===t)?.value||0);
  const j={y:val('year'),m:val('month'),d:val('day')};
  jYearEl.value=j.y;jMonthEl.value=j.m;refreshJalaliDays();jDayEl.value=j.d;
}
fillJalaliSelectors();

function parts(date,cal){
  const p=new Intl.DateTimeFormat('en-US-u-ca-'+cal+'-nu-latn',{day:'numeric',month:'numeric',year:'numeric',timeZone:'UTC'}).formatToParts(date);
  const g=t=>+p.find(x=>x.type===t).value.replace(/\D/g,'');
  return {d:g('day'),m:g('month'),y:g('year')};
}
function info(y,m,d,off){
  const dt=new Date(Date.UTC(y,m-1,d,12));
  const hj=new Date(dt.getTime()+off*864e5);
  return {wd:dt.getUTCDay(),s:parts(dt,'persian'),h:hijriParts(hj),g:{d,m,y}};
}
function cur(){
  const v=dateEl.value;if(!v)return null;
  const [y,m,d]=v.split('-').map(Number);if(!y||!m||!d)return null;
  return info(y,m,d,+offEl.value||0);
}

function rr(x,y,w,h,r){ctx.beginPath();ctx.moveTo(x+r,y);ctx.arcTo(x+w,y,x+w,y+h,r);ctx.arcTo(x+w,y+h,x,y+h,r);ctx.arcTo(x,y+h,x,y,r);ctx.arcTo(x,y,x+w,y,r);ctx.closePath();}
function grad(a,b,y0,y1){const g=ctx.createLinearGradient(0,y0,0,y1);g.addColorStop(0,a);g.addColorStop(.5,b);g.addColorStop(1,a);return g;}
function fit(t,w,size,weight,font){weight=weight||900;font=font||'Vazirmatn';const safeW=w*.86;while(size>10){ctx.font=weight+' '+size+'px '+font+', Arial, sans-serif';if(ctx.measureText(String(t||'')).width<=safeW)break;size-=1;}return size;}
function panel(x,y,w,h,r){
  const t=TS();r=r==null?t.panelR:Math.min(r,t.panelR);
  ctx.save();ctx.shadowColor='#0004';ctx.shadowBlur=templateMode==='blackgold'?22:18;ctx.shadowOffsetY=6;ctx.fillStyle=t.panel;rr(x,y,w,h,r);ctx.fill();ctx.restore();
  ctx.strokeStyle=t.frame;ctx.lineWidth=templateMode==='blackgold'?5:6;rr(x,y,w,h,r);ctx.stroke();
  ctx.strokeStyle=t.inner;ctx.lineWidth=2;rr(x+10,y+10,w-20,h-20,Math.max(4,r-7));ctx.stroke();
}
function wrapText(text,maxW,font){
  ctx.font=font;const out=[];
  const paras=String(text).split(/\r?\n/);
  for(const para of paras){
    if(!para.trim()){out.push('');continue;}
    const words=para.split(/\s+/);let line='';
    for(const w of words){const test=line?line+' '+w:w;if(ctx.measureText(test).width<=maxW)line=test;else{if(line)out.push(line);line=w;}}
    if(line)out.push(line);
  }
  return out;
}

function getQRMatrix(url){
  url=validUrl(url);
  if(!url||typeof qrcode!=='function')return null;
  try{
    const qr=qrcode(0,'M');qr.addData(url,'Byte');qr.make();
    const count=qr.getModuleCount();const matrix=[];
    for(let r=0;r<count;r++){const row=[];for(let c=0;c<count;c++)row.push(qr.isDark(r,c));matrix.push(row);}
    return {count,matrix};
  }catch(err){console.warn('QR:',err.message);return null;}
}
function drawQRCanvas(data,boxX,boxY,boxSize){
  if(!data)return;
  ctx.fillStyle='#fff';rr(boxX,boxY,boxSize,boxSize,10);ctx.fill();
  ctx.strokeStyle=S.frame;ctx.lineWidth=2;rr(boxX,boxY,boxSize,boxSize,10);ctx.stroke();
  const quiet=Math.max(6,boxSize*.08);const dataSize=boxSize-quiet*2;const cell=dataSize/data.count;
  ctx.fillStyle=S.darkText;
  for(let r=0;r<data.count;r++)for(let c=0;c<data.count;c++)if(data.matrix[r][c]){
    const px=boxX+quiet+c*cell,py=boxY+quiet+r*cell;
    ctx.fillRect(Math.round(px),Math.round(py),Math.ceil(cell),Math.ceil(cell));
  }
}

function background(){
  const t=TS();
  const W=cv.width,H=cv.height;
  ctx.fillStyle=t.bg;ctx.fillRect(0,0,W,H);
  ctx.save();ctx.globalAlpha=templateMode==='blackgold'?.06:.10;
  ctx.strokeStyle=templateMode==='ribbon'?'#8b6b2b':'#6d8b86';ctx.lineWidth=2;
  for(let x=25;x<W;x+=88)for(let y=20;y<H;y+=92){
    ctx.beginPath();ctx.arc(x,y,14,0,Math.PI*2);ctx.stroke();
    ctx.beginPath();ctx.moveTo(x-9,y);ctx.lineTo(x+9,y);ctx.moveTo(x,y-9);ctx.lineTo(x,y+9);ctx.stroke();
  }
  ctx.restore();
}

let renderSeq=0;
async function draw(i){
  await fontsReady;
  (TEMPLATES[templateMode]||TEMPLATES.classic).draw(i);
}

function render(){
  if(window.__exporting)return;
  const seq=++renderSeq;const i=cur();
  ctx.clearRect(0,0,cv.width,cv.height);
  if(!i){
    background();
    ctx.fillStyle=S.darkText;ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='700 26px Vazirmatn';ctx.fillText('لطفاً تاریخ را انتخاب کنید',cv.width/2,cv.height/2);
    return;
  }
  draw(i).then(()=>{
    if(seq!==renderSeq)return;
    if(window.__onAfterRender)window.__onAfterRender();   // ← تغییر ۳: اطلاع به رابط صفحه‌بندی
  }).catch(err=>{
    console.error('Render error:',err);background();
    ctx.fillStyle='#9b2c2c';ctx.textAlign='center';ctx.textBaseline='middle';
    ctx.font='700 22px Vazirmatn';ctx.fillText('خطا در نمایش تقویم',cv.width/2,cv.height/2);
  });
}

const fontsReady=(async()=>{
  try{
    await document.fonts.load('900 40px Vazirmatn');
    await document.fonts.load('700 40px Vazirmatn');
    await document.fonts.load('500 40px Vazirmatn');
    await document.fonts.ready;
  }catch(_){}
})();

function buildSVG(i){return buildRasterSVG(i);}

const xesc=s=>String(s==null?'':s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c]));

function cardAltText(i){
  const ev=getEvents(i).map(e=>e.title).join('، ');
  return 'کارت تقویم: '+WD[i.wd]+' '+fa(i.s.d)+' '+FA_M[i.s.m-1]+' '+fa(i.s.y)+(ev?' — '+ev:'');
}
function buildRasterSVG(i){
  const dataUrl=cv.toDataURL('image/png');
  const d=dimsOf(templateMode);   // ابعاد منطقی قالب (1050×1180 یا 1240×1754)
  const url=validUrl(chUrlEl.value)||'';
  const phone=(phEl.value||'').replace(/[^\d+]/g,'');
  let overlay='';
  const rect=r=>`<rect x="${r.x}" y="${r.y}" width="${r.w}" height="${r.h}" fill="transparent" style="cursor:pointer"/>`;
  if(url){
    overlay+=`<a href="${xesc(url)}" xlink:href="${xesc(url)}" target="_blank" rel="noopener noreferrer"><title>${xesc(chEl.value||'کانال')}</title>${channelRegions().map(rect).join('')}</a>`;
  }
  if(phone){
    overlay+=`<a href="tel:${phone}"><title>تماس</title>${rect(phoneRegion())}</a>`;
  }
  return `<?xml version="1.0" encoding="UTF-8"?>
<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${d.w}" height="${d.h}" viewBox="0 0 ${d.w} ${d.h}" role="img" aria-label="${xesc(cardAltText(i))}">
  <title>${xesc(cardAltText(i))}</title>
  <image href="${dataUrl}" xlink:href="${dataUrl}" width="${d.w}" height="${d.h}" preserveAspectRatio="none"/>
  ${overlay}
</svg>`;
}

function buildHTML(i){
  const svg=buildSVG(i).replace(/^<\?xml[^?]*\?>\s*/,'');
  return `<!DOCTYPE html>
<html lang="fa" dir="rtl">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>کارت تقویم - ${xesc(dateEl.value)}</title>
<style>
  html,body{margin:0;padding:0;background:#edf2ef;font-family:Vazirmatn,Tahoma,sans-serif}
  .wrap{display:flex;justify-content:center;padding:16px}
  svg{max-width:100%;height:auto;border-radius:13px;box-shadow:0 6px 30px rgba(0,0,0,.18);background:#fff}
</style>
</head>
<body><div class="wrap">
${svg}
</div></body>
</html>`;
}

function normalizeUrl(u){u=(u||'').trim();if(!u)return '';if(!/^https?:\/\//i.test(u))u='https://'+u;return u;}
function validUrl(u){
  const n=normalizeUrl(u);if(!n)return null;
  try{const x=new URL(n);return ((x.protocol==='http:'||x.protocol==='https:')&&x.hostname.includes('.')&&!/\s/.test(n))?x.href:false;}catch(_){return false;}
}

function toCanvas(e){const r=cv.getBoundingClientRect();return {x:(e.clientX-r.left)*cv.width/r.width,y:(e.clientY-r.top)*cv.height/r.height};}
const inRect=(r,x,y)=>x>=r.x&&x<=r.x+r.w&&y>=r.y&&y<=r.y+r.h;
const inPhoneRegion=(x,y)=>inRect(phoneRegion(),x,y);
function channelRegions(){
  const map={
    royal:[{x:575,y:566,w:335,h:46},{x:570,y:1035,w:350,h:70}],
    classic:[{x:630,y:1038,w:320,h:64},{x:585,y:600,w:420,h:60}],
    light:[{x:640,y:1015,w:300,h:70},{x:485,y:566,w:510,h:46}],
    blackgold:[{x:680,y:1018,w:230,h:54}],
    ribbon:[{x:365,y:350,w:310,h:80},{x:665,y:1020,w:300,h:60}],
    a4notes:[{x:680,y:1640,w:480,h:84}]
  };
  return map[templateMode]||[{x:485,y:566,w:510,h:46},{x:620,y:1005,w:350,h:80}];
}
const inChannelRegion=(x,y)=>channelRegions().some(r=>inRect(r,x,y));
const inPhotoArea=(x,y)=>inRect((TEMPLATES[templateMode]&&TEMPLATES[templateMode].photoArea)||IMG_AREA,x,y);
const phoneHref=v=>'tel:'+(v||'').replace(/[^\d+]/g,'');

function openPhone(){const p=(phEl.value||'').replace(/[^\d+]/g,'');if(p)window.open('tel:'+p,'_blank');}
function openChannel(){const u=validUrl(chUrlEl.value);if(u)window.open(u,'_blank','noopener');}

let pointerDown=null,moved=false;
const activePointers=new Map();
let pinchStart=null;

cv.addEventListener('pointerdown',e=>{
  activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  try{cv.setPointerCapture(e.pointerId);}catch(_){}
  const {x,y}=toCanvas(e);
  const isPhoto=inPhotoArea(x,y)&&!!photo;
  if(activePointers.size===1){
    pointerDown={cx:e.clientX,cy:e.clientY,isPhoto,px:photoX,py:photoY};
    moved=false;
    if(isPhoto)cv.style.cursor='grabbing';
  }else if(activePointers.size===2&&photo){
    const pts=[...activePointers.values()];
    const dx=pts[1].x-pts[0].x,dy=pts[1].y-pts[0].y;
    const midX=(pts[0].x+pts[1].x)/2,midY=(pts[0].y+pts[1].y)/2;
    pinchStart={distance:Math.hypot(dx,dy),midX,midY,zoom:photoZoom,x:photoX,y:photoY};
    moved=true;pointerDown=null;cv.style.cursor='grabbing';
  }
  if (isPhoto || activePointers.size >= 2) {
    e.preventDefault();
  }
},{passive:false});

window.addEventListener('pointermove',e=>{
  if(activePointers.has(e.pointerId))activePointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pinchStart&&activePointers.size>=2&&photo){
    const pts=[...activePointers.values()].slice(0,2);
    const dx=pts[1].x-pts[0].x,dy=pts[1].y-pts[0].y;
    const dist=Math.max(1,Math.hypot(dx,dy));
    const midX=(pts[0].x+pts[1].x)/2,midY=(pts[0].y+pts[1].y)/2;
    const r=cv.getBoundingClientRect();const sx=cv.width/r.width,sy=cv.height/r.height;
    photoZoom=Math.max(1,Math.min(3,pinchStart.zoom*dist/pinchStart.distance));
    photoX=Math.max(-300,Math.min(300,pinchStart.x+(midX-pinchStart.midX)*sx));
    photoY=Math.max(-300,Math.min(300,pinchStart.y+(midY-pinchStart.midY)*sy));
    updatePhotoUI();render();e.preventDefault();return;
  }
  if(!pointerDown){
    if(e.pointerType==='mouse'){
      const {x,y}=toCanvas(e);
      if(inPhoneRegion(x,y)||inChannelRegion(x,y))cv.style.cursor='pointer';
      else if(inPhotoArea(x,y)&&photo)cv.style.cursor='grab';
      else cv.style.cursor='default';
    }
    return;
  }
  const dx=e.clientX-pointerDown.cx;
  const dy=e.clientY-pointerDown.cy;
  if(Math.abs(dx)+Math.abs(dy)>3)moved=true;
  if(pointerDown.isPhoto&&moved){
    const r=cv.getBoundingClientRect();const sx=cv.width/r.width,sy=cv.height/r.height;
    photoX=Math.max(-300,Math.min(300,pointerDown.px+dx*sx));
    photoY=Math.max(-300,Math.min(300,pointerDown.py+dy*sy));
    updatePhotoUI();render();e.preventDefault();
  }
},{passive:false});

function endPointer(e){
  activePointers.delete(e.pointerId);
  if(activePointers.size<2)pinchStart=null;
  if(activePointers.size===0){pointerDown=null;cv.style.cursor='default';}
}
window.addEventListener('pointerup',endPointer);
window.addEventListener('pointercancel',endPointer);
cv.addEventListener('click',e=>{
  if(moved){moved=false;return;}
  const {x,y}=toCanvas(e);
  if(inPhoneRegion(x,y))openPhone();
  else if(inChannelRegion(x,y))openChannel();
});

function updatePhotoUI(){
  zoomEl.value=photoZoom;photoXEl.value=photoX;photoYEl.value=photoY;
  const z=photoZoom.toFixed(2).replace(/\.?0+$/,'')||'1';
  zoomValEl.textContent=fa(z);
}
zoomEl.oninput=()=>{photoZoom=+zoomEl.value;updatePhotoUI();render();};
photoXEl.oninput=()=>{photoX=+photoXEl.value;updatePhotoUI();render();};
photoYEl.oninput=()=>{photoY=+photoYEl.value;updatePhotoUI();render();};
resetPhotoBtn.onclick=()=>{photoZoom=1;photoX=0;photoY=0;updatePhotoUI();render();};
templateSelectEl.onchange=templateChanged;
templateCards.forEach(c=>c.addEventListener('click',()=>{templateSelectEl.value=c.dataset.template;templateChanged();}));

function syncDhikrEditor(){
  const d=+dhikrDayEl.value;
  dhikrArabicEl.value=DHIKR[d][0];dhikrTranslationEl.value=DHIKR[d][1];
  dhikrArabicSizeEl.value=dhikrSettings[d].arabicSize;
  dhikrTranslationSizeEl.value=dhikrSettings[d].translationSize;
  dhikrTitleSizeEl.value=dhikrSettings[d].titleSize;
  dhikrArabicSizeValEl.textContent=fa(dhikrSettings[d].arabicSize);
  dhikrTranslationSizeValEl.textContent=fa(dhikrSettings[d].translationSize);
  dhikrTitleSizeValEl.textContent=fa(dhikrSettings[d].titleSize);
}
dhikrDayEl.onchange=syncDhikrEditor;
dhikrArabicEl.oninput=()=>{const d=+dhikrDayEl.value;DHIKR[d][0]=dhikrArabicEl.value;render();};
dhikrTranslationEl.oninput=()=>{const d=+dhikrDayEl.value;DHIKR[d][1]=dhikrTranslationEl.value;render();};
dhikrArabicSizeEl.oninput=()=>{const d=+dhikrDayEl.value;dhikrSettings[d].arabicSize=+dhikrArabicSizeEl.value;syncDhikrEditor();render();};
dhikrTranslationSizeEl.oninput=()=>{const d=+dhikrDayEl.value;dhikrSettings[d].translationSize=+dhikrTranslationSizeEl.value;syncDhikrEditor();render();};
dhikrTitleSizeEl.oninput=()=>{const d=+dhikrDayEl.value;dhikrSettings[d].titleSize=+dhikrTitleSizeEl.value;syncDhikrEditor();render();};
resetDhikrDayBtn.onclick=()=>{const d=+dhikrDayEl.value;DHIKR[d]=[...DHIKR_DEFAULT[d]];dhikrSettings[d]={arabicSize:31,translationSize:24,titleSize:29};syncDhikrEditor();render();};
resetDhikrAllBtn.onclick=()=>{for(let d=0;d<7;d++){DHIKR[d]=[...DHIKR_DEFAULT[d]];dhikrSettings[d]={arabicSize:31,translationSize:24,titleSize:29};}syncDhikrEditor();render();};
syncDhikrEditor();

function syncEventEditor(){
  const i=cur();if(!i||!customEventTextEl)return;
  customEventTextEl.value=typeof getEventEditorText==='function'?getEventEditorText(i):'';
  replaceOfficialEventsEl.checked=typeof getEventEditorReplace==='function'?getEventEditorReplace(i):false;
}
function updateEventInfo(){
  const i=cur();const el=document.getElementById('eventInfo');if(!el)return;
  const ev=i?getEvents(i):[];
  el.textContent=ev.length?ev.map(e=>(e.holiday?'تعطیل رسمی: ':'')+e.title).join(' • '):(i&&i.s.y!==1405?'داده‌های رسمی مناسبت‌ها فعلاً فقط برای سال ۱۴۰۵ موجود است؛ می‌توانید مناسبت شخصی ثبت کنید.':'برای این روز مناسبت ثبت‌شده‌ای نیست.');
}
function jalaliChanged(){refreshJalaliDays();setGregorianISOFromJalali();syncEventEditor();render();updateEventInfo();}
jYearEl.onchange=jalaliChanged;jMonthEl.onchange=jalaliChanged;jDayEl.onchange=()=>{setGregorianISOFromJalali();syncEventEditor();render();updateEventInfo();};
dateEl.onchange=()=>{syncJalaliFromISO();syncEventEditor();render();updateEventInfo();};
if(saveCustomEventBtn)saveCustomEventBtn.onclick=()=>{
  const i=cur();if(!i)return;
  const text=(customEventTextEl.value||'').trim();
  const map=getUserEventMap();const key=eventDateKey(i.s);
  if(text)map[key]={text,replaceOfficial:!!replaceOfficialEventsEl.checked};else delete map[key];
  setUserEventMap(map);syncEventEditor();render();updateEventInfo();
};
if(clearCustomEventBtn)clearCustomEventBtn.onclick=()=>{
  const i=cur();if(!i)return;const map=getUserEventMap();delete map[eventDateKey(i.s)];setUserEventMap(map);syncEventEditor();render();updateEventInfo();
};
offEl.onchange=()=>{try{localStorage.setItem('calendar-lunar-offset',String(offEl.value));}catch(_){}render();updateEventInfo();};
chEl.oninput=render;
showQREl.onchange=render;
chUrlEl.oninput=()=>{const url=(chUrlEl.value||'').trim();chLink.href=url||'#';chLink.style.display=url?'inline-flex':'none';render();};
phEl.oninput=()=>{phLink.href=phoneHref(phEl.value);render();};

/* ← تغییر ۴: در A4 با تغییر یادداشت، به صفحهٔ ۱ برگرد (تعداد صفحات ممکن است عوض شود) */
noteEl.oninput=()=>{
  if(templateMode==='a4notes')window.__a4PreviewPage=1;
  render();
};

['frame','inner','panel','goldText','darkText','canvasBg'].forEach(id=>{
  document.getElementById(id).oninput=e=>{S[id]=e.target.value;render();};
});

const blobUrls={logo:null,photo:null};

// لوگوی انتخابی هر کاربر فقط در مرورگر خودش و در IndexedDB ذخیره می‌شود.
const LOGO_DB='diyar-calendar-user-assets', LOGO_STORE='assets', LOGO_KEY='custom-logo';
function openLogoDB(){
  return new Promise((resolve,reject)=>{
    if(!('indexedDB' in window)){reject(new Error('IndexedDB unavailable'));return;}
    const req=indexedDB.open(LOGO_DB,1);
    req.onupgradeneeded=()=>{if(!req.result.objectStoreNames.contains(LOGO_STORE))req.result.createObjectStore(LOGO_STORE);};
    req.onsuccess=()=>resolve(req.result); req.onerror=()=>reject(req.error);
  });
}
async function storeCustomLogo(blob){
  const db=await openLogoDB();
  try{await new Promise((resolve,reject)=>{const tx=db.transaction(LOGO_STORE,'readwrite');tx.objectStore(LOGO_STORE).put(blob,LOGO_KEY);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});}
  finally{db.close();}
}
async function readCustomLogo(){
  const db=await openLogoDB();
  try{return await new Promise((resolve,reject)=>{const req=db.transaction(LOGO_STORE,'readonly').objectStore(LOGO_STORE).get(LOGO_KEY);req.onsuccess=()=>resolve(req.result||null);req.onerror=()=>reject(req.error);});}
  finally{db.close();}
}
async function deleteCustomLogo(){
  const db=await openLogoDB();
  try{await new Promise((resolve,reject)=>{const tx=db.transaction(LOGO_STORE,'readwrite');tx.objectStore(LOGO_STORE).delete(LOGO_KEY);tx.oncomplete=resolve;tx.onerror=()=>reject(tx.error);tx.onabort=()=>reject(tx.error);});}
  finally{db.close();}
}
async function restoreCustomLogo(){
  try{
    const blob=await readCustomLogo(); if(!blob)return;
    const url=URL.createObjectURL(blob), im=new Image();
    im.onload=()=>{logo=im;blobUrls.logo=url;const box=document.getElementById('logoPreview');if(box){box.hidden=false;const img=box.querySelector('img');if(img)img.src=url;}const st=document.getElementById('logoStatus');if(st)st.textContent='لوگوی اختصاصی شما فعال است و فقط در همین مرورگر ذخیره شده است.';try{render();}catch(e){}};
    im.onerror=()=>{URL.revokeObjectURL(url);console.warn('Saved custom logo could not be decoded');};
    im.src=url;
  }catch(err){console.warn('Could not restore custom logo:',err);}
}

(function restoreOffset(){let saved=null;try{saved=localStorage.getItem('calendar-lunar-offset');}catch(_){}if(saved!==null&&/^-?\d+$/.test(saved))offEl.value=Math.max(-2,Math.min(2,+saved));})();
function fileInput(inputId,which,previewId){
  const inp = document.getElementById(inputId);
  if (!inp) return;
  inp.onchange = e => {
    const f = e.target.files && e.target.files[0];
    if (!f) { e.target.value = ''; return; }
    const fail = m => { e.target.value = ''; (window.__say ? window.__say(m,'err',8000) : alert(m)); };
    // پسوند و MIME محدود نمی‌شوند؛ رمزگشایی به مرورگر سپرده می‌شود.
    if (f.size > 20 * 1024 * 1024) { fail('حجم تصویر بیش از ۲۰ مگابایت است.'); return; }
    if (blobUrls[which]) { try { URL.revokeObjectURL(blobUrls[which]); } catch(_) {} blobUrls[which] = null; }
    let selectedBlob = f;
    let activeUrl = URL.createObjectURL(f);
    blobUrls[which] = activeUrl;
    const im = new Image();
    let settled = false;
    let fallbackAttempted = false;
    const showImage = (url) => {
      activeUrl = url;
      blobUrls[which] = url;
      im.onload = () => {
        if (settled) return;
        settled = true;
        try {
          if (!im.naturalWidth || !im.naturalHeight) throw new Error('Invalid image dimensions');
          if (which === 'photo' && (im.naturalWidth < 400 || im.naturalHeight < 400) && window.__say) {
            window.__say('هشدار: وضوح تصویر پایین است (' + fa(im.naturalWidth) + '×' + fa(im.naturalHeight) + ').','warn',9000);
          }
          if (which === 'logo') {
            logo = im;
            const status=document.getElementById('logoStatus');
            if(status)status.textContent='لوگو بارگذاری شد؛ در حال ذخیره برای همین مرورگر…';
            storeCustomLogo(selectedBlob).then(()=>{
              if(status)status.textContent='لوگوی اختصاصی ذخیره شد و در مراجعه بعدی نیز باقی می‌ماند.';
            }).catch(err=>{
              console.warn('Custom logo persistence failed:',err);
              if(status)status.textContent='لوگو فعلاً فعال است، اما ذخیره دائمی در این مرورگر ممکن نشد.';
            });
          } else { photo = im; photoZoom = 1; photoX = 0; photoY = 0; updatePhotoUI(); }
          const box = document.getElementById(previewId);
          if (box) { box.hidden = false; const img = box.querySelector('img'); if (img) img.src = url; }
          render();
          requestAnimationFrame(() => { try { render(); } catch(err) { console.error(err); } });
          e.target.value = '';
        } catch (err) {
          console.error(err);
          try { URL.revokeObjectURL(url); } catch(_) {}
          blobUrls[which] = null;
          fail('تصویر انتخاب شد، اما پردازش آن ناموفق بود. لطفاً یک فایل تصویری معتبر انتخاب کنید.');
        }
      };
      im.onerror = async () => {
        if (settled) return;
        if (!fallbackAttempted) {
          fallbackAttempted = true;
          const name = (f.name || '').toLowerCase();
          const type = (f.type || '').toLowerCase();
          const isHeic = /\.(heic|heif)$/.test(name) || /heic|heif/.test(type);
          const isTiff = /\.(tif|tiff)$/.test(name) || /tiff?/.test(type);
          try {
            let converted = null;
            // HEIC/HEIF: تبدیل اختصاصی به JPEG
            if (isHeic) {
              if (!window.heic2any) {
                await new Promise((resolve, reject) => {
                  const script = document.createElement('script');
                  script.src = 'https://cdn.jsdelivr.net/npm/heic2any@0.0.4/dist/heic2any.min.js';
                  script.onload = resolve;
                  script.onerror = () => reject(new Error('HEIC decoder unavailable'));
                  document.head.appendChild(script);
                });
              }
              const result = await window.heic2any({ blob: f, toType: 'image/jpeg', quality: 0.92 });
              converted = Array.isArray(result) ? result[0] : result;
            } else if (isTiff) {
              // TIFF: رمزگشایی با UTIF و تبدیل به PNG
              if (!window.UTIF) {
                await new Promise((resolve, reject) => {
                  const script = document.createElement('script');
                  script.src = 'https://cdn.jsdelivr.net/npm/utif@3.1.0/UTIF.min.js';
                  script.onload = resolve;
                  script.onerror = () => reject(new Error('TIFF decoder unavailable'));
                  document.head.appendChild(script);
                });
              }
              const bytes = new Uint8Array(await f.arrayBuffer());
              const ifds = window.UTIF.decode(bytes);
              if (!ifds || !ifds.length) throw new Error('Invalid TIFF');
              window.UTIF.decodeImage(bytes, ifds[0]);
              const rgba = window.UTIF.toRGBA8(ifds[0]);
              const canvas = document.createElement('canvas');
              canvas.width = ifds[0].width;
              canvas.height = ifds[0].height;
              const ctx = canvas.getContext('2d');
              const pixels = ctx.createImageData(canvas.width, canvas.height);
              pixels.data.set(rgba);
              ctx.putImageData(pixels, 0, 0);
              converted = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
              if (!converted) throw new Error('TIFF conversion failed');
            } else if (window.createImageBitmap) {
              // تلاش دوم با decoder داخلی مرورگر؛ شکست این روش مانع تلاش FileReader نمی‌شود.
              try {
                const bitmap = await createImageBitmap(f);
                const canvas = document.createElement('canvas');
                canvas.width = bitmap.width;
                canvas.height = bitmap.height;
                const ctx = canvas.getContext('2d');
                ctx.drawImage(bitmap, 0, 0);
                bitmap.close && bitmap.close();
                converted = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
              } catch (bitmapError) {
                console.warn('createImageBitmap fallback failed:', bitmapError);
              }
            }
            // برخی WebViewهای اندروید Blob URL را درست به Image تحویل نمی‌دهند؛
            // تلاش نهایی با Data URL و FileReader برای فرمت‌های پشتیبانی‌شده توسط مرورگر.
            if (!converted) {
              const dataUrl = await new Promise((resolve, reject) => {
                const reader = new FileReader();
                reader.onload = () => resolve(reader.result);
                reader.onerror = () => reject(reader.error || new Error('FileReader failed'));
                reader.readAsDataURL(f);
              });
              const probe = new Image();
              await new Promise((resolve, reject) => {
                probe.onload = resolve;
                probe.onerror = () => reject(new Error('Data URL image decode failed'));
                probe.src = dataUrl;
              });
              const canvas = document.createElement('canvas');
              canvas.width = probe.naturalWidth;
              canvas.height = probe.naturalHeight;
              canvas.getContext('2d').drawImage(probe, 0, 0);
              converted = await new Promise(resolve => canvas.toBlob(resolve, 'image/png'));
              if (!converted) throw new Error('Data URL normalization failed');
            }
            if (converted) {
              selectedBlob = converted;
              const normalizedUrl = URL.createObjectURL(converted);
              try { URL.revokeObjectURL(activeUrl); } catch(_) {}
              settled = false;
              showImage(normalizedUrl);
              im.src = normalizedUrl;
              return;
            }
          } catch (err) {
            console.warn('Image format conversion failed:', err);
          }
        }
        if (settled) return;
        settled = true;
        try { URL.revokeObjectURL(activeUrl); } catch(_) {}
        blobUrls[which] = null;
        fail('بارگذاری لوگو/تصویر ناموفق بود. نام: ' + (f.name || 'بدون نام') + '؛ نوع: ' + (f.type || 'نامشخص') + '؛ حجم: ' + Math.round(f.size/1024) + ' کیلوبایت. فایل باید واقعاً تصویر باشد و رمزگذاری یا خرابی نداشته باشد.');
      };
      im.src = url;
    };
    showImage(activeUrl);
  };
}
fileInput('logo','logo','logoPreview');
fileInput('photo','photo','photoPreview');

const resetLogoBtn=document.getElementById('resetLogo');
if(resetLogoBtn)resetLogoBtn.addEventListener('click',async()=>{
  resetLogoBtn.disabled=true;
  try{
    await deleteCustomLogo();
    if(blobUrls.logo){try{URL.revokeObjectURL(blobUrls.logo);}catch(_){}blobUrls.logo=null;}
    logo=defaultLogo;
    const box=document.getElementById('logoPreview');if(box)box.hidden=true;
    const st=document.getElementById('logoStatus');if(st)st.textContent='لوگوی پیش‌فرض سایت فعال شد.';
    try{render();}catch(e){}
  }catch(err){
    console.warn('Could not reset custom logo:',err);
    const st=document.getElementById('logoStatus');if(st)st.textContent='بازگشت به لوگوی پیش‌فرض انجام نشد؛ دوباره تلاش کنید.';
  }finally{resetLogoBtn.disabled=false;}
});

function save(blob,name){
  const a=document.createElement('a');
  a.href=URL.createObjectURL(blob);a.download=name;
  document.body.appendChild(a);a.click();document.body.removeChild(a);
  setTimeout(()=>URL.revokeObjectURL(a.href),1500);
}
const blobOf=(type,q)=>new Promise(res=>cv.toBlob(res,type||'image/png',q));

/* دکمه‌های خروجی توسط features.js مدیریت می‌شوند؛ handler قدیمی این‌جا لازم نیست. */

(function init(){
  const tehranNow=new Intl.DateTimeFormat('en-US-u-ca-persian-nu-latn',{
    timeZone:'Asia/Tehran', year:'numeric', month:'numeric', day:'numeric'
  }).formatToParts(new Date());
  const tp=Object.fromEntries(tehranNow.filter(x=>x.type!=='literal' && x.type!=='era').map(x=>[x.type,Number(x.value)]));
  jYearEl.value=tp.year;
  jMonthEl.value=tp.month;
  refreshJalaliDays();
  jDayEl.value=tp.day;
  setGregorianISOFromJalali();
  phLink.href=phoneHref(phEl.value);
  updatePhotoUI();
  syncEventEditor();
  updateEventInfo();
  applyCanvasDimensions();
  render();
})();


/* ==== v34: بارگذاری لوگوی پیش‌فرض ==== */
(function loadDefaultLogo() {
  const dl = new Image();
  dl.onload = () => {
    defaultLogo = dl;
    if (!logo) {
      logo = dl;
      if (typeof render === 'function') { try { render(); } catch(e) {} }
    }
    restoreCustomLogo();
  };
  dl.onerror = () => console.warn('Default logo failed to load: assets/logo.png');
  dl.src = 'assets/logo.png';
})();


/* ==== v42: بارگذاری عکس بلندگو ==== */
let megaphoneImg = null;
let megaphoneReady = false;
(function loadMegaphone() {
  const m = new Image();
  m.onload = () => {
    megaphoneImg = m;
    megaphoneReady = true;
    console.log('[megaphone] loaded successfully');
    try { if (typeof render === 'function') render(); } catch(_) {}
  };
  m.onerror = () => console.warn('[megaphone] failed to load assets/megaphone.png');
  m.src = 'assets/megaphone.png';
})();
