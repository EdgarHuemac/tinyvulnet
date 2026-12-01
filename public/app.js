// Tiny Vulnerability Platform frontend (vanilla JS, no build step).
const $app = document.getElementById('app');
const S = { me: null, tab: 'dashboard', charts: [] };
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const lbl = s => s ? s.replace('_', ' ').replace(/^./, c => c.toUpperCase()) : '-';
async function api(url, method = 'GET', body) {
  const opt = { method, headers: {} };
  if (body instanceof FormData) opt.body = body;
  else if (body) { opt.headers['Content-Type'] = 'application/json'; opt.body = JSON.stringify(body); }
  const r = await fetch('/api' + url, opt), d = await r.json().catch(() => ({}));
  if (!r.ok) throw new Error(d.error || 'Request failed');
  return d;
}
// Inline SVG icons (Lucide set, same family Basecoat uses), tinted by currentColor.
const IC = { dash: '<rect width="7" height="9" x="3" y="3" rx="1"/><rect width="7" height="5" x="14" y="3" rx="1"/><rect width="7" height="9" x="14" y="12" rx="1"/><rect width="7" height="5" x="3" y="16" rx="1"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  userplus: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/>',
  shield: '<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/><path d="M12 8v4M12 16h.01"/>',
  plus: '<path d="M5 12h14M12 5v14"/>', search: '<circle cx="11" cy="11" r="8"/><path d="m21 21-4.3-4.3"/>',
  copy: '<rect width="14" height="14" x="8" y="8" rx="2"/><path d="M4 16c-1.1 0-2-.9-2-2V4c0-1.1.9-2 2-2h10c1.1 0 2 .9 2 2"/>',
  logout: '<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4M16 17l5-5-5-5M21 12H9"/>',
  lock: '<rect width="18" height="11" x="3" y="11" rx="2"/><path d="M7 11V7a5 5 0 0 1 10 0v4"/>',
  edit: '<path d="M12 20h9"/><path d="M16.4 3.6a2.1 2.1 0 0 1 3 3L7.4 18.6l-4 1 1-4z"/>', ban: '<circle cx="12" cy="12" r="10"/><path d="m4.9 4.9 14.2 14.2"/>',
  check: '<path d="M20 6 9 17l-5-5"/>', alert: '<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3zM12 9v4M12 17h.01"/>',
  back: '<path d="m12 19-7-7 7-7M19 12H5"/>', send: '<path d="m22 2-7 20-4-9-9-4zM22 2 11 13"/>', x: '<path d="M18 6 6 18M6 6l12 12"/>',
  image: '<rect width="18" height="18" x="3" y="3" rx="2"/><circle cx="9" cy="9" r="2"/><path d="m21 15-3.1-3.1a2 2 0 0 0-2.8 0L6 21"/>' };
Object.assign(IC, { sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2m-7.66-17.66 1.41 1.41m12.5 12.5 1.41 1.41M2 12h2m16 0h2M4.93 19.07l1.41-1.41m12.5-12.5 1.41-1.41"/>',
  moon: '<path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/>', left: '<path d="m15 18-6-6 6-6"/>', right: '<path d="m9 18 6-6-6-6"/>',
  globe: '<circle cx="12" cy="12" r="10"/><path d="M12 2a14.5 14.5 0 0 0 0 20 14.5 14.5 0 0 0 0-20M2 12h20"/>', plug: '<path d="M12 22v-5M9 8V2M15 8V2M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8z"/>',
  phone: '<rect width="14" height="20" x="5" y="2" rx="2"/><path d="M12 18h.01"/>', monitor: '<rect width="20" height="14" x="2" y="3" rx="2"/><path d="M8 21h8M12 17v4"/>',
  cloud: '<path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>', network: '<rect x="16" y="16" width="6" height="6" rx="1"/><rect x="2" y="16" width="6" height="6" rx="1"/><rect x="9" y="2" width="6" height="6" rx="1"/><path d="M5 16v-3a1 1 0 0 1 1-1h12a1 1 0 0 1 1 1v3M12 12V8"/>',
  hdd: '<path d="M22 12H2M5.45 5.11 2 12v6a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-6l-3.45-6.89A2 2 0 0 0 16.76 4H7.24a2 2 0 0 0-1.79 1.11zM6 16h.01M10 16h.01"/>',
  db: '<ellipse cx="12" cy="5" rx="9" ry="3"/><path d="M3 5v14a9 3 0 0 0 18 0V5M3 12a9 3 0 0 0 18 0"/>', box: '<path d="M21 8a2 2 0 0 0-1-1.73l-7-4a2 2 0 0 0-2 0l-7 4A2 2 0 0 0 3 8v8a2 2 0 0 0 1 1.73l7 4a2 2 0 0 0 2 0l7-4A2 2 0 0 0 21 16zM3.3 7 12 12l8.7-5M12 22V12"/>',
  cpu: '<rect width="16" height="16" x="4" y="4" rx="2"/><rect width="6" height="6" x="9" y="9"/><path d="M15 2v2M15 20v2M2 15h2M2 9h2M20 15h2M20 9h2M9 2v2M9 20v2"/>',
  server: '<rect width="20" height="8" x="2" y="2" rx="2"/><rect width="20" height="8" x="2" y="14" rx="2"/><path d="M6 6h.01M6 18h.01"/>', help: '<circle cx="12" cy="12" r="10"/><path d="M9.1 9a3 3 0 0 1 5.8 1c0 2-3 3-3 3M12 17h.01"/>',
  msg: '<path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z"/>', flag: '<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1zM4 22v-7"/>',
  clock: '<circle cx="12" cy="12" r="10"/><path d="M12 6v6l4 2"/>', activity: '<path d="M22 12h-4l-3 9L9 3l-3 9H2"/>',
  book: '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>', chevup: '<path d="m18 15-6-6-6 6"/>', key: '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6M15.5 7.5l3 3L22 7l-3-3"/>' });
