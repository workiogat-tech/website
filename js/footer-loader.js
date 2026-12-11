/**
 * Footer Loader - Loads footer dynamically for HTML pages
 */

const FooterLoader = {
    async load() {
        try {
            const response = await fetch('/api/public/footer-data.php');
            const text = await response.text();
            
            // Check if we got PHP code instead of JSON
            if (text.trim().startsWith('<?php') || text.trim().startsWith('<!')) {
                console.warn('PHP server not available - using default footer');
                this.renderDefault();
                return;
            }
            
            const result = JSON.parse(text);
            if (result.success) {
                this.render(result.data);
                this.init();
            } else {
                this.renderDefault();
            }
        } catch (error) {
            console.error('Error loading footer:', error);
            this.renderDefault();
        }
    },
    
    render(data) {
        const footerPlaceholder = document.getElementById('footer-placeholder');
        if (!footerPlaceholder) return;
        
        const branding = data.branding || {};
        const contactInfo = data.contactInfo || {};
        const footerContent = data.footerContent || {};
        const schoolName = branding.school_name || '';
        const logo = branding.logo || '';
        const tagline = branding.tagline || '';
        const address = contactInfo.address || '';
        const phone = contactInfo.phone || '';
        const email = contactInfo.email || '';
        const copyright = footerContent.copyright_text
            || (schoolName ? (`© ${schoolName}. All rights reserved.`) : '');
        const links = (Array.isArray(data.quickLinks) && data.quickLinks.length) ? data.quickLinks : [
            { label: 'About Us', url: 'about.html' },
            { label: 'Contact', url: 'contact.html' },
            { label: 'Clubs', url: 'clubs.html' },
            { label: 'Events', url: 'events.html' }
        ];
        const linkHtml = links.map(link => {
            if (typeof link === 'string') return `<li><a href="#">${this.escapeHtml(link)}</a></li>`;
            const label = link.label || link.title || link.name || 'Link';
            const url = link.url || link.href || '#';
            return `<li><a href="${this.escapeHtml(url)}">${this.escapeHtml(label)}</a></li>`;
        }).join('');
        const hoursRows = (Array.isArray(data.hours) && data.hours.length) ? data.hours : [];
        const hoursHtml = hoursRows.map(row => {
            const day = row.day_range || row.day || row.category || '';
            const time = row.hours || row.time || '';
            if (!day && !time) return '';
            return `<li><span class="hours-day">${this.escapeHtml(day)}</span><span class="hours-time">${this.escapeHtml(time)}</span></li>`;
        }).join('');
        const contactRows = [
            address ? `<li><span class="footer-contact-icon" aria-hidden="true"></span><span>${this.escapeHtml(address)}</span></li>` : '',
            phone ? `<li><span class="footer-contact-icon" aria-hidden="true"></span><a href="tel:${this.escapeHtml(phone)}">${this.escapeHtml(phone)}</a></li>` : '',
            email ? `<li><span class="footer-contact-icon" aria-hidden="true"></span><a href="mailto:${this.escapeHtml(email)}">${this.escapeHtml(email)}</a></li>` : ''
        ].join('');
        let social = Array.isArray(data.socialMedia) ? data.socialMedia : (Array.isArray(data.socialLinks) ? data.socialLinks : []);
        const socialHtml = social.map(item => this.socialButton(item)).join('');
        
        const html = `
            <footer class="site-footer">
                <div class="snowflakes-footer"></div>
                <div class="footer-content">
                    <div class="container">
                        <div class="footer-grid">
                            <div class="footer-column footer-brand-col">
                                <a href="index.html" class="footer-logo-link">
                                    ${logo ? `<span class="footer-badge"><img src="${this.escapeHtml(logo)}" alt="${this.escapeHtml(schoolName || 'School logo')}" class="footer-logo-image"></span>` : ''}
                                    ${schoolName ? `<span class="footer-school-name">${this.escapeHtml(schoolName)}</span>` : ''}
                                </a>
                                ${tagline ? `<p class="footer-tagline">${this.escapeHtml(tagline)}</p>` : ''}
                                ${contactRows ? `<ul class="footer-contact-list">${contactRows}</ul>` : ''}
                                <a class="footer-cta" href="contact.html">Contact Us</a>
                            </div>
                            ${hoursHtml ? `<div class="footer-column footer-panel">
                                <h4>Hours</h4>
                                <ul class="footer-links footer-hours">${hoursHtml}</ul>
                            </div>` : ''}
                            <div class="footer-column footer-panel">
                                <h4>Explore</h4>
                                <ul class="footer-links footer-explore">${linkHtml}</ul>
                            </div>
                            <div class="footer-column footer-panel footer-connect">
                                <h4>Stay connected</h4>
                                <p class="footer-subscribe-lead">Get school news and events in your inbox.</p>
                                <form class="footer-subscribe" id="footerSubscribeForm">
                                    <label class="sr-only" for="footerSubscribeEmail">Email address</label>
                                    <input id="footerSubscribeEmail" type="email" name="email" placeholder="Your email" required>
                                    <button type="submit">Subscribe</button>
                                </form>
                                ${socialHtml ? `<div class="footer-social" aria-label="Social media">${socialHtml}</div>` : ''}
                            </div>
                        </div>
                    </div>
                </div>
                ${copyright ? `<div class="footer-bottom">
                    <div class="container"><p>${this.escapeHtml(copyright)}</p></div>
                </div>` : ''}
            </footer>
        `;
        
        footerPlaceholder.innerHTML = html;
        if (typeof window.initBackToTop === 'function') window.initBackToTop();
    },
    
    renderDefault() {
        // Leave placeholder empty until real footer data arrives — no fake school name.
        this.init();
    },
    
    init() {
        if (typeof window.initBackToTop === 'function') {
            window.initBackToTop();
        }
    },
    
    escapeHtml(text) {
        const div = document.createElement('div');
        div.textContent = text;
        return div.innerHTML;
    },

    socialButton(item) {
        const url = (item && (item.url || item.link || item.href)) || '';
        const rawName = (item && (item.platform || item.name || item.label)) || 'Social';
        const name = this.socialLabel(rawName, url);
        if (!url) return '';
        const custom = item.icon && String(item.icon).trim();
        const mark = custom ? this.escapeHtml(custom) : this.socialSvg(name, url);
        return `<a class="footer-social-btn" href="${this.escapeHtml(url)}" target="_blank" rel="noopener noreferrer" aria-label="${this.escapeHtml(name)}" title="${this.escapeHtml(name)}">${mark}</a>`;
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
        return svg('<path d="M10.6 13.4a5 5 0 0 1 0-7.1l2.1-2.1a5 5 0 0 1 7.1 7.1l-1.2 1.2M13.4 10.6a5 5 0 0 1 0 7.1l-2.1 2.1a5 5 0 1 1-7.1-7.1l1.2-1.2"/>');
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
    }
};

// Auto-load on page load
if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', () => FooterLoader.load());
} else {
    FooterLoader.load();
}
