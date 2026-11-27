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
  tools.is_available, tools.owner_id, tools.created_at,
  (tools.image_url IS NOT NULL) AS has_image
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
  res.set('Cache-Control', 'public, max-age=3600');
  res.send(Buffer.from(match[2], 'base64'));
}

// POST /api/tools  (requires auth — creates a tool owned by req.user)
function createTool(req, res) {
  const name = (req.body.name || '').toString().trim();
  const description = (req.body.description || '').toString().trim();
  const location = (req.body.location || '').toString().trim();
  const { category, image_url } = req.body;

  if (!name || !category || !location) {
    return res.status(400).json({ message: 'Name, Kategorie und Standort sind erforderlich.' });
  }
  if (name.length > 80 || location.length > 80 || description.length > 1000) {
    return res.status(400).json({ message: 'Ein Feld ist zu lang (Name/Standort max. 80, Beschreibung max. 1000 Zeichen).' });
  }
  if (!CATEGORIES.some((c) => c.key === category)) {
    return res.status(400).json({ message: 'Ungültige Kategorie.' });
  }

  if (image_url) {
    const ok = typeof image_url === 'string'
      && /^data:image\/(jpeg|png|webp);base64,/.test(image_url)
      && image_url.length < 3_000_000;
    if (!ok) {
      return res.status(400).json({ message: 'Ungültiges Bild (JPEG, PNG oder WebP bis ca. 2 MB).' });
    }
  }

  const result = db.prepare(`
    INSERT INTO tools (name, description, category, image_url, location, is_available, owner_id)
    VALUES (?, ?, ?, ?, ?, 1, ?)
  `).run(name, description, category, image_url || null, location, req.user.id);

  const tool = db.prepare(`SELECT ${TOOL_COLUMNS} FROM tools WHERE id = ?`).get(result.lastInsertRowid);
  res.status(201).json(tool);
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

module.exports = { getTools, getMyTools, getToolById, getToolImage, createTool, deleteTool, getCategories };
