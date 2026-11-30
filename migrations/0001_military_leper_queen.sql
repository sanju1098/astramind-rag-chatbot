CREATE TYPE "public"."file_status" AS ENUM('uploading', 'queued', 'processing', 'completed', 'failed');--> statement-breakpoint
ALTER TABLE "files" ADD COLUMN "status" "file_status" DEFAULT 'completed' NOT NULL;--> statement-breakpoint
ALTER TABLE "files" ADD COLUMN "progress" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "files" ADD COLUMN "processed_chunks" integer DEFAULT 0 NOT NULL;--> statement-breakpoint
ALTER TABLE "files" ADD COLUMN "storage_key" text;--> statement-breakpoint
ALTER TABLE "files" ADD COLUMN "error_message" text;--> statement-breakpoint
ALTER TABLE "files" ADD COLUMN "updated_at" timestamp DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "files" ADD COLUMN "processing_started_at" timestamp;--> statement-breakpoint
ALTER TABLE "files" ADD COLUMN "processing_completed_at" timestamp;