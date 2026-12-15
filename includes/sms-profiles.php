<?php
/**
 * Live "available for sponsors" profiles from the Sponsorship Management System.
 * Staff store one feed URL plus display settings. Child records are not saved here.
 */

const SMS_PROFILE_COUNT_MAX = 24;
const SMS_PROFILE_COUNT_DEFAULT = 6;
const SMS_SESSION_POOL = 120;
const SMS_FEED_ROW_CAP = 500;

function sms_clip(string $value, int $max): string
{
    if (function_exists('mb_substr')) {
        return mb_substr($value, 0, $max);
    }
    return substr($value, 0, $max);
}

function sms_public_text($value, int $max): string
{
    $text = preg_replace('/\s+/', ' ', trim(strip_tags((string) $value)));
    return sms_clip($text, $max);
}

function sms_first_text($row, array $keys, int $max): string
{
    if (!is_array($row)) {
        return '';
    }
    foreach ($keys as $key) {
        if (empty($row[$key]) || !is_string($row[$key])) {
            continue;
        }
        $text = sms_public_text($row[$key], $max);
        if ($text !== '') {
            return $text;
        }
    }
    return '';
}

function sms_ip_is_public(string $ip): bool
{
    return filter_var(
        $ip,
        FILTER_VALIDATE_IP,
        FILTER_FLAG_NO_PRIV_RANGE | FILTER_FLAG_NO_RES_RANGE
    ) !== false;
}

/**
 * Accept only https URLs on a public host. DNS is checked when fetching so a
 * saved URL cannot point at a private or link-local address.
 */
function sms_feed_url_is_safe(string $url, bool $checkDns = false): bool
{
    if (strlen($url) > 1000 || !preg_match('#^https://#i', $url)) {
        return false;
    }

    $parts = parse_url($url);
    if (!$parts || empty($parts['host']) || empty($parts['scheme'])) {
        return false;
    }
    if (strcasecmp($parts['scheme'], 'https') !== 0) {
        return false;
    }
    if (isset($parts['user']) || isset($parts['pass'])) {
        return false;
    }

    $host = strtolower(trim($parts['host'], '[]'));
    if (
        $host === '' ||
        $host === 'localhost' ||
        $host === 'metadata.google.internal' ||
        substr($host, -6) === '.local' ||
        substr($host, -10) === '.internal' ||
        substr($host, -6) === '.localdomain'
    ) {
        return false;
    }

    if (filter_var($host, FILTER_VALIDATE_IP)) {
        return sms_ip_is_public($host);
    }
    if (strpos($host, '.') === false) {
        return false;
    }

    if ($checkDns) {
        $ips = @gethostbynamel($host);
        if (is_array($ips)) {
            foreach ($ips as $ip) {
                if (!sms_ip_is_public($ip)) {
                    return false;
                }
            }
        }
    }

    return true;
}

function sms_photo_url_is_safe(string $url): bool
{
    return sms_feed_url_is_safe($url, false);
}

function sms_photo_url($value): string
{
    if (!is_string($value)) {
        return '';
    }
    $url = trim($value);
    if (stripos($url, 'http://') === 0) {
        $url = 'https://' . substr($url, 7);
    }
    $parts = parse_url($url);
    $path = is_array($parts) ? (string) ($parts['path'] ?? '') : '';
    $host = is_array($parts) ? strtolower((string) ($parts['host'] ?? '')) : '';
    if ($host === 'scf-sms.duckdns.org' && strpos($path, '/photos/') === 0) {
        $url = 'https://spo.sukrop.org' . $path;
    }
    if ($url !== '' && sms_photo_url_is_safe($url)) {
        return $url;
    }
    return '';
}

function sms_money($value): ?float
{
    if ($value === null || $value === '' || !is_numeric($value)) {
        return null;
    }
    $amount = (float) $value;
    if ($amount < 0 || $amount > 100000) {
        return null;
    }
    return round($amount, 2);
}

