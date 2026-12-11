/**
 * Static Pages Helper
 * Provides default data and utilities for HTML pages
 */

if (typeof window.setSiteFavicon !== 'function') {
    window.setSiteFavicon = function(url) {
        if (!url) return;
        const clean = String(url).trim();
        if (!clean || clean.indexOf('data:') === 0) return;
        const path = clean.split('?')[0].split('#')[0];
        const ext = (path.split('.').pop() || '').toLowerCase();
        const type = ext === 'svg' ? 'image/svg+xml'
            : (ext === 'ico' ? 'image/x-icon'
            : (ext === 'jpg' || ext === 'jpeg' ? 'image/jpeg'
            : (ext === 'webp' ? 'image/webp'
            : (ext === 'gif' ? 'image/gif' : 'image/png'))));
        const href = clean + (clean.indexOf('?') >= 0 ? '&' : '?') + 'v=' + Date.now();
        document.querySelectorAll('link[rel="icon"], link[rel="shortcut icon"], link[rel="apple-touch-icon"]').forEach(function(el) {
            if (el.parentNode) el.parentNode.removeChild(el);
        });
        [['icon', type], ['shortcut icon', type], ['apple-touch-icon', '']].forEach(function(pair) {
            const link = document.createElement('link');
            link.rel = pair[0];
            if (pair[1]) link.type = pair[1];
            link.href = href;
            document.head.appendChild(link);
        });
    };
}

