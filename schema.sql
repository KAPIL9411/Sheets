-- SSC Maths progress sync: one row per anonymous sync client and question.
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
