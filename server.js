// Tiny Vulnerability Platform - Express API + static frontend.
const express = require('express'), cookieParser = require('cookie-parser'), jwt = require('jsonwebtoken');
const bcrypt = require('bcryptjs'), multer = require('multer'), crypto = require('crypto'), path = require('path'), fs = require('fs');
const db = require('./db');

const SECRET = process.env.JWT_SECRET || (() => { // persist a generated secret so sessions survive restarts
  const f = path.join(__dirname, '.jwt_secret');
  if (!fs.existsSync(f)) fs.writeFileSync(f, crypto.randomBytes(32).toString('hex'), { mode: 0o600 });
  return fs.readFileSync(f, 'utf8');
})();
const UPLOADS = path.join(__dirname, 'uploads'); fs.mkdirSync(UPLOADS, { recursive: true });
// Keep a real extension so browsers display images inline instead of downloading them.
const EXT = { 'image/png': '.png', 'image/jpeg': '.jpg', 'image/gif': '.gif', 'image/webp': '.webp' };
const upload = multer({ storage: multer.diskStorage({ destination: UPLOADS, filename: (_, f, cb) => cb(null, crypto.randomUUID() + EXT[f.mimetype]) }),
  limits: { fileSize: 10e6, files: 10 }, fileFilter: (_, f, cb) => cb(null, !!EXT[f.mimetype]) });
const ASSET_TYPES = ['web_app', 'api', 'mobile_app', 'desktop_app', 'cloud_instance', 'network_segment', 'physical_appliance', 'database', 'container', 'iot_device', 'other'];
const CRIT = ['low', 'medium', 'high', 'critical'];
const DEFAULT_DAYS = { critical: 1, high: 15, medium: 30, low: 180, info: 180 };
const RISKS = Object.keys(DEFAULT_DAYS);

const app = express();
app.use(express.json(), cookieParser());
const vid = n => 'VULN-' + n.toString(16).toUpperCase().padStart(6, '0');
const wrap = fn => (req, res) => { try { fn(req, res); } catch (e) { console.error(e); res.status(e.status || 500).json({ error: e.status ? e.message : 'Server error' }); } };
const fail = (status, message) => { throw Object.assign(new Error(message), { status }); };

// ---------- Auth ----------
function auth(req, res, next) {
  let user;
  try {
    const key = req.get('x-api-key'), tok = req.cookies.token;
    if (key) user = db.prepare('SELECT * FROM users WHERE api_key=?').get(key);
    else if (tok) user = db.prepare('SELECT * FROM users WHERE id=?').get(jwt.verify(tok, SECRET).id);
  } catch {}
  if (!user || user.disabled) return res.status(401).json({ error: 'Unauthorized' });
  req.user = user; next();
}
const need = (...roles) => (req, res, next) => roles.includes(req.user.role) ? next() : res.status(403).json({ error: 'Forbidden' });
const pub = u => ({ id: u.id, name: u.name, email: u.email, role: u.role, manager_id: u.manager_id, role_text: u.role_text,
  daily_limit_enabled: !!u.daily_limit_enabled, daily_limit: u.daily_limit, disabled: !!u.disabled, tutorial_seen: !!u.tutorial_seen });
const setCookie = (res, u) => res.cookie('token', jwt.sign({ id: u.id }, SECRET, { expiresIn: '8h' }), { httpOnly: true, sameSite: 'strict' });
const newKey = () => 'tvp_' + crypto.randomBytes(24).toString('hex');

