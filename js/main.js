/**
 * Main JavaScript File
 * Excellence Academy School Management System
 */

// Newsletter helpers are defined immediately so nav onclick works even before DOMContentLoaded.
window.ensureNewsletterModal = window.ensureNewsletterModal || function ensureNewsletterModal() {
    var modal = document.getElementById('newsletterModal');
    if (modal) return modal;
    if (!document.body) return null;

    modal = document.createElement('div');
    modal.id = 'newsletterModal';
    modal.className = 'newsletter-modal';
    modal.style.display = 'none';
    modal.innerHTML =
        '<div class="newsletter-modal-overlay"></div>' +
        '<div class="newsletter-modal-content">' +
            '<div class="newsletter-modal-header">' +
                '<div class="newsletter-header-left">' +
                    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path><polyline points="22,6 12,13 2,6"></polyline></svg>' +
                    '<h3>Subscribe to Newsletter</h3>' +
                '</div>' +
                '<button class="newsletter-close" id="newsletterClose" aria-label="Close" type="button">' +
                    '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="18" y1="6" x2="6" y2="18"></line><line x1="6" y1="6" x2="18" y2="18"></line></svg>' +
                '</button>' +
            '</div>' +
            '<div class="newsletter-modal-body">' +
                '<p class="newsletter-description">Stay updated with the latest news, events, and achievements from our school.</p>' +
                '<form id="newsletterForm" class="newsletter-form">' +
                    '<div class="newsletter-form-group"><label for="newsletterName">Your Name (Optional)</label><input type="text" id="newsletterName" name="name" placeholder="Enter your name"></div>' +
                    '<div class="newsletter-form-group"><label for="newsletterEmail">Email Address <span class="required">*</span></label><input type="email" id="newsletterEmail" name="email" placeholder="Enter your email address" required></div>' +
                    '<div class="newsletter-form-actions"><button type="button" class="newsletter-btn-cancel" id="newsletterCancel">Cancel</button><button type="submit" class="newsletter-btn-subscribe">Subscribe Now</button></div>' +
                '</form>' +
            '</div>' +
        '</div>';
    document.body.appendChild(modal);
    return modal;
};

window.openNewsletterModal = function openNewsletterModal() {
    if (!document.body) {
        document.addEventListener('DOMContentLoaded', function () { window.openNewsletterModal(); }, { once: true });
        return;
    }
    var modal = window.ensureNewsletterModal();
    if (!modal) return;
    modal.style.display = 'flex';
    document.body.style.overflow = 'hidden';
    var emailInput = document.getElementById('newsletterEmail');
    if (emailInput) setTimeout(function () { emailInput.focus(); }, 50);
};

window.closeNewsletterModal = function closeNewsletterModal() {
    var modal = document.getElementById('newsletterModal');
    if (!modal) return;
    modal.style.display = 'none';
    document.body.style.overflow = '';
};

function escapeSearchText(value) {
    return String(value)
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');
}

const SEARCH_PAGES = [
    { title: 'Home', url: 'index.html', type: 'Page', description: 'Welcome to the school homepage' },
    { title: 'About Us', url: 'about.html', type: 'Page', description: 'Learn about our school' },
    { title: 'School Background', url: 'school-background.html', type: 'Page', description: 'Our history and background' },
    { title: 'Teachers', url: 'teachers.html', type: 'Page', description: 'Meet our teaching staff' },
    { title: 'Testimonials', url: 'testimonials.html', type: 'Page', description: 'What families say about us' },
    { title: 'Gallery', url: 'gallery.html', type: 'Page', description: 'School gallery and photos' },
    { title: 'Events', url: 'events.html', type: 'Page', description: 'Upcoming school events' },
    { title: 'Clubs', url: 'clubs.html', type: 'Page', description: 'Student clubs and organizations' },
    { title: 'Activities', url: 'activities.html', type: 'Page', description: 'Student activities' },
    { title: 'Facilities', url: 'facilities.html', type: 'Page', description: 'Our school facilities' },
    { title: 'Curriculum', url: 'curriculum.html', type: 'Page', description: 'Academic curriculum' },
    { title: 'Admission', url: 'admission.html', type: 'Page', description: 'Apply for admission' },
    { title: 'News', url: 'news.html', type: 'Page', description: 'School news and updates' },
    { title: 'Announcements', url: 'announcements.html', type: 'Page', description: 'Important announcements' },
    { title: 'Sponsorship', url: 'sponsorship.html', type: 'Page', description: 'Support a student' },
    { title: 'Give Back', url: 'give-back.html', type: 'Page', description: 'Give back to the school' },
    { title: 'Parents', url: 'parents.html', type: 'Page', description: 'Parent portal' },
    { title: 'Resources', url: 'resources.html', type: 'Page', description: 'Learning resources' },
    { title: 'Contact', url: 'contact.html', type: 'Page', description: 'Get in touch with us' }
];

function closeSiteSearch() {
    const searchOverlay = document.getElementById('searchOverlay');
    const searchInput = document.getElementById('searchInput');
    const searchResults = document.getElementById('searchResults');
    if (searchOverlay) searchOverlay.classList.remove('active');
    document.body.style.overflow = '';
    if (searchInput) searchInput.value = '';
    if (searchResults) {
        searchResults.innerHTML = `
            <div class="search-placeholder">
                <p>Start typing to search...</p>
            </div>
        `;
    }
}

