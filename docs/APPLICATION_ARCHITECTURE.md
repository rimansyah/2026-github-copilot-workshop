# Procurement MVP Application Architecture & User Guide

## Overview

This is a web-based **Procurement Management System** that streamlines the entire procurement workflow from requisition through goods receipt. The system manages three core modules:

1. **Purchase Requisition (PR)** - Employees request items/services
2. **Purchase Order (PO)** - Approved requisitions are converted into purchase orders sent to suppliers
3. **Goods Receipt (GR)** - Confirmation when items are delivered and inventory is updated

The application is built with a modern web stack: Vue 3 frontend, Fastify backend, and PostgreSQL database.

---

## System Architecture

### Technology Stack

```mermaid
graph TB
    subgraph Client["Client Layer"]
        Browser["Browser"]
        Vue["Vue 3 + Vite<br/>Frontend SPA"]
    end
    
    subgraph API["API Layer"]
        Fastify["Fastify Server<br/>REST API"]
    end
    
    subgraph Data["Data Layer"]
        PostgreSQL["PostgreSQL<br/>Docker Container"]
    end
    
    Browser -->|HTTP/REST| Vue
    Vue -->|JSON Requests| Fastify
    Fastify -->|SQL Queries| PostgreSQL
    PostgreSQL -->|JSON Result Sets| Fastify
    Fastify -->|JSON Responses| Vue
    Vue -->|UI Updates| Browser
```

### Application Layers

```mermaid
flowchart TD
    subgraph Frontend["Frontend (Vue 3)"]
        Pages["Pages<br/>- Dashboard<br/>- PR List/Create/Detail<br/>- PO List/Create/Detail"]
        Components["Components<br/>- Forms<br/>- Tables<br/>- Allocation Table"]
        API["API Client<br/>REST Consumer"]
    end
    
    subgraph Backend["Backend (Fastify)"]
        Routes["Route Handlers<br/>- GET /api/requisitions<br/>- POST /api/purchase-orders<br/>- etc."]
        Services["Business Logic<br/>- Validation<br/>- Status Transitions<br/>- Allocation Rules"]
        Database["Database Layer<br/>- SQL Queries<br/>- Transactions"]
    end
    
    subgraph DataStore["Data Storage"]
        DB["PostgreSQL Database<br/>- PRs, POs, GRs<br/>- Line Items<br/>- Allocations"]
    end
    
    Pages -->|User Actions| Components
    Components -->|API Calls| API
    API -->|HTTP JSON| Routes
    Routes -->|Validate & Process| Services
    Services -->|Execute| Database
    Database -->|Read/Write| DB
```

---

## Data Model & Entity Relationships

```mermaid
erDiagram
    PURCHASE_REQUISITIONS ||--o{ PR_LINES : contains
    PURCHASE_ORDERS ||--o{ PO_LINES : contains
    GOODS_RECEIPTS ||--o{ GR_LINES : contains
    PURCHASE_ORDERS ||--o{ GOODS_RECEIPTS : generates
    PR_LINES }o--|| PR_LINE_ALLOCATIONS : allocated_by
    PO_LINES }o--|| PR_LINE_ALLOCATIONS : allocated_to
    PO_LINES ||--o{ GR_LINES : matched_with
    
    PURCHASE_REQUISITIONS {
        UUID id PK
        string pr_number UK
        string status
        string requester_name
        string department_name
        text notes
        date needed_by_date
        timestamp created_at
        timestamp updated_at
    }
    
    PR_LINES {
        UUID id PK
        UUID pr_id FK
        int line_no
        string item_code
        string item_name
        decimal qty_requested
        decimal qty_allocated
        decimal qty_received
        string uom
        decimal est_unit_price
        string site_code
        date required_date
        string budget_center
    }
    
    PURCHASE_ORDERS {
        UUID id PK
        string po_number UK
        string status
        string vendor_name
        timestamp created_at
        timestamp updated_at
    }
    
    PO_LINES {
        UUID id PK
        UUID po_id FK
        int line_no
        string item_code
        string item_name
        decimal qty_ordered
        decimal qty_received
        string uom
        decimal unit_price
        string site_code
        date required_date
    }
    
    GOODS_RECEIPTS {
        UUID id PK
        string gr_number UK
        UUID po_id FK
        string status
        date receipt_date
        text notes
    }
    
    GR_LINES {
        UUID id PK
        UUID gr_id FK
        UUID po_line_id FK
        int line_no
        decimal qty_received
        string actual_site_code
    }
    
    PR_LINE_ALLOCATIONS {
        UUID id PK
        UUID pr_line_id FK
        UUID po_line_id FK
        decimal allocated_qty
        timestamp created_at
    }
```

