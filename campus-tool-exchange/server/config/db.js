// ============================================================
// SQLite database connection (better-sqlite3 = synchronous API,
// which keeps controller code simple and easy to read).
// ============================================================
const Database = require('better-sqlite3');
const fs = require('fs');
const path = require('path');
require('dotenv').config();

const dbPath = process.env.DB_PATH || path.join(__dirname, '..', 'db', 'tools.db');
const schemaPath = path.join(__dirname, '..', 'db', 'schema.sql');

const db = new Database(dbPath);
db.pragma('foreign_keys = ON');

// Make sure all tables exist every time the server boots.
const schema = fs.readFileSync(schemaPath, 'utf8');
db.exec(schema);

module.exports = db;
