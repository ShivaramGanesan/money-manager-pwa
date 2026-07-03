CREATE TABLE transactions (
  id TEXT PRIMARY KEY,
  date INTEGER,          -- timestamp (important for filtering by month)
  type TEXT,            -- 'income' | 'expense'
  account TEXT,         -- account name (string reference for now)
  category TEXT,        -- category name (string reference for now)
  description TEXT,
  amount REAL
);

CREATE TABLE categories (
  id TEXT PRIMARY KEY,
  name TEXT,
  type TEXT             -- 'income' | 'expense'
);

CREATE TABLE accounts (
  id TEXT PRIMARY KEY,
  name TEXT
);