---

## User Flow & Navigation

### Complete User Journey

```mermaid
flowchart TD
    START[User Logs In] --> DASHBOARD[View Dashboard]
    DASHBOARD -->|Quick Stats| STATS["PRs: Draft/Submitted/Approved<br/>Recent Requisitions"]
    
    DASHBOARD -->|Create New PR| CREATE_PR["Create Requisition"]
    CREATE_PR -->|Fill Form| PR_FORM["Enter PR Details<br/>- Requester<br/>- Department<br/>- Items & Quantities"]
    PR_FORM -->|Save| PR_DRAFT["PR Created - DRAFT"]
    
    DASHBOARD -->|View PRs| PR_LIST["PR List Page<br/>Filter by Status"]
    PR_LIST -->|Select PR| PR_DETAIL["PR Detail Page"]
    
    PR_DETAIL -->|Submit for Approval| SUBMIT_PR["PR Status: SUBMITTED"]
    SUBMIT_PR -->|Manager Reviews| APPROVE["Manager Approves PR"]
    APPROVE -->|PR Status: APPROVED| PR_APPROVED["PR Available for PO"]
    
    PR_APPROVED -->|Create PO| CREATE_PO["Create Purchase Order"]
    CREATE_PO -->|Select PR Lines| ALLOCATE["Allocate PR Lines to PO<br/>Choose items & quantities"]
    ALLOCATE -->|Validation| VALIDATE["Validate:<br/>- Qty <= Remaining PR Qty<br/>- Item Details Match"]
    VALIDATE -->|Valid| PO_DRAFT["PO Created - DRAFT<br/>Ready for Submission"]
    
    DASHBOARD -->|View POs| PO_LIST["PO List Page<br/>Filter by Status"]
    PO_LIST -->|Select PO| PO_DETAIL["PO Detail Page"]
    
    PO_DETAIL -->|Review & Confirm| SUBMIT_PO["Submit Purchase Order"]
    SUBMIT_PO -->|PO Status: SUBMITTED| PO_SUBMITTED["PO Sent to Vendor"]
    
    PO_SUBMITTED -->|Goods Arrive| RECEIVE["Create Goods Receipt"]
    RECEIVE -->|Record Receipt| GR_CREATE["GR Created - DRAFT"]
    GR_CREATE -->|Post Receipt| GR_POST["GR Status: POSTED<br/>Inventory Updated"]
    
    PR_DETAIL -->|Tracking| TRACKING["View Linked PO/GR<br/>Qty Allocated/Received"]
    GR_POST --> END[Procurement Cycle Complete]
    
    style DASHBOARD fill:#e1f5e1
    style PR_APPROVED fill:#fff4e1
    style PO_SUBMITTED fill:#e1f0ff
    style GR_POST fill:#f0e1ff
    style END fill:#e1e1e1
```

### Navigation Map

```mermaid
graph TD
    HOME[Home / Dashboard]
    
    HOME -->|Manage PRs| PRL["PR List"]
    HOME -->|Manage POs| POL["PO List"]
    HOME -->|Manage GRs| GRL["GR List"]
    
    PRL -->|Create| PRC["PR Create Form"]
    PRL -->|View| PRD["PR Detail Page"]
    
    PRC -->|Submit| PRD
    PRD -->|View Lines| PR_LINES["PR Line Items<br/>Qty Requested/Allocated/Received"]
    PRD -->|Create PO| POC["PO Create with<br/>PR Line Selection"]
    
    POL -->|Create| POC
    POL -->|View| POD["PO Detail Page"]
    
    POC -->|Allocate Lines| ALLOC["Allocation Form<br/>Link PR Lines to PO"]
    ALLOC -->|Submit| POD
    
    POD -->|View Allocations| PO_LINES["PO Line Items<br/>Qty Ordered/Received"]
    POD -->|Create GR| GRC["GR Create Form"]
    
    GRL -->|View| GRD["GR Detail Page"]
    GRD -->|View Receipt Lines| GR_LINES["GR Line Items"]
    
    style HOME fill:#90ee90
    style PRD fill:#87ceeb
    style POD fill:#ffa07a
    style GRD fill:#dda0dd
```

---

## Process Flows

### Purchase Requisition Workflow

