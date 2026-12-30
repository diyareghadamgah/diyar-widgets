const fs = require('fs');
const { execSync } = require('child_process');
const file = 'telewebion-worker/index.js';
let content = fs.readFileSync(file, 'utf8');

if (content.includes('NAGHME_WORKER_PLAYLIST_TTL')) {
  console.log('ℹ️ از قبل اعمال شده');
  process.exit(0);
}

const oldTTL = '"Cache-Control": `public, max-age=${isRadio ? 1 : EDGE_CACHE_SECONDS}`';
const newTTL = '"Cache-Control": `public, max-age=${EDGE_CACHE_SECONDS}` /* NAGHME_WORKER_PLAYLIST_TTL: also 8s for radio */';

if (!content.includes(oldTTL)) {
  console.log('❌ TTL pattern پیدا نشد');
  console.log('grep -n "Cache-Control.*max-age" telewebion-worker/index.js | head -5');
  process.exit(1);
}

content = content.replace(oldTTL, newTTL);
console.log('✅ Playlist max-age برای رادیو: 1s → 8s');

// Add version header for verification
const headerAnchor = '"Access-Control-Allow-Origin": "*",';
const headerAdd = headerAnchor + '\n          "X-Naghme-Worker-Version": "v3.3.31-cache-fix",';

// Only add if not already
if (!content.includes('X-Naghme-Worker-Version')) {
  // Add to the main response block (not error responses)
  content = content.replace(
    '"Content-Type": "application/vnd.apple.mpegurl",\n          "Cache-Control": `public, max-age=${EDGE_CACHE_SECONDS}` /* NAGHME_WORKER_PLAYLIST_TTL: also 8s for radio */,',
    '"Content-Type": "application/vnd.apple.mpegurl",\n          "Cache-Control": `public, max-age=${EDGE_CACHE_SECONDS}`, "X-Naghme-Worker-Version": "v3.3.31-cache-fix",'
  );
  console.log('✅ نسخه Worker به هدر اضافه شد (برای تأیید دیپلوی)');
}

// Test syntax
const tmpFile = './_worker-ttl-test.js';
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
