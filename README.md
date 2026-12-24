# Flowdesk ITSM

A service desk for tracking IT incidents, access requests, recurring problems and planned changes. Built as an academic project to explore how support teams assign work, monitor deadlines and document fixes.

**React · TypeScript · Node.js 24 · SQLite**

## Try it locally

Install [Node.js 24 LTS](https://nodejs.org/en/download) and run the following commands. The browser bundle is included, so the first run needs no npm install.

```sh
git clone https://github.com/RevvedupSoham/Flowdesk-ITSM.git
cd Flowdesk-ITSM
node server.mjs
```

Enter a display name and email in the terminal. Save the generated password when it appears. Open [Flowdesk on localhost](http://127.0.0.1:3000) and sign in. Windows users can also run **Start-Flowdesk.cmd**.

### Five-minute walkthrough

1. Pick an unassigned ticket from the 36 sample records. Select **Assign to me** to begin work.
2. Choose **On hold**, select a reason and record what you need from the caller. Check **Task SLAs** to see the deadline and elapsed time.
3. Resume work, then select **Resolve** and enter the resolution code and notes.
4. Reopen the ticket to simulate a recurring issue. Review **Activity** to see who changed each state and when.

## Ticket lifecycle

```mermaid
stateDiagram-v2
    [*] --> New
    New --> Working : Start work
    Working --> Held : Awaiting input
    Held --> Working : Resume
    Working --> Resolved : Record fix
    Resolved --> Working : Reopen with reason
    Resolved --> Closed : Confirm or expire
    Working --> Cancelled : Record reason
    Closed --> [*]
    Cancelled --> [*]
```

The diagram shows common paths. The SLA clock continues during holds. Reopening retains the original deadline and resolution history. Automatic closure is checked on server requests.

## Engineering choices

| Area | Implementation |
| --- | --- |
| Workspace | Search, sortable queues, filters, reports, CSV export and a knowledge panel |
| Workflow | Shared TypeScript rules validate transitions and require resolution notes |
| Concurrent edits | A version check prevents stale saves from overwriting newer updates |
| Storage | SQLite keeps tickets and settings across restarts |
| Accounts | Salted password hashes, session cookies and explicit logout |
| Tests | Workflow rules and an HTTP integration test covering login, updates, restart and logout |

## Development

```sh
node --test tests/lifecycle.mjs tests/portable.mjs
npm install
npm run build
```

The last two commands rebuild the React interface after source changes. See [Setup, backups and Docker deployment](docs/setup.md) for account provisioning and hosting instructions.

**Scope:** This is a single-instance academic demo. All signed-in users share full access. Sessions expire on restart. Use synthetic data for demonstrations and keep the local data directory private.