app.get('/api/setup/status', wrap((_, res) => res.json({ needsSetup: db.prepare('SELECT COUNT(*) c FROM users').get().c === 0 })));
app.post('/api/setup', wrap((req, res) => {
  if (db.prepare('SELECT COUNT(*) c FROM users').get().c) fail(403, 'Already initialised');
  const { name, email, password } = req.body;
  if (!name || !email || !password || password.length < 8) fail(400, 'Name, email and a password of 8+ characters are required');
  const r = db.prepare("INSERT INTO users(name,email,password_hash,role) VALUES(?,?,?,'admin')").run(name, email.toLowerCase(), bcrypt.hashSync(password, 10));
  const u = db.prepare('SELECT * FROM users WHERE id=?').get(r.lastInsertRowid);
  setCookie(res, u); res.json(pub(u));
}));
app.post('/api/login', wrap((req, res) => {
  const u = db.prepare('SELECT * FROM users WHERE email=?').get(String(req.body.email || '').toLowerCase());
  if (!u || u.disabled || !bcrypt.compareSync(req.body.password || '', u.password_hash)) fail(401, 'Invalid credentials');
  setCookie(res, u); res.json(pub(u));
}));
app.post('/api/logout', (_, res) => res.clearCookie('token').json({ ok: true }));
app.get('/api/me', auth, (req, res) => res.json(pub(req.user)));
app.post('/api/me/password', auth, wrap((req, res) => {
  const { current, password } = req.body;
  if (!bcrypt.compareSync(current || '', req.user.password_hash)) fail(400, 'Current password is wrong');
  if (!password || password.length < 8) fail(400, 'New password must be 8+ characters');
  db.prepare('UPDATE users SET password_hash=? WHERE id=?').run(bcrypt.hashSync(password, 10), req.user.id); res.json({ ok: true });
}));

app.post('/api/me/tutorial', auth, wrap((req, res) => { db.prepare('UPDATE users SET tutorial_seen=1 WHERE id=?').run(req.user.id); res.json({ ok: true }); }));

// ---------- Users (admin) ----------
app.get('/api/users', auth, need('admin'), wrap((_, res) =>
  res.json(db.prepare('SELECT * FROM users ORDER BY id').all().map(u => ({ ...pub(u), api_key: u.api_key })))));
app.post('/api/users', auth, need('admin'), wrap((req, res) => {
  const b = req.body;
  if (!b.name || !b.email || !b.password || b.password.length < 8) fail(400, 'Name, email and a password of 8+ characters are required');
  if (!['manager', 'regular'].includes(b.role)) fail(400, 'Role must be manager or regular');
  if (b.role === 'regular' && !db.prepare("SELECT 1 FROM users WHERE id=? AND role='manager'").get(b.manager_id)) fail(400, 'A regular user needs an assigned manager');
  try {
    db.prepare(`INSERT INTO users(name,email,password_hash,role,manager_id,role_text,daily_limit_enabled,daily_limit,api_key) VALUES(?,?,?,?,?,?,?,?,?)`)
      .run(b.name, b.email.toLowerCase(), bcrypt.hashSync(b.password, 10), b.role, b.role === 'regular' ? b.manager_id : null,
        b.role_text || null, b.daily_limit_enabled ? 1 : 0, b.daily_limit || null, newKey());
  } catch (e) { fail(400, 'Email already in use'); }
  res.json({ ok: true });
}));
app.put('/api/users/:id', auth, need('admin'), wrap((req, res) => {
  const u = db.prepare('SELECT * FROM users WHERE id=?').get(req.params.id); if (!u) fail(404, 'Not found');
  const b = { ...u, ...req.body };
  if (u.role === 'admin' && req.body.disabled) fail(400, 'Admin accounts cannot be disabled');
  const hash = req.body.password ? bcrypt.hashSync(req.body.password, 10) : u.password_hash;
  db.prepare(`UPDATE users SET name=?,email=?,password_hash=?,manager_id=?,role_text=?,daily_limit_enabled=?,daily_limit=?,disabled=? WHERE id=?`)
    .run(b.name, String(b.email).toLowerCase(), hash, b.manager_id, b.role_text, b.daily_limit_enabled ? 1 : 0, b.daily_limit, b.disabled ? 1 : 0, u.id);
  res.json({ ok: true });
}));

