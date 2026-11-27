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

// Small migration for databases created before the "delete conversation" feature
// (CREATE TABLE IF NOT EXISTS does not add new columns to an existing table).
const readCols = db.prepare('PRAGMA table_info(message_reads)').all().map((c) => c.name);
if (!readCols.includes('cleared_up_to_id')) {
  db.exec('ALTER TABLE message_reads ADD COLUMN cleared_up_to_id INTEGER NOT NULL DEFAULT 0');
}
if (!readCols.includes('hidden')) {
  db.exec('ALTER TABLE message_reads ADD COLUMN hidden INTEGER NOT NULL DEFAULT 0');
}

module.exports = db;
