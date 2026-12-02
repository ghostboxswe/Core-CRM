"use client";

import { signOut } from "@/lib/actions/auth";
import { buttonVariants } from "@/components/ui/button";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { BrandLogo } from "@/components/layout/brand-logo";
import { cn } from "@/lib/utils";
import { LogOut, Menu } from "lucide-react";
import type { Profile } from "@/types/database";

export function Header({ profile }: { profile: Profile }) {
  return (
    <header className="sticky top-0 z-40 flex h-14 items-center justify-between border-b border-border bg-brand-navy-light px-4 lg:px-6">
      <div className="lg:hidden">
        <BrandLogo size="sm" />
      </div>
      <div className="hidden lg:block">
        <p className="text-sm text-muted-foreground">
          Welcome back,{" "}
          <span className="font-medium text-brand-teal">{profile.first_name}</span>
        </p>
      </div>
      <DropdownMenu>
        <DropdownMenuTrigger
          className={cn(
            buttonVariants({ variant: "outline", size: "sm" }),
            "gap-2 border-brand-teal/30 bg-brand-navy text-foreground hover:bg-secondary"
          )}
        >
          <Menu className="h-4 w-4" />
          <span className="hidden sm:inline">Account</span>
        </DropdownMenuTrigger>
        <DropdownMenuContent align="end">
          <DropdownMenuItem
            onClick={async () => {
              await signOut();
              window.location.href = "/login";
            }}
          >
            <LogOut className="h-4 w-4" />
            Sign out
          </DropdownMenuItem>
        </DropdownMenuContent>
      </DropdownMenu>
    </header>
  );
}
