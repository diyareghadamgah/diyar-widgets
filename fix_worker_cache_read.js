const fs = require('fs');
const { execSync } = require('child_process');
const file = 'telewebion-worker/index.js';
let content = fs.readFileSync(file, 'utf8');

if (content.includes('NAGHME_WORKER_CACHE_API_V2')) {
    console.log('ℹ️ از قبل اعمال شده');
    process.exit(0);
}

// Find the range declaration in proxySegment
const anchor = 'const range = request.headers.get("range");';
const anchorIdx = content.indexOf(anchor);
if (anchorIdx === -1) {
    console.log('❌ range anchor not found');
    process.exit(1);
}

// Check if cache already declared in this function
const beforeRange = content.substring(0, anchorIdx);
const lastProxy = beforeRange.lastIndexOf('async function proxySegment');
const cacheAlready = beforeRange.indexOf('const cache = caches.default') > lastProxy;

if (cacheAlready) {
    console.log('✅ cache already declared in proxySegment');
} else {
    // Insert cache read BEFORE range (which is BEFORE fetch)
    const cacheBlock = `// NAGHME_WORKER_CACHE_API_V2: cache read (skip if Range header present)
  const cache = caches.default;
  const cacheKey = new Request(target.href, { method: "GET" });
  if (!request.headers.get("range")) {
    const cachedSeg = await cache.match(cacheKey);
    if (cachedSeg) return cachedSeg;
  }
  `;
    content = content.slice(0, anchorIdx) + cacheBlock + content.slice(anchorIdx);
    console.log('✅ cache declaration + read added to proxySegment');
}

// Fix cache.put to skip Range
const oldPut = 'if (ctx && ctx.waitUntil) ctx.waitUntil(cache.put(cacheKey, response.clone()));';
const newPut = 'if (!request.headers.get("range") && ctx && ctx.waitUntil) ctx.waitUntil(cache.put(cacheKey, response.clone()));';
if (content.includes(oldPut)) {
    content = content.replace(oldPut, newPut);
    console.log('✅ cache.put updated to skip Range requests');
}

// Syntax check
const tmpFile = './_worker-v2-test.js';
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
console.log('✅ Worker saved with cache read + Range protection');