```mermaid
stateDiagram-v2
    [*] --> DRAFT: Employee Creates PR
    
    DRAFT --> DRAFT: Edit PR Details
    DRAFT --> SUBMITTED: Submit for Approval
    
    SUBMITTED --> APPROVED: Manager Approves
    SUBMITTED --> DRAFT: Manager Rejects (return to draft)
    
    APPROVED --> AVAILABLE: PR Approved<br/>Ready for PO Creation
    
    note right of AVAILABLE
        PR lines can now be allocated
        to Purchase Orders
    end note
```

### Purchase Order Workflow

```mermaid
stateDiagram-v2
    [*] --> DRAFT: Create PO from Approved PR
    
    DRAFT --> DRAFT: Edit PO Lines<br/>Adjust Allocations
    DRAFT --> SUBMITTED: Submit PO to Vendor
    
    SUBMITTED --> CONFIRMED: Vendor Confirms Order
    
    note right of CONFIRMED
        PO can now receive goods
        via Goods Receipt
    end note
    
    CONFIRMED --> [*]: Goods Receipt Complete
```

### Goods Receipt Workflow

```mermaid
stateDiagram-v2
    [*] --> DRAFT: Create GR for PO
    
    DRAFT --> DRAFT: Record Received Qty
    DRAFT --> POSTED: Post Receipt
    
    POSTED --> COMPLETE: Inventory Updated<br/>Payment Triggered
    
    COMPLETE --> [*]
```

---

## API Endpoints Reference

### Purchase Requisition Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/requisitions` | List all purchase requisitions |
| `POST` | `/api/requisitions` | Create new purchase requisition |
| `GET` | `/api/requisitions/:id` | Get PR details |
| `POST` | `/api/requisitions/:id/submit` | Submit PR for approval |
| `POST` | `/api/requisitions/:id/approve` | Approve PR |
| `GET` | `/api/requisitions/:id/open-lines` | Get PR lines available for allocation |

### Purchase Order Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| `GET` | `/api/purchase-orders` | List all purchase orders |
| `POST` | `/api/purchase-orders` | Create new purchase order |
| `GET` | `/api/purchase-orders/:id` | Get PO details |
| `POST` | `/api/purchase-orders/:id/submit` | Submit PO to vendor |
| `GET` | `/api/purchase-orders/:id/open-lines` | Get available PR lines for allocation |

### Payload Examples

**Create Requisition Request:**
```json
{
  "requester_name": "John Smith",
  "department_name": "Engineering",
  "title": "Office Supplies",
  "notes": "Monthly office supplies",
  "needed_by_date": "2026-06-15",
  "lines": [
    {
      "item_code": "PENS-BLK",
      "item_name": "Blue Ballpoint Pens",
      "qty_requested": 100,
      "uom": "BOX",
      "est_unit_price": 15.00,
      "site_code": "MAIN",
      "budget_center": "OPEX-OFFICE"
    }
  ]
}
```

**Create Purchase Order Request:**
```json
{
  "vendor_name": "Office Depot",
  "lines": [
    {
      "pr_line_id": "uuid-of-pr-line",
      "allocated_qty": 50,
      "unit_price": 14.99,
      "required_date": "2026-06-10"
    }
  ]
}
```

---

## User Interaction Sequence Diagram

### Typical Procurement Cycle - Complete Flow

