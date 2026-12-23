# FixLoop – Smart Repair and Reuse Platform

> **Tagline:** *Repair Before Replace*

FixLoop is a full-stack electronic device repair marketplace connecting customers with skilled nearby technicians. Built with **Next.js (TypeScript + Tailwind CSS)** on the frontend, **Python FastAPI** on the backend, and **PostgreSQL** for relational persistence.

---

## Key Features

- **Professional Service Marketplace Landing Page**: Device categories, workflow overview, AI diagnosis preview, transparent pricing table, live 6-step tracking preview, FAQs, and responsive navigation.
- **Role-Based Authentication (JWT + bcrypt)**:
  - Separate **Customer**, **Technician**, and **Admin** login portals.
  - Public registration for customers and technicians only (admin accounts cannot be self-registered).
  - Password visibility toggle, Remember Me, Forgot Password, and RBAC route protection.
- **AI-Assisted Preliminary Fault Diagnosis**:
  - Image upload (JPG, PNG, WEBP) with live preview.
  - Clean provider adapter in `backend/app/services/diagnosis_service.py` ready for a real PyTorch/FastAPI/Vision ML model.
  - **Honest Demo Mode:** Until an ML model is configured via `.env`, FixLoop transparently runs symptom heuristics + image metadata checks and omits fabricated confidence scores (`confidence_score: null`).
- **Nearby Technician Discovery & Maps**:
  - Google Maps JavaScript API integration when `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` is configured.
  - Clean interactive SVG coordinate map fallback when running without an API key.
  - Haversine distance sorting, availability filters, specialization filters, and verified-only rating calculation (computed solely from actual completed-repair reviews).
- **Repair Booking & 6-Step Live Tracking**:
  - Unique Repair IDs (`FXL-2026-XXXXXX`).
  - Stages: *Request Received → Diagnosis Completed → Technician Assigned → Repair In Progress → Repair Completed → Payment Completed*.
- **Razorpay Payment Integration**:
  - Server-side order creation (`POST /api/payments/create-order`) and HMAC-SHA256 signature verification (`POST /api/payments/verify`).
  - Never stores card numbers, CVV, or banking credentials.
  - Includes a transparent local Demo Razorpay flow when live keys are omitted, plus printable/PDF invoices.
- **Dedicated Dashboards**:
  - **Customer Portal**: Overview, Book a Repair, My Requests, AI Diagnosis, Find Technicians, Track Repair, Payments & Invoices, Profile, Settings/Complaints.
  - **Technician Portal**: Overview, Available Requests (with uploaded photos & diagnosis), My Jobs / Accepted / Completed, Earnings Ledger, Schedule, Profile.
  - **Admin Console**: Overview metrics & estimated e-waste saved, Customers, Technicians (Approve/Verify/Suspend), All Repairs (assign technicians), Bookings, Payments, CSV Reports, Reviews moderation, Complaints & Contact inquiries.
- **In-App Notifications**: Bell dropdown powered by PostgreSQL, structured for future Email/WhatsApp dispatchers.

---

## Project Structure

```text
fixloop/
├── backend/
│   ├── app/
│   │   ├── main.py                  # FastAPI entrypoint, CORS, static uploads, lifespan
│   │   ├── config.py                # Pydantic settings
│   │   ├── database.py              # SQLAlchemy engine & session
│   │   ├── seed.py                  # Idempotent demo data seeder
│   │   ├── core/security.py         # bcrypt hashing, JWT, RBAC guards
│   │   ├── models/entities.py       # All PostgreSQL ORM tables
│   │   ├── schemas/schemas.py       # Pydantic v2 schemas
│   │   ├── services/                # diagnosis, payment, notifications, storage, serializers
│   │   └── routers/                 # auth, repairs, diagnosis, technicians, bookings, payments, reviews, notifications, contact, admin
│   ├── sql/schema.sql               # Pure PostgreSQL DDL setup script
│   ├── requirements.txt
│   ├── .env.example
│   └── run.py
├── frontend/
│   ├── src/
│   │   ├── app/                     # Next.js App Router pages (public, auth, customer, technician, admin)
│   │   ├── components/              # Navbar, Footer, Logo, DashboardShell, RepairTimeline, TechnicianMap, InvoiceModal
│   │   └── lib/                     # api.ts, types.ts, auth-context.tsx, toast-context.tsx
│   ├── package.json
│   └── .env.local.example
├── .vscode/                         # extensions.json, settings.json, launch.json
├── docker-compose.yml               # PostgreSQL 16 container
├── .env.example
└── README.md
```

---

## Demo Accounts (Seeded Automatically)

