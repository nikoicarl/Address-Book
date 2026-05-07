-- User delivery addresses
CREATE TABLE IF NOT EXISTS user_addresses (
  id           UUID        PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id      UUID        NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  label        TEXT        CHECK (label IN ('home', 'work', 'other')),
  first_name   TEXT,
  last_name    TEXT,
  phone        TEXT,
  address_line1 TEXT       NOT NULL,
  address_line2 TEXT,
  city         TEXT        NOT NULL,
  province     TEXT,
  postal_code  TEXT,
  country      TEXT        NOT NULL,
  is_default   BOOLEAN     NOT NULL DEFAULT FALSE,
  created_at   TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at   TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_user_addresses_user_id ON user_addresses(user_id);

-- Only one default address per user
CREATE UNIQUE INDEX IF NOT EXISTS idx_user_addresses_one_default
  ON user_addresses(user_id)
  WHERE is_default = TRUE;
