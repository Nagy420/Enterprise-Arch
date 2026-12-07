# Postman collection

`Asset-Request-Portal.postman_collection.json` is a Postman v2.1 collection with 14 requests in four folders:

- `00 Auth` — login and current employee
- `01 Requests (happy path)` — create, list, get, submit, approve, reserve, hand over, complete
- `02 Validation & errors` — reject (with comment)
- `03 Assets & audit` — catalog, availability, audit log

Each request has one or more **saved example responses** and a small `pm.test` script. The examples include the failure paths as well: 404 on get-by-id, 422 on submit, 403 on approve and 409 on reserve. That makes the collection publishable as a Postman mock server, which is how the evidence screenshots were produced — Postman web sends requests from its cloud and cannot reach a localhost server.

## Using it online

1. Sign in at https://app.postman.co.
2. Import the collection (Import → upload this JSON file).
3. In the collection menu choose **Mock collection**, name it `Asset Request Portal Mock`, and create it.
4. Copy the generated mock URL into the collection variable `baseUrl` (the variable named `token` is set by the Login request's test script).
5. Send the requests in folder order, or run the collection, and capture the responses.

The live mock URL and the screenshot date are recorded in `evidence/README.md`; the captured responses are in `evidence/postman/`.

Validate the collection locally with `npm run verify:collection`.
