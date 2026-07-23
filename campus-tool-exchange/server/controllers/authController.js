// ============================================================
// Auth controller: register + login.
// Registration is restricted to e-mail addresses ending in the
// configured HSHL domain (ALLOWED_EMAIL_DOMAIN, default stud.hshl.de).
// ============================================================
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const db = require('../config/db');

const ALLOWED_DOMAIN = process.env.ALLOWED_EMAIL_DOMAIN || 'stud.hshl.de';

function isHshlEmail(email) {
  return typeof email === 'string' && email.toLowerCase().endsWith('@' + ALLOWED_DOMAIN);
}

function signToken(user) {
  return jwt.sign(
    { id: user.id, name: user.name, email: user.email },
    process.env.JWT_SECRET,
    { expiresIn: process.env.JWT_EXPIRES_IN || '7d' }
  );
}

// POST /api/auth/register
function register(req, res) {
  const { name, email, password, study_program, campus } = req.body;

  if (!name || !email || !password) {
    return res.status(400).json({ message: 'Name, E-Mail und Passwort sind erforderlich.' });
  }

  if (!isHshlEmail(email)) {
    return res.status(403).json({
      message: `Nur E-Mail-Adressen der Domain @${ALLOWED_DOMAIN} sind zugelassen.`,
    });
  }

  const existing = db.prepare('SELECT id FROM users WHERE email = ?').get(email.toLowerCase());
  if (existing) {
    return res.status(409).json({ message: 'Für diese E-Mail existiert bereits ein Konto.' });
  }

  const passwordHash = bcrypt.hashSync(password, 10);

  const insert = db.prepare(`
    INSERT INTO users (name, email, password_hash, study_program, campus)
    VALUES (?, ?, ?, ?, ?)
  `);
  const result = insert.run(name, email.toLowerCase(), passwordHash, study_program || null, campus || 'Hamm');

  const user = { id: result.lastInsertRowid, name, email: email.toLowerCase() };
  const token = signToken(user);

  return res.status(201).json({ token, user });
}

// POST /api/auth/login
function login(req, res) {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({ message: 'E-Mail und Passwort sind erforderlich.' });
  }

  if (!isHshlEmail(email)) {
    return res.status(403).json({
      message: `Login nur mit einer @${ALLOWED_DOMAIN}-E-Mail-Adresse möglich.`,
    });
  }

  const user = db.prepare('SELECT * FROM users WHERE email = ?').get(email.toLowerCase());
  if (!user) {
    return res.status(401).json({ message: 'E-Mail oder Passwort ist falsch.' });
  }

  const valid = bcrypt.compareSync(password, user.password_hash);
  if (!valid) {
    return res.status(401).json({ message: 'E-Mail oder Passwort ist falsch.' });
  }

  const token = signToken(user);
  const { password_hash, ...safeUser } = user;

  return res.json({ token, user: safeUser });
}

module.exports = { register, login, isHshlEmail };
