const fs = require('fs');
const radioFile = 'naghme/radio.js';
let content = fs.readFileSync(radioFile, 'utf8');

if (content.includes('// NAGHME_TELEWEBION_MAP')) {
  console.log('ℹ️ از قبل اعمال شده');
  process.exit(0);
}

// URL map با Telewebion URLs — کلید = id در آرایه IRIB
const urlMap = {
  'radio-iran': 'https://ncdn.telewebion.ir/radioiran/live/playlist.m3u8',
  'radio-javan': 'https://ncdn.telewebion.ir/radiojavan/live/playlist.m3u8',
  'radio-payam': 'https://ncdn.telewebion.ir/radiopayam/live/playlist.m3u8',
  'radio-tehran': 'https://ncdn.telewebion.ir/radiotehran/live/playlist.m3u8',
  'radio-varzesh': 'https://ncdn.telewebion.ir/radiovarzesh/live/playlist.m3u8',
  'radio-avaa': 'https://ncdn.telewebion.ir/radioava/live/playlist.m3u8',
  'radio-quran': 'https://ncdn.telewebion.ir/radioquran/live/playlist.m3u8',
  'radio-farhang': 'https://ncdn.telewebion.ir/radiofarhang/live/playlist.m3u8',
  'radio-salamat': 'https://ncdn.telewebion.ir/radiosalamat/live/playlist.m3u8',
  'radio-eghtesad': 'https://ncdn.telewebion.ir/radioeghtesad/live/playlist.m3u8',
  'radio-maaref': 'https://ncdn.telewebion.ir/radiomaaref/live/playlist.m3u8',
  'radio-goftogoo': 'https://ncdn.telewebion.ir/radiogoftogo/live/playlist.m3u8',
  'radio-namayesh': 'https://ncdn.telewebion.ir/radionamayesh/live/playlist.m3u8',
  'radio-saba': 'https://ncdn.telewebion.ir/radiosaba/live/playlist.m3u8',
  'radio-ziarat': 'https://ncdn.telewebion.ir/radioziarat/live/playlist.m3u8',
  'radio-tartil': 'https://ncdn.telewebion.ir/radiotartil/live/playlist.m3u8'
};

// پیدا کردن آرایه IRIB
const iribIdx = content.indexOf('const IRIB=[');
if (iribIdx === -1) {
  console.log('❌ آرایه IRIB پیدا نشد');
  process.exit(1);
}

// پیدا کردن انتهای آرایه IRIB با شمارش براکت
let depth = 0, i = iribIdx + 'const IRIB='.length;
while (i < content.length) {
  const ch = content[i];
  if (ch === '[') depth++;
  else if (ch === ']') { depth--; if (depth === 0) break; }
  i++;
}

const oldIribArray = content.substring(iribIdx, i + 1);

// آرایه جدید IRIB با استفاده از URL map
const mapStr = JSON.stringify(urlMap, null, 2);
const newIrib = `// NAGHME_TELEWEBION_MAP: Use Telewebion CDN URLs (works in European VPN)
const __IRIB_URL_MAP=${mapStr};
const IRIB=[['radio-iran','رادیو ایران','radio-iran'],['radio-javan','رادیو جوان','radio-javan'],['radio-payam','رادیو پیام','radio-payam'],['radio-tehran','رادیو تهران','radio-tehran'],['radio-varzesh','رادیو ورزش','radio-varzesh'],['radio-avaa','رادیو آوا','radio-avaa'],['radio-quran','رادیو قرآن','radio-quran'],['radio-farhang','رادیو فرهنگ','radio-farhang'],['radio-salamat','رادیو سلامت','radio-salamat'],['radio-eghtesad','رادیو اقتصاد','radio-eghtesad'],['radio-maaref','رادیو معارف','radio-maaref'],['radio-goftogoo','رادیو گفت‌وگو','radio-goftogoo'],['radio-namayesh','رادیو نمایش','radio-namayesh'],['radio-saba','رادیو صبا','radio-saba'],['radio-ziarat','رادیو زیارت','radio-ziarat'],['radio-telavat','رادیو تلاوت','radio-telavat'],['radio-tartil','رادیو ترتیل','radio-tartil'],['radio-monasebati','رادیو مناسبتی','radio-monasebati']].map(([id,name,slug])=>({
  stationuuid:'irib-'+id,
  name,
  country:'ایران',
  countrycode:'IR',
  language:'Persian',
  tags:'صدا و سیما IRIB رادیو ایران فارسی',
  url:__IRIB_URL_MAP[id]||('http://s1.cdn1.iranseda.ir:1935/liveedge/'+slug+'/playlist.m3u8'),
  url_resolved:__IRIB_URL_MAP[id]||('http://s1.cdn1.iranseda.ir:1935/liveedge/'+slug+'/playlist.m3u8'),
  codec:'HLS',
  bitrate:0,
  votes:999999,
  irib:true
}));`;

content = content.slice(0, iribIdx) + newIrib + content.slice(i + 1);
fs.writeFileSync(radioFile, content, 'utf8');
console.log('✅ radio.js آپدیت شد با', Object.keys(urlMap).length, 'URL Telewebion');

// bump SW
const swFile = 'naghme/sw.js';
let sw = fs.readFileSync(swFile, 'utf8');
sw = sw.replace(/naghme-v[0-9.]+[a-zA-Z0-9-]*/, 'naghme-v3.3.26-telewebion-urls');
fs.writeFileSync(swFile, sw, 'utf8');
console.log('✅ SW → v3.3.26-telewebion-urls');
