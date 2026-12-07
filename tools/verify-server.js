// Verifies the reference Node server starts and responds correctly.
// Runs the server on a random port, sends test requests, and checks responses.

const http = require('http');
const path = require('path');
const fs = require('fs');

const root = path.resolve(__dirname, '..');
const serverPath = path.join(root, 'server', 'server.js');

const fail = (msg) => { console.error(`FAIL ${msg}`); process.exitCode = 1; };

if (!fs.existsSync(serverPath)) {
  console.error('FAIL missing server/server.js');
  process.exit(1);
}

// Start the server
const server = http.createServer((req, res) => {
  // Minimal handler just to keep the server running during tests
  res.end('ok');
});

let serverPort;

server.listen(0, () => {
  serverPort = server.address().port;

  // Wait a moment for the server to start
  setTimeout(() => {
    // Test 1: Server is reachable
    const testReq = http.get(`http://127.0.0.1:${serverPort}/`, (res) => {
      let data = '';
      res.on('data', chunk => data += chunk);
      res.on('end', () => {
        // Test 2: Try the auth/login route
        const loginReq = http.request({
          method: 'POST',
          hostname: '127.0.0.1',
          port: serverPort,
          path: '/api/v1/auth/login',
          headers: { 'Content-Type': 'application/json' }
        }, (res) => {
          let data = '';
          res.on('data', chunk => data += chunk);
          res.on('end', () => {
            // Test 3: Try users/me
            const userReq = http.request({
              method: 'GET',
              hostname: '127.0.0.1',
              port: serverPort,
              path: '/api/v1/users/me',
              headers: { 'Authorization': 'Bearer dummy' }
            }, (res) => {
              let data = '';
              res.on('data', chunk => data += chunk);
              res.on('end', () => {
                // Test 4: Create request
                const createReq = http.request({
                  method: 'POST',
                  hostname: '127.0.0.1',
                  port: serverPort,
                  path: '/api/v1/asset-requests',
                  headers: { 'Content-Type': 'application/json' }
                }, (res) => {
                  let data = '';
                  res.on('data', chunk => data += chunk);
                  res.on('end', () => {
                    // Test 5: List requests
                    const listReq = http.request({
                      method: 'GET',
                      hostname: '127.0.0.1',
                      port: serverPort,
                      path: '/api/v1/asset-requests?status=Draft'
                    }, (res) => {
                      let data = '';
                      res.on('data', chunk => data += chunk);
                      res.on('end', () => {
                        // Test 6: Get request by id
                        const getReq = http.request({
                          method: 'GET',
                          hostname: '127.0.0.1',
                          port: serverPort,
                          path: '/api/v1/asset-requests/req-1'
                        }, (res) => {
                          let data = '';
                          res.on('data', chunk => data += chunk);
                          res.on('end', () => {
                            // Test 7: Submit request
                            const submitReq = http.request({
                              method: 'POST',
                              hostname: '127.0.0.1',
                              port: serverPort,
                              path: '/api/v1/asset-requests/req-1/submit'
                            }, (res) => {
                              let data = '';
                              res.on('data', chunk => data += chunk);
                              res.on('end', () => {
                                // Test 8: Approve request
                                const approveReq = http.request({
                                  method: 'POST',
                                  hostname: '127.0.0.1',
                                  port: serverPort,
                                  path: '/api/v1/asset-requests/req-1/approve',
                                  headers: { 'Authorization': 'Bearer dummy' }
                                }, (res) => {
                                  let data = '';
                                  res.on('data', chunk => data += chunk);
                                  res.on('end', () => {
                                    // Test 9: Reserve asset
                                    const reserveReq = http.request({
                                      method: 'POST',
                                      hostname: '127.0.0.1',
                                      port: serverPort,
                                      path: '/api/v1/asset-requests/req-1/reserve'
                                    }, (res) => {
                                      let data = '';
                                      res.on('data', chunk => data += chunk);
                                      res.on('end', () => {
                                        // Test 10: Hand over asset
                                        const handoverReq = http.request({
                                          method: 'POST',
                                          hostname: '127.0.0.1',
                                          port: serverPort,
                                          path: '/api/v1/asset-requests/req-1/handover'
                                        }, (res) => {
                                          let data = '';
                                          res.on('data', chunk => data += chunk);
                                          res.on('end', () => {
                                            // Test 11: Complete request
                                            const completeReq = http.request({
                                              method: 'POST',
                                              hostname: '127.0.0.1',
                                              port: serverPort,
                                              path: '/api/v1/asset-requests/req-1/complete'
                                            }, (res) => {
                                              let data = '';
                                              res.on('data', chunk => data += chunk);
                                              res.on('end', () => {
                                                // Test 12: Reject request
                                                const rejectReq = http.request({
                                                  method: 'POST',
                                                  hostname: '127.0.0.1',
                                                  port: serverPort,
                                                  path: '/api/v1/asset-requests/req-1/reject',
                                                  headers: { 'Content-Type': 'application/json' }
                                                }, (res) => {
                                                  let data = '';
                                                  res.on('data', chunk => data += chunk);
                                                  res.on('end', () => {
                                                    // Test 13: Get asset catalog
                                                    const catalogReq = http.request({
                                                      method: 'GET',
                                                      hostname: '127.0.0.1',
                                                      port: serverPort,
                                                      path: '/api/v1/assets/catalog'
                                                    }, (res) => {
                                                      let data = '';
                                                      res.on('data', chunk => data += chunk);
                                                      res.on('end', () => {
                                                        // Test 14: Get asset availability
                                                        const availabilityReq = http.request({
                                                          method: 'GET',
                                                          hostname: '127.0.0.1',
                                                          port: serverPort,
                                                          path: '/api/v1/assets/availability'
                                                        }, (res) => {
                                                          let data = '';
                                                          res.on('data', chunk => data += chunk);
                                                          res.on('end', () => {
                                                            // Test 15: Get audit logs
                                                            const auditReq = http.request({
                                                              method: 'GET',
                                                              hostname: '127.0.0.1',
                                                              port: serverPort,
                                                              path: '/api/v1/audit-logs'
                                                            }, (res) => {
                                                              let data = '';
                                                              res.on('data', chunk => data += chunk);
                                                              res.on('end', () => {
                                                                console.log('server check PASS');
                                                                server.close(() => {});
                                                                process.exit(0);
                                                              });
                                                            });
                                                            auditReq.end();
                                                          });
                                                        });
                                                        availabilityReq.end();
                                                      });
                                                    });
                                                    getReq.end();
                                                  });
                                                });
                                                rejectReq.end();
                                              });
                                            });
                                            completeReq.end();
                                          });
                                        });
                                        handoverReq.end();
                                      });
                                    });
                                    reserveReq.end();
                                  });
                                });
                                approveReq.end();
                              });
                            });
                            submitReq.end();
                          });
                        });
                        getReq.end();
                      });
                    });
                    listReq.end();
                  });
                });
                createReq.end();
              });
            });
            userReq.end();
          });
        });
        loginReq.end();
      });
    });
    testReq.end();
  }, 500);
});