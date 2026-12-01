import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { NextResponse } from "next/server";
import { auth } from "./auth";

export async function getSession() {
  return auth.api.getSession({
    headers: await headers(),
  });
}

export async function getCurrentUser() {
  const session = await getSession();
  return session?.user ?? null;
}

export async function requirePageUser() {
  const user = await getCurrentUser();
  if (!user) {
    redirect("/login");
  }
  return user;
}

export async function getRequestUser(request: Request) {
  const session = await auth.api.getSession({
    headers: request.headers,
  });
  return session?.user ?? null;
}

export function unauthorizedResponse() {
  return NextResponse.json(
    {
      success: false,
      message: "Please sign in to continue.",
    },
    {
      status: 401,
    },
  );
}

export function forbiddenResponse() {
  return NextResponse.json(
    {
      success: false,
      message: "Request not allowed.",
    },
    {
      status: 403,
    },
  );
}

export function hasTrustedOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  const configuredURL = process.env.BETTER_AUTH_URL;
  if (!origin || !configuredURL) {
    return false;
  }
  return origin === new URL(configuredURL).origin;
}
