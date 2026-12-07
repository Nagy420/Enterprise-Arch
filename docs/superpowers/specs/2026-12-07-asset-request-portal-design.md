# Internal Asset & Hardware Request Portal — Design

Date: 2026-12-07
Status: **awaiting approval**
Target repo: `https://github.com/Nagy420/Enterprise-Arch` (public, empty, default branch `main`)
Jira site: `https://nagy69.atlassian.net`

## Intent and why

The partner wants a complete, presentable package for an internal portal where an employee
requests hardware (laptop, monitor, phone, dock, headset), a manager approves it, IT verifies
stock and hands over a tagged asset, and the request closes with a full audit trail. The package
must demonstrate the system four ways: a working Jira workflow, three complementary diagrams
(ER, DFD, flowchart), a REST API exercised in Postman online with screenshots of the results,
and all artifacts pushed to GitHub.

Success = a reviewer can open the repo and immediately understand the process, the data, the
API, and see evidence that the API was actually tested.

## Goals

- One consistent domain model used by the workflow, all three diagrams, and the API.
- A Jira workflow that can be imported/created on the partner's Jira site, with statuses,
  transitions, conditions, and a small set of demo issues showing each path.
- Three diagrams rendered as Mermaid source **and** PNG (ER, DFD level 0 + level 1, flowchart).
- A Postman collection covering the happy path and key failures, published as a Postman Cloud
  mock so it runs from Postman's web app with no local server.
- Screenshot images of real Postman test results (response body + status + test summary),
  committed to the repo and linked from the README.
- Everything committed and pushed to `Nagy420/Enterprise-Arch`.

## Non-goals

- No production backend, no database server, no UI implementation. The in-repo Node server is a
  thin runnable reference only; the tested API is the Postman mock.
- No real SSO, email, Slack, or HR integration — these appear as external entities in the DFD.
- No Jira automation rules beyond workflow transitions and validators expressible in the
  importable workflow descriptor.

## Anti-goals (what would make this a failure)

- Diagrams that contradict each other or the API field names.
- Postman "screenshots" that are hand-drawn or fabricated rather than captured from the app.
- A Jira workflow that exists only as a picture, with nothing importable or demonstrable.
- Pushing secrets, tokens, or `.env` files to the public repo.

## Constraints

- Work happens under `B:\Default Project\New folder\asset-request-portal`; the project root
  `B:\Default Project` cannot take new folders.
- Node is available as `B:\Default Project\node.exe`; Git at
  `C:\Program Files\Git\bin\git.exe`; no global git identity is configured.
- Postman desktop is not installed. Postman web is at `app.postman.co` and requires the partner
  to sign in. Postman web requests originate in Postman's cloud, so a localhost API is not
  reachable unless a desktop agent or tunnel is used.
- Jira and GitHub both require the partner to sign in; credentials are never requested here.
- Jira Cloud workflow *editing* may require site-admin rights. If the account cannot create
  workflows, the deliverable remains an importable workflow XML plus demo issues, and this is
  reported plainly rather than claimed as "created in Jira".

## Approaches considered

- **A — Postman Cloud Mock (chosen).** Define the collection with saved example responses,
  publish it as a Postman mock server, run the collection in Postman online, screenshot the
  response panels and the run summary. No install, no tunnel, genuinely inside Postman.
  Trade-off: responses come from documented examples rather than a live database; free mock
  servers have call quotas, so the run is kept small.
- **B — Real local API + Postman Desktop Agent.** More faithful (real responses), but needs an
  extra agent install and a constantly running local server; screenshots depend on local state.
- **C — Local API + Newman CLI + HTML report.** Fully scriptable, but the evidence is a command
  line report, not Postman, which is what the partner asked to see.

B and C were rejected because the partner explicitly chose A. The local reference server is
still included in the repo for completeness, but it is not the tested target.

## The design

### Domain model (shared by every artifact)

| Entity | Key fields |
| --- | --- |
| Department | `department_id`, `name`, `cost_center` |
| Employee | `employee_id`, `full_name`, `email`, `department_id`, `role`, `manager_id` |
| Asset_Catalog_Item | `catalog_item_id`, `category`, `model`, `specs`, `unit_cost` |
| Asset_Instance | `asset_tag`, `serial_number`, `catalog_item_id`, `status`, `location` |
| Request | `request_id`, `requester_id`, `urgency`, `justification`, `status`, `created_at`, `updated_at` |
| Request_Item | `request_item_id`, `request_id`, `catalog_item_id`, `quantity` |
| Approval | `approval_id`, `request_id`, `approver_id`, `step`, `decision`, `comment`, `decided_at` |
| Reservation | `reservation_id`, `request_id`, `asset_tag`, `reserved_at`, `expires_at` |
| Assignment | `assignment_id`, `request_id`, `asset_tag`, `assigned_to`, `assigned_at`, `returned_at` |
| Return_Record | `return_id`, `assignment_id`, `returned_at`, `condition`, `received_by` |
| Audit_Log | `log_id`, `entity_type`, `entity_id`, `action`, `actor_id`, `occurred_at` |
| Notification | `notification_id`, `user_id`, `request_id`, `channel`, `message`, `sent_at` |

Relationships: Department 1—N Employee; Employee 1—N Request (requester) and 1—N Employee
(self-referencing manager); Request 1—N Request_Item, 1—N Approval, 1—1 Reservation, 1—1
Assignment; Asset_Catalog_Item 1—N Request_Item and 1—N Asset_Instance; Asset_Instance 1—1
Reservation and 1—1 Assignment; Assignment 1—1 Return_Record. Every mutating action writes an
Audit_Log row and may write a Notification.

