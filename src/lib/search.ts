import {
  and,
  cosineDistance,
  eq,
  gt,
  isNotNull,
  isNull,
  sql,
} from "drizzle-orm";
import { db } from "./db-config";
import { documents, files } from "./db-schema";
import { generateEmbeddings } from "./embeddings";

export async function searchDocuments(
  query: string,
  userId: string,
  limit: number = 5,
  threshold: number = 0.5,
) {
  if (!userId) {
    throw new Error("User authentication is required.");
  }

  const normalizedQuery = query.trim();
  if (!normalizedQuery) {
    return [];
  }

  if (normalizedQuery.length > 8000) {
    throw new Error("Search query is too long.");
  }

  const safeLimit = Number.isFinite(limit)
    ? Math.min(20, Math.max(1, Math.floor(limit)))
    : 5;

  const safeThreshold = Number.isFinite(threshold)
    ? Math.min(1, Math.max(0, threshold))
    : 0.5;

  const [embedding] = await generateEmbeddings([normalizedQuery]);
  const distance = cosineDistance(documents.embedding, embedding);
  const similarity = sql<number>`1 - (${distance})`;

  return db
    .select({
      id: documents.id,
      content: documents.content,
      similarity,
    })

    .from(documents)
    .innerJoin(files, eq(documents.fileId, files.id))
    .where(
      and(
        eq(files.userId, userId),
        eq(files.status, "completed"),
        isNull(files.deletedAt),
        isNotNull(documents.embedding),
        gt(similarity, safeThreshold),
      ),
    )
    .orderBy(distance)
    .limit(safeLimit);
}
