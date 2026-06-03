# Copilot Instructions for This Workshop

## Objective
Build a procurement management system with core modules for Purchase Requisition (PR), Purchase Order (PO), and Goods Receipt (GR).
A procurement system manages how a company buys things, with control and traceability from request to receiving.

The modules for a MVP (minimum viable product) procurement system include:
- **Purchase Requisition (PR)**: Employees request items/services, which are reviewed and approved by managers.
- **Purchase Order (PO)**: Approved requisitions are converted into purchase orders sent to suppliers, tracking order details and status.
- **Goods Receipt (GR)**: When items are delivered, a goods receipt is created to confirm what was received, update inventory, and trigger payment.

In this workshop, we focus on using a prebuilt baseline and a add a backlog sprint.

Reference plan: `docs/plan.md`.

## Scope Constraints (Strict)
- Baseline provided in repo: database schema + Home/Dashboard + PR module (list/create/detail + required PR APIs).
- Participant implementation scope: PO and GR modules.
	- PO list/create/detail + PO APIs + PO validations.
	- GR list/create/detail + GR APIs + GR validations.
- Workshop delivery order: implement PO first, then GR, then integrated verification.
- Keep business scope minimal and teachable.
- Avoid enterprise-only features (SSO, workflow engine, reporting, notifications, advanced compliance).
- Prefer clarity and small modules over abstraction-heavy architecture.

## Technology Decisions (Do Not Change)
- Backend: Fastify + JavaScript
- API style: REST JSON
- Database: PostgreSQL (Docker local)
- Frontend: Vue 3 + Vite + JavaScript
- Unit test: Jest
- E2E test: Playwright
- Do not use Prisma.

## API Requirements
- Maintain compatibility with endpoints listed in `docs/plan.md`.
- For participant backlog, implement PO endpoints:
	- `POST /api/purchase-orders`
	- `POST /api/purchase-orders/:id/submit`
	- `GET /api/purchase-orders/:id`
	- `GET /api/purchase-orders/:id/open-lines`
- For participant backlog, implement GR endpoints:
	- `GET /api/goods-receipts`
	- `POST /api/goods-receipts`
	- `POST /api/goods-receipts/:id/post`
	- `GET /api/goods-receipts/:id`
- Enforce PO rule: allocation qty <= PR line remaining qty.
- Enforce GR rule: received qty <= PO line open qty.
- Preserve workshop status transitions only:
	- PR: `DRAFT -> SUBMITTED -> APPROVED`
	- PO: `DRAFT -> SUBMITTED`
	- GR: `DRAFT -> POSTED`

## Code Style Guidance
- Keep files short and readable for workshop participants.
- Use explicit naming; avoid clever patterns.
- Include basic request validation and clear error responses.
- Favor service functions for business rules and thin route handlers.

## Testing Expectations
- Add focused Jest tests for PO and GR business validations:
	- PO over-allocation and status transition.
	- GR over-receipt and status transition.
- Add Playwright coverage for PO and GR flows integrated with existing baseline PR data.
- Include at least one happy path and one negative path per module.
- Keep tests deterministic and do not over-invest in framework complexity.

## User Interface Guidelines
- Follow the existing UI patterns established in the baseline for consistency.
- Always respect the CSS variables set in the baseline for colors, spacing, and typography.
- Never use emojis in the UI or commit messages. Create a custom SVG icon if needed for visual emphasis.

## Optional Extension
- Bookmark feature (PR|PO|GR) is an optional post-backlog exercise and should be driven via GitHub Issue creation workflow.

## Workshop-First Principle
When there is a trade-off between production robustness and workshop clarity, choose workshop clarity.

## Implementation Checklist
Use this concise checklist before submitting work or a PR.

- **Implementation Quality:** Keep code readable, maintainable, and correct.
	- Use explicit & descriptive naming, small functions, and thin route handlers.
	- Keep business rules centralized in services.
	- Validate boundary inputs and return clear 400 or 422 client errors.
	- Use transaction-safe quantity updates for PO and GR flows.
	- Avoid hardcoded secrets; use env vars and provided Docker setup.

- **Testing:** Ensure behavior is verified and deterministic.
	- Add focused Jest tests for PO and GR critical rules and transitions.
	- Add integration checks for API happy and edge cases.
	- Add Playwright E2E happy and negative flows for PO and GR.
	- Keep tests fast and deterministic with stable selectors and data.
	- Ensure CI scripts run unit and E2E checks.

- **Documentation Discipline:** Make changes discoverable and easy to run.
	- Keep endpoint docs and validation rules aligned with shipped behavior.
	- Include request/response examples for newly implemented endpoints.
	- Reference changed test files and local verification commands in PR notes.
	- Keep scope and checklist wording consistent with `docs/plan.md` and `docs/runbook.md`.
