-- Cottage Randwick orders — Cloudflare D1 schema.
-- Apply with: npx wrangler d1 execute cottage-randwick-orders --file=schema.sql --remote
-- (after `wrangler d1 create cottage-randwick-orders` in the
-- cottagerandwick@gmail.com Cloudflare account, and the returned
-- database_id is pasted into worker/wrangler.toml)

CREATE TABLE IF NOT EXISTS orders (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT NOT NULL UNIQUE,
  fulfil TEXT NOT NULL,              -- Dine-In | Pickup | Delivery
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  address TEXT NOT NULL DEFAULT '',
  items TEXT NOT NULL,               -- JSON: [{label, qty, unit}]
  subtotal REAL NOT NULL,
  delivery_fee REAL NOT NULL DEFAULT 0,
  total REAL NOT NULL,
  status TEXT NOT NULL DEFAULT 'new', -- new | confirmed | done | cancelled
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_orders_created ON orders (created_at DESC);
CREATE INDEX IF NOT EXISTS idx_orders_number ON orders (number);

-- Follow-up emails (the 2–3 day automation): one row per order emailed,
-- so a customer is never emailed twice about the same order.
CREATE TABLE IF NOT EXISTS followups (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  order_id INTEGER NOT NULL UNIQUE,
  email TEXT NOT NULL,
  sent_at TEXT NOT NULL DEFAULT (datetime('now'))
);

-- Table reservations.
CREATE TABLE IF NOT EXISTS reservations (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  number TEXT NOT NULL UNIQUE,
  date TEXT NOT NULL,                -- YYYY-MM-DD
  time TEXT NOT NULL,                -- e.g. 7:00 PM
  guests INTEGER NOT NULL,
  name TEXT NOT NULL,
  phone TEXT NOT NULL,
  email TEXT NOT NULL,
  note TEXT NOT NULL DEFAULT '',
  status TEXT NOT NULL DEFAULT 'new', -- new | confirmed | done | cancelled
  created_at TEXT NOT NULL DEFAULT (datetime('now'))
);

CREATE INDEX IF NOT EXISTS idx_reservations_date ON reservations (date, time);