function ensureMobileNavHead() {
    const nav = document.getElementById('mainNav');
    if (!nav) return;
    let head = nav.querySelector('.mobile-nav-head');
    if (!head) {
        head = document.createElement('div');
        head.className = 'mobile-nav-head';
        nav.insertBefore(head, nav.firstChild);
    }
    const logoImg = document.querySelector('.header-content .logo-image, .logo-image');
    const logoSrc = logoImg ? logoImg.getAttribute('src') : '';
    const schoolName = (logoImg && logoImg.getAttribute('alt')) || '';
    head.innerHTML =
        (logoSrc ? '<span class="mobile-nav-badge"><img src="' + logoSrc.replace(/"/g, '') + '" alt=""></span>' : '') +
        '<div><p class="mobile-nav-kicker">Menu</p>' +
        (schoolName ? '<p class="mobile-nav-title"></p>' : '') +
        '</div>';
    const title = head.querySelector('.mobile-nav-title');
    if (title) title.textContent = schoolName;
}

function setMobileMenuOpen(isOpen) {
    const mainNav = document.getElementById('mainNav');
    const mobileMenuToggle = document.getElementById('mobileMenuToggle');
    if (!mainNav || !mobileMenuToggle) return;
    if (isOpen) ensureMobileNavHead();
    mainNav.classList.toggle('active', isOpen);
    mobileMenuToggle.classList.toggle('active', isOpen);
    mobileMenuToggle.setAttribute('aria-expanded', isOpen ? 'true' : 'false');
    const menuIcon = mobileMenuToggle.querySelector('.menu-icon');
    const closeIcon = mobileMenuToggle.querySelector('.close-icon');
    if (menuIcon) menuIcon.style.display = isOpen ? 'none' : 'flex';
    if (closeIcon) closeIcon.style.display = isOpen ? 'flex' : 'none';
    document.body.classList.toggle('mobile-menu-open', isOpen);
}

window.initHeaderChrome = function() {
    ensureMobileNavHead();
    const mobileMenuToggle = document.getElementById('mobileMenuToggle');
    const mainNav = document.getElementById('mainNav');
    const searchButton = document.getElementById('searchButton');
    const searchOverlay = document.getElementById('searchOverlay');
    const searchClose = document.getElementById('searchClose');
    const searchInput = document.getElementById('searchInput');
    const searchForm = document.getElementById('searchForm');
    const searchResults = document.getElementById('searchResults');

    if (!window.__mobileNavDelegated) {
        window.__mobileNavDelegated = true;
        document.addEventListener('click', function(e) {
            const toggle = e.target.closest('#mobileMenuToggle');
            if (toggle) {
                e.preventDefault();
                e.stopPropagation();
                const nav = document.getElementById('mainNav');
                if (nav) setMobileMenuOpen(!nav.classList.contains('active'));
                return;
            }

            const trigger = e.target.closest('.mobile-nav .dropdown-trigger, .mobile-nav .nav-dropdown > a');
            const dropdown = trigger ? trigger.closest('.nav-dropdown') : null;
            if (trigger && dropdown && dropdown.querySelector('.dropdown-menu')) {
                e.preventDefault();
                e.stopPropagation();
                const willOpen = !dropdown.classList.contains('active');
                document.querySelectorAll('.mobile-nav .nav-dropdown.active').forEach(otherDropdown => {
                    otherDropdown.classList.remove('active');
                });
                if (willOpen) dropdown.classList.add('active');
                return;
            }

            const item = e.target.closest('.mobile-nav a');
            if (item) setTimeout(() => setMobileMenuOpen(false), 180);
        }, true);
    }

    document.querySelectorAll('.top-nav-dropdown > .top-nav-link').forEach(link => {
        if (link.dataset.chromeBound) return;
        link.dataset.chromeBound = '1';
        link.addEventListener('click', function(e) {
            e.preventDefault();
        });
    });

    function updateSearchResults(results) {
        if (!searchResults) return;

        if (results.length === 0) {
            if (searchInput && searchInput.value.trim()) {
                searchResults.innerHTML = `
                    <div class="search-placeholder">
                        <p>No results found for "${escapeSearchText(searchInput.value)}"</p>
                    </div>
                `;
            } else {
                searchResults.innerHTML = `
                    <div class="search-placeholder">
                        <p>Start typing to search...</p>
                    </div>
                `;
            }
            return;
        }

        searchResults.innerHTML = results.map(result => `
            <a class="search-result-item" href="${escapeSearchText(result.url)}">
                <span class="search-result-type">${escapeSearchText(result.type)}</span>
                <div class="search-result-title">${escapeSearchText(result.title)}</div>
                ${result.description ? `<div class="search-result-description">${escapeSearchText(result.description)}</div>` : ''}
            </a>
        `).join('');
    }

    if (searchButton && searchOverlay && !searchButton.dataset.chromeBound) {
        searchButton.dataset.chromeBound = '1';
        searchButton.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            setMobileMenuOpen(false);
            searchOverlay.classList.add('active');
            document.body.style.overflow = 'hidden';
            setTimeout(() => {
                if (searchInput) searchInput.focus();
            }, 50);
        });
    }

    if (searchClose && !searchClose.dataset.chromeBound) {
        searchClose.dataset.chromeBound = '1';
        searchClose.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            closeSiteSearch();
        });
    }

    if (searchOverlay && !searchOverlay.dataset.chromeBound) {
        searchOverlay.dataset.chromeBound = '1';
        searchOverlay.addEventListener('click', function(e) {
            if (e.target === searchOverlay) closeSiteSearch();
        });
    }

    if (searchInput && !searchInput.dataset.chromeBound) {
        searchInput.dataset.chromeBound = '1';
        let searchTimeout;
        searchInput.addEventListener('input', function() {
            clearTimeout(searchTimeout);
            const query = this.value.trim().toLowerCase();
            if (query.length < 2) {
                updateSearchResults([]);
                return;
            }
            searchTimeout = setTimeout(() => {
                const results = SEARCH_PAGES.filter(page =>
                    page.title.toLowerCase().includes(query) ||
                    page.description.toLowerCase().includes(query)
                );
                updateSearchResults(results);
            }, 200);
        });
    }

    if (searchForm && !searchForm.dataset.chromeBound) {
        searchForm.dataset.chromeBound = '1';
        searchForm.addEventListener('submit', function(e) {
            e.preventDefault();
            const firstResult = searchResults ? searchResults.querySelector('.search-result-item') : null;
            if (firstResult) firstResult.click();
        });
    }

    if (!window.__headerDocBound) {
        window.__headerDocBound = true;
        document.addEventListener('click', function(e) {
            const nav = document.getElementById('mainNav');
            const toggle = document.getElementById('mobileMenuToggle');
            if (nav && toggle && nav.classList.contains('active') &&
                !nav.contains(e.target) && !toggle.contains(e.target)) {
                setMobileMenuOpen(false);
            }
            if (!e.target.closest('.nav-dropdown')) {
                document.querySelectorAll('.mobile-nav .nav-dropdown.active').forEach(dropdown => {
                    dropdown.classList.remove('active');
                });
            }
        });
        document.addEventListener('keydown', function(e) {
            if (e.key !== 'Escape') return;
            const overlay = document.getElementById('searchOverlay');
            if (overlay && overlay.classList.contains('active')) {
                closeSiteSearch();
                return;
            }
            const nav = document.getElementById('mainNav');
            if (nav && nav.classList.contains('active')) {
                setMobileMenuOpen(false);
            }
        });
    }
};

