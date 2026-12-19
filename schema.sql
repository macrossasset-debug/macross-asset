-- Macross Asset D1 schema
CREATE TABLE IF NOT EXISTS listings (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  code TEXT UNIQUE NOT NULL,            -- MA001, MA002 ...
  slug TEXT UNIQUE NOT NULL,
  title TEXT NOT NULL,
  project TEXT,                         -- condo / building name
  deal TEXT NOT NULL DEFAULT 'rent',    -- rent | sale | both
  rent_price INTEGER,                   -- THB / month (long-term lease)
  rent_short_price INTEGER,             -- THB / month for a short lease (optional)
  rent_short_months INTEGER,            -- length of that short lease, e.g. 6
  sale_price INTEGER,                   -- THB
  station TEXT,                         -- station slug (see src/data.js)
  walk_min INTEGER,
  bedrooms INTEGER DEFAULT 1,           -- 0 = studio
  bathrooms INTEGER DEFAULT 1,
  size_sqm REAL,
  floor TEXT,
  furnished TEXT DEFAULT 'Fully furnished',
  pets INTEGER DEFAULT 0,
  features TEXT,                        -- comma separated
  description TEXT,
  images TEXT DEFAULT '[]',             -- JSON array of URLs
  map_query TEXT,                       -- e.g. building name for Google Maps
  lat REAL, lng REAL,
  owner_name TEXT, owner_contact TEXT, owner_note TEXT,  -- private, admin only
  available_from TEXT,                  -- 'Now', 'Available soon' or YYYY-MM-DD
  status TEXT NOT NULL DEFAULT 'available', -- available | reserved | rented | sold | hidden
  featured INTEGER DEFAULT 0,
  is_sample INTEGER DEFAULT 0,
  created_at TEXT NOT NULL,
  updated_at TEXT NOT NULL
);
CREATE INDEX IF NOT EXISTS idx_listings_station ON listings(station);
CREATE INDEX IF NOT EXISTS idx_listings_status ON listings(status);

CREATE TABLE IF NOT EXISTS leads (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  created_at TEXT NOT NULL,
  kind TEXT DEFAULT 'tenant',           -- tenant | buyer | owner | general
  name TEXT, email TEXT, phone TEXT, contact_pref TEXT,
  message TEXT,
  listing_id INTEGER, listing_code TEXT,
  budget TEXT, move_in TEXT, station TEXT, bedrooms TEXT,
  page TEXT, referrer TEXT,
  utm_source TEXT, utm_medium TEXT, utm_campaign TEXT,
  country TEXT, sid TEXT,
  status TEXT DEFAULT 'new',            -- new | contacted | viewing | negotiating | won | lost
  note TEXT,
  updated_at TEXT
);
CREATE INDEX IF NOT EXISTS idx_leads_created ON leads(created_at);

CREATE TABLE IF NOT EXISTS events (
  id INTEGER PRIMARY KEY AUTOINCREMENT,
  ts TEXT NOT NULL,
  day TEXT NOT NULL,                    -- YYYY-MM-DD (Bangkok time)
  sid TEXT, type TEXT NOT NULL,         -- page_view | listing_view | search | click_whatsapp | click_line | click_phone | click_email | lead
  path TEXT, listing_id INTEGER, station TEXT,
  source TEXT,                          -- utm_source or referrer host or 'direct'
  medium TEXT, campaign TEXT,
  device TEXT, country TEXT, meta TEXT
);
CREATE INDEX IF NOT EXISTS idx_events_day ON events(day);
CREATE INDEX IF NOT EXISTS idx_events_type ON events(type, day);

CREATE TABLE IF NOT EXISTS areas (
  slug TEXT PRIMARY KEY,
  lead TEXT, intro TEXT,
  updated_at TEXT
);

CREATE TABLE IF NOT EXISTS settings (
  key TEXT PRIMARY KEY,
  value TEXT
);

-- Listing photos when no R2 bucket is bound (images are resized in the browser before upload)
CREATE TABLE IF NOT EXISTS images (
  key TEXT PRIMARY KEY,
  type TEXT,
  data BLOB,
  created_at TEXT
);