function sms_profile_name(array $row): string
{
    $english = sms_first_text($row, [
        'englishName',
        'english_name',
        'givenName',
        'given_name',
        'firstName',
        'first_name',
        'otherName',
        'other_name',
        'otherNames',
        'other_names',
        'christianName',
        'christian_name',
        'preferredName',
        'preferred_name',
    ], 80);
    if ($english !== '') {
        return $english;
    }

    $display = preg_replace('/\s+/', ' ', trim(strip_tags((string) ($row['displayName'] ?? ''))));
    $full = preg_replace('/\s+/', ' ', trim(strip_tags((string) ($row['name'] ?? ''))));
    if ($full !== '' && $display !== '' && stripos($full, $display) === 0) {
        $rest = trim(substr($full, strlen($display)));
        if ($rest !== '') {
            return sms_clip($rest, 80);
        }
    }

    $source = $display !== '' ? $display : $full;
    $parts = $source === '' ? [] : preg_split('/\s+/', $source);
    if (count($parts) > 1) {
        array_shift($parts);
        return sms_clip(implode(' ', $parts), 80);
    }

    return sms_clip($source, 80);
}

function sms_clean_child($row): ?array
{
    if (!is_array($row)) {
        return null;
    }

    $id = preg_replace('/[^A-Za-z0-9_-]/', '', trim((string) ($row['id'] ?? '')));
    $id = sms_clip($id, 40);
    $name = sms_profile_name($row);
    if ($id === '' || $name === '') {
        return null;
    }

    $slug = preg_replace('/[^a-z0-9-]/', '', strtolower(trim((string) ($row['slug'] ?? ''))));
    $slug = sms_clip($slug, 80);

    $age = null;
    if (isset($row['age']) && is_numeric($row['age'])) {
        $ageNumber = (int) $row['age'];
        if ($ageNumber >= 0 && $ageNumber <= 25) {
            $age = $ageNumber;
        }
    }

    $gender = preg_replace('/[^a-z]/', '', strtolower(trim((string) ($row['gender'] ?? ''))));
    $gender = sms_clip($gender, 20);

    $level = preg_replace('/[^A-Za-z0-9 \-]/', '', trim((string) ($row['educationLevel'] ?? '')));
    $level = sms_clip(preg_replace('/\s+/', ' ', $level), 40);

    $photo = sms_photo_url($row['photoUrl'] ?? '');

    $waiting = '';
    if (!empty($row['waitingSince']) && preg_match('/^\d{4}-\d{2}-\d{2}$/', (string) $row['waitingSince'])) {
        $waiting = (string) $row['waitingSince'];
    }

    $updated = '';
    if (!empty($row['updatedAt']) && is_string($row['updatedAt']) && strlen($row['updatedAt']) <= 40) {
        $updated = $row['updatedAt'];
    }

    return [
        'id' => $id,
        'slug' => $slug,
        'displayName' => $name,
        'age' => $age,
        'gender' => $gender,
        'educationLevel' => $level,
        'photoUrl' => $photo,
        'waitingSince' => $waiting,
        'monthlyUsd' => sms_money($row['monthlyUsd'] ?? null),
        'monthlyAud' => sms_money($row['monthlyAud'] ?? null),
        'updatedAt' => $updated,
        'about' => sms_first_text($row, ['about', 'bio', 'story', 'description'], 500),
        'favoriteSubject' => sms_first_text($row, ['favoriteSubject', 'favouriteSubject', 'favorite_subject'], 80),
        'hopesToBecome' => sms_first_text($row, ['hopesToBecome', 'hopes_to_become', 'hope', 'aspiration'], 80),
        'livesWith' => sms_first_text($row, ['livesWith', 'lives_with'], 80),
    ];
}

function sms_seeded_shuffle(array $items, string $seed): array
{
    $count = count($items);
    for ($i = $count - 1; $i > 0; $i--) {
        $hash = hash('sha256', $seed . '|' . $i);
        $j = hexdec(substr($hash, 0, 8)) % ($i + 1);
        $tmp = $items[$i];
        $items[$i] = $items[$j];
        $items[$j] = $tmp;
    }
    return $items;
}