window.initHeaderChrome();

window.refreshScrollReveal = function () {
    document.documentElement.classList.add('js-reveal');
    const heroSelector = '.hero-section, #home, .page-hero-section, .page-hero, .admission-hero-section';
    const pieceSelector = [
        '.three-column-item', '.news-card', '.academics-text', '.admissions-banner-content', '.card',
        '.teacher-card', '.facility-card', '.facility-main-card', '.facility-feature-card', '.event-card',
        '.testimonial-card', '.testimonial-card-slide', '.value-card', '.school-life-card', '.sport-card',
        '.gallery-item', '.about-combined-column', '.point-item', '.curriculum-program-card',
        '.curriculum-benefit-card', '.about-achievement-item', '.section-header',
        '.school-bg-history-section', '.school-bg-journey-section', '.why-choose-image',
        '.sponsorship-level-card', '.sponsorship-step', '.success-story-card', '.sponsorship-cta-section',
        '.giveback-accordion-item', '.need-card', '.contact-card', '.admission-section',
        '.admission-sidebar-box', '.admission-contact-box', '.admission-events-box', '.activity-card',
        '.resource-card', '.resource-detail-section', '.person-card', '.club-item', '.content-reveal-card'
    ].join(', ');
    const nodes = [];

    function pushUnique(list, el) {
        if (!el || el.nodeType !== 1) return;
        if (el.closest(heroSelector + ', .gallery-lightbox, #imageModal')) return;
        for (let i = 0; i < list.length; i++) {
            if (list[i] === el) return;
        }
        list.push(el);
    }

    document.querySelectorAll('main > section').forEach(function (section) {
        if (section.matches(heroSelector)) return;
        const found = [];
        section.querySelectorAll(pieceSelector).forEach(function (piece) {
            pushUnique(found, piece);
        });
        section.querySelectorAll('[class]').forEach(function (el) {
            const isCard = Array.prototype.some.call(el.classList, function (name) {
                return /(^|-)card$/.test(name);
            });
            if (isCard) pushUnique(found, el);
        });
        section.querySelectorAll('div').forEach(function (parent) {
            if (parent.children.length < 1) return;
            if (found.some(function (piece) { return piece === parent; })) return;
            const inlineGrid = /display\s*:\s*grid/i.test(parent.getAttribute('style') || '');
            const gridClass = typeof parent.className === 'string' && Array.prototype.some.call(parent.classList, function (name) {
                return /grid/i.test(name);
            });
            if (!inlineGrid && !gridClass) return;
            Array.prototype.forEach.call(parent.children, function (child) {
                if (!child.tagName || child.tagName === 'SCRIPT' || child.tagName === 'STYLE') return;
                if (found.some(function (piece) { return piece.contains(child) || child.contains(piece); })) return;
                pushUnique(found, child);
            });
        });
        const root = section.querySelector(':scope > .container') || section;
        Array.prototype.forEach.call(root.children, function (child) {
            if (!child.tagName || child.tagName === 'SCRIPT' || child.tagName === 'STYLE') return;
            if (found.some(function (piece) { return piece === child || child.contains(piece) || piece.contains(child); })) return;
            const text = (child.textContent || '').replace(/\s+/g, ' ').trim();
            if (text.length < 12 && !child.querySelector('img, form, video, iframe')) return;
            pushUnique(found, child);
        });
        if (!found.length) pushUnique(found, root);
        found.forEach(function (el, index) { nodes.push([el, index]); });
    });
    if (!window.__revealObserver) {
        window.__revealObserver = new IntersectionObserver(function (entries) {
            entries.forEach(function (entry) {
                if (!entry.isIntersecting) return;
                entry.target.classList.add('is-visible');
                entry.target.dataset.revealed = '1';
                window.__revealObserver.unobserve(entry.target);
            });
        }, { threshold: 0.05, rootMargin: '0px 0px -24px 0px' });
        if (!window.__revealLater) {
            window.__revealLater = true;
            setTimeout(window.refreshScrollReveal, 900);
            setTimeout(window.refreshScrollReveal, 2200);
        }
    }
    nodes.forEach(function (pair) {
        const el = pair[0];
        const index = pair[1];
        if (!el || el.dataset.revealed === '1') return;
        if (!el.classList.contains('reveal-on-scroll')) {
            el.classList.add('reveal-on-scroll');
            el.style.transitionDelay = Math.min(index, 3) * 45 + 'ms';
        }
        const rect = el.getBoundingClientRect();
        const alreadyOnScreen = rect.height > 0 && rect.top < window.innerHeight * 0.72 && rect.bottom > 40;
        if (alreadyOnScreen) {
            el.classList.add('is-visible');
            el.dataset.revealed = '1';
            window.__revealObserver.unobserve(el);
        } else {
            window.__revealObserver.observe(el);
        }
    });
    document.querySelectorAll('main img').forEach(function (img) {
        if (img.closest('.hero-section, .page-hero-section, .page-hero, .admission-hero-section, #home')) return;
        if (!img.getAttribute('loading')) img.setAttribute('loading', 'lazy');
        img.setAttribute('decoding', 'async');
    });
};

