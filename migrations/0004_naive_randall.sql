ALTER TABLE "files" ADD COLUMN "worker_id" text;--> statement-breakpoint
ALTER TABLE "files" ADD COLUMN "lease_token" text;--> statement-breakpoint
ALTER TABLE "files" ADD COLUMN "heartbeat_at" timestamp;--> statement-breakpoint
ALTER TABLE "files" ADD COLUMN "lease_expires_at" timestamp;--> statement-breakpoint
ALTER TABLE "files" ADD COLUMN "attempt_count" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "files" ADD COLUMN "max_attempts" integer DEFAULT 3 NOT NULL;--> statement-breakpoint
ALTER TABLE "files" ADD COLUMN "next_retry_at" timestamp;--> statement-breakpoint
ALTER TABLE "files" ADD COLUMN "last_error" text;--> statement-breakpoint
CREATE INDEX "files_status_retry_idx" ON "files" USING btree ("status","next_retry_at");--> statement-breakpoint
CREATE INDEX "files_status_lease_idx" ON "files" USING btree ("status","lease_expires_at");