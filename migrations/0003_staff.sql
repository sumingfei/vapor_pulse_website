-- Each staff member has their own passcode. Rows are added by hand, never here:
-- this file is in git, and names, numbers and passcodes should not be.
CREATE TABLE staff (
  phone         TEXT PRIMARY KEY,
  name          TEXT NOT NULL,
  -- SHA-256 of "<E.164 phone>:<passcode>".
  passcode_hash TEXT NOT NULL
);
