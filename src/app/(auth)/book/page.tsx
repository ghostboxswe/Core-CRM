import { createAdminClient } from "@/lib/supabase/admin";
import { BookForm } from "@/components/auth/book-form";
import { BrandLogo } from "@/components/layout/brand-logo";

export const dynamic = "force-dynamic";

export default async function BookPage() {
  const supabase = createAdminClient();
  const [{ data: agents }, { data: settings }] = await Promise.all([
    supabase
      .from("profiles")
      .select("id, first_name, last_name")
      .eq("status", "active")
      .order("first_name"),
    supabase.from("system_settings").select("company_name").eq("id", 1).single(),
  ]);

  const companyName = settings?.company_name ?? "Core Support Peer Solutions";

  return (
    <div className="flex min-h-screen items-center justify-center bg-brand-navy p-4">
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,_var(--brand-teal)_0%,_transparent_50%)] opacity-10" />
      <div className="relative w-full max-w-lg">
        <div className="mb-8 flex flex-col items-center text-center">
          <BrandLogo size="lg" showText={false} className="mb-4" />
          <h1 className="font-brand-serif text-2xl font-bold text-white">
            Book a Demo with{" "}
            <span className="text-brand-teal">{companyName}</span>
          </h1>
          <p className="mt-2 text-sm text-brand-teal-muted">
            Pick a time that works for you
          </p>
        </div>
        <div className="rounded-2xl border border-brand-navy-light bg-brand-navy-light/80 p-6 shadow-xl backdrop-blur">
          {agents?.length ? (
            <BookForm agents={agents} />
          ) : (
            <p className="py-6 text-center text-sm text-muted-foreground">
              No team members are available for booking right now. Please check
              back later.
            </p>
          )}
        </div>
      </div>
    </div>
  );
}