const ic = n => `<svg class="ic" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${IC[n]}</svg>`;
const ts = t => new Date(t.replace(' ', 'T') + 'Z'); // SQLite timestamps are UTC
const rb = r => r ? `<span class="rb rb-${r}">${lbl(r)}</span>` : '<span class="muted">-</span>'; // risk badge
const sb = st => `<span class="sb sb-${st}"><i></i>${lbl(st)}</span>`; // status badge
const isDark = () => document.documentElement.classList.contains('dark');
const setTheme = d => { document.documentElement.classList.toggle('dark', d); try { localStorage.setItem('tvp-theme', d ? 'dark' : 'light'); } catch {} };
try { setTheme(localStorage.getItem('tvp-theme') !== 'light'); } catch {}
const cv = n => getComputedStyle(document.documentElement).getPropertyValue(n).trim(); // read a CSS variable (for charts)
const chart = C => (id, type, labels, data, extra = {}) => S.charts.push(new Chart(id, { type,
  data: { labels, datasets: [{ data, backgroundColor: C, borderColor: cv('--bg'), borderWidth: type === 'pie' ? 2 : 1, ...extra }] },
  options: { plugins: { legend: { display: type === 'pie', labels: { color: cv('--fg2') } } },
    scales: type === 'line' || type === 'bar' ? { x: { ticks: { color: cv('--muted') }, grid: { color: cv('--bd') } }, y: { ticks: { color: cv('--muted'), precision: 0 }, grid: { color: cv('--bd') }, beginAtZero: true } }
      : type === 'radar' ? { r: { ticks: { display: false }, grid: { color: cv('--bd') }, angleLines: { color: cv('--bd') }, pointLabels: { color: cv('--fg2') } } } : {} } }));
const form = f => Object.fromEntries(new FormData(f));
const guard = (el, fn) => async e => { e.preventDefault(); try { await fn(e); } catch (x) { el.querySelector('.err').textContent = x.message; } };

// ---------- Boot ----------
async function boot() {
  const { needsSetup } = await api('/setup/status');
  if (needsSetup) return authScreen('Create the admin account', 'Create admin', '/setup', true);
  try { S.me = await api('/me'); render(); } catch { authScreen('Sign in', 'Sign in', '/login', false); }
}
function authScreen(title, btn, url, setup) {
  $app.innerHTML = `<form class="center stack" id="f"><h2>Tiny Vulnerability Platform</h2><p class="muted">${title}</p>
    ${setup ? '<input class="input" name="name" placeholder="Name" required>' : ''}
    <input class="input" type="email" name="email" placeholder="Email" required>
    <input class="input" type="password" name="password" placeholder="Password" minlength="8" required>
    <button class="btn">${btn}</button><div class="err"></div></form>`;
  const f = document.getElementById('f');
  f.onsubmit = guard(f, async () => { S.me = await api(url, 'POST', form(f)); render(); });
}
function render() {
  const tabs = [['dashboard', 'Dashboard'], ...(S.me.role === 'admin' ? [['accounts', 'Accounts'], ['assets', 'Assets']] : []), ['vulns', 'Vulnerabilities'], ['help', 'Help']];
  $app.innerHTML = `<header class="top"><b class="brand">${ic('shield')}Tiny Vulnerability Platform</b><nav>${tabs.map(([k, n]) =>
    `<button class="${S.tab === k ? 'on' : ''}" data-t="${k}">${ic({ dashboard: 'dash', accounts: 'users', vulns: 'shield', help: 'help', assets: 'server' }[k])}${n}</button>`).join('')}</nav>
    <button class="btn-outline" id="th" title="Toggle light/dark theme">${ic(isDark() ? 'sun' : 'moon')}</button><button class="btn-outline" id="pw">${ic('lock')}Password</button><button class="btn-outline" id="out">${ic('logout')}Sign out (${esc(S.me.name)})</button></header><main class="wrap" id="main"></main>`;
  $app.querySelectorAll('[data-t]').forEach(b => b.onclick = () => { S.tab = b.dataset.t; render(); });
  document.getElementById('th').onclick = () => { setTheme(!isDark()); render(); };
  document.getElementById('out').onclick = async () => { await api('/logout', 'POST'); location.reload(); };
  document.getElementById('pw').onclick = () => {
    const current = prompt('Current password'), password = current && prompt('New password (8+ characters)');
    if (password) api('/me/password', 'POST', { current, password }).then(() => alert('Password updated'), e => alert(e.message));
  };
  const o = S.open; S.open = null;
  if (o) detail(o); else ({ dashboard, accounts, vulns, help, assets }[S.tab])();
  if (!S.me.tutorial_seen && !S.tutorialShown) { S.tutorialShown = true; tutorial(); }
}
const main = () => document.getElementById('main');

