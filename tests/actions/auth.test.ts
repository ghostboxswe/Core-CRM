import { describe, it, expect, vi, beforeEach } from "vitest";

vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", () => ({
  redirect: vi.fn((url: string) => {
    throw new Error(`NEXT_REDIRECT:${url}`);
  }),
}));
vi.mock("next/headers", () => ({
  headers: vi.fn(async () => new Headers()),
  cookies: vi.fn(async () => ({ getAll: () => [], set: vi.fn() })),
}));
vi.mock("@/lib/supabase/server", () => ({
  createClient: vi.fn(),
  requireProfile: vi.fn(),
  getCurrentProfile: vi.fn(),
}));
vi.mock("@/lib/system-settings", async (importOriginal) => {
  const actual =
    await importOriginal<typeof import("@/lib/system-settings")>();
  return { ...actual, fetchSystemSettings: vi.fn() };
});

import { createClient } from "@/lib/supabase/server";
import { fetchSystemSettings } from "@/lib/system-settings";
import { requestPasswordReset, updatePassword } from "@/lib/actions/auth";
import { createMockSupabase } from "../helpers/mock-supabase";

const mockedCreateClient = vi.mocked(createClient);
const mockedFetchSettings = vi.mocked(fetchSystemSettings);

function clientWithAuth(auth: Record<string, unknown>) {
  const { client } = createMockSupabase({}, auth);
  mockedCreateClient.mockResolvedValue(client as never);
  return client;
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedFetchSettings.mockResolvedValue(null);
});

describe("requestPasswordReset", () => {
  it("calls resetPasswordForEmail with a callback redirect to /reset-password", async () => {
    const resetPasswordForEmail = vi.fn().mockResolvedValue({ error: null });
    clientWithAuth({ resetPasswordForEmail });

    const result = await requestPasswordReset("  Agent@Example.com ");

    expect(result).toEqual({ success: true });
    expect(resetPasswordForEmail).toHaveBeenCalledWith(
      "agent@example.com",
      expect.objectContaining({
        redirectTo: expect.stringContaining("/auth/callback?next="),
      })
    );
    const redirectTo = resetPasswordForEmail.mock.calls[0][1].redirectTo;
    expect(decodeURIComponent(redirectTo)).toContain("next=/reset-password");
  });

  it("surfaces Supabase errors", async () => {
    const resetPasswordForEmail = vi
      .fn()
      .mockResolvedValue({ error: { message: "rate limited" } });
    clientWithAuth({ resetPasswordForEmail });

    const result = await requestPasswordReset("agent@example.com");

    expect(result).toEqual({ error: "rate limited" });
  });
});

describe("updatePassword", () => {
  it("rejects when there is no session", async () => {
    const getUser = vi.fn().mockResolvedValue({ data: { user: null } });
    const updateUser = vi.fn();
    clientWithAuth({ getUser, updateUser });

    const result = await updatePassword("newpassword123");

    expect(result).toEqual({
      error: "Your reset link has expired. Request a new one.",
    });
    expect(updateUser).not.toHaveBeenCalled();
  });

  it("rejects passwords shorter than 8 characters", async () => {
    const getUser = vi
      .fn()
      .mockResolvedValue({ data: { user: { id: "u1" } } });
    const updateUser = vi.fn();
    clientWithAuth({ getUser, updateUser });

    const result = await updatePassword("short");

    expect(result).toEqual({ error: "Password must be at least 8 characters" });
    expect(updateUser).not.toHaveBeenCalled();
  });

  it("updates the password and redirects to /dashboard", async () => {
    const getUser = vi
      .fn()
      .mockResolvedValue({ data: { user: { id: "u1" } } });
    const updateUser = vi.fn().mockResolvedValue({ error: null });
    clientWithAuth({ getUser, updateUser });

    await expect(updatePassword("newpassword123")).rejects.toThrow(
      "NEXT_REDIRECT:/dashboard"
    );
    expect(updateUser).toHaveBeenCalledWith({ password: "newpassword123" });
  });

  it("surfaces updateUser errors", async () => {
    const getUser = vi
      .fn()
      .mockResolvedValue({ data: { user: { id: "u1" } } });
    const updateUser = vi
      .fn()
      .mockResolvedValue({ error: { message: "weak password" } });
    clientWithAuth({ getUser, updateUser });

    const result = await updatePassword("newpassword123");

    expect(result).toEqual({ error: "weak password" });
  });
});
