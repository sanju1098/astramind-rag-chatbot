"use client";

import { useRouter } from "next/navigation";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from "@/components/ui/alert-dialog";

type ForgotPasswordDialogProps = {
  disabled?: boolean;
};

export function ForgotPasswordDialog({
  disabled = false,
}: ForgotPasswordDialogProps) {
  const router = useRouter();

  return (
    <AlertDialog>
      <AlertDialogTrigger asChild>
        <button
          type="button"
          disabled={disabled}
          className="rounded-sm text-xs font-medium text-primary hover:underline underline-offset-4 disabled:pointer-events-none disabled:opacity-50"
        >
          Forgot Password?
        </button>
      </AlertDialogTrigger>

      <AlertDialogContent className="bg-card sm:max-w-md">
        <AlertDialogHeader>
          <AlertDialogTitle>Forgot password?</AlertDialogTitle>

          <AlertDialogDescription className="leading-relaxed">
            You can reset your password using the email address associated with
            your AstraMind account. Click Reset Password to continue.
          </AlertDialogDescription>
        </AlertDialogHeader>

        <AlertDialogFooter>
          <AlertDialogCancel>Cancel</AlertDialogCancel>

          <AlertDialogAction onClick={() => router.push("/forgot-password")}>
            Reset Password
          </AlertDialogAction>
        </AlertDialogFooter>
      </AlertDialogContent>
    </AlertDialog>
  );
}
