# PO + GR Backlog Runbook (Concise)

TL;DR: Implement participant backlog in this order: docs alignment, PO delivery, GR delivery, integrated tests, and final verification.

## Strict Task Sequence with Checkpoints

1. Docs-first alignment
- Action: Update plan, repository instructions, and this runbook to the same PO + GR scope.
- Checkpoint: Scope, endpoint list, and checklist wording are consistent across docs.

2. Prep & verify baseline
- Action: Start DB, apply migrations/seeds, start backend & frontend.
- Checkpoint: Baseline PR pages load and existing Requisition tests pass.

3. Backend — PO service (core business rules)
- Action: Create `backend/src/services/purchase-order-service.js` exporting:
  - `createPurchaseOrder(db, body)`
  - `listPurchaseOrders(db)`
  - `getOpenPoLines(db, poId)`
  - `submitPurchaseOrder(db, poId)`
- Requirements: payload validation, PR status must be `APPROVED`, allocation guard (allocated_qty ≤ PR remaining), transactional inserts, atomic `pr_lines.qty_allocated` update.
- Checkpoint: `backend/tests/services/purchase-order-service.test.js` green.

4. Backend — PO routes
- Action: Add `backend/src/routes/purchase-order-routes.js` and wire into app.
- Endpoints: `POST /api/purchase-orders`, `POST /api/purchase-orders/:id/submit`, `GET /api/purchase-orders/:id`, `GET /api/purchase-orders/:id/open-lines`.
- Checkpoint: route integration smoke (curl or route tests) succeed.

5. Backend — GR service and routes
- Action: Create `backend/src/services/goods-receipt-service.js` and `backend/src/routes/goods-receipt-routes.js`, then wire into app.
- Endpoints: `GET /api/goods-receipts`, `POST /api/goods-receipts`, `POST /api/goods-receipts/:id/post`, `GET /api/goods-receipts/:id`.
- Requirements: payload validation, receipt guard (received_qty ≤ PO line open qty), status guard (`DRAFT -> POSTED`), transactional quantity updates.
- Checkpoint: GR service tests and route smoke checks pass.

6. PO number generation & DB safety
- Action: Implement deterministic PO number (document format) and ensure row-level locking/transactions to prevent race conditions.
- Checkpoint: concurrency/over-allocation simulation passes.

7. Frontend — API client
- Action: Add methods to `frontend/src/api.js` for PO and GR endpoints.
- Checkpoint: quick script or unit test confirms client calls return expected fields.

8. Frontend — UI + Router
- Action: Add PO pages and GR pages, then wire router/navigation entries in `frontend/src/router/index.js` and `frontend/src/App.vue`.
- UX requirements:
  - PO create lets user pick approved PR lines and enter allocation qty.
  - GR create lets user pick PO open lines and enter received qty.
  - Inline validation surfaces backend errors.
- Checkpoint: manual smoke test for PR -> PO -> GR flow and details.

9. Tests & CI scripts
- Action:
  - Add/update backend tests for PO and GR service validations and transitions.
  - Add/update Playwright specs for PO and GR happy + negative paths.
  - Ensure `package.json` scripts run required unit and E2E checks.
- Checkpoint: PO and GR test suites pass locally on seeded Docker DB.

10. Docs & PR
- Action: Update run/seed/test instructions, API examples, and validation rules for PO and GR. Keep `docs/plan.md`, `.github/copilot-instructions.md`, and `docs/runbook.md` aligned.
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
npm test -- backend/tests/services/goods-receipt-service.test.js
```

Run Playwright E2E:

```bash
npm run test:e2e
```

## Relevant Files
- `backend/src/services/purchase-order-service.js` (new)
- `backend/src/routes/purchase-order-routes.js` (new)
- `backend/src/services/goods-receipt-service.js` (new)
- `backend/src/routes/goods-receipt-routes.js` (new)
- `backend/tests/services/purchase-order-service.test.js` (existing)
- `backend/tests/services/goods-receipt-service.test.js` (new)
- `frontend/src/api.js` (extend)
- `frontend/src/pages/PurchaseOrder*.vue` (new)
- `frontend/src/pages/GoodsReceipt*.vue` (new)
- `frontend/src/router/index.js` (update)
- `tests/e2e/po-module.spec.js` (new)
- `tests/e2e/gr-module.spec.js` (new)
- `docs/plan.md` (update if needed)
- `.github/copilot-instructions.md` (update if needed)

## Decisions & Assumptions
- TDD: follow existing Jest tests as the source of truth.
- Keep business logic in the service layer; routes thin.
- Use DB transactions with row-level locking for allocations and receipts.
- Recommended PO number format: `PO-YYYY-XXXX` (document in docs).
- Recommended GR number format: `GR-YYYY-XXXX` (document in docs).

## Open Questions (quick)
1. Confirm PO number format (recommend `PO-YYYY-XXXX`).
2. Confirm CI DB port/credentials or accept docker-compose defaults.

## Acceptance Criteria
- PO and GR service unit tests pass.
- PO and GR API endpoints implemented and return expected payloads.
- Frontend can create and submit PO, then create and post GR against PO lines.
- Playwright E2E tests for PO and GR pass.
- Documentation added and PR includes run/test instructions.