const StaticPages = {
    // Default branding data
    branding: {
        school_name: '',
        logo: '',
        favicon: ''
    },

    footerContent: {
        copyright_text: ''
    },
    quickLinks: [],
    hours: [],
    socialMedia: [],
    
    // Contact details come from the saved site record. Nothing is invented here.
    contactInfo: {
        email: '',
        phone: '',
        address: ''
    },
    
    // Default navigation - EXACT match to original header.php
    navigation: [
        { label: 'Home', url: 'index.html' },
        { 
            label: 'Who We Are', 
            url: '#',
            children: [
                { label: 'About Us', url: 'about.html' },
                { label: 'School Background', url: 'school-background.html' },
                { label: 'Meet Our Staff', url: 'teachers.html' },
                { label: 'Testimonials', url: 'testimonials.html' },
                { label: 'School Gallery', url: 'gallery.html' },
                { label: 'Newsletter', url: '#', onclick: 'openNewsletterModal' }
            ]
        },
        {
            label: 'School Life',
            url: '#',
            children: [
                { label: 'Events', url: 'events.html' },
                { label: 'Clubs', url: 'clubs.html' },
                { label: 'School Facilities', url: 'facilities.html' }
            ]
        },
        {
            label: 'Support Our Work',
            url: '#',
            children: [
                { label: 'Sponsorship', url: 'sponsorship.html' },
                { label: 'Give Back', url: 'give-back.html' },
                { label: 'People Behind the School', url: 'people-behind-school.html' },
                { label: 'Parent Portal', url: 'parents.html' },
                { label: 'Resources', url: 'resources.html' }
            ]
        },
        { label: 'Contact', url: 'contact.html' }
    ],
    
    applyBrandingChrome() {
        const branding = this.branding || {};
        if (branding.school_name) {
            const base = document.title.replace(/\s*-\s*Home$/i, '').trim();
            if (!base || /excellence academy|sjs/i.test(base) || base === branding.school_name) {
                document.title = `${branding.school_name} - Home`;
            } else if (!document.title.includes(branding.school_name)) {
                if (/home/i.test(document.title) || !document.title.trim()) {
                    document.title = `${branding.school_name} - Home`;
                }
            }
        }
        if (typeof window.applyBrandingChromeNow === 'function') {
            window.applyBrandingChromeNow(branding);
            return;
        }
        if (branding.favicon && typeof window.setSiteFavicon === 'function') {
            window.setSiteFavicon(branding.favicon);
        }
        if (branding.font_family) {
            document.documentElement.style.setProperty('--font-family', branding.font_family);
            document.body.style.fontFamily = branding.font_family;
        }
        if (branding.primary_color) {
            document.documentElement.style.setProperty('--primary-color', branding.primary_color);
        }
        if (branding.secondary_color) {
            document.documentElement.style.setProperty('--secondary-color', branding.secondary_color);
        }
        if (typeof window.saveBrandingChrome === 'function') {
            window.saveBrandingChrome(branding);
        }
    },
    
    // Render header HTML
    renderHeader() {
        const branding = this.branding;
        const contact = this.contactInfo;
        
        return `
            <header class="site-header" id="mainHeader">
                <div class="header-top">
                    <div class="container">
                        <div class="header-top-content">
                            <div class="contact-info">
                                ${contact.email ? `<a href="mailto:${contact.email}" class="contact-item">
                                    <span class="contact-icon">
                                        <svg class="icon-mail" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#60a5fa" stroke-width="2">
                                            <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                                            <polyline points="22,6 12,13 2,6"></polyline>
                                        </svg>
                                    </span>
                                    <span>${contact.email}</span>
                                </a>` : ''}
                                ${contact.phone ? `<a href="tel:${contact.phone}" class="contact-item">
                                    <span class="contact-icon">
                                        <svg class="icon-phone" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="#4ade80" stroke-width="2">
                                            <path d="M22 16.92v3a2 2 0 0 1-2.18 2 19.79 19.79 0 0 1-8.63-3.07 19.5 19.5 0 0 1-6-6 19.79 19.79 0 0 1-3.07-8.67A2 2 0 0 1 4.11 2h3a2 2 0 0 1 2 1.72 12.84 12.84 0 0 0 .7 2.81 2 2 0 0 1-.45 2.11L8.09 9.91a16 16 0 0 0 6 6l1.27-1.27a2 2 0 0 1 2.11-.45 12.84 12.84 0 0 0 2.81.7A2 2 0 0 1 22 16.92z"></path>
                                        </svg>
                                    </span>
                                    <span>${contact.phone}</span>
                                </a>` : ''}
                            </div>
                            <nav class="top-nav-desktop">
                                ${this.renderNav(this.navigation, false)}
                            </nav>
                        </div>
                    </div>
                </div>
                <div class="header-main">
                    <div class="container">
                        <div class="header-content">
                            <div class="logo">
                                <a href="index.html" class="logo-link">
                                    ${branding.logo ? 
                                        `<img src="${branding.logo}" alt="${branding.school_name}" class="logo-image">` : 
                                        (branding.school_name ? `<div class="logo-placeholder"><span>${branding.school_name.charAt(0)}</span></div>` : '')
                                    }
                                </a>
                            </div>
                            <div class="header-actions">
                                <button type="button" class="search-button" id="searchButton" aria-label="Search">
                                    <svg class="search-icon" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="#2563eb" stroke-width="2">
                                        <circle cx="11" cy="11" r="8"></circle>
                                        <path d="m21 21-4.35-4.35"></path>
                                    </svg>
                                </button>
                                <button type="button" class="mobile-menu-toggle" id="mobileMenuToggle" aria-label="Menu" aria-expanded="false">
                                    <span class="menu-icon" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="4" y1="7" x2="20" y2="7"></line><line x1="4" y1="12" x2="20" y2="12"></line><line x1="4" y1="17" x2="20" y2="17"></line></svg></span>
                                    <span class="close-icon" style="display: none;" aria-hidden="true"><svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><line x1="6" y1="6" x2="18" y2="18"></line><line x1="18" y1="6" x2="6" y2="18"></line></svg></span>
                                </button>
                            </div>
                        </div>
                        <nav class="main-nav mobile-nav" id="mainNav">
                            ${this.renderNav(this.navigation, true)}
                        </nav>
                    </div>
                </div>
                ${this.renderSearchOverlay()}
            </header>
        `;
    },
    
    renderSearchOverlay() {
        return `
            <div class="search-overlay" id="searchOverlay">
                <div class="search-overlay-content">
                    <form class="search-form" id="searchForm">
                        <input type="text" id="searchInput" class="search-input" placeholder="Search pages..." autocomplete="off">
                        <button type="submit" class="search-submit" aria-label="Search">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <circle cx="11" cy="11" r="8"></circle>
                                <path d="m21 21-4.35-4.35"></path>
                            </svg>
                        </button>
                        <button type="button" class="search-close" id="searchClose" aria-label="Close search">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <line x1="18" y1="6" x2="6" y2="18"></line>
                                <line x1="6" y1="6" x2="18" y2="18"></line>
                            </svg>
                        </button>
                    </form>
                    <div class="search-results" id="searchResults">
                        <div class="search-placeholder">
                            <p>Start typing to search...</p>
                        </div>
                    </div>
                </div>
            </div>
        `;
    },

    pageUrl(url) {
        if (!url) return '#';
        return String(url).replace(/\.php(?=($|\?|#))/i, '.html');
    },

    renderNavLink(item, className) {
        const label = item.label || '';
        const url = this.pageUrl(item.url);
        if (item.onclick) {
            const handler = String(item.onclick).replace(/[^a-zA-Z0-9_]/g, '');
            return `<a href="#" class="${className}" onclick="event.preventDefault(); if (typeof window.${handler} === 'function') { window.${handler}(); } else { setTimeout(function(){ if (typeof window.${handler} === 'function') window.${handler}(); }, 50); } return false;">${label}</a>`;
        }
        return `<a href="${url}" class="${className}">${label}</a>`;
    },

    renderNav(items, isMobile) {
        return items.map(item => {
            if (item.children && item.children.length > 0) {
                const childHtml = item.children.map(child => {
                    if (child.onclick) {
                        return this.renderNavLink(child, '');
                    }
                    return `<a href="${this.pageUrl(child.url)}">${child.label}</a>`;
                }).join('');
                return `
                    <div class="${isMobile ? 'nav-dropdown' : 'top-nav-dropdown'}">
                        <a href="${this.pageUrl(item.url)}" class="${isMobile ? 'nav-link dropdown-trigger' : 'top-nav-link'}" ${isMobile ? 'role="button"' : ''}>
                            ${item.label}
                            <svg class="icon-chevron" width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
                                <polyline points="6 9 12 15 18 9"></polyline>
                            </svg>
                        </a>
                        <div class="${isMobile ? 'dropdown-menu' : 'top-dropdown-menu'}">
                            ${childHtml}
                        </div>
                    </div>
                `;
            } else {
                return this.renderNavLink(item, isMobile ? 'nav-link' : 'top-nav-link');
            }
        }).join('');
    },
    
    footerEscape(text) {
        return String(text == null ? '' : text)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    },

    footerDetails() {
        const raw = this.footerContent && this.footerContent.footer_details;
        if (!raw) return {};
        if (typeof raw === 'object') return raw;
        try { return JSON.parse(raw) || {}; } catch (error) { return {}; }
    },

    footerLines(value) {
        return String(value || '').split(/\r?\n/).map(function (line) { return line.trim(); }).filter(Boolean);
    },

    socialLabel(name, url) {
        const raw = String(name || '').trim();
        const link = String(url || '').toLowerCase();
        const short = raw.toLowerCase();
        if (/youtube|youtu\.be/.test(link) && /^(tube|yt|you|youtube)$/.test(short)) return 'YouTube';
        if (/instagram/.test(link) && /^(ig|insta|instagram)$/.test(short)) return 'Instagram';
        if (/facebook|fb\.com/.test(link) && /^(fb|facebook)$/.test(short)) return 'Facebook';
        if (/(twitter\.com|x\.com)/.test(link) && /^(x|twitter)$/.test(short)) return 'X';
        if (/tiktok/.test(link) && /^(tt|tiktok)$/.test(short)) return 'TikTok';
        if (/linkedin/.test(link) && short === 'linkedin') return 'LinkedIn';
        return raw || 'Social';
    },

    // Render footer HTML
    renderFooter() {
        const branding = this.branding;
        const contact = this.contactInfo || {};
        const details = this.footerDetails();
        const esc = (value) => this.footerEscape(value);

        const links = (this.quickLinks && this.quickLinks.length) ? this.quickLinks : [
            { label: 'About Us', url: 'about.html' },
            { label: 'Contact', url: 'contact.html' },
            { label: 'Clubs', url: 'clubs.html' },
            { label: 'Events', url: 'events.html' }
        ];
        const linkHtml = links.map(link => {
            if (typeof link === 'string') return `<li><a href="#">${esc(link)}</a></li>`;
            const label = link.label || link.title || link.name || 'Link';
            const url = this.pageUrl(link.url || link.href || '#');
            return `<li><a href="${esc(url)}">${esc(label)}</a></li>`;
        }).join('');
        const copyright = (this.footerContent && this.footerContent.copyright_text)
            ? this.footerContent.copyright_text
            : (branding.school_name ? `© ${branding.school_name}. All rights reserved.` : '');

        const logo = branding.logo || '';
        const schoolName = branding.school_name || '';
        const tagline = branding.tagline || '';
        const about = details.about || '';
        const campusName = details.campus_name || (contact.address ? 'Main campus' : '');
        const campusAddress = details.campus_address || contact.address || '';
        const poBox = details.po_box || '';
        const phones = this.footerLines(details.phones || contact.phone || '');
        const emails = this.footerLines(details.emails || contact.email || '');
        const whatsapp = String(details.whatsapp || '').trim();
        const credit = String(details.credit || '').trim();
        const officeTitle = details.office_heading || 'Head Office';
        const contactTitle = details.contact_heading || 'Contact Us';
        const linksTitle = details.links_heading || 'Quick Links';
        const connectTitle = details.connect_heading || 'Social Media';
        const hoursRows = (Array.isArray(this.hours) && this.hours.length) ? this.hours : [];
        const hoursHtml = hoursRows.map(row => {
            const day = row.day_range || row.day || row.category || '';
            const time = row.hours || row.time || '';
            if (!day && !time) return '';
            return `<li><span class="hours-day">${esc(day)}</span><span class="hours-time">${esc(time)}</span></li>`;
        }).join('');
        let social = Array.isArray(this.socialMedia) ? this.socialMedia.slice() : [];
        social = social.filter(item => item && item.is_active !== 0 && item.is_active !== '0' && item.is_active !== false);
        if (!social.length && this.footerContent && this.footerContent.social_links) {
            try {
                const extra = typeof this.footerContent.social_links === 'string'
                    ? JSON.parse(this.footerContent.social_links)
                    : this.footerContent.social_links;
                if (Array.isArray(extra)) social = extra;
            } catch (e) {}
        }
        if (!social.length) {
            social = [
                { platform: 'Facebook' },
                { platform: 'Instagram' },
                { platform: 'YouTube' },
                { platform: 'X' }
            ];
        }
        const socialHtml = social.map(item => {
            const rawName = String((item && (item.platform || item.name || item.label)) || 'Social').trim();
            const rawUrl = String((item && (item.url || item.link || item.href)) || '').trim();
            const name = this.socialLabel(rawName, rawUrl);
            const url = /^https?:\/\//i.test(rawUrl) ? rawUrl : '';
            if (!name) return '';
            if (url) {
                return `<li><a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${esc(name)}</a></li>`;
            }
            return `<li><span class="footer-social-row">${esc(name)}</span></li>`;
        }).join('');
        const addressHtml = esc(campusAddress).replace(/\n/g, '<br>');
        const phoneLinks = phones.map(phone => `<a href="tel:${esc(phone.replace(/\s/g, ''))}">${esc(phone)}</a>`).join('');
        const emailLinks = emails.map(email => `<a href="mailto:${esc(email)}">${esc(email)}</a>`).join('');
        const whatsappDigits = whatsapp.replace(/[^\d+]/g, '');
        const contactGroups = [
            phoneLinks ? `<div class="footer-contact-group"><span class="footer-contact-mark" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M22 16.9v3a2 2 0 0 1-2.2 2 19.8 19.8 0 0 1-8.6-3.1 19.5 19.5 0 0 1-6-6 19.8 19.8 0 0 1-3.1-8.7A2 2 0 0 1 4.1 2h3a2 2 0 0 1 2 1.7c.1.9.3 1.8.6 2.6a2 2 0 0 1-.5 2.1L8 9.6a16 16 0 0 0 6 6l1.2-1.2a2 2 0 0 1 2.1-.5c.8.3 1.7.5 2.6.6A2 2 0 0 1 22 16.9z"/></svg></span><div><span class="footer-kicker">Call us</span>${phoneLinks}</div></div>` : '',
            emailLinks ? `<div class="footer-contact-group"><span class="footer-contact-mark" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2"><path d="M4 4h16v16H4z"/><path d="m4 6 8 7 8-7"/></svg></span><div><span class="footer-kicker">Email us</span>${emailLinks}</div></div>` : '',
            whatsapp ? `<div class="footer-contact-group"><span class="footer-contact-mark is-whatsapp" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><path d="M12 2a10 10 0 0 0-8.7 15l-1 3.8 3.9-1A10 10 0 1 0 12 2zm5.7 14.1c-.2.7-1.3 1.2-2.1 1.4-.6.1-1.3.2-3.8-.8-3.2-1.3-5.3-4.5-5.4-4.7-.2-.2-1.4-1.9-1.4-3.6s.9-2.5 1.2-2.8c.3-.3.6-.4.8-.4h.6c.2 0 .4 0 .6.5l.8 2c.1.3.1.4 0 .6l-.4.6c-.1.2-.3.4-.1.7.2.3.8 1.3 1.7 2.1.9.8 1.7 1.1 2 .1.2-.2.5-.6.8-.4l1.7.8c.3.1.4.2.5.4 0 .4-.2 1.3-.8 1.9z"/></svg></span><div><span class="footer-kicker">WhatsApp us</span><a href="https://wa.me/${esc(whatsappDigits.replace('+', ''))}" target="_blank" rel="noopener noreferrer">${esc(whatsapp)}</a></div></div>` : ''
        ].join('');

        return `
            <footer class="site-footer">
                <div class="footer-content">
                    <div class="container">
                        <div class="footer-grid">
                            <div class="footer-column footer-brand-col">
                                <a href="index.html" class="footer-logo-link">
                                    ${logo ? `<span class="footer-badge"><img src="${esc(logo)}" alt="${esc(schoolName || 'School logo')}" class="footer-logo-image"></span>` : ''}
                                    ${schoolName ? `<span class="footer-school-name">${esc(schoolName)}</span>` : ''}
                                </a>
                                ${tagline ? `<p class="footer-tagline">${esc(tagline)}</p>` : ''}
                                ${about ? `<p class="footer-about">${esc(about)}</p>` : ''}
                            </div>
                            ${(campusAddress || poBox || hoursHtml) ? `<div class="footer-column footer-panel">
                                <h4>${esc(officeTitle)}</h4>
                                ${(campusName || campusAddress) ? `<div class="footer-campus">
                                    ${campusName ? `<strong>${esc(campusName)}</strong>` : ''}
                                    ${campusAddress ? `<p>${addressHtml}</p>` : ''}
                                </div>` : ''}
                                ${poBox ? `<p class="footer-pobox">${esc(poBox)}</p>` : ''}
                                ${hoursHtml ? `<ul class="footer-links footer-hours">${hoursHtml}</ul>` : ''}
                            </div>` : ''}
                            ${contactGroups ? `<div class="footer-column footer-panel">
                                <h4>${esc(contactTitle)}</h4>
                                <div class="footer-contact-groups">${contactGroups}</div>
                            </div>` : ''}
                            <div class="footer-column footer-panel">
                                <h4>${esc(connectTitle)}</h4>
                                <ul class="footer-links footer-explore" aria-label="${esc(connectTitle)}">${socialHtml}</ul>
                            </div>
                            <div class="footer-column footer-panel">
                                <h4>${esc(linksTitle)}</h4>
                                <ul class="footer-links footer-explore">${linkHtml}</ul>
                                <form class="footer-subscribe" id="footerSubscribeForm">
                                    <label class="sr-only" for="footerSubscribeEmail">Email address</label>
                                    <input id="footerSubscribeEmail" type="email" name="email" placeholder="Your email" required>
                                    <button type="submit">Subscribe</button>
                                </form>
                            </div>
                        </div>
                    </div>
                </div>
                ${(copyright || credit) ? `<div class="footer-bottom">
                    <div class="container">
                        ${copyright ? `<p>${esc(copyright)}</p>` : ''}
                        ${credit ? `<p class="footer-credit">${esc(credit)}</p>` : ''}
                    </div>
                </div>` : ''}
            </footer>
            <div id="newsletterModal" class="newsletter-modal" style="display: none;">
                <div class="newsletter-modal-overlay"></div>
                <div class="newsletter-modal-content">
                    <div class="newsletter-modal-header">
                        <div class="newsletter-header-left">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <path d="M4 4h16c1.1 0 2 .9 2 2v12c0 1.1-.9 2-2 2H4c-1.1 0-2-.9-2-2V6c0-1.1.9-2 2-2z"></path>
                                <polyline points="22,6 12,13 2,6"></polyline>
                            </svg>
                            <h3>Subscribe to Newsletter</h3>
                        </div>
                        <button class="newsletter-close" id="newsletterClose" aria-label="Close" type="button">
                            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
                                <line x1="18" y1="6" x2="6" y2="18"></line>
                                <line x1="6" y1="6" x2="18" y2="18"></line>
                            </svg>
                        </button>
                    </div>
                    <div class="newsletter-modal-body">
                        <p class="newsletter-description">Stay updated with the latest news, events, and achievements from our school.</p>
                        <form id="newsletterForm" class="newsletter-form">
                            <div class="newsletter-form-group">
                                <label for="newsletterName">Your Name (Optional)</label>
                                <input type="text" id="newsletterName" name="name" placeholder="Enter your name">
                            </div>
                            <div class="newsletter-form-group">
                                <label for="newsletterEmail">Email Address <span class="required">*</span></label>
                                <input type="email" id="newsletterEmail" name="email" placeholder="Enter your email address" required>
                            </div>
                            <div class="newsletter-form-actions">
                                <button type="button" class="newsletter-btn-cancel" id="newsletterCancel">Cancel</button>
                                <button type="submit" class="newsletter-btn-subscribe">Subscribe Now</button>
                            </div>
                        </form>
                    </div>
                </div>
            </div>
        `;
    },
    
    socialButton(item) {
        const url = item && (item.url || item.link || item.href) || '';
        const name = (item && (item.platform || item.name || item.label)) || 'Social';
        if (!url) return '';
        const custom = item.icon && String(item.icon).trim();
        const mark = custom || this.socialSvg(name, url);
        return `<a class="footer-social-btn" href="${url}" target="_blank" rel="noopener noreferrer" aria-label="${name}" title="${name}">${mark}</a>`;
    },

    socialSvg(name, url) {
        const key = ((name || '') + ' ' + (url || '')).toLowerCase();
        const svg = (path) => `<svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true" fill="currentColor">${path}</svg>`;
        if (/facebook|fb\.com/.test(key)) return svg('<path d="M14 8h3V4h-3c-2.8 0-5 2.2-5 5v2H6v4h3v7h4v-7h3l1-4h-4V9c0-.6.4-1 1-1z"/>');
        if (/instagram/.test(key)) return svg('<path d="M7 3h10a4 4 0 0 1 4 4v10a4 4 0 0 1-4 4H7a4 4 0 0 1-4-4V7a4 4 0 0 1 4-4zm5 4.5A4.5 4.5 0 1 0 16.5 12 4.5 4.5 0 0 0 12 7.5zm5.2-.9a1.1 1.1 0 1 0 1.1 1.1 1.1 1.1 0 0 0-1.1-1.1zM12 9a3 3 0 1 1-3 3 3 3 0 0 1 3-3z"/>');
        if (/youtube|youtu\.be/.test(key)) return svg('<path d="M23 12.2s0-3.2-.4-4.6c-.2-.9-.9-1.6-1.8-1.8C19.2 5.4 12 5.4 12 5.4s-7.2 0-8.8.4c-.9.2-1.6.9-1.8 1.8C1 9 1 12.2 1 12.2s0 3.2.4 4.6c.2.9.9 1.6 1.8 1.8 1.6.4 8.8.4 8.8.4s7.2 0 8.8-.4c.9-.2 1.6-.9 1.8-1.8.4-1.4.4-4.6.4-4.6zM9.8 15.5v-6.6l6.3 3.3-6.3 3.3z"/>');
        if (/linkedin/.test(key)) return svg('<path d="M6.5 9H3v12h3.5V9zM4.8 3A2 2 0 1 0 4.8 7a2 2 0 0 0 0-4zM21 21h-3.4v-5.8c0-1.4 0-3.2-2-3.2s-2.3 1.5-2.3 3.1V21H9.9V9h3.3v1.6h.1c.5-.9 1.6-1.8 3.3-1.8 3.5 0 4.1 2.3 4.1 5.3V21z"/>');
        if (/\bx\b|twitter|t\.co/.test(key)) return svg('<path d="M18.2 3H21l-6.5 7.4L22 21h-6.2l-4.8-6.3L5.2 21H2.4l7-8L2 3h6.3l4.4 5.8L18.2 3zm-1.1 16.2h1.7L7 4.7H5.2l11.9 14.5z"/>');
        if (/tiktok/.test(key)) return svg('<path d="M14 3c.4 2.6 1.8 4.4 4.4 4.6v3.1c-1.5 0-2.9-.5-4.1-1.3v6.4A6.8 6.8 0 1 1 9.2 9.3v3.2a3.6 3.6 0 1 0 2.5 3.4V3H14z"/>');
        if (/whatsapp/.test(key)) return svg('<path d="M12 2a10 10 0 0 0-8.7 15l-1 3.8 3.9-1A10 10 0 1 0 12 2zm5.7 14.1c-.2.7-1.3 1.2-2.1 1.4-.6.1-1.3.2-3.8-.8-3.2-1.3-5.3-4.5-5.4-4.7-.2-.2-1.4-1.9-1.4-3.6s.9-2.5 1.2-2.8c.3-.3.6-.4.8-.4h.6c.2 0 .4 0 .6.5l.8 2c.1.3.1.4 0 .6l-.4.6c-.1.2-.3.4-.1.7.2.3.8 1.3 1.7 2.1.9.8 1.7 1.1 2 .1.2-.2.5-.6.8-.4l1.7.8c.3.1.4.2.5.4 0 .4-.2 1.3-.8 1.9z"/>');
        if (/telegram/.test(key)) return svg('<path d="M21.5 4.5 2.8 11.6c-1.3.5-1.2 1.2-.2 1.5l4.8 1.5 1.9 5.8c.2.7.4 1 1 .1l2.7-2.6 5.2 3.8c1 .5 1.6.2 1.9-1L23 5.7c.3-1.3-.5-1.8-1.5-1.2z"/>');
        if (/mail|email/.test(key)) return svg('<path d="M3 6h18v12H3V6zm9 6L4.5 7.5h15L12 12z"/>');
        return svg('<path d="M10.6 13.4a5 5 0 0 1 0-7.1l2.1-2.1a5 5 0 0 1 7.1 7.1l-1.2 1.2M13.4 10.6a5 5 0 0 1 0 7.1l-2.1 2.1a5 5 0 1 1-7.1-7.1l1.2-1.2"/>');
    },

    mergeFilled(base, extra) {
        const next = { ...base };
        Object.keys(extra || {}).forEach(key => {
            const value = extra[key];
            if (value !== undefined && value !== null && String(value).trim() !== '') {
                next[key] = value;
            }
        });
        return next;
    },

    // Load branding from localStorage
    async loadBranding() {
        try {
            // Try ClientStorage first
            if (typeof window.ClientStorage !== 'undefined') {
                const branding = await window.ClientStorage.branding.get();
                if (branding && Object.keys(branding).length > 0) {
                    this.branding = this.mergeFilled(this.branding, branding);
                }
            }
            
            // Also try MediaStorage for compatibility
            if (typeof window.MediaStorage !== 'undefined' && window.MediaStorage.loadSettings) {
                const stored = window.MediaStorage.loadSettings('branding');
                if (stored && Object.keys(stored).length > 0) {
                    this.branding = this.mergeFilled(this.branding, stored);
                }
            }
            this.applyBrandingChrome();
        } catch (error) {
            console.warn('Error loading branding from localStorage:', error);
        }
    },
    
    // Load contact from storage
    async loadContact() {
        try {
            if (typeof window.ClientStorage !== 'undefined') {
                const contact = await window.ClientStorage.contact.get();
                if (contact && Object.keys(contact).length > 0) {
                    this.contactInfo = this.mergeFilled(this.contactInfo, contact);
                }
            }
            
            // Also try MediaStorage for compatibility
            if (typeof window.MediaStorage !== 'undefined' && window.MediaStorage.loadSettings) {
                const stored = window.MediaStorage.loadSettings('contact');
                if (stored && Object.keys(stored).length > 0) {
                    this.contactInfo = this.mergeFilled(this.contactInfo, stored);
                }
            }
        } catch (error) {
            console.warn('Error loading contact from localStorage:', error);
        }
    },
    
    async loadFromServer() {
        try {
            const readCached = (key, url) => {
                try {
                    const saved = sessionStorage.getItem(key);
                    if (saved) {
                        const parsed = JSON.parse(saved);
                        if (parsed && parsed.t && Date.now() - parsed.t < 300000) {
                            return Promise.resolve(parsed.d);
                        }
                    }
                } catch (e) {}
                return fetch(url).then((r) => r.ok ? r.json() : null).then((fresh) => {
                    if (fresh) {
                        try { sessionStorage.setItem(key, JSON.stringify({ t: Date.now(), d: fresh })); } catch (e) {}
                    }
                    return fresh;
                });
            };
            const [header, footer] = await Promise.all([
                readCached('sjs_header_json', '/api/public/header-data.php'),
                readCached('sjs_footer_json', '/api/public/footer-data.php')
            ]);
            if (header && header.success && header.data) {
                if (header.data.branding) this.branding = this.mergeFilled(this.branding, header.data.branding);
                if (header.data.contactInfo) this.contactInfo = this.mergeFilled(this.contactInfo, header.data.contactInfo);
                const items = header.data.navigation || [];
                const children = header.data.navigationChildren || {};
                if (items.length) {
                    this.navigation = items.map(item => ({
                        label: item.label,
                        url: this.pageUrl(item.url),
                        children: (children[item.id] || children[String(item.id)] || []).map(child => {
                            const label = child.label || '';
                            const url = this.pageUrl(child.url);
                            const isNewsletter = /newsletter/i.test(label) || /newsletter/i.test(String(child.url || ''));
                            return {
                                label,
                                url: isNewsletter ? '#' : url,
                                onclick: isNewsletter ? 'openNewsletterModal' : (child.onclick || undefined)
                            };
                        })
                    }));
                }
            }
            if (footer && footer.success && footer.data) {
                if (footer.data.branding) this.branding = this.mergeFilled(this.branding, footer.data.branding);
                if (footer.data.contactInfo) this.contactInfo = this.mergeFilled(this.contactInfo, footer.data.contactInfo);
                if (footer.data.footerContent) this.footerContent = footer.data.footerContent;
                if (Array.isArray(footer.data.quickLinks) && footer.data.quickLinks.length) {
                    this.quickLinks = footer.data.quickLinks;
                }
                if (Array.isArray(footer.data.hours)) {
                    this.hours = footer.data.hours;
                }
                if (Array.isArray(footer.data.socialMedia) && footer.data.socialMedia.length) {
                    this.socialMedia = footer.data.socialMedia;
                } else if (Array.isArray(footer.data.socialLinks) && footer.data.socialLinks.length) {
                    this.socialMedia = footer.data.socialLinks;
                }
            }
            this.applyBrandingChrome();
        } catch (error) {
            console.warn('Using saved site details:', error);
        }
    },

    ensureNewsletterInNav() {
        // Make sure Newsletter always exists under Who We Are, even if API nav omitted it
        const menus = document.querySelectorAll('.top-dropdown-menu, .dropdown-menu');
        menus.forEach((menu) => {
            const parentTrigger = menu.parentElement && menu.parentElement.querySelector('.top-nav-link, .nav-link, .dropdown-trigger');
            const parentLabel = parentTrigger ? (parentTrigger.textContent || '').toLowerCase() : '';
            if (parentLabel.indexOf('who we are') === -1) return;
            const hasNewsletter = Array.from(menu.querySelectorAll('a')).some((a) => {
                return ((a.textContent || '').trim().toLowerCase() === 'newsletter');
            });
            if (hasNewsletter) return;
            const link = document.createElement('a');
            link.href = '#';
            link.className = 'newsletter-link';
            link.textContent = 'Newsletter';
            link.addEventListener('click', function(e) {
                e.preventDefault();
                if (typeof window.openNewsletterModal === 'function') window.openNewsletterModal();
            });
            menu.appendChild(link);
        });
        if (typeof window.wireNewsletterLinks === 'function') {
            window.wireNewsletterLinks();
        }
    },

    showHeader(headerPlaceholder) {
        if (!headerPlaceholder) return;
        const next = this.renderHeader();
        if (next.indexOf('top-nav-link') === -1) return;
        const current = headerPlaceholder.querySelector('.top-nav-desktop');
        const currentText = current ? current.textContent.replace(/\s+/g, ' ').trim() : '';
        const holder = document.createElement('div');
        holder.innerHTML = next;
        const nextNav = holder.querySelector('.top-nav-desktop');
        const nextText = nextNav ? nextNav.textContent.replace(/\s+/g, ' ').trim() : '';
        const currentLogo = headerPlaceholder.querySelector('.logo-image');
        const nextLogo = holder.querySelector('.logo-image');
        const sameLogo = (currentLogo ? currentLogo.getAttribute('src') : '') === (nextLogo ? nextLogo.getAttribute('src') : '');
        // Force refresh when Newsletter is missing from the on-screen nav
        const currentHasNewsletter = /newsletter/i.test(currentText || '');
        const nextHasNewsletter = /newsletter/i.test(nextText || '');
        if (currentText && currentText === nextText && sameLogo && currentHasNewsletter) {
            this.initHeader();
            this.ensureNewsletterInNav();
            return;
        }
        // Prefer the rendered nav that includes Newsletter
        if (!currentHasNewsletter || nextHasNewsletter || !sameLogo || currentText !== nextText) {
            headerPlaceholder.innerHTML = next;
        }
        this.initHeader();
        this.ensureNewsletterInNav();
    },

    // Initialize page
    async init() {
        const headerPlaceholder = document.getElementById('header-placeholder');
        const footerPlaceholder = document.getElementById('footer-placeholder');
        const existingLogo = document.querySelector('.logo-image');
        const keptLogo = existingLogo ? existingLogo.getAttribute('src') : '';
        if (keptLogo) {
            this.branding.logo = keptLogo;
        }

        // Seed from branding-boot cache so we never flash empty/fake branding over the real logo
        try {
            const cached = JSON.parse(localStorage.getItem('sjs_branding_chrome') || 'null');
            if (cached && typeof cached === 'object') {
                this.branding = this.mergeFilled(this.branding, cached);
            }
        } catch (e) {}

        this.loadBranding();
        this.loadContact();
        this.initHeader();
        this.ensureNewsletterInNav();

        await this.loadFromServer();
        if (!this.branding.logo && keptLogo) {
            this.branding.logo = keptLogo;
        }

        this.showHeader(headerPlaceholder);

        if (footerPlaceholder && !footerPlaceholder.querySelector('footer')) {
            footerPlaceholder.innerHTML = this.renderFooter();
            this.initFooter();
        } else if (footerPlaceholder) {
            this.initFooter();
        }
        document.querySelectorAll('main > section:not(.page-hero-section):not(.hero-section):not(.admission-hero-section)').forEach(function (section) {
            section.classList.add('content-loaded');
        });
        if (typeof window.applyBrandingChromeNow === 'function') {
            window.applyBrandingChromeNow(this.branding);
        }
        
        // Listen for branding / footer updates
        window.addEventListener('adminDataSaved', async (event) => {
            const key = event.detail && event.detail.settingsKey;
            if (key === 'branding' || key === 'footer') {
                if (key === 'branding') await this.loadBranding();
                if (key === 'footer' && event.detail.data) {
                    this.footerContent = { ...(this.footerContent || {}), ...event.detail.data };
                }
                await this.loadFromServer();
                if (headerPlaceholder) {
                    this.showHeader(headerPlaceholder);
                }
                if (footerPlaceholder) {
                    footerPlaceholder.innerHTML = this.renderFooter();
                    this.initFooter();
                }
            }
        });
        
        // Also listen for storage events (cross-tab updates)
        window.addEventListener('storage', async (event) => {
            if (event.key === 'sjs_branding' || event.key === 'admin_settings_branding') {
                await this.loadBranding();
                if (headerPlaceholder) {
                    this.showHeader(headerPlaceholder);
                }
                if (footerPlaceholder) {
                    footerPlaceholder.innerHTML = this.renderFooter();
                    this.initFooter();
                }
            }
        });
    },
    
    initHeader() {
        if (typeof window.initHeaderChrome === 'function') {
            window.initHeaderChrome();
        }
        this.ensureNewsletterInNav();
        if (typeof window.wireNewsletterLinks === 'function') {
            window.wireNewsletterLinks();
        }
    },
    
    initFooter() {
        // Back to top / newsletter are owned by main.js on all content pages
        if (typeof window.initBackToTop === 'function') {
            window.initBackToTop();
        }
        if (typeof window.ensureNewsletterModal === 'function') {
            window.ensureNewsletterModal();
        }
        if (typeof window.wireNewsletterLinks === 'function') {
            window.wireNewsletterLinks();
        }
        if (typeof window.applyBrandingChromeNow === 'function') {
            window.applyBrandingChromeNow(this.branding);
        }
    }
};

// Auto-initialize on page load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => StaticPages.init());
} else {
    StaticPages.init();
}