function sms_clamp_count($value): int
{
    $count = (int) $value;
    if ($count < 1) {
        return SMS_PROFILE_COUNT_DEFAULT;
    }
    if ($count > SMS_PROFILE_COUNT_MAX) {
        return SMS_PROFILE_COUNT_MAX;
    }
    return $count;
}

function sms_normalize_shuffle($value): string
{
    $mode = strtolower(trim((string) $value));
    if (!in_array($mode, ['none', 'daily', 'session'], true)) {
        return 'daily';
    }
    return $mode;
}

/**
 * @return array{sms_profiles_url:?string,sms_profile_count:int,sms_shuffle_mode:string}
 */
function sms_settings_from_row(?array $row): array
{
    $url = trim((string) ($row['sms_profiles_url'] ?? ''));
    if ($url === '' || !sms_feed_url_is_safe($url, false)) {
        $url = null;
    }

    return [
        'sms_profiles_url' => $url,
        'sms_profile_count' => sms_clamp_count($row['sms_profile_count'] ?? SMS_PROFILE_COUNT_DEFAULT),
        'sms_shuffle_mode' => sms_normalize_shuffle($row['sms_shuffle_mode'] ?? 'daily'),
    ];
}

/**
 * Validate admin input. A blank URL hides the live section. A filled URL must be https.
 *
 * @return array{sms_profiles_url:?string,sms_profile_count:int,sms_shuffle_mode:string}
 */
function sms_normalize_admin_input(array $input): array
{
    $url = trim((string) ($input['sms_profiles_url'] ?? ''));
    if ($url === '') {
        $urlValue = null;
    } elseif (!sms_feed_url_is_safe($url, false)) {
        throw new InvalidArgumentException('SMS profiles URL must be a public https link.');
    } else {
        $urlValue = $url;
    }

    $count = isset($input['sms_profile_count']) ? (int) $input['sms_profile_count'] : SMS_PROFILE_COUNT_DEFAULT;
    if ($count < 1 || $count > SMS_PROFILE_COUNT_MAX) {
        throw new InvalidArgumentException('Number of profiles must be between 1 and 24.');
    }

    $mode = strtolower(trim((string) ($input['sms_shuffle_mode'] ?? 'daily')));
    if (!in_array($mode, ['none', 'daily', 'session'], true)) {
        throw new InvalidArgumentException('Shuffle mode must be none, daily, or session.');
    }

    return [
        'sms_profiles_url' => $urlValue,
        'sms_profile_count' => $count,
        'sms_shuffle_mode' => $mode,
    ];
}

function sms_selected_ids($value): array
{
    if (is_string($value)) {
        $decoded = json_decode($value, true);
        $value = is_array($decoded) ? $decoded : [];
    }
    if (!is_array($value)) {
        return [];
    }
    $ids = [];
    foreach ($value as $id) {
        $id = substr(preg_replace('/[^A-Za-z0-9_-]/', '', (string) $id), 0, 40);
        if ($id === '' || in_array($id, $ids, true)) {
            continue;
        }
        $ids[] = $id;
        if (count($ids) >= SMS_PROFILE_COUNT_MAX) {
            break;
        }
    }
    return $ids;
}

function sms_prepare_children(array $rows, int $limit, string $shuffle, array $selectedIds = []): array
{
    $clean = [];
    foreach (array_slice($rows, 0, SMS_FEED_ROW_CAP) as $row) {
        $child = sms_clean_child($row);
        if ($child) {
            $clean[] = $child;
        }
    }

    if ($selectedIds) {
        $byId = [];
        foreach ($clean as $child) {
            $byId[$child['id']] = $child;
        }
        $picked = [];
        foreach ($selectedIds as $id) {
            if (isset($byId[$id])) {
                $picked[] = $byId[$id];
            }
        }
        return $picked;
    }

    if ($shuffle === 'daily') {
        $clean = sms_seeded_shuffle($clean, 'daily|' . date('Y-m-d'));
        return array_slice($clean, 0, $limit);
    }
    if ($shuffle === 'session') {
        return array_slice($clean, 0, SMS_SESSION_POOL);
    }
    return array_slice($clean, 0, $limit);
}

