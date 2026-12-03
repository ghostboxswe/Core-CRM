"use server";

import { createAdminClient } from "@/lib/supabase/admin";

const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

export async function bookDemo(data: {
  name: string;
  email: string;
  company?: string;
  phone?: string;
  agent_id: string;
  start_at: string;
  duration_minutes: number;
}) {
  const name = data.name.trim();
  const email = data.email.trim().toLowerCase();
  const company = data.company?.trim() || null;
  const phone = data.phone?.trim() || null;

  if (!name || name.length > 120) return { error: "Please enter your name" };
  if (!EMAIL_RE.test(email)) return { error: "Please enter a valid email" };
  if (!data.agent_id) return { error: "Please choose a team member" };

  const start = new Date(data.start_at);
  if (Number.isNaN(start.getTime())) return { error: "Invalid date/time" };
  if (start.getTime() < Date.now() - 60_000)
    return { error: "Please pick a time in the future" };

  const duration = [30, 45, 60].includes(data.duration_minutes)
    ? data.duration_minutes
    : 30;
  const end = new Date(start.getTime() + duration * 60_000);

  const supabase = createAdminClient();

  const { data: settings } = await supabase
    .from("system_settings")
    .select("maintenance_mode")
    .eq("id", 1)
    .single();
  if (settings?.maintenance_mode)
    return { error: "Online booking is temporarily unavailable" };

  const { data: agent } = await supabase
    .from("profiles")
    .select("id, first_name, last_name, status")
    .eq("id", data.agent_id)
    .single();
  if (!agent || agent.status !== "active")
    return { error: "That team member is unavailable" };

  const { data: conflicts } = await supabase
    .from("calendar_events")
    .select("id")
    .eq("agent_id", data.agent_id)
    .lt("start_at", end.toISOString())
    .gt("end_at", start.toISOString())
    .limit(1);
  if (conflicts?.length)
    return { error: "That time slot was just taken — please pick another" };

  const agentName = `${agent.first_name} ${agent.last_name}`.trim();
  const { error: leadError } = await supabase.from("leads").insert({
    name,
    email,
    phone,
    organization_name: company,
    source: "online_booking",
    status: "new",
    assigned_agent_id: data.agent_id,
    notes: `Demo booked online with ${agentName} for ${start.toLocaleString("en-US", { dateStyle: "medium", timeStyle: "short" })}`,
  });
  if (leadError) return { error: "Something went wrong — please try again" };

  const { error: eventError } = await supabase.from("calendar_events").insert({
    title: `Demo — ${name}${company ? ` (${company})` : ""}`,
    start_at: start.toISOString(),
    end_at: end.toISOString(),
    agent_id: data.agent_id,
    notes: `Booked via online form.\nEmail: ${email}${phone ? `\nPhone: ${phone}` : ""}`,
  });
  if (eventError) return { error: "Something went wrong — please try again" };

  return { success: true };
}