// ---------- Vulnerabilities ----------
// Role scoping: admin sees all, manager sees assigned regulars, regular sees own.
function scope(u) {
  if (u.role === 'admin') return { sql: '1=1', args: [] };
  if (u.role === 'manager') return { sql: 'v.user_id IN (SELECT id FROM users WHERE manager_id=?)', args: [u.id] };
  return { sql: 'v.user_id=?', args: [u.id] };
}
const overdue = v => v.status === 'in_progress' && v.due_date && new Date() > new Date(v.due_date);
const shape = v => ({ ...v, vid: vid(v.id), overdue: !!overdue(v) });
const Q = 'SELECT v.*, u.name AS user_name, a.name AS asset_name, a.type AS asset_type FROM vulns v JOIN users u ON u.id=v.user_id LEFT JOIN assets a ON a.id=v.asset_id';
const log = (vulnId, userId, type, message) => db.prepare('INSERT INTO logs(vuln_id,user_id,type,message) VALUES(?,?,?,?)').run(vulnId, userId, type, message);
function load(req) {
  const s = scope(req.user), v = db.prepare(`${Q} WHERE v.id=? AND ${s.sql}`).get(req.params.id, ...s.args);
  if (!v) fail(404, 'Not found'); return v;
}

app.get('/api/vulns', auth, wrap((req, res) => {
  const s = scope(req.user);
  res.json(db.prepare(`${Q} WHERE ${s.sql} ORDER BY v.id DESC`).all(...s.args).map(shape));
}));
app.get('/api/vulns/:id', auth, wrap((req, res) => {
  const v = load(req);
  res.json({ ...shape(v), files: db.prepare('SELECT id,path,kind FROM evidence_files WHERE vuln_id=?').all(v.id),
    logs: db.prepare('SELECT l.*, u.name user_name FROM logs l LEFT JOIN users u ON u.id=l.user_id WHERE vuln_id=? ORDER BY l.id').all(v.id) });
}));
const saveFiles = (req, vulnId, kind) => (req.files || []).forEach(f => db.prepare('INSERT INTO evidence_files(vuln_id,path,kind) VALUES(?,?,?)').run(vulnId, path.basename(f.path), kind));
const checkAsset = id => { if (!db.prepare('SELECT 1 FROM assets WHERE id=?').get(id)) fail(400, 'Select an asset from the catalog'); };
app.post('/api/vulns', auth, need('regular'), upload.array('images', 10), wrap((req, res) => {
  const b = req.body; if (!b.title) fail(400, 'Title is required');
  checkAsset(b.asset_id);
  const u = req.user;
  if (u.daily_limit_enabled) {
    const n = db.prepare("SELECT COUNT(*) c FROM vulns WHERE user_id=? AND date(created_at)=date('now')").get(u.id).c;
    if (n >= (u.daily_limit || 0)) fail(429, 'Daily submission limit reached');
  }
  const r = db.prepare('INSERT INTO vulns(custom_ref,title,description,mitigation,evidence,asset_id,user_id) VALUES(?,?,?,?,?,?,?)')
    .run(b.custom_ref || null, b.title, b.description, b.mitigation, b.evidence, b.asset_id, u.id);
  saveFiles(req, r.lastInsertRowid, 'evidence');
  log(r.lastInsertRowid, u.id, 'status', 'Discovered: vulnerability submitted');
  res.json({ id: r.lastInsertRowid });
}));
app.put('/api/vulns/:id', auth, need('regular'), upload.array('images', 10), wrap((req, res) => { // edits (incl. images) only while Discovered
  const v = load(req), b = req.body;
  if (v.user_id !== req.user.id) fail(403, 'Only the submitter can edit');
  if (v.status !== 'discovered') fail(409, 'Locked: edits are only allowed before triage');
  if (b.asset_id) checkAsset(b.asset_id);
  db.prepare("UPDATE vulns SET custom_ref=?,title=?,description=?,mitigation=?,evidence=?,asset_id=?,updated_at=CURRENT_TIMESTAMP WHERE id=?")
    .run(b.custom_ref, b.title || v.title, b.description, b.mitigation, b.evidence, b.asset_id || v.asset_id, v.id);
  String(b.remove_files || '').split(',').map(Number).filter(Boolean).forEach(fid => {
    const f = db.prepare("SELECT * FROM evidence_files WHERE id=? AND vuln_id=? AND kind='evidence'").get(fid, v.id);
    if (f) { fs.rmSync(path.join(UPLOADS, f.path), { force: true }); db.prepare('DELETE FROM evidence_files WHERE id=?').run(fid); }
  });
  saveFiles(req, v.id, 'evidence');
  log(v.id, req.user.id, 'edit', 'Edited vulnerability details'); res.json({ ok: true });
}));
app.post('/api/vulns/:id/comments', auth, wrap((req, res) => {
  const v = load(req);
  if (v.status === 'fixed') fail(409, 'Locked: fixed vulnerabilities cannot be commented on');
  if (!req.body.message) fail(400, 'Comment is empty');
  log(v.id, req.user.id, 'comment', req.body.message); res.json({ ok: true });
}));
// Strict state machine: discovered -> triaged | false_positive; triaged -> in_progress -> fixed
app.post('/api/vulns/:id/transition', auth, need('manager', 'admin'), upload.array('images', 10), wrap((req, res) => {
  const v = load(req), { to, risk, reason, days } = req.body, set = (sql, ...a) => db.prepare(`UPDATE vulns SET ${sql},updated_at=CURRENT_TIMESTAMP WHERE id=?`).run(...a, v.id);
  const ok = { discovered: ['triaged', 'false_positive'], triaged: ['in_progress'], in_progress: ['fixed'] }[v.status] || [];
  if (!ok.includes(to)) fail(409, `Invalid transition: ${v.status} -> ${to}`);
  let msg;
  if (to === 'triaged') {
    if (!RISKS.includes(risk)) fail(400, 'Valid risk required');
    set("status='triaged',risk=?", risk); msg = `Triaged as ${risk}`;
  } else if (to === 'false_positive') {
    if (!reason?.trim()) fail(400, 'Justification is required');
    set("status='false_positive',fp_reason=?", reason); msg = `Marked false positive: ${reason}`;
  } else if (to === 'in_progress') {
    const d = Number.isInteger(+days) && +days > 0 ? +days : DEFAULT_DAYS[v.risk];
    set("status='in_progress',days_to_fix=?,due_date=?", d, new Date(Date.now() + d * 864e5).toISOString()); msg = `In progress: ${d} days to fix`;
  } else {
    if (!reason?.trim()) fail(400, 'Re-test justification is required');
    set("status='fixed',fix_reason=?", reason); saveFiles(req, v.id, 'fix'); msg = `Fixed: ${reason}`;
  }
  log(v.id, req.user.id, 'status', msg); res.json({ ok: true });
}));

