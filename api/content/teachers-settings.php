<?php
/**
 * Teachers Settings API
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

// Check if table exists, if not create it. Page views skip this and just read.
if ($method !== 'GET') {
try {
    $tableExists = $db->fetchOne("SHOW TABLES LIKE 'teachers_settings'");
    if (!$tableExists) {
        $db->query("CREATE TABLE IF NOT EXISTS teachers_settings (
            id INT AUTO_INCREMENT PRIMARY KEY,
            hero_image VARCHAR(500),
            title VARCHAR(200) DEFAULT 'Our Teachers',
            subtitle TEXT,
            is_active BOOLEAN DEFAULT TRUE,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
        ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci");
    }
} catch (Exception $e) {
    error_log("Teachers settings table check error: " . $e->getMessage());
}
}

if ($method === 'GET') {
    try {
        $content = $db->fetchOne(
            "SELECT * FROM teachers_settings WHERE is_active = 1 ORDER BY created_at DESC LIMIT 1"
        );
        
        if (!$content) {
            $content = [];
        }
        try {
            $content['teachers'] = $db->fetchAll("SELECT * FROM teachers WHERE is_active = 1 ORDER BY created_at DESC");
        } catch (Exception $listError) {
            $content['teachers'] = [];
        }
        echo json_encode($content);
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Failed to fetch teachers settings: ' . $e->getMessage()]);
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
        
        // Allowed fields. Earlier values are kept when a form only sends part of the row.
        $allowedFields = ['hero_image', 'title', 'subtitle', 'staff_style', 'staff_directory'];
        $existing = $db->fetchOne("SELECT * FROM teachers_settings WHERE is_active = 1 ORDER BY created_at DESC LIMIT 1");
        $merged = [];
        if ($existing) {
            foreach ($allowedFields as $key) {
                if (array_key_exists($key, $existing) && $existing[$key] !== null && $existing[$key] !== '') {
                    $merged[$key] = $existing[$key];
                }
            }
        }

        foreach ($input as $key => $value) {
            if ($key === 'id' || $key === 'is_active' || !in_array($key, $allowedFields, true)) {
                continue;
            }
            if (($key === 'staff_style' || $key === 'staff_directory') && is_array($value)) {
                $value = json_encode($value);
            }
            if (($key === 'staff_style' || $key === 'staff_directory') && is_string($value) && strlen($value) > 100000) {
                throw new Exception('Staff settings are too large');
            }
            $merged[$key] = ($value === '' || $value === null) ? null : $value;
        }

        $fields = ['is_active'];
        $values = [1];
        foreach ($merged as $key => $value) {
            $fields[] = $key;
            $values[] = $value;
        }
        
        if (count($fields) <= 1) {
            throw new Exception('No valid fields to save');
        }
        
        if ($existing) {
            // Update existing - deactivate old, create new active one
            $db->update("UPDATE teachers_settings SET is_active = 0 WHERE id = ?", [$existing['id']]);
        }
        
        // Insert new record
        $placeholders = array_fill(0, count($values), '?');
        $sql = "INSERT INTO teachers_settings (" . implode(', ', $fields) . ", created_at) VALUES (" . implode(', ', $placeholders) . ", NOW())";
        $id = $db->insert($sql, $values);
        
        if (!$id) {
            throw new Exception('Failed to save teachers settings');
        }
        
        echo json_encode(['success' => true, 'id' => $id, 'message' => 'Teachers settings saved successfully']);
    } catch (Exception $e) {
        error_log("Teachers Settings API Error: " . $e->getMessage());
        http_response_code(500);
        echo json_encode(['error' => 'Failed to save teachers settings: ' . $e->getMessage()]);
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
    error_log("Unexpected output in teachers-settings.php: " . substr($output, 0, 200));
    if (!headers_sent()) {
        http_response_code(500);
        header('Content-Type: application/json');
    }
    echo json_encode(['error' => 'Server returned invalid response. Check error logs.']);
}
?>
