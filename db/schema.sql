-- Idempotent. Session timezone is Asia/Bangkok (set in the app pool), so ::date groups by Thai day.
CREATE TABLE IF NOT EXISTS users (
  id            serial PRIMARY KEY,
  username      text NOT NULL UNIQUE,
  name          text NOT NULL,
  password_hash text NOT NULL,
  role          text NOT NULL CHECK (role IN ('STAFF','MANAGER','ADMIN')),
  active        boolean NOT NULL DEFAULT true,
  created_at    timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS categories (
  id     serial PRIMARY KEY,
  name   text NOT NULL UNIQUE,
  active boolean NOT NULL DEFAULT true
);

CREATE TABLE IF NOT EXISTS work_items (
  id             serial PRIMARY KEY,
  type           text NOT NULL CHECK (type IN ('TICKET','DAILY')),
  title          text NOT NULL,
  description    text NOT NULL DEFAULT '',
  category_id    int REFERENCES categories(id),
  requester_unit text NOT NULL DEFAULT '',
  requester_name text NOT NULL DEFAULT '',
  priority       text NOT NULL DEFAULT 'NORMAL' CHECK (priority IN ('LOW','NORMAL','HIGH','URGENT')),
  status         text NOT NULL CHECK (status IN ('OPEN','IN_PROGRESS','RESOLVED','CLOSED','DONE')),
  reporter_id    int NOT NULL REFERENCES users(id),
  assignee_id    int REFERENCES users(id),
  work_date      date NOT NULL DEFAULT (now()::date),
  minutes_spent  int NOT NULL DEFAULT 0 CHECK (minutes_spent >= 0),
  created_at     timestamptz NOT NULL DEFAULT now(),
  started_at     timestamptz,
  resolved_at    timestamptz,
  updated_at     timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS work_items_date_idx ON work_items (work_date);
CREATE INDEX IF NOT EXISTS work_items_status_idx ON work_items (status);
CREATE INDEX IF NOT EXISTS work_items_assignee_idx ON work_items (assignee_id);

CREATE TABLE IF NOT EXISTS work_item_status_log (
  id           serial PRIMARY KEY,
  work_item_id int NOT NULL REFERENCES work_items(id) ON DELETE CASCADE,
  from_status  text,
  to_status    text NOT NULL,
  changed_by   int NOT NULL REFERENCES users(id),
  changed_at   timestamptz NOT NULL DEFAULT now()
);
