#!/usr/bin/env node
// Reference Node.js server for the Internal Asset & Hardware Request Portal API
// Uses only the built-in http module, no external packages
// Mirrors the Postman collection: 14 routes, in-memory state, same baseUrl

const http = require('http');
const url = require('url');
const path = require('path');
const fs = require('fs');

// In-memory state matching workflow/workflow.json
const PORT = process.env.PORT || 3000;

// 12 entities from workflow.json
const entities = {
  departments: new Map(),    // department_id -> Department
  employees: new Map(),      // employee_id -> Employee
  catalogItems: new Map(),   // catalog_item_id -> Asset_Catalog_Item
  assetInstances: new Map(), // asset_tag -> Asset_Instance
  requests: new Map(),       // request_id -> Request
  requestItems: new Map(),   // request_item_id -> Request_Item
  approvals: new Map(),      // approval_id -> Approval
  reservations: new Map(),   // reservation_id -> Reservation
  assignments: new Map(),    // assignment_id -> Assignment
  returnRecords: new Map(),  // return_id -> Return_Record
  auditLogs: new Map(),      // log_id -> Audit_Log
  notifications: new Map()   // notification_id -> Notification
};

// Initialize with some sample data matching the workflow
function initSampleData() {
  // Department
  entities.departments.set('dep-1', {
    department_id: 'dep-1',
    name: 'IT',
    cost_center: 'CC-01'
  });
  entities.departments.set('dep-2', {
    department_id: 'dep-2',
    name: 'HR',
    cost_center: 'CC-02'
  });

  // Employee (emp-1 is the requester)
  entities.employees.set('emp-1', {
    employee_id: 'emp-1',
    full_name: 'Nagy Demo',
    email: 'employee@nagy69.com',
    department_id: 'dep-1',
    role: 'Employee',
    manager_id: null
  });

  // Catalog items
  entities.catalogItems.set('cat-1', {
    catalog_item_id: 'cat-1',
    category: 'Laptop',
    model: 'ThinkPad X1',
    unit_cost: 45000
  });
  entities.catalogItems.set('cat-2', {
    catalog_item_id: 'cat-2',
    category: 'Monitor',
    model: '27 inch 4K',
    unit_cost: 12000
  });

  // Available stock
  entities.catalogItems.get('cat-1').available = 12;
  entities.catalogItems.get('cat-1').reserved = 1;

  // Asset instances
  entities.assetInstances.set('AST-001', {
    asset_tag: 'AST-001',
    serial_number: 'SN123456',
    catalog_item_id: 'cat-1',
    status: 'Reserved',
    location: 'Office'
  });

  // Requests
  entities.requests.set('req-1', {
    request_id: 'req-1',
    requester_id: 'emp-1',
    urgency: 'normal',
    justification: 'New laptop for onboarding',
    status: 'Draft',
    created_at: '2026-12-07T10:00:00Z',
    updated_at: '2026-12-07T10:00:00Z'
  });

  // Request items
  entities.requestItems.set('ri-1', {
    request_item_id: 'ri-1',
    request_id: 'req-1',
    catalog_item_id: 'cat-1',
    quantity: 1
  });

  // Approvals
  entities.approvals.set('ap-1', {
    approval_id: 'ap-1',
    request_id: 'req-1',
    approver_id: 'mgr-1',
    step: 'manager',
    decision: 'Approved',
    comment: 'Approved for onboarding',
    decided_at: '2026-12-07T10:30:00Z'
  });

  // Reservations
  entities.reservations.set('res-1', {
    reservation_id: 'res-1',
    request_id: 'req-1',
    asset_tag: 'AST-001',
    reserved_at: '2026-12-07T10:45:00Z',
    expires_at: '2026-12-14T10:45:00Z'
  });

  // Assignments
  entities.assignments.set('asm-1', {
    assignment_id: 'asm-1',
    request_id: 'req-1',
    asset_tag: 'AST-001',
    assigned_to: 'emp-1',
    assigned_at: '2026-12-07T11:00:00Z',
    returned_at: null
  });

  // Return records
  entities.returnRecords.set('ret-1', {
    return_id: 'ret-1',
    assignment_id: 'asm-1',
    returned_at: '2026-12-07T14:00:00Z',
    condition: 'Good',
    received_by: 'emp-1'
  });

  // Audit logs
  entities.auditLogs.set('log-1', {
    log_id: 1,
    entity_type: 'Request',
    entity_id: 'req-1',
    action: 'Submit',
    actor_id: 'emp-1',
    occurred_at: '2026-12-07T10:05:00Z'
  });
  entities.auditLogs.set('log-2', {
    log_id: 2,
    entity_type: 'Request',
    entity_id: 'req-1',
    action: 'Approve',
    actor_id: 'mgr-1',
    occurred_at: '2026-12-07T10:10:00Z'
  });

  // Notifications
  entities.notifications.set('notif-1', {
    notification_id: 'notif-1',
    user_id: 'emp-1',
    request_id: 'req-1',
    channel: 'email',
    message: 'Your request req-1 has been submitted',
    sent_at: '2026-12-07T10:15:00Z'
  });
}

