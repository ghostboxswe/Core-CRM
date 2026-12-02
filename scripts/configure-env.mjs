/**
 * Interactive helper for Step 3 — paste your Supabase keys when prompted.
 * Usage: node scripts/configure-env.mjs
 */
import { writeFileSync } from "fs";
import { createInterface } from "readline";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const envPath = resolve(__dirname, "../.env.local");

const rl = createInterface({ input: process.stdin, output: process.stdout });

function ask(question) {
  return new Promise((resolve) => rl.question(question, resolve));
}

console.log(`
============================================================
  CoreSupport CRM — Step 3: Configure Supabase API Keys
============================================================

Open Supabase in your browser:
  https://supabase.com/dashboard

Click your project → Settings (gear) → API

You need THREE values from that page:
  1. Project URL
  2. anon public key
  3. service_role key (secret — do not share publicly)

Paste each value when prompted below.
`);

const url = await ask("\n1. Project URL: ");
const anonKey = await ask("2. anon public key: ");
const serviceKey = await ask("3. service_role key: ");

rl.close();

const trimmedUrl = url.trim();
const trimmedAnon = anonKey.trim();
const trimmedService = serviceKey.trim();

if (!trimmedUrl.includes("supabase.co")) {
  console.error("\nError: Project URL should look like https://xxxxx.supabase.co");
  process.exit(1);
}

if (!trimmedAnon.startsWith("eyJ") || !trimmedService.startsWith("eyJ")) {
  console.error("\nError: Keys should start with eyJ... Copy the full key from Supabase.");
  process.exit(1);
}

const content = `# CoreSupport CRM — Supabase (configured ${new Date().toISOString().slice(0, 10)})
NEXT_PUBLIC_SUPABASE_URL=${trimmedUrl}
NEXT_PUBLIC_SUPABASE_ANON_KEY=${trimmedAnon}
SUPABASE_SERVICE_ROLE_KEY=${trimmedService}
`;

writeFileSync(envPath, content, "utf8");

console.log(`
✓ Saved to: ${envPath}

Next, verify the connection:
  npm run setup:check

If all checks pass:
  npm run setup:all
  npm run dev
`);