```mermaid
sequenceDiagram
    participant User as User/Employee
    participant Browser as Browser (Vue)
    participant API as Fastify API
    participant DB as PostgreSQL
    
    User->>Browser: 1. Visit Dashboard
    Browser->>API: GET /api/requisitions
    API->>DB: Query PR summary
    DB-->>API: PR Statistics
    API-->>Browser: Dashboard Data
    Browser->>User: Display Dashboard
    
    User->>Browser: 2. Create New PR
    Browser->>User: Show PR Form
    User->>Browser: Fill PR Details + Items
    Browser->>API: POST /api/requisitions
    API->>DB: Insert PR + PR Lines
    DB-->>API: New PR Created
    API-->>Browser: PR ID + Status: DRAFT
    Browser->>User: Confirm - PR Created
    
    User->>Browser: 3. Submit PR for Approval
    Browser->>API: POST /api/requisitions/:id/submit
    API->>DB: Update PR Status: SUBMITTED
    DB-->>API: PR Updated
    API-->>Browser: Status Changed
    Browser->>User: PR Submitted
    
    User->>Browser: 4. (Manager) Approve PR
    Browser->>API: POST /api/requisitions/:id/approve
    API->>DB: Update PR Status: APPROVED
    DB-->>API: PR Approved
    API-->>Browser: Status Changed
    Browser->>User: PR Approved
    
    User->>Browser: 5. Create PO from PR
    Browser->>API: GET /api/requisitions/:id/open-lines
    API->>DB: Query Available PR Lines
    DB-->>API: PR Lines Data
    API-->>Browser: Available Lines
    Browser->>User: Show Line Selection Form
    
    User->>Browser: 6. Select Lines & Allocate
    Browser->>User: Show Allocation Table
    User->>Browser: Enter Allocations + Vendor
    Browser->>API: POST /api/purchase-orders
    API->>DB: Validate Allocation Qty
    DB-->>API: Validation Result
    API->>DB: Insert PO + PO Lines + Allocations
    DB-->>API: PO Created
    API-->>Browser: PO ID + Status: DRAFT
    Browser->>User: PO Created
    
    User->>Browser: 7. Submit PO
    Browser->>API: POST /api/purchase-orders/:id/submit
    API->>DB: Update PO Status: SUBMITTED
    DB-->>API: PO Updated
    API-->>Browser: Status Changed
    Browser->>User: PO Submitted to Vendor
    
    User->>Browser: 8. (Vendor) Goods Arrive
    Browser->>API: POST /api/goods-receipts
    API->>DB: Create GR + GR Lines
    DB-->>API: GR Created
    API-->>Browser: GR ID
    Browser->>User: GR Created
    
    User->>Browser: 9. Post Receipt
    Browser->>API: POST /api/goods-receipts/:id/post
    API->>DB: Update GR Status: POSTED
    API->>DB: Update PR Line qty_received
    API->>DB: Update PO Line qty_received
    DB-->>API: Receipt Posted
    API-->>Browser: Receipt Confirmed
    Browser->>User: Goods Received - Inventory Updated
    
    User->>Browser: 10. View PR Tracking
    Browser->>API: GET /api/requisitions/:id
    API->>DB: Query PR + PO + GR Links
    DB-->>API: Complete Tracking Data
    API-->>Browser: PR with Allocations & Receipts
    Browser->>User: Display Full Procurement Cycle
```

---

## Validation Rules & Business Logic

### Purchase Order Allocation Rules

When creating a Purchase Order from approved PR lines, the system enforces:

```mermaid
flowchart TD
    START["Allocate PR Line to PO"] -->|Check 1| REMAINING["Is Allocated Qty ≤<br/>PR Qty Remaining?"]
    
    REMAINING -->|NO| ERROR1["❌ Error:<br/>Exceeds Available Qty"]
    REMAINING -->|YES| CHECK2["Check 2:<br/>PR Status = APPROVED?"]
    
    CHECK2 -->|NO| ERROR2["❌ Error:<br/>PR Not Approved"]
    CHECK2 -->|YES| CHECK3["Check 3:<br/>Items Match?"]
    
    CHECK3 -->|NO| ERROR3["❌ Error:<br/>Item Code Mismatch"]
    CHECK3 -->|YES| SUCCESS["✅ Allocation Valid<br/>Add to PO Line"]
    
    ERROR1 --> FAIL["Allocation Rejected"]
    ERROR2 --> FAIL
    ERROR3 --> FAIL
    SUCCESS --> DONE["PO Line Created"]
    
    style SUCCESS fill:#90ee90
    style FAIL fill:#ffcccb
```

### Key Validations

| Module | Validation | Rule |
|--------|-----------|------|
| **PR** | Status Transition | Only DRAFT → SUBMITTED → APPROVED |
| **PR** | Line Quantity | qty_requested > 0 |
| **PO** | Allocation | allocated_qty ≤ remaining PR qty |
| **PO** | Item Match | item_code must match PR line item_code |
| **PO** | Status Transition | Only DRAFT → SUBMITTED |
| **GR** | Quantity | qty_received ≤ PO line qty_ordered |
| **GR** | Status Transition | Only DRAFT → POSTED |

---

## Quantity Tracking Across Workflow

