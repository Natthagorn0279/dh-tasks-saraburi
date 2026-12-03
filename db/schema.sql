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
  status         text NOT NULL CHECK (status IN ('OPEN','IN_PROGRESS','WAITING_REQUESTER','RESOLVED','CLOSED','DONE','CANCELLED')),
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

-- Profile pictures live in the DB (resized to ~256px in the browser, capped server-side), so there is no uploads folder to back up.
ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar bytea;
ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_type text;
ALTER TABLE users ADD COLUMN IF NOT EXISTS avatar_at timestamptz;

-- Time of day the work happened (Bangkok). Existing rows are backfilled from created_at; new rows default to now.
ALTER TABLE work_items ADD COLUMN IF NOT EXISTS work_time time;
UPDATE work_items SET work_time = (created_at AT TIME ZONE 'Asia/Bangkok')::time(0) WHERE work_time IS NULL;
ALTER TABLE work_items ALTER COLUMN work_time SET DEFAULT (now()::time(0));

-- Cancelled tickets: widen the status check on databases created before CANCELLED existed.
ALTER TABLE work_items DROP CONSTRAINT IF EXISTS work_items_status_check;
ALTER TABLE work_items ADD CONSTRAINT work_items_status_check
  CHECK (status IN ('OPEN','IN_PROGRESS','WAITING_REQUESTER','RESOLVED','CLOSED','DONE','CANCELLED'));

-- Nickname (shown in the public request form) and short duty tags per staff member.
ALTER TABLE users ADD COLUMN IF NOT EXISTS nickname text NOT NULL DEFAULT '';
ALTER TABLE users ADD COLUMN IF NOT EXISTS duties text[] NOT NULL DEFAULT '{}';

-- Public requests now come from a signed-in intranet EmpID (no name stored; names are read from the intranet when shown).
ALTER TABLE work_items ADD COLUMN IF NOT EXISTS requester_emp_id text;
CREATE INDEX IF NOT EXISTS work_items_requester_emp_idx ON work_items (requester_emp_id);
-- Requests no longer need a system "public-request" user as their reporter.
ALTER TABLE work_items ALTER COLUMN reporter_id DROP NOT NULL;
ALTER TABLE work_item_status_log ALTER COLUMN changed_by DROP NOT NULL;
UPDATE work_items SET reporter_id = NULL WHERE reporter_id IN (SELECT id FROM users WHERE username = 'public-request');
UPDATE work_item_status_log SET changed_by = NULL WHERE changed_by IN (SELECT id FROM users WHERE username = 'public-request');
DELETE FROM users WHERE username = 'public-request';

-- Failed sign-ins on the public pages, used to throttle password guessing.
CREATE TABLE IF NOT EXISTS login_attempts (key text NOT NULL, at timestamptz NOT NULL DEFAULT now());
CREATE INDEX IF NOT EXISTS login_attempts_idx ON login_attempts (key, at);

