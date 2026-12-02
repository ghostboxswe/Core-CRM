"use client";

import { useState } from "react";
import Link from "next/link";
import { requestPasswordReset } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    const result = await requestPasswordReset(email);
    setLoading(false);
    if (result?.error) {
      setError(result.error);
    } else {
      setSent(true);
    }
  }

  if (sent) {
    return (
      <div className="space-y-4 text-center">
        <p className="text-sm text-muted-foreground">
          If an account exists for <span className="text-white">{email}</span>,
          we&apos;ve sent a password reset link. Check your inbox and spam folder.
        </p>
        <Link
          href="/login"
          className="inline-block text-sm text-brand-teal hover:underline"
        >
          Back to sign in
        </Link>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Enter your account email and we&apos;ll send you a link to reset your
        password.
      </p>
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
          value={email}
          onChange={(e) => setEmail(e.target.value)}
          className="h-11 border-brand-charcoal bg-brand-navy text-white placeholder:text-muted-foreground focus-visible:ring-brand-teal"
        />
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
        {loading ? "Sending..." : "Send reset link"}
      </Button>
      <p className="text-center text-sm">
        <Link href="/login" className="text-brand-teal-muted hover:text-brand-teal">
          Back to sign in
        </Link>
      </p>
    </form>
  );
}
