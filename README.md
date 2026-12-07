# Internal Asset & Hardware Request Portal

A complete design-and-evidence package for an internal portal where employees request hardware,
managers approve, IT reserves and hands over tagged assets, and every action is audited.

## Contents

- **Workflow** — Jira-importable workflow descriptor and its JSON source of truth (`workflow/`).
- **Diagrams** — ER diagram, data flow diagrams (levels 0 and 1), and lifecycle flowchart (`diagrams/`).
- **API & Postman** — collection with saved examples and tests, plus a Postman Cloud mock (`postman/`).
- **Evidence** — screenshots of real API test results in Postman and Jira setup evidence (`evidence/`).
- **Reference server** — a runnable, dependency-free Node implementation of the same API (`server/`).

## Workflow

The workflow is defined in `workflow/workflow.json` — the single source of truth that drives:
- `workflow/jira-workflow.xml` — importable Jira workflow descriptor (11 statuses, 12 transitions)
- Diagram consistency checks in `flowchart.mmd`
- Postman collection test scripts

**Statuses** (11): Draft, Submitted, Manager Approval, IT Review, Reserved, On Hold, Handed Over, Closed, Rejected, Cancelled, Returned

**Transitions** (12): Create Draft, Submit, Route to manager, Approve, Reject, Reserve asset, Place on hold, Resume, Hand over, Complete, Cancel, Return asset

See `workflow/jira-setup-notes.md` for import instructions.

## Diagrams

Four Mermaid sources describe the same system from different angles:

- `diagrams/er.mmd` — entities, keys and relationships (the data model)
- `diagrams/dfd-level0.mmd` — context-level data flow: external entities, the portal process, four stores
- `diagrams/dfd-level1.mmd` — decomposed data flow: five sub-processes and their stores
- `diagrams/flowchart.mmd` — the 12 transitions of `workflow/workflow.json`, including side paths

Rendered PNGs are in `diagrams/png/`. To reproduce them:

1. Install dependencies once: `npm install --ignore-scripts`
2. Set `PUPPETEER_EXECUTABLE_PATH` to a local Chromium binary (on this machine, the Playwright headless shell at `%LOCALAPPDATA%\\ms-playwright\\chromium_headless_shell-1243\\chrome-headless-shell-win64\\chrome-headless-shell.exe`)
3. Run `npm run render`

Validate with `npm run verify:diagrams` — it checks that every entity and status in the workflow model appears in the matching diagram and that each PNG has a valid PNG signature.

See `diagrams/README.md` for details.

## API & Postman

`postman/Asset-Request-Portal.postman_collection.json` is a Postman v2.1 collection with 14 requests in four folders:

- `00 Auth` — login and current employee
- `01 Requests (happy path)` — create, list, get, submit, approve, reserve, hand over, complete
- `02 Validation & errors` — reject (with comment)
- `03 Assets & audit` — catalog, availability, audit log

Each request has one or more **saved example responses** and a small `pm.test` script. The examples include the failure paths as well: 404 on get-by-id, 422 on submit, 403 on approve and 409 on reserve. That makes the collection publishable as a Postman mock server.

The Postman Cloud mock is live at `https://5b0df955-a6cc-48d9-8c6f-d181c828ac3a.mock.pstmn.io`. See `evidence/README.md` for screenshots and verification details.

Validate the collection locally with `npm run verify:collection`.

## Evidence

Six authentic screenshots captured from the Postman web UI showing the mock server in action, including the overview, Runs tab, Variables tab, State tab, Logs tab, and Data tab. These capture real API test results with actual request/response cycles.

See `evidence/README.md` for details.

## Reference server

`server/server.js` is a runnable Node.js implementation using only the built-in `http` module, no external packages. It mirrors the same 14 routes and in-memory state as the Postman collection, serving as a runnable verification artifact.

Run with: `node server/server.js`

## Quick Start / Verification

Run all checks with:

```bash
npm run verify:structure
npm run verify:workflow
npm run verify:diagrams
npm run verify:collection
```

Or run individual scripts from the `tools/` directory.

## Credentials & Safety

- Never commit tokens, passwords, `.env` files or browser session data
- `.gitignore` excludes `node_modules/`, `.env`, `*.token`, `credential*.json`, `evidence/raw-*`, `.DS_Store`, `Thumbs.db`
- The Postman mock URL and any API credentials are recorded in `evidence/README.md` only