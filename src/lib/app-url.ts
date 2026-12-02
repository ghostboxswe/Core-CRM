import { headers } from "next/headers";

export function getAppUrl() {
  if (process.env.NEXT_PUBLIC_APP_URL) {
    return process.env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "");
  }
  if (process.env.VERCEL_PROJECT_PRODUCTION_URL) {
    return `https://${process.env.VERCEL_PROJECT_PRODUCTION_URL.replace(/\/$/, "")}`;
  }
  if (process.env.VERCEL_URL) {
    return `https://${process.env.VERCEL_URL.replace(/\/$/, "")}`;
  }
  return "http://localhost:3000";
}

/** Prefer the live request host on Vercel/production (most reliable for magic links). */
export async function getRequestAppUrl() {
  try {
    const h = await headers();
    const host = h.get("x-forwarded-host") ?? h.get("host");
    if (host) {
      const hostname = host.split(",")[0]?.trim();
      if (hostname && !hostname.startsWith("localhost")) {
        const proto =
          h.get("x-forwarded-proto")?.split(",")[0]?.trim() ?? "https";
        return `${proto}://${hostname}`;
      }
    }
  } catch {
    // headers() unavailable outside a request
  }
  return getAppUrl();
}

export function getAuthCallbackUrl(appUrl?: string) {
  const base = (appUrl ?? getAppUrl()).replace(/\/$/, "");
  return `${base}/auth/callback?next=/onboarding`;
}
