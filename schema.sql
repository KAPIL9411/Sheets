-- Google accounts that signed in through /api/auth/google.
CREATE TABLE IF NOT EXISTS users (
  user_id TEXT PRIMARY KEY,
  email TEXT NOT NULL,
  name TEXT NOT NULL DEFAULT '',
  picture TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- Server-side sign-in sessions. Only a SHA-256 hash of the cookie token is stored.
CREATE TABLE IF NOT EXISTS sessions (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_sessions_user
  ON sessions (user_id);
CREATE INDEX IF NOT EXISTS idx_sessions_expires
  ON sessions (expires_at);

-- Progress saved to each Google account: one row per user and question.
CREATE TABLE IF NOT EXISTS user_progress (
  user_id TEXT NOT NULL,
  question_id TEXT NOT NULL,
  sheet_id TEXT NOT NULL,
  chapter_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('unsolved', 'right', 'wrong')),
  selected_option INTEGER,
  is_hard INTEGER NOT NULL DEFAULT 0 CHECK (is_hard IN (0, 1)),
  is_bookmarked INTEGER NOT NULL DEFAULT 0 CHECK (is_bookmarked IN (0, 1)),
  time_spent_sec INTEGER NOT NULL DEFAULT 0,
  attempts INTEGER NOT NULL DEFAULT 0,
  last_attempted_at TEXT,
  updated_at TEXT NOT NULL,
  user_note TEXT NOT NULL DEFAULT '',
  PRIMARY KEY (user_id, question_id),
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_user_progress_user_updated
  ON user_progress (user_id, updated_at);

-- Legacy anonymous sync table from before Google sign-in. Kept so old data is not dropped.
CREATE TABLE IF NOT EXISTS progress (
  client_id TEXT NOT NULL,
  question_id TEXT NOT NULL,
  sheet_id TEXT NOT NULL,
  chapter_id TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('unsolved', 'right', 'wrong')),
  selected_option INTEGER,
  is_hard INTEGER NOT NULL DEFAULT 0 CHECK (is_hard IN (0, 1)),
  is_bookmarked INTEGER NOT NULL DEFAULT 0 CHECK (is_bookmarked IN (0, 1)),
  time_spent_sec INTEGER NOT NULL DEFAULT 0,
  attempts INTEGER NOT NULL DEFAULT 0,
  last_attempted_at TEXT,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (client_id, question_id)
);

CREATE INDEX IF NOT EXISTS idx_progress_client_updated
  ON progress (client_id, updated_at);

-- Shared imported sheet library: one row per sheet...
CREATE TABLE IF NOT EXISTS sheets (
  sheet_id TEXT PRIMARY KEY,
  subject TEXT NOT NULL,
  chapter_id TEXT NOT NULL,
  chapter_name TEXT NOT NULL,
  sheet_name TEXT NOT NULL,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);

-- ...and one row per question, so a large sheet never hits D1's 2 MB row limit.
CREATE TABLE IF NOT EXISTS sheet_questions (
  sheet_id TEXT NOT NULL,
  question_id TEXT NOT NULL,
  position INTEGER NOT NULL,
  data TEXT NOT NULL,
  PRIMARY KEY (sheet_id, question_id),
  FOREIGN KEY (sheet_id) REFERENCES sheets(sheet_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_sheet_questions_sheet_position
  ON sheet_questions (sheet_id, position);

CREATE INDEX IF NOT EXISTS idx_sheet_questions_question
  ON sheet_questions (question_id);

-- Handwritten solution photos saved from a phone through a QR code.
-- One image per Google account and question. The image is stored as base64
-- JPEG after client-side compression, so a row stays far below D1's 2 MB limit.
CREATE TABLE IF NOT EXISTS note_images (
  user_id TEXT NOT NULL,
  question_id TEXT NOT NULL,
  mime TEXT NOT NULL DEFAULT 'image/jpeg',
  data_base64 TEXT NOT NULL,
  byte_size INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (user_id, question_id),
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

-- Short-lived upload tokens shown inside the per-question QR code.
-- Only the SHA-256 hash of a token is stored.
CREATE TABLE IF NOT EXISTS note_upload_tokens (
  token_hash TEXT PRIMARY KEY,
  user_id TEXT NOT NULL,
  question_id TEXT NOT NULL,
  sheet_id TEXT NOT NULL DEFAULT '',
  chapter_id TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL,
  expires_at TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_note_upload_tokens_expires
  ON note_upload_tokens (expires_at);

-- Daily revision rotation: when each question was last queued for a Google account.
-- Keeps next week's revision queue fresh across devices.
CREATE TABLE IF NOT EXISTS revision_history (
  user_id TEXT NOT NULL,
  question_id TEXT NOT NULL,
  served_at TEXT NOT NULL,
  PRIMARY KEY (user_id, question_id),
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_revision_history_user_served
  ON revision_history (user_id, served_at);

-- Handwritten chapter revision sheets saved from a phone through a QR code.
-- Each row is one page (base64 JPEG, compressed on the phone) for one Google
-- account and chapter. A chapter can hold several pages, usually 1 or 2.
CREATE TABLE IF NOT EXISTS revision_sheets (
  user_id TEXT NOT NULL,
  chapter_key TEXT NOT NULL,
  page_id TEXT NOT NULL,
  position INTEGER NOT NULL DEFAULT 0,
  mime TEXT NOT NULL DEFAULT 'image/jpeg',
  data_base64 TEXT NOT NULL,
  byte_size INTEGER NOT NULL DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL,
  PRIMARY KEY (user_id, chapter_key, page_id),
  FOREIGN KEY (user_id) REFERENCES users(user_id) ON DELETE CASCADE
);

CREATE INDEX IF NOT EXISTS idx_revision_sheets_user_chapter
  ON revision_sheets (user_id, chapter_key, position);
