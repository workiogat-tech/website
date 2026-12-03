/**
 * Load only this page's banner photo — never the first random image in the API.
 */
(function () {
    var file = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    var map = {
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
    var api = map[file];
    if (!api) return;
    window.__pagePath = api.split('/').pop();

    function normalize(url) {
        url = String(url || '').trim();
        if (!url || url.indexOf('data:') === 0) return '';
        if (!/^https?:/i.test(url) && url.charAt(0) !== '/') {
            url = '/' + url.replace(/^\.?\//, '');
        }
        return url;
    }

    function pickHero(data) {
        if (!data || typeof data !== 'object') return '';
        var src = data;
        if (data.data && typeof data.data === 'object' && !Array.isArray(data.data)) {
            src = Object.assign({}, data, data.data);
        }
        var nested = ['aboutContent', 'clubsContent', 'curriculumContent', 'backgroundContent',
            'activitiesSettings', 'newsSettings', 'announcementsSettings', 'gallerySettings',
            'admissionContent', 'parentsContent', 'giveback', 'contact'];
        for (var i = 0; i < nested.length; i++) {
            if (src[nested[i]] && typeof src[nested[i]] === 'object') {
                src = Object.assign({}, src, src[nested[i]]);
            }
        }
        return normalize(src.hero_image || src.background_image || '');
    }

    function paint(url) {
        url = normalize(url);
        if (!url) return;
        var bg = document.querySelector('.page-hero-background, .admission-hero-background');
        if (!bg) {
            if (document.readyState === 'loading') {
                document.addEventListener('DOMContentLoaded', function () { paint(url); });
            }
            return;
        }
        var wrong = bg.querySelectorAll('img.page-hero-photo');
        var img = wrong[0];
        if (!img) {
            img = document.createElement('img');
            img.className = 'page-hero-photo';
            img.alt = '';
            img.decoding = 'async';
            img.fetchPriority = 'high';
            bg.appendChild(img);
        }
        for (var i = 1; i < wrong.length; i++) wrong[i].remove();
        if (img.getAttribute('data-hero') === url && img.getAttribute('src') === url) return;
        img.setAttribute('data-hero', url);
        if (img.getAttribute('src') !== url) {
            img.style.opacity = '0';
            img.onload = function () { img.style.opacity = '1'; };
            img.src = url;
            if (img.complete) img.style.opacity = '1';
        }
    }

    window.__paintPageHero = paint;

    window.__pageData = fetch(api).then(function (r) {
        return r.ok ? r.json() : null;
    }).then(function (data) {
        var url = pickHero(data);
        if (url) {
            var link = document.createElement('link');
            link.rel = 'preload';
            link.as = 'image';
            link.href = url;
            link.setAttribute('fetchpriority', 'high');
            document.head.appendChild(link);
            paint(url);
        }
        return data;
    }).catch(function () { return null; });
})();