app.get('/api/stats', auth, wrap((req, res) => {
  const vs = db.prepare(`${Q} WHERE ${scope(req.user).sql}`).all(...scope(req.user).args).map(shape);
  const count = (arr, key, keys) => Object.fromEntries(keys.map(k => [k, arr.filter(v => v[key] === k).length]));
  const real = vs.filter(v => v.status !== 'false_positive'), open = real.filter(v => v.status !== 'fixed');
  const timeline = {}; vs.forEach(v => { const d = v.created_at.slice(0, 10); timeline[d] = (timeline[d] || 0) + 1; });
  res.json({
    riskTotal: count(real, 'risk', RISKS), riskOpen: count(open, 'risk', RISKS),
    status: count(vs, 'status', ['discovered', 'triaged', 'false_positive', 'in_progress', 'fixed']), timeline,
    realVsFp: { real: real.length, false_positive: vs.length - real.length },
    fixedVsOpen: { fixed: real.length - open.length, not_fixed: open.length }, overdue: vs.filter(v => v.overdue).length });
}));

// ---------- Assets (catalog of anything that can have vulnerabilities) ----------
const aid = n => 'ASSET-' + String(n).padStart(4, '0');
app.get('/api/assets/search', auth, wrap((req, res) => // used by the asset picker when submitting a vulnerability
  res.json(db.prepare('SELECT id,name,type FROM assets WHERE name LIKE ? ORDER BY name LIMIT 20').all(`%${req.query.q || ''}%`))));
