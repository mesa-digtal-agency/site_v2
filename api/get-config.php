<?php
/**
 * GET /api/get-config.php
 * Returns the site config.json for the frontend to consume.
 * Strips admin-sensitive fields before sending.
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET');

$configPath = __DIR__ . '/../config.json';

if (!file_exists($configPath)) {
    http_response_code(404);
    echo json_encode(['error' => 'Configuration file not found.']);
    exit;
}

$raw = file_get_contents($configPath);
$config = json_decode($raw, true);

if ($config === null) {
    http_response_code(500);
    echo json_encode(['error' => 'Invalid configuration file.']);
    exit;
}

// Strip admin-sensitive fields
if (isset($config['site']['admin_password_hash'])) {
    unset($config['site']['admin_password_hash']);
}

echo json_encode($config, JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
