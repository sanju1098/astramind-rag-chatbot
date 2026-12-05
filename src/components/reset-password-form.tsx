"use client";

import Link from "next/link";
import {
  ArrowLeft,
  CheckCircle2,
  Eye,
  EyeOff,
  KeyRound,
  Loader2,
  ShieldAlert,
} from "lucide-react";
import { type FormEvent, useState } from "react";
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

type ResetPasswordFormProps = {
  token?: string;
  invalidLink?: boolean;
};

export function ResetPasswordForm({
  token,
  invalidLink = false,
}: ResetPasswordFormProps) {
  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [isInvalidToken, setIsInvalidToken] = useState(invalidLink || !token);
  const [error, setError] = useState("");

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (isLoading || !token || isInvalidToken) return;

    setError("");

    if (password.length < 8 || password.length > 128) {
      setError("Password must contain between 8 and 128 characters.");
      return;
    }

    if (password !== confirmPassword) {
      setError("Passwords do not match.");
      return;
    }

    setIsLoading(true);

    try {
      const result = await authClient.resetPassword({
        newPassword: password,
        token,
      });

      if (result.error) {
        if (result.error.code === "INVALID_TOKEN") {
          setIsInvalidToken(true);
          return;
        }

        setError("Unable to reset your password. Please try again.");
        return;
      }

      setPassword("");
      setConfirmPassword("");
      setIsSuccess(true);
      window.history.replaceState(null, "", "/reset-password");
    } catch {
      setError("Something went wrong. Please try again.");
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <div className="flex min-h-[80vh] items-center justify-center px-4 py-12">
      <Card className="w-full max-w-md">
        <CardHeader className="space-y-3">
          <div className="flex size-11 items-center justify-center rounded-lg border bg-secondary">
            {isSuccess ? (
              <CheckCircle2
                className="size-5 text-success"
                aria-hidden="true"
              />
            ) : isInvalidToken ? (
              <ShieldAlert className="size-5 text-warning" aria-hidden="true" />
            ) : (
              <KeyRound className="size-5 text-primary" aria-hidden="true" />
            )}
          </div>

          <CardTitle className="text-2xl">
            {isSuccess
              ? "Password updated"
              : isInvalidToken
                ? "Invalid or expired link"
                : "Create a new password"}
          </CardTitle>

          <CardDescription>
            {isSuccess
              ? "Your password has been reset successfully. Sign in using your new password."
              : isInvalidToken
                ? "This password reset link is invalid, expired, or has already been used."
                : "Choose a new password for your AstraMind account."}
          </CardDescription>
        </CardHeader>

        <CardContent>
          {isSuccess ? (
            <div className="space-y-5">
              <div
                role="status"
                className="rounded-lg border bg-secondary/50 p-4 text-sm text-muted-foreground"
              >
                Your previous sessions have been signed out for security.
              </div>

              <Button asChild className="w-full">
                <Link href="/login">Sign in</Link>
              </Button>
            </div>
          ) : isInvalidToken ? (
            <div className="space-y-5">
              <Button asChild className="w-full">
                <Link href="/forgot-password">Request a New Reset Link</Link>
              </Button>

              <Link
                href="/login"
                className="flex items-center justify-center gap-2 rounded-sm text-sm text-muted-foreground hover:text-foreground"
              >
                <ArrowLeft className="size-4" aria-hidden="true" />
                Back to sign in
              </Link>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="space-y-5">
              <div className="space-y-2">
                <Label htmlFor="new-password">New password</Label>

                <div className="relative">
                  <Input
                    id="new-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(event) => setPassword(event.target.value)}
                    autoComplete="new-password"
                    placeholder="Enter your new password"
                    minLength={8}
                    maxLength={128}
                    aria-describedby="password-requirements"
                    className="pr-10"
                    required
                    disabled={isLoading}
                  />

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0"
                    disabled={isLoading}
                    onClick={() => setShowPassword((previous) => !previous)}
                    aria-label={
                      showPassword ? "Hide password" : "Show password"
                    }
                  >
                    {showPassword ? (
                      <EyeOff className="size-4" aria-hidden="true" />
                    ) : (
                      <Eye className="size-4" aria-hidden="true" />
                    )}
                  </Button>
                </div>

                <p
                  id="password-requirements"
                  className="text-xs text-muted-foreground"
                >
                  Use between 8 and 128 characters.
                </p>
              </div>

              <div className="space-y-2">
                <Label htmlFor="confirm-new-password">Confirm password</Label>

                <div className="relative">
                  <Input
                    id="confirm-new-password"
                    type={showConfirmPassword ? "text" : "password"}
                    value={confirmPassword}
                    onChange={(event) => setConfirmPassword(event.target.value)}
                    autoComplete="new-password"
                    placeholder="Confirm your new password"
                    minLength={8}
                    maxLength={128}
                    className="pr-10"
                    required
                    disabled={isLoading}
                  />

                  <Button
                    type="button"
                    variant="ghost"
                    size="icon"
                    className="absolute right-0 top-0"
                    disabled={isLoading}
                    onClick={() =>
                      setShowConfirmPassword((previous) => !previous)
                    }
                    aria-label={
                      showConfirmPassword
                        ? "Hide confirm password"
                        : "Show confirm password"
                    }
                  >
                    {showConfirmPassword ? (
                      <EyeOff className="size-4" aria-hidden="true" />
                    ) : (
                      <Eye className="size-4" aria-hidden="true" />
                    )}
                  </Button>
                </div>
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

                {isLoading ? "Resetting password..." : "Reset Password"}
              </Button>

              <Link
                href="/login"
                className="flex items-center justify-center gap-2 rounded-sm text-sm text-muted-foreground hover:text-foreground"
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
