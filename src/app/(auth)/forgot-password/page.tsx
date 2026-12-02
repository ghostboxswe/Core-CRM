import { fetchSystemSettings } from "@/lib/system-settings";
import { ForgotPasswordForm } from "@/components/auth/forgot-password-form";
import { BrandLogo } from "@/components/layout/brand-logo";

export default async function ForgotPasswordPage() {
  const settings = await fetchSystemSettings();
  const companyName = settings?.company_name ?? "Core Support Peer Solutions";

  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-navy p-4">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--brand-teal)_0%,_transparent_50%)] opacity-10" />
      <div className="relative w-full max-w-md">
        <div className="mb-8 flex flex-col items-center text-center">
          <BrandLogo size="lg" showText={false} className="mb-4" />
          <h1 className="font-brand-serif text-2xl font-bold text-white">
            Reset your password
          </h1>
          <p className="mt-2 text-sm text-brand-teal-muted">{companyName}</p>
        </div>
        <div className="rounded-2xl border border-brand-navy-light bg-brand-navy-light/80 p-6 shadow-xl backdrop-blur">
          <ForgotPasswordForm />
        </div>
      </div>
    </div>
  );
}
