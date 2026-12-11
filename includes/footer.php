<?php
/**
 * Footer Component
 */
$db = getDB();
$footerContent = $db->fetchOne("SELECT * FROM footer_content WHERE is_active = 1 ORDER BY created_at DESC LIMIT 1");
$socialMedia = $db->fetchAll("SELECT * FROM social_media WHERE is_active = 1 ORDER BY created_at DESC");
$branding = $db->fetchOne("SELECT * FROM branding WHERE is_active = 1 ORDER BY created_at DESC LIMIT 1");
$contactInfo = $db->fetchOne("SELECT * FROM contact_content WHERE is_active = 1 ORDER BY created_at DESC LIMIT 1");

$socialLinks = [];
$quickLinks = [];

if ($footerContent) {
    if (!empty($footerContent['social_links'])) {
        $socialLinks = json_decode($footerContent['social_links'], true) ?: [];
    }
    if (!empty($footerContent['quick_links'])) {
        $quickLinks = json_decode($footerContent['quick_links'], true) ?: [];
    }
}

$schoolName = $branding['school_name'] ?? '';
$schoolLogo = $branding['logo'] ?? '';
$address = $contactInfo['address'] ?? '';
$phone = $contactInfo['phone'] ?? '';
$email = $contactInfo['email'] ?? '';
$copyrightText = trim((string)($footerContent['copyright_text'] ?? ''));
if ($copyrightText === '' && $schoolName !== '') {
    $copyrightText = '© ' . $schoolName . '. All rights reserved.';
}

// Check if we're on the homepage
$currentPage = basename($_SERVER['PHP_SELF']);
$isHomepage = ($currentPage === 'index.php' || $currentPage === 'index.html' || $currentPage === '');
?>
<footer class="site-footer">
    <div class="footer-content">
        <div class="container">
            <div class="footer-grid">
                <div class="footer-column footer-brand-col">
                    <a href="index.html" class="footer-logo-link">
                        <?php if ($schoolLogo): ?>
                        <span class="footer-badge"><img src="<?php echo htmlspecialchars($schoolLogo); ?>" alt="<?php echo htmlspecialchars($schoolName ?: 'School logo'); ?>" class="footer-logo-image"></span>
                        <?php endif; ?>
                        <?php if ($schoolName): ?>
                        <span class="footer-school-name"><?php echo htmlspecialchars($schoolName); ?></span>
                        <?php endif; ?>
                    </a>
                    <?php if (!empty($branding['tagline'])): ?>
                    <p class="footer-tagline"><?php echo htmlspecialchars($branding['tagline']); ?></p>
                    <?php endif; ?>
                    <?php if ($address || $phone || $email): ?>
                    <ul class="footer-contact-list">
                        <?php if ($address): ?><li><span class="footer-contact-icon" aria-hidden="true"></span><span><?php echo htmlspecialchars($address); ?></span></li><?php endif; ?>
                        <?php if ($phone): ?><li><span class="footer-contact-icon" aria-hidden="true"></span><a href="tel:<?php echo htmlspecialchars($phone); ?>"><?php echo htmlspecialchars($phone); ?></a></li><?php endif; ?>
                        <?php if ($email): ?><li><span class="footer-contact-icon" aria-hidden="true"></span><a href="mailto:<?php echo htmlspecialchars($email); ?>"><?php echo htmlspecialchars($email); ?></a></li><?php endif; ?>
                    </ul>
                    <?php endif; ?>
                    <a class="footer-cta" href="contact.html">Contact Us</a>
                </div>
                <div class="footer-column footer-panel">
                    <h4>Hours</h4>
                    <ul class="footer-links footer-hours">
                        <li><span class="hours-day">Mon–Fri</span><span class="hours-time">7 AM – 5 PM</span></li>
                        <li><span class="hours-day">Saturday</span><span class="hours-time">8 AM – 1 PM</span></li>
                        <li><span class="hours-day">Sunday</span><span class="hours-time">Closed</span></li>
                    </ul>
                </div>
                <div class="footer-column footer-panel">
                    <h4>Explore</h4>
                    <ul class="footer-links footer-explore">
                        <li><a href="about.html">About Us</a></li>
                        <li><a href="contact.html">Contact</a></li>
                        <li><a href="clubs.html">Clubs</a></li>
                        <li><a href="events.html">Events</a></li>
                    </ul>
                </div>
                <div class="footer-column footer-panel footer-connect">
                    <h4>Stay connected</h4>
                    <p class="footer-subscribe-lead">Get school news and events in your inbox.</p>
                    <form class="footer-subscribe" id="footerSubscribeForm">
                        <label class="sr-only" for="footerSubscribeEmail">Email address</label>
                        <input id="footerSubscribeEmail" type="email" name="email" placeholder="Your email" required>
                        <button type="submit">Subscribe</button>
                    </form>
                    <?php
                    $handles = $socialMedia ?: $socialLinks;
                    if (!empty($handles)):
                    ?>
                    <div class="footer-social" aria-label="Social media">
                        <?php foreach ($handles as $item):
                            $url = $item['url'] ?? $item['link'] ?? '';
                            $platform = $item['platform'] ?? $item['name'] ?? 'Social';
                            $platformKey = strtolower(trim((string) $platform));
                            $urlKey = strtolower($url);
                            if (preg_match('/youtube|youtu\.be/', $urlKey) && preg_match('/^(tube|yt|you|youtube)$/', $platformKey)) {
                                $platform = 'YouTube';
                            } elseif (preg_match('/instagram/', $urlKey) && preg_match('/^(ig|insta|instagram)$/', $platformKey)) {
                                $platform = 'Instagram';
                            } elseif (preg_match('/facebook|fb\.com/', $urlKey) && preg_match('/^(fb|facebook)$/', $platformKey)) {
                                $platform = 'Facebook';
                            }
                            if ($url === '') continue;
                            $icon = trim((string)($item['icon'] ?? ''));
                        ?>
                        <a class="footer-social-btn" href="<?php echo htmlspecialchars($url); ?>" target="_blank" rel="noopener noreferrer" aria-label="<?php echo htmlspecialchars($platform); ?>" title="<?php echo htmlspecialchars($platform); ?>"><?php echo $icon !== '' ? htmlspecialchars($icon) : htmlspecialchars(strtoupper(substr($platform, 0, 1))); ?></a>
                        <?php endforeach; ?>
                    </div>
                    <?php endif; ?>
                </div>
            </div>
        </div>
    </div>
    <div class="footer-bottom">
        <div class="container"><?php echo htmlspecialchars($copyrightText); ?></div>
    </div>
</footer>

<!-- Newsletter Modal -->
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
            <button class="newsletter-close" id="newsletterClose" aria-label="Close">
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

<!-- Back to Top Button -->
<button id="backToTop" class="back-to-top" aria-label="Back to top">
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round">
        <line x1="12" y1="19" x2="12" y2="5"></line>
        <polyline points="5 12 12 5 19 12"></polyline>
    </svg>
</button>

<!-- Festive Animations Script - Loads settings and starts animations when enabled -->
<script src="js/festive-animations.js?v=20261211fire"></script>
