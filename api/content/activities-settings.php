<?php
/**
 * Activities Settings API
 */
// Start output buffering to catch any unexpected output
ob_start();

// Suppress error display for API endpoints (errors will be logged but not displayed)
ini_set('display_errors', 0);
error_reporting(E_ALL);

require_once __DIR__ . '/../../config/config.php';

// Clear any output that may have been generated
ob_clean();

// Set JSON header
header('Content-Type: application/json');

$db = getDB();
$method = $_SERVER['REQUEST_METHOD'];

if ($method !== 'GET') {
try {
    $tableExists = $db->fetchOne("SHOW TABLES LIKE 'activities_settings'");
    if (!$tableExists) {
        $db->query("CREATE TABLE IF NOT EXISTS activities_settings (
            id INT AUTO_INCREMENT PRIMARY KEY,
            hero_image VARCHAR(500),
            title VARCHAR(200) DEFAULT 'Events',
            subtitle TEXT,
            is_active BOOLEAN DEFAULT TRUE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
    }
    foreach (['section_title VARCHAR(200)', 'section_subtitle TEXT', 'empty_message TEXT'] as $column) {
        try {
            $db->query("ALTER TABLE activities_settings ADD COLUMN IF NOT EXISTS {$column}");
        } catch (Exception $columnError) {
            error_log('Events column was not added: ' . $columnError->getMessage());
        }
    }
} catch (Exception $e) {
    error_log("Activities settings table check error: " . $e->getMessage());
}
}

if ($method === 'GET') {
    try {
        $content = $db->fetchOne(
            "SELECT * FROM activities_settings WHERE is_active = 1 ORDER BY created_at DESC LIMIT 1"
        );
        
        if (!$content) {
            $content = [];
        }
        try {
            $content['activities'] = $db->fetchAll("SELECT * FROM activities WHERE is_active = 1 ORDER BY created_at DESC");
        } catch (Exception $listError) {
            $content['activities'] = [];
        }
        echo json_encode($content);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Failed to fetch events settings: ' . $e->getMessage()]);
    }
} elseif ($method === 'POST' || $method === 'PUT') {
    try {
        require_once __DIR__ . '/../../includes/auth.php';
        $auth = getAuth();
        if (!$auth->isLoggedIn() || !$auth->isAdmin()) {
            http_response_code(403);
            echo json_encode(['error' => 'Unauthorized']);
            exit;
        }
        
        // Handle both JSON and form data
        $contentType = $_SERVER['CONTENT_TYPE'] ?? '';
        if (strpos($contentType, 'application/json') !== false) {
            $input = json_decode(file_get_contents('php://input'), true);
            if (json_last_error() !== JSON_ERROR_NONE) {
                throw new Exception('Invalid JSON: ' . json_last_error_msg());
            }
        } else {
            $input = $_POST;
        }
        
        if (empty($input)) {
            throw new Exception('No data provided');
        }
        
        // Allowed fields
        $allowedFields = ['hero_image', 'title', 'subtitle', 'section_title', 'section_subtitle', 'empty_message'];
        
        $existing = $db->fetchOne("SELECT * FROM activities_settings WHERE is_active = 1 ORDER BY created_at DESC LIMIT 1");
        if (is_array($existing)) {
            foreach ($allowedFields as $keep) {
                if (!array_key_exists($keep, $input) && array_key_exists($keep, $existing) && $existing[$keep] !== null && $existing[$keep] !== '') {
                    $input[$keep] = $existing[$keep];
                }
            }
        }

        // Filter and validate input
        $fields = ['is_active'];
        $values = [1];
        
        foreach ($input as $key => $value) {
            if ($key !== 'id' && $key !== 'is_active' && in_array($key, $allowedFields)) {
                $fields[] = $key;
                $values[] = ($value === '' || $value === null) ? null : $value;
            }
        }
        
        if (count($fields) <= 1) {
            throw new Exception('No valid fields to save');
        }
        
        // Get existing content to update or create new
        $existing = $db->fetchOne("SELECT * FROM activities_settings WHERE is_active = 1 ORDER BY created_at DESC LIMIT 1");
        
        if ($existing) {
            // Update existing - deactivate old, create new active one
            $db->update("UPDATE activities_settings SET is_active = 0 WHERE id = ?", [$existing['id']]);
        }
        
        // Insert new record
        $placeholders = array_fill(0, count($values), '?');
        $sql = "INSERT INTO activities_settings (" . implode(', ', $fields) . ", created_at) VALUES (" . implode(', ', $placeholders) . ", NOW())";
        $id = $db->insert($sql, $values);
        
        if (!$id) {
            throw new Exception('Failed to save events settings');
        }
        
        echo json_encode(['success' => true, 'id' => $id, 'message' => 'Events settings saved successfully']);
    } catch (Exception $e) {
        error_log("Activities Settings API Error: " . $e->getMessage());
        http_response_code(500);
        echo json_encode(['error' => 'Failed to save events settings: ' . $e->getMessage()]);
    }
} else {
    http_response_code(405);
    echo json_encode(['error' => 'Method not allowed']);
}

// Clean output buffer and send response
$output = ob_get_clean();
$trimmed = trim($output);
if ($trimmed === '') {
    // Response was already sent.
} elseif ($trimmed[0] === '{' || $trimmed[0] === '[') {
    echo $output;
} else {
    error_log("Unexpected output in activities-settings.php: " . substr($output, 0, 200));
    if (!headers_sent()) {
        http_response_code(500);
        header('Content-Type: application/json');
    }
    echo json_encode(['error' => 'Server returned invalid response. Check error logs.']);
}
?>
