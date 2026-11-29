// ============================================================
// User controller: profile of the logged-in student.
// ============================================================
const bcrypt = require('bcryptjs');
const db = require('../config/db');

// GET /api/users/me
function getMe(req, res) {
  const user = db.prepare(`
    SELECT id, name, email, study_program, campus, created_at, (avatar IS NOT NULL) AS has_avatar FROM users WHERE id = ?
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

  const user = db.prepare('SELECT id, name, email, study_program, campus, (avatar IS NOT NULL) AS has_avatar FROM users WHERE id = ?').get(req.user.id);
  res.json(user);
}

// GET /api/users/:id — public profile (no e-mail) with rating + latest reviews
function getPublicProfile(req, res) {
  const user = db.prepare('SELECT id, name, study_program, campus, created_at, (avatar IS NOT NULL) AS has_avatar FROM users WHERE id = ?').get(req.params.id);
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

const AVATAR_RE = /^data:image\/(jpeg|png|webp);base64,/;

// PUT /api/users/me/avatar  { image: "data:image/jpeg;base64,..." } (the browser sends a small square crop)
function setAvatar(req, res) {
  const { image } = req.body;
  if (typeof image !== 'string' || !AVATAR_RE.test(image) || image.length > 500_000) {
    return res.status(400).json({ message: 'Ungültiges Bild (JPEG, PNG oder WebP, max. ca. 350 KB).' });
  }
  db.prepare('UPDATE users SET avatar = ? WHERE id = ?').run(image, req.user.id);
  res.json({ has_avatar: 1 });
}

// DELETE /api/users/me/avatar
function removeAvatar(req, res) {
  db.prepare('UPDATE users SET avatar = NULL WHERE id = ?').run(req.user.id);
  res.json({ has_avatar: 0 });
}

// GET /api/users/:id/avatar — binary photo (public, because <img> tags cannot send a login token)
function getAvatar(req, res) {
  const row = db.prepare('SELECT avatar FROM users WHERE id = ?').get(req.params.id);
  const match = row && row.avatar && row.avatar.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/s);
  if (!match) {
    return res.status(404).json({ message: 'Kein Profilfoto vorhanden.' });
  }
  res.set('Content-Type', match[1]);
  res.set('Cache-Control', 'no-cache'); // revalidated via ETag, a changed photo shows up at once
  res.send(Buffer.from(match[2], 'base64'));
}

// DELETE /api/users/me  { password }
// Deletes the account for good. Foreign keys (ON DELETE CASCADE) remove the person's tools, reservations,
// messages, reviews and app rating. Not allowed while a tool is currently lent out (as owner or borrower),
// otherwise that tool would stay "verliehen" forever.
function deleteMe(req, res) {
  const password = (req.body.password || '').toString();
  const user = db.prepare('SELECT id, password_hash FROM users WHERE id = ?').get(req.user.id);
  if (!user) {
    return res.status(404).json({ message: 'Benutzer nicht gefunden.' });
  }
  if (!password || !bcrypt.compareSync(password, user.password_hash)) {
    return res.status(403).json({ message: 'Das Passwort ist falsch.' });
  }

  const { count } = db.prepare(`
    SELECT COUNT(*) AS count FROM reservations r JOIN tools t ON t.id = r.tool_id
    WHERE r.status = 'active' AND (r.requester_id = @me OR t.owner_id = @me)
  `).get({ me: user.id });
  if (count > 0) {
    return res.status(409).json({
      message: 'Du hast noch laufende Ausleihen. Schließe sie zuerst ab (Rückgabe oder Stornierung), dann kannst du dein Konto löschen.',
    });
  }

  db.prepare('DELETE FROM users WHERE id = ?').run(user.id);
  res.json({ ok: true });
}

module.exports = { getMe, updateMe, getPublicProfile, setAvatar, removeAvatar, getAvatar, deleteMe };
