// Usage: node --env-file=.env scripts/db.mjs migrate|seed
import fs from "node:fs";
import pg from "pg";
import bcrypt from "bcryptjs";

const client = new pg.Client({ connectionString: process.env.DATABASE_URL });
await client.connect();
const cmd = process.argv[2];

if (cmd === "migrate") {
  await client.query(fs.readFileSync(new URL("../db/schema.sql", import.meta.url), "utf8"));
  console.log("schema applied");
} else if (cmd === "seed") {
  const { rows } = await client.query("SELECT count(*)::int AS n FROM users");
  if (rows[0].n === 0) {
    const user = process.env.SEED_ADMIN_USER || "admin";
    const pass = process.env.SEED_ADMIN_PASSWORD;
    if (!pass || pass.length < 8) throw new Error("Set SEED_ADMIN_PASSWORD (8+ chars) in .env");
    await client.query(
      "INSERT INTO users (username,name,password_hash,role) VALUES ($1,$2,$3,'ADMIN')",
      [user, "ผู้ดูแลระบบ", await bcrypt.hash(pass, 10)],
    );
    console.log(`admin '${user}' created`);
  }
  // Default categories only on a fresh install, so ones staff delete or rename are not brought back by every deploy.
  const cats = await client.query("SELECT count(*)::int AS n FROM categories");
  if (rows[0].n === 0 && cats.rows[0].n === 0) {
    for (const c of ["ฮาร์ดแวร์/คอมพิวเตอร์", "เครือข่าย/อินเทอร์เน็ต", "โปรแกรม HIS", "ระบบเอกสาร/รายงาน", "บัญชีผู้ใช้/สิทธิ์", "อื่น ๆ"]) {
      await client.query("INSERT INTO categories (name) VALUES ($1) ON CONFLICT DO NOTHING", [c]);
    }
  }
  console.log("seed done");
} else {
  console.error("usage: migrate | seed");
  process.exit(1);
}
await client.end();
