import {
  customType,
  index,
  integer,
  pgEnum,
  pgTable,
  primaryKey,
  serial,
  text,
  timestamp,
  vector,
  boolean,
  uniqueIndex,
} from "drizzle-orm/pg-core";

export const fileStatusEnum = pgEnum("file_status", [
  "uploading",
  "queued",
  "processing",
  "completed",
  "failed",
]);

export const files = pgTable(
  "files",
  {
    id: serial("id").primaryKey(),
    name: text("name").notNull(),
    type: text("type").notNull(),
    size: integer("size").notNull(),
    chunkCount: integer("chunk_count").notNull().default(0),

    // Background processing
    status: fileStatusEnum("status").notNull().default("completed"),

    progress: integer("progress").notNull().default(0),
    processedChunks: integer("processed_chunks").notNull().default(0),

    chunksPrepared: boolean("chunks_prepared").default(false).notNull(),
    lastUploadActivityAt: timestamp("last_upload_activity_at")
      .defaultNow()
      .notNull(),
    dataPurgedAt: timestamp("data_purged_at"),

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

    // Worker reliability

    workerId: text("worker_id"),

    leaseToken: text("lease_token"),

    heartbeatAt: timestamp("heartbeat_at"),

    leaseExpiresAt: timestamp("lease_expires_at"),

    // Retry management

    attemptCount: integer("attempt_count").default(0).notNull(),

    maxAttempts: integer("max_attempts").default(3).notNull(),

    nextRetryAt: timestamp("next_retry_at"),

    lastError: text("last_error"),
  },
  (table) => [
    index("files_status_created_at_idx").on(table.status, table.createdAt),

    index("files_status_retry_idx").on(table.status, table.nextRetryAt),

    index("files_status_lease_idx").on(table.status, table.leaseExpiresAt),

    // Phase 9: Maintenance indexes

    index("files_upload_activity_idx").on(
      table.status,
      table.lastUploadActivityAt,
    ),

    index("files_deleted_at_idx").on(table.deletedAt),

    index("files_failed_cleanup_idx").on(
      table.status,
      table.dataPurgedAt,
      table.updatedAt,
    ),
  ],
);

const bytea = customType<{
  data: Buffer;
  driverData: string | Buffer | Uint8Array;
}>({
  dataType() {
    return "bytea";
  },

  toDriver(value) {
    return `\\x${value.toString("hex")}`;
  },

  fromDriver(value) {
    if (Buffer.isBuffer(value)) {
      return value;
    }

    if (value instanceof Uint8Array) {
      return Buffer.from(value);
    }

    if (typeof value === "string") {
      return Buffer.from(value.replace(/^\\x/, ""), "hex");
    }

    throw new Error("Unsupported bytea data type.");
  },
});

export const fileUploadParts = pgTable(
  "file_upload_parts",
  {
    fileId: integer("file_id")
      .notNull()
      .references(() => files.id, {
        onDelete: "cascade",
      }),

    partNumber: integer("part_number").notNull(),

    data: bytea("data").notNull(),

    size: integer("size").notNull(),

    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    primaryKey({
      columns: [table.fileId, table.partNumber],
    }),
  ],
);

export type InsertFileUploadPart = typeof fileUploadParts.$inferInsert;

export type SelectFileUploadPart = typeof fileUploadParts.$inferSelect;

export const documents = pgTable(
  "documents",
  {
    id: serial("id").primaryKey(),

    content: text("content").notNull(),

    embedding: vector("embedding", {
      dimensions: 1536,
    }),

    fileId: integer("file_id").references(() => files.id, {
      onDelete: "cascade",
    }),

    // Phase 8: Unique chunk position within a PDF

    chunkIndex: integer("chunk_index"),

    createdAt: timestamp("created_at").defaultNow().notNull(),
  },
  (table) => [
    index("embeddingIndex").using(
      "hnsw",
      table.embedding.op("vector_cosine_ops"),
    ),

    index("documents_file_id_idx").on(table.fileId),

    uniqueIndex("documents_file_chunk_idx").on(table.fileId, table.chunkIndex),
  ],
);

export type InsertDocument = typeof documents.$inferInsert;
export type SelectDocument = typeof documents.$inferSelect;
export type InsertFile = typeof files.$inferInsert;
export type SelectFile = typeof files.$inferSelect;

export type FileStatus = (typeof fileStatusEnum.enumValues)[number];
