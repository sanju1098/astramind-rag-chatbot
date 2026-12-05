import { betterAuth } from "better-auth";
import { drizzleAdapter } from "better-auth/adapters/drizzle";
import { after } from "next/server";
import { db } from "./db-config";
import * as schema from "./auth-schema";
import { sendResetPasswordEmail } from "./email";

const secret = process.env.BETTER_AUTH_SECRET;
const baseURL = process.env.BETTER_AUTH_URL;

if (!secret || !baseURL) {
  throw new Error("Missing authentication environment variables.");
}

export const auth = betterAuth({
  appName: "AstraMind",
  secret,
  baseURL,
  database: drizzleAdapter(db, {
    provider: "pg",
    schema,
  }),
  emailAndPassword: {
    enabled: true,
    minPasswordLength: 8,
    maxPasswordLength: 128,
    requireEmailVerification: false,
    disableSignUp: process.env.AUTH_REGISTRATION_ENABLED !== "true",
    resetPasswordTokenExpiresIn: 15 * 60,
    revokeSessionsOnPasswordReset: true,
    sendResetPassword: async ({ user, url }) => {
      after(async () => {
        try {
          await sendResetPasswordEmail({
            email: user.email,
            url,
          });
        } catch {
          console.error("[Auth] Password reset email delivery failed.");
        }
      });
    },
  },
  session: {
    expiresIn: 60 * 60 * 24 * 7,
    updateAge: 60 * 60 * 24,
    cookieCache: {
      enabled: false,
    },
  },
  trustedOrigins: [new URL(baseURL).origin],
  advanced: {
    useSecureCookies: new URL(baseURL).protocol === "https:",
  },
  rateLimit: {
    enabled: true,
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": {
        window: 60,
        max: 5,
      },
      "/sign-up/email": {
        window: 60,
        max: 3,
      },
      "/request-password-reset": {
        window: 60 * 15,
        max: 3,
      },
      "/reset-password": {
        window: 60,
        max: 5,
      },
    },
  },
});

export type AuthSession = typeof auth.$Infer.Session;
