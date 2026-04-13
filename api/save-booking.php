<?php
/**
 * POST /api/save-booking.php
 * Receives a booking submission, validates it, and appends to bookings.json.
 */

// Security headers
header('Content-Type: application/json');
header('X-Content-Type-Options: nosniff');
header('X-Frame-Options: DENY');
header('Cache-Control: no-store');

// CORS - restrict to same origin (allow override via environment)
$allowedOrigin = getenv('CORS_ORIGIN') ?: '*';
header('Access-Control-Allow-Origin: ' . $allowedOrigin);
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

// Validate date is a real date in YYYY-MM-DD format
$dateCheck = DateTime::createFromFormat('Y-m-d', $input['date']);
if (!$dateCheck || $dateCheck->format('Y-m-d') !== $input['date']) {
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

// Load config to validate service, stylist, and time slot
$configPath = __DIR__ . '/../config.json';
$config = json_decode(file_get_contents($configPath), true);

if (!$config) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Server configuration error.']);
    exit;
}

// Enforce advance_booking_days limit
if (!empty($config['booking']['advance_booking_days'])) {
    $maxDate = clone $today;
    $maxDate->modify('+' . (int)$config['booking']['advance_booking_days'] . ' days');
    if ($bookingDate > $maxDate) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Bookings can only be made up to ' . $config['booking']['advance_booking_days'] . ' days in advance.']);
        exit;
    }
}

// Validate day-of-week: salon days_off
$dayName = $bookingDate->format('l');
if (!empty($config['booking']['days_off']) && in_array($dayName, $config['booking']['days_off'])) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'The salon is closed on ' . $dayName . 's.']);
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

// Validate stylist exists (if not "any")
$stylistId = $input['stylist_id'] ?? 'any';
if ($stylistId !== 'any') {
    $validStylist = false;
    foreach ($config['content']['stylists'] as $stylist) {
        if ($stylist['id'] === $stylistId) {
            $validStylist = true;
            break;
        }
    }
    if (!$validStylist) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Invalid stylist selected.']);
        exit;
    }

    // Check stylist works on this day
    $schedule = $config['booking']['stylist_schedules'][$stylistId] ?? null;
    if ($schedule && !in_array($dayName, $schedule['days'])) {
        http_response_code(400);
        echo json_encode(['success' => false, 'message' => 'Selected stylist is not available on ' . $dayName . 's.']);
        exit;
    }
}

// Validate time slot exists
if (!in_array($input['time'], $config['booking']['time_slots'])) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Invalid time slot.']);
    exit;
}

// Validate input lengths
$name = trim($input['name']);
$phone = trim($input['phone'] ?? '');
$notes = trim($input['notes'] ?? '');

if (mb_strlen($name) > 200) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Name is too long.']);
    exit;
}
if (mb_strlen($phone) > 30) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Phone number is too long.']);
    exit;
}
if (mb_strlen($notes) > 500) {
    http_response_code(400);
    echo json_encode(['success' => false, 'message' => 'Notes cannot exceed 500 characters.']);
    exit;
}

// Build booking record (store raw data, escape on output)
$booking = [
    'id' => uniqid('bk_'),
    'name' => $name,
    'email' => $input['email'],
    'phone' => $phone,
    'notes' => $notes,
    'service_id' => $input['service_id'],
    'stylist_id' => $stylistId,
    'date' => $input['date'],
    'time' => $input['time'],
    'status' => 'confirmed',
    'created_at' => date('c')
];

// Append to bookings.json with proper read-write locking
$bookingsPath = __DIR__ . '/../bookings.json';

// Ensure file exists
if (!file_exists($bookingsPath)) {
    file_put_contents($bookingsPath, '[]', LOCK_EX);
}

$fp = fopen($bookingsPath, 'c+');
if (!$fp) {
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Failed to save booking.']);
    exit;
}

if (!flock($fp, LOCK_EX)) {
    fclose($fp);
    http_response_code(500);
    echo json_encode(['success' => false, 'message' => 'Failed to save booking.']);
    exit;
}

// Read current bookings while holding the lock
$size = filesize($bookingsPath);
$bookings = [];
if ($size > 0) {
    $raw = fread($fp, $size);
    $existing = json_decode($raw, true);
    if (is_array($existing)) {
        $bookings = $existing;
    }
}

// Check for double-booking (same stylist + date + time)
foreach ($bookings as $existing) {
    if ($existing['date'] === $booking['date'] &&
        $existing['time'] === $booking['time'] &&
        $existing['status'] !== 'cancelled') {
        // Conflict if same specific stylist, or either is "any"
        if ($stylistId === $existing['stylist_id'] ||
            $stylistId === 'any' ||
            $existing['stylist_id'] === 'any') {
            flock($fp, LOCK_UN);
            fclose($fp);
            http_response_code(409);
            echo json_encode(['success' => false, 'message' => 'This time slot is no longer available. Please choose a different time.']);
            exit;
        }
    }
}

$bookings[] = $booking;

// Write back
ftruncate($fp, 0);
rewind($fp);
fwrite($fp, json_encode($bookings, JSON_UNESCAPED_SLASHES | JSON_PRETTY_PRINT));
flock($fp, LOCK_UN);
fclose($fp);

echo json_encode([
    'success' => true,
    'message' => 'Booking confirmed!',
    'booking_id' => $booking['id']
]);
