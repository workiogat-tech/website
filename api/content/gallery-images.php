<?php
/**
 * Public gallery photos, including the category used by the filter buttons.
 */
ob_start();
ini_set('display_errors', 0);
error_reporting(E_ALL);

require_once __DIR__ . '/../../config/config.php';

ob_clean();
header('Content-Type: application/json');

$db = getDB();

try {
    $db->query("ALTER TABLE media ADD COLUMN IF NOT EXISTS category VARCHAR(100)");
} catch (Exception $e) {
    error_log('media.category was not added: ' . $e->getMessage());
}

try {
    $images = $db->fetchAll(
        "SELECT m.id, m.original_name, m.filename, m.file_path, m.category
         FROM media m
         LEFT JOIN media_sections ms ON ms.id = m.section_id
         WHERE LOWER(COALESCE(ms.name, '')) = 'gallery'
         ORDER BY m.id DESC
         LIMIT 200"
    );
    if (!$images) {
        $images = $db->fetchAll(
            "SELECT id, original_name, filename, file_path, category
             FROM media
             ORDER BY id DESC
             LIMIT 200"
        );
    }
    $formatted = [];
    foreach ($images as $item) {
        $path = $item['file_path'] ?? '';
        if ($path === '' && !empty($item['filename'])) {
            $path = '/uploads/' . ltrim($item['filename'], '/');
        }
        if ($path === '') {
            continue;
        }
        $formatted[] = [
            'id' => $item['id'],
            'file_path' => $path,
            'file_url' => $path,
            'filename' => $item['filename'] ?? '',
            'original_name' => $item['original_name'] ?? ($item['filename'] ?? 'Gallery Image'),
            'category' => $item['category'] ?? '',
        ];
    }
    echo json_encode(['success' => true, 'images' => $formatted], JSON_UNESCAPED_SLASHES);
} catch (Exception $e) {
    http_response_code(500);
    echo json_encode(['error' => 'Failed to fetch gallery images: ' . $e->getMessage()]);
}

ob_end_flush();
