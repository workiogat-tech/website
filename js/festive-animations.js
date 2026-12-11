/**
 * Festive Animations Script
 * Loads settings from database and starts animations immediately when enabled
 */
(function() {
    'use strict';
    if (window.__sjsFestiveLoaded) return;
    window.__sjsFestiveLoaded = true;
    
    let animationContainer = null;
    let animationInterval = null;
    let fireworkInterval = null;
    let currentSettings = null;

    function num(value, fallback) {
        const n = parseFloat(value);
        return isNaN(n) ? fallback : n;
    }

    function readShow(value) {
        let raw = value;
        if (typeof raw === 'string' && raw.trim()) {
            try { raw = JSON.parse(raw); } catch (e) { raw = null; }
        }
        let fireworks = false;
        let firework = null;
        let colors = ['#FFFFFF'];
        if (Array.isArray(raw)) {
            if (raw.length) colors = raw;
        } else if (raw && typeof raw === 'object') {
            fireworks = raw.fireworks == 1 || raw.fireworks === true || raw.fireworks === '1';
            if (raw.firework && typeof raw.firework === 'object') firework = raw.firework;
            const list = raw.palette || raw.colors;
            if (Array.isArray(list) && list.length) colors = list;
        }
        return { colors: colors, fireworks: fireworks, firework: firework };
    }
    
    // Load settings from API
    function readFestiveCache() {
        try {
            const saved = JSON.parse(sessionStorage.getItem('sjs_festive_json') || 'null');
            if (saved && saved.t && saved.d && Date.now() - saved.t < 300000) return saved.d;
        } catch (e) {}
        return null;
    }

    async function loadSettings(force) {
        if (window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            stopAnimations();
            return;
        }
        if (!force) {
            const cached = readFestiveCache();
            if (cached) {
                applyFestiveRow(cached);
                return;
            }
        }
        try {
            const response = await fetch('/api/content/festive-animations.php?fresh=' + Date.now(), { cache: 'no-store' });
            const text = await response.text();
            
            // Check if we got PHP code instead of JSON
            if (text.trim().startsWith('<?php') || text.trim().startsWith('<!')) {
                // PHP server not available - animations disabled
                return;
            }
            
            const data = JSON.parse(text);
            const row = (data && data.festive) ? data.festive : data;
            
            if (row && !row.error) {
                try { sessionStorage.setItem('sjs_festive_json', JSON.stringify({ t: Date.now(), d: row })); } catch (e) {}
                applyFestiveRow(row);
            }
        } catch (error) {
            console.warn('Festive animations not available');
        }
    }

    function applyFestiveRow(row) {
            if (row && !row.error) {
                const show = readShow(row.colors);
                currentSettings = {
                    enabled: row.enabled == 1 || row.enabled === true || row.enabled === '1',
                    opacity: num(row.opacity, 0.9),
                    speed: Math.max(0.2, num(row.speed, 0.6)),
                    size: Math.max(0.3, num(row.size, 2.0)),
                    intensity: num(row.intensity, 1.0),
                    colors: show.colors,
                    fireworks: show.fireworks || row.fireworks == 1 || row.fireworks === true || row.fireworks === '1',
                    firework: show.firework || null
                };
                
                // Start animations if enabled
                if (currentSettings.enabled) {
                    startAnimations();
                } else {
                    stopAnimations();
                }
            }
    }
    
    // Create animation container
    function createContainer() {
        if (animationContainer) {
            return;
        }
        
        animationContainer = document.createElement('div');
        animationContainer.id = 'festive-animations-container';
        animationContainer.style.cssText = `
            position: fixed;
            top: 0;
            left: 0;
            width: 100%;
            height: 100%;
            pointer-events: none;
            z-index: 30;
            overflow: hidden;
            contain: layout paint;
        `;
        document.body.appendChild(animationContainer);
    }
    
    function clamp(value, min, max) {
        return Math.min(max, Math.max(min, value));
    }

    function targetCount(settings) {
        const area = Math.max(window.innerWidth * window.innerHeight, 320 * 480);
        const full = Math.round(area / 32000);
        const intensity = clamp(num(settings.intensity, 1), 0, 1);
        return Math.max(3, Math.min(12, Math.round(full * intensity)));
    }

    // Start animations
    function startAnimations() {
        if (!currentSettings || !currentSettings.enabled) {
            return;
        }
        
        createContainer();
        clearInterval(animationInterval);
        clearInterval(fireworkInterval);
        animationContainer.innerHTML = '';
        
        const settings = currentSettings;
        const colors = settings.colors && settings.colors.length > 0 ? settings.colors : ['#FFFFFF'];
        const count = targetCount(settings);
        
        for (let i = 0; i < count; i++) {
            createSnowflake(settings, colors, true);
        }
        
        animationInterval = setInterval(function () {
            if (!animationContainer || !currentSettings || !currentSettings.enabled) return;
            const goal = targetCount(currentSettings);
            const flakes = function () { return animationContainer.querySelectorAll('.festive-flake'); };
            while (flakes().length < goal) {
                createSnowflake(currentSettings, colors, false);
            }
            while (flakes().length > goal) {
                flakes()[flakes().length - 1].remove();
            }
        }, 700);

        if (settings.fireworks) {
            launchFirework(settings, colors);
            fireworkInterval = setInterval(function () {
                if (!animationContainer || !currentSettings || !currentSettings.enabled || !currentSettings.fireworks) return;
                launchFirework(currentSettings, currentSettings.colors || colors);
            }, launchGap(settings));
        }
    }
    
    // Create a single snowflake
    function createSnowflake(settings, colors, spread) {
        if (!animationContainer) {
            return;
        }
        
        const snowflake = document.createElement('div');
        snowflake.className = 'festive-flake';
        snowflake.textContent = '❄';
        
        const color = colors[Math.floor(Math.random() * colors.length)];
        const size = clamp(num(settings.size, 1), 0.5, 2);
        const speed = clamp(num(settings.speed, 1), 0.5, 2);
        const opacity = clamp(num(settings.opacity, 1), 0, 1);
        const px = Math.round((28 + Math.random() * 20) * size);
        const duration = (9 + Math.random() * 4) / speed;
        const drift = Math.round(Math.random() * 140 - 70);
        const delay = spread ? Math.random() * duration : Math.random() * 0.4;
        
        snowflake.style.cssText = `
            position: absolute;
            left: ${Math.random() * 100}%;
            top: -12vh;
            font-size: ${px}px;
            line-height: 1;
            color: ${color};
            opacity: ${opacity};
            --flake-opacity: ${opacity};
            --flake-drift: ${drift}px;
            animation: festive-snowfall ${duration.toFixed(2)}s linear infinite;
            animation-delay: -${delay.toFixed(2)}s;
            user-select: none;
            pointer-events: none;
        `;
        
        animationContainer.appendChild(snowflake);
    }

    function hexList(list) {
        if (!Array.isArray(list)) return [];
        return list.filter(function (color) {
            return typeof color === 'string' && /^#[0-9A-Fa-f]{6}$/.test(color);
        });
    }

    function fireworkLook(settings) {
        const fw = settings && settings.firework && typeof settings.firework === 'object' ? settings.firework : null;
        if (!fw) return null;
        return {
            speed: clamp(num(fw.speed, settings.speed), 0.4, 3),
            size: clamp(num(fw.size, settings.size), 0.4, 3),
            thickness: clamp(num(fw.thickness, 1), 0.4, 3),
            impact: clamp(num(fw.impact, 1), 0.4, 3),
            duration: clamp(num(fw.duration, 1.2), 0.4, 4),
            opacity: clamp(num(fw.opacity, settings.opacity), 0, 1),
            interval: clamp(num(fw.interval, 2.2), 0.4, 8),
            colors: hexList(fw.colors)
        };
    }

    function launchGap(settings) {
        const look = fireworkLook(settings);
        if (look) return Math.round(look.interval * 1000);
        const speed = clamp(num(settings.speed, 1), 0.5, 2);
        const intensity = clamp(num(settings.intensity, 0.5), 0.05, 1);
        return Math.round((2200 / speed) * (1.2 - intensity * 0.7));
    }

    function launchFirework(settings, colors) {
        if (!animationContainer) return;
        const look = fireworkLook(settings);
        const palette = (look && look.colors.length) ? look.colors : (colors && colors.length ? colors : ['#FFD700']);
        const color = palette[Math.floor(Math.random() * palette.length)];
        const size = look ? look.size : clamp(num(settings.size, 1), 0.5, 2);
        const speed = look ? look.speed : clamp(num(settings.speed, 1), 0.5, 2);
        const opacity = look ? look.opacity : clamp(num(settings.opacity, 1), 0, 1);
        const thickness = look ? look.thickness : 1;
        const left = 8 + Math.random() * 84;
        const rise = 32 + Math.random() * 38;
        const riseTime = (1.05 + Math.random() * 0.55) / speed;
        const rocket = document.createElement('div');
        rocket.className = 'festive-rocket';
        rocket.style.cssText = `
            position: absolute;
            left: ${left}%;
            bottom: 0;
            width: ${Math.max(3, Math.round(4 * size * thickness))}px;
            height: ${Math.max(12, Math.round(16 * size))}px;
            border-radius: 999px;
            background: ${color};
            opacity: ${opacity};
            --flake-opacity: ${opacity};
            --rise: ${rise}vh;
            box-shadow: 0 0 14px ${color};
            animation: firework-rise ${riseTime.toFixed(2)}s ease-out forwards;
            pointer-events: none;
        `;
        animationContainer.appendChild(rocket);
        setTimeout(function () {
            if (rocket.parentNode) rocket.remove();
            burstFirework(left, rise, palette, settings);
        }, riseTime * 1000);
    }

    function burstFirework(left, rise, palette, settings) {
        if (!animationContainer) return;
        const look = fireworkLook(settings);
        const size = look ? look.size : clamp(num(settings.size, 1), 0.5, 2);
        const opacity = look ? look.opacity : clamp(num(settings.opacity, 1), 0, 1);
        const thickness = look ? look.thickness : 1;
        const impact = look ? look.impact : 1;
        const duration = look ? look.duration : 0;
        const count = look
            ? Math.min(28, Math.max(6, Math.round((12 + size * 4) * impact)))
            : Math.min(16, Math.round(12 + size * 4));
        const flash = document.createElement('div');
        const flashSize = Math.round(22 * size * (look ? impact : 1));
        const flashHold = look ? Math.max(0.35, duration * 0.7) : 0.85;
        const flashColor = palette[Math.floor(Math.random() * palette.length)];
        flash.className = 'festive-spark';
        flash.style.cssText = `
            position: absolute;
            left: ${left}%;
            bottom: ${rise}vh;
            width: ${flashSize}px;
            height: ${flashSize}px;
            margin-left: ${-flashSize / 2}px;
            border-radius: 50%;
            background: ${flashColor};
            opacity: ${opacity};
            --flake-opacity: ${opacity};
            --dx: 0px;
            --dy: 0px;
            box-shadow: 0 0 28px 10px ${flashColor};
            animation: firework-spark ${flashHold.toFixed(2)}s ease-out forwards;
            pointer-events: none;
        `;
        animationContainer.appendChild(flash);
        setTimeout(function () { if (flash.parentNode) flash.remove(); }, flashHold * 1000 + 40);
        for (let i = 0; i < count; i++) {
            const spark = document.createElement('div');
            const angle = (Math.PI * 2 * i) / count;
            const dist = (70 + Math.random() * 90) * size * impact;
            const dx = Math.cos(angle) * dist;
            const dy = Math.sin(angle) * dist + 24;
            const color = palette[Math.floor(Math.random() * palette.length)];
            const dur = look ? duration * (0.85 + Math.random() * 0.3) : (0.9 + Math.random() * 0.45);
            const dot = Math.max(look ? 4 : 7, Math.round((7 + Math.random() * 5) * size * thickness));
            spark.className = 'festive-spark';
            spark.textContent = i % 4 === 0 ? '✦' : '';
            spark.style.cssText = `
                position: absolute;
                left: ${left}%;
                bottom: ${rise}vh;
                width: ${dot}px;
                height: ${dot}px;
                margin-left: ${-dot / 2}px;
                border-radius: 50%;
                background: ${i % 4 === 0 ? 'transparent' : color};
                color: ${color};
                font-size: ${Math.round(dot * 1.4)}px;
                line-height: 1;
                text-align: center;
                opacity: ${opacity};
                --flake-opacity: ${opacity};
                --dx: ${dx.toFixed(1)}px;
                --dy: ${dy.toFixed(1)}px;
                box-shadow: ${i % 4 === 0 ? 'none' : '0 0 12px ' + color};
                animation: firework-spark ${dur.toFixed(2)}s ease-out forwards;
                pointer-events: none;
            `;
            animationContainer.appendChild(spark);
            setTimeout(function () {
                if (spark.parentNode) spark.remove();
            }, dur * 1000 + 40);
        }
    }
    
    // Stop animations
    function stopAnimations() {
        clearInterval(animationInterval);
        clearInterval(fireworkInterval);
        animationInterval = null;
        fireworkInterval = null;
        if (animationContainer) {
            animationContainer.innerHTML = '';
        }
    }
    
    // Add CSS animation
    if (!document.getElementById('festive-animations-style')) {
        const style = document.createElement('style');
        style.id = 'festive-animations-style';
        style.textContent = `
            @keyframes festive-snowfall {
                0% {
                    transform: translate3d(0, -12vh, 0) rotate(0deg);
                    opacity: var(--flake-opacity, 1);
                }
                88% {
                    opacity: var(--flake-opacity, 1);
                }
                100% {
                    transform: translate3d(var(--flake-drift, 40px), 112vh, 0) rotate(360deg);
                    opacity: 0;
                }
            }
            @keyframes firework-rise {
                0% { transform: translateY(0) scale(1); opacity: var(--flake-opacity, 1); }
                100% { transform: translateY(calc(var(--rise, 50vh) * -1)) scale(0.65); opacity: var(--flake-opacity, 1); }
            }
            @keyframes firework-spark {
                0% { transform: translate(0, 0) scale(1); opacity: var(--flake-opacity, 1); }
                100% { transform: translate(var(--dx, 40px), var(--dy, 40px)) scale(0.2); opacity: 0; }
            }
        `;
        document.head.appendChild(style);
    }
    
    // Load settings when DOM is ready
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', loadSettings);
    } else {
        loadSettings();
    }
    
    // Reload settings when page becomes visible (in case settings changed in another tab)
    document.addEventListener('visibilitychange', function() {
        if (!animationContainer) return;
        animationContainer.style.visibility = document.hidden ? 'hidden' : 'visible';
    });
    
    window.reloadFestiveAnimations = function () { loadSettings(true); };

    // Listen for broadcast messages from admin panel
    if (typeof BroadcastChannel !== 'undefined') {
        const channel = new BroadcastChannel('festive-animations');
        channel.addEventListener('message', function(event) {
            if (event.data.action === 'reload') {
                loadSettings(true);
            }
        });
    }
    
    // Handle window resize
    let resizeTimeout;
    window.addEventListener('resize', function() {
        clearTimeout(resizeTimeout);
        resizeTimeout = setTimeout(function() {
            if (currentSettings && currentSettings.enabled) {
                stopAnimations();
                startAnimations();
            }
        }, 250);
    });
})();
