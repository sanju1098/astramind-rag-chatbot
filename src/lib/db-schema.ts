import {
  index,
  integer,
  pgEnum,
  pgTable,
  serial,
  text,
  timestamp,
  vector,
} from "drizzle-orm/pg-core";

export const fileStatusEnum = pgEnum("file_status", [
  "uploading",
  "queued",
  "processing",
  "completed",
  "failed",
]);

export const files = pgTable("files", {
  id: serial("id").primaryKey(),
  name: text("name").notNull(),
  type: text("type").notNull(),
  size: integer("size").notNull(),
  chunkCount: integer("chunk_count").notNull().default(0),

  // Background processing
  status: fileStatusEnum("status").notNull().default("completed"),

  progress: integer("progress").notNull().default(0),
  processedChunks: integer("processed_chunks").notNull().default(0),

  // Object storage
  storageKey: text("storage_key"),

  // Error tracking
  errorMessage: text("error_message"),

  // Timestamps
  createdAt: timestamp("created_at").defaultNow().notNull(),
  updatedAt: timestamp("updated_at").defaultNow().notNull(),
  processingStartedAt: timestamp("processing_started_at"),
  processingCompletedAt: timestamp("processing_completed_at"),
  deletedAt: timestamp("deleted_at"),
});

export const documents = pgTable(
  "documents",
  {
    id: serial("id").primaryKey(),
    content: text("content").notNull(),
    embedding: vector("embedding", { dimensions: 1536 }),
    fileId: integer("file_id").references(() => files.id, {
      onDelete: "cascade",
    }),
    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("embeddingIndex").using(
      "hnsw",
      table.embedding.op("vector_cosine_ops"),
    ),
  ],
);

export type InsertDocument = typeof documents.$inferInsert;
export type SelectDocument = typeof documents.$inferSelect;
export type InsertFile = typeof files.$inferInsert;
export type SelectFile = typeof files.$inferSelect;

export type FileStatus = (typeof fileStatusEnum.enumValues)[number];
