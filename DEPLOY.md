# Open and run (VS Code)
1. Extract the ZIP, then File > Open Folder > SecureAudit.
2. Terminal 1: `cd server && npm ci && npm start` (port 4000).
3. Terminal 2 (project root): `npm ci && npm run dev`, then open the printed URL.
4. Tests: `cd server && npm test`. Build: `npm run build`.
Platform admin: see `server/scripts/platform-admin.js`.
`secureaudit/` is an older copy kept from your files; do not run it.

# Deployment: NOT ready for Vercel
Data, evidence and images are stored in local files under `server/data`, which Vercel Functions do not persist.
First migrate records to a database and files to object storage (provider and plan are your decision), move rate limits
to shared storage, add a Vercel function entry for `server/src/app.js`, and route `/api` to it.
