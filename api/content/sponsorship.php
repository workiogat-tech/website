<?php
/**
 * Sponsorship Content API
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
header('Cache-Control: private, no-store, no-cache, must-revalidate');

$db = getDB();
$method = $_SERVER['REQUEST_METHOD'];

// Ensure all required columns exist
try {
    $tableExists = $db->fetchOne("SHOW TABLES LIKE 'sponsorship_content'");
    if ($tableExists) {
        $columns = $db->fetchAll("SHOW COLUMNS FROM sponsorship_content");
        $columnNames = array_column($columns, 'Field');
        
        $requiredColumns = [
            'cta_title' => 'VARCHAR(200)',
            'cta_subtitle' => 'TEXT',
            'apply_button_text' => 'VARCHAR(200)',
            'sponsor_button_text' => 'VARCHAR(200)',
            'cta_bg_color' => 'VARCHAR(20)',
            'cta_title_color' => 'VARCHAR(20)',
            'cta_subtitle_color' => 'VARCHAR(20)',
            'cta_apply_bg_color' => 'VARCHAR(20)',
            'cta_apply_text_color' => 'VARCHAR(20)',
            'cta_sponsor_bg_color' => 'VARCHAR(20)',
            'cta_sponsor_text_color' => 'VARCHAR(20)',
            'sukrop_link' => 'VARCHAR(500)',
            'sponsorship_steps' => 'JSON',
            'sponsorship_levels' => 'JSON',
            'transformations_title' => 'VARCHAR(200)',
            'transformations_subtitle' => 'TEXT',
            'impact_level_title' => 'VARCHAR(200)',
            'impact_level_subtitle' => 'TEXT',
            'how_it_works_title' => 'VARCHAR(200)',
            'how_it_works_subtitle' => 'TEXT',
            'success_stories' => 'JSON',
            'coordinator_name' => 'VARCHAR(200)',
            'coordinator_email' => 'VARCHAR(100)',
            'coordinator_phone' => 'VARCHAR(50)',
            'sms_profiles_url' => 'VARCHAR(1000)',
            'sms_profile_count' => 'INT DEFAULT 6',
            'sms_shuffle_mode' => "VARCHAR(20) DEFAULT 'daily'",
            'profile_card_width' => 'INT DEFAULT 220',
            'profile_photo_height' => 'INT DEFAULT 260',
            'profile_photo_ratio' => "VARCHAR(10) DEFAULT '3/4'",
            'story_text_style' => 'TEXT',
            'sms_selected_ids' => 'TEXT'
        ];
        
        foreach ($requiredColumns as $column => $type) {
            if (!in_array($column, $columnNames)) {
                $db->query("ALTER TABLE sponsorship_content ADD COLUMN $column $type");
            }
        }
    }
} catch (Exception $e) {
    error_log("Sponsorship table check error: " . $e->getMessage());
}

if ($method === 'GET') {
    try {
        $content = $db->fetchOne(
            "SELECT * FROM sponsorship_content WHERE is_active = 1 ORDER BY created_at DESC LIMIT 1"
        );
        
        if ($content) {
            echo json_encode($content);
        } else {
            echo json_encode([]);
        }
    } catch (Exception $e) {
        http_response_code(500);
        echo json_encode(['error' => 'Failed to fetch sponsorship content: ' . $e->getMessage()]);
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

        require_once __DIR__ . '/../../includes/sms-profiles.php';
        $smsKeys = ['sms_profiles_url', 'sms_profile_count', 'sms_shuffle_mode'];
        $hasSmsInput = false;
        foreach ($smsKeys as $smsKey) {
            if (array_key_exists($smsKey, $input)) {
                $hasSmsInput = true;
                break;
            }
        }
        if ($hasSmsInput) {
            try {
                $smsSettings = sms_normalize_admin_input($input);
            } catch (InvalidArgumentException $invalid) {
                throw new Exception($invalid->getMessage());
            }
            foreach ($smsSettings as $smsKey => $smsValue) {
                $input[$smsKey] = $smsValue;
            }
        }

        if (array_key_exists('profile_card_width', $input)) {
            $cardWidth = (int) $input['profile_card_width'];
            $input['profile_card_width'] = ($cardWidth >= 160 && $cardWidth <= 360) ? $cardWidth : 220;
        }
        if (array_key_exists('profile_photo_height', $input)) {
            $photoHeight = (int) $input['profile_photo_height'];
            $input['profile_photo_height'] = ($photoHeight >= 180 && $photoHeight <= 420) ? $photoHeight : 260;
        }
        if (array_key_exists('sms_selected_ids', $input)) {
            $input['sms_selected_ids'] = json_encode(sms_selected_ids($input['sms_selected_ids']));
        }
        if (array_key_exists('profile_photo_ratio', $input)) {
            $input['profile_photo_ratio'] = ($input['profile_photo_ratio'] === '4/5') ? '4/5' : '3/4';
        }

        if (array_key_exists('story_text_style', $input)) {
            $rawStyle = $input['story_text_style'];
            if (is_string($rawStyle)) {
                $decodedStyle = json_decode($rawStyle, true);
                $rawStyle = is_array($decodedStyle) ? $decodedStyle : [];
            }
            if (!is_array($rawStyle)) {
                $rawStyle = [];
            }
            $styleSizes = [
                'heading_size' => ['28', '32', '36', '40', '48'],
                'lead_size' => ['16', '18', '20', '22', '24'],
                'kicker_size' => ['11', '12', '13', '14', '16'],
                'name_size' => ['24', '28', '32', '36', '40'],
                'age_size' => ['14', '16', '18', '20'],
                'body_size' => ['15', '16', '18', '20', '22'],
                'note_size' => ['13', '14', '15', '16', '18'],
                'caption_size' => ['11', '12', '13', '14', '16'],
            ];
            $styleSizeDefaults = [
                'heading_size' => '36',
                'lead_size' => '20',
                'kicker_size' => '13',
                'name_size' => '32',
                'age_size' => '16',
                'body_size' => '18',
                'note_size' => '15',
                'caption_size' => '13',
            ];
            $styleColors = [
                'heading_color' => '#800020',
                'lead_color' => '#6b7280',
                'kicker_color' => '#800020',
                'name_color' => '#1f2937',
                'age_color' => '#6b7280',
                'body_color' => '#4b5563',
                'note_color' => '#4b5563',
                'caption_color' => '#800020',
            ];
            $cleanStyle = [];
            foreach ($styleSizes as $styleKey => $allowedSizes) {
                $pickedSize = isset($rawStyle[$styleKey]) ? (string) $rawStyle[$styleKey] : $styleSizeDefaults[$styleKey];
                $cleanStyle[$styleKey] = in_array($pickedSize, $allowedSizes, true) ? $pickedSize : $styleSizeDefaults[$styleKey];
            }
            foreach ($styleColors as $styleKey => $fallbackColor) {
                $pickedColor = strtolower(trim((string) ($rawStyle[$styleKey] ?? '')));
                $cleanStyle[$styleKey] = preg_match('/^#[0-9a-f]{6}$/', $pickedColor) ? $pickedColor : $fallbackColor;
            }
            $styleFonts = [
                '',
                'Georgia, serif',
                "'Palatino Linotype', Palatino, serif",
                'Lora, serif',
                "'Playfair Display', serif",
                'Merriweather, Georgia, serif',
                "'Libre Baskerville', Georgia, serif",
                "'Cormorant Garamond', Georgia, serif",
                "Inter, 'Segoe UI', sans-serif",
                "Nunito, 'Segoe UI', sans-serif",
                "Montserrat, 'Segoe UI', sans-serif",
                "Poppins, 'Segoe UI', sans-serif",
                "'DM Sans', 'Segoe UI', sans-serif",
                "'Trebuchet MS', sans-serif",
                'Verdana, Geneva, sans-serif',
                "'Segoe UI', Tahoma, sans-serif",
                "'Courier New', Courier, monospace",
            ];
            foreach (['heading', 'lead', 'kicker', 'name', 'age', 'body', 'note', 'caption'] as $stylePart) {
                $fontKey = $stylePart . '_font';
                $pickedFont = isset($rawStyle[$fontKey]) ? (string) $rawStyle[$fontKey] : '';
                $cleanStyle[$fontKey] = in_array($pickedFont, $styleFonts, true) ? $pickedFont : '';
            }
            $input['story_text_style'] = json_encode($cleanStyle);
        }
        
        // Process additional_slides array
        $additionalSlides = [];
        if (isset($input['additional_slides']) && is_array($input['additional_slides'])) {
            $additionalSlides = array_values($input['additional_slides']);
        }
        $additionalSlidesJson = !empty($additionalSlides) ? json_encode($additionalSlides) : null;
        
        // Process sponsorship_steps array
        $sponsorshipSteps = [];
        if (isset($input['sponsorship_steps']) && is_array($input['sponsorship_steps'])) {
            $sponsorshipSteps = array_values($input['sponsorship_steps']);
        }
        $sponsorshipStepsJson = !empty($sponsorshipSteps) ? json_encode($sponsorshipSteps) : null;
        
        // Process sponsorship_levels array
        $sponsorshipLevels = [];
        if (isset($input['sponsorship_levels']) && is_array($input['sponsorship_levels'])) {
            foreach ($input['sponsorship_levels'] as $level) {
                if (!is_array($level)) {
                    continue;
                }
                $benefits = [];
                if (!empty($level['benefits']) && is_array($level['benefits'])) {
                    foreach ($level['benefits'] as $benefit) {
                        $benefit = trim((string) $benefit);
                        if ($benefit !== '') {
                            $benefits[] = $benefit;
                        }
                    }
                } elseif (!empty($level['benefits_text'])) {
                    $benefits = array_values(array_filter(array_map('trim', explode("\n", (string) $level['benefits_text']))));
                }
                $sponsorshipLevels[] = [
                    'name' => $level['name'] ?? '',
                    'amount' => $level['amount'] ?? '',
                    'description' => $level['description'] ?? '',
                    'benefits' => $benefits
                ];
            }
        }
        $sponsorshipLevelsJson = !empty($sponsorshipLevels) ? json_encode($sponsorshipLevels) : null;
        
        // Process success_stories array. The admin sends the photos and notes
        // both as before.image and as before_image. Keep whichever one has text.
        $storyText = function ($story, $nested, $flatKey, $nestedKey) {
            $flat = isset($story[$flatKey]) ? trim((string) $story[$flatKey]) : '';
            $inside = isset($nested[$nestedKey]) ? trim((string) $nested[$nestedKey]) : '';
            return $flat !== '' ? $flat : $inside;
        };
        $successStories = [];
        if (isset($input['success_stories']) && is_array($input['success_stories'])) {
            foreach ($input['success_stories'] as $story) {
                if (!is_array($story)) {
                    continue;
                }
                $before = is_array($story['before'] ?? null) ? $story['before'] : [];
                $after = is_array($story['after'] ?? null) ? $story['after'] : [];
                $saved = [
                    'name' => trim((string) ($story['name'] ?? '')),
                    'age' => trim((string) ($story['age'] ?? '')),
                    'before' => [
                        'image' => $storyText($story, $before, 'before_image', 'image'),
                        'description' => $storyText($story, $before, 'before_description', 'description')
                    ],
                    'after' => [
                        'image' => $storyText($story, $after, 'after_image', 'image'),
                        'description' => $storyText($story, $after, 'after_description', 'description')
                    ],
                    'story' => trim((string) ($story['story'] ?? ''))
                ];
                if ($saved['name'] === '' && $saved['age'] === '' && $saved['story'] === ''
                    && $saved['before']['image'] === '' && $saved['before']['description'] === ''
                    && $saved['after']['image'] === '' && $saved['after']['description'] === '') {
                    continue;
                }
                $successStories[] = $saved;
            }
        }
        $successStoriesJson = json_encode($successStories, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
        if ($successStoriesJson === false) {
            throw new Exception('Success stories could not be saved');
        }
        
        // Allowed fields
        $allowedFields = [
            'title', 'subtitle', 'description', 'hero_image', 'additional_slides',
            'cta_title', 'cta_subtitle', 'apply_button_text', 'sponsor_button_text',
            'cta_bg_color', 'cta_title_color', 'cta_subtitle_color',
            'cta_apply_bg_color', 'cta_apply_text_color',
            'cta_sponsor_bg_color', 'cta_sponsor_text_color',
            'sukrop_link', 'sponsorship_steps', 'sponsorship_levels',
            'transformations_title', 'transformations_subtitle',
            'impact_level_title', 'impact_level_subtitle',
            'how_it_works_title', 'how_it_works_subtitle',
            'success_stories',
            'coordinator_name', 'coordinator_email', 'coordinator_phone',
            'sms_profiles_url', 'sms_profile_count', 'sms_shuffle_mode', 'sms_selected_ids',
            'profile_card_width', 'profile_photo_height', 'profile_photo_ratio',
            'story_text_style'
        ];
        
        // Filter and validate input
        $fields = ['is_active'];
        $values = [1];
        
        foreach ($input as $key => $value) {
            if ($key === 'additional_slides') {
                $fields[] = 'additional_slides';
                $values[] = $additionalSlidesJson;
            } elseif ($key === 'sponsorship_steps') {
                $fields[] = 'sponsorship_steps';
                $values[] = $sponsorshipStepsJson;
            } elseif ($key === 'sponsorship_levels') {
                $fields[] = 'sponsorship_levels';
                $values[] = $sponsorshipLevelsJson;
            } elseif ($key === 'success_stories') {
                $fields[] = 'success_stories';
                $values[] = $successStoriesJson;
            } elseif ($key !== 'id' && $key !== 'is_active' && in_array($key, $allowedFields)) {
                $fields[] = $key;
                $values[] = ($value === '' || $value === null) ? null : $value;
            }
        }
        
        if (count($fields) <= 1) {
            throw new Exception('No valid fields to save');
        }
        
        // Get existing content to update or create new
        $existing = $db->fetchOne("SELECT * FROM sponsorship_content WHERE is_active = 1 ORDER BY created_at DESC LIMIT 1");
        
        if ($existing) {
            // Keep columns this form did not send, such as older slide settings.
            foreach ($existing as $column => $current) {
                if (in_array($column, ['id', 'created_at', 'updated_at', 'is_active'], true)) {
                    continue;
                }
                if (in_array($column, $fields, true) || $current === null || $current === '') {
                    continue;
                }
                $fields[] = $column;
                $values[] = $current;
            }
        }

        $savedPhotos = 0;
        $savedNotes = 0;
        foreach ($successStories as $savedStory) {
            if ($savedStory['before']['image'] !== '') $savedPhotos++;
            if ($savedStory['after']['image'] !== '') $savedPhotos++;
            if ($savedStory['before']['description'] !== '') $savedNotes++;
            if ($savedStory['after']['description'] !== '') $savedNotes++;
        }
        $saveMessage = 'Sponsorship content saved successfully';
        if (isset($input['success_stories'])) {
            $saveMessage .= '. Stories: ' . count($successStories) . ', photos: ' . $savedPhotos . ', notes: ' . $savedNotes;
        }
        
        // Insert new record
        $placeholders = array_fill(0, count($values), '?');
        $sql = "INSERT INTO sponsorship_content (" . implode(', ', $fields) . ", created_at) VALUES (" . implode(', ', $placeholders) . ", NOW())";
        $id = $db->insert($sql, $values);
        
        if (!$id) {
            throw new Exception('Failed to save sponsorship content');
        }

        if ($existing) {
            $db->update("UPDATE sponsorship_content SET is_active = 0 WHERE id = ?", [$existing['id']]);
        }
        
        echo json_encode(['success' => true, 'id' => $id, 'message' => $saveMessage]);
    } catch (Exception $e) {
        error_log("Sponsorship Content API Error: " . $e->getMessage());
        http_response_code(500);
        echo json_encode(['error' => 'Failed to save sponsorship content: ' . $e->getMessage()]);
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
    error_log("Unexpected output in sponsorship.php: " . substr($output, 0, 200));
    if (!headers_sent()) {
        http_response_code(500);
        header('Content-Type: application/json');
    }
    echo json_encode(['error' => 'Server returned invalid response. Check error logs.']);
}
?>
