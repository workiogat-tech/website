<?php
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: public, max-age=30, stale-while-revalidate=60');

ob_start();
ini_set('display_errors', 0);
error_reporting(E_ALL);

require_once __DIR__ . '/../../config/config.php';

$enabled = 0;
try {
    $db = getDB();
    try {
        $db->query("ALTER TABLE site_settings ADD COLUMN IF NOT EXISTS block_inspection INTEGER DEFAULT 0");
    } catch (Exception $e) {
    }
    $row = $db->fetchOne("SELECT block_inspection FROM site_settings ORDER BY id DESC LIMIT 1");
    if ($row && !empty($row['block_inspection'])) {
        $enabled = 1;
    }
} catch (Exception $e) {
    $enabled = 0;
}

ob_clean();
echo json_encode(['success' => true, 'block_inspection' => $enabled]);
