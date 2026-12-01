# tinyvulnet - The Tiny Vulnerability Platform

tinyvulnet, or "The Tiny Vulnerability Platform" is a minimalist tracker for security findings, built as an option for small security teams, pentesters and the managers who decide what gets fixed. It exists because most vulnerability tools are bloated, expensive or cloud-locked, while small teams only need a simple way to submit findings, triage them, assign deadlines and track every fix to the end. 

Self-hosted, black-themed vulnerability tracker. Node.js + Express, SQLite (WAL), vanilla JS, Basecoat CSS, Chart.js.

## Run
```bash
npm install
npm start            # http://localhost:3000
```
Optional env: `PORT`, `JWT_SECRET` (otherwise generated into `.jwt_secret`), `DB_PATH`.
The frontend loads Basecoat and Chart.js from the jsDelivr CDN (pinned versions); vendor them into `public/` for air-gapped use.

## First run and migrations
Open the app: with no users in the database you get the admin setup screen. `db.js` creates tables with `CREATE TABLE IF NOT EXISTS` on every start, so there is no separate migration step. To change the schema, add `ALTER TABLE` statements guarded by a check at the end of `db.js`. Back up `tvp.db*` and `uploads/` to preserve data.

## Roles
- **Admin**: creates/edits/disables Managers and Regulars (no deletion), sees everything and all API keys.
- **Manager**: triages, sets days to fix, marks fixed or false positive for assigned Regulars.
- **Regular**: submits vulnerabilities (with an optional daily limit), edits them until triage, comments.

Workflow: Discovered -> Triaged (risk) | False Positive (justification) ; Triaged -> In Progress (days; defaults Critical 1, High 15, Medium 30, Low 180) -> Fixed (justification). The backend enforces transitions and edit/comment locks. Overdue items show a red alert and a dashboard counter.

## API
Send `x-api-key: <key>` instead of a cookie:
```bash
curl -H "x-api-key: tvp_..." -F title="XSS" -F description="..." -F images=@shot.png http://localhost:3000/api/vulns
curl -H "x-api-key: tvp_..." -H "Content-Type: application/json" -d '{"to":"triaged","risk":"high"}' http://localhost:3000/api/vulns/1/transition
```
Endpoints: `GET/POST /api/vulns`, `GET/PUT /api/vulns/:id`, `POST /api/vulns/:id/comments`, `POST /api/vulns/:id/transition`, `GET /api/stats`.

## Layout
`server.js` routes, state machine and auth · `db.js` schema · `public/` frontend · `uploads/` evidence images.
Put it behind HTTPS in production (cookies are `httpOnly` + `SameSite=Strict`).

### v4 notes
- **Assets** (admin only): catalog of anything that can have vulnerabilities (web app, API, cloud instance, network segment...). Regulars must pick an asset when submitting. Existing vulnerabilities created before v4 simply show no asset.
- **Migration**: new tables/columns (`assets`, `vulns.asset_id`, `evidence_files.kind`, `users.tutorial_seen`) are added automatically at start-up by `db.js`; no manual step.
- Uploaded images are now stored with a file extension and served inline (open in a new tab). Images stored by older versions are served as PNG-typed so they also open inline.
- Pasted images work in the evidence field (create and edit) and in the "Fixed" justification. Light/dark toggle is in the header and remembered per browser.

A user manual is on its way!
