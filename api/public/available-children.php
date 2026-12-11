<?php
/**
 * Public profiles for the sponsorship page.
 * Reads the SMS feed URL from sponsorship settings, then returns a limited,
 * sanitized list. Children are not stored on this site.
 */
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');

require_once __DIR__ . '/../../config/config.php';
require_once __DIR__ . '/../../includes/sms-profiles.php';

function sms_public_response(array $payload, int $status = 200, int $cacheSeconds = 0): void
{
    http_response_code($status);
    if ($cacheSeconds > 0) {
        header('Cache-Control: public, max-age=' . $cacheSeconds);
    } else {
        header('Cache-Control: no-store');
    }
    echo json_encode($payload, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
}

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'GET') {
    sms_public_response(['error' => 'Method not allowed'], 405);
    return;
}

try {
    $db = getDB();
    $row = $db->fetchOne(
        "SELECT * FROM sponsorship_content WHERE is_active = 1 ORDER BY created_at DESC LIMIT 1"
    );
} catch (Exception $e) {
    error_log('Available children settings error');
    sms_public_response([
        'configured' => false,
        'children' => [],
        'count' => 0,
    ]);
    return;
}

$settings = sms_settings_from_row(is_array($row) ? $row : null);
if ($settings['sms_profiles_url'] === null) {
    sms_public_response([
        'configured' => false,
        'shuffle' => $settings['sms_shuffle_mode'],
        'limit' => $settings['sms_profile_count'],
        'children' => [],
        'count' => 0,
    ]);
    return;
}

try {
    $feed = sms_fetch_feed($settings['sms_profiles_url']);
    $lookupId = substr(preg_replace('/[^A-Za-z0-9_-]/', '', (string) ($_GET['id'] ?? '')), 0, 40);
    $lookupSlug = substr(preg_replace('/[^a-z0-9-]/', '', strtolower((string) ($_GET['slug'] ?? ''))), 0, 80);
    if ($lookupId !== '' || $lookupSlug !== '') {
        $match = null;
        foreach (array_slice($feed['children'], 0, SMS_FEED_ROW_CAP) as $row) {
            $child = sms_clean_child($row);
            if (!$child) {
                continue;
            }
            $idMatch = $lookupId !== '' && $child['id'] === $lookupId;
            $slugMatch = $lookupSlug !== '' && $child['slug'] !== '' && $child['slug'] === $lookupSlug;
            if ($idMatch || $slugMatch) {
                $match = $child;
                break;
            }
        }
        if ($match === null) {
            sms_public_response(['configured' => true, 'child' => null], 404);
            return;
        }
        sms_public_response(['configured' => true, 'child' => $match], 200, 120);
        return;
    }

    $selectedIds = sms_selected_ids(is_array($row) ? ($row['sms_selected_ids'] ?? []) : []);
    $children = sms_prepare_children(
        $feed['children'],
        $settings['sms_profile_count'],
        $settings['sms_shuffle_mode'],
        $selectedIds
    );
    $chosen = $selectedIds !== [];
    $generatedAt = null;
    if (!empty($feed['generatedAt']) && is_string($feed['generatedAt']) && strlen($feed['generatedAt']) <= 40) {
        $generatedAt = $feed['generatedAt'];
    }

    sms_public_response([
        'configured' => true,
        'shuffle' => $chosen ? 'none' : $settings['sms_shuffle_mode'],
        'limit' => $chosen ? max(1, count($children)) : $settings['sms_profile_count'],
        'chosen' => $chosen,
        'generatedAt' => $generatedAt,
        'count' => count($children),
        'children' => $children,
    ], 200, 120);
} catch (Exception $e) {
    error_log('Available children feed error');
    sms_public_response([
        'configured' => true,
        'shuffle' => $settings['sms_shuffle_mode'],
        'limit' => $settings['sms_profile_count'],
        'children' => [],
        'count' => 0,
        'error' => 'unavailable',
    ]);
}