-- Files attached to a request or work item (kept in the database, so one backup covers everything), and delivery links.
CREATE TABLE IF NOT EXISTS attachments (
  id           serial PRIMARY KEY,
  work_item_id int NOT NULL REFERENCES work_items(id) ON DELETE CASCADE,
  filename     text NOT NULL,
  content_type text NOT NULL DEFAULT 'application/octet-stream',
  size         int NOT NULL,
  data         bytea NOT NULL,
  uploaded_by  int REFERENCES users(id) ON DELETE SET NULL,
  by_requester boolean NOT NULL DEFAULT false,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS attachments_item_idx ON attachments (work_item_id);
-- Free-text notes on a work item (delivery message, intranet link, anything). Replaces the earlier links-only table.
CREATE TABLE IF NOT EXISTS work_item_notes (
  id           serial PRIMARY KEY,
  work_item_id int NOT NULL REFERENCES work_items(id) ON DELETE CASCADE,
  body         text NOT NULL,
  added_by     int REFERENCES users(id) ON DELETE SET NULL,
  created_at   timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS work_item_notes_item_idx ON work_item_notes (work_item_id);
DO $$ BEGIN
  IF to_regclass('public.work_item_links') IS NOT NULL THEN
    INSERT INTO work_item_notes (work_item_id, body, added_by, created_at)
      SELECT work_item_id, url, added_by, created_at FROM work_item_links ORDER BY id;
    DROP TABLE work_item_links;
  END IF;
END $$;

-- Satisfaction rating: the requester scores a request (1-5) once it is resolved or closed.
ALTER TABLE work_items ADD COLUMN IF NOT EXISTS rating smallint CHECK (rating BETWEEN 1 AND 5);
ALTER TABLE work_items ADD COLUMN IF NOT EXISTS rating_comment text NOT NULL DEFAULT '';
ALTER TABLE work_items ADD COLUMN IF NOT EXISTS rated_at timestamptz;

-- Who did what: sign-ins, edits, deletions. Written by the app (src/lib/audit.ts), read by admins.
CREATE TABLE IF NOT EXISTS audit_log (
  id       bigserial PRIMARY KEY,
  at       timestamptz NOT NULL DEFAULT now(),
  actor_id int REFERENCES users(id) ON DELETE SET NULL,
  actor    text NOT NULL,
  action   text NOT NULL,
  target   text NOT NULL DEFAULT '',
  detail   text NOT NULL DEFAULT ''
);
CREATE INDEX IF NOT EXISTS audit_log_at_idx ON audit_log (at DESC);

-- Token for the Windows notification helper (one per staff member; NULL = notifications off).
ALTER TABLE users ADD COLUMN IF NOT EXISTS notify_token text UNIQUE;

-- When the requester last changed their own request (shown to staff).
ALTER TABLE work_items ADD COLUMN IF NOT EXISTS edited_at timestamptz;

-- Personal templates for frequent requests (owner 'emp:<EmpID>') and routine work logs (owner 'user:<id>').
CREATE TABLE IF NOT EXISTS templates (
  id         serial PRIMARY KEY,
  owner      text NOT NULL,
  kind       text NOT NULL CHECK (kind IN ('TICKET','DAILY')),
  name       text NOT NULL,
  data       jsonb NOT NULL DEFAULT '{}',
  created_at timestamptz NOT NULL DEFAULT now(),
  UNIQUE (owner, kind, name)
);
-- Request templates are now set by staff (owner 'shared') and only picked by requesters; drop the earlier per-requester ones.
DELETE FROM templates WHERE kind = 'TICKET' AND owner LIKE 'emp:%';

ALTER TABLE work_item_notes ADD COLUMN IF NOT EXISTS edited_at timestamptz;
-- The staff member the requester asked for, kept apart from the current assignee (who may differ after accepting/taking over).
ALTER TABLE work_items ADD COLUMN IF NOT EXISTS requested_assignee_id int REFERENCES users(id);
UPDATE work_items SET requested_assignee_id = assignee_id WHERE requested_assignee_id IS NULL AND assignee_id IS NOT NULL AND requester_emp_id IS NOT NULL AND status = 'OPEN';

-- Live updates: any change to an item, its notes or its files pings the app (LISTEN dh_change), which pushes it to open pages over SSE.
CREATE OR REPLACE FUNCTION dh_notify() RETURNS trigger LANGUAGE plpgsql AS $$
BEGIN
  IF TG_TABLE_NAME = 'work_items' THEN
    PERFORM pg_notify('dh_change', COALESCE(NEW.id, OLD.id)::text);
  ELSE
    PERFORM pg_notify('dh_change', COALESCE(NEW.work_item_id, OLD.work_item_id)::text);
  END IF;
  RETURN NULL;
END $$;
DROP TRIGGER IF EXISTS dh_notify_items ON work_items;
CREATE TRIGGER dh_notify_items AFTER INSERT OR UPDATE OR DELETE ON work_items FOR EACH ROW EXECUTE FUNCTION dh_notify();
DROP TRIGGER IF EXISTS dh_notify_notes ON work_item_notes;
CREATE TRIGGER dh_notify_notes AFTER INSERT OR UPDATE OR DELETE ON work_item_notes FOR EACH ROW EXECUTE FUNCTION dh_notify();
DROP TRIGGER IF EXISTS dh_notify_files ON attachments;
CREATE TRIGGER dh_notify_files AFTER INSERT OR UPDATE OR DELETE ON attachments FOR EACH ROW EXECUTE FUNCTION dh_notify();

-- Display order of categories (the order staff set in settings; used by every category dropdown).
ALTER TABLE categories ADD COLUMN IF NOT EXISTS sort_order int NOT NULL DEFAULT 0;
UPDATE categories c SET sort_order = r.n FROM (SELECT id, row_number() OVER (ORDER BY name) AS n FROM categories) r WHERE c.id = r.id AND NOT EXISTS (SELECT 1 FROM categories WHERE sort_order > 0);

-- Which layout of the work detail page each staff member prefers.
ALTER TABLE users ADD COLUMN IF NOT EXISTS detail_layout text NOT NULL DEFAULT 'classic';

-- When the requester last opened their request (drives the "updated by staff" note on the tracking list).
ALTER TABLE work_items ADD COLUMN IF NOT EXISTS requester_seen_at timestamptz;
