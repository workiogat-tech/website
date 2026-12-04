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
    let currentSettings = null;

    function num(value, fallback) {
        const n = parseFloat(value);
        return isNaN(n) ? fallback : n;
    }

    function parseColors(value) {
        if (Array.isArray(value) && value.length) return value;
        if (typeof value === 'string') {
            try {
                const parsed = JSON.parse(value);
                if (Array.isArray(parsed) && parsed.length) return parsed;
            } catch (e) {}
        }
        return ['#FFFFFF'];
    }
    
    // Load settings from API
    async function loadSettings() {
        try {
            const response = await fetch('/api/content/festive-animations.php', { cache: 'no-store' });
            const text = await response.text();
            
            // Check if we got PHP code instead of JSON
            if (text.trim().startsWith('<?php') || text.trim().startsWith('<!')) {
                // PHP server not available - animations disabled
                return;
            }
            
            const data = JSON.parse(text);
            const row = (data && data.festive) ? data.festive : data;
            
            if (row && !row.error) {
                currentSettings = {
                    enabled: row.enabled == 1 || row.enabled === true || row.enabled === '1',
                    opacity: num(row.opacity, 0.9),
                    speed: Math.max(0.2, num(row.speed, 0.6)),
                    size: Math.max(0.3, num(row.size, 2.0)),
                    intensity: num(row.intensity, 1.0),
                    colors: parseColors(row.colors)
                };
                
                // Start animations if enabled
                if (currentSettings.enabled) {
                    startAnimations();
                } else {
                    stopAnimations();
                }
            }
        } catch (error) {
            // Silently fail - animations are optional
            console.warn('Festive animations not available');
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
            z-index: 9999;
            overflow: hidden;
        `;
        document.body.appendChild(animationContainer);
    }
    
    function clamp(value, min, max) {
        return Math.min(max, Math.max(min, value));
    }

    function targetCount(settings) {
        const area = Math.max(window.innerWidth * window.innerHeight, 320 * 480);
        const full = Math.round(area / 22000);
        const intensity = clamp(num(settings.intensity, 1), 0, 1);
        return Math.max(2, Math.round(full * intensity));
    }

    // Start animations
    function startAnimations() {
        if (!currentSettings || !currentSettings.enabled) {
            return;
        }
        
        createContainer();
        clearInterval(animationInterval);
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
            while (animationContainer.childElementCount < goal) {
                createSnowflake(currentSettings, colors, false);
            }
            while (animationContainer.childElementCount > goal) {
                animationContainer.removeChild(animationContainer.lastChild);
            }
        }, 700);
    }
    
    // Create a single snowflake
    function createSnowflake(settings, colors, spread) {
        if (!animationContainer) {
            return;
        }
        
        const snowflake = document.createElement('div');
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
            text-shadow: 0 2px 8px rgba(0, 0, 0, 0.35);
            animation: festive-snowfall ${duration.toFixed(2)}s linear infinite;
            animation-delay: -${delay.toFixed(2)}s;
            user-select: none;
            pointer-events: none;
        `;
        
        animationContainer.appendChild(snowflake);
    }
    
    // Stop animations
    function stopAnimations() {
        clearInterval(animationInterval);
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
        if (!document.hidden) {
            loadSettings();
        }
    });
    
    // Reload on window focus (in case settings changed)
    window.addEventListener('focus', loadSettings);
    
    window.reloadFestiveAnimations = loadSettings;

    // Listen for broadcast messages from admin panel
    if (typeof BroadcastChannel !== 'undefined') {
        const channel = new BroadcastChannel('festive-animations');
        channel.addEventListener('message', function(event) {
            if (event.data.action === 'reload') {
                loadSettings();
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
