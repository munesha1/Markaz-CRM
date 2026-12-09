-- CRM SaaS Platform - PostgreSQL schema
-- Safe to run more than once (uses IF NOT EXISTS).
-- Run with:  npm run db:init   (from the backend folder)

CREATE TABLE IF NOT EXISTS companies (
  id          SERIAL PRIMARY KEY,
  name        VARCHAR(100) NOT NULL,
  email       VARCHAR(150) NOT NULL,
  created_at  TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS companies_email_lower_uq ON companies (LOWER(email));

CREATE TABLE IF NOT EXISTS employees (
  id             SERIAL PRIMARY KEY,
  company_id     INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  first_name     VARCHAR(100) NOT NULL,
  last_name      VARCHAR(100),
  email          VARCHAR(150),
  phone          VARCHAR(50),
  job_title      VARCHAR(100),
  department     VARCHAR(100),
  joining_date   DATE,
  status         VARCHAR(20) NOT NULL DEFAULT 'Active',
  profile_image  TEXT,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS employees_company_idx ON employees (company_id);

CREATE TABLE IF NOT EXISTS users (
  id             SERIAL PRIMARY KEY,
  company_id     INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  employee_id    INTEGER REFERENCES employees(id) ON DELETE SET NULL,
  name           VARCHAR(100) NOT NULL,
  email          VARCHAR(150) NOT NULL,
  password_hash  TEXT NOT NULL,
  role           VARCHAR(20) NOT NULL DEFAULT 'Employee',
  status         VARCHAR(20) NOT NULL DEFAULT 'Active',
  token_version  INTEGER NOT NULL DEFAULT 1,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE UNIQUE INDEX IF NOT EXISTS users_email_lower_uq ON users (LOWER(email));
CREATE INDEX IF NOT EXISTS users_company_idx ON users (company_id);

CREATE TABLE IF NOT EXISTS customers (
  id                    SERIAL PRIMARY KEY,
  company_id            INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  assigned_employee_id  INTEGER REFERENCES employees(id) ON DELETE SET NULL,
  first_name            VARCHAR(100) NOT NULL,
  last_name             VARCHAR(100),
  email                 VARCHAR(150),
  phone                 VARCHAR(50),
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS customers_company_idx ON customers (company_id);

CREATE TABLE IF NOT EXISTS products (
  id           SERIAL PRIMARY KEY,
  company_id   INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  name         VARCHAR(150) NOT NULL,
  description  TEXT,
  type         VARCHAR(20) NOT NULL DEFAULT 'Product',
  price        NUMERIC(12, 2) NOT NULL DEFAULT 0,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS products_company_idx ON products (company_id);

CREATE TABLE IF NOT EXISTS orders (
  id            SERIAL PRIMARY KEY,
  company_id    INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  customer_id   INTEGER REFERENCES customers(id) ON DELETE SET NULL,
  order_date    DATE NOT NULL DEFAULT CURRENT_DATE,
  status        VARCHAR(30) NOT NULL DEFAULT 'Pending',
  total_amount  NUMERIC(12, 2) NOT NULL DEFAULT 0,
  created_at    TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS orders_company_idx ON orders (company_id);

CREATE TABLE IF NOT EXISTS order_items (
  id          SERIAL PRIMARY KEY,
  order_id    INTEGER NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
  product_id  INTEGER REFERENCES products(id) ON DELETE SET NULL,
  quantity    INTEGER NOT NULL CHECK (quantity > 0),
  unit_price  NUMERIC(12, 2) NOT NULL DEFAULT 0
);
CREATE INDEX IF NOT EXISTS order_items_order_idx ON order_items (order_id);

CREATE TABLE IF NOT EXISTS invoices (
  id              SERIAL PRIMARY KEY,
  company_id      INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  customer_id     INTEGER REFERENCES customers(id) ON DELETE SET NULL,
  order_id        INTEGER REFERENCES orders(id) ON DELETE SET NULL,
  invoice_number  VARCHAR(50) NOT NULL,
  invoice_date    DATE NOT NULL DEFAULT CURRENT_DATE,
  due_date        DATE,
  status          VARCHAR(30) NOT NULL DEFAULT 'Unpaid',
  total_amount    NUMERIC(12, 2) NOT NULL DEFAULT 0,
  created_at      TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS invoices_company_idx ON invoices (company_id);

CREATE TABLE IF NOT EXISTS calendar_events (
  id           SERIAL PRIMARY KEY,
  company_id   INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  employee_id  INTEGER REFERENCES employees(id) ON DELETE SET NULL,
  customer_id  INTEGER REFERENCES customers(id) ON DELETE SET NULL,
  title        VARCHAR(150) NOT NULL,
  description  TEXT,
  start_time   TIMESTAMPTZ NOT NULL,
  end_time     TIMESTAMPTZ NOT NULL,
  event_type   VARCHAR(30),
  status       VARCHAR(30),
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS calendar_events_company_idx ON calendar_events (company_id);

CREATE TABLE IF NOT EXISTS tasks (
  id                    SERIAL PRIMARY KEY,
  company_id            INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  assigned_employee_id  INTEGER REFERENCES employees(id) ON DELETE SET NULL,
  customer_id           INTEGER REFERENCES customers(id) ON DELETE SET NULL,
  title                 VARCHAR(150) NOT NULL,
  description           TEXT,
  due_date              DATE,
  priority              VARCHAR(20),
  status                VARCHAR(30),
  created_at            TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS tasks_company_idx ON tasks (company_id);

-- Metadata for files stored in the private S3 bucket
CREATE TABLE IF NOT EXISTS files (
  id             SERIAL PRIMARY KEY,
  company_id     INTEGER NOT NULL REFERENCES companies(id) ON DELETE CASCADE,
  uploaded_by    INTEGER REFERENCES users(id) ON DELETE SET NULL,
  original_name  VARCHAR(255) NOT NULL,
  s3_key         TEXT NOT NULL UNIQUE,
  s3_bucket      VARCHAR(100) NOT NULL,
  mime_type      VARCHAR(150),
  size_bytes     BIGINT,
  entity_type    VARCHAR(30),
  entity_id      INTEGER,
  created_at     TIMESTAMPTZ NOT NULL DEFAULT NOW()
);
CREATE INDEX IF NOT EXISTS files_company_idx ON files (company_id);

-- Older databases created before token revocation existed
ALTER TABLE users ADD COLUMN IF NOT EXISTS token_version INTEGER NOT NULL DEFAULT 1;
