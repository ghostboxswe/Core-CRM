"use client";

import { useState } from "react";
import { completeAgentOnboarding } from "@/lib/actions/auth";
import { BrandLogo } from "@/components/layout/brand-logo";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Badge } from "@/components/ui/badge";
import { cn } from "@/lib/utils";
import type { Profile } from "@/types/database";
import { toast } from "sonner";
import {
  Calendar,
  CheckSquare,
  Handshake,
  Sparkles,
  UserPlus,
  ArrowRight,
  ArrowLeft,
  Lock,
} from "lucide-react";

const STEPS = [
  { id: "welcome", label: "Welcome" },
  { id: "password", label: "Password" },
  { id: "profile", label: "Profile" },
  { id: "tools", label: "CRM Tools" },
  { id: "finish", label: "Get Started" },
] as const;

const TOOLS = [
  {
    icon: Handshake,
    title: "Deals",
    description: "Track your pipeline from prospect through closed won.",
  },
  {
    icon: UserPlus,
    title: "Leads",
    description: "Work new opportunities assigned to you by the team.",
  },
  {
    icon: CheckSquare,
    title: "Tasks",
    description: "Stay on top of follow-ups, demos, and daily priorities.",
  },
  {
    icon: Calendar,
    title: "Calendar",
    description: "Schedule demos and client meetings in one place.",
  },
];

