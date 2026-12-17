import "server-only";

import { getCloudflareContext } from "@opennextjs/cloudflare";

/** The parts of Cloudflare's D1 API used here. */
export type Statement = {
  bind(...values: (string | number | null)[]): Statement;
  first<T>(): Promise<T | null>;
  all<T>(): Promise<{ results: T[] }>;
  run(): Promise<{ meta: { changes: number } }>;
};
export type Database = {
  prepare(sql: string): Statement;
  /** Runs as one transaction: all statements apply or none do. */
  batch(statements: Statement[]): Promise<{ meta: { changes: number } }[]>;
};

async function cloudflareEnv(): Promise<Record<string, unknown>> {
  const { env } = await getCloudflareContext({ async: true });
  return env as unknown as Record<string, unknown>;
}

export async function getDb(): Promise<Database> {
  const db = (await cloudflareEnv()).VOUCHERS_DB;
  if (!db) throw new Error("VOUCHERS_DB is not bound — see README, Bring a Friend vouchers");
  return db as Database;
}

export const now = () => Math.floor(Date.now() / 1000);

export async function sha256(text: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text));
  return [...new Uint8Array(digest)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

/** Counts a hit and says whether `key` is still within `limit` per window. */
export async function withinLimit(
  db: Database,
  key: string,
  limit: number,
  windowSeconds: number,
): Promise<boolean> {
  const row = await db
    .prepare(
      `INSERT INTO rate_limits (key, bucket, count) VALUES (?, ?, 1)
       ON CONFLICT (key) DO UPDATE SET
         count = CASE WHEN bucket = excluded.bucket THEN count + 1 ELSE 1 END,
         bucket = excluded.bucket
       RETURNING count`,
    )
    .bind(await sha256(key), Math.floor(now() / windowSeconds))
    .first<{ count: number }>();
  return (row?.count ?? 1) <= limit;
}
