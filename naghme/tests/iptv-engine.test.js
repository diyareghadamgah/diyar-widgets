const assert=require('assert');
const engine=require('../iptv-engine.js');
const headers=engine.normalizeHeaders({
 'User-Agent':'Naghme/2.4','Referer':'https://provider.test/','Origin':'https://provider.test',
 Authorization:'Bearer abc',Cookie:'session=xyz',Host:'bad.test','Content-Length':'9',
 'X-Bad':'one\r\ntwo','X-Long':'x'.repeat(5000)
});
assert.strictEqual(headers['User-Agent'],'Naghme/2.4');
assert.strictEqual(headers.Referer,'https://provider.test/');
assert.strictEqual(headers.Origin,'https://provider.test');
assert.strictEqual(headers.Authorization,'Bearer abc');
assert.strictEqual(headers.Cookie,'session=xyz');
assert(!('Host' in headers));assert(!('Content-Length' in headers));assert(!('X-Bad' in headers));assert(!('X-Long' in headers));
assert.deepStrictEqual(engine.parseHeaderOption('Authorization: Bearer token'),{Authorization:'Bearer token'});
assert.deepStrictEqual(engine.parseHeaderOption('X-Provider=abc'),{'X-Provider':'abc'});
assert.deepStrictEqual(engine.parseHeaderOption('not-a-header'),{});
const browser=engine.headersForWeb(headers);
assert(!('Referer' in browser));assert(!('Origin' in browser));assert(!('User-Agent' in browser));
assert.strictEqual(browser.Authorization,'Bearer abc');assert.strictEqual(browser.Cookie,undefined);
const xtream=engine.buildXtreamEndpoints('https://tv.example:8443/live/','user name','p@ss','m3u8');
const playlist=new URL(xtream.playlistUrl),api=new URL(xtream.apiUrl),epg=new URL(xtream.epgUrl);
assert.strictEqual(playlist.pathname,'/live/get.php');
assert.strictEqual(playlist.searchParams.get('username'),'user name');
assert.strictEqual(playlist.searchParams.get('password'),'p@ss');
assert.strictEqual(playlist.searchParams.get('type'),'m3u_plus');
assert.strictEqual(playlist.searchParams.get('output'),'m3u8');
assert.strictEqual(api.pathname,'/live/player_api.php');
assert.strictEqual(epg.pathname,'/live/xmltv.php');
assert.throws(()=>engine.buildXtreamEndpoints('file:///etc/passwd','u','p'));
const profile=engine.normalizeProfile({name:'Test',server:'https://tv.example',username:'u',password:'p',output:'ts',headers:{'X-Test':'ok',Host:'bad'}});
assert.strictEqual(profile.output,'ts');assert.deepStrictEqual(profile.headers,{'X-Test':'ok'});
console.log('PASS IPTV engine: header safety, web restrictions, Xtream endpoints and profile normalization');

const xmltv=engine.parseXmltv('<?xml version="1.0"?><tv><channel id="IR.one"><display-name>شبکه یک</display-name></channel><programme start="20261205183000 +0330" stop="20261205190000 +0330" channel="IR.one"><title>خبر &amp; گزارش</title><desc>توضیح برنامه</desc></programme></tv>');
assert.strictEqual(xmltv.channels[0].id,'IR.one');
assert.strictEqual(xmltv.channels[0].name,'شبکه یک');
assert.strictEqual(xmltv.programmes[0].title,'خبر & گزارش');
assert.strictEqual(xmltv.programmes[0].description,'توضیح برنامه');
assert.strictEqual(xmltv.programmes[0].start,Date.UTC(2026,11,5,15,0,0));
assert.strictEqual(engine.parseXmltvDate('20261205183000 +0330'),Date.UTC(2026,11,5,15,0,0));
assert.throws(()=>engine.parseXmltv('not xmltv'));
console.log('PASS IPTV EPG: XMLTV parsing, entity decoding and explicit timezone offsets');
