// ============================================================
// Tool controller: list/search tools, get one tool, create a
// tool (as the logged-in owner).
// ============================================================
const db = require('../config/db');

// GET /api/tools?search=&category=&location=
function getTools(req, res) {
  const { search, category, location } = req.query;

  let query = `
    SELECT tools.*, users.name AS owner_name, users.campus AS owner_campus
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

  query += ' ORDER BY tools.created_at DESC';

  const tools = db.prepare(query).all(...params);
  res.json(tools);
}

// GET /api/tools/:id
function getToolById(req, res) {
  const tool = db.prepare(`
    SELECT tools.*, users.name AS owner_name, users.email AS owner_email, users.campus AS owner_campus
    FROM tools
    JOIN users ON users.id = tools.owner_id
    WHERE tools.id = ?
  `).get(req.params.id);

  if (!tool) {
    return res.status(404).json({ message: 'Werkzeug nicht gefunden.' });
  }
  res.json(tool);
}

// POST /api/tools  (requires auth — creates a tool owned by req.user)
function createTool(req, res) {
  const { name, description, category, image_url, location } = req.body;

  if (!name || !category || !location) {
    return res.status(400).json({ message: 'Name, Kategorie und Standort sind erforderlich.' });
  }

  const insert = db.prepare(`
    INSERT INTO tools (name, description, category, image_url, location, is_available, owner_id)
    VALUES (?, ?, ?, ?, ?, 1, ?)
  `);
  const result = insert.run(name, description || '', category, image_url || null, location, req.user.id);

  const tool = db.prepare('SELECT * FROM tools WHERE id = ?').get(result.lastInsertRowid);
  res.status(201).json(tool);
}

// GET /api/tools/categories/list — static category metadata for the UI
function getCategories(req, res) {
  res.json([
    { key: 'drills', label: 'Bohrmaschinen', icon: '🔨' },
    { key: 'screwdrivers', label: 'Schraubendreher', icon: '🪛' },
    { key: 'toolboxes', label: 'Werkzeugkoffer', icon: '🛠' },
    { key: 'measuring_tools', label: 'Messwerkzeuge', icon: '📏' },
    { key: 'power_tools', label: 'Elektrowerkzeuge', icon: '⚡' },
  ]);
}

// GET /api/tools/mine — tools owned by the logged-in user (requires auth)
function getMyTools(req, res) {
  const tools = db.prepare(`
    SELECT * FROM tools WHERE owner_id = ? ORDER BY created_at DESC
  `).all(req.user.id);
  res.json(tools);
}

// DELETE /api/tools/:id — remove one of the logged-in user's own tools
function deleteTool(req, res) {
  const tool = db.prepare('SELECT * FROM tools WHERE id = ?').get(req.params.id);

  if (!tool) {
    return res.status(404).json({ message: 'Werkzeug nicht gefunden.' });
  }
  if (tool.owner_id !== req.user.id) {
    return res.status(403).json({ message: 'Du kannst nur deine eigenen Werkzeuge entfernen.' });
  }

  const activeReservation = db.prepare(`
    SELECT id FROM reservations WHERE tool_id = ? AND status IN ('pending', 'active')
  `).get(req.params.id);
  if (activeReservation) {
    return res.status(400).json({ message: 'Dieses Werkzeug hat eine offene Reservierung und kann daher nicht entfernt werden.' });
  }

  db.prepare('DELETE FROM tools WHERE id = ?').run(req.params.id);
  res.json({ message: 'Werkzeug wurde entfernt.' });
}

module.exports = { getTools, getToolById, createTool, getCategories, getMyTools, deleteTool };
