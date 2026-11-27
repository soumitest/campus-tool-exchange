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
  const name = req.body.name ? req.body.name.toString().trim().slice(0, 80) : null;
  const study_program = req.body.study_program != null ? req.body.study_program.toString().trim().slice(0, 80) : null;
  const campus = ['Hamm', 'Lippstadt'].includes(req.body.campus) ? req.body.campus : null;

  if (req.body.name !== undefined && !name) {
    return res.status(400).json({ message: 'Der Name darf nicht leer sein.' });
  }

  db.prepare(`
    UPDATE users SET name = COALESCE(?, name),
                     study_program = COALESCE(?, study_program),
                     campus = COALESCE(?, campus)
    WHERE id = ?
  `).run(name, study_program, campus, req.user.id);

  const user = db.prepare('SELECT id, name, email, study_program, campus FROM users WHERE id = ?').get(req.user.id);
  res.json(user);
}

// GET /api/users/:id — public profile (no e-mail) with rating + latest reviews
function getPublicProfile(req, res) {
  const user = db.prepare('SELECT id, name, study_program, campus, created_at FROM users WHERE id = ?').get(req.params.id);
  if (!user) {
    return res.status(404).json({ message: 'Benutzer nicht gefunden.' });
  }

  const stats = db.prepare('SELECT ROUND(AVG(stars), 1) AS average, COUNT(*) AS count FROM user_reviews WHERE reviewee_id = ?').get(user.id);
  const reviews = db.prepare(`
    SELECT user_reviews.stars, user_reviews.comment, user_reviews.created_at,
           reviewer.name AS reviewer_name, tools.name AS tool_name
    FROM user_reviews
    JOIN users AS reviewer ON reviewer.id = user_reviews.reviewer_id
    JOIN reservations ON reservations.id = user_reviews.reservation_id
    JOIN tools ON tools.id = reservations.tool_id
    WHERE user_reviews.reviewee_id = ?
    ORDER BY user_reviews.created_at DESC, user_reviews.id DESC
    LIMIT 20
  `).all(user.id);
  const toolsOwned = db.prepare('SELECT COUNT(*) AS count FROM tools WHERE owner_id = ?').get(user.id).count;

  res.json({ ...user, toolsOwned, rating: { average: stats.average || 0, count: stats.count }, reviews });
}

module.exports = { getMe, updateMe, getPublicProfile };
