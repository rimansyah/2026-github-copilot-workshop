# PO Backlog Runbook (Concise)

TL;DR: Implement the Purchase Order (PO) backlog end-to-end. Start with backend service (TDD), then routes, API client, UI, tests, and documentation.

## Strict Task Sequence with Checkpoints

1. Prep & verify baseline
- Action: Start DB, apply migrations/seeds, start backend & frontend.
- Checkpoint: Baseline PR pages load and existing Requisition tests pass.

2. Backend — PO service (core business rules)
- Action: Create `backend/src/services/purchase-order-service.js` exporting:
  - `createPurchaseOrder(db, body)`
  - `listPurchaseOrders(db)`
  - `getOpenPoLines(db, poId)`
  - `submitPurchaseOrder(db, poId)`
- Requirements: payload validation, PR status must be `APPROVED`, allocation guard (allocated_qty ≤ PR remaining), transactional inserts, atomic `pr_lines.qty_allocated` update.
- Checkpoint: `backend/tests/services/purchase-order-service.test.js` green.

3. Backend — Routes
- Action: Add `backend/src/routes/purchase-order-routes.js` and wire into app.
- Endpoints: `POST /api/purchase-orders`, `POST /api/purchase-orders/:id/submit`, `GET /api/purchase-orders/:id`, `GET /api/purchase-orders/:id/open-lines`.
- Checkpoint: route integration smoke (curl or route tests) succeed.

4. PO number generation & DB safety
- Action: Implement deterministic PO number (document format) and ensure row-level locking/transactions to prevent race conditions.
- Checkpoint: concurrency/over-allocation simulation passes.

5. Frontend — API client
- Action: Add methods to `frontend/src/api.js`: `listPurchaseOrders`, `createPurchaseOrder`, `getPurchaseOrder`, `submitPurchaseOrder`, `getOpenPoLines`.
- Checkpoint: quick script or unit test confirms client calls return expected fields.

6. Frontend — UI + Router
- Action: Add `frontend/src/pages/PurchaseOrderListPage.vue`, `PurchaseOrderCreatePage.vue`, `PurchaseOrderDetailPage.vue` and router entries in `frontend/src/router/index.js`.
- UX requirement: `PO Create` lets user pick approved PR lines and enter allocation qty; inline validation surfaces backend errors.
- Checkpoint: manual UI smoke test: create PO from approved PR lines and view details.

7. Tests & CI scripts
- Action: Add `tests/e2e/po-module.spec.js` covering create→submit happy path and over-allocation rejection. Update `package.json` scripts: `test`, `test:e2e`.
- Checkpoint: Playwright E2E suite passes locally (using Docker DB seed).

8. Docs & PR
- Action: Add `docs/PO.md` or `frontend/PO-README.md` with run/seed/test instructions, API examples, validation rules. Update `docs/plan.md` Done Criteria if needed.
- Checkpoint: PR includes docs and verification steps.

## Verification Commands (examples)

Docker DB start and baseline verification:

```bash
docker compose down -v
docker compose up -d db
# start backend and frontend as per repo README
```

Unit test example (backend service):

```bash
cd backend
npm test -- backend/tests/services/purchase-order-service.test.js
```

Run Playwright E2E:

```bash
npm run test:e2e
```

## Relevant Files
- `backend/src/services/purchase-order-service.js` (new)
- `backend/src/routes/purchase-order-routes.js` (new)
- `backend/tests/services/purchase-order-service.test.js` (existing)
- `frontend/src/api.js` (extend)
- `frontend/src/pages/PurchaseOrder*.vue` (new)
- `frontend/src/router/index.js` (update)
- `tests/e2e/po-module.spec.js` (new)
- `docs/plan.md` (update if needed)

## Decisions & Assumptions
- TDD: follow existing Jest tests as the source of truth.
- Keep business logic in the service layer; routes thin.
- Use DB transactions with row-level locking for allocations.
- Recommended PO number format: `PO-YYYY-XXXX` (document in docs).

## Open Questions (quick)
1. Confirm PO number format (recommend `PO-YYYY-XXXX`).
2. Confirm CI DB port/credentials or accept docker-compose defaults.

## Acceptance Criteria
- PO service unit tests pass.
- PO API endpoints implemented and return expected payloads.
- Frontend can create and submit a PO from approved PR lines.
- Playwright E2E tests pass.
- Documentation added and PR includes run/test instructions.

