/**
 * Event reminders: save on this device, alert while the page is open,
 * and download a calendar file so the phone still rings after the site is closed.
 */
(function () {
    if (window.EventReminders) return;

    var STORAGE_KEY = 'ea-event-reminders';
    var timers = {};
    var activeButton = null;

    var OFFSETS = [
        { id: '1d', label: '1 day before', ms: 24 * 60 * 60 * 1000 },
        { id: '1h', label: '1 hour before', ms: 60 * 60 * 1000 },
        { id: '30m', label: '30 minutes before', ms: 30 * 60 * 1000 },
        { id: 'start', label: 'When the event starts', ms: 0 }
    ];

    function loadAll() {
        try {
            var parsed = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
            return Array.isArray(parsed) ? parsed : [];
        } catch (error) {
            return [];
        }
    }

    function saveAll(list) {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(list));
    }

    function eventKey(event) {
        return [event.title || '', event.date || '', event.time || ''].join('|').toLowerCase();
    }

    function findReminder(event) {
        var key = eventKey(event);
        return loadAll().filter(function (item) { return item.id === key; })[0] || null;
    }

    function parseStart(dateStr, timeStr) {
        var year;
        var month;
        var day;
        var text = String(dateStr || '').trim();
        var iso = text.match(/^(\d{4})-(\d{2})-(\d{2})/);
        var named = text.match(/^([A-Za-z]+)\s+(\d{1,2}),\s*(\d{4})/);

        if (iso) {
            year = Number(iso[1]);
            month = Number(iso[2]);
            day = Number(iso[3]);
        } else if (named) {
            var parsed = new Date(named[1] + ' ' + named[2] + ', ' + named[3] + ' 00:00:00');
            if (isNaN(parsed.getTime())) return null;
            year = parsed.getFullYear();
            month = parsed.getMonth() + 1;
            day = parsed.getDate();
        } else if (text) {
            var fallback = new Date(text);
            if (isNaN(fallback.getTime())) return null;
            year = fallback.getFullYear();
            month = fallback.getMonth() + 1;
            day = fallback.getDate();
        } else {
            return null;
        }

        var hours = 9;
        var minutes = 0;
        var time = String(timeStr || '').match(/(\d{1,2})(?::(\d{2}))?\s*(AM|PM)?/i);
        if (time) {
            hours = Number(time[1]);
            minutes = time[2] ? Number(time[2]) : 0;
            var meridiem = (time[3] || '').toUpperCase();
            if (meridiem === 'PM' && hours < 12) hours += 12;
            if (meridiem === 'AM' && hours === 12) hours = 0;
        }

        return new Date(year, month - 1, day, hours, minutes, 0, 0);
    }

    function formatWhen(date) {
        return date.toLocaleString('en-US', {
            weekday: 'short',
            year: 'numeric',
            month: 'long',
            day: 'numeric',
            hour: 'numeric',
            minute: '2-digit'
        });
    }

    function pad(value) {
        return String(value).padStart(2, '0');
    }

    function icsStamp(date) {
        return date.getFullYear() + pad(date.getMonth() + 1) + pad(date.getDate()) +
            'T' + pad(date.getHours()) + pad(date.getMinutes()) + pad(date.getSeconds());
    }

    function icsEscape(value) {
        return String(value || '')
            .replace(/\\/g, '\\\\')
            .replace(/\r?\n/g, '\\n')
            .replace(/,/g, '\\,')
            .replace(/;/g, '\\;');
    }

    function buildIcs(event, start, fireAt) {
        var remindAt = new Date(fireAt);
        var end = new Date(remindAt.getTime() + 15 * 60 * 1000);
        var details = [
            'Event: ' + (event.title || 'School event'),
            event.date ? 'Date: ' + event.date : '',
            event.time ? 'Time: ' + event.time : '',
            event.location ? 'Place: ' + event.location : '',
            event.description || ''
        ].filter(Boolean).join('\n');
        return [
            'BEGIN:VCALENDAR',
            'VERSION:2.0',
            'PRODID:-//Excellence Academy//Events//EN',
            'CALSCALE:GREGORIAN',
            'METHOD:PUBLISH',
            'BEGIN:VEVENT',
            'UID:' + eventKey(event).replace(/[^a-z0-9|]+/gi, '') + '-' + fireAt + '@events',
            'DTSTAMP:' + icsStamp(new Date()),
            'DTSTART:' + icsStamp(remindAt),
            'DTEND:' + icsStamp(end),
            'SUMMARY:' + icsEscape('Reminder: ' + (event.title || 'School event')),
            'LOCATION:' + icsEscape(event.location || ''),
            'DESCRIPTION:' + icsEscape(details),
            'BEGIN:VALARM',
            'ACTION:DISPLAY',
            'DESCRIPTION:' + icsEscape('Reminder: ' + (event.title || 'School event')),
            'TRIGGER:PT0S',
            'END:VALARM',
            'END:VEVENT',
            'END:VCALENDAR'
        ].join('\r\n');
    }

    function googleCalendarUrl(event, fireAt) {
        var remindAt = new Date(fireAt);
        var end = new Date(remindAt.getTime() + 15 * 60 * 1000);
        function stamp(date) {
            return date.getUTCFullYear() + pad(date.getUTCMonth() + 1) + pad(date.getUTCDate()) +
                'T' + pad(date.getUTCHours()) + pad(date.getUTCMinutes()) + pad(date.getUTCSeconds()) + 'Z';
        }
        var details = [
            'Event: ' + (event.title || 'School event'),
            event.date ? 'Date: ' + event.date : '',
            event.time ? 'Time: ' + event.time : '',
            event.location ? 'Place: ' + event.location : '',
            event.description || ''
        ].filter(Boolean).join('\n');
        var params = new URLSearchParams({
            action: 'TEMPLATE',
            text: 'Reminder: ' + (event.title || 'School event'),
            dates: stamp(remindAt) + '/' + stamp(end),
            details: details,
            location: event.location || ''
        });
        return 'https://calendar.google.com/calendar/render?' + params.toString();
    }

    function downloadIcs(event, start, fireAt) {
        var ics = buildIcs(event, start, fireAt);
        var blob = new Blob([ics], { type: 'text/calendar;charset=utf-8' });
        var url = URL.createObjectURL(blob);
        var link = document.createElement('a');
        var slug = String(event.title || 'event').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
        link.href = url;
        link.download = (slug || 'event') + '-reminder.ics';
        document.body.appendChild(link);
        link.click();
        link.remove();
        setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
        return ics;
    }

    function readCard(button) {
        return {
            title: button.getAttribute('data-title') || '',
            date: button.getAttribute('data-date') || '',
            time: button.getAttribute('data-time') || '',
            location: button.getAttribute('data-location') || '',
            description: button.getAttribute('data-description') || ''
        };
    }

    function bellIcon() {
        return '<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" aria-hidden="true"><path d="M18 8A6 6 0 0 0 6 8c0 7-3 9-3 9h18s-3-2-3-9"></path><path d="M13.73 21a2 2 0 0 1-3.46 0"></path></svg>';
    }

    function decorate(root) {
        if (!root) return;
        root.querySelectorAll('.event-card').forEach(function (card) {
            if (card.querySelector('.event-reminder-btn')) return;
            var content = card.querySelector('.event-content') || card;
            var title = (card.querySelector('.event-title') || {}).textContent || '';
            var date = (card.querySelector('.event-date span') || {}).textContent || '';
            var time = (card.querySelector('.event-time span') || {}).textContent || '';
            var location = (card.querySelector('.event-location span') || {}).textContent || '';
            var description = (card.querySelector('.event-description') || {}).textContent || '';
            var button = document.createElement('button');
            button.type = 'button';
            button.className = 'event-reminder-btn';
            button.setAttribute('data-title', title.trim());
            button.setAttribute('data-date', date.trim());
            button.setAttribute('data-time', time.trim());
            button.setAttribute('data-location', location.trim());
            button.setAttribute('data-description', description.trim());
            button.innerHTML = bellIcon() + '<span class="event-reminder-label">Set reminder</span>';
            content.appendChild(button);
        });
        refresh();
    }

    function refresh() {
        document.querySelectorAll('.event-reminder-btn').forEach(function (button) {
            var reminder = findReminder(readCard(button));
            var label = button.querySelector('.event-reminder-label');
            var status = button.parentNode.querySelector('.event-reminder-status');
            if (reminder) {
                button.classList.add('is-set');
                button.setAttribute('aria-pressed', 'true');
                if (label) label.textContent = 'Reminder set';
                if (!status) {
                    status = document.createElement('p');
                    status.className = 'event-reminder-status';
                    button.insertAdjacentElement('afterend', status);
                }
                status.textContent = 'Reminds you ' + formatWhen(new Date(reminder.fireAt));
            } else {
                button.classList.remove('is-set');
                button.setAttribute('aria-pressed', 'false');
                if (label) label.textContent = 'Set reminder';
                if (status) status.remove();
            }
        });
    }

    function ensureModal() {
        var modal = document.getElementById('eventReminderModal');
        if (modal) return modal;
        modal = document.createElement('div');
        modal.id = 'eventReminderModal';
        modal.className = 'reminder-modal';
        modal.hidden = true;
        modal.innerHTML =
            '<div class="reminder-modal-overlay" data-close="1"></div>' +
            '<div class="reminder-modal-card" role="dialog" aria-modal="true" aria-labelledby="reminderModalTitle">' +
                '<button type="button" class="reminder-close" data-close="1" aria-label="Close">&times;</button>' +
                '<h3 id="reminderModalTitle">Set reminder</h3>' +
                '<p class="reminder-event-name" id="reminderEventName"></p>' +
                '<p class="reminder-event-meta" id="reminderEventMeta"></p>' +
                '<div class="reminder-options" id="reminderOptions"></div>' +
                '<p class="reminder-note" id="reminderNote"></p>' +
                '<p class="reminder-error" id="reminderError" hidden></p>' +
                '<div class="reminder-actions">' +
                    '<button type="button" class="reminder-save" id="reminderSave">Set reminder</button>' +
                    '<button type="button" class="reminder-remove" id="reminderRemove" hidden>Remove reminder</button>' +
                    '<button type="button" class="reminder-cancel" data-close="1">Cancel</button>' +
                '</div>' +
            '</div>';
        document.body.appendChild(modal);
        modal.addEventListener('click', function (event) {
            if (event.target && event.target.getAttribute('data-close') === '1') closeModal();
        });
        modal.querySelector('#reminderSave').addEventListener('click', saveFromModal);
        modal.querySelector('#reminderRemove').addEventListener('click', removeFromModal);
        modal.querySelector('#reminderOptions').addEventListener('change', updatePreview);
        document.addEventListener('keydown', function (event) {
            if (event.key === 'Escape' && !modal.hidden) closeModal();
        });
        return modal;
    }

    function closeModal() {
        var modal = document.getElementById('eventReminderModal');
        if (modal) modal.hidden = true;
        activeButton = null;
    }

    function selectedChoice() {
        var chosen = document.querySelector('#reminderOptions input:checked');
        return chosen ? chosen.value : '';
    }

    function fireTimeFor(start, choice) {
        if (choice === 'custom') {
            var input = document.getElementById('reminderCustomTime');
            if (!input || !input.value) return null;
            var custom = new Date(input.value);
            return isNaN(custom.getTime()) ? null : custom;
        }
        var offset = OFFSETS.filter(function (item) { return item.id === choice; })[0];
        if (!offset) return null;
        return new Date(start.getTime() - offset.ms);
    }

    function updatePreview() {
        var note = document.getElementById('reminderNote');
        var error = document.getElementById('reminderError');
        if (!note || !activeButton) return;
        error.hidden = true;
        var event = readCard(activeButton);
        var start = parseStart(event.date, event.time);
        var choice = selectedChoice();
        if (!start) {
            note.textContent = 'This event has no date, so a reminder cannot be saved.';
            return;
        }
        var fireAt = fireTimeFor(start, choice);
        if (!fireAt) {
            note.textContent = 'Choose a date and time for the reminder.';
            return;
        }
        if (fireAt.getTime() <= Date.now()) {
            note.textContent = 'That time has already passed. Choose a later reminder.';
            return;
        }
        note.textContent = 'You will be reminded ' + formatWhen(fireAt) + '. A calendar file will download so your phone can alert you after you leave this page.';
    }

    function openModal(button) {
        activeButton = button;
        var modal = ensureModal();
        var event = readCard(button);
        var start = parseStart(event.date, event.time);
        var existing = findReminder(event);
        document.getElementById('reminderEventName').textContent = event.title || 'Event';
        document.getElementById('reminderEventMeta').textContent = [event.date, event.time, event.location].filter(Boolean).join(' · ');
        document.getElementById('reminderError').hidden = true;

        var options = document.getElementById('reminderOptions');
        var html = '';
        var firstFuture = '';
        OFFSETS.forEach(function (offset) {
            var when = start ? new Date(start.getTime() - offset.ms) : null;
            var past = !when || when.getTime() <= Date.now();
            if (!past && !firstFuture) firstFuture = offset.id;
            html += '<label class="reminder-option">' +
                '<input type="radio" name="reminderWhen" value="' + offset.id + '"' + (past ? ' disabled' : '') + '>' +
                '<span>' + offset.label + (when ? '<small>' + formatWhen(when) + (past ? ' · already passed' : '') + '</small>' : '') + '</span>' +
                '</label>';
        });
        var customValue = '';
        if (existing) customValue = toDateTimeLocal(new Date(existing.fireAt));
        else if (!firstFuture) customValue = toDateTimeLocal(new Date(Date.now() + 60 * 60 * 1000));
        html += '<label class="reminder-option">' +
            '<input type="radio" name="reminderWhen" value="custom">' +
            '<span>Pick a date and time<small><input type="datetime-local" id="reminderCustomTime" class="reminder-custom-time" value="' + customValue + '"></small></span>' +
            '</label>';
        options.innerHTML = html;

        var customInput = document.getElementById('reminderCustomTime');
        customInput.addEventListener('input', function () {
            var customRadio = options.querySelector('input[value="custom"]');
            if (customRadio) customRadio.checked = true;
            updatePreview();
        });

        var selected = existing && existing.offsetId ? existing.offsetId : (firstFuture || 'custom');
        var selectedInput = options.querySelector('input[value="' + selected + '"]');
        if (!selectedInput || selectedInput.disabled) selectedInput = options.querySelector('input[value="custom"]');
        if (selectedInput) selectedInput.checked = true;

        document.getElementById('reminderRemove').hidden = !existing;
        document.getElementById('reminderSave').textContent = existing ? 'Update reminder' : 'Set reminder';
        modal.hidden = false;
        updatePreview();
        var focusTarget = options.querySelector('input:checked') || options.querySelector('input');
        if (focusTarget) focusTarget.focus();
    }

    function toDateTimeLocal(date) {
        return date.getFullYear() + '-' + pad(date.getMonth() + 1) + '-' + pad(date.getDate()) +
            'T' + pad(date.getHours()) + ':' + pad(date.getMinutes());
    }

    function showError(message) {
        var error = document.getElementById('reminderError');
        error.hidden = false;
        error.textContent = message;
    }

    function upsertReminder(reminder) {
        var list = loadAll().filter(function (item) { return item.id !== reminder.id; });
        list.push(reminder);
        saveAll(list);
        schedule(reminder);
    }

    async function saveFromModal() {
        if (!activeButton) return;
        var event = readCard(activeButton);
        var start = parseStart(event.date, event.time);
        if (!start || isNaN(start.getTime())) {
            showError('This event has no usable date.');
            return;
        }
        var choice = selectedChoice();
        var fireAt = fireTimeFor(start, choice);
        if (!fireAt || isNaN(fireAt.getTime())) {
            showError('Choose when you want to be reminded.');
            return;
        }
        if (fireAt.getTime() <= Date.now() + 5000) {
            showError('Choose a reminder time at least a few seconds from now.');
            return;
        }

        var reminder = {
            id: eventKey(event),
            title: event.title,
            date: event.date,
            time: event.time,
            location: event.location,
            description: event.description,
            offsetId: choice,
            start: start.toISOString(),
            fireAt: fireAt.getTime(),
            notified: false
        };
        upsertReminder(reminder);

        var permissionPromise = null;
        if (window.Notification && Notification.permission === 'default') {
            try {
                permissionPromise = Notification.requestPermission();
            } catch (error) {
                permissionPromise = null;
            }
        }
        downloadIcs(event, start, fireAt.getTime());
        refresh();

        var permission = window.Notification ? Notification.permission : 'denied';
        if (permissionPromise) {
            try {
                permission = await permissionPromise;
            } catch (error) {
                permission = window.Notification ? Notification.permission : 'denied';
            }
        }

        var note = document.getElementById('reminderNote');
        var extra = permission === 'granted'
            ? ' This browser will also notify you if the events page is still open.'
            : ' Open the downloaded calendar file and add it so your phone alerts you.';
        note.textContent = '';
        note.appendChild(document.createTextNode('Reminder saved for ' + formatWhen(fireAt) + '.' + extra + ' '));
        var calendarLink = document.createElement('a');
        calendarLink.href = googleCalendarUrl(event, fireAt.getTime());
        calendarLink.target = '_blank';
        calendarLink.rel = 'noopener';
        calendarLink.textContent = 'Add to Google Calendar';
        note.appendChild(calendarLink);
        document.getElementById('reminderError').hidden = true;
        document.getElementById('reminderRemove').hidden = false;
        document.getElementById('reminderSave').textContent = 'Update reminder';
    }

    function removeFromModal() {
        if (!activeButton) return;
        var event = readCard(activeButton);
        var key = eventKey(event);
        saveAll(loadAll().filter(function (item) { return item.id !== key; }));
        if (timers[key]) {
            clearTimeout(timers[key]);
            delete timers[key];
        }
        refresh();
        closeModal();
    }

    function notify(reminder) {
        if (!window.Notification || Notification.permission !== 'granted') return;
        var body = [reminder.location, reminder.date, reminder.time].filter(Boolean).join(' · ');
        try {
            new Notification('Reminder: ' + (reminder.title || 'School event'), { body: body });
        } catch (error) {
            return;
        }
    }

    function markNotified(id) {
        var list = loadAll();
        var changed = false;
        list.forEach(function (item) {
            if (item.id === id && !item.notified) {
                item.notified = true;
                changed = true;
            }
        });
        if (changed) saveAll(list);
    }

    function schedule(reminder) {
        if (timers[reminder.id]) clearTimeout(timers[reminder.id]);
        var delay = reminder.fireAt - Date.now();
        if (delay <= 0 || reminder.notified) return;
        if (delay > 2147483647) return;
        timers[reminder.id] = setTimeout(function () {
            var current = loadAll().filter(function (item) { return item.id === reminder.id; })[0];
            if (!current || current.notified) return;
            notify(current);
            markNotified(current.id);
            refresh();
        }, delay);
    }

    function checkDue() {
        var now = Date.now();
        loadAll().forEach(function (reminder) {
            if (reminder.notified) return;
            var delay = reminder.fireAt - now;
            if (delay <= 0 && delay > -6 * 60 * 60 * 1000) {
                notify(reminder);
                markNotified(reminder.id);
            } else if (delay <= -6 * 60 * 60 * 1000) {
                markNotified(reminder.id);
            } else {
                schedule(reminder);
            }
        });
        refresh();
    }

    document.addEventListener('click', function (event) {
        var button = event.target && event.target.closest ? event.target.closest('.event-reminder-btn') : null;
        if (!button) return;
        event.preventDefault();
        openModal(button);
    });

    function mount() {
        var root = document.getElementById('events-container');
        if (!root || root.getAttribute('data-reminders-bound') === '1') {
            decorate(root);
            return;
        }
        root.setAttribute('data-reminders-bound', '1');
        decorate(root);
        new MutationObserver(function () { decorate(root); }).observe(root, { childList: true });
    }

    window.EventReminders = {
        mount: mount,
        refresh: refresh,
        parseStart: parseStart,
        buildIcs: buildIcs
    };

    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', function () {
            mount();
            checkDue();
        });
    } else {
        mount();
        checkDue();
    }
    setInterval(checkDue, 15000);
})();
