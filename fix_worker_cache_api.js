const fs = require('fs');
const { execSync } = require('child_process');
const file = 'telewebion-worker/index.js';
let content = fs.readFileSync(file, 'utf8');

if (content.includes('NAGHME_WORKER_CACHE_API_V1')) {
    console.log('ℹ️ از قبل اعمال شده');
    process.exit(0);
}

let changes = 0;

// 1. proxySegment: add ctx param
if (content.includes('async function proxySegment(request, url) {')) {
    content = content.replace(
        'async function proxySegment(request, url) {',
        'async function proxySegment(request, url, ctx) {'
    );
    console.log('✅ 1. proxySegment signature');
    changes++;
} else {
    console.log('❌ 1. proxySegment signature not found');
}

// 2. Insert Cache API read in proxySegment (after method check block)
const segMethodBlock = `if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS_HEADERS });
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("method not allowed\\n", { status: 405 });
    }`;

const segMethodBlockNew = `if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS_HEADERS });
    if (request.method !== "GET" && request.method !== "HEAD") {
      return new Response("method not allowed\\n", { status: 405 });
    }
    // NAGHME_WORKER_CACHE_API_V1: cache segments via Cache API (cf.cacheTtl doesn't work out-of-zone)
    const cache = caches.default;
    const cacheKey = new Request(target.href, { method: "GET" });
    const cachedSeg = await cache.match(cacheKey);
    if (cachedSeg) {
      const ch = new Headers(cachedSeg.headers);
      for (const [k, v] of Object.entries(CORS_HEADERS)) ch.set(k, v);
      return new Response(cachedSeg.body, { status: cachedSeg.status, headers: ch });
    }`;

if (content.includes(segMethodBlock)) {
    content = content.replace(segMethodBlock, segMethodBlockNew);
    console.log('✅ 2. Cache API read added to proxySegment');
    changes++;
} else {
    console.log('❌ 2. method block pattern not found');
}

// 3. Remove cf.cacheTtl from segment fetch
const segFetchPattern = /:\s*await fetch\(target,\s*\{[\s\S]*?redirect:\s*["']follow["'],[\s\S]*?cf:\s*\{\s*cacheTtl:\s*300,\s*cacheEverything:\s*true\s*\}[\s\S]*?\}\);/;
if (segFetchPattern.test(content)) {
    content = content.replace(segFetchPattern, ': await fetch(target, { headers: segmentHeaders, redirect: "follow" });');
    console.log('✅ 3. cf.cacheTtl removed from segment fetch');
    changes++;
} else {
    console.log('⚠️ 3. cf.cacheTtl segment fetch not found');
}

// 4. Change final return in proxySegment
const oldReturn = `  const headers = new Headers(CORS_HEADERS);
  for (const name of ["content-type", "content-length", "accept-ranges", "content-range", "cache-control"]) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  return new Response(upstream.body, { status: upstream.status, headers });
}`;

const newReturn = `  const headers = new Headers(CORS_HEADERS);
  for (const name of ["content-type", "content-length", "accept-ranges", "content-range"]) {
    const value = upstream.headers.get(name);
    if (value) headers.set(name, value);
  }
  headers.set("Cache-Control", "public, max-age=300");
  const response = new Response(upstream.body, { status: upstream.status, headers });
  if (ctx && ctx.waitUntil) ctx.waitUntil(cache.put(cacheKey, response.clone()));
  return response;
}`;

if (content.includes(oldReturn)) {
    content = content.replace(oldReturn, newReturn);
    console.log('✅ 4. cache.put added to segment return');
    changes++;
} else {
    console.log('❌ 4. segment return pattern not found');
}

// 5. Update call site for /segment
if (content.includes('if (url.pathname === "/segment") return proxySegment(request, url);')) {
    content = content.replace(
        'if (url.pathname === "/segment") return proxySegment(request, url);',
        'if (url.pathname === "/segment") return proxySegment(request, url, ctx);'
    );
    console.log('✅ 5. /segment call site updated');
    changes++;
} else {
    console.log('❌ 5. /segment call site not found');
}

// 6. /telewebion playlist cache
const teleBlock = `if (url.pathname === "/telewebion") {
      if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS_HEADERS });
      if (request.method !== "GET" && request.method !== "HEAD") return new Response("method not allowed\\n", { status: 405, headers: CORS_HEADERS });
      let target;`;

const teleBlockNew = `if (url.pathname === "/telewebion") {
      if (request.method === "OPTIONS") return new Response(null, { status: 204, headers: CORS_HEADERS });
      if (request.method !== "GET" && request.method !== "HEAD") return new Response("method not allowed\\n", { status: 405, headers: CORS_HEADERS });
      // NAGHME_WORKER_CACHE_API_V1: cache Telewebion playlist via Cache API
      const teleCache = caches.default;
      const teleCacheKey = new Request(url.href, { method: "GET" });
      const teleCached = await teleCache.match(teleCacheKey);
      if (teleCached) return teleCached;
      let target;`;

if (content.includes(teleBlock)) {
    content = content.replace(teleBlock, teleBlockNew);
    console.log('✅ 6. /telewebion cache check added');
    changes++;
} else {
    console.log('❌ 6. /telewebion start pattern not found');
}

// 7. /telewebion response cache-control + cache.put
const teleReturn = `return new Response(request.method === "HEAD" ? null : playlist, {
          status: 200,
          headers: { ...CORS_HEADERS, "Content-Type": "application/vnd.apple.mpegurl", "Cache-Control": "no-store" },
        });`;

const teleReturnNew = `const teleResp = new Response(request.method === "HEAD" ? null : playlist, {
          status: 200,
          headers: { ...CORS_HEADERS, "Content-Type": "application/vnd.apple.mpegurl", "Cache-Control": \`public, max-age=\${EDGE_CACHE_SECONDS}\` },
        });
        if (ctx && ctx.waitUntil) ctx.waitUntil(teleCache.put(teleCacheKey, teleResp.clone()));
        return teleResp;`;

if (content.includes(teleReturn)) {
    content = content.replace(teleReturn, teleReturnNew);
    console.log('✅ 7. /telewebion cache.put + cache-control fixed');
    changes++;
} else {
    console.log('❌ 7. /telewebion return pattern not found');
}

console.log(`\n📊 Changes: ${changes}/7`);

// Syntax test
const tmpFile = './_worker-cachetest.js';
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

if (changes < 7) {
    console.log(`⚠️ فقط ${changes} از 7 تغییر اعمال شد. بررسی کن.`);
}

fs.writeFileSync(file, content, 'utf8');
console.log('✅ Worker saved');
