import "server-only";

import { cookies, headers } from "next/headers";

import { getDb, now, sha256, type Database } from "./db";

type Kind = "customer" | "staff";

const COOKIE: Record<Kind, string> = { customer: "vp_customer", staff: "vp_staff" };
const MAX_AGE: Record<Kind, number> = {
  customer: 30 * 24 * 60 * 60,
  staff: 12 * 60 * 60,
};

/** `subject` is the customer's or staff member's phone. */
export async function startSession(db: Database, kind: Kind, subject: string) {
  const token = [...crypto.getRandomValues(new Uint8Array(32))]
    .map((b) => b.toString(16).padStart(2, "0"))
    .join("");
  await db.batch([
    db.prepare("DELETE FROM sessions WHERE expires_at <= ?").bind(now()),
    db
      .prepare("INSERT INTO sessions (token_hash, kind, subject, expires_at) VALUES (?, ?, ?, ?)")
      .bind(await sha256(token), kind, subject, now() + MAX_AGE[kind]),
  ]);
  (await cookies()).set(COOKIE[kind], token, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    path: "/",
    maxAge: MAX_AGE[kind],
  });
}

export async function getSession(kind: Kind): Promise<string | null> {
  const token = (await cookies()).get(COOKIE[kind])?.value;
  if (!token) return null;
  const db = await getDb();
  const row = await db
    .prepare("SELECT subject FROM sessions WHERE token_hash = ? AND kind = ? AND expires_at > ?")
    .bind(await sha256(token), kind, now())
    .first<{ subject: string }>();
  return row?.subject ?? null;
}

export async function endSession(kind: Kind) {
  const jar = await cookies();
  const token = jar.get(COOKIE[kind])?.value;
  if (token) {
    const db = await getDb();
    await db.prepare("DELETE FROM sessions WHERE token_hash = ?").bind(await sha256(token)).run();
  }
  jar.delete(COOKIE[kind]);
}

/** Cloudflare sets this header itself, so a visitor cannot forge it. */
export async function clientIp(): Promise<string> {
  return (await headers()).get("cf-connecting-ip") ?? "local";
}
