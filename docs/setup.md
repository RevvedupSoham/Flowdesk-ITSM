# Supabase setup and deployment

## Configure a project

1. Use a dedicated Supabase project. In SQL Editor run the repository's schema.sql once. Verify that both returned rows show row security true, anonymous read false and server read true. Realtime must include flowdesk_tickets and flowdesk_settings. Do not enable public table access.
2. In Authentication → Sign In / Providers enable Email and Confirm email. Allow new signups for self-service registration. For a private desk, set FLOWDESK_EMAILS to approved addresses and restrict signups or use invitations. Any confirmed user admitted to this app can read the whole queue and change settings. There are no separate admin permissions.
3. In Authentication → URL Configuration set Site URL to http://localhost:3000 for local testing. For deployment, use the exact production HTTPS origin and add any additional trusted callback URLs to Redirect URLs. Start the app before following confirmation or recovery links. Do not use an unrelated project or share links containing tokens.
4. Use the project Connect panel for the URL. Under Project Settings → API Keys copy a publishable key and a dedicated secret key. Create a secret key if needed. This app expects modern keys with sb_publishable_ and sb_secret_ prefixes. The secret is different from the database password. It has elevated access. Enter it only in the Node server environment.
5. Copy .env.example to .env once, edit the three values there, and restart Node. Never paste private keys into chat or put them in client-side code. Rotate an exposed key immediately. Leave FLOWDESK_EMAILS blank only for a shared demo where every confirmed user should have access. Otherwise set a comma-separated list of approved emails.

## Verification

Create an account, open the confirmation email, then log in at http://localhost:3000. Create a ticket and reopen the app to verify persistence. Sign in from a second browser to check live updates. Test Forgot password with an inbox you control. Supabase's built-in mail service has sending restrictions. Configure custom SMTP before onboarding external users. Check Authentication logs if mail does not arrive.

If the UI loads but the queue fails, check that the server key and URL belong to the same project, schema.sql ran successfully, and the account email is confirmed and allowed. API access requires a valid Supabase token. Assignments use confirmed emails. Personal favorites and browsing history remain device preferences. Old SQLite data and account hashes are never uploaded.

## Deploy later

Use a Docker web service with HTTPS, the supplied Dockerfile, and /health for liveness. Configure the project URL, publishable key, secret key and optional email list using the hosting provider's environment settings. Keep the service secret server-side. The host must support long-lived HTTP responses for live refresh. No SQLite disk is required. The server uses the PORT environment variable and defaults to 3000.

Review authentication settings, email delivery, rate limits, backups, logging and membership before production use. Ticket history is stored inside a JSONB document and version-checked updates prevent stale writes. Holds do not pause SLA time. The server checks automatic closure on queue reads and ticket updates.

## References

- https://supabase.com/docs/guides/auth/passwords
- https://supabase.com/docs/guides/auth/redirect-urls
- https://supabase.com/docs/guides/getting-started/api-keys
- https://supabase.com/docs/guides/realtime/postgres-changes
