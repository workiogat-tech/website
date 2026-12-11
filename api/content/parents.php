<?php
/**
 * Parents Portal Content API
 */
// Start output buffering to catch any unexpected output
ob_start();

// Suppress error display for API endpoints (errors will be logged but not displayed)
ini_set('display_errors', 0);
error_reporting(E_ALL);

require_once __DIR__ . '/../../config/config.php';
require_once __DIR__ . '/../../includes/family-copy.php';

// Clear any output that may have been generated
ob_clean();

// Set JSON header
header('Content-Type: application/json');

$db = getDB();
$method = $_SERVER['REQUEST_METHOD'];

// Ensure resource_detail_sections column exists
try {
    $tableExists = $db->fetchOne("SHOW TABLES LIKE 'parents_portal_content'");
    if ($tableExists) {
        $columns = $db->fetchAll("SHOW COLUMNS FROM parents_portal_content");
        $columnNames = array_column($columns, 'Field');
        
        if (!in_array('resource_detail_sections', $columnNames)) {
            $db->query("ALTER TABLE parents_portal_content ADD COLUMN resource_detail_sections TEXT NULL");
        }
        if (!in_array('page_labels', $columnNames)) {
            $db->query("ALTER TABLE parents_portal_content ADD COLUMN page_labels TEXT NULL");
        }
    }
} catch (Exception $e) {
    error_log("Schema check for resource_detail_sections: " . $e->getMessage());
}

