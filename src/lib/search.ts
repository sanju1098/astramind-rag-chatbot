import {
  and,
  cosineDistance,
  eq,
  gt,
  isNull,
  isNotNull,
  sql,
} from "drizzle-orm";
import { db } from "./db-config";
import { documents, files } from "./db-schema";
import { generateEmbeddings } from "./embeddings";

export async function searchDocuments(
  query: string,
  limit: number = 5,
  threshold: number = 0.5,
) {
  const [embedding] = await generateEmbeddings([query]);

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
        gt(similarity, threshold),
        isNotNull(documents.embedding),
        isNull(files.deletedAt),
        eq(files.status, "completed"),
      ),
    )
    .orderBy(distance)
    .limit(limit);
}
