"use client";

import Link from "next/link";
import { ArrowLeft, Loader2, Mail, MailCheck } from "lucide-react";
import { type FormEvent, useState } from "react";
import { z } from "zod";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Button } from "@/components/ui/button";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { authClient } from "@/lib/auth-client";

const emailSchema = z.string().trim().email().max(254);

export function ForgotPasswordForm() {
  const [email, setEmail] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isLoading) return;

    setError("");

    const result = emailSchema.safeParse(email);

    if (!result.success) {
      setError("Please enter a valid email address.");
      return;
    }

    setIsLoading(true);

    try {
      const response = await authClient.requestPasswordReset({
        email: result.data,
        redirectTo: `${window.location.origin}/reset-password`,
      });

      if (response.error) {
        setError("Unable to process your request. Please try again later.");
        return;
      }

      setIsSubmitted(true);
    } catch {
      setError("Something went wrong. Please try again later.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-3">
          <div className="flex size-11 items-center justify-center rounded-lg border bg-secondary">
            {isSubmitted ? (
              <MailCheck className="size-5 text-success" aria-hidden="true" />
            ) : (
              <Mail className="size-5 text-primary" aria-hidden="true" />
            )}
          </div>

          <CardTitle className="text-2xl">
            {isSubmitted ? "Check your email" : "Reset your password"}
          </CardTitle>

          <CardDescription>
            {isSubmitted
              ? "If an account exists with the provided email address, you will receive a password reset link."
              : "Enter the email address associated with your AstraMind account."}
          </CardDescription>
        </CardHeader>

        <CardContent>
          {isSubmitted ? (
            <div className="space-y-5">
              <div
                role="status"
                className="space-y-2 rounded-lg border bg-secondary/50 p-4"
              >
                <p className="text-sm font-medium">Password reset requested</p>

                <p className="text-sm text-muted-foreground">
                  Check your inbox and spam folder. The password reset link
                  expires in 15 minutes.
                </p>
              </div>

              <Button asChild className="w-full">
                <Link href="/login">Back to sign in</Link>
              </Button>

              <Button
                type="button"
                variant="ghost"
                className="w-full"
                onClick={() => {
                  setIsSubmitted(false);
                  setError("");
                }}
              >
                Try another email address
              </Button>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="reset-email">Email</Label>

                <Input
                  id="reset-email"
                  type="email"
                  value={email}
                  onChange={(event) => setEmail(event.target.value)}
                  autoComplete="email"
                  placeholder="you@example.com"
                  maxLength={254}
                  required
                  disabled={isLoading}
                />
              </div>

              {error && (
                <Alert variant="destructive" role="alert">
                  <AlertDescription>{error}</AlertDescription>
                </Alert>
              )}

              <Button type="submit" className="w-full" disabled={isLoading}>
                {isLoading && (
                  <Loader2
                    className="mr-2 size-4 animate-spin"
                    aria-hidden="true"
                  />
                )}

                {isLoading ? "Sending reset link..." : "Send Reset Link"}
              </Button>

              <Link
                href="/login"
                className="flex items-center justify-center gap-2 rounded-sm text-sm text-muted-foreground transition-colors hover:text-foreground"
              >
                <ArrowLeft className="size-4" aria-hidden="true" />
                Back to sign in
              </Link>
            </form>
          )}
        </CardContent>
      </Card>
    </div>
  );
}