if ($method === 'GET') {
    try {
        try {
            ensureParentsPortalCopy($db);
        } catch (Exception $seedError) {
            error_log('Parents portal seed skipped: ' . $seedError->getMessage());
        }
        $content = $db->fetchOne(
            "SELECT * FROM parents_portal_content WHERE is_active = 1 ORDER BY created_at DESC LIMIT 1"
        );
        
        if ($content) {
            echo json_encode($content);
        } else {
            echo json_encode([]);
        }
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Failed to fetch parents portal content: ' . $e->getMessage()]);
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
        
        // Process additional_slides array
        $additionalSlides = [];
        if (isset($input['additional_slides']) && is_array($input['additional_slides'])) {
            $additionalSlides = array_values($input['additional_slides']);
        }
        $additionalSlidesJson = !empty($additionalSlides) ? json_encode($additionalSlides) : null;
        
        // Process resource_detail_sections
        $resourceDetailSections = [];
        if (isset($input['resource_detail_sections'])) {
            if (is_string($input['resource_detail_sections'])) {
                $decoded = json_decode($input['resource_detail_sections'], true);
                if (json_last_error() === JSON_ERROR_NONE && is_array($decoded)) {
                    $resourceDetailSections = $decoded;
                }
            } elseif (is_array($input['resource_detail_sections'])) {
                $resourceDetailSections = $input['resource_detail_sections'];
            }
        } else {
            // Try to build from array inputs
            $titles = $input['resource_section_title'] ?? [];
            $images = $input['resource_section_image'] ?? [];
            $descriptions = $input['resource_section_description'] ?? [];
            
            if (is_array($titles) && count($titles) > 0) {
                $maxCount = max(count($titles), count($images), count($descriptions));
                for ($i = 0; $i < $maxCount; $i++) {
                    $title = trim($titles[$i] ?? '');
                    $image = trim($images[$i] ?? '');
                    $description = trim($descriptions[$i] ?? '');
                    
                    if (!empty($title) || !empty($image) || !empty($description)) {
                        $resourceDetailSections[] = [
                            'title' => $title,
                            'image' => $image,
                            'description' => $description
                        ];
                    }
                }
            }
        }
        $resourceDetailSectionsJson = !empty($resourceDetailSections) ? json_encode($resourceDetailSections) : null;

        $encodeJsonField = function ($value) {
            if (is_string($value)) {
                $decoded = json_decode($value, true);
                if (json_last_error() === JSON_ERROR_NONE) {
                    return json_encode($decoded);
                }
                return $value !== '' ? $value : null;
            }
            if (is_array($value)) {
                return json_encode($value);
            }
            return null;
        };

        $upcomingEventsJson = isset($input['upcoming_events']) ? $encodeJsonField($input['upcoming_events']) : (isset($input['upcomingEvents']) ? $encodeJsonField($input['upcomingEvents']) : null);
        $resourcesJson = isset($input['resources']) ? $encodeJsonField($input['resources']) : null;
        $contactInfoJson = isset($input['contact_info']) ? $encodeJsonField($input['contact_info']) : (isset($input['contactInfo']) ? $encodeJsonField($input['contactInfo']) : null);
        
        // Allowed fields
        $allowedFields = ['title', 'subtitle', 'description', 'hero_image', 'additional_slides', 'resource_detail_sections', 'upcoming_events', 'resources', 'contact_info', 'page_labels'];
        
        // Filter and validate input
        $fields = ['is_active'];
        $values = [1];
        
        foreach ($input as $key => $value) {
            if ($key === 'additional_slides') {
                $fields[] = 'additional_slides';
                $values[] = $additionalSlidesJson;
            } elseif (in_array($key, ['resource_section_title', 'resource_section_image', 'resource_section_description', 'upcomingEvents', 'contactInfo'])) {
                // Skip aliases / individual array inputs already processed
                continue;
            } elseif ($key !== 'id' && $key !== 'is_active' && in_array($key, $allowedFields)) {
                $fields[] = $key;
                if ($key === 'resource_detail_sections') {
                    $values[] = $resourceDetailSectionsJson;
                } elseif ($key === 'upcoming_events') {
                    $values[] = $upcomingEventsJson;
                } elseif ($key === 'resources') {
                    $values[] = $resourcesJson;
                } elseif ($key === 'contact_info') {
                    $values[] = $contactInfoJson;
                } elseif ($key === 'page_labels') {
                    $values[] = $encodeJsonField($value);
                } else {
                    $values[] = ($value === '' || $value === null) ? null : $value;
                }
            }
        }
        
        // Ensure resource_detail_sections is added if we have data
        if (!in_array('resource_detail_sections', $fields) && !empty($resourceDetailSectionsJson)) {
            $fields[] = 'resource_detail_sections';
            $values[] = $resourceDetailSectionsJson;
        }
        if (!in_array('upcoming_events', $fields) && $upcomingEventsJson !== null) {
            $fields[] = 'upcoming_events';
            $values[] = $upcomingEventsJson;
        }
        if (!in_array('resources', $fields) && $resourcesJson !== null) {
            $fields[] = 'resources';
            $values[] = $resourcesJson;
        }
        if (!in_array('contact_info', $fields) && $contactInfoJson !== null) {
            $fields[] = 'contact_info';
            $values[] = $contactInfoJson;
        }
        
        if (count($fields) <= 1) {
            throw new Exception('No valid fields to save');
        }
        
        // Get existing content to update or create new
        $existing = $db->fetchOne("SELECT * FROM parents_portal_content WHERE is_active = 1 ORDER BY created_at DESC LIMIT 1");
        
        if ($existing) {
            // Update existing - deactivate old, create new active one
            $db->update("UPDATE parents_portal_content SET is_active = 0 WHERE id = ?", [$existing['id']]);
        }
        
        // Insert new record
        $placeholders = array_fill(0, count($values), '?');
        $sql = "INSERT INTO parents_portal_content (" . implode(', ', $fields) . ", created_at) VALUES (" . implode(', ', $placeholders) . ", NOW())";
        $id = $db->insert($sql, $values);
        
        if (!$id) {
            throw new Exception('Failed to save parents portal content');
        }
        
        echo json_encode(['success' => true, 'id' => $id, 'message' => 'Parents portal content saved successfully']);
    } catch (Exception $e) {
        error_log("Parents Portal Content API Error: " . $e->getMessage());
        http_response_code(500);
        echo json_encode(['error' => 'Failed to save parents portal content: ' . $e->getMessage()]);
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
    error_log("Unexpected output in parents.php: " . substr($output, 0, 200));
    if (!headers_sent()) {
        http_response_code(500);
        header('Content-Type: application/json');
    }
    echo json_encode(['error' => 'Server returned invalid response. Check error logs.']);
}
?>
