# Internal Asset & Hardware Request Portal Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Produce and publish a complete package for an Internal Asset & Hardware Request Portal — Jira workflow, three diagrams, a Postman cloud-mock API with real test screenshots, and a runnable reference server — in `Nagy420/Enterprise-Arch`.

**Architecture:** One shared source of truth (`workflow/workflow.json`) defines the 11 statuses, 12 transitions and entity names; the importable Jira XML, flowchart and Postman examples are derived from it. The tested API is a Postman Cloud mock (Postman web cannot reach localhost); a small Node server is included only as a runnable reference. Every artifact is generated/validated by a small Node verification script before it is committed.

**Tech Stack:** Node 26 (`B:\Default Project\node.exe`), npm (`B:\Default Project\npm.cmd`), Mermaid CLI + Chromium headless shell, Postman web + Postman mock server, Jira Cloud, Git (`C:\Program Files\Git\bin\git.exe`), GitHub.

**Spec:** `docs/superpowers/specs/2026-12-07-asset-request-portal-design.md`

## Global Constraints

- Work only inside `B:\Default Project\New folder\asset-request-portal`; `B:\Default Project` cannot take new folders.
- Repo: `https://github.com/Nagy420/Enterprise-Arch` (public, empty, branch `main`). Jira: `https://nagy69.atlassian.net`. Postman web: `https://app.postman.co`. All three are already signed in.
- No global git identity; set `user.name` / `user.email` locally in the repo before committing.
- Exact model: 12 entities from the spec's table, 11 workflow statuses, 12 transitions, 14 API endpoints. Names in diagrams, XML, collection and server must match the spec verbatim.
- Example fixture IDs shared by the collection and server: request `req-1`, requester `emp-1`, asset tag `AST-001`, catalog item `cat-1`.
- `Manager Approval` is a real waiting state: submit auto-routes into it; `Approve` moves it to `IT Review`.
- Never commit tokens, passwords, `.env` files or browser session data.
- Commands use full paths because Node/Git are not on PATH.

## Review Focus

- **Jira XML importability** — a malformed workflow descriptor is useless even if it looks right; validate it parses and has a unique initial state. Test: Task 2 Step 2 parses the XML with PowerShell `[xml]` and asserts initial state = `Draft`.
- **Cross-artifact drift** — a diagram or example using a status/field the model does not define silently misleads a reader. Test: Task 3 Step 2 and Task 4 Step 2 check every name against `workflow.json` and the spec's entity list.
- **Missing Postman saved examples** — a mock request with no example returns 404, making the "test results" fake-looking. Test: Task 4 Step 2 asserts each of the 14 requests has ≥1 example with a code and a `pm.test` script.
- **Screenshot authenticity** — hand-made images would invalidate the evidence. Test: Task 5 Step 6 checks the PNGs came from `browser.screenshot` + `files.get`, have PNG magic bytes, and show the Postman URL in a captured page snapshot.
- **Public-repo safety** — a pushed token would be a real incident. Test: Task 8 Step 2 scans staged files for token-like names/strings before pushing.

---

### Task 1: Repository scaffold and Git foundation

**Files:**
- Create: `README.md` (skeleton), `.gitignore`, `tools/verify-structure.js`

**Interfaces:**
- Produces: `REPO = B:\Default Project\New folder\asset-request-portal`, `git` initialized, `origin` = `https://github.com/Nagy420/Enterprise-Arch.git`, local identity `Nagy420 <nagy420@users.noreply.github.com>`.

- [ ] **Step 1: Write the failing structure check**

`tools/verify-structure.js` — assert existence of directories `workflow/`, `diagrams/`, `diagrams/png/`, `postman/`, `evidence/postman/`, `server/`, `docs/superpowers/specs/`, and files `README.md`, `.gitignore`, `docs/superpowers/specs/2026-12-07-asset-request-portal-design.md`; print one line per failure and exit 1 if any.