function colorChannel(value) {
    const channel = value / 255;
    return channel <= 0.03928 ? channel / 12.92 : Math.pow((channel + 0.055) / 1.055, 2.4);
}

function colorContrast(foreground, background) {
    const read = function (hex) {
        const raw = String(hex || '').trim().replace('#', '');
        const full = raw.length === 3 ? raw.split('').map(function (part) { return part + part; }).join('') : raw;
        if (!/^[0-9a-fA-F]{6}$/.test(full)) return null;
        return [parseInt(full.slice(0, 2), 16), parseInt(full.slice(2, 4), 16), parseInt(full.slice(4, 6), 16)];
    };
    const front = read(foreground);
    const back = read(background);
    if (!front || !back) return 0;
    const luminance = function (rgb) {
        return 0.2126 * colorChannel(rgb[0]) + 0.7152 * colorChannel(rgb[1]) + 0.0722 * colorChannel(rgb[2]);
    };
    const lighter = Math.max(luminance(front), luminance(back));
    const darker = Math.min(luminance(front), luminance(back));
    return (lighter + 0.05) / (darker + 0.05);
}

function applySavedAppearance() {
    const pageSections = {
        'index.html': 'index',
        'about.html': 'about',
        'activities.html': 'activities',
        'events.html': 'events',
        'admission.html': 'admission',
        'announcements.html': 'announcements',
        'clubs.html': 'clubs',
        'contact.html': 'contact',
        'curriculum.html': 'curriculum',
        'facilities.html': 'facilities',
        'gallery.html': 'gallery',
        'give-back.html': 'give-back',
        'news.html': 'news',
        'parents.html': 'parents',
        'people-behind-school.html': 'people-behind-school',
        'resources.html': 'resources',
        'school-background.html': 'school-background',
        'sponsorship.html': 'sponsorship',
        'teachers.html': 'teachers',
        'testimonials.html': 'testimonials'
    };

    function paintBannerLine(record) {
        if (!record) return;
        const nodes = document.querySelectorAll('.page-hero-subtitle, .page-hero-caption');
        if (!nodes.length) return;
        const color = /^#[0-9A-Fa-f]{6}$/.test(record.subtitle_color || '') ? record.subtitle_color : '';
        const allowed = ['', 'Georgia, serif', "Georgia, 'Times New Roman', serif", "'Palatino Linotype', Palatino, serif", 'Lora, serif', "'Playfair Display', serif", 'Merriweather, Georgia, serif', "'Libre Baskerville', Georgia, serif", "'Cormorant Garamond', Georgia, serif", "Inter, 'Segoe UI', sans-serif", "Nunito, 'Segoe UI', sans-serif", "Montserrat, 'Segoe UI', sans-serif", "Poppins, 'Segoe UI', sans-serif", "'DM Sans', 'Segoe UI', sans-serif", "'Trebuchet MS', sans-serif", "'Trebuchet MS', 'Segoe UI', sans-serif", 'Verdana, Geneva, sans-serif', "'Segoe UI', Tahoma, sans-serif", "'Courier New', Courier, monospace", 'Impact, Haettenschweiler, sans-serif'];
        const font = allowed.indexOf(record.subtitle_font || '') !== -1 ? (record.subtitle_font || '') : '';
        const size = parseInt(record.subtitle_size, 10);
        const weight = parseInt(record.subtitle_weight, 10);
        nodes.forEach(function (el) {
            if (color) el.style.color = color;
            if (font) el.style.fontFamily = font;
            if (size >= 14 && size <= 72) el.style.fontSize = size + 'px';
            if ([300, 400, 600, 700].indexOf(weight) !== -1) el.style.fontWeight = String(weight);
        });
    }

    function safeSiteFont(value) {
        const allowed = ['Georgia, serif', "Georgia, 'Times New Roman', serif", "'Palatino Linotype', Palatino, serif", 'Lora, serif', "'Playfair Display', serif", 'Merriweather, Georgia, serif', "'Libre Baskerville', Georgia, serif", "'Cormorant Garamond', Georgia, serif", "Inter, 'Segoe UI', sans-serif", "Nunito, 'Segoe UI', sans-serif", "Montserrat, 'Segoe UI', sans-serif", "Poppins, 'Segoe UI', sans-serif", "'DM Sans', 'Segoe UI', sans-serif", "'Trebuchet MS', sans-serif", "'Trebuchet MS', 'Segoe UI', sans-serif", 'Verdana, Geneva, sans-serif', "'Segoe UI', Tahoma, sans-serif", "'Courier New', Courier, monospace", 'Impact, Haettenschweiler, sans-serif'];
        return allowed.indexOf(value || '') !== -1 ? value : '';
    }

    function paintType(el, record, role) {
        if (!el || !record || !role) return;
        const font = safeSiteFont(record[role + '_font']);
        const size = parseInt(record[role + '_size'], 10);
        const weight = parseInt(record[role + '_weight'], 10);
        if (font) el.style.fontFamily = font;
        if (size >= 12 && size <= 96) el.style.fontSize = size + 'px';
        if ([300, 400, 600, 700].indexOf(weight) !== -1) el.style.fontWeight = String(weight);
    }

    function fontDeclaration(record, role) {
        if (!record || !role) return '';
        const font = safeSiteFont(record[role + '_font']);
        const size = parseInt(record[role + '_size'], 10);
        const weight = parseInt(record[role + '_weight'], 10);
        let css = '';
        if (font) css += 'font-family:' + font + ' !important;';
        if (size >= 12 && size <= 96) css += 'font-size:' + size + 'px !important;';
        if ([300, 400, 600, 700].indexOf(weight) !== -1) css += 'font-weight:' + weight + ' !important;';
        return css;
    }

    function upsertStyle(id, css) {
        let node = document.getElementById(id);
        if (!css) {
            if (node) node.textContent = '';
            return;
        }
        if (!node) {
            node = document.createElement('style');
            node.id = id;
            document.head.appendChild(node);
        }
        node.textContent = css;
    }

    function paint(record) {
        if (!record || !record.primary_color) return;
        const root = document.documentElement;
        root.style.setProperty('--primary-color', record.primary_color);
        if (record.secondary_color) root.style.setProperty('--secondary-color', record.secondary_color);
        if (record.text_color) root.style.setProperty('--text-color', record.text_color);
        if (record.background_color && String(record.background_color).toLowerCase() !== '#ffffff') {
            document.body.style.backgroundColor = record.background_color;
        }
    }

    const file = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    function readApiCache(key) {
        try {
            const saved = JSON.parse(sessionStorage.getItem(key) || 'null');
            if (saved && saved.t && saved.d && Date.now() - saved.t < 300000) return saved.d;
        } catch (e) {}
        return null;
    }
    function writeApiCache(key, data) {
        try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), d: data })); } catch (e) {}
    }
    const cachedColors = readApiCache('sjs_colors_v2');
    const colorRequest = cachedColors
        ? Promise.resolve(cachedColors)
        : fetch('/api/content/website-colors.php', { credentials: 'same-origin' })
            .then(function (response) { return response.ok ? response.json() : null; })
            .then(function (payload) { if (payload) writeApiCache('sjs_colors_v2', payload); return payload; });
    colorRequest
        .then(function (payload) {
            const rows = payload && Array.isArray(payload.data) ? payload.data : (Array.isArray(payload) ? payload : []);
            const byName = {};
            rows.forEach(function (row) {
                if (row && row.section_name) byName[row.section_name] = row;
            });
            const pageRecord = byName[pageSections[file] || ''];
            paint(pageRecord);
            paintPageFonts(pageRecord);
            paintBannerLine(pageRecord);
            document.querySelectorAll('.site-header, .header-main').forEach(function (el) {
                el.style.backgroundColor = 'transparent';
                el.style.boxShadow = 'none';
            });
            const header = byName.header;
            if (header && header.text_color) {
                document.querySelectorAll('.header-top').forEach(function (el) {
                    el.style.color = header.text_color;
                });
            }
            const buttons = byName.buttons;
            if (buttons && buttons.primary_color) {
                document.querySelectorAll('.btn-primary').forEach(function (el) {
                    if (el.closest('.sponsorship-cta-section')) return;
                    el.style.background = buttons.primary_color;
                    el.style.borderColor = buttons.primary_color;
                    paintType(el, buttons, 'primary');
                });
            }
            const coreValues = byName['core-values'];
            if (coreValues) {
                const root = document.documentElement;
                const cardColor = coreValues.background_color || '#800020';
                if (coreValues.background_color) root.style.setProperty('--core-values-card', coreValues.background_color);
                const chosenText = coreValues.text_color || '';
                const readableText = colorContrast(chosenText, cardColor) >= 4.5 ? chosenText : (colorContrast('#ffffff', cardColor) >= colorContrast('#1f2937', cardColor) ? '#ffffff' : '#1f2937');
                root.style.setProperty('--core-values-text', readableText);
                if (coreValues.primary_color) root.style.setProperty('--core-values-title', coreValues.primary_color);
                if (coreValues.hover_color) root.style.setProperty('--core-values-hover', coreValues.hover_color);
                document.querySelectorAll('.values-title').forEach(function (el) { paintType(el, coreValues, 'primary'); });
                document.querySelectorAll('.value-card-item').forEach(function (el) { paintType(el, coreValues, 'text'); });
                const valueHover = fontDeclaration(coreValues, 'hover');
                upsertStyle('core-values-hover-font', valueHover ? '.value-card-item:hover{' + valueHover + '}' : '');
            }
            function paintEls(selector, record, prop, key) {
                if (!record || !record[key]) return;
                const value = record[key];
                const skipFill = prop === 'backgroundColor' && String(value).toLowerCase() === '#ffffff';
                const roles = { primary_color: 'primary', text_color: 'text', accent_color: 'accent', secondary_color: 'secondary', hover_color: 'hover' };
                document.querySelectorAll(selector).forEach(function (el) {
                    if (!skipFill) el.style[prop] = value;
                    if (prop === 'color') paintType(el, record, roles[key] || '');
                });
            }
            function paintPageFonts(record) {
                if (!record) return;
                document.querySelectorAll('main h1.page-hero-title, main h2, main h3, main .section-title').forEach(function (el) {
                    if (el.closest('.hero-section')) return;
                    paintType(el, record, 'primary');
                });
                document.querySelectorAll('main p, main li').forEach(function (el) {
                    if (el.closest('.hero-section, .page-hero-section')) return;
                    paintType(el, record, 'text');
                });
                const hoverCss = fontDeclaration(record, 'secondary');
                upsertStyle('page-button-hover-font', hoverCss ? 'main .btn:hover, main a.btn:hover{' + hoverCss + '}' : '');
            }
            paintEls('.header-top', header, 'backgroundColor', 'primary_color');
            paintEls('.header-top .contact-item, .header-top .top-nav-link', header, 'color', 'text_color');
            const whyChoose = byName['why-choose'];
            paintEls('#home-why h2, #about-why .why-choose-text h2', whyChoose, 'color', 'primary_color');
            paintEls('#home-why .point-item p, #about-why .point-item p', whyChoose, 'color', 'text_color');
            paintEls('#home-why .point-dot, #about-why .point-dot', whyChoose, 'backgroundColor', 'accent_color');
            paintEls('#home-why, #about-why', whyChoose, 'backgroundColor', 'background_color');
            if (whyChoose && whyChoose.hover_color) {
                document.querySelectorAll('#home-why, #about-why').forEach(function (el) {
                    el.style.setProperty('--why-hover', whyChoose.hover_color);
                });
            }
            if (whyChoose) {
                const whyHover = fontDeclaration(whyChoose, 'hover');
                upsertStyle('why-hover-font', whyHover ? '#home-why .point-item p:hover, #about-why .point-item p:hover{' + whyHover + '}' : '');
            }
            const academicsColors = byName.academics;
            paintEls('#academicsTitle', academicsColors, 'color', 'primary_color');
            paintEls('#academicsDescription, #academicsMotto, #academicsStats .stat-label', academicsColors, 'color', 'text_color');
            paintEls('#home-academics .stat-number', academicsColors, 'color', 'accent_color');
            paintEls('#home-academics', academicsColors, 'backgroundColor', 'background_color');
            const visionColors = byName['vision-mission'];
            paintEls('#home-vision .mission-card .vision-mission-title', visionColors, 'color', 'primary_color');
            paintEls('#home-vision .mission-card .vision-mission-text', visionColors, 'color', 'text_color');
            paintEls('#home-vision', visionColors, 'backgroundColor', 'background_color');
            const sponsorshipCta = byName['sponsorship-cta'];
            if (sponsorshipCta) {
                document.querySelectorAll('.sponsorship-cta-section').forEach(function (section) {
                    if (section.dataset.ctaFromContent === '1') return;
                    const bg = sponsorshipCta.background_color || '#800020';
                    const titleColor = sponsorshipCta.primary_color || '#ffffff';
                    const subtitleColor = sponsorshipCta.text_color || '#ffffff';
                    const applyBg = sponsorshipCta.accent_color || '#ffffff';
                    const sponsorBg = sponsorshipCta.secondary_color || '#6B0000';
                    const btnText = sponsorshipCta.hover_color || '#800020';
                    section.style.setProperty('--cta-bg', bg);
                    section.style.setProperty('--cta-title', titleColor);
                    section.style.setProperty('--cta-subtitle', subtitleColor);
                    section.style.setProperty('--cta-apply-bg', applyBg);
                    section.style.setProperty('--cta-apply-fg', btnText);
                    section.style.setProperty('--cta-sponsor-bg', sponsorBg);
                    section.style.setProperty('--cta-sponsor-fg', '#ffffff');
                    section.style.background = bg;
                    const titleEl = section.querySelector('.sponsorship-cta-title');
                    const subtitleEl = section.querySelector('.sponsorship-cta-subtitle');
                    const applyBtn = section.querySelector('.sponsorship-cta-btn-apply');
                    const sponsorBtn = section.querySelector('.sponsorship-cta-btn-sponsor');
                    if (titleEl) {
                        titleEl.style.color = titleColor;
                        paintType(titleEl, sponsorshipCta, 'primary');
                    }
                    if (subtitleEl) {
                        subtitleEl.style.color = subtitleColor;
                        paintType(subtitleEl, sponsorshipCta, 'text');
                    }
                    if (applyBtn) {
                        applyBtn.style.background = applyBg;
                        applyBtn.style.color = btnText;
                        paintType(applyBtn, sponsorshipCta, 'accent');
                    }
                    if (sponsorBtn) {
                        sponsorBtn.style.background = sponsorBg;
                        sponsorBtn.style.color = '#ffffff';
                        paintType(sponsorBtn, sponsorshipCta, 'secondary');
                    }
                });
            }
            paintBannerLine(pageRecord);
        })
        .catch(function () {});

    const cachedButtons = readApiCache('sjs_buttons_json');
    const buttonRequest = cachedButtons
        ? Promise.resolve(cachedButtons)
        : fetch('/api/content/button-settings.php', { credentials: 'same-origin' })
            .then(function (response) { return response.ok ? response.json() : null; })
            .then(function (payload) { if (payload) writeApiCache('sjs_buttons_json', payload); return payload; });
    buttonRequest
        .then(function (payload) {
            const settings = payload && payload.settings;
            if (!settings || !settings.primary_button_color) return;
            document.querySelectorAll('.btn-primary').forEach(function (el) {
                if (el.closest('.sponsorship-cta-section')) return;
                el.style.background = settings.primary_button_color;
                el.style.borderColor = settings.primary_button_color;
            });
        })
        .catch(function () {});
}

