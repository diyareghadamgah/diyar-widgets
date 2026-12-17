const fs = require('fs');
const file = 'naghme/app.js';
let content = fs.readFileSync(file, 'utf8');

if (content.includes('// NAGHME SETTINGS DEBUG')) {
    console.log('Debug already added');
    process.exit(0);
}

const debugCode = `

// NAGHME SETTINGS DEBUG
(function(){
    function addBox() {
        if (document.getElementById('naghme-debug-box')) return;
        var box = document.createElement('div');
        box.id = 'naghme-debug-box';
        box.style.cssText = 'position:fixed;top:0;left:0;right:0;background:rgba(0,0,0,0.95);color:#0f0;padding:10px;font-family:monospace;font-size:11px;z-index:999999;max-height:45vh;overflow:auto;direction:ltr;line-height:1.5;';
        box.innerHTML = '<div style="display:flex;justify-content:space-between;margin-bottom:5px"><b>DEBUG</b><button onclick="document.getElementById(\\'naghme-debug-box\\').remove()" style="background:#e94560;color:#fff;border:none;padding:2px 8px;cursor:pointer">CLOSE</button></div>';
        document.body.appendChild(box);
        
        function log(msg) {
            var d = document.createElement('div');
            d.textContent = new Date().toTimeString().substr(0,8) + ' ' + msg;
            box.appendChild(d);
            box.scrollTop = box.scrollHeight;
        }
        
        var testBtn = document.createElement('button');
        testBtn.textContent = 'TEST manageIPTVPlaylist';
        testBtn.style.cssText = 'background:#4e9f3d;color:#fff;border:none;padding:5px 10px;cursor:pointer;margin:5px 5px 5px 0;';
        testBtn.onclick = function() {
            log('--- TEST clicked ---');
            var fn = (typeof manageIPTVPlaylist === 'function') ? manageIPTVPlaylist : window.manageIPTVPlaylist;
            log('typeof=' + typeof fn);
            if (typeof fn !== 'function') { alert('manageIPTVPlaylist not found'); return; }
            try {
                var r = fn();
                log('called, result=' + (r && r.then ? 'Promise' : String(r)));
                if (r && r.then) {
                    r.then(function(){ log('RESOLVED OK'); })
                     .catch(function(err){ log('REJECTED: ' + (err && err.message || err)); alert('REJECTED: ' + (err && err.message || err)); });
                }
            } catch(e) {
                log('THREW: ' + e.message);
                alert('THREW: ' + e.message);
            }
        };
        box.appendChild(testBtn);
        
        var infoBtn = document.createElement('button');
        infoBtn.textContent = 'CHECK button';
        infoBtn.style.cssText = 'background:#0f3460;color:#fff;border:none;padding:5px 10px;cursor:pointer;margin:5px 0;';
        infoBtn.onclick = function() {
            var btn = document.querySelector('[data-a="iptvurl"]');
            if (!btn) { log('Button NOT FOUND'); return; }
            var rect = btn.getBoundingClientRect();
            var style = getComputedStyle(btn);
            log('rect=' + JSON.stringify({x: Math.round(rect.x), y: Math.round(rect.y), w: Math.round(rect.width), h: Math.round(rect.height)}));
            log('display=' + style.display + ' vis=' + style.visibility + ' pe=' + style.pointerEvents);
            var atPoint = document.elementFromPoint(rect.x + rect.width/2, rect.y + rect.height/2);
            log('at center: ' + (atPoint ? atPoint.tagName + (atPoint.id ? '#'+atPoint.id : '') + (atPoint.className ? '.'+String(atPoint.className).split(' ')[0] : '') : 'NULL'));
        };
        box.appendChild(infoBtn);
        
        log('=== READY ===');
        log('manageIPTVPlaylist=' + typeof manageIPTVPlaylist);
        log('openTVSettings=' + typeof openTVSettings);
        log('dlg=' + !!document.getElementById('dlg'));
        
        window.addEventListener('error', function(e) {
            log('ERROR: ' + (e.error && e.error.message || e.message) + ' @' + e.lineno);
        });
        window.addEventListener('unhandledrejection', function(e) {
            var r = e.reason;
            log('REJECTION: ' + (r && r.message || r));
        });
        
        document.addEventListener('click', function(e) {
            if (e.target && e.target.closest) {
                var btn = e.target.closest('[data-a="iptvurl"]');
                if (btn) {
                    log('CLICK settings. target=' + e.target.tagName + ' prevented=' + e.defaultPrevented);
                }
            }
        }, true);
        
        var dlgEl = document.getElementById('dlg');
        if (dlgEl) {
            var obs = new MutationObserver(function(muts) {
                muts.forEach(function(m) {
                    if (m.attributeName === 'open') {
                        log('Dialog open=' + dlgEl.hasAttribute('open') + ' len=' + dlgEl.innerHTML.length);
                    }
                });
            });
            obs.observe(dlgEl, { attributes: true, attributeFilter: ['open'] });
        }
    }
    
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', addBox);
    } else {
        setTimeout(addBox, 300);
    }
})();
`;

content += debugCode;
fs.writeFileSync(file, content, 'utf8');
console.log('✅ Debug trace added to app.js');

const swFile = 'naghme/sw.js';
let swContent = fs.readFileSync(swFile, 'utf8');
swContent = swContent.replace(/naghme-v[0-9.]+[a-zA-Z0-9-]*/g, 'naghme-v3.3.4-debug-trace');
fs.writeFileSync(swFile, swContent, 'utf8');
console.log('✅ SW version updated');
