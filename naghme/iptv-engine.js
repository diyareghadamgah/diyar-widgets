/* Naghme IPTV Engine — header normalization and Xtream endpoint helpers.
 * Isolated from radio/player lifecycle so IPTV upgrades do not affect radio.
 */
(function(root,factory){
 'use strict';
 const api=factory();
 if(typeof module==='object'&&module.exports)module.exports=api;
 if(root)root.NaghmeIPTVEngine=api;
})(typeof globalThis!=='undefined'?globalThis:this,function(){
 'use strict';
 const TOKEN=/^[!#$%&'*+.^_\`|~0-9A-Za-z-]{1,80}$/;
 const BLOCKED=new Set(['host','content-length','connection','transfer-encoding','upgrade']);
 const WEB_BLOCKED=new Set(['accept-charset','accept-encoding','access-control-request-headers','access-control-request-method','connection','content-length','cookie','cookie2','date','dnt','expect','host','keep-alive','origin','referer','te','trailer','transfer-encoding','upgrade','user-agent','via']);
 function normalizeHeaders(input){
  const out={},seen=new Set();
  if(!input||typeof input!=='object')return out;
  const entries=Array.isArray(input)?input.map(x=>[x&&x.name,x&&x.value]):Object.entries(input);
  for(const pair of entries){
   const name=String(pair[0]||'').trim(),value=String(pair[1]??'').trim(),lower=name.toLowerCase();
   if(!TOKEN.test(name)||BLOCKED.has(lower)||!value||value.length>4096||/[\r\n]/.test(value)||seen.has(lower))continue;
   if(Object.keys(out).length>=20)break;
   seen.add(lower);out[name]=value;
  }
  return out;
 }
 function parseHeaderOption(raw){
  const value=String(raw||'').trim();if(!value)return {};
  const split=value.indexOf(':')>=0?value.indexOf(':'):value.indexOf('=');
  if(split<=0)return {};
  return normalizeHeaders({[value.slice(0,split).trim()]:value.slice(split+1).trim()});
 }
 function headersForWeb(input){
  const all=normalizeHeaders(input),out={};
  for(const [name,value] of Object.entries(all)){
   const lower=name.toLowerCase();
   if(WEB_BLOCKED.has(lower)||lower.startsWith('proxy-')||lower.startsWith('sec-'))continue;
   out[name]=value;
  }
  return out;
 }
 function buildXtreamEndpoints(server,username,password,output){
  let base;
  try{base=new URL(String(server||'').trim())}catch(_){throw new Error('آدرس سرور Xtream معتبر نیست')}
  if(!/^https?:$/.test(base.protocol)||base.username||base.password)throw new Error('سرور Xtream باید یک آدرس HTTP یا HTTPS معتبر باشد');
  base.hash='';base.search='';base.pathname=base.pathname.replace(/\/+$/,'')+'/';
  const params=new URLSearchParams({username:String(username||''),password:String(password||'')});
  const api=new URL('player_api.php',base);api.search=params.toString();
  const playlist=new URL('get.php',base);
  const playlistParams=new URLSearchParams({username:String(username||''),password:String(password||''),type:'m3u_plus',output:output==='ts'?'ts':'m3u8'});
  playlist.search=playlistParams.toString();
  const epg=new URL('xmltv.php',base);epg.search=params.toString();
  return {apiUrl:api.href,playlistUrl:playlist.href,epgUrl:epg.href};
 }

 function decodeXml(value){
  return String(value||'').replace(/&(#x[0-9a-f]+|#\\d+|amp|lt|gt|quot|apos);/gi,(all,entity)=>{
   const e=entity.toLowerCase();if(e==='amp')return '&';if(e==='lt')return '<';if(e==='gt')return '>';if(e==='quot')return '"';if(e==='apos')return "'";
   const n=e[1]==='x'?parseInt(e.slice(2),16):parseInt(e.slice(1),10);return Number.isFinite(n)&&n>=0&&n<=0x10ffff?String.fromCodePoint(n):all;
  });
 }
 function parseXmltvDate(value){
  const m=String(value||'').trim().match(/^(\\d{4})(\\d{2})(\\d{2})(\\d{2})(\\d{2})(\\d{2})(?:\\s*([+-])(\\d{2}):?(\\d{2}))?/);
  if(!m)return NaN;
  const utc=Date.UTC(+m[1],+m[2]-1,+m[3],+m[4],+m[5],+m[6]);
  if(!m[7])return utc;
  const offset=(+m[8]*60+(+m[9]))*(m[7]==='+'?1:-1);
  return utc-offset*60000;
 }
 function parseXmltv(xml,options){
  const source=String(xml||'').replace(/^\\uFEFF/,'').trim();
  if(!source||!/<tv(?:\\s|>)/i.test(source))throw new Error('فایل XMLTV معتبر نیست');
  const limit=Math.max(1,Math.min(100000,Number(options&&options.maxProgrammes)||30000));
  const channels=[];
  for(const m of source.matchAll(/<channel\\b([^>]*)>([\\s\\S]*?)<\\/channel\\s*>/gi)){
   const id=(m[1].match(/\\bid\\s*=\\s*["']([^"']+)["']/i)||[])[1];if(!id)continue;
   const names=[...m[2].matchAll(/<display-name\\b[^>]*>([\\s\\S]*?)<\\/display-name\\s*>/gi)].map(x=>decodeXml(x[1].replace(/<[^>]+>/g,'').trim())).filter(Boolean);
   channels.push({id,name:names[0]||id,names});
  }
  const programmes=[];
  for(const m of source.matchAll(/<programme\\b([^>]*)>([\\s\\S]*?)<\\/programme\\s*>/gi)){
   if(programmes.length>=limit)break;
   const attr=k=>((m[1].match(new RegExp('\\\\b'+k+'\\\\s*=\\\\s*["\\']([^"\\']+)["\\']','i')))||[])[1]||'';
   const channel=attr('channel'),start=parseXmltvDate(attr('start')),stop=parseXmltvDate(attr('stop'));
   if(!channel||!Number.isFinite(start)||!Number.isFinite(stop)||stop<=start)continue;
   const body=m[2],field=k=>{const x=(body.match(new RegExp('<'+k+'\\\\b[^>]*>([\\\\s\\\\S]*?)<\\\\/'+k+'\\\\s*>','i'))||[])[1];return x?decodeXml(x.replace(/<[^>]+>/g,'').trim()):''};
   programmes.push({channel,start,stop,title:field('title'),subtitle:field('sub-title'),description:field('desc')});
  }
  return {channels,programmes};
 }
 function normalizeProfile(profile){
  const p=profile&&typeof profile==='object'?profile:{};
  return {id:String(p.id||''),name:String(p.name||'').trim().slice(0,100),server:String(p.server||'').trim(),username:String(p.username||''),password:String(p.password||''),output:p.output==='ts'?'ts':'m3u8',headers:normalizeHeaders(p.headers||{})};
 }
 return Object.freeze({normalizeHeaders,parseHeaderOption,headersForWeb,buildXtreamEndpoints,normalizeProfile,parseXmltv,parseXmltvDate});
});
