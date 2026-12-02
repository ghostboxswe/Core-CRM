import Link from "next/link";
import { createClient, getCurrentProfile } from "@/lib/supabase/server";
import { fetchSystemSettings } from "@/lib/system-settings";
import { ResetPasswordForm } from "@/components/auth/reset-password-form";
import { BrandLogo } from "@/components/layout/brand-logo";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default async function ResetPasswordPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  const settings = await fetchSystemSettings();
  const companyName = settings?.company_name ?? "Core Support Peer Solutions";
  const profile = user ? await getCurrentProfile() : null;

  const blockedByMaintenance =
    !!profile && settings?.maintenance_mode && profile.role !== "admin";

  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-navy p-4">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--brand-teal)_0%,_transparent_50%)] opacity-10" />
      <div className="relative w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <BrandLogo size="lg" showText={false} className="mb-4" />
          <h1 className="font-brand-serif text-2xl font-bold text-white">
            Choose a new password
          </h1>
          <p className="mt-2 text-sm text-brand-teal-muted">{companyName}</p>
        </div>
        <div className="rounded-2xl border border-brand-navy-light bg-brand-navy-light/80 p-6 shadow-xl backdrop-blur">
          {!user ? (
            <div className="space-y-4 text-center">
              <p className="text-sm text-muted-foreground">
                This password reset link is invalid or has expired. Request a new
                one to continue.
              </p>
              <Link
                href="/forgot-password"
                className={cn(buttonVariants(), "h-11 w-full")}
              >
                Request a new link
              </Link>
            </div>
          ) : !profile || profile.status !== "active" ? (
            <div className="space-y-4 text-center">
              <p className="text-sm text-muted-foreground">
                Your account is inactive. Contact your administrator.
              </p>
              <Link
                href="/login"
                className={cn(buttonVariants({ variant: "outline" }), "h-11 w-full")}
              >
                Back to sign in
              </Link>
            </div>
          ) : blockedByMaintenance ? (
            <div className="space-y-4 text-center">
              <p className="text-sm text-muted-foreground">
                {settings?.maintenance_message ??
                  "System is in maintenance mode. Only administrators can sign in."}
              </p>
              <Link
                href="/login"
                className={cn(buttonVariants({ variant: "outline" }), "h-11 w-full")}
              >
                Back to sign in
              </Link>
            </div>
          ) : (
            <ResetPasswordForm />
          )}
        </div>
      </div>
    </div>
  );
}
