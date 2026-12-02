"use client";

import { useState } from "react";
import { updatePassword } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export function ResetPasswordForm() {
  const [password, setPassword] = useState("");
  const [confirm, setConfirm] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    if (password.length < 8) {
      setError("Password must be at least 8 characters");
      return;
    }
    if (password !== confirm) {
      setError("Passwords do not match");
      return;
    }
    setLoading(true);
    const result = await updatePassword(password);
    if (result?.error) {
      setError(result.error);
      setLoading(false);
    }
    // On success the action redirects to /dashboard.
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <p className="text-sm text-muted-foreground">
        Enter a new password for your account. Use at least 8 characters.
      </p>
      <div className="space-y-2">
        <Label htmlFor="password" className="text-brand-teal-muted">
          New password
        </Label>
        <Input
          id="password"
          name="password"
          type="password"
          required
          autoComplete="new-password"
          value={password}
          onChange={(e) => setPassword(e.target.value)}
          className="h-11 border-brand-charcoal bg-brand-navy text-white placeholder:text-muted-foreground focus-visible:ring-brand-teal"
        />
      </div>
      <div className="space-y-2">
        <Label htmlFor="confirm" className="text-brand-teal-muted">
          Confirm password
        </Label>
        <Input
          id="confirm"
          name="confirm"
          type="password"
          required
          autoComplete="new-password"
          value={confirm}
          onChange={(e) => setConfirm(e.target.value)}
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
        {loading ? "Saving..." : "Update password"}
      </Button>
    </form>
  );
}