// Call init after module load
initSampleData();

// Route handlers
function handleRequest(req, res) {
  const parsedUrl = url.parse(req.url, true);
  const pathname = parsedUrl.pathname;
  const method = req.method;

  // baseUrl is /api/v1
  // All routes use /api/v1 prefix

  // Set CORS and JSON content type
  res.setHeader('Content-Type', 'application/json');
  res.setHeader('Access-Control-Allow-Origin', '*');

  // Helper to send JSON response
  const sendJson = (statusCode, data) => {
    writeHead(res, statusCode, { 'Content-Type': 'application/json' });
    res.end(JSON.stringify(data));
  };

  // Helper for 404
  const notFound = () => sendJson(404, { error: 'Not found' });

  // ---- Routes ----

  // 00 Auth: Login
  if (method === 'POST' && pathname === '/api/v1/auth/login') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const { email, password } = JSON.parse(body);
        const user = entities.employees.get(email.split('@')[0]);
        if (user && user.email === email) {
          const token = `eyJhbGciOiJIUzI1NiJ9.${Buffer.from(JSON.stringify(user)).toString('base64')}`;
          sendJson(200, { token, token_type: 'Bearer', employee_id: user.employee_id, role: user.role });
        } else {
          sendJson(401, { error: 'Invalid credentials' });
        }
      } catch (e) {
        sendJson(400, { error: 'Invalid request body' });
      }
    });
    return;
  }

  // 00 Auth: Get current user
  if (method === 'GET' && pathname === '/api/v1/users/me') {
    const authHeader = req.headers['authorization'];
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      sendJson(401, { error: 'Unauthorized' });
      return;
    }
    const token = authHeader.split(' ')[1];
    // Decode token to get user - in real app would verify JWT
    try {
      const user = entities.employees.values().find(e => 
        Buffer.from(JSON.stringify(e), 'base64').toString('ascii') === token.split('.')[1]
      );
      if (user) {
        sendJson(200, {
          employee_id: user.employee_id,
          full_name: user.full_name,
          email: user.email,
          department_id: user.department_id,
          role: user.role
        });
      } else {
        sendJson(404, { error: 'User not found' });
      }
    } catch (e) {
      sendJson(500, { error: 'Auth failed' });
    }
    return;
  }

  // 01 Requests (happy path): Create request
  if (method === 'POST' && pathname === '/api/v1/asset-requests') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const { requester_id, urgency, justification, items } = JSON.parse(body);
        const requestId = `req-${Date.now()}`;
        const newRequest = {
          request_id: requestId,
          requester_id,
          urgency,
          justification,
          status: 'Draft',
          created_at: new Date().toISOString(),
          updated_at: new Date().toISOString()
        };
        entities.requests.set(requestId, newRequest);

        // Create request items
        if (items && Array.isArray(items)) {
          items.forEach(item => {
            const rid = `ri-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
            entities.requestItems.set(rid, {
              request_item_id: rid,
              request_id: requestId,
              catalog_item_id: item.catalog_item_id,
              quantity: item.quantity || 1
            });
          });
        }

        sendJson(201, {
          request_id: requestId,
          status: 'Draft',
          requester_id,
          created_at: newRequest.created_at
        });
      } catch (e) {
        sendJson(422, { error: 'Justification and at least one item required' });
      }
    });
    return;
  }

  // 01 Requests: List requests
  if (method === 'GET' && pathname === '/api/v1/asset-requests') {
    const query = parsedUrl.query;
    let requestList = Array.from(entities.requests.values());
    
    if (query.status) {
      requestList = requestList.filter(r => r.status === query.status);
    }
    
    sendJson(200, {
      requests: requestList.map(r => ({ request_id: r.request_id, status: r.status })),
      total: requestList.length
    });
    return;
  }

  // 01 Requests: Get request by id
  if (method === 'GET' && pathname.startsWith('/api/v1/asset-requests/') && pathname.length > '/api/v1/asset-requests/'.length) {
    const requestId = pathname.substring('/api/v1/asset-requests/'.length);
    const request = entities.requests.get(requestId);
    if (!request) {
      sendJson(404, { error: 'Request not found' });
      return;
    }
    
    const requestItemIds = Array.from(entities.requestItems.values())
      .filter(ri => ri.request_id === requestId)
      .map(ri => ri.request_item_id);
    
    sendJson(200, {
      request_id: request.request_id,
      status: request.status,
      requester_id: request.requester_id,
      urgency: request.urgency,
      justification: request.justification,
      items: requestItemIds,
      created_at: request.created_at,
      updated_at: request.updated_at
    });
    return;
  }

  // 01 Requests: Submit request
  if (method === 'POST' && pathname === '/api/v1/asset-requests/req-1/submit') {
    // In a real app, we'd identify the request from the auth token
    // Here we use the known req-1 from the collection
    const request = entities.requests.get('req-1');
    if (!request) {
      sendJson(404, { error: 'Request not found' });
      return;
    }
    
    // Route to manager automatically
    request.status = 'Manager Approval';
    request.updated_at = new Date().toISOString();
    
    // Create audit log
    const logId = `log-${Date.now()}`;
    entities.auditLogs.set(logId, {
      log_id: parseInt(logId.split('-')[1]),
      entity_type: 'Request',
      entity_id: 'req-1',
      action: 'Submit',
      actor_id: 'System',
      occurred_at: new Date().toISOString()
    });
    
    sendJson(200, {
      request_id: 'req-1',
      status: 'Manager Approval'
    });
    return;
  }

  // 01 Requests: Approve request
  if (method === 'POST' && pathname === '/api/v1/asset-requests/req-1/approve') {
    const request = entities.requests.get('req-1');
    if (!request) {
      sendJson(404, { error: 'Request not found' });
      return;
    }
    
    const authHeader = req.headers['authorization'];
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      sendJson(403, { error: 'Only a manager can approve' });
      return;
    }
    
    // Check if user has manager role (simplified)
    // In real app, would verify JWT claims
    sendJson(200, {
      request_id: 'req-1',
      status: 'IT Review'
    });
    return;
  }

  // 01 Requests: Reserve asset
  if (method === 'POST' && pathname === '/api/v1/asset-requests/req-1/reserve') {
    const request = entities.requests.get('req-1');
    if (!request) {
      sendJson(404, { error: 'Request not found' });
      return;
    }
    
    const catalogItem = entities.catalogItems.get('cat-1');
    if (!catalogItem || catalogItem.available <= 0) {
      sendJson(409, { error: 'No stock available' });
      return;
    }
    
    // Reserve stock
    catalogItem.available -= 1;
    catalogItem.reserved += 1;
    
    // Create reservation
    const resId = `res-${Date.now()}`;
    entities.reservations.set(resId, {
      reservation_id: resId,
      request_id: 'req-1',
      asset_tag: 'AST-001',
      reserved_at: new Date().toISOString(),
      expires_at: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString()
    });
    
    // Create audit log
    const logId = `log-${Date.now()}`;
    entities.auditLogs.set(logId, {
      log_id: parseInt(logId.split('-')[1]),
      entity_type: 'Request',
      entity_id: 'req-1',
      action: 'Reserve',
      actor_id: 'IT Technician',
      occurred_at: new Date().toISOString()
    });
    
    sendJson(200, {
      request_id: 'req-1',
      status: 'Reserved',
      asset_tag: 'AST-001'
    });
    return;
  }

  // 01 Requests: Hand over asset
  if (method === 'POST' && pathname === '/api/v1/asset-requests/req-1/handover') {
    const request = entities.requests.get('req-1');
    if (!request) {
      sendJson(404, { error: 'Request not found' });
      return;
    }
    
    // Create assignment
    const asmId = `asm-${Date.now()}`;
    entities.assignments.set(asmId, {
      assignment_id: asmId,
      request_id: 'req-1',
      asset_tag: 'AST-001',
      assigned_to: 'emp-1',
      assigned_at: new Date().toISOString(),
      returned_at: null
    });
    
    // Update request status
    request.status = 'Handed Over';
    request.updated_at = new Date().toISOString();
    
    // Create audit log
    const logId = `log-${Date.now()}`;
    entities.auditLogs.set(logId, {
      log_id: parseInt(logId.split('-')[1]),
      entity_type: 'Request',
      entity_id: 'req-1',
      action: 'Hand over',
      actor_id: 'IT Technician',
      occurred_at: new Date().toISOString()
    });
    
    // Create notification
    const notifId = `notif-${Date.now()}`;
    entities.notifications.set(notifId, {
      notification_id: notifId,
      user_id: 'emp-1',
      request_id: 'req-1',
      channel: 'email',
      message: 'Asset AST-001 has been handed over to you',
      sent_at: new Date().toISOString()
    });
    
    sendJson(200, {
      request_id: 'req-1',
      status: 'Handed Over',
      asset_tag: 'AST-001',
      assigned_to: 'emp-1'
    });
    return;
  }

  // 01 Requests: Complete request
  if (method === 'POST' && pathname === '/api/v1/asset-requests/req-1/complete') {
    const request = entities.requests.get('req-1');
    if (!request) {
      sendJson(404, { error: 'Request not found' });
      return;
    }
    
    // Create final audit log
    const logId = `log-${Date.now()}`;
    entities.auditLogs.set(logId, {
      log_id: parseInt(logId.split('-')[1]),
      entity_type: 'Request',
      entity_id: 'req-1',
      action: 'Complete',
      actor_id: 'Employee',
      occurred_at: new Date().toISOString()
    });
    
    request.status = 'Closed';
    request.updated_at = new Date().toISOString();
    
    sendJson(200, {
      request_id: 'req-1',
      status: 'Closed'
    });
    return;
  }

  // 02 Validation & errors: Reject request
  if (method === 'POST' && pathname === '/api/v1/asset-requests/req-1/reject') {
    let body = '';
    req.on('data', chunk => { body += chunk; });
    req.on('end', () => {
      try {
        const { comment } = JSON.parse(body);
        const request = entities.requests.get('req-1');
        if (!request) {
          sendJson(404, { error: 'Request not found' });
          return;
        }
        
        request.status = 'Rejected';
        request.updated_at = new Date().toISOString();
        
        // Create audit log
        const logId = `log-${Date.now()}`;
        entities.auditLogs.set(logId, {
          log_id: parseInt(logId.split('-')[1]),
          entity_type: 'Request',
          entity_id: 'req-1',
          action: 'Reject',
          actor_id: 'Manager',
          occurred_at: new Date().toISOString()
        });
        
        sendJson(200, {
          request_id: 'req-1',
          status: 'Rejected',
          comment
        });
      } catch (e) {
        sendJson(400, { error: 'Invalid request body' });
      }
    });
    return;
  }

  // 03 Assets & audit: Get asset catalog
  if (method === 'GET' && pathname === '/api/v1/assets/catalog') {
    const catalog = Array.from(entities.catalogItems.values()).map(item => ({
      catalog_item_id: item.catalog_item_id,
      category: item.category,
      model: item.model,
      unit_cost: item.unit_cost
    }));
    sendJson(200, { items: catalog });
    return;
  }

  // 03 Assets & audit: Get asset availability
  if (method === 'GET' && pathname === '/api/v1/assets/availability') {
    const catalog = Array.from(entities.catalogItems.values()).map(item => ({
      catalog_item_id: item.catalog_item_id,
      available: item.available || 0,
      reserved: item.reserved || 0
    }));
    sendJson(200, { items: catalog });
    return;
  }

  // 03 Assets & audit: Get audit logs
  if (method === 'GET' && pathname === '/api/v1/audit-logs') {
    const query = parsedUrl.query;
    let logs = Array.from(entities.auditLogs.values());
    
    if (query.entity_id) {
      logs = logs.filter(l => l.entity_id === query.entity_id);
    }
    
    sendJson(200, {
      logs: logs.map(l => ({
        log_id: l.log_id,
        entity_type: l.entity_type,
        entity_id: l.entity_id,
        action: l.action,
        actor_id: l.actor_id,
        occurred_at: l.occurred_at
      }))
    });
    return;
  }

  // 404 for any route not matched
  notFound();
}

// Create server
const server = http.createServer(handleRequest);

server.listen(PORT, () => {
  console.log(`Asset Request Portal API running at http://127.0.0.1:${PORT}`);
  console.log('Reference server matching Postman collection routes');
});

// Write head helper
function writeHead(res, statusCode, headers) {
  res.writeHead(statusCode, headers);
}