"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Handshake,
  Users,
  CheckSquare,
  Calendar,
  UserPlus,
  Settings,
  Shield,
  Activity,
  Presentation,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { BrandLogo } from "@/components/layout/brand-logo";
import type { Profile } from "@/types/database";

const navItems = [
  { href: "/dashboard", label: "Dashboard", icon: LayoutDashboard },
  { href: "/deals", label: "Deals", icon: Handshake },
  { href: "/contacts", label: "Contacts", icon: Users },
  { href: "/tasks", label: "Tasks", icon: CheckSquare },
  { href: "/calendar", label: "Calendar", icon: Calendar },
  { href: "/leads", label: "Leads", icon: UserPlus },
  { href: "/activity", label: "Activity", icon: Activity },
  { href: "/meetings", label: "Meetings", icon: Presentation },
];

export function Sidebar({ profile }: { profile: Profile }) {
  const pathname = usePathname();

  return (
    <aside className="hidden lg:flex lg:w-64 lg:flex-col lg:border-r lg:border-brand-navy-light lg:bg-brand-navy">
      <div className="flex h-16 items-center border-b border-brand-navy-light px-6">
        <BrandLogo size="md" />
      </div>
      <nav className="flex-1 space-y-1 p-4">
        {navItems.map((item) => {
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
                active
                  ? "bg-brand-teal text-brand-navy"
                  : "text-muted-foreground hover:bg-brand-navy-light hover:text-brand-teal"
              )}
            >
              <item.icon className="h-4 w-4" />
              {item.label}
            </Link>
          );
        })}
        {profile.role === "admin" && (
          <Link
            href="/admin"
            className={cn(
              "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-colors",
              pathname.startsWith("/admin")
                ? "bg-brand-teal text-brand-navy"
                : "text-muted-foreground hover:bg-brand-navy-light hover:text-brand-teal"
            )}
          >
            <Settings className="h-4 w-4" />
            Admin
          </Link>
        )}
      </nav>
      <div className="border-t border-brand-navy-light p-4">
        <div className="flex items-center gap-3 rounded-lg bg-brand-navy-light px-3 py-2">
          <div className="flex h-8 w-8 items-center justify-center rounded-full bg-brand-charcoal text-xs font-semibold text-brand-teal">
            {profile.first_name[0]}
            {profile.last_name[0]}
          </div>
          <div className="min-w-0 flex-1">
            <p className="truncate text-sm font-medium text-white">
              {profile.first_name} {profile.last_name}
            </p>
            <p className="flex items-center gap-1 text-xs text-brand-teal-muted">
              {profile.role === "admin" ? (
                <Shield className="h-3 w-3" />
              ) : null}
              {profile.role}
            </p>
          </div>
        </div>
      </div>
    </aside>
  );
}

export function MobileNav({ profile }: { profile: Profile }) {
  const pathname = usePathname();
  const items = [
    ...navItems.slice(0, 5),
    ...(profile.role === "admin"
      ? [{ href: "/admin", label: "Admin", icon: Settings }]
      : [{ href: "/leads", label: "Leads", icon: UserPlus }]),
  ];

  return (
    <nav className="fixed bottom-0 left-0 right-0 z-50 border-t border-border bg-brand-navy-light pb-[env(safe-area-inset-bottom)] lg:hidden">
      <div className="flex items-center justify-around px-1 py-1">
        {items.map((item) => {
          const active = pathname.startsWith(item.href);
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex min-h-11 min-w-11 flex-col items-center justify-center gap-0.5 rounded-lg px-2 py-1 text-[10px] font-medium",
                active ? "text-brand-teal" : "text-muted-foreground"
              )}
            >
              <item.icon className="h-5 w-5" />
              {item.label}
            </Link>
          );
        })}
      </div>
    </nav>
  );
}
