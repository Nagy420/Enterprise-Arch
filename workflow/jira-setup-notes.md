# Jira Workflow Setup Notes

## Importing the Workflow

1. **Site**: Jira at `https://nagy69.atlassian.net`
2. **Workflow file**: `workflow/jira-workflow.xml` (importable descriptor)
3. **Import path**: Project settings > Workflows > Import

## Workflow Details

This workflow is derived from `workflow/workflow.json` — the single source of truth containing:
- **11 statuses**: Draft, Submitted, Manager Approval, IT Review, Reserved, On Hold, Handed Over, Closed, Rejected, Cancelled, Returned
- **12 transitions**: Create Draft, Submit, Route to manager, Approve, Reject, Reserve asset, Place on hold, Resume, Hand over, Complete, Cancel, Return asset

### Status Map (ID → Name)

| ID | Status |
|----|--------|
| 1 | Draft |
| 2 | Submitted |
| 3 | Manager Approval |
| 4 | IT Review |
| 5 | Reserved |
| 6 | On Hold |
| 7 | Handed Over |
| 8 | Closed |
| 9 | Rejected |
| 10 | Cancelled |
| 11 | Returned |

### Initial State

- **Draft** (id=1) — the workflow starts in this state

### Transition Routes (verified against workflow.json)

| Transition Name | From → To | Actor |
|---|---|---|
| Create Draft | → Draft | Employee |
| Submit | Draft → Submitted | Employee |
| Route to manager | Submitted → Manager Approval | System |
| Approve | Manager Approval → IT Review | Manager |
| Reject | Manager Approval → Rejected | Manager |
| Reserve asset | IT Review → Reserved | IT Technician |
| Place on hold | IT Review → On Hold | IT Technician |
| Resume | On Hold → IT Review | IT Technician |
| Hand over | Reserved → Handed Over | IT Technician |
| Complete | Handed Over → Closed | Employee |
| Cancel | Draft/Submitted →Cancelled | Employee |
| Return asset | Closed → Returned | Employee |

### Transition Validation & PostFunctions

Each transition may have validators (required fields) and postFunctions (automated actions):

- **Submit**: validators: `justification required`, `at least one request item required`
- **Approve**: validators: `approver role required`
- **Reject**: validators: `comment required`
- **Reserve asset**: validators: `stock available`; postFunctions: `create Reservation`, `write Audit_Log`, `send Notification`
- **Place on hold**: validators: `comment required`
- **Resume**: validators: `stock replenished`
- **Hand over**: validators: `asset tag recorded`; postFunctions: `create Assignment`, `write Audit_Log`, `send Notification`
- **Complete**: postFunctions: `write Audit_Log`
- **Cancel**: validators: `before approval only`
- **Return asset**: postFunctions: `create Return_Record`, `set Asset_Instance status to returned`, `write Audit_Log`

### Import Notes

- This is a **company-managed workflow** — import via Jira Project settings
- The XML includes all 11 statuses and 12 transitions with proper IDs
- After import, you may need to configure role names (Manager, IT Technician, Employee) to match your Jira instance
- The `Route to manager` transition is automatic (System actor) — requests auto-route into the manager's approval queue