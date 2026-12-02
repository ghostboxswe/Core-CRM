import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
  requireProfile: vi.fn(),
}));
vi.mock("@/lib/system-settings", () => ({
  fetchSystemSettings: vi.fn(),
}));

import { createClient, requireProfile } from "@/lib/supabase/server";
import { fetchSystemSettings } from "@/lib/system-settings";
import { generateTempPassword, logActivity } from "@/lib/actions/shared";
import { createMockSupabase } from "../helpers/mock-supabase";

const mockedCreateClient = vi.mocked(createClient);
const mockedRequireProfile = vi.mocked(requireProfile);
const mockedFetchSettings = vi.mocked(fetchSystemSettings);

describe("generateTempPassword", () => {
  it("generates passwords of the requested length", () => {
    expect(generateTempPassword(12)).toHaveLength(12);
    expect(generateTempPassword(20)).toHaveLength(20);
  });

  it("only uses characters from the allowed alphabet", () => {
    const password = generateTempPassword(50);
    expect(password).toMatch(/^[ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789!@$%]+$/);
  });

  it("generates different passwords on each call", () => {
    expect(generateTempPassword()).not.toBe(generateTempPassword());
  });
});

describe("logActivity", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockedRequireProfile.mockResolvedValue({ id: "user-1" } as never);
  });

  it("skips logging when activity_log_enabled is false", async () => {
    mockedFetchSettings.mockResolvedValue({
      activity_log_enabled: false,
    } as never);
    const { client, calls } = createMockSupabase();
    mockedCreateClient.mockResolvedValue(client as never);

    await logActivity("deal", "deal-1", "created");

    expect(calls).toHaveLength(0);
  });

  it("logs when activity logging is enabled", async () => {
    mockedFetchSettings.mockResolvedValue({
      activity_log_enabled: true,
    } as never);
    const { client, calls } = createMockSupabase({
      activity_log: { data: null, error: null },
    });
    mockedCreateClient.mockResolvedValue(client as never);

    await logActivity("deal", "deal-1", "created", { foo: "bar" });

    const insert = calls.find((c) => c.table === "activity_log" && c.method === "insert");
    expect(insert).toBeDefined();
    expect(insert?.args[0]).toMatchObject({
      user_id: "user-1",
      entity_type: "deal",
      entity_id: "deal-1",
      action: "created",
      details: { foo: "bar" },
    });
  });
});
