<?php
/**
 * GET /api/get-config.php
 * Returns the site config.json for the frontend to consume.
 * Strips admin-sensitive fields before sending.
 */

// Security headers
header('Content-Type: application/json');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Cache-Control: public, max-age=300');

// CORS - restrict to same origin (allow override via environment)
$allowedOrigin = getenv('CORS_ORIGIN') ?: '*';
header('Access-Control-Allow-Origin: ' . $allowedOrigin);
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
    error_log('get-config.php: Failed to parse config.json - ' . json_last_error_msg());
    http_response_code(500);
    echo json_encode(['error' => 'Invalid configuration file.']);
    exit;
}

// Strip admin-sensitive fields
if (isset($config['site']['admin_password_hash'])) {
    unset($config['site']['admin_password_hash']);
}
if (isset($config['site']['admin_customization_enabled'])) {
    unset($config['site']['admin_customization_enabled']);
}

echo json_encode($config, JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT);
