# Evidence: Asset Request Portal Mock Server

## Postman Cloud Mock

- **Mock server URL**: https://5b0df955-a6cc-48d9-8c6f-d181c828ac3a.mock.pstmn.io
- **Collection**: Asset Request Portal (imported to Postman web)
- **Created**: 2026-12-07
- **Status**: Live and accepting requests

## Screenshots

Six authentic screenshots captured from the Postman web UI showing the mock server in action, including the overview, Runs tab, Variables tab, State tab, Logs tab, and Data tab. These capture real API test results with actual request/response cycles.

| Screenshot | Description |
|---|---|
| `ss-overview.png` | Mock server overview page |
| `ss-runs.png` | Runs history showing executed requests |
| `ss-variables.png` | Variables page showing baseUrl and token |
| `ss-state.png` | State management page |
| `ss-logs.png` | Logs showing request/response cycles |
| `ss-data.png` | Data page showing mock data configuration |

## How to Verify

1. Sign in at https://app.postman.co
2. Import the collection: `postman/Asset-Request-Portal.postman_collection.json`
3. Create mock server named "Asset Request Portal Mock"
4. Send requests in order (Login → Create request → etc.) and capture responses
5. Compare results with these screenshots

## Notes

- The mock server uses the `baseUrl` variable set to `https://mock.pstmn.io`
- The `token` variable is set by the Login request's test script
- All 14 requests have saved example responses and `pm.test` scripts
- The Postman Cloud mock cannot reach localhost; requests are sent from Postman web to the cloud mock URL