// Mobile Menu Toggle and Search
document.addEventListener('DOMContentLoaded', function() {
    window.initHeaderChrome();
    applySavedAppearance();
    setTimeout(applySavedAppearance, 1200);
    setTimeout(applySavedAppearance, 2800);

    window.refreshScrollReveal();

    // Smooth scroll for in-page anchors only (not empty # dropdowns)
    document.querySelectorAll('a[href^="#"]').forEach(anchor => {
        const href = anchor.getAttribute('href');
        if (!href || href === '#') return;
        anchor.addEventListener('click', function (e) {
            const target = document.querySelector(this.getAttribute('href'));
            if (!target) return;
            e.preventDefault();
            target.scrollIntoView({
                behavior: 'smooth',
                block: 'start'
            });
        });
    });
    
    // Smooth animated scroll used by Back to Top
    window.smoothScrollToTop = function smoothScrollToTop() {
        if (window.__backToTopAnimating) return;
        const start = window.pageYOffset || document.documentElement.scrollTop || document.body.scrollTop || 0;
        if (start <= 0) return;

        const prefersReduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
        if (prefersReduced) {
            window.scrollTo(0, 0);
            return;
        }

        // Duration scales with distance so long pages still feel smooth, not abrupt
        const duration = Math.min(1400, Math.max(550, Math.round(start * 0.45)));
        const startTime = performance.now();
        window.__backToTopAnimating = true;

        const easeOutCubic = function(t) {
            return 1 - Math.pow(1 - t, 3);
        };

        const step = function(now) {
            const progress = Math.min(1, (now - startTime) / duration);
            const y = Math.round(start * (1 - easeOutCubic(progress)));
            window.scrollTo(0, y);
            if (progress < 1) {
                requestAnimationFrame(step);
            } else {
                window.scrollTo(0, 0);
                window.__backToTopAnimating = false;
            }
        };
        requestAnimationFrame(step);
    };

    // Ensure a single Back to Top button exists on every content page
    window.ensureBackToTopButton = function ensureBackToTopButton() {
        const existing = Array.from(document.querySelectorAll('#backToTop, .back-to-top'));
        let button = existing[0] || null;

        // Remove accidental duplicates from footer/page markup
        existing.slice(1).forEach(function(node) {
            if (node && node.parentNode) node.parentNode.removeChild(node);
        });

        if (!button) {
            button = document.createElement('button');
            button.id = 'backToTop';
            button.type = 'button';
            button.className = 'back-to-top';
            button.setAttribute('aria-label', 'Back to top');
            button.innerHTML = '<svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><line x1="12" y1="19" x2="12" y2="5"></line><polyline points="5 12 12 5 19 12"></polyline></svg>';
            document.body.appendChild(button);
        } else {
            button.id = 'backToTop';
            button.classList.add('back-to-top');
            button.setAttribute('aria-label', 'Back to top');
            if (button.parentElement !== document.body) {
                document.body.appendChild(button);
            }
        }
        return button;
    };

    // Back to Top Button (creates itself if footer has not injected it yet)
    window.initBackToTop = function initBackToTop() {
        const backToTopButton = window.ensureBackToTopButton();
        if (!backToTopButton || backToTopButton.dataset.bound === '1') return;
        backToTopButton.dataset.bound = '1';

        const syncVisibility = function() {
            const y = window.pageYOffset || document.documentElement.scrollTop || 0;
            if (y > 280) {
                backToTopButton.classList.add('show');
            } else {
                backToTopButton.classList.remove('show');
            }
        };

        window.addEventListener('scroll', syncVisibility, { passive: true });
        window.addEventListener('resize', syncVisibility, { passive: true });
        backToTopButton.addEventListener('click', function(e) {
            e.preventDefault();
            e.stopPropagation();
            window.smoothScrollToTop();
        });
        syncVisibility();
    };
    window.initBackToTop();
    // Re-check in case the footer replaces the placeholder later
    setTimeout(window.initBackToTop, 300);
    setTimeout(window.initBackToTop, 1200);
    setTimeout(window.initBackToTop, 2500);
    
    // Smooth page transitions
    
    // Form submissions with AJAX
    const forms = document.querySelectorAll('form[data-ajax]');
    forms.forEach(form => {
        form.addEventListener('submit', handleAjaxFormSubmit);
    });
    
    // Smooth page load
    
    // Create dynamic snowflakes
    function createSnowflakes() {
        const snowflakeContainers = document.querySelectorAll('.snowflakes, .snowflakes-light, .snowflakes-footer');
        
        snowflakeContainers.forEach(container => {
            const isLight = container.classList.contains('snowflakes-light');
            const isFooter = container.classList.contains('snowflakes-footer');
            const count = isLight || isFooter ? 15 : 30;
            const color = isLight ? 'rgba(128,0,32,0.2)' : isFooter ? 'rgba(255,255,255,0.4)' : 'rgba(255,255,255,0.6)';
            
            for (let i = 0; i < count; i++) {
                const snowflake = document.createElement('div');
                snowflake.innerHTML = '❄';
                snowflake.style.cssText = `
                    position: absolute;
                    font-size: ${Math.random() * 10 + 12}px;
                    color: ${color};
                    left: ${Math.random() * 100}%;
                    top: ${Math.random() * 100}%;
                    animation: snowflake-float ${Math.random() * 10 + 10}s linear infinite;
                    animation-delay: ${Math.random() * 5}s;
                    pointer-events: none;
                    z-index: 1;
                `;
                container.appendChild(snowflake);
            }
        });
    }
    
    createSnowflakes();
    
    // Testimonials continuous slider
    const testimonialsSlider = document.getElementById('testimonialsSlider');
    if (testimonialsSlider) {
        // Pause animation on hover
        testimonialsSlider.addEventListener('mouseenter', function() {
            this.style.animationPlayState = 'paused';
        });
        
        testimonialsSlider.addEventListener('mouseleave', function() {
            this.style.animationPlayState = 'running';
        });
    }
    
    // Wire any Newsletter nav links, even if they were rendered without onclick
    window.wireNewsletterLinks = function wireNewsletterLinks() {
        const links = document.querySelectorAll('a');
        links.forEach(function(link) {
            const text = (link.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
            const href = (link.getAttribute('href') || '').toLowerCase();
            const isNewsletter = text === 'newsletter' || href.indexOf('newsletter') !== -1 || link.classList.contains('newsletter-link');
            if (!isNewsletter) return;
            if (link.dataset.newsletterBound === '1') return;
            link.dataset.newsletterBound = '1';
            link.setAttribute('href', '#');
            link.addEventListener('click', function(e) {
                e.preventDefault();
                e.stopPropagation();
                window.openNewsletterModal();
                return false;
            });
        });
    };

    // Create modal early and keep Newsletter links wired after header/footer updates
    window.ensureNewsletterModal();
    window.wireNewsletterLinks();
    setTimeout(window.wireNewsletterLinks, 300);
    setTimeout(window.wireNewsletterLinks, 1200);
    setTimeout(window.wireNewsletterLinks, 2500);

    document.addEventListener('click', function(e) {
        if (e.target.closest('#newsletterClose') || e.target.closest('#newsletterCancel') || e.target.closest('.newsletter-modal-overlay')) {
            window.closeNewsletterModal();
            return;
        }

        // Fallback: catch Newsletter clicks even on freshly rendered nav
        const link = e.target.closest('a');
        if (!link) return;
        const text = (link.textContent || '').replace(/\s+/g, ' ').trim().toLowerCase();
        if (text === 'newsletter' || link.classList.contains('newsletter-link')) {
            e.preventDefault();
            e.stopPropagation();
            window.openNewsletterModal();
        }
    }, true);

    document.addEventListener('submit', function(e) {
        const form = e.target;
        if (!form || (form.id !== 'newsletterForm' && form.id !== 'footerSubscribeForm')) return;
        e.preventDefault();
        const emailInput = form.querySelector('#newsletterEmail, input[name="email"]');
        const nameInput = form.querySelector('#newsletterName, input[name="name"]');
        const email = emailInput ? emailInput.value.trim() : '';
        const name = nameInput ? nameInput.value.trim() : '';
        if (!email) {
            alert('Please enter your email address.');
            return;
        }

        fetch('api/forms/newsletter-subscription.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            credentials: 'same-origin',
            body: JSON.stringify({ email: email, name: name })
        })
        .then(function(response) { return response.json(); })
        .then(function(data) {
            if (data.error) {
                alert(data.error);
            } else {
                alert(data.message || 'Successfully subscribed to newsletter!');
                form.reset();
                if (form.id === 'newsletterForm') window.closeNewsletterModal();
            }
        })
        .catch(function(error) {
            console.error('Error:', error);
            alert('An error occurred. Please try again.');
        });
    });
    
    // Give Back Accordion (only for .accordion-item, not .giveback-accordion-item)
    document.querySelectorAll('.accordion-item .accordion-header').forEach(header => {
        // Skip if it's part of giveback accordion
        if (header.closest('.giveback-accordion-item')) {
            return;
        }
        
        header.addEventListener('click', function() {
            const accordionItem = this.closest('.accordion-item');
            const isActive = accordionItem.classList.contains('active');
            
            // Close all accordions
            document.querySelectorAll('.accordion-item').forEach(item => {
                item.classList.remove('active');
            });
            
            // Toggle current accordion
            if (!isActive) {
                accordionItem.classList.add('active');
            }
        });
    });
});

