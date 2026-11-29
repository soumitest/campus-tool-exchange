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
  avatar          TEXT,            -- profile photo as a small data URL (served by /api/users/:id/avatar)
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
  value_eur       INTEGER,         -- optional: Werkzeugwert in euros
  deposit_eur     INTEGER,         -- optional: Kaution in euros (agreed between the students, no payment in the app)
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

CREATE INDEX IF NOT EXISTS idx_tools_owner ON tools (owner_id);
CREATE INDEX IF NOT EXISTS idx_tools_category ON tools (category);
CREATE INDEX IF NOT EXISTS idx_reservations_tool ON reservations (tool_id);
CREATE INDEX IF NOT EXISTS idx_reservations_requester ON reservations (requester_id);

-- Star rating of the whole application (1 rating per user, editable).
CREATE TABLE IF NOT EXISTS app_ratings (
  user_id     INTEGER PRIMARY KEY,
  stars       INTEGER NOT NULL CHECK (stars BETWEEN 1 AND 5),
  comment     TEXT,
  created_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at  DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

-- Chat messages between the two people of a reservation (requester + tool owner).
CREATE TABLE IF NOT EXISTS messages (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  reservation_id  INTEGER NOT NULL,
  sender_id       INTEGER NOT NULL,
  body            TEXT NOT NULL,
  created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (reservation_id) REFERENCES reservations (id) ON DELETE CASCADE,
  FOREIGN KEY (sender_id) REFERENCES users (id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_messages_reservation ON messages (reservation_id, id);

-- Remembers, per user and reservation, the last message that user has seen (for "unread" counters).
CREATE TABLE IF NOT EXISTS message_reads (
  reservation_id  INTEGER NOT NULL,
  user_id         INTEGER NOT NULL,
  last_read_id    INTEGER NOT NULL DEFAULT 0,
  cleared_up_to_id INTEGER NOT NULL DEFAULT 0,  -- "delete conversation" (for this user only): hides messages up to this id
  hidden          INTEGER NOT NULL DEFAULT 0,
  PRIMARY KEY (reservation_id, user_id),
  FOREIGN KEY (reservation_id) REFERENCES reservations (id) ON DELETE CASCADE,
  FOREIGN KEY (user_id) REFERENCES users (id) ON DELETE CASCADE
);

-- After a reservation is completed, each person can rate the other one (1-5 stars, editable, once per reservation).
CREATE TABLE IF NOT EXISTS user_reviews (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  reservation_id  INTEGER NOT NULL,
  reviewer_id     INTEGER NOT NULL,
  reviewee_id     INTEGER NOT NULL,
  stars           INTEGER NOT NULL CHECK (stars BETWEEN 1 AND 5),
  comment         TEXT,
  created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
  updated_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
  UNIQUE (reservation_id, reviewer_id),
  FOREIGN KEY (reservation_id) REFERENCES reservations (id) ON DELETE CASCADE,
  FOREIGN KEY (reviewer_id) REFERENCES users (id) ON DELETE CASCADE,
  FOREIGN KEY (reviewee_id) REFERENCES users (id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_reviews_reviewee ON user_reviews (reviewee_id);

-- Damage reports ("Schadensmeldung") on a reservation. Either person can file one once the tool was handed over.
CREATE TABLE IF NOT EXISTS damage_reports (
  id              INTEGER PRIMARY KEY AUTOINCREMENT,
  reservation_id  INTEGER NOT NULL,
  reporter_id     INTEGER NOT NULL,
  damage_type     TEXT NOT NULL CHECK (damage_type IN ('damaged', 'not_working', 'missing_accessory', 'lost', 'other')),
  damage_date     TEXT NOT NULL,                       -- YYYY-MM-DD
  description     TEXT NOT NULL,
  status          TEXT NOT NULL DEFAULT 'open' CHECK (status IN ('open', 'resolved')),
  created_at      DATETIME DEFAULT CURRENT_TIMESTAMP,
  resolved_at     DATETIME,
  FOREIGN KEY (reservation_id) REFERENCES reservations (id) ON DELETE CASCADE,
  FOREIGN KEY (reporter_id) REFERENCES users (id) ON DELETE CASCADE
);
CREATE INDEX IF NOT EXISTS idx_damage_reservation ON damage_reports (reservation_id);

CREATE TABLE IF NOT EXISTS damage_report_photos (
  id          INTEGER PRIMARY KEY AUTOINCREMENT,
  report_id   INTEGER NOT NULL,
  image       TEXT NOT NULL,                           -- small JPEG data URL
  FOREIGN KEY (report_id) REFERENCES damage_reports (id) ON DELETE CASCADE
);
