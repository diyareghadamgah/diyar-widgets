const fs = require('fs');
const file = 'naghme/app.js';
let content = fs.readFileSync(file, 'utf8');

const regex = /\/\/ ==========================================\n\/\/ NAGHME SPATIAL NAVIGATION \(v2\.3\.73\).*?\/\/ ==========================================\n/s;

const newJs = `// ==========================================
// NAGHME SPATIAL NAVIGATION (v2.3.74 - Android 7 Compatible)
// ==========================================
document.addEventListener('keydown', function(e) {
    var keyCode = e.keyCode || e.which;
    var isUp = (keyCode === 38 || e.key === 'ArrowUp');
    var isDown = (keyCode === 40 || e.key === 'ArrowDown');
    var isLeft = (keyCode === 37 || e.key === 'ArrowLeft');
    var isRight = (keyCode === 39 || e.key === 'ArrowRight');

    if (!isUp && !isDown && !isLeft && !isRight) return;
    
    e.preventDefault(); 

    var elementsNodeList = document.querySelectorAll(
        'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"]), .channel-item, .nav-tab, .settings-item'
    );
    
    var focusableElements = [];
    for (var i = 0; i < elementsNodeList.length; i++) {
        var el = elementsNodeList[i];
        if (el.offsetWidth > 0 && el.offsetHeight > 0 && !el.disabled && el.style.display !== 'none' && el.style.visibility !== 'hidden') {
            focusableElements.push(el);
        }
    }

    if (focusableElements.length === 0) return;

    var activeElement = document.activeElement;
    
    if (!activeElement || activeElement === document.body || focusableElements.indexOf(activeElement) === -1) {
        focusableElements[0].focus();
        return;
    }

    var currentRect = activeElement.getBoundingClientRect();
    var bestMatch = null;
    var minDistance = Infinity;

    for (var j = 0; j < focusableElements.length; j++) {
        var targetEl = focusableElements[j];
        if (targetEl === activeElement) continue;

        var rect = targetEl.getBoundingClientRect();
        var dx = 0, dy = 0;
        var isInDirection = false;

        var currentCenterX = currentRect.left + currentRect.width / 2;
        var currentCenterY = currentRect.top + currentRect.height / 2;
        var targetCenterX = rect.left + rect.width / 2;
        var targetCenterY = rect.top + rect.height / 2;

        if (isUp && targetCenterY < currentCenterY - 5) {
            isInDirection = true;
            dy = Math.abs(currentCenterY - targetCenterY);
            dx = Math.abs(currentCenterX - targetCenterX);
        } else if (isDown && targetCenterY > currentCenterY + 5) {
            isInDirection = true;
            dy = Math.abs(currentCenterY - targetCenterY);
            dx = Math.abs(currentCenterX - targetCenterX);
        } else if (isLeft && targetCenterX < currentCenterX - 5) {
            isInDirection = true;
            dx = Math.abs(currentCenterX - targetCenterX);
            dy = Math.abs(currentCenterY - targetCenterY);
        } else if (isRight && targetCenterX > currentCenterX + 5) {
            isInDirection = true;
            dx = Math.abs(currentCenterX - targetCenterX);
            dy = Math.abs(currentCenterY - targetCenterY);
        }

        if (isInDirection) {
            var distance = (isUp || isDown) ? (dy * 2 + dx) : (dx * 2 + dy);
            if (distance < minDistance) {
                minDistance = distance;
                bestMatch = targetEl;
            }
        }
    }

    if (bestMatch) {
        bestMatch.focus();
        bestMatch.scrollIntoView({ behavior: 'smooth', block: 'nearest', inline: 'nearest' });
    }
});
// ==========================================
`;

if (regex.test(content)) {
    content = content.replace(regex, newJs);
    fs.writeFileSync(file, content, 'utf8');
    console.log("✅ app.js با موفقیت به نسخه ES5 (سازگار با اندروید 7) تغییر کرد.");
} else {
    console.log("⚠️ بلوک کد قبلی در app.js پیدا نشد. شاید قبلاً تغییر کرده باشد.");
}
