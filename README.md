# SecureAudit 1.3.0

Automated, rule-based security auditing with indicative DPDP and CERT-In mappings. Results are not certification, legal advice or a guarantee of compliance.

## Install and run (Node 20.12+)
    cd server && npm ci && npm start     # terminal 1: API on 127.0.0.1:4000
    npm ci && npm run dev                # terminal 2, project root: http://localhost:5173

Do not reuse a `node_modules` folder copied from another operating system.
Tests: `cd server && npm test`. Production build: `npm run build`, then `npm run preview`.

## Configuration (optional)
Copy `server/.env.example` to `server/.env` and restart the API.

- **AI assistant:** set `AI_PROVIDER` (`anthropic` or `openai`), `AI_MODEL` and `AI_API_KEY`. For an OpenAI-compatible server set `AI_BASE_URL` (no `/v1`). Keys stay on the server. Workspace findings (including asset names, user names and IP addresses from logs) and chat messages are sent to that provider.
- **Demo request review:** organization roles do not grant access. Sign up in the app, stop the API, then run `cd server && npm run platform-admin -- you@example.com`. Add `--revoke` to remove it.
- **Frontend API address:** `VITE_API_URL` (default `/api`, proxied to port 4000).

## Addresses
Public: `#/home`, `product`, `solutions`, `compliance`, `resources`, `pricing`, `demo`, `privacy`, `terms`, `signin`, `signup`. App: `#/app/<page>`. The bare address shows the website to visitors and the app to signed-in users.

## API (prefix /api)
All routes except health, signup, login and demo-requests need a session cookie. Non-GET requests need header `x-sa: 1`. `x-workspace` selects the workspace.

| Method and path | Minimum role |
|---|---|
| GET /health; POST /auth/signup, /auth/login, /demo-requests | public |
| GET /auth/me, /org/overview, /dashboard, /controls, /report.pdf, /report.json, /settings | viewer |
| POST /auth/logout; PUT /settings/profile; avatar image | viewer |
| GET /evidence, /evidence/:id; /ai/status, /ai/conversations; POST /ai/chat; DELETE /ai/conversations/:id | viewer |
| POST /audits/:type; PATCH /findings/:id; POST /evidence | auditor |
| DELETE /evidence/:id; POST/PATCH /org/workspaces; POST/PATCH/DELETE /org/members; other settings; logo | admin |
| GET /platform/demo-requests; PATCH/DELETE /platform/demo-requests/:id | platform administrator |

## Data schema and migrations
Storage is JSON files in `server/data/` (override with `SECUREAUDIT_DATA`). This release only adds to it, so **no migration is needed**. Back up the folder before upgrading.

| Path | Content |
|---|---|
| db.json | users (scrypt hashes), organizations, workspaces, hashed sessions. New optional `users[].platformAdmin` |
| workspaces/<id>.json | latest audits, finding statuses, run history |
| orgs/<id>/, users/<id>/ | settings and images |
| evidence/<workspaceId>/ (new) | index.json and files |
| ai/<workspaceId>/<userId>.json (new) | that user's conversations (last 20) |
| demo-requests.json (new) | demo submissions |

## Before any real deployment
Use HTTPS with `NODE_ENV=production`, set `TRUST_PROXY=1` behind a reverse proxy, move to a real database (JSON files suit one server process only), and have the Privacy Policy and Terms reviewed and completed. Serve `dist/` from your web server and proxy `/api` to the API.

## Known limitations
- No email is sent (demo requests, member invitations). No password reset, email verification or MFA.
- Signup is open and not rate limited. Login lockout and other limits are in memory, per process. Lockout is per email, so someone can lock another user out for 15 minutes.
- Evidence files are not malware scanned or encrypted at rest.
- No third-party connectors. Audits use uploaded files or labelled samples.
- "Marked resolved" is a person's decision and is not re-verified until the next audit.
- AI answers can be wrong. Only the 60 highest-priority findings are sent.
- Notification read state is kept in the browser.
- No TypeScript or configured linter. Frontend has no automated tests in the repository.
- `secureaudit/` is an older copy of the frontend that the app does not use. It was left untouched.
<img width="1920" height="1020" alt="Screenshot 2026-12-26 190147" src="https://github.com/user-attachments/assets/92d6f335-44b7-4120-a1d3-09b03a8bc280" />
<img width="1920" height="1020" alt="Screenshot 2026-12-26 190107" src="https://github.com/user-attachments/assets/42866e19-d815-4406-8e1a-996a4a8cc087" />
<img width="1920" height="1020" alt="Screenshot 2026-12-26 190045" src="https://github.com/user-attachments/assets/1bc1e29b-9491-4605-afd3-abd68e128f0f" />
<img width="1920" height="1020" alt="Screenshot 2026-12-26 190035" src="https://github.com/user-attachments/assets/30c46b6e-5572-4cf2-abf7-de4cb3010be9" />
<img width="1920" height="1020" alt="Screenshot 2026-12-26 184002" src="https://github.com/user-attachments/assets/57525f08-56f0-4615-9272-35e64e965a3d" />
<img width="1920" height="1020" alt="Screenshot 2026-12-26 183801" src="https://github.com/user-attachments/assets/93723efc-2142-4394-939e-51f3574d1dac" />
<img width="1920" height="1020" alt="Screenshot 2026-12-26 183730" src="https://github.com/user-attachments/assets/10bf1d4c-6d28-4803-a3eb-140d383f4f53" />
<img width="1920" height="1020" alt="Screenshot 2026-12-26 183719" src="https://github.com/user-attachments/assets/380ec5fe-5363-48b8-872b-8a1a8c4496d5" />
<img width="1920" height="1020" alt="Screenshot 2026-12-26 151518" src="https://github.com/user-attachments/assets/c1011ef7-7d93-48ec-bae0-5645b1418224" />
<img width="1920" height="1020" alt="Screenshot 2026-12-26 115704" src="https://github.com/user-attachments/assets/1b955849-7064-44a9-bc5b-a31476b685b1" />
