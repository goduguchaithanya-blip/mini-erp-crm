# Mini ERP + CRM Operations Portal

A production-ready, high-end Full Stack Mini ERP + CRM Operations Portal designed for wholesale/distribution operations. 

Built using a **Node.js + TypeScript + Express** backend, a **React + TypeScript + Vite** frontend, and a **PostgreSQL** relational database.

---

## Technical Stack & Architecture

### Backend:
* **Runtime & Language**: Node.js & TypeScript
* **Router**: Express.js
* **Database Driver**: `pg` client pool
* **Auth**: JSON Web Tokens (JWT) with Role-Based Access Control (RBAC)
* **Security**: `bcrypt` (password hashing)
* **Input Validation**: `express-validator` schemas
* **Image Uploader**: `multer` multi-part parser with local static directory hosting
* **Structure**: MVC Architecture (Model queries, View controllers, Route mappings, Middleware checks)

### Frontend:
* **Framework**: React 18 & TypeScript
* **Routing**: React Router DOM (v6)
* **Design Theme**: Modern, glassmorphic dark theme styled with responsive Vanilla CSS (Inter typography)
* **HTTP Client**: Axios (configured with automated headers attachment)
* **Icon Set**: Lucide React SVGs
* **Document Export**: Client-side `jsPDF` invoice printer

---

## Directory Structure

```
mini-erp-crm/
├── docker-compose.yml              # Multi-container orchestrator
├── README.md                       # Installation and setup documentation
├── mini-erp-crm-api-postman.json   # Importable API endpoints Collection
├── backend/
│   ├── src/
│   │   ├── config/                 # DB pool & environment loaders
│   │   ├── controllers/            # Route handlers (Auth, CRM, Product, Challan, Dashboard)
│   │   ├── middleware/             # Role guards, validation checks, global error handlers
│   │   ├── routes/                 # Express API endpoint definitions
│   │   ├── utils/                  # Migrations, seed scripts, stock movement logs, jwt
│   │   └── index.ts                # Application main entry point
│   ├── package.json
│   ├── tsconfig.json
│   ├── .env.example
│   └── schema.sql                  # Database DDL statements
└── frontend/
    ├── src/
    │   ├── components/             # Shared Sidebar, Header, Loader components
    │   ├── context/                # Global Auth and Popup Toast state stores
    │   ├── pages/                  # Page modules (Login, CRM, Products, Challans, Profile)
    │   ├── styles/                 # Theme styling and variables
    │   ├── App.tsx                 # Route wrapper and Layout loader
    │   └── main.tsx                # Client mount entry point
    ├── package.json
    ├── tsconfig.json
    └── vite.config.ts              # Vite configurations with proxy mappings
```

---

## Seed Accounts (Ready out-of-the-box)

The database seed script sets up default workspace accounts for each role with preconfigured passwords:

| Email | Username | Password | Role | Responsibilities |
|---|---|---|---|---|
| `admin@erp.com` | `admin` | `Admin@123` | **Admin** | Unrestricted access, deleting items, register new employee accounts. |
| `sales@erp.com` | `sales` | `Sales@123` | **Sales** | Add/edit CRM customers, create sales challans, view items. |
| `warehouse@erp.com` | `warehouse` | `Warehouse@123` | **Warehouse** | Add/edit catalog products, audit stock movement logs. |
| `accounts@erp.com` | `accounts` | `Accounts@123` | **Accounts** | View customer cards, update draft/confirmed challan states. |

---

## Installation & Setup

### Prerequisites
* **Node.js** (v18 or higher) & **npm**
* **PostgreSQL** server running locally or a cloud database instance (e.g. Supabase, Neon)

### Database Configuration
1. Create a database named `erp_crm_db` in your PostgreSQL server.
2. Configure your connection URL in `backend/.env` (copy `backend/.env.example`).
   ```env
   DATABASE_URL=postgresql://postgres:yourpassword@localhost:5432/erp_crm_db
   ```

### 1. Run Backend
Navigate to `/backend`:
```bash
cd backend
npm install
npm run db:init     # Executes DDL migrations and seeds user profiles
npm run dev         # Starts Nodemon watcher at port 5000
```

### 2. Run Frontend
Navigate to `/frontend`:
```bash
cd ../frontend
npm install
npm run dev         # Starts development server at port 3000
```
Open [http://localhost:3000](http://localhost:3000) in your browser.

---

## Core Business & Transactional Logic

### Sales Challan & Stock Adjustments
* **Draft status**: Challan acts as a draft invoice; no product stock is allocated or modified.
* **Draft → Confirmed**: The system triggers an atomic database transaction:
  1. Checks if current stock level $\ge$ requested quantity for all line items.
  2. If any item is out of stock, the transaction rolls back, and returns a detailed `400 Bad Request` listing insufficient items.
  3. Otherwise, it decrements the stock for each product, and writes `OUT` logs to `stock_logs`.
* **Confirmed → Cancelled**: The system triggers an atomic transaction:
  1. Increments product stock levels back by the quantities dispatched.
  2. Writes `IN` logs to `stock_logs` with reason `Challan Cancelled`.
* **Snapshotting**: The system captures and stores a JSON snapshot of the product detail (name, SKU, unit price, category, location) in the `challan_items` table at the moment of dispatch.

---

## API Endpoints List

### Auth (`/api/auth`)
* `POST /api/auth/login` - Public - Login credentials exchanges for JWT.
* `POST /api/auth/register` - Protected (Admin only) - Onboard a new operator.
* `GET /api/auth/me` - Protected - Fetches details of logged-in user.

### CRM Customer (`/api/customers`)
* `GET /api/customers` - Protected - List customers with search, status filtering, type filtering, and pagination.
* `GET /api/customers/:id` - Protected - Detailed customer details + past dispatches history.
* `POST /api/customers` - Protected (Admin, Sales, Accounts) - Add customer.
* `PUT /api/customers/:id` - Protected (Admin, Sales, Accounts) - Update customer details.
* `DELETE /api/customers/:id` - Protected (Admin only) - Delete customer record.
* `POST /api/customers/:id/notes` - Protected - Append a follow-up note and schedule next date.

### Products & Inventory (`/api/products`)
* `GET /api/products` - Protected - List catalog products with SKU search and category filters.
* `GET /api/products/:id` - Protected - Product details with stock movement logs.
* `POST /api/products` - Protected (Admin, Warehouse) - Add product (supports file image uploads).
* `PUT /api/products/:id` - Protected (Admin, Warehouse) - Edit product details/update stock levels (automatically logs difference).
* `DELETE /api/products/:id` - Protected (Admin only) - Delete product.
* `GET /api/products/:id/stock-logs` - Protected - Query chronological inventory log audits.

### Sales Challan (`/api/challans`)
* `GET /api/challans` - Protected - List sales challans with search and status filters.
* `GET /api/challans/:id` - Protected - Detailed challan items and snapshots.
* `POST /api/challans` - Protected (Admin, Sales) - Create sales challans (Draft or Confirmed).
* `PUT /api/challans/:id/status` - Protected - Update status to `Confirmed` or `Cancelled`.

### Dashboard (`/api/dashboard`)
* `GET /api/dashboard/summary` - Protected - KPI cards counts, low stock warnings, calendar CRM dates, and logs timeline.

---

## Docker Execution

To spin up the entire application stack (PostgreSQL database and Node.js backend API) in isolated Docker containers:

```bash
docker-compose up --build
```
This mounts:
* A PostgreSQL container running on standard port `5432`.
* The Express service container running on port `5000` (automatically executing migrations and seeds).
* Persistent volumes for Database state and uploaded product images.
