import { redirect } from "next/navigation";
import { AuthForm } from "@/components/auth-form";
import { getCurrentUser } from "@/lib/auth-utils";

export default async function RegisterPage() {
  const user = await getCurrentUser();
  if (user) {
    redirect("/");
  }
  if (process.env.AUTH_REGISTRATION_ENABLED !== "true") {
    redirect("/login");
  }

  return <AuthForm mode="register" />;
}
