"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createContact } from "@/lib/actions/contacts";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { toast } from "sonner";

type Org = { id: string; name: string };

export function ContactForm({
  organizations = [],
}: {
  organizations?: Org[];
}) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [organizationId, setOrganizationId] = useState("");

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    const fd = new FormData(e.currentTarget);
    const result = await createContact({
      name: String(fd.get("name")),
      description: String(fd.get("description") || "") || undefined,
      email: String(fd.get("email") || "") || undefined,
      phone: String(fd.get("phone") || "") || undefined,
      organization_id: organizationId || undefined,
    });
    if (result.error) toast.error(result.error);
    else {
      toast.success("Contact created");
      router.push("/contacts");
    }
    setLoading(false);
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="name">Name</Label>
        <Input id="name" name="name" required className="h-11" />
      </div>
      <div className="space-y-2">
        <Label htmlFor="description">Description</Label>
        <Textarea id="description" name="description" rows={2} />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input id="email" name="email" type="email" className="h-11" />
        </div>
        <div className="space-y-2">
          <Label htmlFor="phone">Phone</Label>
          <Input id="phone" name="phone" type="tel" className="h-11" />
        </div>
      </div>
      {organizations.length > 0 && (
        <div className="space-y-2">
          <Label>Organization</Label>
          <Select value={organizationId} onValueChange={(v) => v && setOrganizationId(v)}>
            <SelectTrigger className="w-full">
              <SelectValue placeholder="Select organization (optional)" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="">None</SelectItem>
              {organizations.map((org) => (
                <SelectItem key={org.id} value={org.id}>
                  {org.name}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>
        </div>
      )}
      <Button type="submit" disabled={loading} className="h-11">
        {loading ? "Saving..." : "Create Contact"}
      </Button>
    </form>
  );
}
