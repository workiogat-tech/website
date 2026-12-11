<?php
/**
 * Words that used to live only in the Parents Portal and Resources admin forms.
 * Stored once so the public pages keep showing them.
 */

function familyCopyBlank($value): bool {
    if ($value === null) {
        return true;
    }
    if (is_array($value)) {
        return count($value) === 0;
    }
    $text = trim((string) $value);
    if ($text === '' || $text === '[]' || $text === '{}' || $text === 'null') {
        return true;
    }
    $decoded = json_decode($text, true);
    return json_last_error() === JSON_ERROR_NONE && is_array($decoded) && count($decoded) === 0;
}

function familyGuideSections(): array {
    return [
        [
            'id' => 'parent-handbook',
            'title' => 'Parent Handbook',
            'description' => 'The Parent Handbook provides clear guidelines on school policies, academic expectations, student behaviour, and communication between the school and parents. It helps parents understand school routines, responsibilities and support available for their children\'s education.',
            'image' => '',
        ],
        [
            'id' => 'academic-support',
            'title' => 'Academic Support',
            'description' => 'Parents are expected to support their children\'s learning by ensuring regular attendance, completing homework, and providing learning materials. They should communicate with teachers, attend meetings, and monitor academic progress. Parental support helps improve discipline, motivation, and overall student achievement.',
            'image' => '',
        ],
        [
            'id' => 'health-safety',
            'title' => 'Health & Safety',
            'description' => 'The school is committed to providing a safe and healthy learning environment for all learners and staff. Basic health services, hygiene practices, and safety rules are in place to prevent accidents and illness. Parents are encouraged to cooperate with the school to ensure children follow health and safety guidelines.',
            'image' => '',
        ],
        [
            'id' => 'transportation',
            'title' => 'Transportation',
            'description' => 'Bus schedules and transportation policies. The school provides safe and reliable transportation services for learners using the school bus. All buses operate on designated routes and follow strict safety rules to protect learners. Parents are advised to ensure timely drop-off and pickup at assigned bus points.',
            'image' => '',
        ],
    ];
}

function familyPortalLabels(): array {
    return [
        'events_title' => 'Upcoming Events',
        'events_subtitle' => 'Meetings and dates for families.',
        'resources_title' => 'Resources',
        'resources_subtitle' => 'Guides for parents and guardians.',
        'contacts_title' => 'Contact',
        'contacts_subtitle' => 'How to reach the school.',
        'newsletter_title' => 'Stay Updated',
        'newsletter_text' => 'Subscribe to our newsletter to receive important updates about school events and academic progress.',
        'newsletter_button' => 'Subscribe',
        'newsletter_points' => [
            'Monthly school newsletters',
            'Event announcements',
            'Academic updates',
            'Educational tips and updates',
        ],
    ];
}

function familyPortalDefaults(): array {
    return [
        'title' => 'Parents Portal',
        'subtitle' => 'Events, guides, and updates for families',
        'description' => 'Find parent events, school guides, and the contacts you need.',
        'page_labels' => json_encode(familyPortalLabels(), JSON_UNESCAPED_UNICODE),
        'resource_detail_sections' => json_encode(familyGuideSections(), JSON_UNESCAPED_UNICODE),
    ];
}

function ensureParentsPortalCopy($db): void {
    $table = $db->fetchOne("SHOW TABLES LIKE 'parents_portal_content'");
    if (!$table) {
        return;
    }
    $columns = $db->fetchAll("SHOW COLUMNS FROM parents_portal_content");
    $names = array_column($columns, 'Field');
    if (!in_array('page_labels', $names, true)) {
        $db->query("ALTER TABLE parents_portal_content ADD COLUMN page_labels TEXT NULL");
    }
    if (!in_array('resource_detail_sections', $names, true)) {
        $db->query("ALTER TABLE parents_portal_content ADD COLUMN resource_detail_sections TEXT NULL");
    }

    $defaults = familyPortalDefaults();
    $row = $db->fetchOne("SELECT * FROM parents_portal_content WHERE is_active = 1 ORDER BY created_at DESC LIMIT 1");
    if (!$row) {
        $db->insert(
            "INSERT INTO parents_portal_content (title, subtitle, description, page_labels, resource_detail_sections, upcoming_events, resources, contact_info, is_active, created_at) VALUES (?, ?, ?, ?, ?, '[]', '[]', '[]', 1, NOW())",
            [$defaults['title'], $defaults['subtitle'], $defaults['description'], $defaults['page_labels'], $defaults['resource_detail_sections']]
        );
        return;
    }

    $sets = [];
    $params = [];
    foreach (['title', 'subtitle', 'description', 'page_labels', 'resource_detail_sections'] as $field) {
        if (familyCopyBlank($row[$field] ?? null)) {
            $sets[] = $field . ' = ?';
            $params[] = $defaults[$field];
        }
    }
    if (!$sets) {
        return;
    }
    $params[] = $row['id'];
    $db->update(
        'UPDATE parents_portal_content SET ' . implode(', ', $sets) . ' WHERE id = ?',
        $params
    );
}

function ensureResourcesCopy($db): void {
    $table = $db->fetchOne("SHOW TABLES LIKE 'parents_content'");
    if (!$table) {
        $db->query("CREATE TABLE IF NOT EXISTS parents_content (
            id INT AUTO_INCREMENT PRIMARY KEY,
            hero_caption VARCHAR(255),
            hero_title VARCHAR(255),
            hero_image VARCHAR(500),
            section_title VARCHAR(255),
            section_subtitle TEXT,
            resource_detail_sections TEXT,
            is_active SMALLINT DEFAULT 1,
            created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
            updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
        )");
    }
    $sections = json_encode(familyGuideSections(), JSON_UNESCAPED_UNICODE);
    $row = $db->fetchOne("SELECT * FROM parents_content WHERE is_active = 1 ORDER BY created_at DESC LIMIT 1");
    if (!$row) {
        $db->insert(
            "INSERT INTO parents_content (hero_caption, hero_title, section_title, section_subtitle, resource_detail_sections, is_active, created_at) VALUES (?, ?, ?, ?, ?, 1, NOW())",
            [
                'Resources & Information',
                'Resources',
                'Resources & Information',
                'Guides for parents and guardians.',
                $sections,
            ]
        );
        return;
    }
    if (familyCopyBlank($row['resource_detail_sections'] ?? null)) {
        $db->update(
            'UPDATE parents_content SET resource_detail_sections = ? WHERE id = ?',
            [$sections, $row['id']]
        );
    }
}