- [ ] **Step 2: Run it to verify it fails**

Run: `& 'B:\Default Project\node.exe' tools/verify-structure.js`
Expected: FAIL listing the missing directories.

- [ ] **Step 3: Create the scaffold**

Create the directories above. Write `.gitignore` ignoring `node_modules/`, `.env`, `*.token`, `evidence/raw-*` (keep the committed PNG evidence), and OS junk. Write a README skeleton with title, one-paragraph purpose, and `## Contents` headings for Workflow, Diagrams, API & Postman, Evidence, Reference server (filled in Task 8).

- [ ] **Step 4: Initialise Git**

Run from `REPO`:
```
& 'C:\Program Files\Git\bin\git.exe' init
& 'C:\Program Files\Git\bin\git.exe' config user.name "Nagy420"
& 'C:\Program Files\Git\bin\git.exe' config user.email "nagy420@users.noreply.github.com"
& 'C:\Program Files\Git\bin\git.exe' remote add origin https://github.com/Nagy420/Enterprise-Arch.git
```

- [ ] **Step 5: Run the check, then commit**

Run: `& 'B:\Default Project\node.exe' tools/verify-structure.js` → PASS.
Commit: `git add . && git commit -m "chore: scaffold asset request portal repo"`.

---

### Task 2: Workflow source of truth and importable Jira XML

**Files:**
- Create: `workflow/workflow.json`, `workflow/jira-workflow.xml`, `tools/verify-workflow.js`

**Interfaces:**
- Produces: `workflow.json` with `statuses: string[12]`, `transitions: {name, from: string|string[], to}[]` (12 items), `entities: string[12]`. Used by Tasks 3, 4, 6.
- Produces: `jira-workflow.xml`, a Jira Cloud workflow descriptor containing `<status>` entries and `<transition>` entries with `<from>`, `<to>`, conditions where the spec pins them.

- [ ] **Step 1: Write the failing workflow check**

`tools/verify-workflow.js` — read `workflow/workflow.json`; assert `statuses.length === 11`, `transitions.length === 12`, `entities.length === 12`; assert statuses include `Draft`, `Submitted`, `Manager Approval`, `IT Review`, `Reserved`, `Handed Over`, `Closed`, `Rejected`, `On Hold`, `Cancelled`, `Returned`; assert a transition `Submit` Draft→Submitted, `Route to manager` Submitted→`Manager Approval`, `Approve` `Manager Approval`→`IT Review`, `Reject` `Manager Approval`→`Rejected`, and `Return asset` Closed→`Returned`. Assert every transition's `from` and `to` is in `statuses`. Exit 1 on any failure.

- [ ] **Step 2: Run it and validate the XML shape**

Run: `& 'B:\Default Project\node.exe' tools/verify-workflow.js` → FAIL.
After writing the XML, run:
```powershell
[xml]$w = Get-Content -Raw workflow/jira-workflow.xml; if ($w.workflow.statuses.status.Count -ne 11 -or $w.workflow.transitions.transition.Count -ne 12 -or $w.workflow.statuses.status.initial -ne 'Draft') { throw 'workflow XML invalid' }
```
Expected: parses cleanly, 11 statuses, 12 transitions, initial `Draft`.

- [ ] **Step 3: Implement the two files**

Write `workflow.json` from the spec's status list, 12 transitions (including `Route to manager`) and 12 entity names. Write `jira-workflow.xml` with the same 11 statuses and 12 transitions and the validators named in the spec (justification/item required on Submit, comment required on Reject, asset tag required on Hand over). Keep IDs stable and unique.

- [ ] **Step 4: Verify**

Run the Node check → PASS. Run the PowerShell XML check → PASS.

- [ ] **Step 5: Commit**

`git add workflow tools/verify-workflow.js && git commit -m "feat: workflow source of truth and Jira descriptor"`.

---

