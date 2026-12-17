-- Bring a Friend vouchers. All times are Unix seconds; phones are E.164.

CREATE TABLE customers (
  phone      TEXT PRIMARY KEY,
  name       TEXT,
  created_at INTEGER NOT NULL
);

-- One shareable offer = one QR code = one friend.
CREATE TABLE offers (
  code           TEXT PRIMARY KEY,
  referrer_phone TEXT NOT NULL REFERENCES customers(phone),
  friend_label   TEXT,
  created_at     INTEGER NOT NULL,
  expires_at     INTEGER NOT NULL,
  -- Filled in when the store scans it.
  claim_id       TEXT UNIQUE,
  claimed_at     INTEGER,
  claimed_by     TEXT,
  friend_phone   TEXT UNIQUE
);
CREATE INDEX offers_by_referrer ON offers(referrer_phone, created_at);

CREATE TABLE vouchers (
  id          TEXT PRIMARY KEY,
  phone       TEXT NOT NULL REFERENCES customers(phone),
  offer_code  TEXT NOT NULL REFERENCES offers(code),
  role        TEXT NOT NULL CHECK (role IN ('referrer', 'friend')),
  created_at  INTEGER NOT NULL,
  expires_at  INTEGER NOT NULL,
  redeemed_at INTEGER,
  redeemed_by TEXT,
  redeemed_as TEXT CHECK (redeemed_as IN ('percent', 'amount')),
  UNIQUE (offer_code, role)
);
CREATE INDEX vouchers_by_phone ON vouchers(phone, created_at);

-- Only the SHA-256 of a session token is stored.
CREATE TABLE sessions (
  token_hash TEXT PRIMARY KEY,
  kind       TEXT NOT NULL CHECK (kind IN ('customer', 'staff')),
  subject    TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);

-- Unused: sign-in no longer sends codes.
CREATE TABLE login_codes (
  phone      TEXT PRIMARY KEY,
  code_hash  TEXT NOT NULL,
  expires_at INTEGER NOT NULL
);

CREATE TABLE rate_limits (
  key    TEXT PRIMARY KEY,
  bucket INTEGER NOT NULL,
  count  INTEGER NOT NULL
);
