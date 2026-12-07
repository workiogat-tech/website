(function () {
    if (/admin\.html|login\.html|admin\.php|login\.php/i.test(location.pathname || '')) return;

    function blockKeys(event) {
        var key = String(event.key || '').toLowerCase();
        var inspect = key === 'f12'
            || ((event.ctrlKey || event.metaKey) && event.shiftKey && (key === 'i' || key === 'j' || key === 'c'))
            || ((event.metaKey || event.ctrlKey) && event.altKey && (key === 'i' || key === 'j' || key === 'u' || key === 'c'))
            || ((event.ctrlKey || event.metaKey) && (key === 'u' || key === 's'));
        if (!inspect) return;
        event.preventDefault();
        event.stopPropagation();
    }

    function enable() {
        if (window.__codeGuardOn) return;
        window.__codeGuardOn = true;
        document.addEventListener('contextmenu', function (event) {
            event.preventDefault();
        }, true);
        document.addEventListener('keydown', blockKeys, true);
    }

    fetch('/api/public/site-guard.php', { credentials: 'same-origin' })
        .then(function (response) { return response.ok ? response.json() : null; })
        .then(function (payload) {
            var on = payload && (payload.block_inspection === 1 || payload.block_inspection === '1' || payload.block_inspection === true);
            if (on) enable();
        })
        .catch(function () {});
})();
