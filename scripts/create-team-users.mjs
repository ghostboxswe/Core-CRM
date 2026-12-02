/**
 * Create all team users (hardcoded TEAM list below).
 * Requires SUPABASE_SERVICE_ROLE_KEY in .env.local
 *
 * Usage: node scripts/create-team-users.mjs
 */
import "./load-env.mjs";
import { createClient } from "@supabase/supabase-js";

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey || url.includes("placeholder")) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const DEFAULT_ADMIN = {
  name: "System Admin",
  email: "cybersecserver@gmail.com",
  password: process.env.DEFAULT_ADMIN_PASSWORD || "ChangeMe!",
  role: "admin",
  status: "active",
  licensed: true,
};

const TEAM = [
  { name: "Gary Mankowitz", email: "cspeersolutions@gmail.com", role: "admin", status: "active", licensed: true },
  { name: "Paul Simon", email: "pauljsimon29@gmail.com", role: "admin", status: "active", licensed: true },
  { name: "Maureen Engle", email: "maureenengle2000@gmail.com", role: "agent", status: "active", licensed: true },
  { name: "Patrick Cummings", email: "patrickcummings02@gmail.com", role: "agent", status: "inactive", licensed: true },
  { name: "Derek Perez", email: "derekperez@live.com", role: "agent", status: "active", licensed: true },
  { name: "John Ellis", email: "jellisncins@gmail.com", role: "agent", status: "active", licensed: true },
  { name: "Manny Carabel", email: "mantc47@aol.com", role: "agent", status: "active", licensed: false },
  { name: "Brett Porigow", email: "bporigow@gmail.com", role: "agent", status: "active", licensed: false },
  { name: "Joe Wnek", email: "hurricaneforceracing667@aol.com", role: "agent", status: "active", licensed: false },
  { name: "Dan Solitti", email: "dsolitti@aol.com", role: "agent", status: "active", licensed: false },
  { name: "Justin Nazarian", email: "justinjnazarian@gmail.com", role: "agent", status: "active", licensed: false },
  { name: "Lisa Nazarian", email: "lisa.nazarian17@gmail.com", role: "agent", status: "active", licensed: false },
];

const DEFAULT_PASSWORD = process.env.DEFAULT_TEAM_PASSWORD || "CoreSupport2026!";

async function upsertUser(member, password = DEFAULT_PASSWORD) {
  const parts = member.name.split(" ");
  const first_name = parts[0];
  const last_name = parts.slice(1).join(" ") || "User";

  const { data: existingProfile } = await supabase
    .from("profiles")
    .select("id")
    .eq("email", member.email)
    .maybeSingle();

  if (existingProfile) {
    await supabase.auth.admin.updateUserById(existingProfile.id, { password });
    await supabase
      .from("profiles")
      .update({
        first_name,
        last_name,
        role: member.role,
        status: member.status,
        licensed: member.licensed,
      })
      .eq("id", existingProfile.id);
    console.log("Updated:", member.name, member.email);
    return existingProfile.id;
  }

  const { data: authUser, error: authError } = await supabase.auth.admin.createUser({
    email: member.email,
    password,
    email_confirm: true,
    user_metadata: { first_name, last_name },
  });

  if (authError) {
    console.warn("Skip", member.email, ":", authError.message);
    return null;
  }

  await supabase
    .from("profiles")
    .update({
      first_name,
      last_name,
      email: member.email,
      role: member.role,
      status: member.status,
      licensed: member.licensed,
    })
    .eq("id", authUser.user.id);

  console.log("Created:", member.name, member.email, `(${member.role})`);
  return authUser.user.id;
}

console.log("\nCreating CoreSupport team users...\n");
console.log(`Default password: ${DEFAULT_PASSWORD}`);
console.log("(Override with DEFAULT_TEAM_PASSWORD env var)\n");

console.log("Default admin account:");
console.log(`  Email: ${DEFAULT_ADMIN.email}`);
console.log(`  Password: ${DEFAULT_ADMIN.password}`);
console.log("(Override password with DEFAULT_ADMIN_PASSWORD env var)\n");

await upsertUser(DEFAULT_ADMIN, DEFAULT_ADMIN.password);

for (const member of TEAM) {
  await upsertUser(member);
}

console.log("\nDone. Share login credentials with each team member.");
console.log(
  "Admins: System Admin (cybersecserver@gmail.com), Gary Mankowitz, Paul Simon\n"
);