```mermaid
flowchart LR
    PR["PR Line<br/>qty_requested: 100"]
    ALLOC1["PO-1 Allocation<br/>allocated_qty: 60"]
    ALLOC2["PO-2 Allocation<br/>allocated_qty: 40"]
    PO1["PO-1 Line<br/>qty_ordered: 60"]
    PO2["PO-2 Line<br/>qty_ordered: 40"]
    GR1["GR-1 Line<br/>qty_received: 60"]
    GR2["GR-2 Line<br/>qty_received: 40"]
    
    PR -->|Split Across| ALLOC1
    PR -->|Multiple POs| ALLOC2
    ALLOC1 -->|Creates| PO1
    ALLOC2 -->|Creates| PO2
    PO1 -->|Receives| GR1
    PO2 -->|Receives| GR2
    
    style PR fill:#e1f5ff
    style PO1 fill:#fff4e1
    style PO2 fill:#fff4e1
    style GR1 fill:#f0e1ff
    style GR2 fill:#f0e1ff
```

---

## Frontend Components Architecture

```mermaid
graph TD
    App["App.vue<br/>Main Application"]
    Router["Vue Router<br/>Navigation"]
    
    Pages["Page Components"]
    Dashboard["DashboardPage"]
    PRList["RequisitionListPage"]
    PRCreate["RequisitionCreatePage"]
    PRDetail["RequisitionDetailPage"]
    POList["PurchaseOrderListPage"]
    POCreate["PurchaseOrderCreatePage"]
    PODetail["PurchaseOrderDetailPage"]
    
    Components["Reusable Components"]
    PoHeaderForm["PoHeaderForm<br/>Vendor & Header"]
    PoLineAlloc["PoLineAllocationTable<br/>Line Allocation UI"]
    
    Utilities["Utilities"]
    APIClient["api.js<br/>REST Client"]
    
    App -->|Routes To| Router
    Router -->|Renders| Pages
    Pages --> Dashboard
    Pages --> PRList
    Pages --> PRCreate
    Pages --> PRDetail
    Pages --> POList
    Pages --> POCreate
    Pages --> PODetail
    
    Pages -->|Uses| Components
    Components --> PoHeaderForm
    Components --> PoLineAlloc
    
    Pages -->|API Calls| APIClient
    APIClient -->|HTTP/JSON| API["Fastify API"]
    
    style App fill:#e1f5ff
    style Router fill:#fff4e1
    style Dashboard fill:#90ee90
    style Components fill:#ffa07a
```

---

## Backend Services Architecture

```mermaid
graph TD
    Routes["Route Handlers<br/>HTTP Endpoints"]
    
    PrService["Requisition Service<br/>- listRequisitions<br/>- createRequisition<br/>- submitRequisition<br/>- approveRequisition<br/>- getOpenLines"]
    
    PoService["Purchase Order Service<br/>- listPurchaseOrders<br/>- createPurchaseOrder<br/>- submitPurchaseOrder<br/>- validateAllocation<br/>- getOpenLines"]
    
    Database["Database Layer<br/>SQL Transactions"]
    
    Routes -->|Validates & Calls| PrService
    Routes -->|Validates & Calls| PoService
    
    PrService -->|Query/Update| Database
    PoService -->|Query/Update| Database
    
    Database -->|SQL| PostgreSQL["PostgreSQL"]
    
    style Routes fill:#e1f5ff
    style PrService fill:#fff4e1
    style PoService fill:#fff4e1
    style Database fill:#f0e1ff
```

---

## Error Handling & Response Format

### Standard API Response Format

**Success Response (200/201):**
```json
{
  "id": "uuid",
  "po_number": "PO-2026-001",
  "status": "DRAFT",
  "vendor_name": "Vendor Name",
  "lines": [
    {
      "id": "uuid",
      "item_code": "ITEM-001",
      "item_name": "Item Name",
      "qty_ordered": 50,
      "unit_price": 25.00
    }
  ],
  "created_at": "2026-06-03T10:30:00Z"
}
```

**Error Response (4xx/5xx):**
```json
{
  "message": "Allocation quantity exceeds available PR quantity",
  "details": {
    "pr_line_id": "uuid",
    "allocated_qty": 100,
    "available_qty": 50
  }
}
```

### Common Error Scenarios

| Scenario | HTTP Code | Message |
|----------|-----------|---------|
| PR not found | 404 | "Requisition not found" |
| Invalid allocation | 400 | "Allocation quantity exceeds available PR quantity" |
| PR not approved | 400 | "Requisition must be APPROVED" |
| Item mismatch | 400 | "Item code does not match PR line" |
| PO not found | 404 | "Purchase order not found" |
| Database error | 500 | "Internal server error" |

---

## Testing & Quality Assurance

### Test Coverage Areas

