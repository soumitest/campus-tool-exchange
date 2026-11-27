// ============================================================
// User reviews: once a reservation is "completed", the tool
// owner and the borrower can each rate the other person
// (1-5 stars + optional comment). One review per person and
// reservation; it can be edited later.
// ============================================================
const db = require('../config/db');

// PUT /api/reservations/:id/review  { stars, comment? }
function saveReview(req, res) {
  const r = db.prepare(`
    SELECT reservations.id, reservations.status, reservations.requester_id, tools.owner_id
    FROM reservations JOIN tools ON tools.id = reservations.tool_id
    WHERE reservations.id = ?
  `).get(req.params.id);

  if (!r) return res.status(404).json({ message: 'Reservierung nicht gefunden.' });

  const isOwner = r.owner_id === req.user.id;
  const isRequester = r.requester_id === req.user.id;
  if (!isOwner && !isRequester) {
    return res.status(403).json({ message: 'Du bist an dieser Reservierung nicht beteiligt.' });
  }
  if (r.status !== 'completed') {
    return res.status(409).json({ message: 'Bewertungen sind erst nach der Rückgabe möglich.' });
  }

  const stars = Number(req.body.stars);
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
    return res.status(400).json({ message: 'Die Bewertung muss zwischen 1 und 5 Sternen liegen.' });
  }
  const comment = (req.body.comment || '').toString().trim().slice(0, 500) || null;
  const revieweeId = isOwner ? r.requester_id : r.owner_id;

  db.prepare(`
    INSERT INTO user_reviews (reservation_id, reviewer_id, reviewee_id, stars, comment)
    VALUES (?, ?, ?, ?, ?)
    ON CONFLICT (reservation_id, reviewer_id) DO UPDATE SET
      stars = excluded.stars, comment = excluded.comment, updated_at = CURRENT_TIMESTAMP
  `).run(r.id, req.user.id, revieweeId, stars, comment);

  res.json({ stars, comment });
}

module.exports = { saveReview };
