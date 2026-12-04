<?php
/**
 * Save the gallery category for one photo.
 */
ob_start();
ini_set('display_errors', 0);
error_reporting(E_ALL);

require_once __DIR__ . '/../../config/config.php';
require_once __DIR__ . '/../../includes/auth.php';

ob_clean();
header('Content-Type: application/json');

$auth = getAuth();
if (!$auth->isLoggedIn() || !$auth->isAdmin()) {
    http_response_code(403);
    echo json_encode(['error' => 'Unauthorized']);
    ob_end_flush();
    exit;
}

$db = getDB();

try {
    $db->query("ALTER TABLE media ADD COLUMN IF NOT EXISTS category VARCHAR(100)");
} catch (Exception $e) {
    error_log('media.category was not added: ' . $e->getMessage());
}

$input = json_decode(file_get_contents('php://input'), true);
if (!is_array($input)) {
    $input = $_POST;
}

$id = $input['id'] ?? null;
$category = strtolower(trim((string) ($input['category'] ?? '')));
$allowed = ['', 'vocational', 'academics', 'sports'];
if (!is_numeric($id) || !in_array($category, $allowed, true)) {
    http_response_code(400);
    echo json_encode(['error' => 'Choose a gallery photo and a category.']);
    ob_end_flush();
    exit;
}

try {
    $db->update(
        "UPDATE media SET category = ?, updated_at = NOW() WHERE id = ?",
        [$category === '' ? null : $category, (int) $id]
    );
    echo json_encode(['success' => true, 'id' => (int) $id, 'category' => $category]);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Failed to save the category: ' . $e->getMessage()]);
}

ob_end_flush();
