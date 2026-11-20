import "server-only";
import pg from "pg";

// date -> "YYYY-MM-DD" string (no JS timezone shifts); int8/count -> number
pg.types.setTypeParser(1082, (v) => v);
pg.types.setTypeParser(20, (v) => Number(v));
pg.types.setTypeParser(1700, (v) => Number(v));

const g = globalThis as unknown as { pool?: pg.Pool };

export const pool =
  g.pool ??
  (g.pool = new pg.Pool({
    connectionString: process.env.DATABASE_URL,
    max: 10,
    options: "-c timezone=Asia/Bangkok",
  }));

export async function q<T = Record<string, unknown>>(text: string, params: unknown[] = []) {
  return (await pool.query(text, params)).rows as T[];
}
