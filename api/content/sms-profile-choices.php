<?php
/**
 * Admin preview of the live SMS profiles so staff can choose who appears.
 * Children are not stored. The response is the public card fields only.
 */
ob_start();
ini_set('display_errors', 0);
error_reporting(E_ALL);

require_once __DIR__ . '/../../config/config.php';
require_once __DIR__ . '/../../includes/auth.php';
require_once __DIR__ . '/../../includes/sms-profiles.php';

ob_clean();
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: private, no-store');

$auth = getAuth();
if (!$auth->isLoggedIn() || !$auth->isAdmin()) {
    http_response_code(403);
    echo json_encode(['error' => 'Unauthorized']);
    exit;
}

if (($_SERVER['REQUEST_METHOD'] ?? 'GET') !== 'POST') {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
    exit;
}

try {
    $input = json_decode(file_get_contents('php://input'), true);
    if (!is_array($input)) {
        $input = [];
    }
    $url = trim((string) ($input['sms_profiles_url'] ?? ''));
    if ($url === '' || !sms_feed_url_is_safe($url, false)) {
        throw new InvalidArgumentException('SMS profiles URL must be a public https link.');
    }

    $feed = sms_fetch_feed($url);
    $children = [];
    foreach (array_slice($feed['children'], 0, SMS_FEED_ROW_CAP) as $row) {
        $child = sms_clean_child($row);
        if (!$child) {
            continue;
        }
        $children[] = [
            'id' => $child['id'],
            'slug' => $child['slug'],
            'displayName' => $child['displayName'],
            'age' => $child['age'],
            'educationLevel' => $child['educationLevel'],
            'photoUrl' => $child['photoUrl'],
        ];
    }

    echo json_encode([
        'children' => $children,
        'count' => count($children),
    ], JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
} catch (InvalidArgumentException $invalid) {
    http_response_code(400);
    echo json_encode(['error' => $invalid->getMessage()]);
} catch (Exception $e) {
    error_log('SMS profile choices error');
    http_response_code(502);
    echo json_encode(['error' => 'The profiles could not be loaded from that link.']);
}
