-- ============================================================
-- Campus Tool Exchange — SQLite database schema
-- ============================================================

-- Students of HSHL. Only @stud.hshl.de e-mail addresses are
-- allowed to register (enforced in the auth controller).
CREATE TABLE IF NOT EXISTS users (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  name            TEXT NOT NULL,
  email           TEXT NOT NULL UNIQUE,
  password_hash   TEXT NOT NULL,
  study_program   TEXT,
  campus          TEXT CHECK (campus IN ('Hamm', 'Lippstadt')) DEFAULT 'Hamm',
  created_at      DATETIME DEFAULT CURRENT_TIMESTAMP
);

-- Tools that students offer for lending.
CREATE TABLE IF NOT EXISTS tools (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  name            TEXT NOT NULL,
  description     TEXT,
  category        TEXT CHECK (category IN (
                    'drills', 'screwdrivers', 'toolboxes',
                    'measuring_tools', 'power_tools'
                  )) NOT NULL,
  image_url       TEXT,
  location        TEXT NOT NULL,
  is_available    INTEGER NOT NULL DEFAULT 1,   -- 1 = available, 0 = currently lent out
  owner_id        INTEGER NOT NULL,
  created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (owner_id) REFERENCES users (id) ON DELETE CASCADE
);

-- Reservation requests between a requester and a tool's owner.
CREATE TABLE IF NOT EXISTS reservations (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  tool_id         INTEGER NOT NULL,
  requester_id    INTEGER NOT NULL,
  status          TEXT CHECK (status IN (
                    'pending', 'active', 'completed', 'cancelled', 'rejected'
                  )) NOT NULL DEFAULT 'pending',
  meeting_location TEXT,
  meeting_date     TEXT,   -- ISO date, e.g. 2026-05-21
  meeting_time     TEXT,   -- e.g. 15:00
  created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (tool_id) REFERENCES tools (id) ON DELETE CASCADE,
  FOREIGN KEY (requester_id) REFERENCES users (id) ON DELETE CASCADE
);

-- Direct messages between a requester and an owner, tied to a tool.
CREATE TABLE IF NOT EXISTS messages (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  tool_id         INTEGER NOT NULL,
  sender_id       INTEGER NOT NULL,
  receiver_id     INTEGER NOT NULL,
  content         TEXT NOT NULL,
  read_at         DATETIME,
  created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (tool_id) REFERENCES tools (id) ON DELETE CASCADE,
  FOREIGN KEY (sender_id) REFERENCES users (id) ON DELETE CASCADE,
  FOREIGN KEY (receiver_id) REFERENCES users (id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_tools_owner ON tools (owner_id);
CREATE INDEX IF NOT EXISTS idx_tools_category ON tools (category);
CREATE INDEX IF NOT EXISTS idx_reservations_tool ON reservations (tool_id);
CREATE INDEX IF NOT EXISTS idx_reservations_requester ON reservations (requester_id);
CREATE INDEX IF NOT EXISTS idx_messages_tool ON messages (tool_id);
CREATE INDEX IF NOT EXISTS idx_messages_sender ON messages (sender_id);
CREATE INDEX IF NOT EXISTS idx_messages_receiver ON messages (receiver_id);
