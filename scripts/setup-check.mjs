/**
 * Verify Supabase connection and schema before go-live.
 * Usage: node scripts/setup-check.mjs
 */
import "./load-env.mjs";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

const checks = [];

function pass(msg) {
  checks.push({ ok: true, msg });
  console.log("✓", msg);
}

function fail(msg) {
  checks.push({ ok: false, msg });
  console.error("✗", msg);
}

console.log("\nCoreSupport CRM — Setup Check\n");

if (!url || url.includes("placeholder")) {
  fail("NEXT_PUBLIC_SUPABASE_URL is not configured (still placeholder)");
} else {
  pass(`Supabase URL: ${url}`);
}

if (!anonKey || anonKey.includes("PASTE_")) {
  fail("NEXT_PUBLIC_SUPABASE_ANON_KEY is not configured");
} else {
  pass("Anon key is set");
}

if (!serviceKey) {
  fail("SUPABASE_SERVICE_ROLE_KEY is not set (needed for import & team setup)");
} else {
  pass("Service role key is set");
}

if (!url || !anonKey || url.includes("placeholder")) {
  console.log("\nConfigure .env.local then re-run: node scripts/setup-check.mjs\n");
  process.exit(1);
}

const supabase = createClient(url, serviceKey || anonKey);

const tables = [
  "profiles",
  "organizations",
  "contacts",
  "deals",
  "tasks",
  "calendar_events",
  "leads",
  "system_settings",
];

for (const table of tables) {
  const { error } = await supabase.from(table).select("*", { count: "exact", head: true });
  if (error) {
    fail(`Table "${table}": ${error.message}`);
  } else {
    pass(`Table "${table}" exists`);
  }
}

const { data: settings, error: settingsError } = await supabase
  .from("system_settings")
  .select("*")
  .eq("id", 1)
  .single();

if (settingsError) {
  fail(`system_settings row: ${settingsError.message}`);
} else {
  pass(`Maintenance mode: ${settings.maintenance_mode ? "ON" : "off"}`);
}

const { count, error: profileError } = await supabase
  .from("profiles")
  .select("*", { count: "exact", head: true });

if (profileError) {
  fail(`profiles count: ${profileError.message}`);
} else {
  pass(`Profiles in database: ${count ?? 0}`);
}

const failed = checks.filter((c) => !c.ok).length;
console.log(failed ? `\n${failed} check(s) failed.\n` : "\nAll checks passed. Ready to run npm run dev.\n");
process.exit(failed ? 1 : 0);
