CREATE TABLE IF NOT EXISTS topics (
  id TEXT PRIMARY KEY,
  name TEXT NOT NULL,
  group_name TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS questions (
  id INTEGER PRIMARY KEY,
  topic_id TEXT NOT NULL REFERENCES topics(id),
  pool TEXT NOT NULL CHECK (pool IN ('practice','mock')),
  difficulty TEXT NOT NULL CHECK (difficulty IN ('normal','hard')),
  context TEXT NOT NULL,
  text TEXT NOT NULL,
  options TEXT NOT NULL,
  answer INTEGER NOT NULL,
  explanation TEXT NOT NULL,
  fixed_order INTEGER NOT NULL
);
-- which note teaches a question; a separate table so that existing databases get it too
CREATE TABLE IF NOT EXISTS question_notes (
  question_id INTEGER PRIMARY KEY REFERENCES questions(id) ON DELETE CASCADE,
  note_id TEXT NOT NULL
);
CREATE TABLE IF NOT EXISTS personality_items (
  id INTEGER PRIMARY KEY,
  text TEXT NOT NULL,
  trait TEXT NOT NULL,
  key INTEGER NOT NULL CHECK (key IN (1,-1))
);
CREATE TABLE IF NOT EXISTS notes (
  id TEXT PRIMARY KEY,
  topic_id TEXT REFERENCES topics(id),
  title TEXT NOT NULL,
  html TEXT NOT NULL,
  sort INTEGER NOT NULL
);
CREATE TABLE IF NOT EXISTS answers (
  id INTEGER PRIMARY KEY,
  at TEXT NOT NULL,
  mode TEXT NOT NULL,
  topic_id TEXT REFERENCES topics(id),
  question TEXT NOT NULL,
  explanation TEXT NOT NULL,
  chosen TEXT,
  correct TEXT NOT NULL,
  ok INTEGER NOT NULL,
  sec INTEGER NOT NULL
);
INSERT OR IGNORE INTO topics (id, name, group_name) VALUES
  ('dsa','DSA','technical'),
  ('java','Java','technical'),
  ('javascript-typescript','JavaScript / TypeScript','technical'),
  ('python','Python','technical'),
  ('database','Database','technical'),
  ('devops','DevOps','technical'),
  ('networking','Computer Networking','technical'),
  ('operating-system','Operating System','technical'),
  ('system-design','System Design','technical'),
  ('ai-ml','AI / ML','technical'),
  ('numerical','Numerical Reasoning','aptitude'),
  ('verbal','Verbal Reasoning','aptitude'),
  ('abstract','Abstract Reasoning','aptitude'),
  ('critical-thinking','Critical Thinking','aptitude'),
  ('personality','Personality','aptitude'),
  ('security','Security','other');
