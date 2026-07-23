// ============================================================
// User controller: profile of the logged-in student.
// ============================================================
const db = require('../config/db');

// GET /api/users/me
function getMe(req, res) {
  const user = db.prepare(`
    SELECT id, name, email, study_program, campus, created_at FROM users WHERE id = ?
  `).get(req.user.id);

  if (!user) {
    return res.status(404).json({ message: 'Benutzer nicht gefunden.' });
  }

  const toolsOwned = db.prepare('SELECT COUNT(*) AS count FROM tools WHERE owner_id = ?').get(req.user.id).count;
  const reservationsMade = db.prepare('SELECT COUNT(*) AS count FROM reservations WHERE requester_id = ?').get(req.user.id).count;

  res.json({ ...user, toolsOwned, reservationsMade });
}

// PUT /api/users/me — update editable profile fields
function updateMe(req, res) {
  const { name, study_program, campus } = req.body;

  db.prepare(`
    UPDATE users SET name = COALESCE(?, name),
                     study_program = COALESCE(?, study_program),
                     campus = COALESCE(?, campus)
    WHERE id = ?
  `).run(name, study_program, campus, req.user.id);

  const user = db.prepare('SELECT id, name, email, study_program, campus FROM users WHERE id = ?').get(req.user.id);
  res.json(user);
}

module.exports = { getMe, updateMe };
