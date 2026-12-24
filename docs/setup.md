# Flowdesk | Windows quick start

This package runs independently from the private ChatGPT site. The React interface is already built. Node.js supplies the HTTP server and SQLite database. You do not need Python, Docker, npm install or a cloud account to run locally.

## First run

1. Install the latest Node.js 24 LTS Windows installer from https://nodejs.org/en/download. Tested with 24.24.0. Reopen PowerShell and check `node -v`.
2. Clone the repository or extract its ZIP. Open the project folder and double-click Start-Flowdesk.cmd. Alternatively open PowerShell in the folder containing server.mjs and run `node server.mjs`.
3. Enter your name and an email address when the terminal prompts you. No email is sent. Save the generated password in a password manager immediately. The terminal shows it once. Keep the terminal running.
4. Open http://127.0.0.1:3000 in your browser. Log in with the email and generated password. Try a sample ticket, select On hold, enter a reason and a note, save and reload.
5. Use Settings to remove the 36 demo tickets when ready. This also deletes edits to sample tickets. Your newly created tickets remain. No live ChatGPT tickets, credentials or sessions are included.
6. Press Ctrl+C in the terminal to stop. Relaunch with the same command or launcher. Sessions expire after eight hours or on restart. Log out from the sidebar or profile.

If the port is busy, run `$env:PORT='3100'` then `node server.mjs` and open http://127.0.0.1:3100. A SQLite experimental warning alone is harmless. If Node is missing or cannot parse TypeScript, check `where.exe node` and the installed version. The local server listens on this computer only.

## Accounts and backups

Every account has full access, including all tickets, exports and shared settings. There is no public registration, password recovery or external identity provider. Stop the server, run `node add-user.mjs` and restart to add an account. To revoke access, back up data first, remove that user's object from data/accounts.json, keep valid JSON, and restart. Keep at least one account. For a lost password, remove the affected account and run add-user.mjs again with the original email. Restart the server.

With the server stopped, back up the entire data folder privately. Restore by copying the backed-up folder into the same location while stopped. data/flowdesk.sqlite stores tickets and settings. data/accounts.json contains password hashes. Never publish either file. The hosted edition and portable edition do not synchronize. CSV exports are reports, not full backups.

## Edit and test

- app/Desk.tsx contains the React workspace. app/globals.css is served directly. app/shared.ts holds workflow rules, app/api.ts serves tickets, db.mjs adapts the database, and server.mjs handles login and HTTP.
- To rebuild after editing the interface or shared client logic, run `npm.cmd install` once and then `npm.cmd run build`. Restart Node and refresh. Commit the rebuilt public/app.js for Docker deployment.
- Run `node --test tests/lifecycle.mjs tests/portable.mjs` from this folder. The integration test uses a temporary database.

## Deploy later on Render using Docker

For a small private pilot, use one paid Render web service with a persistent disk. Review charges before creating it. The service URL will be internet-accessible. Login protects the ticket API. Review security, monitoring, data retention, backups and access policy before handling real customer information.

1. Run locally first and provision the intended users. For a separate hosted account list, use add-user.mjs in a fresh copy of this package. Use distinct passwords for local and hosted accounts.
2. Push the portable folder contents to a private GitHub repository with Dockerfile at the repository root. Keep the supplied .gitignore and .dockerignore. Check `git status` before committing. Exclude data, secrets, any local backups. Keep public/app.js tracked.
3. In Render, choose New → Web Service, connect the private repository and choose Docker. Use one instance. The Dockerfile sets NODE_ENV=production and DATA_DIR=/var/data. Render supplies PORT. Use /health for the health check.
4. Attach a persistent disk at /var/data before first deployment. Without it, local filesystem data can disappear on restart or redeploy. The default hosted database starts separately with sample tickets.
5. In local PowerShell run `Get-Content -Raw .\data\accounts.json | Set-Clipboard`. Paste the JSON array as the secret environment variable FLOWDESK_USERS in Render. Do not put it in Git, chat, logs or the Dockerfile. Clear your clipboard. Update this secret and restart the service when accounts change.
6. Deploy and open the HTTPS URL. Use the matching login. Check that an anonymous browser cannot access /api, then log in, create a test ticket, restart the service and verify it persists. Production cookies require HTTPS. The server expects the public hostname to be preserved by the proxy.
7. To move local tickets, stop both writers, back up both databases and transfer a consistent copy of flowdesk.sqlite privately to the empty mounted directory before starting the service. Never commit the database or overwrite a populated disk. This package does not merge databases.

Render references
- https://render.com/docs/web-services
- https://render.com/docs/disks
- https://render.com/docs/docker

This is a single-instance pilot. Sessions are in memory. The deployment instructions have not been tested against a paid account. The Windows launcher is supplied for convenience and was prepared on Linux.
