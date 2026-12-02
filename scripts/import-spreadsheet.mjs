/**
 * One-time import from PEERCRM_ Master.xlsx into Supabase.
 * Run create-team-users.mjs first so profiles exist.
 *
 * Usage: npm run import:spreadsheet
 */
import "./load-env.mjs";
import { createClient } from "@supabase/supabase-js";
import XLSX from "xlsx";
import { readFileSync } from "fs";
import { resolve, dirname } from "path";
import { fileURLToPath } from "url";

const __dirname = dirname(fileURLToPath(import.meta.url));
const xlsxPath = resolve(__dirname, "../../PEERCRM_ Master.xlsx");

const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;

if (!url || !serviceKey || url.includes("placeholder")) {
  console.error("Set NEXT_PUBLIC_SUPABASE_URL and SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const supabase = createClient(url, serviceKey, {
  auth: { autoRefreshToken: false, persistSession: false },
});

function isExample(value) {
  if (!value) return true;
  return String(value).toUpperCase().includes("EXAMPLE");
}

function sheetRows(wb, name) {
  const sheet = wb.Sheets[name];
  if (!sheet) return [];
  return XLSX.utils.sheet_to_json(sheet, { defval: "" });
}

async function main() {
  const wb = XLSX.read(readFileSync(xlsxPath), { type: "buffer" });
  console.log("Importing from", xlsxPath);

  const dealRows = sheetRows(wb, "Deals");
  const contactRows = sheetRows(wb, "Contacts");
  const taskRows = sheetRows(wb, "Team To-Do");

  const { data: profiles } = await supabase.from("profiles").select("id, first_name, last_name, email");
  if (!profiles?.length) {
    console.error("No profiles found. Run: npm run setup:team");
    process.exit(1);
  }

  const profileByName = new Map(
    profiles.map((p) => [`${p.first_name} ${p.last_name}`.toLowerCase(), p.id])
  );
  const defaultAgent = profiles.find((p) => p.email === "cspeersolutions@gmail.com")?.id || profiles[0].id;

  const stageMap = {
    Prospect: "prospect",
    "Booked demo": "booked_demo",
    "Follow up demo needed": "follow_up_demo",
    "Contract needs signing": "contract_signing",
    "Closed won": "closed_won",
    "Close lost": "closed_lost",
    "Closed lost": "closed_lost",
  };

  let dealsImported = 0;
  for (const row of dealRows) {
    const orgName = row["Org. Name"] || row["Org Name"];
    if (isExample(orgName)) continue;

    const { data: org, error: orgError } = await supabase
      .from("organizations")
      .insert({
        name: String(orgName).trim(),
        state: row["State"] || null,
        employee_size: row["Employee Size"] || null,
        notes: row["Notes/Summary"] || null,
      })
      .select()
      .single();

    if (orgError) {
      console.warn("Skip deal org:", orgName, orgError.message);
      continue;
    }

    await supabase.from("deals").insert({
      organization_id: org.id,
      assigned_agent_id: defaultAgent,
      stage: stageMap[row["Deal Stage"]] || "prospect",
      notes: row["Notes/Summary"] || null,
      next_step: row["Next Step"] || null,
      barriers: row["Barriers to signing (Maybe in doc)"] || null,
    });

    dealsImported++;
    console.log("Imported deal:", orgName);
  }

  let contactsImported = 0;
  for (const row of contactRows) {
    const name = row["Name"];
    if (isExample(name)) continue;

    await supabase.from("contacts").insert({
      name: String(name).trim(),
      description: row["Description"] || null,
      email: row["Email"] || null,
      phone: row["Phone"] || null,
    });
    contactsImported++;
    console.log("Imported contact:", name);
  }

  let tasksImported = 0;
  for (const row of taskRows) {
    const desc = row["Task Description"];
    if (isExample(desc) || !desc) continue;

    const assigneeName = String(row["Assigned To"] || "").toLowerCase();
    const assignedTo = profileByName.get(assigneeName) || defaultAgent;

    await supabase.from("tasks").insert({
      description: String(desc).trim(),
      assigned_to: assignedTo,
      due_date: row["Due Date"] || null,
      priority: String(row["Priority"] || "medium").toLowerCase(),
      status: String(row["Status"] || "open").toLowerCase().replace(" ", "_"),
      notes: row["Notes"] || null,
    });
    tasksImported++;
    console.log("Imported task:", desc);
  }

  console.log(`\nImport complete: ${dealsImported} deals, ${contactsImported} contacts, ${tasksImported} tasks`);
}

main().catch(console.error);
