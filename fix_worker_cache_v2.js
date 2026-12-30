const fs = require('fs');
const { execSync } = require('child_process');
const file = 'telewebion-worker/index.js';
let content = fs.readFileSync(file, 'utf8');

if (content.includes('NAGHME_WORKER_CACHE_V1')) {
  console.log('ℹ️ از قبل اعمال شده');
  process.exit(0);
}

// ===== Check #1: Segment fetch — flexible regex =====
// Find: `: await fetch(target, { headers: segmentHeaders, redirect: "follow" });`
const segRegex = /(:\s*await fetch\(target,\s*\{\s*headers:\s*segmentHeaders,\s*redirect:\s*["']follow["']\s*\}\);)/;

if (!segRegex.test(content)) {
  console.log('❌ segment fetch regex پیدا نشد');
  console.log('');
  console.log('لطفاً این خط را اجرا کن و خروجی را بفرست:');
  console.log('grep -n "segmentHeaders" telewebion-worker/index.js | head -5');
  process.exit(1);
}

content = content.replace(
  segRegex,
  `: await fetch(target, {
          headers: segmentHeaders,
          redirect: "follow",
          // NAGHME_WORKER_CACHE_V1: cache immutable segments (URLs contain timestamps)
          cf: { cacheTtl: 300, cacheEverything: true }
        });`
);
console.log('✅ Segment fetch با cf.cacheTtl:300 اضافه شد');

// ===== Check #2: Radio playlist cache read =====
const oldCacheRead = 'const cached = isRadio ? null : await cache.match(cacheKey);';
if (!content.includes(oldCacheRead)) {
  console.log('❌ cache read pattern پیدا نشد');
  process.exit(1);
}
content = content.replace(
  oldCacheRead,
  'const cached = await cache.match(cacheKey); // NAGHME_WORKER_CACHE_V1: also cache radio playlists'
);
console.log('✅ Radio playlist cache read فعال شد');

// ===== Check #3: Radio playlist cache write =====
const oldCacheWrite = 'if (!isRadio) ctx.waitUntil(cache.put(cacheKey, response.clone()));';
if (!content.includes(oldCacheWrite)) {
  console.log('❌ cache write pattern پیدا نشد');
  process.exit(1);
}
content = content.replace(
  oldCacheWrite,
  'ctx.waitUntil(cache.put(cacheKey, response.clone())); // NAGHME_WORKER_CACHE_V1: also cache radio'
);
console.log('✅ Radio playlist cache write فعال شد');

// ===== Test syntax =====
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
console.log('📊 نتایج مورد انتظار (بعد از دیپلوی):');
console.log('   Playlist TTFB: 2.17s → ~0.1s (از 8s cache)');
console.log('   Segment TTFB:  1.79s → ~0.05s (از 5min cache)');
console.log('   رادیو ایران باید بدون قطع پخش شود');
