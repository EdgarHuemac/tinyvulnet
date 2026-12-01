// SQLite setup (WAL mode) + idempotent schema migration.
const Database = require('better-sqlite3');
const path = require('path');
const db = new Database(process.env.DB_PATH || path.join(__dirname, 'tvp.db'));
db.pragma('journal_mode = WAL');
db.pragma('foreign_keys = ON');
db.exec(`
CREATE TABLE IF NOT EXISTS users (
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL, email TEXT NOT NULL UNIQUE,
  password_hash TEXT NOT NULL, role TEXT NOT NULL CHECK(role IN ('admin','manager','regular')),
  manager_id INTEGER REFERENCES users(id), role_text TEXT,
  daily_limit_enabled INTEGER DEFAULT 0, daily_limit INTEGER,
  api_key TEXT UNIQUE, disabled INTEGER DEFAULT 0, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS assets (
  id INTEGER PRIMARY KEY AUTOINCREMENT, name TEXT NOT NULL UNIQUE COLLATE NOCASE, type TEXT NOT NULL, description TEXT,
  version TEXT, criticality TEXT NOT NULL DEFAULT 'medium', owner_team TEXT, tech_scope TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS vulns (
  id INTEGER PRIMARY KEY AUTOINCREMENT, custom_ref TEXT, title TEXT NOT NULL, description TEXT,
  mitigation TEXT, evidence TEXT,
  status TEXT NOT NULL DEFAULT 'discovered' CHECK(status IN ('discovered','triaged','false_positive','in_progress','fixed')),
  risk TEXT CHECK(risk IN ('info','low','medium','high','critical')),
  days_to_fix INTEGER, due_date TEXT, fp_reason TEXT, fix_reason TEXT,
  user_id INTEGER NOT NULL REFERENCES users(id),
  created_at TEXT DEFAULT CURRENT_TIMESTAMP, updated_at TEXT DEFAULT CURRENT_TIMESTAMP);
CREATE TABLE IF NOT EXISTS evidence_files (
  id INTEGER PRIMARY KEY AUTOINCREMENT, vuln_id INTEGER NOT NULL REFERENCES vulns(id), path TEXT NOT NULL);
CREATE TABLE IF NOT EXISTS logs (
  id INTEGER PRIMARY KEY AUTOINCREMENT, vuln_id INTEGER NOT NULL REFERENCES vulns(id),
  user_id INTEGER REFERENCES users(id), type TEXT NOT NULL, message TEXT, created_at TEXT DEFAULT CURRENT_TIMESTAMP);
`);
// Lightweight migration: add columns introduced after v1.
const has = (t, c) => db.prepare(`PRAGMA table_info(${t})`).all().some(x => x.name === c);
if (!has('users', 'tutorial_seen')) db.exec('ALTER TABLE users ADD COLUMN tutorial_seen INTEGER DEFAULT 0');
if (!has('vulns', 'asset_id')) db.exec('ALTER TABLE vulns ADD COLUMN asset_id INTEGER REFERENCES assets(id)');
if (!has('evidence_files', 'kind')) db.exec("ALTER TABLE evidence_files ADD COLUMN kind TEXT DEFAULT 'evidence'"); // 'evidence' | 'fix'
module.exports = db;
