CREATE TABLE users(
  id TEXT PRIMARY KEY, email TEXT NOT NULL UNIQUE, nick TEXT NOT NULL UNIQUE COLLATE NOCASE,
  salt TEXT NOT NULL, pass TEXT NOT NULL, avatar TEXT, avatar_v INTEGER NOT NULL DEFAULT 0,
  disabled INTEGER NOT NULL DEFAULT 0, reset_hash TEXT, reset_until INTEGER, created_at INTEGER NOT NULL);
CREATE TABLE sessions(hash TEXT PRIMARY KEY, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, expires INTEGER NOT NULL);
CREATE INDEX sessions_user ON sessions(user_id);
-- Uma única linha possível: só existe um proprietário.
CREATE TABLE owner(id INTEGER PRIMARY KEY CHECK(id=1), user_id TEXT NOT NULL REFERENCES users(id));
CREATE TABLE settings(k TEXT PRIMARY KEY, v TEXT NOT NULL);
CREATE TABLE invites(code TEXT PRIMARY KEY, max_uses INTEGER NOT NULL, uses INTEGER NOT NULL DEFAULT 0, expires INTEGER NOT NULL, revoked INTEGER NOT NULL DEFAULT 0, created_at INTEGER NOT NULL);
CREATE TABLE rate(k TEXT PRIMARY KEY, n INTEGER NOT NULL, reset INTEGER NOT NULL);

CREATE TABLE competitions(
  id TEXT PRIMARY KEY, name TEXT NOT NULL, type TEXT NOT NULL CHECK(type IN('table','final')), season INTEGER NOT NULL,
  deadline INTEGER NOT NULL, starts TEXT, ends TEXT, slots INTEGER NOT NULL, active INTEGER NOT NULL DEFAULT 1,
  verified INTEGER NOT NULL DEFAULT 0, note TEXT, source_url TEXT, checked_at TEXT, ord INTEGER NOT NULL);
CREATE TABLE clubs(id TEXT PRIMARY KEY, name TEXT NOT NULL, abbr TEXT NOT NULL, place TEXT NOT NULL, c1 TEXT, c2 TEXT, c3 TEXT, kit TEXT, crest TEXT);
CREATE TABLE participants(
  comp_id TEXT NOT NULL REFERENCES competitions(id), club_id TEXT NOT NULL REFERENCES clubs(id),
  status TEXT NOT NULL DEFAULT 'active' CHECK(status IN('active','eliminated','transferred')), stage TEXT, origin TEXT,
  PRIMARY KEY(comp_id,club_id));
CREATE TABLE players(id TEXT PRIMARY KEY, name TEXT NOT NULL, search TEXT NOT NULL, club_id TEXT NOT NULL REFERENCES clubs(id), position TEXT, source TEXT NOT NULL, active INTEGER NOT NULL DEFAULT 1, updated_at INTEGER NOT NULL);
CREATE INDEX players_club ON players(club_id);

CREATE TABLE predictions(
  user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, comp_id TEXT NOT NULL REFERENCES competitions(id),
  data TEXT NOT NULL, version INTEGER NOT NULL DEFAULT 1, updated_at INTEGER NOT NULL, PRIMARY KEY(user_id,comp_id));
CREATE INDEX predictions_comp ON predictions(comp_id);
CREATE TABLE results(comp_id TEXT PRIMARY KEY REFERENCES competitions(id), data TEXT NOT NULL, official INTEGER NOT NULL DEFAULT 0, manual INTEGER NOT NULL DEFAULT 0, source TEXT NOT NULL, updated_at INTEGER NOT NULL);
CREATE TABLE scores(user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, comp_id TEXT NOT NULL, points INTEGER NOT NULL, detail TEXT NOT NULL, official INTEGER NOT NULL, PRIMARY KEY(user_id,comp_id));
CREATE TABLE score_history(user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, day TEXT NOT NULL, points INTEGER NOT NULL, PRIMARY KEY(user_id,day));

CREATE TABLE leagues(id TEXT PRIMARY KEY, name TEXT NOT NULL, code TEXT NOT NULL UNIQUE, owner_id TEXT NOT NULL REFERENCES users(id), created_at INTEGER NOT NULL);
CREATE TABLE league_members(league_id TEXT NOT NULL REFERENCES leagues(id) ON DELETE CASCADE, user_id TEXT NOT NULL REFERENCES users(id) ON DELETE CASCADE, joined_at INTEGER NOT NULL, PRIMARY KEY(league_id,user_id));
CREATE INDEX league_members_user ON league_members(user_id);

CREATE TABLE cache(k TEXT PRIMARY KEY, data TEXT NOT NULL, updated_at INTEGER NOT NULL);
CREATE TABLE sync_log(id INTEGER PRIMARY KEY AUTOINCREMENT, source TEXT NOT NULL, ok INTEGER NOT NULL, message TEXT NOT NULL, at INTEGER NOT NULL);
CREATE TABLE audit(id INTEGER PRIMARY KEY AUTOINCREMENT, actor TEXT NOT NULL, action TEXT NOT NULL, target TEXT NOT NULL, detail TEXT, at INTEGER NOT NULL);
CREATE TRIGGER audit_no_update BEFORE UPDATE ON audit BEGIN SELECT RAISE(ABORT,'auditoria imutavel'); END;
CREATE TRIGGER audit_no_delete BEFORE DELETE ON audit BEGIN SELECT RAISE(ABORT,'auditoria imutavel'); END;
INSERT INTO settings VALUES('signup','open');