/**
 * Handle AJAX form submission
 */
function handleAjaxFormSubmit(e) {
    e.preventDefault();
    
    const form = e.target;
    const formData = new FormData(form);
    const action = form.getAttribute('action') || form.dataset.action;
    const method = form.getAttribute('method') || 'POST';
    
    // Show loading state
    const submitBtn = form.querySelector('button[type="submit"]');
    const originalText = submitBtn ? submitBtn.textContent : '';
    if (submitBtn) {
        submitBtn.disabled = true;
        submitBtn.textContent = 'Submitting...';
    }
    
    // Convert FormData to JSON if needed
    const data = {};
    formData.forEach((value, key) => {
        data[key] = value;
    });
    
    fetch(action, {
        method: method,
        headers: {
            'Content-Type': 'application/json',
        },
        body: JSON.stringify(data)
    })
    .then(response => response.json())
    .then(data => {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = originalText;
        }
        
        if (data.error) {
            showMessage(data.error, 'error');
        } else {
            showMessage(data.message || 'Form submitted successfully!', 'success');
            form.reset();
        }
    })
    .catch(error => {
        if (submitBtn) {
            submitBtn.disabled = false;
            submitBtn.textContent = originalText;
        }
        showMessage('An error occurred. Please try again.', 'error');
        console.error('Form submission error:', error);
    });
}

