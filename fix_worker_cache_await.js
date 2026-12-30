const fs = require('fs');
const { execSync } = require('child_process');
const file = 'telewebion-worker/index.js';
let content = fs.readFileSync(file, 'utf8');

if (content.includes('NAGHME_WORKER_CACHE_AWAIT_V3')) {
    console.log('ℹ️ از قبل اعمال شده');
    process.exit(0);
}

// 1. Update the cache read block to add X-Cache-Status: HIT
const oldCacheRead = `    const cachedSeg = await cache.match(cacheKey);
    if (cachedSeg) return cachedSeg;`;

const newCacheRead = `    const cachedSeg = await cache.match(cacheKey);
    if (cachedSeg) {
      const h = new Headers(cachedSeg.headers);
      h.set("X-Cache-Status", "HIT"); // NAGHME_WORKER_CACHE_AWAIT_V3
      h.set("Access-Control-Allow-Origin", "*");
      return new Response(cachedSeg.body, { status: cachedSeg.status, headers: h });
    }`;

if (content.includes(oldCacheRead)) {
    content = content.replace(oldCacheRead, newCacheRead);
    console.log('✅ Cache hit adds X-Cache-Status header');
} else {
    console.log('❌ cache read pattern not found');
    process.exit(1);
}

// 2. Add MISS header in the no-cache-fallback case (after range check, before fetch)
// Find the fetch line in proxySegment
const oldFetchLine = `    upstream = IRANSEDA_HOST.test(target.hostname)
      ? await iranSedaTcpFetch(target, segmentHeaders)
      : await fetch(target, { headers: segmentHeaders, redirect: "follow" });`;

if (!content.includes(oldFetchLine)) {
    console.log('❌ fetch line not found');
    process.exit(1);
}
console.log('✅ fetch line found');

// 3. Replace ctx.waitUntil(cache.put(...)) with await cache.put
const oldPut = 'if (!request.headers.get("range") && ctx && ctx.waitUntil) ctx.waitUntil(cache.put(cacheKey, response.clone()));';
const newPut = `if (!request.headers.get("range")) {
    try {
      await cache.put(cacheKey, response.clone());
    } catch (e) {
      console.error("cache.put failed:", e && e.message || e);
    }
  }`;

if (content.includes(oldPut)) {
    content = content.replace(oldPut, newPut);
    console.log('✅ cache.put changed from ctx.waitUntil to await');
} else {
    console.log('❌ cache.put line not found');
    process.exit(1);
}

// 4. Add X-Cache-Status: MISS header to the response (before returning)
const oldReturn = `  const response = new Response(upstream.body, { status: upstream.status, headers });
  if (!request.headers.get("range")) {`;

const newReturn = `  headers.set("X-Cache-Status", "MISS"); // NAGHME_WORKER_CACHE_AWAIT_V3
  const response = new Response(upstream.body, { status: upstream.status, headers });
  if (!request.headers.get("range")) {`;

if (content.includes(oldReturn)) {
    content = content.replace(oldReturn, newReturn);
    console.log('✅ X-Cache-Status: MISS header added');
} else {
    console.log('❌ return pattern not found');
    process.exit(1);
}

// 5. Playlist cache — also use await
const oldTelePut = 'if (ctx && ctx.waitUntil) ctx.waitUntil(teleCache.put(teleCacheKey, teleResp.clone()));';
const newTelePut = `if (ctx && ctx.waitUntil) {
          try {
            await teleCache.put(teleCacheKey, teleResp.clone());
          } catch (e) {
            console.error("teleCache.put failed:", e && e.message || e);
          }
        }`;

if (content.includes(oldTelePut)) {
    content = content.replace(oldTelePut, newTelePut);
    console.log('✅ /telewebion cache.put changed to await');
} else {
    console.log('⚠️ /telewebion cache.put not found (may not exist)');
}

// 6. Test syntax
const tmpFile = './_worker-await-test.js';
fs.writeFileSync(tmpFile, content, 'utf8');
try {
    execSync('node --check ' + tmpFile, { stdio: 'pipe' });
    console.log('✅ syntax OK');
    fs.unlinkSync(tmpFile);
} catch (e) {
    console.log('❌ syntax error');
    console.log(e.stderr ? e.stderr.toString() : e.message);
    fs.unlinkSync(tmpFile);
    process.exit(1);
}

fs.writeFileSync(file, content, 'utf8');
console.log('✅ Worker saved');
console.log('');
console.log('📌 تغییرات:');
console.log('   1. cache.put با await (نه ctx.waitUntil)');
console.log('   2. X-Cache-Status: HIT/MISS در response');
console.log('   3. خطاهای cache.put لاگ می‌شوند');
