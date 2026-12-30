'use strict';
(function(){
const side=document.querySelector('.sidebar');
const old=[...side.querySelectorAll('.section')];
const q=x=>side.querySelector(x);
const up=(x,sel)=>q(x).closest(sel);
const kids=i=>[...old[i].querySelector(':scope>.body').children];

const logo=document.createElement('div');
logo.className='subsec';
logo.innerHTML='<div class="subsec-title">لوگو</div>';
logo.append(up('#logo','label'),q('#logoPreview'),up('#resetLogo','.row2'),q('#logoStatus'));

const groups=[
  ['محتوا',[up('#jalaliDateRow','label'),q('#eventInfo'),up('#note','label'),q('#noteCounter'),q('.event-editor'),up('#noteFontFamily','.subsec')]],
  ['تصویر',[q('.photo-settings-top'),logo]],
  ['قالب',[q('.template-box')]],
  ['رنگ‌ها',kids(1)],
  ['ذکر',[up('#dhikrDay','.subsec')]],
  ['مشخصات',kids(3)],
  ['خروجی',kids(4)],
  ['بیشتر',[up('#off','label'),...kids(5)]]
];
const bar=document.createElement('div');
bar.className='tabs';bar.setAttribute('role','tablist');
const panels=[],tabs=[];
function show(i){
  panels[i].querySelectorAll('.sub-collapsed').length===1&&panels[i].querySelectorAll('.subsec').length===1&&panels[i].querySelector('.subsec>.acc-head').click();
  panels[i].querySelector('.photo-settings-top.sub-collapsed>.acc-head,.template-box.sub-collapsed>.acc-head')?.click();
  panels.forEach((p,k)=>{p.classList.toggle('on',k===i);tabs[k].setAttribute('aria-selected',String(k===i));});
}
groups.forEach(([name,items],i)=>{
  const p=document.createElement('section'),body=document.createElement('div');
  p.className='section';body.className='body';body.append(...items);p.appendChild(body);
  side.appendChild(p);panels.push(p);
  const t=document.createElement('button');
  t.type='button';t.setAttribute('role','tab');t.textContent=name;t.onclick=()=>show(i);
  bar.appendChild(t);tabs.push(t);
});
old.forEach(s=>s.remove());
side.querySelector('.acc-tools')?.remove();
side.querySelector('.title').after(bar);show(0);

// رسم روان: چند تغییر پشت‌سرهم در یک فریم فقط یک بار رسم می‌شود
const draw1=window.render;let queued=false;
window.render=function(){
  if(queued)return;queued=true;
  requestAnimationFrame(()=>{queued=false;draw1();});
};

const quick=document.querySelector('.quickbar');
function button(id,label,fn){
  const b=document.createElement('button');
  b.type='button';b.id=id;b.textContent=label;b.onclick=fn;quick.appendChild(b);return b;
}
async function shareDay(){
  const {needDate,publishText,paintScaled,renderAllPages,restoreCanvas,lockUI,say,copyToClipboard}=window.diyar;
  const i=needDate();if(!i||window.__exporting)return;
  const text=publishText(i);
  const copied=copyToClipboard(text);
  const files=[],page=window.__a4PreviewPage;
  lockUI(true);
  try{
    const multi=TEMPLATES[templateMode]?.multipage;
    const pages=multi?(await renderAllPages(i,1)).pages:[1];
    if(pages.length>10){say('بیش از ۱۰ صفحه است؛ از دکمهٔ PNG استفاده کنید.','warn',6000);return;}
    for(const p of pages){
      window.__a4PreviewPage=p;
      await paintScaled(i,1);
      const blob=await new Promise(r=>cv.toBlob(r,'image/png'));
      if(!blob)throw new Error('toBlob');
      files.push(new File([blob],'diyar-calendar-'+p+'.png',{type:'image/png'}));
    }
  }catch(e){console.error(e);say('ساخت تصویر ناموفق بود؛ دوباره تلاش کنید.','err',5000);return;}
  finally{window.__a4PreviewPage=page;restoreCanvas();lockUI(false);render();}
  const ok=await copied;
  if(!navigator.canShare||!navigator.canShare({files})){
    say('این مرورگر اشتراک تصویر ندارد؛ دکمهٔ PNG را بزنید.','warn',6000);return;
  }
  if(ok)say('متن هم کپی شد؛ اگر همراه تصویر نیامد، Paste کنید.','ok',8000);
  try{await navigator.share({files,text});}
  catch(e){if(e.name!=='AbortError')say('اشتراک انجام نشد؛ دوباره دکمه را بزنید.','err',6000);}
}
button('shareCard','اشتراک همین روز',shareDay);
button('todayCard','ساخت و ارسال کارت امروز',()=>{document.getElementById('todayBtn').click();shareDay();});
})();
