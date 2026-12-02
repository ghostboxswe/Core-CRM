"use client";

import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { Copy } from "lucide-react";

export function TempPasswordDialog({
  open,
  onOpenChange,
  agentName,
  agentEmail,
  password,
}: {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  agentName: string;
  agentEmail: string;
  password: string;
}) {
  async function copyPassword() {
    await navigator.clipboard.writeText(password);
    toast.success("Temporary password copied");
  }

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Temporary password</DialogTitle>
          <DialogDescription>
            Share this password with {agentName} ({agentEmail}). They can sign
            in with it, then create their own password during onboarding.
          </DialogDescription>
        </DialogHeader>
        <div className="flex gap-2">
          <Input readOnly value={password} className="font-mono text-sm" />
          <Button type="button" variant="outline" size="icon" onClick={copyPassword}>
            <Copy className="h-4 w-4" />
          </Button>
        </div>
        <p className="text-xs text-muted-foreground">
          This password is shown once. Copy it now before closing this dialog.
        </p>
        <DialogFooter>
          <Button type="button" onClick={copyPassword} className="gap-2">
            <Copy className="h-4 w-4" />
            Copy password
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