### Task 3: ER diagram, DFD levels, flowchart and PNG rendering

**Files:**
- Create: `diagrams/er.mmd`, `diagrams/dfd-level0.mmd`, `diagrams/dfd-level1.mmd`, `diagrams/flowchart.mmd`, `diagrams/png/*.png`, `package.json`, `tools/verify-diagrams.js`

**Interfaces:**
- Consumes: `workflow/workflow.json` (`statuses`, `entities`).
- Produces: four Mermaid sources + four PNGs; README embeds these paths.

- [ ] **Step 1: Write the failing diagram check**

`tools/verify-diagrams.js` — load `workflow.json`; for `er.mmd` assert every entity name appears; for `flowchart.mmd` assert every status appears and at least 12 decision nodes; for each of the four `.mmd` files assert the file starts with its expected Mermaid diagram keyword (`erDiagram`, `flowchart`, `graph`); for each PNG assert the file exists and its first 8 bytes equal `89 50 4E 47 0D 0A 1A 0A`. Exit 1 on failure.

- [ ] **Step 2: Run it to verify it fails**

Run: `& 'B:\Default Project\node.exe' tools/verify-diagrams.js` → FAIL (no files yet).

- [ ] **Step 3: Write the four Mermaid sources**

`er.mmd`: all 12 entities from the spec with PK/FK markers and labelled relationships. `dfd-level0.mmd`: external entities Employee, Manager, IT Technician, HR Identity, Notification service, Procurement; process `Asset Request Portal`; stores Requests, Inventory, Employees, Audit Log; labelled flows. `dfd-level1.mmd`: sub-processes 1.0–5.0 with the same stores. `flowchart.mmd`: all 12 transitions as decisions, including the reject/hold/cancel/return side paths.

- [ ] **Step 4: Render PNGs**

Add `package.json` with a `render` script calling `mmdc` for all four files into `diagrams/png/`. Install with:
```
$env:PUPPETEER_SKIP_DOWNLOAD='1'
$env:PUPPETEER_EXECUTABLE_PATH="$env:LOCALAPPDATA\ms-playwright\chromium_headless_shell-1243\chrome-headless-shell-win64\chrome-headless-shell.exe"
& 'B:\Default Project\npm.cmd' install --save-dev @mermaid-js/mermaid-cli
& 'B:\Default Project\npm.cmd' run render
```
If `mmdc` cannot start Chromium, render each `.mmd` through `https://mermaid.ink/img/<base64>` and save the returned PNG instead; record which route was used in `diagrams/README.md`.

- [ ] **Step 5: Verify and commit**

Run the check → PASS. Commit: `git add diagrams package.json package-lock.json tools/verify-diagrams.js && git commit -m "feat: ER, DFD and flowchart diagrams"`.

---

### Task 4: Postman collection with saved mock examples and tests

**Files:**
- Create: `postman/Asset-Request-Portal.postman_collection.json`, `postman/README.md`, `tools/verify-collection.js`

**Interfaces:**
- Consumes: status names and entity fields from `workflow/workflow.json` and the spec's endpoint table.
- Produces: collection v2.1 with variable `baseUrl`; folders `00 Auth`, `01 Requests (happy path)`, `02 Validation & errors`, `03 Assets & audit`; 14 requests. Consumed by Task 5.

- [ ] **Step 1: Write the failing collection check**

`tools/verify-collection.js` — parse the collection; assert `info.schema` is a v2.1 schema, 14 top-level item requests exist across the four named folders, the `baseUrl` variable exists, and every request has at least one entry in `response` with a numeric `code` and a non-empty `script.exec` containing `pm.test`. Assert a 404 example exists on `GET /asset-requests/{id}`, a 422 example on `/submit`, a 403 example on `/approve`, and a 409 example on `/reserve`. Exit 1 on failure.

- [ ] **Step 2: Run it to verify it fails**

