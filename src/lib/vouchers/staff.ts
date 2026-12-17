import "server-only";

import { getDb, sha256, type Database } from "./db";
import { getSession } from "./session";

export type Staff = { phone: string; name: string };

export async function checkStaffPasscode(db: Database, phone: string, passcode: string) {
  const row = await db
    .prepare("SELECT phone FROM staff WHERE phone = ? AND passcode_hash = ?")
    .bind(phone, await sha256(`${phone}:${passcode}`))
    .first();
  return row !== null;
}

/** The signed-in staff member. Removing their row signs them out at once. */
export async function getStaff(): Promise<Staff | null> {
  const phone = await getSession("staff");
  if (!phone) return null;
  const db = await getDb();
  return db.prepare("SELECT phone, name FROM staff WHERE phone = ?").bind(phone).first<Staff>();
}