### Jira workflow

Statuses: `Draft`, `Submitted`, `Manager Approval`, `IT Review`, `Reserved`, `On Hold`,
`Handed Over`, `Closed`, plus terminal side states `Rejected`, `Cancelled`, `Returned`.

Transitions (with guard/validator noted):
1. `Create Draft` (initial) — requester only.
2. `Submit` Draft → Submitted — justification and at least one request item required.
3. `Route to manager` (automatic) Submitted → Manager Approval — the submit action places the
   request in the approver's queue.
4. `Approve` Manager Approval → IT Review — approver role; comment optional.
5. `Reject` Manager Approval → Rejected — comment required.
6. `Reserve asset` IT Review → Reserved — stock available; creates Reservation (post-function
   represented in the workflow descriptor and in the API).
7. `Place on hold` IT Review → On Hold — out of stock; comment required.
8. `Resume` On Hold → IT Review — stock replenished.
9. `Hand over` Reserved → Handed Over — asset tag must be recorded; creates Assignment.
10. `Complete` Handed Over → Closed — requester confirms.
11. `Cancel` Draft/Submitted → Cancelled — before approval only.
12. `Return asset` Closed → Returned — creates Return_Record; asset status becomes `returned`.

**Decision (builder's call):** `Manager Approval` is a real waiting state, not a label on the
approve action. Submit auto-routes into it; a separate `Approve` transition moves it out. The
workflow JSON therefore contains 12 transitions, and the flowchart shows 12.

Deliverables: a Jira workflow XML descriptor (importable) and a JSON workflow spec used to
generate it and the flowchart, so the three stay in sync. Demo issues (one per major path) will
be created only if the signed-in account permits it; otherwise the repo includes their JSON.

### Diagrams

- **ER diagram** — all 12 entities above, PK/FK marked, cardinality labels, clustered around
  Request and Asset_Instance.
- **DFD level 0** — external entities Employee, Manager, IT Technician, HR Identity,
  Notification service, Procurement; one process `Asset Request Portal`; data stores Requests,
  Inventory, Employees, Audit Log; labelled data flows.
- **DFD level 1** — five sub-processes: 1.0 Submit & validate, 2.0 Route approval, 3.0 Check &
  reserve stock, 4.0 Hand over & return, 5.0 Notify & audit — with the same stores.
- **Flowchart** — the 12 transitions as decision diamonds, including reject/hold/cancel/return
  side paths, drawn from the workflow JSON.

All Mermaid sources live in `diagrams/` and are rendered to `diagrams/png/` with the mermaid
CLI. The README embeds the PNGs.

### API and Postman

Base path `/api/v1`. Endpoints (all represented as saved mock examples):

| Method | Path | Purpose |
| --- | --- | --- |
| POST | `/auth/login` | issue token |
| GET | `/users/me` | current employee + role |
| POST | `/asset-requests` | create draft request — 201 |
| GET | `/asset-requests` | list with `status` filter — 200 |
| GET | `/asset-requests/{id}` | single request — 200 / 404 |
| POST | `/asset-requests/{id}/submit` | submit — 200 / 422 if no justification |
| POST | `/asset-requests/{id}/approve` | manager → IT review — 200 / 403 |
| POST | `/asset-requests/{id}/reject` | reject — 200 / 422 if no comment |
| POST | `/asset-requests/{id}/reserve` | reserve stock — 200 / 409 out of stock |
| POST | `/asset-requests/{id}/handover` | record assignment — 200 |
| POST | `/asset-requests/{id}/complete` | close — 200 |
| GET | `/assets/catalog` | catalog — 200 |
| GET | `/assets/availability` | stock levels — 200 |
| GET | `/audit-logs` | audit trail — 200 |

Collection structure: folders `00 Auth`, `01 Requests (happy path)`, `02 Validation & errors`,
`03 Assets & audit`. Each request has a saved example response and a small `pm.test` script
(status code, JSON shape, key field value). A collection-level variable `baseUrl` holds the
mock server URL.

Flow: sign in to Postman web → import `postman/Asset-Request-Portal.postman_collection.json` →
publish a mock server from the collection → set `baseUrl` to the mock URL → run the collection →
run the happy-path folder again with the run summary visible → screenshot each response panel and
the run summary into `evidence/postman/*.png`. Screenshots are captured from the actual Postman
web app using the in-app browser, then copied into the repo.

### Reference server and repo layout

`server/` contains a dependency-free Node HTTP server with the same routes and in-memory data,
plus a short README explaining how to run it. It is not used for the Postman evidence.

```
Enterprise-Arch/
  README.md
  docs/superpowers/specs/2026-12-07-asset-request-portal-design.md
  workflow/jira-workflow.xml
  workflow/workflow.json
  diagrams/*.mmd
  diagrams/png/*.png
  postman/Asset-Request-Portal.postman_collection.json
  postman/README.md
  evidence/postman/*.png
  server/server.js
  server/README.md
  schema/ (ER source + generated SQL DDL, optional)
```

## What is left to the builder

- Exact Jira project key and whether the signed-in account can edit workflows — discovered
  after sign-in; if not possible, the importable XML is the deliverable.
- Postman account availability and free-tier mock quota — discovered after sign-in; if mock
  publishing is blocked, fall back to B for the evidence and say so explicitly.
- Git push credentials — partner signs in to GitHub; if push remains blocked, leave a clean
  local commit ready and hand over the exact push commands.
- Visual polish of the diagrams (layout, colours) is the builder's call as long as labels match
  the model above.
