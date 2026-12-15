/**
 * Apply saved branding (favicon, school name, logo) as early as possible.
 * Uses localStorage cache first so real data shows immediately — no hardcoded school names.
 */
(function () {
    var CACHE_KEY = 'sjs_branding_chrome';

    function applyBannerHeight(value) {
        var height = parseInt(value, 10);
        if (!(height >= 40 && height <= 100)) return;
        var node = document.getElementById('page-hero-height');
        if (!node) {
            node = document.createElement('style');
            node.id = 'page-hero-height';
            document.head.appendChild(node);
        }
        node.textContent = '.page-hero-section,.admission-hero-section{height:' + height + 'vh !important;min-height:' + height + 'vh !important;max-height:none !important;}';
    }

    try {
        var savedBannerHeight = sessionStorage.getItem('sjs_banner_height');
        if (savedBannerHeight) applyBannerHeight(savedBannerHeight);
    } catch (e) {}

    fetch('/api/content/hero-text-styles.php', { credentials: 'same-origin' })
        .then(function (response) { return response.ok ? response.json() : null; })
        .then(function (data) {
            if (!data || data.banner_height == null) return;
            applyBannerHeight(data.banner_height);
            try { sessionStorage.setItem('sjs_banner_height', String(data.banner_height)); } catch (e) {}
        })
        .catch(function () {});

    function normalizeUrl(url) {
        if (!url) return '';
        var value = String(url).trim();
        if (!value || value.indexOf('data:') === 0) return value;
        if (/^https?:\/\//i.test(value) || value.charAt(0) === '/') return value;
        return '/' + value.replace(/^\.?\//, '');
    }

    window.setSiteFavicon = function (url) {
        var clean = normalizeUrl(url);
        if (!clean || clean.indexOf('data:') === 0) return;
        var path = clean.split('?')[0].split('#')[0];
        var ext = (path.split('.').pop() || '').toLowerCase();
        var type = ext === 'svg' ? 'image/svg+xml'
            : (ext === 'ico' ? 'image/x-icon'
            : (ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg'
            : (ext === 'webp' ? 'image/webp'
            : (ext === 'gif' ? 'image/gif' : 'image/png'))));
        var href = clean;
        document.querySelectorAll('link[rel="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]').forEach(function (el) {
            if (el.parentNode) el.parentNode.removeChild(el);
        });
        [['icon', type], ['shortcut icon', type], ['apple-touch-icon', '']].forEach(function (pair) {
            var link = document.createElement('link');
            link.rel = pair[0];
            if (pair[1]) link.type = pair[1];
            link.href = href;
            document.head.appendChild(link);
        });
    };

    window.saveBrandingChrome = function (branding) {
        if (!branding || typeof branding !== 'object') return;
        try {
            var payload = {
                school_name: branding.school_name || '',
                favicon: branding.favicon || '',
                logo: branding.logo || '',
                primary_color: branding.primary_color || '',
                secondary_color: branding.secondary_color || '',
                font_family: branding.font_family || ''
            };
            localStorage.setItem(CACHE_KEY, JSON.stringify(payload));
        } catch (e) {}
    };

    function pageLabelFromTitle() {
        var title = (document.title || '').trim();
        if (!title) return '';
        return title
            .replace(/\s*[-–|]\s*(Excellence Academy|SJS ACADEMY|SJS|ZION SCHOOLS)\s*$/i, '')
            .replace(/^(Excellence Academy|SJS ACADEMY|SJS|ZION SCHOOLS)\s*[-–|]\s*/i, '')
            .trim();
    }

    function applyTitle(schoolName) {
        if (!schoolName) return;
        var label = pageLabelFromTitle() || 'Home';
        if (/^home$/i.test(label) || !label) {
            document.title = schoolName + ' - Home';
        } else {
            document.title = label + ' - ' + schoolName;
        }
    }

    function applyLogo(branding) {
        if (!branding) return;
        var name = branding.school_name || '';
        var logo = normalizeUrl(branding.logo || '');
        var links = document.querySelectorAll('.logo-link');
        links.forEach(function (link) {
            if (logo) {
                link.innerHTML = '<img src="' + logo + '" alt="' + (name || 'School logo') + '" class="logo-image">';
            } else if (name) {
                link.innerHTML = '<div class="logo-placeholder"><span>' + name.charAt(0) + '</span></div>';
            } else {
                link.innerHTML = '';
            }
        });
        var footerLink = document.querySelector('.footer-logo-link');
        if (footerLink) {
            var badge = footerLink.querySelector('.footer-badge');
            var title = footerLink.querySelector('.footer-school-name');
            if (logo) {
                if (!badge) {
                    badge = document.createElement('span');
                    badge.className = 'footer-badge';
                    footerLink.insertBefore(badge, footerLink.firstChild);
                }
                badge.innerHTML = '<img src="' + logo + '" alt="' + (name || 'School logo') + '" class="footer-logo-image">';
            }
            if (title && name) title.textContent = name;
        }
    }

    function applyColors(branding) {
        if (!branding) return;
        if (branding.primary_color) {
            document.documentElement.style.setProperty('--primary-color', branding.primary_color);
        }
        if (branding.secondary_color) {
            document.documentElement.style.setProperty('--secondary-color', branding.secondary_color);
        }
        if (branding.font_family && document.body) {
            document.body.style.fontFamily = branding.font_family;
        }
    }

    window.applyBrandingChromeNow = function (branding) {
        if (!branding) return;
        if (branding.favicon) window.setSiteFavicon(branding.favicon);
        if (branding.school_name) applyTitle(branding.school_name);
        applyColors(branding);
        if (document.body) applyLogo(branding);
        else document.addEventListener('DOMContentLoaded', function () { applyLogo(branding); applyColors(branding); });
        window.saveBrandingChrome(branding);
    };

    // 1) Instant apply from last saved branding (real data, not hardcoded)
    try {
        var cached = JSON.parse(localStorage.getItem(CACHE_KEY) || 'null');
        if (cached && (cached.favicon || cached.school_name || cached.logo)) {
            window.applyBrandingChromeNow(cached);
        }
    } catch (e) {}

    // 2) Refresh from server
    function useBranding(branding) {
        if (!branding) return;
        window.applyBrandingChromeNow(branding);
    }

    function pullBranding() {
        try {
            var saved = JSON.parse(sessionStorage.getItem('sjs_header_json') || 'null');
            if (saved && saved.d && saved.d.data && saved.d.data.branding && Date.now() - saved.t < 300000) {
                useBranding(saved.d.data.branding);
                return;
            }
        } catch (e) {}
        fetch('/api/public/header-data.php', { credentials: 'same-origin' })
            .then(function (r) { return r.ok ? r.json() : null; })
            .then(function (result) {
                if (result && result.success && result.data && result.data.branding) {
                    useBranding(result.data.branding);
                }
            })
            .catch(function () {});
    }

    pullBranding();

    if (!/admin\.html|login\.html|admin\.php|login\.php/i.test(location.pathname || '')) {
        if (!document.querySelector('script[src*="festive-animations.js"]')) {
            var festiveScript = document.createElement('script');
            festiveScript.src = '/js/festive-animations.js?v=20261211fire';
            festiveScript.defer = true;
            document.head.appendChild(festiveScript);
        }
        if (!document.querySelector('script[src*="code-guard.js"]')) {
            var guardScript = document.createElement('script');
            guardScript.src = '/js/code-guard.js?v=20261207lock';
            guardScript.defer = true;
            document.head.appendChild(guardScript);
        }
    }

    if (window.__pageData && typeof window.__pageData.then === 'function') {
        window.__pageData.then(function (result) {
            var branding = result && result.data && result.data.branding;
            if (branding) useBranding(branding);
        }).catch(function () {});
    }

    var pageApis = {
        'index.html': '/api/public/homepage-data.php',
        'about.html': '/api/content/about.php',
        'clubs.html': '/api/content/clubs.php',
        'curriculum.html': '/api/content/curriculum.php',
        'facilities.html': '/api/content/facilities-settings.php',
        'teachers.html': '/api/content/teachers-settings.php',
        'testimonials.html': '/api/content/testimonials-settings.php',
        'gallery.html': '/api/content/gallery-settings.php',
        'activities.html': '/api/content/activities-settings.php',
        'events.html': '/api/content/activities-settings.php',
        'news.html': '/api/content/news-settings.php',
        'announcements.html': '/api/content/announcements-settings.php',
        'admission.html': '/api/content/admission.php',
        'school-background.html': '/api/content/school-background.php',
        'sponsorship.html': '/api/content/sponsorship.php',
        'give-back.html': '/api/content/giveback.php',
        'parents.html': '/api/content/parents.php',
        'people-behind-school.html': '/api/content/people-behind-school.php',
        'resources.html': '/api/content/resources.php',
        'contact.html': '/api/content/contact.php'
    };
    var warmed = {};
    function warm(url, asDocument) {
        if (!url || warmed[url]) return;
        warmed[url] = 1;
        var link = document.createElement('link');
        link.rel = 'prefetch';
        if (asDocument) link.as = 'document';
        link.href = url;
        document.head.appendChild(link);
        try {
            fetch(url, { credentials: 'same-origin' }).then(function (r) {
                if (url.indexOf('/api/') === -1) return null;
                return r.ok ? r.json() : null;
            }).then(function (data) {
                if (!data) return;
                var file = String(url.split('/').pop() || '');
                if (!file) return;
                try { sessionStorage.setItem('sjs_api_' + file, JSON.stringify({ t: Date.now(), d: data })); } catch (e) {}
            }).catch(function () {});
        } catch (e) {}
    }
    function warmFromAnchor(anchor) {
        if (!anchor || anchor.target === '_blank') return;
        var href = anchor.getAttribute('href') || '';
        if (!href || href.charAt(0) === '#' || href.indexOf('mailto:') === 0 || href.indexOf('tel:') === 0) return;
        if (/^(https?:|javascript:)/i.test(href) && href.indexOf(location.origin) !== 0) return;
        var file = (href.split('?')[0].split('/').pop() || '').toLowerCase();
        if (!file && (href === '/' || href.indexOf('index') !== -1)) file = 'index.html';
        if (!/\.html$/.test(file)) return;
        if (/^(admin|login)\.html$/.test(file)) return;
        warm(anchor.href || href, true);
        if (pageApis[file]) warm(pageApis[file], false);
    }
    function onLinkIntent(e) {
        warmFromAnchor(e.target && e.target.closest ? e.target.closest('a[href]') : null);
    }
    document.addEventListener('pointerover', onLinkIntent, { capture: true, passive: true });
    document.addEventListener('pointerdown', onLinkIntent, { capture: true, passive: true });
    document.addEventListener('touchstart', onLinkIntent, { capture: true, passive: true });
    document.addEventListener('click', onLinkIntent, { capture: true, passive: true });

    if (!/admin\.html|login\.html|admin\.php|login\.php/i.test(location.pathname || '')) {
        var rules = document.createElement('script');
        rules.type = 'speculationrules';
        rules.text = JSON.stringify({
            prerender: [{
                source: 'document',
                where: {
                    and: [
                        { href_matches: '/*' },
                        { not: { href_matches: '/admin*' } },
                        { not: { href_matches: '/login*' } },
                        { not: { href_matches: '/api/*' } }
                    ]
                },
                eagerness: 'moderate'
            }]
        });
        document.head.appendChild(rules);

        function warmMenuOnMount() {
            var nodes = document.querySelectorAll('.site-header a[href], .main-nav a[href], .top-nav-desktop a[href], footer a[href]');
            var list = [];
            var seen = {};
            for (var i = 0; i < nodes.length; i++) {
                var abs = nodes[i].href || '';
                if (!abs || seen[abs] || abs === location.href) continue;
                seen[abs] = 1;
                list.push(nodes[i]);
            }
            var index = 0;
            function next() {
                if (index >= list.length) return;
                warmFromAnchor(list[index]);
                index += 1;
                setTimeout(next, 350);
            }
            next();
        }
        var startMenuWarm = function () {
            if (window.requestIdleCallback) requestIdleCallback(warmMenuOnMount, { timeout: 1200 });
            else setTimeout(warmMenuOnMount, 400);
        };
        if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startMenuWarm);
        else startMenuWarm();
    }
})();
