"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { Copy, ExternalLink, Mail } from "lucide-react";

export function OnboardingLinkDialog({
  open,
  onOpenChange,
  agentName,
  agentEmail,
  link,
  reason,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  agentName: string;
  agentEmail: string;
  link: string;
  reason: string;
}) {
  async function copyLink() {
    await navigator.clipboard.writeText(link);
    toast.success("Onboarding link copied");
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-lg">
        <DialogHeader>
          <DialogTitle>Share onboarding link</DialogTitle>
          <DialogDescription>
            Automatic email could not be sent to {agentName}. {reason}
          </DialogDescription>
        </DialogHeader>
        <div className="space-y-3">
          <p className="text-xs text-muted-foreground">
            Copy the link below or open your email app with a pre-filled message.
          </p>
          <div className="flex gap-2">
            <Input readOnly value={link} className="text-xs" />
            <Button type="button" variant="outline" size="icon" onClick={copyLink}>
              <Copy className="h-4 w-4" />
            </Button>
          </div>
          <p className="text-xs text-brand-teal-muted">
            The link above is valid — use Copy link or Open in email app to send it to the agent.
            Automatic email requires a verified domain in{" "}
            <a
              href="https://resend.com/domains"
              target="_blank"
              rel="noopener noreferrer"
              className="text-brand-teal underline"
            >
              Resend
            </a>
            .
          </p>
        </div>
        <DialogFooter className="flex-col gap-2 sm:flex-row">
          <Button type="button" variant="outline" onClick={copyLink} className="gap-2">
            <Copy className="h-4 w-4" />
            Copy link
          </Button>
          <a
            href={`mailto:${agentEmail}?subject=${encodeURIComponent("Core Support CRM — Complete your onboarding")}&body=${encodeURIComponent(`Hi ${agentName},\n\nPlease complete your CRM onboarding using this secure link:\n\n${link}\n\nYou'll create your own password during setup.\n\nThank you,\nCore Support Peer Solutions`)}`}
            className={cn(buttonVariants({ variant: "outline" }), "gap-2")}
          >
            <Mail className="h-4 w-4" />
            Open in email app
          </a>
          <a
            href={link}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(buttonVariants(), "gap-2")}
          >
            <ExternalLink className="h-4 w-4" />
            Test link
          </a>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
