<?php
/**
 * POST /api/save-booking.php
 * Receives a booking submission, validates it, and appends to bookings.json.
 */

header('Content-Type: application/json');
header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type');

// Handle CORS preflight
if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(['success' => false, 'message' => 'Method not allowed.']);
    exit;
}

// Read JSON body
$input = json_decode(file_get_contents('php://input'), true);

if (!$input) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Invalid request body.']);
    exit;
}

// Validate required fields
$required = ['name', 'email', 'service_id', 'date', 'time'];
$missing = [];
foreach ($required as $field) {
    if (empty($input[$field])) {
        $missing[] = $field;
    }
}

if (!empty($missing)) {
    http_response_code(400);
    echo json_encode([
        'success' => false,
        'message' => 'Missing required fields: ' . implode(', ', $missing)
    ]);
    exit;
}

// Validate email format
if (!filter_var($input['email'], FILTER_VALIDATE_EMAIL)) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Invalid email address.']);
    exit;
}

// Validate date format (YYYY-MM-DD)
if (!preg_match('/^\d{4}-\d{2}-\d{2}$/', $input['date'])) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Invalid date format.']);
    exit;
}

// Ensure date is not in the past
$bookingDate = new DateTime($input['date']);
$today = new DateTime('today');
if ($bookingDate < $today) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Cannot book a date in the past.']);
    exit;
}

// Load config to validate service and time slot
$configPath = __DIR__ . '/../config.json';
$config = json_decode(file_get_contents($configPath), true);

if (!$config) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Server configuration error.']);
    exit;
}

// Validate service exists
$validService = false;
foreach ($config['content']['services'] as $service) {
    if ($service['id'] === $input['service_id']) {
        $validService = true;
        break;
    }
}
if (!$validService) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Invalid service selected.']);
    exit;
}

// Validate time slot exists
if (!in_array($input['time'], $config['booking']['time_slots'])) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Invalid time slot.']);
    exit;
}

// Build booking record
$booking = [
    'id' => uniqid('bk_'),
    'name' => htmlspecialchars($input['name'], ENT_QUOTES, 'UTF-8'),
    'email' => htmlspecialchars($input['email'], ENT_QUOTES, 'UTF-8'),
    'phone' => htmlspecialchars($input['phone'] ?? '', ENT_QUOTES, 'UTF-8'),
    'notes' => htmlspecialchars($input['notes'] ?? '', ENT_QUOTES, 'UTF-8'),
    'service_id' => $input['service_id'],
    'stylist_id' => $input['stylist_id'] ?? 'any',
    'date' => $input['date'],
    'time' => $input['time'],
    'status' => 'confirmed',
    'created_at' => date('c')
];

// Append to bookings.json
$bookingsPath = __DIR__ . '/../bookings.json';
$bookings = [];

if (file_exists($bookingsPath)) {
    $existing = json_decode(file_get_contents($bookingsPath), true);
    if (is_array($existing)) {
        $bookings = $existing;
    }
}

$bookings[] = $booking;

$written = file_put_contents(
    $bookingsPath,
    json_encode($bookings, JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT),
    LOCK_EX
);

if ($written === false) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Failed to save booking.']);
    exit;
}

echo json_encode([
    'success' => true,
    'message' => 'Booking confirmed!',
    'booking_id' => $booking['id']
]);
