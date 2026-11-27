// ============================================================
// Rating controller: users rate the whole app with 1-5 stars.
// One rating per user (can be changed later).
// ============================================================
const db = require('../config/db');

// GET /api/ratings  (public) -> { average, count, distribution }
function getSummary(req, res) {
  const row = db.prepare('SELECT AVG(stars) AS average, COUNT(*) AS count FROM app_ratings').get();
  const dist = { 1: 0, 2: 0, 3: 0, 4: 0, 5: 0 };
  db.prepare('SELECT stars, COUNT(*) AS n FROM app_ratings GROUP BY stars')
    .all()
    .forEach((r) => { dist[r.stars] = r.n; });

  res.json({
    average: row.average ? Math.round(row.average * 10) / 10 : 0,
    count: row.count,
    distribution: dist,
  });
}

// GET /api/ratings/me -> { stars, comment } or null
function getMine(req, res) {
  const row = db.prepare('SELECT stars, comment FROM app_ratings WHERE user_id = ?').get(req.user.id);
  res.json(row || null);
}

// PUT /api/ratings  body: { stars, comment? }
function saveRating(req, res) {
  const stars = Number(req.body.stars);
  if (!Number.isInteger(stars) || stars < 1 || stars > 5) {
    return res.status(400).json({ message: 'Die Bewertung muss zwischen 1 und 5 Sternen liegen.' });
  }
  const comment = (req.body.comment || '').toString().slice(0, 500) || null;

  db.prepare(`
    INSERT INTO app_ratings (user_id, stars, comment) VALUES (?, ?, ?)
    ON CONFLICT(user_id) DO UPDATE SET
      stars = excluded.stars,
      comment = excluded.comment,
      updated_at = CURRENT_TIMESTAMP
  `).run(req.user.id, stars, comment);

  res.json({ stars, comment });
}

module.exports = { getSummary, getMine, saveRating };
