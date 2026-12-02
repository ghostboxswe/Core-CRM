"use client";

import Link from "next/link";
import { Badge } from "@/components/ui/badge";
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import type { Deal } from "@/types/database";
import { getStageColor, getStageLabel } from "@/types/database";
import { formatDate } from "@/lib/utils";

export function DealsList({ deals }: { deals: Deal[] }) {
  if (!deals.length) {
    return (
      <div className="rounded-xl border border-dashed border-brand-teal/20 bg-card p-12 text-center">
        <p className="text-muted-foreground">No deals found</p>
        <Link href="/deals/new" className="mt-2 inline-block text-sm text-brand-teal hover:underline">
          Create your first deal
        </Link>
      </div>
    );
  }

  return (
    <>
      <div className="hidden md:block rounded-xl border border-border bg-card">
        <Table>
          <TableHeader>
            <TableRow>
              <TableHead>Organization</TableHead>
              <TableHead>State</TableHead>
              <TableHead>Stage</TableHead>
              <TableHead>Agent</TableHead>
              <TableHead>Next Step Due</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {deals.map((deal) => (
              <TableRow key={deal.id}>
                <TableCell>
                  <Link
                    href={`/deals/${deal.id}`}
                    className="font-medium text-brand-teal hover:underline"
                  >
                    {deal.organization?.name}
                  </Link>
                </TableCell>
                <TableCell>{deal.organization?.state ?? "—"}</TableCell>
                <TableCell>
                  <Badge className={getStageColor(deal.stage)}>
                    {getStageLabel(deal.stage)}
                  </Badge>
                </TableCell>
                <TableCell>
                  {deal.assigned_agent?.first_name} {deal.assigned_agent?.last_name}
                </TableCell>
                <TableCell>{formatDate(deal.next_step_due)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </div>

      <div className="space-y-3 md:hidden">
        {deals.map((deal) => (
          <Link
            key={deal.id}
            href={`/deals/${deal.id}`}
            className="block rounded-xl border border-border bg-card p-4 active:bg-muted"
          >
            <div className="flex items-start justify-between gap-2">
              <div>
                <p className="font-semibold text-foreground">
                  {deal.organization?.name}
                </p>
                <p className="text-sm text-muted-foreground">
                  {deal.organization?.state}
                </p>
              </div>
              <Badge className={getStageColor(deal.stage)}>
                {getStageLabel(deal.stage)}
              </Badge>
            </div>
            <p className="mt-2 text-xs text-muted-foreground">
              Due {formatDate(deal.next_step_due)}
            </p>
          </Link>
        ))}
      </div>
    </>
  );
}
