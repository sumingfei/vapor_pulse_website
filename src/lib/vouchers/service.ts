import "server-only";

import { referrals, type DiscountKind } from "@/data/referrals";

import { newOfferCode } from "./code";
import { now, type Database } from "./db";

const DAY = 24 * 60 * 60;

export type Status = "active" | "used" | "expired";

/** A customer's permanent offer: their code, good for any number of new friends. */
export type Offer = {
  code: string;
  referrerPhone: string;
  referrerName: string;
};

export type Voucher = {
  id: string;
  role: "referrer" | "friend";
  expiresAt: number;
  redeemedAt: number | null;
  redeemedAs: DiscountKind | null;
  status: Status;
};

function statusOf(usedAt: number | null, expiresAt: number): Status {
  if (usedAt) return "used";
  return expiresAt > now() ? "active" : "expired";
}

/* ------------------------------------------------------------- customers */

export async function ensureCustomer(db: Database, phone: string) {
  await db
    .prepare("INSERT INTO customers (phone, created_at) VALUES (?, ?) ON CONFLICT DO NOTHING")
    .bind(phone, now())
    .run();
}

export async function getCustomer(db: Database, phone: string) {
  return db
    .prepare("SELECT phone, name, code FROM customers WHERE phone = ?")
    .bind(phone)
    .first<{ phone: string; name: string | null; code: string | null }>();
}

/* ---------------------------------------------------------------- offers */

/**
 * Returns the customer's permanent code, creating it the first time. COALESCE
 * keeps an existing code, so a double tap cannot replace one already shared.
 */
export async function generateOffer(
  db: Database,
  phone: string,
  name: string,
): Promise<string | null> {
  const row = await db
    .prepare("UPDATE customers SET name = ?, code = COALESCE(code, ?) WHERE phone = ? RETURNING code")
    .bind(name, newOfferCode(), phone)
    .first<{ code: string }>();
  return row?.code ?? null;
}

export async function getOffer(db: Database, code: string): Promise<Offer | null> {
  const row = await db
    .prepare("SELECT code, phone, name FROM customers WHERE code = ?")
    .bind(code)
    .first<{ code: string; phone: string; name: string | null }>();
  return row && { code: row.code, referrerPhone: row.phone, referrerName: row.name ?? "A friend" };
}

export type ClaimResult =
  | { ok: true }
  | { ok: false; reason: "not-found" | "self" | "existing-customer" };

/**
 * The store scanned a customer's code for a new friend: record the referral
 * and give BOTH people a voucher.
 *
 * Everything is one transaction. The first INSERT carries every rule, so the
 * same friend at two tills at once cannot win twice, and the later statements
 * only act if that referral row exists.
 */
export async function claimOffer(
  db: Database,
  input: { code: string; friendPhone: string; friendName: string; staff: string },
): Promise<ClaimResult> {
  const referralId = crypto.randomUUID();
  const t = now();
  const expires = t + referrals.voucherValidDays * DAY;

  const issue = (role: "referrer" | "friend", phoneColumn: string) =>
    db
      .prepare(
        `INSERT INTO vouchers (id, phone, referral_id, role, created_at, expires_at)
         SELECT ?, ${phoneColumn}, id, ?, ?, ? FROM referrals WHERE id = ?`,
      )
      .bind(crypto.randomUUID(), role, t, expires, referralId);

  const [claimed] = await db.batch([
    db
      .prepare(
        `INSERT INTO referrals (id, referrer_phone, friend_phone, created_at, created_by)
         SELECT ?1, phone, ?2, ?3, ?4 FROM customers
         WHERE code = ?5 AND phone <> ?2
           AND NOT EXISTS (SELECT 1 FROM vouchers WHERE phone = ?2)`,
      )
      .bind(referralId, input.friendPhone, t, input.staff, input.code),
    db
      .prepare(
        `INSERT INTO customers (phone, name, created_at)
         SELECT ?1, ?2, ?3 WHERE EXISTS (SELECT 1 FROM referrals WHERE id = ?4)
         ON CONFLICT (phone) DO UPDATE SET name = COALESCE(name, excluded.name)`,
      )
      .bind(input.friendPhone, input.friendName, t, referralId),
    issue("referrer", "referrer_phone"),
    issue("friend", "friend_phone"),
  ]);
  if (claimed.meta.changes === 1) return { ok: true };

  const offer = await getOffer(db, input.code);
  if (!offer) return { ok: false, reason: "not-found" };
  if (offer.referrerPhone === input.friendPhone) return { ok: false, reason: "self" };
  return { ok: false, reason: "existing-customer" };
}

/* -------------------------------------------------------------- vouchers */

export async function listVouchers(db: Database, phone: string): Promise<Voucher[]> {
  const { results } = await db
    .prepare(
      `SELECT id, role, expires_at, redeemed_at, redeemed_as FROM vouchers
       WHERE phone = ? ORDER BY redeemed_at IS NOT NULL, created_at DESC`,
    )
    .bind(phone)
    .all<{
      id: string;
      role: "referrer" | "friend";
      expires_at: number;
      redeemed_at: number | null;
      redeemed_as: DiscountKind | null;
    }>();
  return results.map((v) => ({
    id: v.id,
    role: v.role,
    expiresAt: v.expires_at,
    redeemedAt: v.redeemed_at,
    redeemedAs: v.redeemed_as,
    status: statusOf(v.redeemed_at, v.expires_at),
  }));
}

/** True only for the one call that actually used the voucher. */
export async function redeemVoucher(
  db: Database,
  input: { id: string; as: DiscountKind; staff: string },
): Promise<boolean> {
  const { meta } = await db
    .prepare(
      `UPDATE vouchers SET redeemed_at = ?1, redeemed_by = ?2, redeemed_as = ?3
       WHERE id = ?4 AND redeemed_at IS NULL AND expires_at > ?1`,
    )
    .bind(now(), input.staff, input.as, input.id)
    .run();
  return meta.changes === 1;
}