Run: `& 'B:\Default Project\node.exe' tools/verify-collection.js` → FAIL.

- [ ] **Step 3: Write the collection**

Endpoints exactly as in the spec's table. Use `{{baseUrl}}` as every request URL prefix. Saved examples must use the spec's field names (`request_id`, `status`, `catalog_item_id`, `asset_tag`, etc.) and show the correct from/to status in every response. Scripts assert status code and at least one body field. `postman/README.md` documents import, mock publishing and the `baseUrl` variable.

- [ ] **Step 4: Verify and commit**

Run the check → PASS. Commit: `git add postman tools/verify-collection.js && git commit -m "feat: Postman collection with mock examples and tests"`.

---

### Task 5: Publish the Postman mock, run it in Postman online, capture screenshots

**Files:**
- Create: `evidence/postman/*.png`, `evidence/README.md` (mock URL + test date + run summary)

**Interfaces:**
- Consumes: `postman/Asset-Request-Portal.postman_collection.json`.
- Produces: ≥6 authentic Postman screenshots and the recorded mock base URL; linked by `README.md`.

- [ ] **Step 1: Write the failing evidence check**

Add to `tools/verify-collection.js` a second mode: with `--evidence`, assert `evidence/postman/` contains ≥6 `.png` files, each with PNG magic bytes, and that `evidence/README.md` contains `https://` and a mock-server id. Exit 1 on failure.

- [ ] **Step 2: Run it to verify it fails**

Run: `& 'B:\Default Project\node.exe' tools/verify-collection.js --evidence` → FAIL (no screenshots).

- [ ] **Step 3: Import the collection into Postman web**

In the signed-in Postman tab: import the collection file via the Import dialog. Verify the four folders and 14 requests appear in the sidebar snapshot.

- [ ] **Step 4: Publish a mock server**

Open the collection's `...` menu → "Mock collection" → name it `Asset Request Portal Mock` → create. Copy the generated mock URL. Set the collection variable `baseUrl` to that URL and save. Record the URL and date in `evidence/README.md`.

- [ ] **Step 5: Run the requests and capture screenshots**

Send the happy-path requests in order (`login`, `users/me`, create, submit, approve, reserve, handover, complete) plus the four error examples. For at least six responses, focus the tab and call `tools.browser.screenshot`, then `tools.browser.files.get` to copy each capture into `evidence/postman/` with descriptive names (`01-login-200.png`, `02-create-201.png`, `07-handover-200.png`, `10-reserve-409.png`, etc.). Finally run the collection and capture the run summary showing pass counts. Take a snapshot before each capture to confirm the Postman URL is present.

- [ ] **Step 6: Verify and commit**

Run `tools/verify-collection.js --evidence` → PASS. Commit: `git add evidence tools/verify-collection.js && git commit -m "evidence: Postman mock test screenshots"`. If free-tier mock publishing is blocked, record the blocker in `evidence/README.md`, use execution approach B for this task only, and say so explicitly in the final report — never fabricate screenshots.

---

### Task 6: Runnable reference API server

**Files:**
- Create: `server/server.js`, `server/README.md`, `tools/verify-server.js`

**Interfaces:**
- Consumes: entity field names and endpoint list from the spec.
- Produces: `server/server.js` exporting `createServer()` and listening on `127.0.0.1:8787` when run directly; same 14 routes with in-memory state.

- [ ] **Step 1: Write the failing server test**

`tools/verify-server.js` — start `server/server.js` as a child process, poll `GET /api/v1/assets/catalog` until ready, then assert: `POST /auth/login` returns 200 + `token`; `POST /asset-requests` returns 201 + `request_id`; `POST /asset-requests/req-1/submit` with no justification returns 422; `POST /asset-requests/req-1/approve` returns 200 with `status: "IT Review"`; `POST /asset-requests/req-1/reserve` when stock is zero returns 409; `GET /asset-requests/nope` returns 404. Kill the child process in `finally`. Exit 1 on any failure.

