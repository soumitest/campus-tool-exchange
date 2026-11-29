// ============================================================
// Tool controller: list/search tools, get one tool, create /
// delete a tool (as the logged-in owner) and serve tool photos.
//
// Photos are stored as data URLs in the database but are NEVER
// sent inside the JSON lists (they would be huge). Instead the
// API exposes `has_image` and a binary endpoint
// GET /api/tools/:id/image.
// ============================================================
const db = require('../config/db');

const CATEGORIES = [
  { key: 'drills', label: 'Bohrmaschinen' },
  { key: 'screwdrivers', label: 'Schraubendreher' },
  { key: 'toolboxes', label: 'Werkzeugkoffer' },
  { key: 'measuring_tools', label: 'Messwerkzeuge' },
  { key: 'power_tools', label: 'Elektrowerkzeuge' },
];

// Every column except the heavy photo, plus a flag telling the UI whether one exists.
const TOOL_COLUMNS = `
  tools.id, tools.name, tools.description, tools.category, tools.location,
  tools.is_available, tools.owner_id, tools.created_at, tools.value_eur, tools.deposit_eur,
  (tools.image_url IS NOT NULL) AS has_image,
  (SELECT ROUND(AVG(stars), 1) FROM user_reviews WHERE reviewee_id = tools.owner_id) AS owner_rating,
  (SELECT COUNT(*) FROM user_reviews WHERE reviewee_id = tools.owner_id) AS owner_review_count,
  (SELECT avatar IS NOT NULL FROM users WHERE id = tools.owner_id) AS owner_has_avatar
`;

// GET /api/tools?search=&category=&location=
function getTools(req, res) {
  const { search, category, location } = req.query;

  let query = `
    SELECT ${TOOL_COLUMNS}, users.name AS owner_name, users.campus AS owner_campus
    FROM tools
    JOIN users ON users.id = tools.owner_id
    WHERE 1 = 1
  `;
  const params = [];

  if (search) {
    query += ' AND (tools.name LIKE ? OR tools.description LIKE ?)';
    params.push(`%${search}%`, `%${search}%`);
  }
  if (category) {
    query += ' AND tools.category = ?';
    params.push(category);
  }
  if (location) {
    query += ' AND tools.location LIKE ?';
    params.push(`%${location}%`);
  }

  query += ' ORDER BY tools.created_at DESC, tools.id DESC';

  res.json(db.prepare(query).all(...params));
}

// GET /api/tools/mine — tools offered by the logged-in user
function getMyTools(req, res) {
  const tools = db.prepare(`
    SELECT ${TOOL_COLUMNS}, users.name AS owner_name, users.campus AS owner_campus
    FROM tools
    JOIN users ON users.id = tools.owner_id
    WHERE tools.owner_id = ?
    ORDER BY tools.created_at DESC, tools.id DESC
  `).all(req.user.id);
  res.json(tools);
}

// GET /api/tools/:id
function getToolById(req, res) {
  const tool = db.prepare(`
    SELECT ${TOOL_COLUMNS}, users.name AS owner_name, users.campus AS owner_campus
    FROM tools
    JOIN users ON users.id = tools.owner_id
    WHERE tools.id = ?
  `).get(req.params.id);

  if (!tool) {
    return res.status(404).json({ message: 'Werkzeug nicht gefunden.' });
  }
  res.json(tool);
}

// GET /api/tools/:id/image — binary photo (public, cacheable)
function getToolImage(req, res) {
  const row = db.prepare('SELECT image_url FROM tools WHERE id = ?').get(req.params.id);
  const match = row && row.image_url && row.image_url.match(/^data:(image\/(?:jpeg|png|webp));base64,(.+)$/s);
  if (!match) {
    return res.status(404).json({ message: 'Kein Foto vorhanden.' });
  }
  res.set('Content-Type', match[1]);
  res.set('Cache-Control', 'no-cache'); // revalidated via ETag, so an edited photo shows up immediately
  res.send(Buffer.from(match[2], 'base64'));
}

const IMAGE_RE = /^data:image\/(jpeg|png|webp);base64,/;