export function AgentOnboarding({
  profile,
  companyName,
  companyTagline,
}: {
  profile: Profile;
  companyName: string;
  companyTagline: string;
}) {
  const [step, setStep] = useState(0);
  const [loading, setLoading] = useState(false);
  const [form, setForm] = useState({
    first_name: profile.first_name,
    last_name: profile.last_name,
    phone: profile.phone ?? "",
    password: "",
    confirm_password: "",
  });

  async function handleComplete() {
    if (form.password.length < 8) {
      toast.error("Password must be at least 8 characters");
      setStep(1);
      return;
    }
    if (form.password !== form.confirm_password) {
      toast.error("Passwords do not match");
      setStep(1);
      return;
    }

    setLoading(true);
    const result = await completeAgentOnboarding({
      first_name: form.first_name,
      last_name: form.last_name,
      phone: form.phone,
      password: form.password,
    });
    if (result?.error) {
      toast.error(result.error);
      setLoading(false);
      return;
    }
    toast.success("Welcome to the team!");
  }

  function nextStep() {
    if (step === 1) {
      if (form.password.length < 8) {
        toast.error("Password must be at least 8 characters");
        return;
      }
      if (form.password !== form.confirm_password) {
        toast.error("Passwords do not match");
        return;
      }
    }
    if (step === 2 && (!form.first_name.trim() || !form.last_name.trim())) {
      toast.error("Please enter your first and last name");
      return;
    }
    setStep((s) => Math.min(s + 1, STEPS.length - 1));
  }

  function prevStep() {
    setStep((s) => Math.max(s - 1, 0));
  }

  return (
    <div className="mx-auto w-full max-w-2xl">
      <div className="mb-8 flex flex-col items-center text-center">
        <BrandLogo size="md" showText={false} className="mb-4" />
        <p className="text-sm text-brand-teal-muted">Agent onboarding</p>
        <h1 className="mt-2 font-brand-serif text-2xl font-bold text-white">
          {companyName}
        </h1>
      </div>

      <div className="mb-8 flex justify-center gap-2">
        {STEPS.map((item, index) => (
          <div key={item.id} className="flex items-center gap-2">
            <div
              className={cn(
                "flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold transition-colors",
                index <= step
                  ? "bg-brand-teal text-brand-navy"
                  : "bg-brand-navy-light text-muted-foreground"
              )}
            >
              {index + 1}
            </div>
            {index < STEPS.length - 1 && (
              <div
                className={cn(
                  "hidden h-0.5 w-8 sm:block",
                  index < step ? "bg-brand-teal" : "bg-brand-charcoal"
                )}
              />
            )}
          </div>
        ))}
      </div>

      <div className="rounded-2xl border border-brand-navy-light bg-brand-navy-light/80 p-6 shadow-xl backdrop-blur sm:p-8">
        {step === 0 && (
          <div className="space-y-6 text-center">
            <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-brand-teal/15">
              <Sparkles className="h-7 w-7 text-brand-teal" />
            </div>
            <div>
              <h2 className="text-xl font-semibold text-white">
                Welcome, {profile.first_name || "Agent"}!
              </h2>
              <p className="mt-3 text-sm leading-relaxed text-brand-teal-muted">
                {companyTagline}
              </p>
              <p className="mt-4 text-sm text-muted-foreground">
                This quick setup helps you create your password and get oriented
                before you start working deals, leads, and tasks in the CRM.
              </p>
            </div>
            <Button onClick={nextStep} className="gap-2">
              Let&apos;s get started
              <ArrowRight className="h-4 w-4" />
            </Button>
          </div>
        )}

        {step === 1 && (
          <div className="space-y-6">
            <div>
              <div className="mb-3 flex h-12 w-12 items-center justify-center rounded-xl bg-brand-teal/15">
                <Lock className="h-6 w-6 text-brand-teal" />
              </div>
              <h2 className="text-xl font-semibold text-white">Create your password</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Choose a password you&apos;ll use to sign in to the CRM going
                forward. Use at least 8 characters.
              </p>
            </div>
            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <Input
                id="password"
                type="password"
                autoComplete="new-password"
                value={form.password}
                onChange={(e) =>
                  setForm((f) => ({ ...f, password: e.target.value }))
                }
                required
                minLength={8}
              />
            </div>
            <div className="space-y-2">
              <Label htmlFor="confirm_password">Confirm password</Label>
              <Input
                id="confirm_password"
                type="password"
                autoComplete="new-password"
                value={form.confirm_password}
                onChange={(e) =>
                  setForm((f) => ({ ...f, confirm_password: e.target.value }))
                }
                required
                minLength={8}
              />
            </div>
            <div className="flex justify-between gap-3">
              <Button type="button" variant="outline" onClick={prevStep} className="gap-2">
                <ArrowLeft className="h-4 w-4" />
                Back
              </Button>
              <Button type="button" onClick={nextStep} className="gap-2">
                Continue
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {step === 2 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-semibold text-white">Confirm your profile</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Make sure your name and contact info are correct for clients and
                your team.
              </p>
            </div>
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="first_name">First name</Label>
                <Input
                  id="first_name"
                  value={form.first_name}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, first_name: e.target.value }))
                  }
                  required
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="last_name">Last name</Label>
                <Input
                  id="last_name"
                  value={form.last_name}
                  onChange={(e) =>
                    setForm((f) => ({ ...f, last_name: e.target.value }))
                  }
                  required
                />
              </div>
            </div>
            <div className="space-y-2">
              <Label htmlFor="email">Email</Label>
              <Input id="email" value={profile.email} disabled />
            </div>
            <div className="space-y-2">
              <Label htmlFor="phone">Phone (optional)</Label>
              <Input
                id="phone"
                type="tel"
                value={form.phone}
                onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                placeholder="(555) 555-5555"
              />
            </div>
            <div className="flex justify-between gap-3">
              <Button type="button" variant="outline" onClick={prevStep} className="gap-2">
                <ArrowLeft className="h-4 w-4" />
                Back
              </Button>
              <Button type="button" onClick={nextStep} className="gap-2">
                Continue
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {step === 3 && (
          <div className="space-y-6">
            <div>
              <h2 className="text-xl font-semibold text-white">Your CRM toolkit</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Here&apos;s what you&apos;ll use day to day as a sales agent.
              </p>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {TOOLS.map((tool) => (
                <div
                  key={tool.title}
                  className="rounded-xl border border-border bg-brand-navy/50 p-4"
                >
                  <tool.icon className="mb-2 h-5 w-5 text-brand-teal" />
                  <p className="font-medium text-white">{tool.title}</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    {tool.description}
                  </p>
                </div>
              ))}
            </div>
            <div className="flex justify-between gap-3">
              <Button type="button" variant="outline" onClick={prevStep} className="gap-2">
                <ArrowLeft className="h-4 w-4" />
                Back
              </Button>
              <Button type="button" onClick={nextStep} className="gap-2">
                Continue
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}

        {step === 4 && (
          <div className="space-y-6 text-center">
            <div>
              <h2 className="text-xl font-semibold text-white">You&apos;re all set!</h2>
              <p className="mt-2 text-sm text-muted-foreground">
                Your account and password are ready. Head to the dashboard to view
                your pipeline and start working.
              </p>
            </div>
            <div className="rounded-xl border border-border bg-brand-navy/50 p-4 text-left">
              <p className="text-sm font-medium text-white">
                {form.first_name} {form.last_name}
              </p>
              <p className="text-xs text-muted-foreground">{profile.email}</p>
              <div className="mt-3 flex flex-wrap gap-2">
                <Badge>Agent</Badge>
                <Badge variant={profile.licensed ? "default" : "outline"}>
                  {profile.licensed ? "Licensed" : "Not licensed"}
                </Badge>
              </div>
              {!profile.licensed && (
                <p className="mt-3 text-xs text-amber-200/80">
                  Contact your admin if you need a licensed agent assignment for
                  deals and leads.
                </p>
              )}
            </div>
            <div className="flex flex-col gap-3 sm:flex-row sm:justify-between">
              <Button type="button" variant="outline" onClick={prevStep} className="gap-2">
                <ArrowLeft className="h-4 w-4" />
                Back
              </Button>
              <Button onClick={handleComplete} disabled={loading} className="gap-2">
                {loading ? "Finishing…" : "Enter CRM"}
                <ArrowRight className="h-4 w-4" />
              </Button>
            </div>
          </div>
        )}
      </div>

      <p className="mt-6 text-center text-xs text-brand-teal-muted/70">
        Step {step + 1} of {STEPS.length} · {STEPS[step].label}
      </p>
    </div>
  );
}
