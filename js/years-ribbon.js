(function () {
    var fonts = {
        'Playfair Display': "'Playfair Display', Georgia, serif",
        Lora: 'Lora, Georgia, serif',
        Merriweather: 'Merriweather, Georgia, serif',
        'Libre Baskerville': "'Libre Baskerville', Georgia, serif",
        'Cormorant Garamond': "'Cormorant Garamond', Georgia, serif",
        Inter: "'Inter', sans-serif",
        Nunito: "Nunito, 'Segoe UI', sans-serif",
        Montserrat: "Montserrat, 'Segoe UI', sans-serif",
        Poppins: "Poppins, 'Segoe UI', sans-serif",
        'DM Sans': "'DM Sans', 'Segoe UI', sans-serif",
        Arial: 'Arial, sans-serif',
        Georgia: 'Georgia, serif',
        Palatino: "'Palatino Linotype', Palatino, serif",
        'Times New Roman': "'Times New Roman', serif",
        Verdana: 'Verdana, sans-serif',
        'Trebuchet MS': "'Trebuchet MS', sans-serif",
        'Segoe UI': "'Segoe UI', Tahoma, sans-serif",
        'Courier New': "'Courier New', monospace",
        Impact: 'Impact, Haettenschweiler, sans-serif'
    };

    function pageName() {
        var name = (location.pathname.split('/').pop() || 'index.html').split('?')[0].toLowerCase();
        return name || 'index.html';
    }

    function color(value) {
        var text = String(value || '').trim();
        return /^#([0-9a-fA-F]{3}|[0-9a-fA-F]{6})$/.test(text) ? text : '';
    }

    function chosenPages(style) {
        if (String(style.ribbon_enabled) === '0') return [];
        if (Array.isArray(style.ribbon_pages)) {
            return style.ribbon_pages.map(function (page) { return String(page).toLowerCase(); });
        }
        return ['teachers.html'];
    }

    function ensureCss() {
        if (document.getElementById('years-ribbon-css')) return;
        var style = document.createElement('style');
        style.id = 'years-ribbon-css';
        style.textContent = '.years-ribbon{position:absolute;top:148px;right:0;width:150px;height:150px;overflow:hidden;pointer-events:none;z-index:40;opacity:1;transition:opacity .4s ease}.years-ribbon.is-gone{opacity:0}.years-ribbon span{position:absolute;display:block;width:210px;right:-48px;top:32px;padding:8px 0;text-align:center;transform:rotate(45deg);background:var(--ribbon-bg,#e8b423);color:var(--ribbon-color,#1a2744);font-family:var(--ribbon-font,Inter,sans-serif);font-size:var(--ribbon-size,13px);font-weight:var(--ribbon-weight,800);letter-spacing:.14em;line-height:1.15;text-transform:uppercase;box-shadow:0 4px 10px rgba(15,23,42,.18)}.years-ribbon.is-left{right:auto;left:0}.years-ribbon.is-left span{right:auto;left:-48px;transform:rotate(-45deg)}@media (max-width:680px){.years-ribbon{top:76px;width:124px;height:124px}}';
        document.head.appendChild(style);
    }

    function paint(style) {
        if (document.querySelector('.years-ribbon')) return;
        var text = String(style.ribbon_text || '10 YEARS').trim();
        if (!text || !document.body) return;
        ensureCss();
        var ribbon = document.createElement('div');
        ribbon.className = 'years-ribbon' + (style.ribbon_corner === 'left' ? ' is-left' : '');
        ribbon.setAttribute('aria-hidden', 'true');
        var label = document.createElement('span');
        label.textContent = text;
        ribbon.appendChild(label);
        document.body.appendChild(ribbon);
        window.setTimeout(function () {
            ribbon.classList.add('is-gone');
            window.setTimeout(function () {
                if (ribbon.parentNode) ribbon.parentNode.removeChild(ribbon);
            }, 400);
        }, 3000);
        var root = document.documentElement;
        var background = color(style.ribbon_bg);
        var ink = color(style.ribbon_color);
        if (background) root.style.setProperty('--ribbon-bg', background);
        if (ink) root.style.setProperty('--ribbon-color', ink);
        if (fonts[style.ribbon_font]) root.style.setProperty('--ribbon-font', fonts[style.ribbon_font]);
        var size = parseInt(style.ribbon_size, 10);
        if (size >= 8 && size <= 28) root.style.setProperty('--ribbon-size', size + 'px');
        if (/^[1-9]00$/.test(String(style.ribbon_weight || ''))) {
            root.style.setProperty('--ribbon-weight', String(style.ribbon_weight));
        }
    }

    function start() {
        try {
            var saved = JSON.parse(sessionStorage.getItem('sjs_ribbon_json') || 'null');
            if (saved && saved.t && saved.d && Date.now() - saved.t < 300000) {
                paintFrom(saved.d);
                return;
            }
        } catch (e) {}
        fetch('api/content/teachers-settings.php', { credentials: 'same-origin' })
            .then(function (response) { return response.ok ? response.json() : null; })
            .then(function (data) {
                if (!data) return;
                try { sessionStorage.setItem('sjs_ribbon_json', JSON.stringify({ t: Date.now(), d: data })); } catch (e) {}
                paintFrom(data);
            })
            .catch(function () {});
    }

    function paintFrom(data) {
                var style = data.staff_style || {};
                if (typeof style === 'string' && style.trim()) {
                    try { style = JSON.parse(style); } catch (error) { style = {}; }
                }
                if (!style || typeof style !== 'object') style = {};
                if (chosenPages(style).indexOf(pageName()) === -1) return;
                paint(style);
    }

    if (document.body) start();
    else document.addEventListener('DOMContentLoaded', start);
})();
