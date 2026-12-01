import type { ReactNode } from "react";
import { requirePageUser } from "@/lib/auth-utils";

export default async function UploadLayout({
  children,
}: {
  children: ReactNode;
}) {
  await requirePageUser();
  return children;
}
