CREATE TABLE categories (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL CHECK(length(name) BETWEEN 1 AND 80),
  description TEXT NOT NULL DEFAULT '',
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now'))
);
CREATE TABLE products (
  id TEXT PRIMARY KEY NOT NULL,
  name TEXT NOT NULL CHECK(length(name) BETWEEN 1 AND 120),
  description TEXT NOT NULL DEFAULT '',
  category_id TEXT REFERENCES categories(id) ON DELETE SET NULL,
  kind TEXT NOT NULL CHECK(kind IN ('clothing','objects','mockups')),
  price_cents INTEGER NOT NULL CHECK(price_cents BETWEEN 0 AND 100000000),
  image_url TEXT NOT NULL DEFAULT '',
  checkout_url TEXT NOT NULL DEFAULT '' CHECK(checkout_url = '' OR checkout_url LIKE 'https://%'),
  status TEXT NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published')),
  featured INTEGER NOT NULL DEFAULT 0 CHECK(featured IN (0,1)),
  created_at TEXT NOT NULL DEFAULT (strftime('%Y-%m-%dT%H:%M:%fZ','now')),
  CHECK(status <> 'published' OR image_url <> '')
);
CREATE TABLE user_roles (
  id TEXT PRIMARY KEY NOT NULL,
  user_id TEXT NOT NULL,
  role TEXT NOT NULL CHECK(role='admin'),
  UNIQUE(user_id,role)
);
CREATE INDEX products_status_created ON products(status, created_at DESC,id);
CREATE INDEX products_category ON products(category_id);
CREATE INDEX products_kind ON products(kind);
CREATE INDEX products_image ON products(image_url,status);
