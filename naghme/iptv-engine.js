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
 function normalizeProfile(profile){
  const p=profile&&typeof profile==='object'?profile:{};
  return {id:String(p.id||''),name:String(p.name||'').trim().slice(0,100),server:String(p.server||'').trim(),username:String(p.username||''),password:String(p.password||''),output:p.output==='ts'?'ts':'m3u8',headers:normalizeHeaders(p.headers||{})};
 }
 return Object.freeze({normalizeHeaders,parseHeaderOption,headersForWeb,buildXtreamEndpoints,normalizeProfile});
});
