import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
  requireProfile: vi.fn(),
  getCurrentProfile: vi.fn(),
}));
vi.mock("@/lib/system-settings", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/lib/system-settings")>();
  return {
    ...actual,
    fetchSystemSettings: vi.fn(),
    validateLicensedAssignment: vi.fn(),
  };
});

import { createClient, requireProfile } from "@/lib/supabase/server";
import {
  fetchSystemSettings,
  validateLicensedAssignment,
} from "@/lib/system-settings";
import { revalidatePath } from "next/cache";
import { createLead, updateLead } from "@/lib/actions/leads";
import { createMockSupabase } from "../helpers/mock-supabase";

const mockedCreateClient = vi.mocked(createClient);
const mockedRequireProfile = vi.mocked(requireProfile);
const mockedFetchSettings = vi.mocked(fetchSystemSettings);
const mockedValidateLicensed = vi.mocked(validateLicensedAssignment);
const mockedRevalidate = vi.mocked(revalidatePath);

const leadInput = {
  name: "Jane Doe",
  organization_name: "Acme",
  assigned_agent_id: "agent-1",
};

beforeEach(() => {
  vi.clearAllMocks();
  mockedRequireProfile.mockResolvedValue({ id: "user-1" } as never);
  mockedFetchSettings.mockResolvedValue(null);
  mockedValidateLicensed.mockResolvedValue(null);
});

describe("createLead", () => {
  it("inserts a lead with status 'new' and returns it", async () => {
    const lead = { id: "lead-1", ...leadInput, status: "new" };
    const { client, calls } = createMockSupabase({
      leads: { data: lead, error: null },
    });
    mockedCreateClient.mockResolvedValue(client as never);

    const result = await createLead(leadInput);

    expect(result).toEqual({ data: lead });
    const insert = calls.find((c) => c.table === "leads" && c.method === "insert");
    expect(insert?.args[0]).toMatchObject({
      status: "new",
      assigned_agent_id: "agent-1",
    });
    expect(mockedRevalidate).toHaveBeenCalledWith("/leads");
  });

  it("auto-assigns to the default agent when configured", async () => {
    mockedFetchSettings.mockResolvedValue({
      auto_assign_new_leads: true,
      default_lead_agent_id: "default-agent",
    } as never);
    const { client, calls } = createMockSupabase({
      leads: { data: { id: "lead-1" }, error: null },
    });
    mockedCreateClient.mockResolvedValue(client as never);

    await createLead(leadInput);

    const insert = calls.find((c) => c.table === "leads" && c.method === "insert");
    expect(insert?.args[0]).toMatchObject({ assigned_agent_id: "default-agent" });
    expect(mockedValidateLicensed).toHaveBeenCalledWith("default-agent");
  });

  it("returns the licensed-assignment error without inserting", async () => {
    mockedValidateLicensed.mockResolvedValue({
      error: "Selected agent must be active and licensed",
    });
    const { client, calls } = createMockSupabase();
    mockedCreateClient.mockResolvedValue(client as never);

    const result = await createLead(leadInput);

    expect(result).toEqual({
      error: "Selected agent must be active and licensed",
    });
    expect(calls.filter((c) => c.method === "insert")).toHaveLength(0);
  });

  it("surfaces insert errors", async () => {
    const { client } = createMockSupabase({
      leads: { data: null, error: { message: "insert failed" } },
    });
    mockedCreateClient.mockResolvedValue(client as never);

    const result = await createLead(leadInput);

    expect(result).toEqual({ error: "insert failed" });
  });
});

describe("updateLead", () => {
  it("validates licensed assignment when agent changes", async () => {
    mockedValidateLicensed.mockResolvedValue({
      error: "Selected agent must be active and licensed",
    });
    const { client, calls } = createMockSupabase();
    mockedCreateClient.mockResolvedValue(client as never);

    const result = await updateLead("lead-1", {
      assigned_agent_id: "unlicensed-agent",
    });

    expect(result).toEqual({
      error: "Selected agent must be active and licensed",
    });
    expect(calls.filter((c) => c.method === "update")).toHaveLength(0);
  });

  it("skips licensed validation when agent is unchanged", async () => {
    const { client, calls } = createMockSupabase({
      leads: { data: null, error: null },
    });
    mockedCreateClient.mockResolvedValue(client as never);

    const result = await updateLead("lead-1", { status: "contacted" });

    expect(result).toEqual({ success: true });
    expect(mockedValidateLicensed).not.toHaveBeenCalled();
    expect(calls.some((c) => c.table === "leads" && c.method === "update")).toBe(
      true
    );
  });
});
