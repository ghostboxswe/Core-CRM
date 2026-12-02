"use server";

import { revalidatePath } from "next/cache";
import { createClient, requireProfile } from "@/lib/supabase/server";
import { logActivity } from "@/lib/actions/shared";

export async function createOrganization(data: {
  name: string;
  state?: string;
  employee_size?: string;
  notes?: string;
}) {
  const supabase = await createClient();
  const { data: org, error } = await supabase
    .from("organizations")
    .insert(data)
    .select()
    .single();
  if (error) return { error: error.message };
  await logActivity("organization", org.id, "created");
  revalidatePath("/contacts");
  revalidatePath("/deals");
  return { data: org };
}

export async function createContact(data: {
  name: string;
  description?: string;
  email?: string;
  phone?: string;
  organization_id?: string;
}) {
  const supabase = await createClient();
  const profile = await requireProfile();
  const { data: contact, error } = await supabase
    .from("contacts")
    .insert({ ...data, created_by: profile.id })
    .select()
    .single();
  if (error) return { error: error.message };
  await logActivity("contact", contact.id, "created");
  revalidatePath("/contacts");
  return { data: contact };
}

export async function updateContact(
  id: string,
  data: Partial<{
    name: string;
    description: string;
    email: string;
    phone: string;
    organization_id: string;
  }>
) {
  const supabase = await createClient();
  const { error } = await supabase.from("contacts").update(data).eq("id", id);
  if (error) return { error: error.message };
  await logActivity("contact", id, "updated", data);
  revalidatePath("/contacts");
  return { success: true };
}
