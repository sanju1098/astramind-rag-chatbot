import { sql } from "drizzle-orm";
import { NextResponse } from "next/server";
import { db } from "./db-config";

type RateLimitOptions = {
  key: string;
  limit: number;
  windowMs: number;
};

export async function checkRateLimit({
  key,
  limit,
  windowMs,
}: RateLimitOptions) {
  const result = await db.execute(sql`
    INSERT INTO rate_limits (
      key,
      count,
      reset_at
    )

    VALUES (
      ${key},
      1,
      NOW() + (
        ${windowMs} *
        INTERVAL '1 millisecond'
      )
    )

    ON CONFLICT (key)
    DO UPDATE SET
      count = CASE
        WHEN rate_limits.reset_at <= NOW()
        THEN 1
        ELSE LEAST(
          rate_limits.count + 1,
          ${limit + 1}
        )
      END,

      reset_at = CASE
        WHEN rate_limits.reset_at <= NOW()
        THEN NOW() + (
          ${windowMs} *
          INTERVAL '1 millisecond'
        )

        ELSE rate_limits.reset_at
      END

    RETURNING
      count,
      reset_at,

      GREATEST(
        1,
        CEIL(
          EXTRACT(
            EPOCH FROM (
              reset_at - NOW()
            )
          )
        )
      ) AS retry_after
  `);

  const row = result.rows[0];

  if (!row) {
    throw new Error("Unable to check rate limit.");
  }

  const count = Number(row.count);
  const retryAfter = Number(row.retry_after);

  return {
    allowed: count <= limit,
    remaining: Math.max(0, limit - count),
    retryAfter,
  };
}

export function rateLimitResponse(retryAfter: number) {
  return NextResponse.json(
    {
      success: false,
      message: "Too many requests. Please try again later.",
    },
    {
      status: 429,
      headers: {
        "Retry-After": String(retryAfter),
        "Cache-Control": "no-store",
      },
    },
  );
}
