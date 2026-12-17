"use server";

import { redirect } from "next/navigation";

import { getDb, withinLimit } from "@/lib/vouchers/db";
import { parsePhone } from "@/lib/vouchers/phone";
import { ensureCustomer, generateOffer } from "@/lib/vouchers/service";
import { clientIp, endSession, getSession, startSession } from "@/lib/vouchers/session";

const HOUR = 60 * 60;

export type SignInState = { phone: string; error?: string };
export type FormState = { error?: string };

const text = (data: FormData, name: string, max: number) =>
  String(data.get(name) ?? "").trim().slice(0, max);

/**
 * Phone number only, by the owner's choice: nothing proves the number belongs
 * to the visitor. The per-visitor cap slows anyone trying numbers in bulk.
 */
export async function signIn(_prev: SignInState, data: FormData): Promise<SignInState> {
  const raw = text(data, "phone", 30);
  const phone = parsePhone(raw);
  if (!phone) return { phone: raw, error: "Enter a 10-digit US phone number." };

  const db = await getDb();
  if (!(await withinLimit(db, `sign-in:${await clientIp()}`, 30, HOUR))) {
    return { phone: raw, error: "Too many sign-ins from here. Try again in an hour." };
  }
  await ensureCustomer(db, phone);
  await startSession(db, "customer", phone);
  redirect("/bring-a-friend");
}

export async function signOut() {
  await endSession("customer");
  redirect("/bring-a-friend");
}

/** First time: saves the name and creates the permanent code. Then opens it. */
export async function makeOffer(_prev: FormState, data: FormData): Promise<FormState> {
  const phone = await getSession("customer");
  if (!phone) redirect("/bring-a-friend");
  const name = text(data, "name", 24);
  if (!name) return { error: "Enter your first name." };
  const code = await generateOffer(await getDb(), phone, name);
  if (!code) return { error: "We could not find your account. Sign out and sign in again." };
  redirect(`/offer/${code}`);
}
