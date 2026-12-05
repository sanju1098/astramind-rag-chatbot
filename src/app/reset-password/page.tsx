import type { Metadata } from "next";
import { ResetPasswordForm } from "@/components/reset-password-form";

export const metadata: Metadata = {
  title: "Reset Password | AstraMind",
  description: "Create a new password for your AstraMind account.",
  robots: {
    index: false,
    follow: false,
  },
  referrer: "no-referrer",
};

type ResetPasswordPageProps = {
  searchParams: Promise<{
    token?: string | string[];
    error?: string | string[];
  }>;
};

export default async function ResetPasswordPage({
  searchParams,
}: ResetPasswordPageProps) {
  const params = await searchParams;
  const token = typeof params.token === "string" ? params.token : undefined;
  return (
    <ResetPasswordForm
      token={token}
      invalidLink={Boolean(params.error) || !token}
    />
  );
}
