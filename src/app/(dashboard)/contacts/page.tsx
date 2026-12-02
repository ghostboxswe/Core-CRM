import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { cn } from "@/lib/utils";
import { Plus, Mail, Phone } from "lucide-react";

export default async function ContactsPage({
  searchParams,
}: {
  searchParams: Promise<{ q?: string }>;
}) {
  const params = await searchParams;
  const supabase = await createClient();
  const { data: contacts } = await supabase
    .from("contacts")
    .select("*, organization:organizations(name, state)")
    .order("name");

  const filtered = params.q
    ? contacts?.filter(
        (c) =>
          c.name.toLowerCase().includes(params.q!.toLowerCase()) ||
          c.email?.toLowerCase().includes(params.q!.toLowerCase()) ||
          c.organization?.name?.toLowerCase().includes(params.q!.toLowerCase())
      )
    : contacts;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="page-title">Contacts</h1>
          <p className="text-sm text-muted-foreground">Directory of people and organizations</p>
        </div>
        <Link href="/contacts/new" className={cn(buttonVariants(), "h-11 gap-2")}>
          <Plus className="h-4 w-4" />
          New Contact
        </Link>
      </div>

      <form action="/contacts" method="get" className="max-w-md">
        <Input
          name="q"
          placeholder="Search contacts..."
          defaultValue={params.q}
          className="h-11"
        />
      </form>

      <div className="hidden md:block rounded-xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Name</TableHead>
              <TableHead>Organization</TableHead>
              <TableHead>Email</TableHead>
              <TableHead>Phone</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {filtered?.map((contact) => (
              <TableRow key={contact.id}>
                <TableCell className="font-medium">{contact.name}</TableCell>
                <TableCell>{contact.organization?.name ?? "—"}</TableCell>
                <TableCell>
                  {contact.email ? (
                    <a href={`mailto:${contact.email}`} className="text-brand-teal hover:underline">
                      {contact.email}
                    </a>
                  ) : (
                    "—"
                  )}
                </TableCell>
                <TableCell>
                  {contact.phone ? (
                    <a href={`tel:${contact.phone}`} className="text-brand-teal hover:underline">
                      {contact.phone}
                    </a>
                  ) : (
                    "—"
                  )}
                </TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="space-y-3 md:hidden">
        {filtered?.map((contact) => (
          <div
            key={contact.id}
            className="rounded-xl border border-border bg-card p-4"
          >
            <p className="font-semibold text-foreground">{contact.name}</p>
            <p className="text-sm text-muted-foreground">{contact.organization?.name}</p>
            <div className="mt-3 flex gap-3">
              {contact.email && (
                <a
                  href={`mailto:${contact.email}`}
                  className="inline-flex min-h-11 items-center gap-1 rounded-lg bg-secondary px-3 text-sm text-brand-teal"
                >
                  <Mail className="h-4 w-4" /> Email
                </a>
              )}
              {contact.phone && (
                <a
                  href={`tel:${contact.phone}`}
                  className="inline-flex min-h-11 items-center gap-1 rounded-lg bg-secondary px-3 text-sm text-brand-teal"
                >
                  <Phone className="h-4 w-4" /> Call
                </a>
              )}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
