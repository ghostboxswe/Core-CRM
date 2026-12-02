/**
 * Apply pending SQL migrations to the remote Supabase database.
 * Requires SUPABASE_DB_PASSWORD in .env.local (database password from project creation).
 *
 * Usage: node scripts/apply-migration.mjs [migration-file]
 */
import "./load-env.mjs";
import { readFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";
import pg from "pg";

const __dirname = dirname(fileURLToPath(import.meta.url));
const migrationArg = process.argv[2] ?? "002_admin_settings.sql";
const migrationPath = resolve(__dirname, "../supabase/migrations", migrationArg);

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const password = process.env.SUPABASE_DB_PASSWORD;

if (!url) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL in .env.local");
  process.exit(1);
}

if (!password) {
  console.error(
    "Missing SUPABASE_DB_PASSWORD in .env.local\n" +
      "Add your Supabase database password (Project Settings → Database → Database password)."
  );
  process.exit(1);
}

const ref = url.replace("https://", "").replace(".supabase.co", "");
const connectionString = `postgresql://postgres.${ref}:${encodeURIComponent(password)}@aws-0-us-east-1.pooler.supabase.com:6543/postgres`;

const sql = readFileSync(migrationPath, "utf8");

console.log(`\nApplying migration: ${migrationArg}\n`);

const client = new pg.Client({
  connectionString,
  ssl: { rejectUnauthorized: false },
});

try {
  await client.connect();
  await client.query(sql);
  console.log("✓ Migration applied successfully");

  const { rows } = await client.query(
    "SELECT column_name FROM information_schema.columns WHERE table_name = 'system_settings' ORDER BY column_name"
  );
  console.log("\nsystem_settings columns:");
  for (const row of rows) console.log("  -", row.column_name);
} catch (err) {
  console.error("✗ Migration failed:", err.message);
  process.exit(1);
} finally {
  await client.end();
}
