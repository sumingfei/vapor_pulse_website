-- One permanent QR code per customer, good for any number of new friends,
-- replaces single-use offers. Nothing had launched, so the old tables are empty.
DROP TABLE vouchers;
DROP TABLE offers;
DROP TABLE login_codes;

-- Set the first time the customer generates their offer; never changes.
ALTER TABLE customers ADD COLUMN code TEXT;
CREATE UNIQUE INDEX customers_by_code ON customers(code);

-- One row per friend a customer has brought in. A friend only counts once, ever.
CREATE TABLE referrals (
  id             TEXT PRIMARY KEY,
  referrer_phone TEXT NOT NULL REFERENCES customers(phone),
  friend_phone   TEXT NOT NULL UNIQUE,
  created_at     INTEGER NOT NULL,
  created_by     TEXT NOT NULL
);
CREATE INDEX referrals_by_referrer ON referrals(referrer_phone, created_at);

CREATE TABLE vouchers (
  id          TEXT PRIMARY KEY,
  phone       TEXT NOT NULL REFERENCES customers(phone),
  referral_id TEXT NOT NULL REFERENCES referrals(id),
  role        TEXT NOT NULL CHECK (role IN ('referrer', 'friend')),
  created_at  INTEGER NOT NULL,
  expires_at  INTEGER NOT NULL,
  redeemed_at INTEGER,
  redeemed_by TEXT,
  redeemed_as TEXT CHECK (redeemed_as IN ('percent', 'amount')),
  UNIQUE (referral_id, role)
);
CREATE INDEX vouchers_by_phone ON vouchers(phone, created_at);
