// ============================================================
// Reservation controller: create a request, list "my" and
// "incoming" reservations, and move a reservation through its
// life cycle:
//
//   pending ──owner──▶ active ──owner──▶ completed
//      │                  │
//      ├─owner─▶ rejected └─owner/requester─▶ cancelled
//      └─requester─▶ cancelled
//
// Only the owner can accept/reject/complete; the requester can
// only cancel. Accepting stores the hand-over details and
// automatically rejects other open requests for the same tool.
// ============================================================
const db = require('../config/db');

const LIST_SELECT = `
  reservations.*, tools.name AS tool_name, tools.category AS tool_category,
  tools.location AS tool_location, (tools.image_url IS NOT NULL) AS has_image,
  (SELECT COUNT(*) FROM damage_reports WHERE reservation_id = reservations.id AND status = 'open') AS open_damage_reports
`;

// POST /api/reservations  { tool_id }
function createReservation(req, res) {
  const { tool_id } = req.body;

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

  const open = db.prepare(`
    SELECT id FROM reservations
    WHERE tool_id = ? AND requester_id = ? AND status IN ('pending', 'active')
  `).get(tool_id, req.user.id);
  if (open) {
    return res.status(409).json({ message: 'Du hast für dieses Werkzeug bereits eine offene Anfrage.', reservation_id: open.id });
  }

  const result = db.prepare(`
    INSERT INTO reservations (tool_id, requester_id, status) VALUES (?, ?, 'pending')
  `).run(tool_id, req.user.id);

  const reservation = db.prepare('SELECT * FROM reservations WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(reservation);
}

// GET /api/reservations/mine — reservations the logged-in user has requested
function getMyReservations(req, res) {
  const reservations = db.prepare(`
    SELECT ${LIST_SELECT}, users.name AS owner_name
    FROM reservations
    JOIN tools ON tools.id = reservations.tool_id
    JOIN users ON users.id = tools.owner_id
    WHERE reservations.requester_id = ?
    ORDER BY reservations.created_at DESC, reservations.id DESC
  `).all(req.user.id);

  res.json(reservations);
}

// GET /api/reservations/incoming — requests for tools the user owns
function getIncomingReservations(req, res) {
  const reservations = db.prepare(`
    SELECT ${LIST_SELECT}, users.name AS requester_name
    FROM reservations
    JOIN tools ON tools.id = reservations.tool_id
    JOIN users ON users.id = reservations.requester_id
    WHERE tools.owner_id = ?
    ORDER BY reservations.created_at DESC, reservations.id DESC
  `).all(req.user.id);

  res.json(reservations);
}

const isoDate = /^\d{4}-\d{2}-\d{2}$/;
const hhmm = /^\d{2}:\d{2}$/;

// PATCH /api/reservations/:id/status
//   { status, meeting_location?, meeting_date?, meeting_time? }
function updateReservationStatus(req, res) {
  const { status } = req.body;
  const allowed = ['active', 'completed', 'cancelled', 'rejected'];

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

  // --- who may do which transition? ---
  const from = reservation.status;
  const ownerMoves = { pending: ['active', 'rejected'], active: ['completed', 'cancelled'] };
  const requesterMoves = { pending: ['cancelled'], active: ['cancelled'] };
  const permitted = (isOwner ? ownerMoves[from] : requesterMoves[from]) || [];

  if (!permitted.includes(status)) {
    const ownerOnly = !isOwner && (ownerMoves[from] || []).includes(status);
    return res.status(403).json({
      message: ownerOnly
        ? 'Nur der Besitzer des Werkzeugs kann diese Aktion ausführen.'
        : 'Diese Statusänderung ist nicht möglich.',
    });
  }

  // --- accepting needs hand-over details ---
  let loc = null, date = null, time = null;
  if (status === 'active') {
    loc = (req.body.meeting_location || '').toString().trim().slice(0, 120);
    date = (req.body.meeting_date || '').toString();
    time = (req.body.meeting_time || '').toString();
    if (!loc || !isoDate.test(date) || !hhmm.test(time)) {
      return res.status(400).json({ message: 'Bitte Treffpunkt, Datum und Uhrzeit für die Übergabe angeben.' });
    }
  }

  const apply = db.transaction(() => {
    if (status === 'active') {
      db.prepare(`UPDATE reservations SET status = 'active', meeting_location = ?, meeting_date = ?, meeting_time = ?,
                  updated_at = CURRENT_TIMESTAMP WHERE id = ?`).run(loc, date, time, reservation.id);
      db.prepare('UPDATE tools SET is_available = 0 WHERE id = ?').run(tool.id);
      // Everyone else who asked for the same tool is turned down automatically.
      db.prepare(`UPDATE reservations SET status = 'rejected', updated_at = CURRENT_TIMESTAMP
                  WHERE tool_id = ? AND id != ? AND status = 'pending'`).run(tool.id, reservation.id);
    } else {
      db.prepare('UPDATE reservations SET status = ?, updated_at = CURRENT_TIMESTAMP WHERE id = ?')
        .run(status, reservation.id);
      // Only free the tool if this reservation was the one holding it.
      if (from === 'active') {
        db.prepare('UPDATE tools SET is_available = 1 WHERE id = ?').run(tool.id);
      }
    }
  });
  apply();

  res.json(db.prepare('SELECT * FROM reservations WHERE id = ?').get(reservation.id));
}

// GET /api/reservations/:id — single reservation with tool + both parties
function getReservationById(req, res) {
  const r = db.prepare(`
    SELECT reservations.*, tools.name AS tool_name, tools.category AS tool_category, tools.owner_id,
           tools.location AS tool_location, (tools.image_url IS NOT NULL) AS has_image,
           tools.value_eur AS tool_value_eur, tools.deposit_eur AS tool_deposit_eur,
           owner.name AS owner_name, owner.email AS owner_email,
           requester.name AS requester_name, requester.email AS requester_email
    FROM reservations
    JOIN tools ON tools.id = reservations.tool_id
    JOIN users AS owner ON owner.id = tools.owner_id
    JOIN users AS requester ON requester.id = reservations.requester_id
    WHERE reservations.id = ?
  `).get(req.params.id);

  if (!r) {
    return res.status(404).json({ message: 'Reservierung nicht gefunden.' });
  }
  if (r.owner_id !== req.user.id && r.requester_id !== req.user.id) {
    return res.status(403).json({ message: 'Du bist an dieser Reservierung nicht beteiligt.' });
  }

  // My own review of the other person (null until I wrote one).
  r.my_review = db.prepare('SELECT stars, comment FROM user_reviews WHERE reservation_id = ? AND reviewer_id = ?')
    .get(r.id, req.user.id) || null;

  // E-mail addresses are only shared once the hand-over is agreed.
  if (!['active', 'completed'].includes(r.status)) {
    delete r.owner_email;
    delete r.requester_email;
  }
  res.json(r);
}

module.exports = {
  createReservation,
  getReservationById,
  getMyReservations,
  getIncomingReservations,
  updateReservationStatus,
};
