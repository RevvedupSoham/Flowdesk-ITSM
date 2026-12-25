# Flowdesk ITSM

An academic service desk project for incidents, service requests, problems and changes. A shared queue tracks each ticket from intake through resolution, reopening and closure.

**React · TypeScript · Node.js · Supabase Auth · PostgreSQL · Realtime**

## Run locally

Install Node.js 24 LTS and use a Supabase project you control. The database and identity provider run in Supabase. The web app and API run together on Node.

```powershell
git clone https://github.com/RevvedupSoham/Flowdesk-ITSM.git
Set-Location Flowdesk-ITSM
npm.cmd ci
Copy-Item .env.example .env
notepad.exe .env
```

1. In Supabase SQL Editor, run [schema.sql](schema.sql) once for a **new** project. Skip this if the two Flowdesk tables already exist.
2. Fill in the project URL, publishable key and server secret in the local .env file. Keep the secret off GitHub. Follow the [configuration guide](docs/setup.md) to enable email confirmation and set the redirect URL.
3. Run `npm.cmd start` and open [http://localhost:3000](http://localhost:3000).
4. Select **Create account**, enter your email and choose a password. Confirm the email before using the desk. Use **Forgot password?** for recovery and **My profile → Change password** to update it.

Each verified account is identified by email. No display name, generated account password or local database is required. The queue starts empty. The previous offline version is available in Git history.

## How the workspace works

- **Shared queue** — search, filter, sort, assign and export tickets. All admitted users have the same permissions.
- **Record workspace** — inspect the SLA clock, add comments and see the timestamped history of each change.
- **Resolution** — require a resolution code and notes, record caller confirmation or reopen with a reason.
- **Live updates** — the server subscribes to database changes and notifies connected clients to refetch. A periodic refresh provides a fallback.

```mermaid
flowchart TD
    UI[React workspace] -->|Email and password| Auth[Supabase Auth]
    UI -->|Access token| API[Node API]
    API -->|Verify user| Auth
    API -->|Validated writes| DB[(Supabase Postgres)]
    DB --> RT[Supabase Realtime]
    RT --> API
    API -->|Refresh notification| UI
```

## Deploy a demo

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/RevvedupSoham/Flowdesk-ITSM)

The [Blueprint](render.yaml) creates one free Docker web service in Singapore. Deploy updates manually from Render.

1. Use an initialized Supabase project. Enter SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY and SUPABASE_SECRET_KEY directly in Render. Never commit the secret.
2. Enter your sign-in email for FLOWDESK_EMAILS. Separate additional addresses with commas. Every admitted user has full queue access. Removing this setting opens the queue to all confirmed accounts.
3. Once the service is live, add its exact HTTPS origin with a trailing slash to Supabase Authentication → URL Configuration → Redirect URLs. Keep the local URL for development.
4. Check that `/health` returns `{"ok":true}`, then sign in and verify the ticket list loads. The health endpoint only checks the web process.

## Development

`npm test` builds the interface and runs lifecycle tests, mocked Supabase SDK tests and an HTTP access check. Run `npm run build` after editing the interface. The production Dockerfile builds from the lockfile.

**Access model** — by default any confirmed account in the configured Supabase project can read and modify all tickets and settings. Restrict membership before using real data. The optional FLOWDESK_EMAILS setting limits admission without introducing user roles. See [setup and deployment](docs/setup.md).