| Portal | Login Identifier | Email | Password |
|---|---|---|---|
| **Customer** | — | `customer@fixloop.in` | `Customer@123` |
| **Technician (Verified)** | `TECH-101` | `arjun.tech@fixloop.in` | `Tech@123` |
| **Technician (Pending)** | `TECH-105` | `vikram.tech@fixloop.in` | `Tech@123` |
| **Admin** | `ADM-001` | `admin@fixloop.in` | `Admin@123` |

---

## Local Installation & Setup

### 1. Database Setup (PostgreSQL)

**Option A — Docker (Fastest):**
```bash
docker compose up -d postgres
```
This starts PostgreSQL 16 on port `5432` and automatically runs `backend/sql/schema.sql`.

**Option B — Local PostgreSQL:**
```bash
createdb fixloop
psql -U postgres -d fixloop -f backend/sql/schema.sql
```

*(Quick local test without PostgreSQL installed: set `DATABASE_URL=sqlite:///./fixloop.db` in `backend/.env`.)*

### 2. Backend Setup (Python FastAPI)

Requires Python 3.11 or 3.12+.

```bash
cd backend
python -m venv .venv

# Windows PowerShell
.\.venv\Scripts\Activate.ps1
# macOS / Linux
source .venv/bin/activate

pip install -r requirements.txt
cp .env.example .env
# Edit .env with your DATABASE_URL and optional API keys
uvicorn app.main:app --reload --port 8000
```

- API Base URL: `http://localhost:8000`
- Interactive Swagger Docs: `http://localhost:8000/docs`
- ReDoc Documentation: `http://localhost:8000/redoc`
- Health Check: `http://localhost:8000/api/health`

### 3. Frontend Setup (Next.js)

Requires Node.js 20+.

```bash
cd frontend
cp .env.local.example .env.local
npm install
npm run dev
```

*(Windows PowerShell note: if script execution policy blocks `npm`, use `npm.cmd install` and `npm.cmd run dev`.)*

Open `http://localhost:3000` in your browser.

---

## VS Code Setup

1. Open the `fixloop/` folder in VS Code.
2. Install recommended extensions prompted from `.vscode/extensions.json` (Python, Pylance, ESLint, Tailwind CSS IntelliSense, SQLTools PostgreSQL).
3. Press **F5** and choose **"Run FixLoop Full Stack"** (defined in `.vscode/launch.json`) to start both FastAPI and Next.js together.

---

## Key API Endpoints

- **Auth:** `POST /api/auth/register`, `POST /api/auth/login`, `GET /api/auth/me`, `PATCH /api/auth/me`, `POST /api/auth/change-password`, `POST /api/auth/forgot-password`
- **Repairs:** `POST /api/repairs`, `GET /api/repairs`, `GET /api/repairs/{id}`, `PATCH /api/repairs/{id}/status`
- **Diagnosis:** `POST /api/diagnosis/analyze`, `GET /api/diagnosis/history`
- **Technicians:** `GET /api/technicians`, `GET /api/technicians/nearby`, `GET /api/technicians/{id}`
- **Bookings:** `POST /api/bookings`, `GET /api/bookings`, `PATCH /api/bookings/{id}`
- **Payments:** `POST /api/payments/create-order`, `POST /api/payments/verify`, `GET /api/payments`, `GET /api/payments/{id}/invoice`
- **Reviews & Notifications:** `POST /api/reviews`, `GET /api/reviews`, `GET /api/notifications`, `PATCH /api/notifications/{id}/read`
- **Admin:** `GET /api/admin/dashboard`, `GET /api/admin/users`, `GET /api/admin/technicians`, `PATCH /api/admin/technicians/{id}`, `GET /api/admin/repairs`, `POST /api/admin/repairs/{id}/assign`, `GET /api/admin/bookings`, `GET /api/admin/payments`, `GET /api/admin/reviews`, `GET /api/admin/complaints`, `GET /api/admin/contact-messages`

---

## Connecting External Integrations

- **AI/ML Fault Model:** Set `AI_MODEL_PROVIDER=custom_http`, `AI_MODEL_ENDPOINT=https://your-model-api/predict`, and optional `AI_MODEL_API_KEY` in `backend/.env`.
- **Google Maps:** Set `NEXT_PUBLIC_GOOGLE_MAPS_API_KEY` in `frontend/.env.local`.
- **Razorpay Live/Test:** Set `RAZORPAY_KEY_ID` and `RAZORPAY_KEY_SECRET` in `backend/.env` and `NEXT_PUBLIC_RAZORPAY_KEY_ID` in `frontend/.env.local`.

---

## Security Notes

- Never commit `.env` or `.env.local` files.
- Change `SECRET_KEY` to a strong random value in production.
- Disable `AUTO_SEED=false` in production and provision admin credentials securely.
- Payment amounts are always calculated server-side from database records and verified via HMAC-SHA256 signatures.
