import "server-only";
import { timingSafeEqual } from "node:crypto";
import sql from "mssql";

// Read-only access to the hospital intranet SQL Server: staff logins (Saraburi.dbo.Emp) and Thai names (SSBDatabase.dbo.PYREXT).
// Nothing is written there and no intranet password is ever stored by this app.

const g = globalThis as unknown as { intranet?: Promise<sql.ConnectionPool> };

function pool() {
  if (!g.intranet) {
    const password = process.env.INTRANET_DB_PASS;
    if (!password) return Promise.reject(new Error("INTRANET_DB_PASS is not set"));
    const p = new sql.ConnectionPool({
      server: process.env.INTRANET_DB_HOST || "10.0.1.1",
      user: process.env.INTRANET_DB_USER || "readonly_ai",
      password,
      database: process.env.INTRANET_DB_NAME || "SSBDatabase",
      options: { encrypt: false, trustServerCertificate: true },
      connectionTimeout: 8000,
      requestTimeout: 8000,
      pool: { max: 4, idleTimeoutMillis: 30000 },
    });
    g.intranet = p.connect().catch((e) => { g.intranet = undefined; throw e; });
  }
  return g.intranet;
}

export type LoginResult = { ok: true; empId: string } | { ok: false; reason: "invalid" | "down" };

const same = (a: string, b: string) => {
  const x = Buffer.from(a), y = Buffer.from(b);
  return x.length === y.length && timingSafeEqual(x, y);
};

/** Checks an intranet login. The same "invalid" answer covers unknown ID, wrong password, blank password, locked and left-the-hospital accounts. */
export async function checkLogin(empId: string, password: string): Promise<LoginResult> {
  if (!empId || !password || empId.length > 20 || password.length > 100) return { ok: false, reason: "invalid" };
  try {
    const r = await (await pool()).request().input("id", sql.VarChar(20), empId).query<{
      EmpID: string; PassWord: string | null; Lock: number; TERMINATEDATE: Date | null;
    }>(`SELECT e.EmpID, e.PassWord, e.Lock, p.TERMINATEDATE
          FROM Saraburi.dbo.Emp e LEFT JOIN dbo.PYREXT p ON p.PAYROLLNO = e.EmpID
         WHERE e.EmpID = @id`);
    const row = r.recordset[0];
    // Compare in JS: SQL Server's default collation would ignore case and trailing spaces in a password.
    if (!row || !row.PassWord || row.Lock !== 0 || !same(row.PassWord, password)) return { ok: false, reason: "invalid" };
    if (row.TERMINATEDATE && row.TERMINATEDATE.getTime() <= Date.now()) return { ok: false, reason: "invalid" };
    return { ok: true, empId: row.EmpID.trim() };
  } catch (e) {
    console.error("intranet login lookup failed", e instanceof Error ? e.message : e);
    return { ok: false, reason: "down" };
  }
}

// Names change rarely; a short cache keeps list pages from hitting the intranet on every view.
const cache = new Map<string, { name: string; at: number }>();
const TTL = 10 * 60 * 1000;

// The HR table prefixes every first and last name with one extra character; drop it before use.
const cut = (s: string | null) => (s ?? "").trim().slice(1).trim();

/** EmpID -> "ชื่อ นามสกุล". IDs that cannot be resolved (intranet down, no HR row) are simply missing from the map. */
export async function empNames(ids: string[]): Promise<Map<string, string>> {
  const out = new Map<string, string>();
  const missing: string[] = [];
  for (const id of new Set(ids.filter(Boolean))) {
    const c = cache.get(id);
    if (c && Date.now() - c.at < TTL) out.set(id, c.name); else missing.push(id);
  }
  for (let i = 0; i < missing.length; i += 500) {
    const chunk = missing.slice(i, i + 500);
    try {
      const req = (await pool()).request();
      chunk.forEach((id, n) => req.input(`p${n}`, sql.VarChar(20), id));
      const r = await req.query<{ PAYROLLNO: string; f: string | null; l: string | null }>(
        `SELECT PAYROLLNO, FIRSTTHAINAME AS f, LASTTHAINAME AS l FROM dbo.PYREXT WHERE PAYROLLNO IN (${chunk.map((_, n) => `@p${n}`).join(",")})`);
      for (const row of r.recordset) {
        const name = `${cut(row.f)} ${cut(row.l)}`.trim();
        if (name) { const id = row.PAYROLLNO.trim(); cache.set(id, { name, at: Date.now() }); out.set(id, name); }
      }
    } catch (e) {
      console.error("intranet name lookup failed", e instanceof Error ? e.message : e);
    }
  }
  return out;
}

/** Employee IDs whose Thai name contains `text` (for the staff-side "ผู้แจ้ง" search). */
export async function empIdsByName(text: string): Promise<string[]> {
  try {
    const like = `%${text.replace(/[%_[\]]/g, "[$&]")}%`;
    const r = await (await pool()).request().input("t", sql.NVarChar(120), like)
      .query<{ id: string }>("SELECT TOP 100 PAYROLLNO AS id FROM dbo.PYREXT WHERE SUBSTRING(LTRIM(RTRIM(FIRSTTHAINAME)), 2, 200) + ' ' + SUBSTRING(LTRIM(RTRIM(LASTTHAINAME)), 2, 200) LIKE @t");
    return r.recordset.map((x) => x.id.trim());
  } catch (e) {
    console.error("intranet name search failed", e instanceof Error ? e.message : e);
    return [];
  }
}

/** Division names for display: old ("เก่า") and test rows are dropped, and the "(ใหม่)" marker is removed. */
const divisionLabel = (n: string | null) => {
  const t = (n ?? "").trim();
  if (!t || /เก่า|test/i.test(t)) return "";
  return t.replace(/\s*\(ใหม่\)/g, "").trim();
};

let divisions: { at: number; names: string[] } | undefined;

/** Division names (SSBDatabase.dbo.divisioncode) offered as suggestions on the request form. Empty if the intranet is unreachable. */
export async function listDivisions(): Promise<string[]> {
  if (divisions && Date.now() - divisions.at < TTL) return divisions.names;
  try {
    const r = await (await pool()).request().query<{ name: string | null }>("SELECT DISTINCT LTRIM(RTRIM([กลุ่มงาน])) AS name FROM dbo.divisioncode WHERE [กลุ่มงาน] IS NOT NULL ORDER BY name");
    const names = [...new Set(r.recordset.map((x) => divisionLabel(x.name)).filter((n) => n && n.length <= 100))];
    divisions = { at: Date.now(), names };
    return names;
  } catch (e) {
    console.error("intranet division lookup failed", e instanceof Error ? e.message : e);
    return divisions?.names ?? [];
  }
}

/** The requester's own division: PYREXT.DIVISION looked up in dbo.divisioncode. Empty if unknown or the intranet is down. */
export async function empDivision(empId: string): Promise<string> {
  try {
    const r = await (await pool()).request().input("id", sql.VarChar(20), empId).query<{ name: string | null }>(
      `SELECT TOP 1 LTRIM(RTRIM(d.[กลุ่มงาน])) AS name
         FROM dbo.PYREXT e
         JOIN dbo.divisioncode d ON LTRIM(RTRIM(d.division)) = LTRIM(RTRIM(e.DIVISION))
        WHERE RTRIM(e.PAYROLLNO) = @id`);
    const name = divisionLabel(r.recordset[0]?.name ?? null);
    return name.length <= 100 ? name : "";
  } catch (e) {
    console.error("intranet division lookup failed", e instanceof Error ? e.message : e);
    return "";
  }
}
