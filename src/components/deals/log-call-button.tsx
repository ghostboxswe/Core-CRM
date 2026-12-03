"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Phone } from "lucide-react";
import { CallNoteForm } from "@/components/deals/call-note-form";
import { Button } from "@/components/ui/button";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";

export function LogCallButton({ dealId }: { dealId: string }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        render={
          <Button className="h-11 gap-2">
            <Phone className="h-4 w-4" />
            Log Call
          </Button>
        }
      />
      <SheetContent
        side="bottom"
        className="mx-auto max-h-[90vh] w-full max-w-lg gap-0 overflow-y-auto rounded-t-2xl pb-[calc(1rem+env(safe-area-inset-bottom))]"
      >
        <SheetHeader className="pb-0">
          <SheetTitle>Log a call</SheetTitle>
          <SheetDescription>
            Notes are added to the deal and update the last-contacted date.
          </SheetDescription>
        </SheetHeader>
        <div className="p-4 pt-2">
          {open && (
            <CallNoteForm
              key={dealId}
              dealId={dealId}
              onSuccess={() => {
                setOpen(false);
                router.refresh();
              }}
            />
          )}
        </div>
      </SheetContent>
    </Sheet>
  );
}