function sms_fetch_feed(string $url): array
{
    $current = $url;
    $body = false;
    $status = 0;

    for ($hop = 0; $hop < 3; $hop++) {
        if (!sms_feed_url_is_safe($current, true)) {
            throw new RuntimeException('Profiles URL is not allowed');
        }

        if (function_exists('curl_init')) {
            $handle = curl_init($current);
            $options = [
                CURLOPT_RETURNTRANSFER => true,
                CURLOPT_FOLLOWLOCATION => false,
                CURLOPT_CONNECTTIMEOUT => 5,
                CURLOPT_TIMEOUT => 8,
                CURLOPT_HTTPHEADER => ['Accept: application/json'],
                CURLOPT_USERAGENT => 'SchoolWebsite/1.0',
            ];
            if (defined('CURLOPT_PROTOCOLS') && defined('CURLPROTO_HTTPS')) {
                $options[CURLOPT_PROTOCOLS] = CURLPROTO_HTTPS;
            }
            curl_setopt_array($handle, $options);
            $body = curl_exec($handle);
            $status = (int) curl_getinfo($handle, CURLINFO_HTTP_CODE);
            $redirect = curl_getinfo($handle, CURLINFO_REDIRECT_URL);
            curl_close($handle);
        } else {
            $context = stream_context_create([
                'http' => [
                    'method' => 'GET',
                    'timeout' => 8,
                    'follow_location' => 0,
                    'header' => "Accept: application/json\r\nUser-Agent: SchoolWebsite/1.0\r\n",
                ],
                'ssl' => [
                    'verify_peer' => true,
                    'verify_peer_name' => true,
                ],
            ]);
            $body = @file_get_contents($current, false, $context);
            $status = 200;
            $redirect = '';
            if (isset($http_response_header) && is_array($http_response_header)) {
                foreach ($http_response_header as $headerLine) {
                    if (preg_match('#^HTTP/\S+\s+(\d+)#', $headerLine, $match)) {
                        $status = (int) $match[1];
                    }
                    if (preg_match('#^Location:\s*(\S+)#i', $headerLine, $match)) {
                        $redirect = $match[1];
                    }
                }
            }
        }

        if ($body === false) {
            throw new RuntimeException('Could not reach the profiles feed');
        }
        if ($status >= 300 && $status < 400 && !empty($redirect)) {
            $current = sms_resolve_redirect($current, (string) $redirect);
            continue;
        }
        if ($status !== 200) {
            throw new RuntimeException('Profiles feed returned an error');
        }
        if (strlen($body) > 1048576) {
            throw new RuntimeException('Profiles feed is too large');
        }

        $data = json_decode($body, true);
        if (!is_array($data) || !isset($data['children']) || !is_array($data['children'])) {
            throw new RuntimeException('Profiles feed was not in the expected format');
        }
        return $data;
    }

    throw new RuntimeException('Profiles feed redirected too many times');
}

function sms_resolve_redirect(string $current, string $location): string
{
    if (preg_match('#^https://#i', $location)) {
        return $location;
    }
    $parts = parse_url($current);
    $origin = 'https://' . $parts['host'] . (isset($parts['port']) ? ':' . $parts['port'] : '');
    if (strpos($location, '/') === 0) {
        return $origin . $location;
    }
    $path = isset($parts['path']) ? $parts['path'] : '/';
    $dir = rtrim(str_replace('\\', '/', dirname($path)), '/');
    return $origin . ($dir === '' || $dir === '.' ? '' : $dir) . '/' . $location;
}
