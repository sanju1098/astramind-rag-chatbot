ALTER TABLE "documents" ADD COLUMN "chunk_index" integer;--> statement-breakpoint
ALTER TABLE "files" ADD COLUMN "chunks_prepared" boolean DEFAULT false NOT NULL;--> statement-breakpoint
CREATE INDEX "documents_file_id_idx" ON "documents" USING btree ("file_id");--> statement-breakpoint
CREATE UNIQUE INDEX "documents_file_chunk_idx" ON "documents" USING btree ("file_id","chunk_index");