// Shared by create + update: trims text, checks lengths / category / photo.
// Returns { error } or { values }.
function readToolInput(body) {
  const name = (body.name || '').toString().trim();
  const description = (body.description || '').toString().trim();
  const location = (body.location || '').toString().trim();
  const { category, image_url } = body;

  if (!name || !category || !location) {
    return { error: 'Name, Kategorie und Standort sind erforderlich.' };
  }
  if (name.length > 80 || location.length > 80 || description.length > 1000) {
    return { error: 'Ein Feld ist zu lang (Name/Standort max. 80, Beschreibung max. 1000 Zeichen).' };
  }
  if (!CATEGORIES.some((c) => c.key === category)) {
    return { error: 'Ungültige Kategorie.' };
  }
  // Optional euro amounts (Werkzeugwert / Kaution): empty -> null, otherwise a whole number 0-10000.
  const money = {};
  for (const field of ['value_eur', 'deposit_eur']) {
    const raw = body[field];
    if (raw === undefined || raw === null || raw === '') { money[field] = null; continue; }
    const n = Number(raw);
    if (!Number.isInteger(n) || n < 0 || n > 10000) {
      return { error: 'Werkzeugwert und Kaution müssen ganze Eurobeträge zwischen 0 und 10 000 sein.' };
    }
    money[field] = n;
  }

  if (image_url && !(typeof image_url === 'string' && IMAGE_RE.test(image_url) && image_url.length < 3_000_000)) {
    return { error: 'Ungültiges Bild (JPEG, PNG oder WebP bis ca. 2 MB).' };
  }
  return { values: { name, description, location, category, image_url: image_url || null, ...money } };
}

// POST /api/tools  (requires auth — creates a tool owned by req.user)
function createTool(req, res) {
  const { error, values } = readToolInput(req.body);
  if (error) return res.status(400).json({ message: error });

  const result = db.prepare(`
    INSERT INTO tools (name, description, category, image_url, location, value_eur, deposit_eur, is_available, owner_id)
    VALUES (?, ?, ?, ?, ?, ?, ?, 1, ?)
  `).run(values.name, values.description, values.category, values.image_url, values.location,
         values.value_eur, values.deposit_eur, req.user.id);

  const tool = db.prepare(`SELECT ${TOOL_COLUMNS} FROM tools WHERE id = ?`).get(result.lastInsertRowid);
  res.status(201).json(tool);
}

// PUT /api/tools/:id — owner only.
// Photo: send a new image_url to replace it, remove_image: true to delete it, or neither to keep it.
function updateTool(req, res) {
  const existing = db.prepare('SELECT id, owner_id, image_url FROM tools WHERE id = ?').get(req.params.id);
  if (!existing) {
    return res.status(404).json({ message: 'Werkzeug nicht gefunden.' });
  }
  if (existing.owner_id !== req.user.id) {
    return res.status(403).json({ message: 'Du kannst nur deine eigenen Werkzeuge bearbeiten.' });
  }

  const { error, values } = readToolInput(req.body);
  if (error) return res.status(400).json({ message: error });

  let image = existing.image_url;
  if (values.image_url) image = values.image_url;
  else if (req.body.remove_image === true) image = null;

  db.prepare(`UPDATE tools SET name = ?, description = ?, category = ?, location = ?, image_url = ?, value_eur = ?, deposit_eur = ? WHERE id = ?`)
    .run(values.name, values.description, values.category, values.location, image, values.value_eur, values.deposit_eur, existing.id);

  const tool = db.prepare(`SELECT ${TOOL_COLUMNS} FROM tools WHERE id = ?`).get(existing.id);
  res.json(tool);
}

// DELETE /api/tools/:id — owner only, and not while the tool is lent out
function deleteTool(req, res) {
  const tool = db.prepare('SELECT id, owner_id, is_available FROM tools WHERE id = ?').get(req.params.id);
  if (!tool) {
    return res.status(404).json({ message: 'Werkzeug nicht gefunden.' });
  }
  if (tool.owner_id !== req.user.id) {
    return res.status(403).json({ message: 'Du kannst nur deine eigenen Werkzeuge löschen.' });
  }
  if (!tool.is_available) {
    return res.status(409).json({ message: 'Das Werkzeug ist gerade verliehen und kann nicht gelöscht werden.' });
  }
  db.prepare('DELETE FROM tools WHERE id = ?').run(tool.id);
  res.json({ ok: true });
}

// GET /api/tools/categories/list — static category metadata for the UI
function getCategories(req, res) {
  res.json(CATEGORIES);
}

module.exports = { getTools, getMyTools, getToolById, getToolImage, createTool, updateTool, deleteTool, getCategories };