/**
 * Show message to user
 */
function showMessage(message, type = 'info') {
    // Suppress "Fatal error" messages globally - never show them to users
    if (type === 'error' && message && (message.toLowerCase().includes('fatal error') || message.toLowerCase().includes('server error: fatal'))) {
        console.error('Fatal error suppressed from message:', message);
        return; // Don't show the message
    }
    
    // Remove existing messages
    const existing = document.querySelector('.message-alert');
    if (existing) {
        existing.remove();
    }
    
    // Create message element
    const messageEl = document.createElement('div');
    messageEl.className = `message-alert message-${type}`;
    messageEl.textContent = message;
    messageEl.style.cssText = `
        position: fixed;
        top: 20px;
        right: 20px;
        padding: 15px 20px;
        background: ${type === 'error' ? '#dc3545' : type === 'success' ? '#28a745' : '#17a2b8'};
        color: white;
        border-radius: 4px;
        box-shadow: 0 4px 6px rgba(0,0,0,0.1);
        z-index: 10000;
        animation: slideIn 0.3s ease-out;
    `;
    
    document.body.appendChild(messageEl);
    
    // Auto remove after 5 seconds
    setTimeout(() => {
        messageEl.style.animation = 'slideOut 0.3s ease-out';
        setTimeout(() => messageEl.remove(), 300);
    }, 5000);
}

/**
 * API Helper Functions
 */
const API = {
    baseURL: '/api',
    
    async request(endpoint, options = {}) {
        const url = `${this.baseURL}${endpoint}`;
        const defaultOptions = {
            headers: {
                'Content-Type': 'application/json',
            }
        };
        
        const config = { ...defaultOptions, ...options };
        
        try {
            const response = await fetch(url, config);
            const data = await response.json();
            
            if (!response.ok) {
                throw new Error(data.error || 'Request failed');
            }
            
            return data;
        } catch (error) {
            console.error('API request error:', error);
            throw error;
        }
    },
    
    async get(endpoint) {
        return this.request(endpoint, { method: 'GET' });
    },
    
    async post(endpoint, data) {
        return this.request(endpoint, {
            method: 'POST',
            body: JSON.stringify(data)
        });
    },
    
    async put(endpoint, data) {
        return this.request(endpoint, {
            method: 'PUT',
            body: JSON.stringify(data)
        });
    },
    
    async delete(endpoint) {
        return this.request(endpoint, { method: 'DELETE' });
    }
};

// Export for use in other scripts
window.API = API;
window.showMessage = showMessage;
