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

  // Messages I "deleted" (conversation cleared for me) are never shown again.
  const cleared = db.prepare('SELECT cleared_up_to_id FROM message_reads WHERE reservation_id = ? AND user_id = ?')
    .get(r.id, req.user.id)?.cleared_up_to_id || 0;
  const after = Math.max(Number.parseInt(req.query.after, 10) || 0, cleared);
  const messages = db.prepare(`
    SELECT messages.id, messages.sender_id, users.name AS sender_name, messages.body, messages.created_at
    FROM messages JOIN users ON users.id = messages.sender_id
    WHERE messages.reservation_id = ? AND messages.id > ?
    ORDER BY messages.id ASC
    LIMIT 200
  `).all(r.id, after);

  // Opening / polling the chat counts as "read" for the logged-in user.
  db.prepare(`
    INSERT INTO message_reads (reservation_id, user_id, last_read_id)
    VALUES (?, ?, COALESCE((SELECT MAX(id) FROM messages WHERE reservation_id = ?), 0))
    ON CONFLICT (reservation_id, user_id) DO UPDATE SET last_read_id = excluded.last_read_id
  `).run(r.id, req.user.id, r.id);

  res.json(messages);
}

// GET /api/messages/conversations — one entry per reservation the user takes part in
function getConversations(req, res) {
  const conversations = db.prepare(`
    SELECT r.id AS reservation_id, r.status,
           t.id AS tool_id, t.name AS tool_name, t.category AS tool_category,
           (t.image_url IS NOT NULL) AS has_image,
           CASE WHEN r.requester_id = @me THEN owner.name ELSE requester.name END AS partner_name,
           lm.body AS last_body, lm.created_at AS last_at, lm.sender_id AS last_sender_id,
           COALESCE(lm.created_at, r.created_at) AS sort_at,
           (SELECT COUNT(*) FROM messages m
             WHERE m.reservation_id = r.id AND m.sender_id != @me
               AND m.id > COALESCE(mr.last_read_id, 0)) AS unread
    FROM reservations r
    JOIN tools t ON t.id = r.tool_id
    JOIN users owner ON owner.id = t.owner_id
    JOIN users requester ON requester.id = r.requester_id
    LEFT JOIN message_reads mr ON mr.reservation_id = r.id AND mr.user_id = @me
    LEFT JOIN messages lm ON lm.id = (
      SELECT MAX(id) FROM messages WHERE reservation_id = r.id AND id > COALESCE(mr.cleared_up_to_id, 0))
    WHERE (r.requester_id = @me OR t.owner_id = @me)
      AND (COALESCE(mr.hidden, 0) = 0 OR lm.id IS NOT NULL)
    ORDER BY sort_at DESC, r.id DESC
  `).all({ me: req.user.id });

  res.json(conversations);
}

// DELETE /api/messages/conversations/:id — removes the conversation for the logged-in user ONLY.
// The other person keeps theirs; a new message from them brings it back (with the new messages only).
function deleteConversation(req, res) {
  const r = loadParticipantReservation(req, res);
  if (!r) return;

  db.prepare(`
    INSERT INTO message_reads (reservation_id, user_id, last_read_id, cleared_up_to_id, hidden)
    VALUES (@rid, @me, COALESCE((SELECT MAX(id) FROM messages WHERE reservation_id = @rid), 0),
                       COALESCE((SELECT MAX(id) FROM messages WHERE reservation_id = @rid), 0), 1)
    ON CONFLICT (reservation_id, user_id) DO UPDATE SET
      last_read_id = excluded.last_read_id, cleared_up_to_id = excluded.cleared_up_to_id, hidden = 1
  `).run({ rid: r.id, me: req.user.id });

  res.json({ ok: true });
}

// GET /api/messages/unread-count — total unread messages (for the menu badge)
function getUnreadCount(req, res) {
  const { count } = db.prepare(`
    SELECT COUNT(*) AS count
    FROM messages m
    JOIN reservations r ON r.id = m.reservation_id
    JOIN tools t ON t.id = r.tool_id
    LEFT JOIN message_reads mr ON mr.reservation_id = r.id AND mr.user_id = @me
    WHERE (r.requester_id = @me OR t.owner_id = @me)
      AND m.sender_id != @me AND m.id > COALESCE(mr.last_read_id, 0)
  `).get({ me: req.user.id });

  res.json({ count });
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

  // Writing again brings a deleted conversation back for the sender.
  db.prepare(`
    INSERT INTO message_reads (reservation_id, user_id, last_read_id, hidden) VALUES (?, ?, 0, 0)
    ON CONFLICT (reservation_id, user_id) DO UPDATE SET hidden = 0
  `).run(r.id, req.user.id);

  const message = db.prepare(`
    SELECT messages.id, messages.sender_id, users.name AS sender_name, messages.body, messages.created_at
    FROM messages JOIN users ON users.id = messages.sender_id WHERE messages.id = ?
  `).get(result.lastInsertRowid);

  res.status(201).json(message);
}

module.exports = { getMessages, sendMessage, getConversations, deleteConversation, getUnreadCount };
