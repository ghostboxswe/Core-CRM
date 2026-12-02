import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
  requireProfile: vi.fn(),
  getCurrentProfile: vi.fn(),
}));
vi.mock("@/lib/onboarding-email", () => ({
  deliverOnboardingEmail: vi.fn(),
}));

import { createClient, requireProfile } from "@/lib/supabase/server";
import { revalidatePath } from "next/cache";
import { updateProfile } from "@/lib/actions/admin";
import { createMockSupabase } from "../helpers/mock-supabase";

const mockedCreateClient = vi.mocked(createClient);
const mockedRequireProfile = vi.mocked(requireProfile);
const mockedRevalidate = vi.mocked(revalidatePath);

function profileWith(role: string, id = "self-id") {
  return { id, role, email: "u@example.com" } as never;
}

beforeEach(() => {
  vi.clearAllMocks();
});

describe("updateProfile", () => {
  it("rejects agents editing another user's profile", async () => {
    mockedRequireProfile.mockResolvedValue(profileWith("agent"));
    const { client, calls } = createMockSupabase();
    mockedCreateClient.mockResolvedValue(client as never);

    const result = await updateProfile("other-id", { first_name: "New" });

    expect(result).toEqual({ error: "Unauthorized" });
    expect(calls.filter((c) => c.method === "update")).toHaveLength(0);
  });

  it("lets agents edit themselves but strips privileged fields", async () => {
    mockedRequireProfile.mockResolvedValue(profileWith("agent", "self-id"));
    const { client, calls } = createMockSupabase({
      profiles: { data: null, error: null },
    });
    mockedCreateClient.mockResolvedValue(client as never);

    const result = await updateProfile("self-id", {
      first_name: "New",
      role: "admin",
      licensed: true,
    });

    expect(result).toEqual({ success: true });
    const update = calls.find((c) => c.method === "update");
    const payload = update?.args[0] as Record<string, unknown>;
    expect(payload.first_name).toBe("New");
    expect(payload).not.toHaveProperty("role");
    expect(payload).not.toHaveProperty("licensed");
    expect(mockedRevalidate).toHaveBeenCalledWith("/admin");
  });

  it("lets admins edit privileged fields on any profile", async () => {
    mockedRequireProfile.mockResolvedValue(profileWith("admin"));
    const { client, calls } = createMockSupabase({
      profiles: { data: null, error: null },
    });
    mockedCreateClient.mockResolvedValue(client as never);

    const result = await updateProfile("agent-id", {
      role: "admin",
      licensed: true,
    });

    expect(result).toEqual({ success: true });
    const update = calls.find((c) => c.method === "update");
    expect(update?.args[0]).toMatchObject({ role: "admin", licensed: true });
  });

  it("surfaces database errors", async () => {
    mockedRequireProfile.mockResolvedValue(profileWith("admin"));
    const { client } = createMockSupabase({
      profiles: { data: null, error: { message: "db exploded" } },
    });
    mockedCreateClient.mockResolvedValue(client as never);

    const result = await updateProfile("agent-id", { first_name: "X" });

    expect(result).toEqual({ error: "db exploded" });
  });
});
