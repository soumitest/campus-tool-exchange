// ============================================================
// Chat inside a reservation. Only the two people involved
// (requester + tool owner) can read or write messages.
// Rejected / cancelled reservations are read-only.
// ============================================================
const db = require('../config/db');

// Loads the reservation and checks that the logged-in user takes part in it.
function loadParticipantReservation(req, res) {
  const r = db.prepare(`
    SELECT reservations.id, reservations.status, reservations.requester_id, tools.owner_id
    FROM reservations JOIN tools ON tools.id = reservations.tool_id
    WHERE reservations.id = ?
  `).get(req.params.id);

  if (!r) {
    res.status(404).json({ message: 'Reservierung nicht gefunden.' });
    return null;
  }
  if (r.owner_id !== req.user.id && r.requester_id !== req.user.id) {
    res.status(403).json({ message: 'Du bist an dieser Reservierung nicht beteiligt.' });
    return null;
  }
  return r;
}

// GET /api/reservations/:id/messages?after=<lastMessageId>
function getMessages(req, res) {
  const r = loadParticipantReservation(req, res);
  if (!r) return;

  const after = Number.parseInt(req.query.after, 10) || 0;
  const messages = db.prepare(`
    SELECT messages.id, messages.sender_id, users.name AS sender_name, messages.body, messages.created_at
    FROM messages JOIN users ON users.id = messages.sender_id
    WHERE messages.reservation_id = ? AND messages.id > ?
    ORDER BY messages.id ASC
    LIMIT 200
  `).all(r.id, after);

  res.json(messages);
}

// POST /api/reservations/:id/messages  { body }
function sendMessage(req, res) {
  const r = loadParticipantReservation(req, res);
  if (!r) return;

  if (['rejected', 'cancelled'].includes(r.status)) {
    return res.status(409).json({ message: 'Diese Reservierung ist beendet. Der Chat ist nur noch lesbar.' });
  }

  const body = (req.body.body || '').toString().trim();
  if (!body) {
    return res.status(400).json({ message: 'Die Nachricht darf nicht leer sein.' });
  }
  if (body.length > 1000) {
    return res.status(400).json({ message: 'Die Nachricht ist zu lang (max. 1000 Zeichen).' });
  }

  const result = db.prepare('INSERT INTO messages (reservation_id, sender_id, body) VALUES (?, ?, ?)')
    .run(r.id, req.user.id, body);

  const message = db.prepare(`
    SELECT messages.id, messages.sender_id, users.name AS sender_name, messages.body, messages.created_at
    FROM messages JOIN users ON users.id = messages.sender_id WHERE messages.id = ?
  `).get(result.lastInsertRowid);

  res.status(201).json(message);
}

module.exports = { getMessages, sendMessage };
