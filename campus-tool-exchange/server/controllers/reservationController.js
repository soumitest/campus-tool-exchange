// ============================================================
// Reservation controller: create a request, list "my"
// reservations, and let the owner accept/reject/cancel/complete.
// ============================================================
const db = require('../config/db');

// POST /api/reservations  { tool_id }
function createReservation(req, res) {
  const { tool_id, meeting_location, meeting_date, meeting_time } = req.body;

  const tool = db.prepare('SELECT * FROM tools WHERE id = ?').get(tool_id);
  if (!tool) {
    return res.status(404).json({ message: 'Werkzeug nicht gefunden.' });
  }
  if (!tool.is_available) {
    return res.status(400).json({ message: 'Dieses Werkzeug ist aktuell nicht verfügbar.' });
  }
  if (tool.owner_id === req.user.id) {
    return res.status(400).json({ message: 'Du kannst dein eigenes Werkzeug nicht reservieren.' });
  }

  const insert = db.prepare(`
    INSERT INTO reservations (tool_id, requester_id, status, meeting_location, meeting_date, meeting_time)
    VALUES (?, ?, 'pending', ?, ?, ?)
  `);
  const result = insert.run(tool_id, req.user.id, meeting_location || null, meeting_date || null, meeting_time || null);

  const reservation = db.prepare('SELECT * FROM reservations WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(reservation);
}

// GET /api/reservations/mine — reservations the logged-in user has requested
function getMyReservations(req, res) {
  const reservations = db.prepare(`
    SELECT reservations.*, tools.name AS tool_name, tools.image_url, tools.location AS tool_location,
           users.name AS owner_name
    FROM reservations
    JOIN tools ON tools.id = reservations.tool_id
    JOIN users ON users.id = tools.owner_id
    WHERE reservations.requester_id = ?
    ORDER BY reservations.created_at DESC
  `).all(req.user.id);

  res.json(reservations);
}

// GET /api/reservations/incoming — requests for tools the user owns
function getIncomingReservations(req, res) {
  const reservations = db.prepare(`
    SELECT reservations.*, tools.name AS tool_name, tools.image_url,
           users.name AS requester_name, users.email AS requester_email
    FROM reservations
    JOIN tools ON tools.id = reservations.tool_id
    JOIN users ON users.id = reservations.requester_id
    WHERE tools.owner_id = ?
    ORDER BY reservations.created_at DESC
  `).all(req.user.id);

  res.json(reservations);
}

// PATCH /api/reservations/:id/status  { status: 'active' | 'rejected' | 'completed' | 'cancelled' }
function updateReservationStatus(req, res) {
  const { status } = req.body;
  const allowed = ['pending', 'active', 'completed', 'cancelled', 'rejected'];

  if (!allowed.includes(status)) {
    return res.status(400).json({ message: 'Ungültiger Status.' });
  }

  const reservation = db.prepare('SELECT * FROM reservations WHERE id = ?').get(req.params.id);
  if (!reservation) {
    return res.status(404).json({ message: 'Reservierung nicht gefunden.' });
  }

  const tool = db.prepare('SELECT * FROM tools WHERE id = ?').get(reservation.tool_id);
  const isOwner = tool.owner_id === req.user.id;
  const isRequester = reservation.requester_id === req.user.id;

  if (!isOwner && !isRequester) {
    return res.status(403).json({ message: 'Du bist an dieser Reservierung nicht beteiligt.' });
  }

  db.prepare('UPDATE reservations SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
    .run(status, req.params.id);

  // Keep the tool's availability flag in sync with the reservation status.
  if (status === 'active') {
    db.prepare('UPDATE tools SET is_available = 0 WHERE id = ?').run(reservation.tool_id);
  }
  if (status === 'completed' || status === 'cancelled' || status === 'rejected') {
    db.prepare('UPDATE tools SET is_available = 1 WHERE id = ?').run(reservation.tool_id);
  }

  const updated = db.prepare('SELECT * FROM reservations WHERE id = ?').get(req.params.id);
  res.json(updated);
}


// GET /api/reservations/:id — single reservation with tool + owner info
function getReservationById(req, res) {
  const reservation = db.prepare(`
    SELECT reservations.*, tools.name AS tool_name, tools.image_url, tools.owner_id,
           owner.name AS owner_name, requester.name AS requester_name
    FROM reservations
    JOIN tools ON tools.id = reservations.tool_id
    JOIN users AS owner ON owner.id = tools.owner_id
    JOIN users AS requester ON requester.id = reservations.requester_id
    WHERE reservations.id = ?
  `).get(req.params.id);

  if (!reservation) {
    return res.status(404).json({ message: 'Reservierung nicht gefunden.' });
  }
  if (reservation.owner_id !== req.user.id && reservation.requester_id !== req.user.id) {
    return res.status(403).json({ message: 'Du bist an dieser Reservierung nicht beteiligt.' });
  }
  res.json(reservation);
}

module.exports = {
  createReservation,
  getReservationById,
  getMyReservations,
  getIncomingReservations,
  updateReservationStatus,
};
