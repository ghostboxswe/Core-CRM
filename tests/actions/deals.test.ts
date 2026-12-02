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
import { createDeal } from "@/lib/actions/deals";
import { createMockSupabase } from "../helpers/mock-supabase";

const mockedCreateClient = vi.mocked(createClient);
const mockedRequireProfile = vi.mocked(requireProfile);
const mockedFetchSettings = vi.mocked(fetchSystemSettings);
const mockedValidateLicensed = vi.mocked(validateLicensedAssignment);

const dealInput = {
  organization_id: "org-1",
  assigned_agent_id: "agent-1",
};

beforeEach(() => {
  vi.clearAllMocks();
  mockedRequireProfile.mockResolvedValue({ id: "user-1" } as never);
  mockedFetchSettings.mockResolvedValue(null);
  mockedValidateLicensed.mockResolvedValue(null);
});

describe("createDeal", () => {
  it("uses the configured default deal stage when none is provided", async () => {
    mockedFetchSettings.mockResolvedValue({
      default_deal_stage: "booked_demo",
    } as never);
    const deal = { id: "deal-1", ...dealInput, stage: "booked_demo" };
    const { client, calls } = createMockSupabase({
      deals: { data: deal, error: null },
    });
    mockedCreateClient.mockResolvedValue(client as never);

    const result = await createDeal(dealInput);

    expect(result).toEqual({ data: deal });
    const insert = calls.find((c) => c.table === "deals" && c.method === "insert");
    expect(insert?.args[0]).toMatchObject({ stage: "booked_demo" });
  });

  it("defaults to 'prospect' stage without settings", async () => {
    const { client, calls } = createMockSupabase({
      deals: { data: { id: "deal-1" }, error: null },
    });
    mockedCreateClient.mockResolvedValue(client as never);

    await createDeal(dealInput);

    const insert = calls.find((c) => c.table === "deals" && c.method === "insert");
    expect(insert?.args[0]).toMatchObject({ stage: "prospect" });
  });

  it("respects an explicitly provided stage", async () => {
    mockedFetchSettings.mockResolvedValue({
      default_deal_stage: "booked_demo",
    } as never);
    const { client, calls } = createMockSupabase({
      deals: { data: { id: "deal-1" }, error: null },
    });
    mockedCreateClient.mockResolvedValue(client as never);

    await createDeal({ ...dealInput, stage: "closed_won" });

    const insert = calls.find((c) => c.table === "deals" && c.method === "insert");
    expect(insert?.args[0]).toMatchObject({ stage: "closed_won" });
  });

  it("returns licensed-assignment errors without inserting", async () => {
    mockedValidateLicensed.mockResolvedValue({
      error: "Selected agent must be active and licensed",
    });
    const { client, calls } = createMockSupabase();
    mockedCreateClient.mockResolvedValue(client as never);

    const result = await createDeal(dealInput);

    expect(result).toEqual({
      error: "Selected agent must be active and licensed",
    });
    expect(calls.filter((c) => c.method === "insert")).toHaveLength(0);
  });
});
