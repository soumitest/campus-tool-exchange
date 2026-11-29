// ============================================================
// JWT authentication middleware.
// Reads the "Authorization: Bearer <token>" header, verifies
// the token and attaches the decoded user payload to req.user.
// ============================================================
const jwt = require('jsonwebtoken');
const db = require('../config/db');

function requireAuth(req, res, next) {
  const authHeader = req.headers.authorization;

  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    return res.status(401).json({ message: 'Kein Zugriffstoken vorhanden. Bitte anmelden.' });
  }

  const token = authHeader.split(' ')[1];

  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET);
    // A token stays cryptographically valid after "delete account": make sure the user still exists.
    if (!db.prepare('SELECT 1 FROM users WHERE id = ?').get(decoded.id)) {
      return res.status(401).json({ message: 'Dieses Konto existiert nicht mehr.' });
    }
    req.user = decoded; // { id, email, name }
    next();
  } catch (err) {
    return res.status(401).json({ message: 'Ungültiges oder abgelaufenes Token.' });
  }
}

module.exports = { requireAuth };