app.get('/api/assets', auth, need('admin'), wrap((req, res) => {
  const size = 10, page = Math.max(+req.query.page || 1, 1), q = `%${req.query.q || ''}%`;
  const total = db.prepare('SELECT COUNT(*) c FROM assets WHERE name LIKE ? OR type LIKE ?').get(q, q).c;
  const items = db.prepare(`SELECT a.*, (SELECT COUNT(*) FROM vulns v WHERE v.asset_id=a.id) AS vuln_count FROM assets a
    WHERE name LIKE ? OR type LIKE ? ORDER BY a.id DESC LIMIT ? OFFSET ?`).all(q, q, size, (page - 1) * size);
  res.json({ total, page, size, items: items.map(a => ({ ...a, aid: aid(a.id) })) });
}));
app.post('/api/assets', auth, need('admin'), wrap((req, res) => {
  const b = req.body;
  if (!b.name?.trim()) fail(400, 'Name is required');
  if (!ASSET_TYPES.includes(b.type)) fail(400, 'Invalid asset type');
  if (!CRIT.includes(b.criticality)) fail(400, 'Invalid business criticality');
  try { db.prepare('INSERT INTO assets(name,type,description,version,criticality,owner_team,tech_scope) VALUES(?,?,?,?,?,?,?)')
    .run(b.name.trim(), b.type, b.description, b.version, b.criticality, b.owner_team, b.tech_scope); } catch { fail(400, 'An asset with that name already exists'); }
  res.json({ ok: true });
}));
app.get('/api/assets/:id', auth, need('admin'), wrap((req, res) => {
  const a = db.prepare('SELECT * FROM assets WHERE id=?').get(req.params.id); if (!a) fail(404, 'Not found');
  const vs = db.prepare('SELECT * FROM vulns WHERE asset_id=?').all(a.id), real = vs.filter(v => v.status !== 'false_positive'), open = real.filter(v => v.status !== 'fixed');
  const timeline = {}; vs.forEach(v => { const d = v.created_at.slice(0, 10); timeline[d] = (timeline[d] || 0) + 1; });
  res.json({ ...a, aid: aid(a.id), vuln_count: vs.length, timeline,
    riskOpen: Object.fromEntries(RISKS.map(r => [r, open.filter(v => v.risk === r).length])),
    fixedVsOpen: { fixed: real.length - open.length, not_fixed: open.length } });
}));

// Activity feed (chat-style log). Same role scoping as vulnerabilities; paginated by log id, newest page first.
app.get('/api/activity', auth, wrap((req, res) => {
  const sc = scope(req.user), before = +req.query.before || 1e12, limit = 15;
  const rows = db.prepare(`SELECT l.id,l.vuln_id,l.type,l.message,l.created_at,u.name user_name,v.title FROM logs l
    JOIN vulns v ON v.id=l.vuln_id LEFT JOIN users u ON u.id=l.user_id WHERE ${sc.sql} AND l.id<? ORDER BY l.id DESC LIMIT ?`).all(...sc.args, before, limit + 1);
  res.json({ more: rows.length > limit, items: rows.slice(0, limit).reverse().map(r => ({ ...r, vid: vid(r.vuln_id) })) });
}));

app.use('/uploads', auth, express.static(UPLOADS, { setHeaders: (res, p) => { // always render inline, never download
  res.set('Content-Disposition', 'inline'); if (!path.extname(p)) res.type('image/png'); } }));
app.use(express.static(path.join(__dirname, 'public')));
const PORT = process.env.PORT || 3000;
app.listen(PORT, () => console.log(`Tiny Vulnerability Platform on http://localhost:${PORT}`));