```mermaid
graph TD
    UnitTests["Unit Tests (Jest)"]
    
    PrServiceTests["PR Service Tests<br/>- Create with validation<br/>- Status transitions<br/>- Open lines calculation"]
    PoServiceTests["PO Service Tests<br/>- Allocation validation<br/>- Qty enforcement<br/>- Item matching"]
    
    E2ETests["E2E Tests (Playwright)"]
    
    PrFlow["PR Workflow<br/>- Create PR<br/>- Submit PR<br/>- Approve PR"]
    PoFlow["PO Workflow<br/>- Create PO<br/>- Allocate Lines<br/>- Submit PO"]
    HappyPath["Happy Path<br/>Complete Procurement"]
    NegativeCases["Negative Cases<br/>Validation Errors"]
    
    UnitTests --> PrServiceTests
    UnitTests --> PoServiceTests
    
    E2ETests --> PrFlow
    E2ETests --> PoFlow
    E2ETests --> HappyPath
    E2ETests --> NegativeCases
```

---

## Deployment & Local Development

### Local Development Environment

```mermaid
graph LR
    Dev["Developer<br/>Machine"]
    
    Docker["Docker Compose"]
    
    FrontContainer["Frontend Container<br/>Vue + Vite<br/>Port 5173"]
    BackContainer["Backend Container<br/>Fastify<br/>Port 3000"]
    DBContainer["Database Container<br/>PostgreSQL<br/>Port 5432"]
    
    Dev -->|docker compose up| Docker
    Docker -->|Starts| FrontContainer
    Docker -->|Starts| BackContainer
    Docker -->|Starts| DBContainer
    
    FrontContainer -->|HTTP| BackContainer
    BackContainer -->|SQL| DBContainer
    
    style FrontContainer fill:#87ceeb
    style BackContainer fill:#90ee90
    style DBContainer fill:#ffa07a
```

### Start Commands

```bash
# Start all services
docker compose up -d db

# Backend development
cd backend
npm install
npm run dev

# Frontend development
cd frontend
npm install
npm run dev

# Run tests
npm test              # Backend unit tests
npm run test:e2e      # Frontend E2E tests
```

---

## Quick Reference: Common Tasks

### As an Employee

1. **Create Purchase Requisition:**
   - Go to PR List → Create PR
   - Fill in requester info, department, needed date
   - Add line items (item code, description, quantity)
   - Save as DRAFT

2. **Submit PR for Approval:**
   - Open PR detail page
   - Click "Submit for Approval"
   - Status changes to SUBMITTED

### As a Manager

1. **Approve Purchase Requisition:**
   - Go to PR List → Filter by SUBMITTED
   - Review PR details
   - Click "Approve"
   - Status changes to APPROVED

### As a Procurement Officer

1. **Create Purchase Order from Approved PR:**
   - Go to PO List → Create PO
   - Search and select approved PR lines
   - Enter vendor name
   - For each PR line, enter:
     - Allocated quantity (must be ≤ PR qty remaining)
     - Unit price
     - Required delivery date
   - Review Allocation Summary table
   - Submit PO

2. **View Purchase Order Details:**
   - Go to PO List → Select PO
   - See PO header, lines, and PR allocation links
   - Once received, view goods receipt history

### As Receiving Staff

1. **Create Goods Receipt:**
   - Go to GR List → Create GR
   - Select PO
   - Record actual received quantities
   - Enter site code where received

2. **Post Receipt:**
   - Open GR detail → Click "Post Receipt"
   - Status changes to POSTED
   - Inventory updated automatically

---

## Future Enhancements

- **Bookmark Feature:** Mark important PRs/POs/GRs for quick access
- **Reporting & Analytics:** Dashboard metrics and export capabilities
- **Notifications:** Email alerts for status changes and approvals
- **Advanced Workflows:** Multi-level approval chains
- **Integration:** APIs for ERP system integration
- **Audit Trail:** Complete history of all changes and approvals

---

## Support & Troubleshooting

### Database Connection Issues

```bash
# Check if PostgreSQL is running
docker compose ps

# View database logs
docker compose logs db

# Restart database
docker compose restart db
```

### API Connection Issues

```bash
# Check backend is running
curl http://localhost:3000/health

# Check CORS settings in config.js
# Ensure VITE_API_BASE_URL matches backend URL
```

### Frontend Build Issues

```bash
# Clear node modules and rebuild
cd frontend
rm -rf node_modules package-lock.json
npm install
npm run dev
```

---

**Last Updated:** June 2026  
**Version:** 1.0  
**Maintained By:** Procurement MVP Team
