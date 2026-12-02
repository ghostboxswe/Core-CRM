import { createClient } from "@supabase/supabase-js";
import { getAuthCallbackUrl, getRequestAppUrl } from "@/lib/app-url";
import { fetchSystemSettings } from "@/lib/system-settings";

export type OnboardingEmailResult =
  | { ok: true; method: "supabase" | "resend"; link: string }
  | {
      ok: false;
      link: string;
      reason: string;
      code?: string;
      authCallbackUrl: string;
    };

function parseResendError(raw: string): string {
  try {
    const json = JSON.parse(raw) as { message?: string };
    if (json.message) return json.message;
  } catch {
    // plain text
  }
  return raw;
}

function resendFailureReason(error: string, recipientEmail: string): string {
  const lower = error.toLowerCase();
  if (
    lower.includes("resend.dev") ||
    lower.includes("testing emails to your own") ||
    lower.includes("verify a domain")
  ) {
    return `Resend cannot email ${recipientEmail} from onboarding@resend.dev. Verify your own domain at resend.com/domains, set RESEND_FROM_EMAIL to an address on that domain in Vercel, then try again. For now, share the secure link below manually.`;
  }
  return `Resend could not send the email: ${parseResendError(error)} Share the secure link below manually.`;
}

async function sendViaResend(
  to: string,
  subject: string,
  html: string
): Promise<{ ok: boolean; error?: string }> {
  const apiKey = process.env.RESEND_API_KEY;
  if (!apiKey) return { ok: false, error: "Resend not configured" };

  const from =
    process.env.RESEND_FROM_EMAIL ??
    "Core Support CRM <onboarding@resend.dev>";

  const response = await fetch("https://api.resend.com/emails", {
    method: "POST",
    headers: {
      Authorization: `Bearer ${apiKey}`,
      "Content-Type": "application/json",
    },
    body: JSON.stringify({ from, to, subject, html }),
  });

  if (!response.ok) {
    return { ok: false, error: await response.text() };
  }

  return { ok: true };
}

export async function deliverOnboardingEmail(
  email: string,
  firstName: string
): Promise<OnboardingEmailResult> {
  const appUrl = await getRequestAppUrl();
  const redirectTo = getAuthCallbackUrl(appUrl);
  const authCallbackUrl = `${appUrl}/auth/callback`;
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const resendConfigured = Boolean(process.env.RESEND_API_KEY);

  if (!url || !serviceKey || !anonKey) {
    return {
      ok: false,
      link: "",
      reason: "Missing Supabase configuration",
      authCallbackUrl,
    };
  }

  const admin = createClient(url, serviceKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });

  const { data: linkData, error: linkError } =
    await admin.auth.admin.generateLink({
      type: "magiclink",
      email,
      options: { redirectTo },
    });

  if (linkError || !linkData.properties?.action_link) {
    return {
      ok: false,
      link: "",
      reason: linkError?.message ?? "Could not generate onboarding link",
      authCallbackUrl,
    };
  }

  const actionLink = linkData.properties.action_link;
  const settings = await fetchSystemSettings();
  const companyName = settings?.company_name ?? "Core Support Peer Solutions";
  const subject = `Complete your ${companyName} CRM onboarding`;
  const html = `
    <div style="font-family: Arial, sans-serif; line-height: 1.6; color: #09101d;">
      <h2 style="color: #47bfa1;">Welcome${firstName ? `, ${firstName}` : ""}!</h2>
      <p>Your Core Support CRM account is ready. Click the button below to sign in, create your password, and complete your agent onboarding.</p>
      <p><a href="${actionLink}" style="display:inline-block;padding:12px 20px;background:#47bfa1;color:#09101d;text-decoration:none;border-radius:8px;font-weight:bold;">Start onboarding</a></p>
      <p style="font-size:12px;color:#666;">If the button does not work, copy and paste this link into your browser:</p>
      <p style="font-size:12px;word-break:break-all;">${actionLink}</p>
    </div>
  `;

  const resendResult = await sendViaResend(email, subject, html);
  if (resendResult.ok) {
    return { ok: true, method: "resend", link: actionLink };
  }

  // When Resend is configured, don't fall back to Supabase OTP (rate-limited).
  if (resendConfigured && resendResult.error) {
    return {
      ok: false,
      link: actionLink,
      reason: resendFailureReason(resendResult.error, email),
      code: "resend_failed",
      authCallbackUrl,
    };
  }

  const anon = createClient(url, anonKey);
  const { error: otpError } = await anon.auth.signInWithOtp({
    email,
    options: {
      emailRedirectTo: redirectTo,
      shouldCreateUser: false,
    },
  });

  if (!otpError) {
    return { ok: true, method: "supabase", link: actionLink };
  }

  let reason = otpError.message;
  if (otpError.code === "over_email_send_rate_limit") {
    reason =
      "Supabase email rate limit reached. Add RESEND_API_KEY in Vercel, or share the secure link below manually.";
  } else if (
    otpError.message.toLowerCase().includes("redirect") ||
    otpError.code === "validation_failed"
  ) {
    reason = `Add ${authCallbackUrl} and ${appUrl}/** to Supabase Auth redirect URLs, then try again.`;
  }

  return {
    ok: false,
    link: actionLink,
    reason,
    code: otpError.code,
    authCallbackUrl,
  };
}

export function buildOnboardingMailto(
  email: string,
  firstName: string,
  link: string
) {
  const subject = encodeURIComponent("Core Support CRM — Complete your onboarding");
  const body = encodeURIComponent(
    `Hi ${firstName},\n\nPlease complete your CRM onboarding using this secure link:\n\n${link}\n\nAfter signing in, you'll create your password and walk through a short setup before accessing your dashboard.\n\nThank you,\nCore Support Peer Solutions`
  );
  return `mailto:${email}?subject=${subject}&body=${body}`;
}
