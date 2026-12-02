"use client";

import { useState } from "react";
import Link from "next/link";
import { signIn } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function LoginForm() {
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const formData = new FormData(e.currentTarget);
    const result = await signIn(formData);
    if (result?.error) {
      setError(result.error);
      setLoading(false);
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div className="space-y-2">
        <Label htmlFor="email" className="text-brand-teal-muted">
          Email
        </Label>
        <Input
          id="email"
          name="email"
          type="email"
          required
          autoComplete="email"
          placeholder="you@company.com"
          className="h-11 border-brand-charcoal bg-brand-navy text-white placeholder:text-muted-foreground focus-visible:ring-brand-teal"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="password" className="text-brand-teal-muted">
          Password
        </Label>
        <Input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="current-password"
          placeholder="••••••••"
          className="h-11 border-brand-charcoal bg-brand-navy text-white placeholder:text-muted-foreground focus-visible:ring-brand-teal"
        />
        <div className="text-right">
          <Link
            href="/forgot-password"
            className="text-xs text-brand-teal-muted hover:text-brand-teal"
          >
            Forgot password?
          </Link>
        </div>
      </div>
      {error && (
        <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-red-400">
          {error}
        </p>
      )}
      <Button
        type="submit"
        className="h-11 w-full bg-brand-teal font-semibold text-brand-navy hover:bg-brand-teal-dark"
        disabled={loading}
      >
        {loading ? "Signing in..." : "Sign in"}
      </Button>
    </form>
  );
}
