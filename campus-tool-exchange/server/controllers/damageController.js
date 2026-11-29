// ============================================================
// Schadensmeldung (damage report): once a tool was handed over
// (reservation "active" or "completed"), the owner AND the
// borrower can report damage with type, date, description and
// up to 3 photos. The other person is notified through the
// chat (unread badge) and both can mark the report as resolved.
// ============================================================
const db = require('../config/db');

const TYPE_LABEL = {
  damaged: 'Werkzeug beschädigt',
  not_working: 'Werkzeug funktioniert nicht mehr',
  missing_accessory: 'Zubehör fehlt',
  lost: 'Werkzeug verloren',
  other: 'Sonstiges',
};
const PHOTO_RE = /^data:image\/(jpeg|png|webp);base64,/;
const MAX_PHOTOS = 3;
const MAX_REPORTS_PER_PERSON = 5;

function loadParticipantReservation(req, res) {
  const r = db.prepare(`
    SELECT reservations.id, reservations.status, reservations.requester_id, reservations.created_at, tools.owner_id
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

function germanDate(iso) {
  const [y, m, d] = iso.split('-');
  return `${d}.${m}.${y}`;
}

// POST /api/reservations/:id/damage-reports
//   { damage_type, damage_date, description, photos?: [dataUrl, ...] }
function createDamageReport(req, res) {
  const r = loadParticipantReservation(req, res);
  if (!r) return;

  if (!['active', 'completed'].includes(r.status)) {
    return res.status(409).json({ message: 'Eine Schadensmeldung ist erst nach der Übergabe möglich.' });
  }

  const { damage_type, damage_date } = req.body;
  const description = (req.body.description || '').toString().trim();
  const photos = Array.isArray(req.body.photos) ? req.body.photos : [];

  if (!TYPE_LABEL[damage_type]) {
    return res.status(400).json({ message: 'Bitte wähle die Art des Schadens.' });
  }
  const today = new Date(Date.now() + 24 * 3600 * 1000).toISOString().slice(0, 10); // +1 day: time zones
  const earliest = (r.created_at || '').slice(0, 10);
  if (!/^\d{4}-\d{2}-\d{2}$/.test(damage_date || '') || damage_date > today || damage_date < earliest) {
    return res.status(400).json({ message: 'Ungültiges Datum (nicht in der Zukunft und nicht vor der Reservierung).' });
  }
  if (description.length < 10 || description.length > 2000) {
    return res.status(400).json({ message: 'Bitte beschreibe den Schaden (10 bis 2000 Zeichen).' });
  }
  if (photos.length > MAX_PHOTOS || photos.some((p) => typeof p !== 'string' || !PHOTO_RE.test(p) || p.length > 700_000)) {
    return res.status(400).json({ message: `Maximal ${MAX_PHOTOS} Fotos (JPEG, PNG oder WebP, je ca. 500 KB).` });
  }

  const { count } = db.prepare('SELECT COUNT(*) AS count FROM damage_reports WHERE reservation_id = ? AND reporter_id = ?').get(r.id, req.user.id);
  if (count >= MAX_REPORTS_PER_PERSON) {
    return res.status(429).json({ message: 'Du hast für diese Reservierung bereits zu viele Schadensmeldungen gesendet.' });
  }

  const create = db.transaction(() => {
    const result = db.prepare(`
      INSERT INTO damage_reports (reservation_id, reporter_id, damage_type, damage_date, description)
      VALUES (?, ?, ?, ?, ?)
    `).run(r.id, req.user.id, damage_type, damage_date, description);
    const insertPhoto = db.prepare('INSERT INTO damage_report_photos (report_id, image) VALUES (?, ?)');
    photos.forEach((img) => insertPhoto.run(result.lastInsertRowid, img));

    // Notify the other person through the chat (shows up in "Nachrichten" with an unread badge).
    db.prepare('INSERT INTO messages (reservation_id, sender_id, body) VALUES (?, ?, ?)').run(
      r.id, req.user.id,
      `Schadensmeldung: ${TYPE_LABEL[damage_type]} (am ${germanDate(damage_date)}). Details und Fotos findest du in der Reservierung.`
    );
    db.prepare(`
      INSERT INTO message_reads (reservation_id, user_id, last_read_id, hidden) VALUES (?, ?, 0, 0)
      ON CONFLICT (reservation_id, user_id) DO UPDATE SET hidden = 0
    `).run(r.id, req.user.id);
    return result.lastInsertRowid;
  });

  res.status(201).json({ id: create() });
}

// GET /api/reservations/:id/damage-reports — with photos (only for the two participants)
function getDamageReports(req, res) {
  const r = loadParticipantReservation(req, res);
  if (!r) return;

  const reports = db.prepare(`
    SELECT damage_reports.id, damage_reports.reporter_id, users.name AS reporter_name, damage_reports.damage_type,
           damage_reports.damage_date, damage_reports.description, damage_reports.status,
           damage_reports.created_at, damage_reports.resolved_at
    FROM damage_reports JOIN users ON users.id = damage_reports.reporter_id
    WHERE damage_reports.reservation_id = ?
    ORDER BY damage_reports.id DESC
  `).all(r.id);

  const photoStmt = db.prepare('SELECT image FROM damage_report_photos WHERE report_id = ? ORDER BY id');
  reports.forEach((rep) => {
    rep.type_label = TYPE_LABEL[rep.damage_type];
    rep.photos = photoStmt.all(rep.id).map((p) => p.image);
  });
  res.json(reports);
}

// PATCH /api/damage-reports/:id/resolve — either participant can close a report
function resolveDamageReport(req, res) {
  const rep = db.prepare(`
    SELECT damage_reports.id, damage_reports.status, reservations.requester_id, tools.owner_id
    FROM damage_reports
    JOIN reservations ON reservations.id = damage_reports.reservation_id
    JOIN tools ON tools.id = reservations.tool_id
    WHERE damage_reports.id = ?
  `).get(req.params.id);

  if (!rep) return res.status(404).json({ message: 'Schadensmeldung nicht gefunden.' });
  if (rep.owner_id !== req.user.id && rep.requester_id !== req.user.id) {
    return res.status(403).json({ message: 'Du bist an dieser Reservierung nicht beteiligt.' });
  }
  db.prepare("UPDATE damage_reports SET status = 'resolved', resolved_at = CURRENT_TIMESTAMP WHERE id = ?").run(rep.id);
  res.json({ ok: true });
}

module.exports = { createDamageReport, getDamageReports, resolveDamageReport };
