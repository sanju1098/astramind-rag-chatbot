ALTER TABLE "files" ADD COLUMN "last_upload_activity_at" timestamp DEFAULT now() NOT NULL;--> statement-breakpoint
ALTER TABLE "files" ADD COLUMN "data_purged_at" timestamp;--> statement-breakpoint
CREATE INDEX "files_upload_activity_idx" ON "files" USING btree ("status","last_upload_activity_at");--> statement-breakpoint
CREATE INDEX "files_deleted_at_idx" ON "files" USING btree ("deleted_at");--> statement-breakpoint
CREATE INDEX "files_failed_cleanup_idx" ON "files" USING btree ("status","data_purged_at","updated_at");