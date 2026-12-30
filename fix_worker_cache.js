const fs = require('fs');
const { execSync } = require('child_process');
const file = 'telewebion-worker/index.js';
let content = fs.readFileSync(file, 'utf8');

// ===== Check #1: Segment fetch =====
const oldSegment = `      : await fetch(target, { headers: segmentHeaders, redirect: "follow" });
    } catch (error) {`;
if (!content.includes(oldSegment)) {
  console.log('❌ segment fetch pattern پیدا نشد');
  process.exit(1);
}

const newSegment = `      : await fetch(target, { 
          headers: segmentHeaders, 
          redirect: "follow",
          // NAGHME_WORKER_CACHE_V1: cache immutable segments (URLs contain timestamps)
          cf: { cacheTtl: 300, cacheEverything: true }
        });
    } catch (error) {`;

content = content.replace(oldSegment, newSegment);
console.log('✅ Segment fetch با cf.cacheTtl:300 اضافه شد');

// ===== Check #2: Radio playlist cache =====
const oldCacheRead = 'const cached = isRadio ? null : await cache.match(cacheKey);';
if (!content.includes(oldCacheRead)) {
  console.log('❌ cache read pattern پیدا نشد');
  process.exit(1);
}
content = content.replace(oldCacheRead, 'const cached = await cache.match(cacheKey); // NAGHME_WORKER_CACHE_V1: also cache radio playlists');
console.log('✅ Radio playlist cache read فعال شد');

const oldCacheWrite = 'if (!isRadio) ctx.waitUntil(cache.put(cacheKey, response.clone()));';
if (!content.includes(oldCacheWrite)) {
  console.log('❌ cache write pattern پیدا نشد');
  process.exit(1);
}
content = content.replace(oldCacheWrite, 'ctx.waitUntil(cache.put(cacheKey, response.clone())); // NAGHME_WORKER_CACHE_V1: also cache radio');
console.log('✅ Radio playlist cache write فعال شد');

// ===== Check #3: Radio cache TTL =====
const oldTTL = 'const cached = await cache.match(cacheKey); // NAGHME_WORKER_CACHE_V1: also cache radio playlists';
// no change needed

// Test syntax
const tmpFile = './_worker-test.js';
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
console.log('✅ Worker updated');
console.log('');
console.log('⚠️ Note: Cache TTL for radio playlist uses EDGE_CACHE_SECONDS = 8s');
console.log('   (line 81: const EDGE_CACHE_SECONDS = 8;)');
console.log('   If still too aggressive, we can increase to 10-15s later');