// ---------- Dashboard ----------
const trunc = (s, n = 70) => s && s.length > n ? s.slice(0, n - 1) + '…' : s;
const when = t => ts(t).toLocaleString([], { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
async function dashboard() {
  const d = await api('/stats'), C = ['#ef4444', '#f97316', '#eab308', '#3b82f6', '#a3a3a3'];
  S.charts.forEach(c => c.destroy()); S.charts = [];
  const card = (id, t) => `<div class="panel"><h3>${t}</h3><canvas id="${id}"></canvas></div>`;
  main().innerHTML = `${d.overdue ? `<div class="alert-overdue">${ic('alert')}${d.overdue} overdue vulnerabilit${d.overdue > 1 ? 'ies' : 'y'}: fix deadline passed</div>` : ''}
    <div class="dash"><div class="grid charts">${card('c1', 'Risk: all real vulnerabilities')}${card('c2', 'Risk: not yet fixed')}${card('c3', 'Status')}
    ${card('c4', 'Submitted over time')}${card('c5', 'Real vs false positive')}${card('c6', 'Fixed vs not fixed')}</div>
    <aside class="panel feed"><h3 class="ttl">${ic('activity')}Latest activity</h3><div id="feed" class="feedbox"></div></aside></div>`;
  const mk = chart(C);
  const risks = Object.keys(d.riskTotal).map(lbl);
  mk('c1', 'pie', risks, Object.values(d.riskTotal)); mk('c2', 'pie', risks, Object.values(d.riskOpen));
  mk('c3', 'radar', Object.keys(d.status).map(lbl), Object.values(d.status), { backgroundColor: cv('--ring'), borderColor: cv('--fg') });
  const days = Object.keys(d.timeline).sort();
  mk('c4', 'line', days, days.map(k => d.timeline[k]), { backgroundColor: cv('--fg'), borderColor: cv('--fg') });
  mk('c5', 'pie', ['Real', 'False positive'], Object.values(d.realVsFp), { backgroundColor: ['#a3a3a3', '#404040'] });
  mk('c6', 'pie', ['Fixed', 'Not fixed'], Object.values(d.fixedVsOpen), { backgroundColor: ['#d4d4d4', '#525252'] });
  feed();
}
// Chat-style activity log: oldest at top, newest at bottom; "Show more" prepends older pages.
async function feed() {
  const box = document.getElementById('feed'); let items = [], more = false;
  const bubble = i => `<div class="msg ${i.user_name === S.me.name ? 'me' : ''}"><div class="mh"><b>${esc(i.user_name || 'System')}</b><span>${when(i.created_at)}</span></div>
    <div class="mb">${esc(i.type === 'comment' ? 'commented: ' + trunc(i.message) : trunc(i.message, 110))}</div>
    <a class="mv" data-v="${i.vuln_id}">${i.vid} · ${esc(trunc(i.title, 26))}</a></div>`;
  const draw = (anchor) => {
    const cut = Date.now() - 864e5; let sep = false;
    const body = items.map(i => { let h = ''; if (!sep && ts(i.created_at) > cut) { sep = true; h = '<div class="today"><span>Last 24 hours</span></div>'; } return h + bubble(i); }).join('')
      + (items.length && !sep ? '<div class="today"><span>Last 24 hours: quiet</span></div>' : '');
    const prev = box.scrollHeight;
    box.innerHTML = (more ? `<button class="btn-sm-outline more" id="more">${ic('chevup')}Show more</button>` : '') + (body || '<p class="muted">No activity yet.</p>');
    box.scrollTop = anchor ? box.scrollHeight - prev : box.scrollHeight;
    const m = document.getElementById('more'); if (m) m.onclick = () => load(items[0].id);
    box.querySelectorAll('[data-v]').forEach(a => a.onclick = () => { S.tab = 'vulns'; S.open = a.dataset.v; render(); });
  };
  const load = async before => { const r = await api('/activity' + (before ? '?before=' + before : '')); items = r.items.concat(items); more = r.more; draw(!!before); };
  load();
}

// ---------- Accounts (admin) ----------
const fld = (label, html) => `<div class="field"><label class="label">${label}</label>${html}</div>`;
async function accounts() {
  const users = await api('/users'), mgrs = users.filter(u => u.role === 'manager' && !u.disabled);
  main().innerHTML = `<div class="split"><section><h2>Accounts</h2>
    <div class="search">${ic('search')}<input class="input" id="q" placeholder="Search accounts"></div>
    <div class="panel flush"><table><thead><tr><th>User</th><th>Role</th><th>API key</th><th></th></tr></thead>
    <tbody>${users.map(u => `<tr data-s="${esc((u.name + u.email + u.role).toLowerCase())}"><td><div class="userc"><b>${esc(u.name)}</b>${u.disabled ? ' <span class="rb rb-critical">Disabled</span>' : ''}<small>${esc(u.email)}</small></div></td>
      <td><div class="userc"><span style="text-transform:capitalize">${u.role}</span><small>${[users.find(m => m.id === u.manager_id)?.name, u.daily_limit_enabled ? u.daily_limit + '/day' : ''].filter(Boolean).map(esc).join(' · ')}</small></div></td>
      <td>${u.api_key ? `<button class="btn-sm-outline" data-k="${u.api_key}">${ic('copy')}Copy</button>` : '<span class="muted">-</span>'}</td>
      <td><div class="acts">${u.role === 'admin' ? '' : `<button class="btn-sm-outline" data-e="${u.id}" title="Edit">${ic('edit')}</button><button class="btn-sm-outline" data-d="${u.id}" title="${u.disabled ? 'Enable' : 'Disable'}">${ic(u.disabled ? 'check' : 'ban')}</button>`}</div></td></tr>`).join('')}</tbody></table></div></section>
    <aside class="panel formcard"><h3 class="ttl">${ic('userplus')}New account</h3><form class="stack" id="nu">
      ${fld('Name', '<input class="input" name="name" placeholder="Jane Doe" required>')}
      ${fld('Email', '<input class="input" type="email" name="email" placeholder="jane@example.com" required>')}
      ${fld('Password', '<input class="input" type="password" name="password" placeholder="At least 8 characters" minlength="8" required>')}
      ${fld('Account type', '<select class="select" name="role" id="rl"><option value="regular">Regular</option><option value="manager">Manager</option></select>')}
      <div id="rg" class="stack">
        ${fld('Assigned manager', `<select class="select" name="manager_id"><option value="">Choose a manager</option>${mgrs.map(m => `<option value="${m.id}">${esc(m.name)}</option>`).join('')}</select>`)}
        ${fld('Role (optional)', '<input class="input" name="role_text" placeholder="e.g. Pentester">')}
        <label class="row switch-row"><input type="checkbox" class="sw" name="daily_limit_enabled" id="dl"><span>Limit entries per day</span></label>
        <div id="dlv" hidden><input class="input" type="number" min="1" name="daily_limit" placeholder="Max entries per day"></div>
      </div><button class="btn">${ic('userplus')}Create account</button><div class="err"></div></form></aside></div>`;
  const $ = id => document.getElementById(id);
  $('rl').onchange = e => $('rg').hidden = e.target.value === 'manager';
  $('dl').onchange = e => $('dlv').hidden = !e.target.checked;
  $('q').oninput = e => main().querySelectorAll('tbody tr').forEach(r => r.hidden = !r.dataset.s.includes(e.target.value.toLowerCase()));
  main().querySelectorAll('[data-k]').forEach(b => b.onclick = () => { navigator.clipboard.writeText(b.dataset.k); b.innerHTML = ic('check') + 'Copied'; });
  main().querySelectorAll('[data-d]').forEach(b => b.onclick = async () => { const u = users.find(x => x.id == b.dataset.d); await api('/users/' + u.id, 'PUT', { disabled: !u.disabled }); accounts(); });
  main().querySelectorAll('[data-e]').forEach(b => b.onclick = async () => {
    const u = users.find(x => x.id == b.dataset.e), name = prompt('Name', u.name), email = name && prompt('Email', u.email), password = email && prompt('New password (blank keeps current)');
    if (email) { await api('/users/' + u.id, 'PUT', { name, email, ...(password ? { password } : {}) }).catch(e => alert(e.message)); accounts(); }
  });
  const f = $('nu');
  f.onsubmit = guard(f, async () => { const b = form(f); b.daily_limit_enabled = !!b.daily_limit_enabled; await api('/users', 'POST', b); accounts(); });
}

// ---------- Vulnerabilities ----------
async function vulns() {
  const list = await api('/vulns');
  main().innerHTML = `<div class="row"><h2 style="margin-right:auto">Vulnerabilities</h2>${S.me.role === 'regular' ? `<button class="btn" id="add">${ic('plus')}New vulnerability</button>` : ''}</div>
    <div class="search">${ic('search')}<input class="input" id="q" placeholder="Search vulnerabilities"></div>
    <div class="panel flush"><table><thead><tr><th>ID</th><th>Reference</th><th>Title</th><th>Asset</th><th>Status</th><th>Risk</th><th>Submitted</th><th>By</th></tr></thead>
    <tbody>${list.map(v => `<tr class="click" data-id="${v.id}" data-s="${esc((v.vid + v.custom_ref + v.title + v.user_name + (v.asset_name || '')).toLowerCase())}"><td>${v.vid}</td><td>${esc(v.custom_ref || '-')}</td>
      <td>${esc(v.title)}</td><td>${esc(v.asset_name || '-')}</td><td>${sb(v.status)}${v.overdue ? ' <span class="rb rb-critical">Overdue</span>' : ''}</td><td>${rb(v.risk)}</td>
      <td>${v.created_at.slice(0, 10)}</td><td>${esc(v.user_name)}</td></tr>`).join('') || '<tr><td colspan="8" class="muted">No vulnerabilities yet.</td></tr>'}</tbody></table></div>`;
  document.getElementById('q').oninput = e => main().querySelectorAll('tbody tr[data-s]').forEach(r => r.hidden = !r.dataset.s.includes(e.target.value.toLowerCase()));
  main().querySelectorAll('tr.click').forEach(r => r.onclick = () => detail(r.dataset.id));
  const add = document.getElementById('add'); if (add) add.onclick = () => edit();
}
// ---------- Reusable UI pieces ----------
const ATYPES = { web_app: ['Web application', 'globe'], api: ['API', 'plug'], mobile_app: ['Mobile app', 'phone'], desktop_app: ['Desktop app', 'monitor'],
  cloud_instance: ['Cloud instance', 'cloud'], network_segment: ['Network segment', 'network'], physical_appliance: ['Physical appliance', 'hdd'],
  database: ['Database', 'db'], container: ['Container / Kubernetes', 'box'], iot_device: ['IoT / embedded device', 'cpu'], other: ['Other', 'server'] };
const RISKC = ['#ef4444', '#f97316', '#eab308', '#3b82f6', '#a3a3a3'];
const gallery = fs => fs.map(f => `<a href="/uploads/${f.path}" target="_blank" rel="noopener"><img class="ev" src="/uploads/${f.path}"></a>`).join('');
const confirmBox = (title, text, ok = 'Confirm') => new Promise(res => {
  const el = document.createElement('div'); el.className = 'modal';
  el.innerHTML = `<div class="dlg sm"><h2>${esc(title)}</h2><p>${text}</p><div class="row end"><button class="btn-outline" id="no">Cancel</button><button class="btn" id="yes">${esc(ok)}</button></div></div>`;
  document.body.append(el); const done = v => { el.remove(); res(v); };
  el.querySelector('#no').onclick = () => done(false); el.querySelector('#yes').onclick = () => done(true); el.onclick = e => e.target === el && done(false);
});
// Textarea that accepts pasted images; `existing` are already-stored files that can be removed. bind(root) wires it after render.
function imgField(name, label, ph, text = '', existing = []) {
  const st = { files: [], removed: [] };
  st.html = fld(label, `<textarea class="textarea" name="${name}" id="${name}" rows="4" placeholder="${ph}">${esc(text)}</textarea><div class="thumbs" data-th="${name}"></div><p class="hint">${ic('image')}Paste images from your clipboard with Ctrl+V.</p>`);
  st.bind = root => {
    const ta = root.querySelector(`[name=${name}]`), th = root.querySelector(`[data-th=${name}]`);
    const draw = () => {
      th.innerHTML = existing.filter(e => !st.removed.includes(e.id)).map(e => `<figure><img src="/uploads/${e.path}"><button type="button" data-ex="${e.id}">${ic('x')}</button></figure>`).join('')
        + st.files.map((x, i) => `<figure class="new"><img src="${URL.createObjectURL(x)}"><button type="button" data-rm="${i}">${ic('x')}</button></figure>`).join('');
      th.querySelectorAll('[data-ex]').forEach(b => b.onclick = () => { st.removed.push(+b.dataset.ex); draw(); });
      th.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { st.files.splice(b.dataset.rm, 1); draw(); });
    };
    ta.addEventListener('paste', e => {
      const imgs = [...e.clipboardData.items].filter(i => i.type.startsWith('image/')).map(i => i.getAsFile()).filter(Boolean);
      if (!imgs.length) return;
      if (!e.clipboardData.getData('text/plain')) e.preventDefault(); // keep pasted text if the clipboard has both
      imgs.forEach(b => st.files.push(new File([b], `pasted-${Date.now()}-${st.files.length}.${b.type.split('/')[1] || 'png'}`, { type: b.type }))); draw();
    });
    draw();
  };
  return st;
}

function edit(v) {
  const ev = imgField('evidence', 'Evidence', 'Describe the evidence. Press Ctrl+V to paste screenshots here.', v?.evidence, (v?.files || []).filter(f => f.kind !== 'fix'));
  main().innerHTML = `<h2>${v ? 'Edit' : 'New'} vulnerability</h2><form class="stack wide" id="vf">
    ${fld('Asset', `<div class="combo"><input class="input" id="asq" autocomplete="off" placeholder="Search the asset catalog…" value="${esc(v?.asset_name)}"><input type="hidden" name="asset_id" value="${v?.asset_id || ''}"><div class="results" id="asr" hidden></div></div>`)}
    ${fld('Custom reference (optional)', `<input class="input" name="custom_ref" value="${esc(v?.custom_ref)}">`)}
    ${fld('Title', `<input class="input" name="title" required value="${esc(v?.title)}">`)}
    ${fld('Description', `<textarea class="textarea" name="description" rows="4">${esc(v?.description)}</textarea>`)}
    ${fld('Mitigation', `<textarea class="textarea" name="mitigation" rows="3">${esc(v?.mitigation)}</textarea>`)}
    ${ev.html}
    <div class="row"><button class="btn">${ic('check')}Save</button><button type="button" class="btn-outline" id="x">Cancel</button></div><div class="err"></div></form>`;
  const f = document.getElementById('vf'); ev.bind(f);
  const aq = document.getElementById('asq'), ar = document.getElementById('asr'); let tm;
  const find = async () => {
    const r = await api('/assets/search?q=' + encodeURIComponent(aq.value)); ar.hidden = false;
    ar.innerHTML = r.map(a => `<button type="button" data-a="${a.id}" data-n="${esc(a.name)}">${ic(ATYPES[a.type]?.[1] || 'server')}${esc(a.name)}<small>${ATYPES[a.type]?.[0] || ''}</small></button>`).join('') || '<p class="muted">No assets found. Ask an admin to add it.</p>';
    ar.querySelectorAll('[data-a]').forEach(b => b.onmousedown = () => { f.elements.asset_id.value = b.dataset.a; aq.value = b.dataset.n; ar.hidden = true; });
  };
  aq.oninput = () => { f.elements.asset_id.value = ''; clearTimeout(tm); tm = setTimeout(find, 200); }; aq.onfocus = find; aq.onblur = () => setTimeout(() => ar.hidden = true, 150);
  document.getElementById('x').onclick = () => v ? detail(v.id) : vulns();
  f.onsubmit = guard(f, async () => {
    if (!f.elements.asset_id.value) throw new Error('Pick an asset from the catalog');
    if (!v && !await confirmBox('Submit this vulnerability?', 'It goes to your manager for triage. After triage you can no longer edit it.', 'Submit')) return;
    const fd = new FormData(f); ev.files.forEach(x => fd.append('images', x)); if (v) fd.set('remove_files', ev.removed.join(','));
    await api(v ? '/vulns/' + v.id : '/vulns', v ? 'PUT' : 'POST', fd); v ? detail(v.id) : vulns();
  });
}

// ---------- Assets (admin) ----------
async function assets(page = 1, q = '') {
  const r = await api(`/assets?page=${page}&q=${encodeURIComponent(q)}`), pages = Math.max(1, Math.ceil(r.total / r.size));
  main().innerHTML = `<div class="split"><section><h2>Assets</h2><div class="search">${ic('search')}<input class="input" id="q" placeholder="Search by name or type, press Enter" value="${esc(q)}"></div>
    <div class="panel flush"><table><thead><tr><th></th><th>Asset</th><th>Type</th><th>Vulns</th><th>Created</th></tr></thead><tbody>${r.items.map(a =>
      `<tr class="click" data-id="${a.id}"><td class="aic">${ic(ATYPES[a.type]?.[1] || 'server')}</td><td><div class="userc"><b>${esc(a.name)}</b><small>${a.aid}</small></div></td>
      <td>${ATYPES[a.type]?.[0] || a.type}</td><td>${a.vuln_count}</td><td>${a.created_at.slice(0, 10)}</td></tr>`).join('') || '<tr><td colspan="5" class="muted">No assets yet. Create the first one.</td></tr>'}</tbody></table></div>
    <div class="pager"><span class="muted">${r.total} asset${r.total === 1 ? '' : 's'}</span><div class="row"><button class="btn-sm-outline" id="pv" ${page <= 1 ? 'disabled' : ''}>${ic('left')}</button>
    <span>Page ${page} of ${pages}</span><button class="btn-sm-outline" id="nx" ${page >= pages ? 'disabled' : ''}>${ic('right')}</button></div></div></section>
    <aside class="panel formcard"><h3 class="ttl">${ic('plus')}New asset</h3><form class="stack" id="na">
      ${fld('Name', '<input class="input" name="name" placeholder="Customer portal" required>')}
      ${fld('Type', `<select class="select" name="type">${Object.entries(ATYPES).map(([k, t]) => `<option value="${k}">${t[0]}</option>`).join('')}</select>`)}
      ${fld('Description', '<textarea class="textarea" name="description" rows="2"></textarea>')}
      ${fld('Version', '<input class="input" name="version" placeholder="e.g. 2.4.1">')}
      ${fld('Business criticality', '<select class="select" name="criticality"><option value="low">Low</option><option value="medium" selected>Medium</option><option value="high">High</option><option value="critical">Critical</option></select>')}
      ${fld('Owner team', '<input class="input" name="owner_team" placeholder="e.g. Platform">')}
      ${fld('Technical scope', '<textarea class="textarea" name="tech_scope" rows="3" placeholder="Hosts, URLs, IP ranges, stack…"></textarea>')}
      <button class="btn">${ic('plus')}Create asset</button><div class="err"></div></form></aside></div>`;
  const $ = id => document.getElementById(id);
  $('q').onkeydown = e => e.key === 'Enter' && assets(1, e.target.value);
  $('pv').onclick = () => assets(page - 1, q); $('nx').onclick = () => assets(page + 1, q);
  main().querySelectorAll('tr.click').forEach(t => t.onclick = () => assetDetail(t.dataset.id));
  const f = $('na'); f.onsubmit = guard(f, async () => { await api('/assets', 'POST', form(f)); assets(1, ''); });
}
async function assetDetail(id) {
  const a = await api('/assets/' + id), T = ATYPES[a.type] || ['Other', 'server'], kv = (k, v) => `<div class="kv"><span>${k}</span><b>${v || '-'}</b></div>`;
  S.charts.forEach(c => c.destroy()); S.charts = [];
  const card = (i, t) => `<div class="panel"><h3>${t}</h3><canvas id="${i}"></canvas></div>`;
  main().innerHTML = `<button class="btn-outline" id="back">${ic('back')}Back</button><br><br>
    <div class="vh"><div class="vid">${a.aid}</div><h2 class="row"><span class="big sm">${ic(T[1])}</span>${esc(a.name)}</h2><div class="row"><span class="sb">${T[0]}</span>${rb(a.criticality)}<span class="muted">${ic('clock')} Created ${a.created_at.slice(0, 10)}</span></div></div>
    <div class="vgrid"><div><section class="sec"><h3>Description</h3><pre>${esc(a.description) || '<span class="muted">No description</span>'}</pre></section>
      <section class="sec"><h3>Technical scope</h3><pre>${esc(a.tech_scope) || '<span class="muted">Not specified</span>'}</pre></section></div>
      <aside class="side"><div class="panel"><h3 class="ttl">Details</h3>${kv('ID', a.aid)}${kv('Name', esc(a.name))}${kv('Type', T[0])}${kv('Version', esc(a.version))}${kv('Business criticality', rb(a.criticality))}${kv('Owner team', esc(a.owner_team))}${kv('Vulnerabilities', a.vuln_count)}</div></aside></div>
    <div class="grid" style="margin-top:1rem">${card('a1', 'Vulnerabilities submitted over time')}${card('a2', 'Current vulnerabilities by risk')}${card('a3', 'Fixed vs not fixed')}</div>`;
  document.getElementById('back').onclick = () => assets();
  const days = Object.keys(a.timeline).sort();
  chart(RISKC)('a1', 'line', days, days.map(k => a.timeline[k]), { backgroundColor: cv('--fg'), borderColor: cv('--fg') });
  chart(RISKC)('a2', 'bar', Object.keys(a.riskOpen).map(lbl), Object.values(a.riskOpen));
  chart(['#d4d4d4', '#525252'])('a3', 'pie', ['Fixed', 'Not fixed'], Object.values(a.fixedVsOpen));
}

const STEPS = [['discovered', 'Discovered'], ['triaged', 'Triaged'], ['in_progress', 'In progress'], ['fixed', 'Fixed']];
const DAYS = { critical: 1, high: 15, medium: 30, low: 180, info: 180 };
const logMsg = m => esc(m).replace(/^Triaged as (\w+)$/, (_, r) => 'Triaged as ' + rb(r));
async function detail(id) {
  const v = await api('/vulns/' + id), mgr = S.me.role !== 'regular', fixed = v.status === 'fixed', fp = v.status === 'false_positive';
  const cur = STEPS.findIndex(s => s[0] === v.status);
  const stepper = fp ? `<div class="fpbox">${ic('ban')}Closed as false positive</div>` : `<ol class="steps">${STEPS.map((s, i) =>
    `<li class="${i < cur || fixed ? 'done' : i === cur ? 'now' : ''}"><i>${i < cur || fixed ? ic('check') : i + 1}</i><span>${s[1]}</span></li>`).join('')}</ol>`;
  const fx = imgField('reason', 'Re-test justification (required)', 'What was re-tested and how? Paste screenshots with Ctrl+V.');
  const acts = { discovered: `${fld('Risk level', `<select class="select" id="risk">${Object.keys(DAYS).reverse().map(r => `<option value="${r}">${lbl(r)}</option>`).join('')}</select>`)}
      <button class="btn" data-to="triaged">${ic('check')}Confirm and triage</button><hr>
      ${fld('Justification (required for false positive)', '<textarea class="textarea" id="reason" rows="3"></textarea>')}<button class="btn-outline" data-to="false_positive">${ic('ban')}Mark false positive</button>`,
    triaged: `${fld('Days to fix', `<input class="input" id="days" type="number" min="1" placeholder="Default: ${DAYS[v.risk]} days">`)}<button class="btn" data-to="in_progress">${ic('flag')}Start fix</button>`,
    in_progress: `${fx.html}<button class="btn" data-to="fixed">${ic('check')}Mark fixed</button>` }[v.status];
  const meta = (k, val) => `<div class="kv"><span>${k}</span><b>${val}</b></div>`;
  const icn = { comment: 'msg', edit: 'edit', status: 'flag' };
  main().innerHTML = `<button class="btn-outline" id="back">${ic('back')}Back</button><br><br>
    ${v.overdue ? `<div class="alert-overdue">${ic('alert')}OVERDUE: fix was due ${v.due_date.slice(0, 10)} (${v.days_to_fix} days)</div>` : ''}
    <div class="vgrid"><div>
      <div class="vh"><div class="vid">${v.vid}${v.custom_ref ? ' · ' + esc(v.custom_ref) : ''}</div><h2>${esc(v.title)}</h2>
        <div class="row">${sb(v.status)}${rb(v.risk)}<span class="muted">${ic('clock')} ${v.created_at.slice(0, 10)} by ${esc(v.user_name)}</span>${v.asset_name ? `<span class="muted">${ic(ATYPES[v.asset_type]?.[1] || 'server')} ${esc(v.asset_name)}</span>` : ''}
        ${S.me.id === v.user_id && v.status === 'discovered' ? `<button class="btn-sm-outline" id="ed" style="margin-left:auto">${ic('edit')}Edit</button>` : ''}</div></div>
      ${v.fp_reason ? `<div class="callout">${ic('ban')}<div><b>False positive justification</b><br>${esc(v.fp_reason)}</div></div>` : ''}
      ${v.fix_reason ? `<div class="callout">${ic('check')}<div><b>Fix re-test</b><br>${esc(v.fix_reason)}<br>${gallery(v.files.filter(f => f.kind === 'fix'))}</div></div>` : ''}
      <section class="sec"><h3>Description</h3><pre>${esc(v.description) || '<span class="muted">No description</span>'}</pre></section>
      <section class="sec"><h3>Mitigation</h3><pre>${esc(v.mitigation) || '<span class="muted">No mitigation</span>'}</pre></section>
      <section class="sec"><h3>Evidence</h3><pre>${esc(v.evidence)}</pre>${gallery(v.files.filter(f => f.kind !== 'fix'))}</section>
      <section class="sec"><h3>Log and timeline</h3><div class="tl">${v.logs.map(l => `<div class="tli"><span class="dot">${ic(icn[l.type] || 'flag')}</span>
        <small>${esc(l.user_name)} · ${when(l.created_at)}</small><div>${logMsg(l.message)}</div></div>`).join('')}</div>
        ${fixed ? '<p class="muted">Locked: this vulnerability is fixed.</p>' : `<form class="row" id="cf"><input class="input" name="message" placeholder="Add a comment" required><button class="btn">${ic('send')}Comment</button></form>`}</section>
    </div><aside class="side">
      <div class="panel wf"><h3 class="ttl">${ic('flag')}Workflow</h3>${stepper}
        ${v.due_date && v.status === 'in_progress' ? `<p class="${v.overdue ? 'err' : 'muted'}">Due ${v.due_date.slice(0, 10)}</p>` : ''}
        ${mgr && acts ? `<div class="stack wfa">${acts}<div class="err" id="wferr"></div></div>` : !mgr && !fixed && !fp ? '<p class="muted">Your manager moves this along.</p>' : ''}</div>
      <div class="panel"><h3 class="ttl">Details</h3>${meta('Status', sb(v.status))}${meta('Asset', esc(v.asset_name || '-'))}${meta('Risk', rb(v.risk))}${meta('Submitted by', esc(v.user_name))}${meta('Created', v.created_at.slice(0, 10))}${v.days_to_fix ? meta('Days to fix', v.days_to_fix) : ''}</div>
    </aside></div>`;
  document.getElementById('back').onclick = vulns;
  const ed = document.getElementById('ed'); if (ed) ed.onclick = () => edit(v);
  const cf = document.getElementById('cf'); if (cf) cf.onsubmit = async e => { e.preventDefault(); await api(`/vulns/${id}/comments`, 'POST', form(cf)).catch(x => alert(x.message)); detail(id); };
  if (mgr && v.status === 'in_progress') fx.bind(main());
  main().querySelectorAll('[data-to]').forEach(b => b.onclick = async () => {
    const to = b.dataset.to, g = i => document.getElementById(i)?.value, err = m => document.getElementById('wferr').textContent = m, body = { to };
    if (to === 'triaged') body.risk = g('risk'); if (to === 'in_progress') body.days = g('days'); if (to === 'false_positive' || to === 'fixed') body.reason = g('reason');
    if (body.reason !== undefined && !body.reason.trim()) return err('A justification is required');
    const extra = { triaged: `Risk will be <b>${lbl(body.risk)}</b> and the report fields get locked.`, false_positive: 'It will be closed and removed from the open counts.',
      in_progress: `The fix clock starts: <b>${body.days || DAYS[v.risk]} days</b>.`, fixed: 'Comments and edits get locked.' }[to];
    if (!await confirmBox(`Move ${v.vid} to ${lbl(to)}?`, `Status changes from <b>${lbl(v.status)}</b> to <b>${lbl(to)}</b>. ${extra}`, 'Confirm')) return;
    try {
      if (to === 'fixed') { const fd = new FormData(); fd.append('to', to); fd.append('reason', body.reason); fx.files.forEach(x => fd.append('images', x)); await api(`/vulns/${id}/transition`, 'POST', fd); }
      else await api(`/vulns/${id}/transition`, 'POST', body);
      detail(id);
    } catch (e) { err(e.message); }
  });
}

// ---------- First-login tutorial ----------
function tutorial() {
  const role = { admin: 'Start with <b>Assets</b> (anything that can have vulnerabilities), then <b>Accounts</b>: a Manager first, then Regulars. Copy their API keys if you want to automate.',
    manager: 'Open <b>Vulnerabilities</b>, pick a Discovered item and use the <b>Workflow</b> panel on the right. Triage it or bin it.',
    regular: 'Hit <b>New vulnerability</b>. Write it up, paste screenshots straight into the evidence box with Ctrl+V, submit.' }[S.me.role];
  const T = [['shield', 'Welcome to Tiny Vulnerability Platform', 'A small, self-hosted place to log security findings, get them judged, and chase them until they’re fixed. No bloat. No 40-tab dashboards.'],
    ['users', 'Who it’s for', '<b>Regulars</b> find stuff and report it. <b>Managers</b> judge it and push for fixes. <b>Admins</b> set up the team and see everything. Built for small security teams and the people who decide what gets patched.'],
    ['flag', 'How a finding travels', '<b>Discovered</b> → <b>Triaged</b> (gets a risk level) → <b>In progress</b> (the clock starts) → <b>Fixed</b> (re-tested). Not real? Managers close it as a <b>False positive</b>, with a reason. After triage the report is locked, so nobody rewrites history.'],
    ['dash', 'Where to look', 'The <b>Dashboard</b> shows risk charts and a live activity feed. <b>Vulnerabilities</b> is the full list. Overdue fixes scream in red. Every user has an API key, so scanners and scripts can report too.'],
    ['check', 'Your first move', role + '<br><br>Lost later? The <b>Help</b> tab has the full manual.']];
  let i = 0; const el = document.createElement('div'); el.className = 'modal'; document.body.append(el);
  const close = () => { el.remove(); S.me.tutorial_seen = true; api('/me/tutorial', 'POST').catch(() => {}); };
  const draw = () => {
    el.innerHTML = `<div class="dlg"><div class="dots">${T.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</div><div class="big">${ic(T[i][0])}</div>
      <h2>${T[i][1]}</h2><p>${T[i][2]}</p><div class="row end">${i < T.length - 1 ? '<button class="btn-outline" id="sk">Skip</button>' : ''}
      ${i ? '<button class="btn-outline" id="pv">Back</button>' : ''}<button class="btn" id="nx">${i === T.length - 1 ? 'Let’s go' : 'Next'}</button></div></div>`;
    const $ = id => el.querySelector('#' + id);
    $('nx').onclick = () => i === T.length - 1 ? close() : (i++, draw()); if ($('pv')) $('pv').onclick = () => (i--, draw()); if ($('sk')) $('sk').onclick = close;
  };
  draw();
}

// ---------- Help (static manual) ----------
function help() {
  const sec = (icon, t, body) => `<section class="sec"><h3 class="ttl">${ic(icon)}${t}</h3>${body}</section>`;
  main().innerHTML = `<div class="row"><h2 style="margin-right:auto">Help</h2><button class="btn-outline" id="rt">${ic('book')}Replay tutorial</button></div><div class="manual">
    ${sec('shield', 'What this is', '<p>Tiny Vulnerability Platform is a self-hosted tracker for security findings. People report vulnerabilities, managers decide whether they are real and how bad they are, and the app tracks each one until it is fixed, with a full audit trail.</p>')}
    ${sec('users', 'Roles', '<ul><li><b>Admin</b>: creates, edits and disables accounts (never deletes), sees all data and all API keys.</li><li><b>Manager</b>: triages and drives fixes for the Regulars assigned to them.</li><li><b>Regular</b>: submits vulnerabilities, edits them until triage, and comments. An Admin can cap how many entries a Regular submits per day.</li></ul>')}
    ${sec('server', 'Assets', '<p>An asset is anything that can have vulnerabilities: a web app, API, cloud instance, network segment, appliance, and so on. Only Admins create assets. Regulars must pick one from the catalog (searchable) when they submit a vulnerability. Each asset page shows its details plus charts of submissions over time, current risk and fixed vs not fixed.</p>')}
    ${sec('flag', 'The workflow', '<ol><li><b>Discovered</b>: set on submission. The submitter can still edit.</li><li><b>Triaged</b>: a manager confirms it is real and picks a risk. Core fields lock.</li><li><b>False positive</b>: a manager closes it with a mandatory justification.</li><li><b>In progress</b>: the fix starts. Days to fix default by risk, and the manager can override.</li><li><b>Fixed</b>: after a re-test, the manager records a justification. Comments and edits lock.</li></ol><p>The backend enforces these rules, including over the API.</p>')}
    ${sec('alert', 'Risk levels and deadlines', `<p>${['critical', 'high', 'medium', 'low', 'info'].map(rb).join(' ')}</p><p>Default days to fix: Critical 1, High 15, Medium 30, Low 180. If an In progress item passes its deadline it is flagged <b>overdue</b>: a red banner on the report, a label in the list and a counter on the dashboard.</p>`)}
    ${sec('dash', 'Dashboard', '<p>Charts cover total and open risk, status spread, submissions over time, real vs false positive, and fixed vs not fixed. Data is scoped to your role. The activity panel is a chat-style log of submissions, state changes and comments. Use <b>Show more</b> to load older entries. The line marks the last 24 hours.</p>')}
    ${sec('key', 'API', '<p>Managers and Regulars have an API key (Admins can copy it from Accounts). Send it as an <code>x-api-key</code> header to <code>/api/vulns</code> (create or list), <code>/api/vulns/:id/comments</code> and <code>/api/vulns/:id/transition</code>. Details and examples are in the README.</p>')}
    ${sec('image', 'Tips', '<ul><li>Paste screenshots into the Evidence box with Ctrl+V.</li><li>Use a custom reference to link a finding to your scanner or ticket ID.</li><li>Change your own password from the header at any time.</li></ul>')}</div>`;
  document.getElementById('rt').onclick = tutorial;
}
boot();
