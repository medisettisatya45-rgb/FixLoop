-- =============================================================================
-- FixLoop - Smart Repair and Reuse Platform
-- PostgreSQL Database Schema Setup Script (PostgreSQL 14+)
-- Run: psql -U postgres -d fixloop -f sql/schema.sql
-- =============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Drop tables in reverse dependency order if re-initializing
-- (Uncomment only for a clean reset)
-- DROP TABLE IF EXISTS contact_messages, complaints, notifications, reviews, payments,
--   repair_status_history, bookings, technician_locations, diagnoses, device_images,
--   repair_requests, technician_profiles, customer_profiles, users CASCADE;

CREATE TABLE IF NOT EXISTS users (
    id              SERIAL PRIMARY KEY,
    email           VARCHAR(255) NOT NULL UNIQUE,
    password_hash   VARCHAR(255) NOT NULL,
    full_name       VARCHAR(150) NOT NULL,
    phone           VARCHAR(30),
    role            VARCHAR(20) NOT NULL CHECK (role IN ('customer', 'technician', 'admin')),
    admin_code      VARCHAR(50) UNIQUE,
    is_active       BOOLEAN NOT NULL DEFAULT TRUE,
    created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS customer_profiles (
    id                  SERIAL PRIMARY KEY,
    user_id             INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    default_address     TEXT,
    city                VARCHAR(100),
    state               VARCHAR(100),
    pincode             VARCHAR(20),
    latitude            DOUBLE PRECISION,
    longitude           DOUBLE PRECISION,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS technician_profiles (
    id                  SERIAL PRIMARY KEY,
    user_id             INTEGER NOT NULL UNIQUE REFERENCES users(id) ON DELETE CASCADE,
    technician_code     VARCHAR(50) NOT NULL UNIQUE,
    specialization      VARCHAR(100) NOT NULL,
    experience_years    INTEGER NOT NULL DEFAULT 0 CHECK (experience_years >= 0),
    service_location    VARCHAR(255) NOT NULL,
    city                VARCHAR(100),
    bio                 TEXT,
    base_service_charge NUMERIC(10, 2) NOT NULL DEFAULT 299.00,
    is_available        BOOLEAN NOT NULL DEFAULT TRUE,
    is_verified         BOOLEAN NOT NULL DEFAULT FALSE,
    approval_status     VARCHAR(20) NOT NULL DEFAULT 'pending'
                        CHECK (approval_status IN ('pending', 'approved', 'suspended')),
    average_rating      NUMERIC(3, 2),
    total_reviews       INTEGER NOT NULL DEFAULT 0,
    completed_jobs      INTEGER NOT NULL DEFAULT 0,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS technician_locations (
    id                  SERIAL PRIMARY KEY,
    technician_id       INTEGER NOT NULL UNIQUE REFERENCES technician_profiles(id) ON DELETE CASCADE,
    address             TEXT NOT NULL,
    city                VARCHAR(100),
    latitude            DOUBLE PRECISION NOT NULL,
    longitude           DOUBLE PRECISION NOT NULL,
    service_radius_km   NUMERIC(6, 2) NOT NULL DEFAULT 15.0,
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS repair_requests (
    id                      SERIAL PRIMARY KEY,
    repair_code             VARCHAR(40) NOT NULL UNIQUE,
    customer_id             INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    assigned_technician_id  INTEGER REFERENCES technician_profiles(id) ON DELETE SET NULL,
    device_category         VARCHAR(80) NOT NULL,
    device_brand            VARCHAR(100) NOT NULL,
    device_model            VARCHAR(150) NOT NULL,
    problem_description     TEXT NOT NULL,
    purchase_year           INTEGER,
    customer_location       TEXT NOT NULL,
    latitude                DOUBLE PRECISION,
    longitude               DOUBLE PRECISION,
    status                  VARCHAR(40) NOT NULL DEFAULT 'request_received'
                            CHECK (status IN (
                                'request_received',
                                'diagnosis_completed',
                                'technician_assigned',
                                'repair_in_progress',
                                'repair_completed',
                                'payment_completed',
                                'cancelled'
                            )),
    estimated_cost_min      NUMERIC(10, 2),
    estimated_cost_max      NUMERIC(10, 2),
    final_cost              NUMERIC(10, 2),
    service_charge          NUMERIC(10, 2) NOT NULL DEFAULT 249.00,
    technician_notes        TEXT,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS device_images (
    id                  SERIAL PRIMARY KEY,
    repair_request_id   INTEGER NOT NULL REFERENCES repair_requests(id) ON DELETE CASCADE,
    file_name           VARCHAR(255) NOT NULL,
    file_url            VARCHAR(500) NOT NULL,
    mime_type           VARCHAR(80) NOT NULL,
    file_size_bytes     INTEGER NOT NULL,
    uploaded_at         TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS diagnoses (
    id                      SERIAL PRIMARY KEY,
    repair_request_id       INTEGER REFERENCES repair_requests(id) ON DELETE CASCADE,
    customer_id             INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    device_category         VARCHAR(80) NOT NULL,
    device_brand            VARCHAR(100),
    device_model            VARCHAR(150),
    problem_description     TEXT NOT NULL,
    image_url               VARCHAR(500),
    detected_issue          VARCHAR(255) NOT NULL,
    possible_categories     TEXT NOT NULL, -- JSON array string
    explanation             TEXT NOT NULL,
    estimated_cost_min      NUMERIC(10, 2) NOT NULL,
    estimated_cost_max      NUMERIC(10, 2) NOT NULL,
    recommended_steps       TEXT NOT NULL, -- JSON array string
    diagnosis_note          TEXT NOT NULL,
    confidence_score        NUMERIC(5, 2), -- NULL when no real ML model is connected
    analysis_mode           VARCHAR(40) NOT NULL DEFAULT 'demo_heuristic',
    is_ml_model_connected   BOOLEAN NOT NULL DEFAULT FALSE,
    model_name              VARCHAR(120),
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS bookings (
    id                  SERIAL PRIMARY KEY,
    repair_request_id   INTEGER NOT NULL REFERENCES repair_requests(id) ON DELETE CASCADE,
    customer_id         INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    technician_id       INTEGER NOT NULL REFERENCES technician_profiles(id) ON DELETE CASCADE,
    scheduled_date      DATE NOT NULL,
    time_slot           VARCHAR(50) NOT NULL,
    service_address     TEXT NOT NULL,
    status              VARCHAR(30) NOT NULL DEFAULT 'pending'
                        CHECK (status IN ('pending', 'confirmed', 'rejected', 'completed', 'cancelled')),
    notes               TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS repair_status_history (
    id                  SERIAL PRIMARY KEY,
    repair_request_id   INTEGER NOT NULL REFERENCES repair_requests(id) ON DELETE CASCADE,
    status              VARCHAR(40) NOT NULL,
    note                TEXT,
    updated_by_user_id  INTEGER REFERENCES users(id) ON DELETE SET NULL,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS payments (
    id                      SERIAL PRIMARY KEY,
    invoice_number          VARCHAR(50) NOT NULL UNIQUE,
    repair_request_id       INTEGER NOT NULL REFERENCES repair_requests(id) ON DELETE CASCADE,
    customer_id             INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    technician_id           INTEGER REFERENCES technician_profiles(id) ON DELETE SET NULL,
    repair_amount           NUMERIC(10, 2) NOT NULL,
    service_charge          NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    tax_amount              NUMERIC(10, 2) NOT NULL DEFAULT 0.00,
    total_amount            NUMERIC(10, 2) NOT NULL,
    currency                VARCHAR(10) NOT NULL DEFAULT 'INR',
    razorpay_order_id       VARCHAR(100) UNIQUE,
    razorpay_payment_id     VARCHAR(100),
    razorpay_signature      VARCHAR(255),
    payment_mode            VARCHAR(30) NOT NULL DEFAULT 'demo_razorpay',
    status                  VARCHAR(30) NOT NULL DEFAULT 'created'
                            CHECK (status IN ('created', 'paid', 'failed', 'refunded')),
    failure_reason          TEXT,
    paid_at                 TIMESTAMPTZ,
    created_at              TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS reviews (
    id                  SERIAL PRIMARY KEY,
    repair_request_id   INTEGER NOT NULL UNIQUE REFERENCES repair_requests(id) ON DELETE CASCADE,
    customer_id         INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    technician_id       INTEGER NOT NULL REFERENCES technician_profiles(id) ON DELETE CASCADE,
    rating              INTEGER NOT NULL CHECK (rating BETWEEN 1 AND 5),
    comment             TEXT,
    admin_flagged       BOOLEAN NOT NULL DEFAULT FALSE,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS notifications (
    id                  SERIAL PRIMARY KEY,
    user_id             INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    title               VARCHAR(160) NOT NULL,
    message             TEXT NOT NULL,
    category            VARCHAR(40) NOT NULL DEFAULT 'general',
    channel             VARCHAR(20) NOT NULL DEFAULT 'in_app',
    related_repair_id   INTEGER REFERENCES repair_requests(id) ON DELETE SET NULL,
    is_read             BOOLEAN NOT NULL DEFAULT FALSE,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS complaints (
    id                  SERIAL PRIMARY KEY,
    user_id             INTEGER NOT NULL REFERENCES users(id) ON DELETE CASCADE,
    repair_request_id   INTEGER REFERENCES repair_requests(id) ON DELETE SET NULL,
    subject             VARCHAR(200) NOT NULL,
    description         TEXT NOT NULL,
    status              VARCHAR(30) NOT NULL DEFAULT 'open'
                        CHECK (status IN ('open', 'in_review', 'resolved')),
    admin_response      TEXT,
    created_at          TIMESTAMPTZ NOT NULL DEFAULT NOW(),
    updated_at          TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE TABLE IF NOT EXISTS contact_messages (
    id          SERIAL PRIMARY KEY,
    name        VARCHAR(150) NOT NULL,
    email       VARCHAR(255) NOT NULL,
    phone       VARCHAR(30),
    subject     VARCHAR(200) NOT NULL,
    message     TEXT NOT NULL,
    created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

-- Indexes for fast lookups
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_repairs_customer ON repair_requests(customer_id);
CREATE INDEX IF NOT EXISTS idx_repairs_tech ON repair_requests(assigned_technician_id);
CREATE INDEX IF NOT EXISTS idx_repairs_status ON repair_requests(status);
CREATE INDEX IF NOT EXISTS idx_tech_loc_coords ON technician_locations(latitude, longitude);
CREATE INDEX IF NOT EXISTS idx_bookings_tech_date ON bookings(technician_id, scheduled_date);
CREATE INDEX IF NOT EXISTS idx_payments_customer ON payments(customer_id);
CREATE INDEX IF NOT EXISTS idx_notifications_user_read ON notifications(user_id, is_read);