- [ ] **Step 2: Run it to verify it fails**

Run: `& 'B:\Default Project\node.exe' tools/verify-server.js` → FAIL (server missing).

- [ ] **Step 3: Implement the server**

Use only Node's `http` module. In-memory arrays seeded with three catalog items, two employees and one request. Implement the 14 routes from the spec with exact status codes and JSON bodies matching the Postman examples. No external packages.

- [ ] **Step 4: Verify and commit**

Run the test → PASS. Commit: `git add server tools/verify-server.js && git commit -m "feat: runnable reference API server"`.

---

### Task 7: Create the workflow in Jira and capture evidence

**Files:**
- Create: `workflow/jira-setup-notes.md`, `evidence/jira/*.png`

**Interfaces:**
- Consumes: `workflow/jira-workflow.xml` and `workflow/workflow.json`.
- Produces: Jira-side evidence and a plain record of what was actually created; linked from `README.md`.

- [ ] **Step 1: Write the failing evidence check**

Add to `tools/verify-workflow.js` a `--jira` mode: assert `workflow/jira-setup-notes.md` contains a project key or the literal `NO_ADMIN_ACCESS`, and `evidence/jira/` contains ≥1 PNG with PNG magic bytes. Exit 1 on failure.

- [ ] **Step 2: Run it to verify it fails**

Run: `& 'B:\Default Project\node.exe' tools/verify-workflow.js --jira` → FAIL.

- [ ] **Step 3: Inspect Jira rights and act**

In the signed-in Jira tab, open the project list and check whether workflow administration is available. If yes: import `jira-workflow.xml` into a project (or edit the default scheme to match the 11 statuses), create one demo issue for the happy path and one for the reject path, move each through its states, and screenshot the workflow editor and the issues. If no: create a single documentation issue and attach the XML, screenshot it, and write `NO_ADMIN_ACCESS` in the notes with the exact limitation. Never claim creation that did not happen.

- [ ] **Step 4: Verify and commit**

Run the `--jira` check → PASS. Commit: `git add workflow evidence/jira tools/verify-workflow.js && git commit -m "feat: Jira workflow setup and evidence"`.

---

### Task 8: Finalise README and push to GitHub

**Files:**
- Modify: `README.md`

**Interfaces:**
- Consumes: outputs of Tasks 1–7.
- Produces: pushed `main` branch on `Nagy420/Enterprise-Arch`; verified by GitHub API.

- [ ] **Step 1: Write the final README**

Include: purpose, the 11-state lifecycle in one line, embedded diagram PNGs (`diagrams/png/er.png`, `dfd-level0.png`, `dfd-level1.png`, `flowchart.png`), a link to the Jira workflow descriptor and Jira evidence, the API endpoint table, the Postman collection and mock URL, embedded evidence screenshots, how to run the reference server, and a short "Verification" section listing the four check commands.

- [ ] **Step 2: Run all checks and the secret scan**

Run all four verification commands (structure, workflow, diagrams, collection + `--evidence`, server, `--jira`). Then scan staged file names and contents for `token`, `password`, `.env`, `credential` (excluding README prose explaining that no secrets are stored) and confirm no secrets are present.

- [ ] **Step 3: Commit and push**

`git add -A && git commit -m "docs: finalise README and verification"`. Push:
```
& 'C:\Program Files\Git\bin\git.exe' -c http.sslBackend=schannel push -u origin main
```
If authentication is unavailable, open the signed-in GitHub tab and use "Add file → Upload files" to add the repository contents, then record the exact blocker. Do not paste credentials into any file.

- [ ] **Step 4: Verify on GitHub**

Fetch `https://api.github.com/repos/Nagy420/Enterprise-Arch/contents/README.md` and `.../contents/evidence/postman` and confirm the README content and at least six evidence PNGs are present in the default branch. Report the live repo URL and the file count.
