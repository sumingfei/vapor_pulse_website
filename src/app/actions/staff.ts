"use server";

import { redirect } from "next/navigation";

import { isDiscountKind } from "@/data/referrals";
import { parseOfferCode } from "@/lib/vouchers/code";
import { getDb, withinLimit } from "@/lib/vouchers/db";
import { formatPhone, maskPhone, parsePhone } from "@/lib/vouchers/phone";
import {
  claimOffer,
  getCustomer,
  getOffer,
  listVouchers,
  redeemVoucher,
  type ClaimResult,
  type Voucher,
} from "@/lib/vouchers/service";
import { checkStaffPasscode, getStaff } from "@/lib/vouchers/staff";
import { clientIp, endSession, startSession } from "@/lib/vouchers/session";

export type StaffSignInState = { phone: string; error?: string };

export type OfferView = {
  code: string;
  from: string;
  fromPhone: string;
};
export type CustomerView = {
  phone: string;
  displayPhone: string;
  name: string | null;
  vouchers: Voucher[];
};
export type Result<T> = { ok: true; data: T } | { ok: false; error: string };

const DAY = 24 * 60 * 60;
const QUARTER_HOUR = 15 * 60;

const fail = (error: string) => ({ ok: false, error }) as const;
const SIGNED_OUT = fail("You have been signed out. Reload the page and sign in again.");
const BAD_PHONE = fail("Enter a 10-digit US phone number.");

const CLAIM_ERRORS: Record<Extract<ClaimResult, { ok: false }>["reason"], string> = {
  "not-found": "We do not have an offer with that code.",
  self: "That is the same phone number that sent the offer. It has to be a friend.",
  "existing-customer": "This phone number already has Bring a Friend vouchers, so it is not a new friend.",
};

/**
 * Passcodes are short, so the caps are what protect them: per phone number, by
 * quarter hour and by day, and per visitor.
 */
export async function staffSignIn(
  _prev: StaffSignInState,
  data: FormData,
): Promise<StaffSignInState> {
  const raw = String(data.get("phone") ?? "").trim().slice(0, 30);
  const phone = parsePhone(raw);
  if (!phone) return { phone: raw, error: BAD_PHONE.error };

  const db = await getDb();
  const allowed =
    (await withinLimit(db, `staff-ip:${await clientIp()}`, 20, QUARTER_HOUR)) &&
    (await withinLimit(db, `staff:${phone}`, 5, QUARTER_HOUR)) &&
    (await withinLimit(db, `staff-day:${phone}`, 30, DAY));
  if (!allowed) return { phone: raw, error: "Too many tries. Wait 15 minutes and try again." };

  if (!(await checkStaffPasscode(db, phone, String(data.get("passcode") ?? "").trim()))) {
    return { phone: raw, error: "That phone number or passcode is not right." };
  }
  await startSession(db, "staff", phone);
  redirect("/staff");
}

export async function staffSignOut() {
  await endSession("staff");
  redirect("/staff");
}

export async function lookUpOffer(input: string): Promise<Result<OfferView>> {
  if (!(await getStaff())) return SIGNED_OUT;
  const code = parseOfferCode(String(input));
  if (!code) return fail("That is not a Vapor Pulse offer code.");
  const offer = await getOffer(await getDb(), code);
  if (!offer) return fail(CLAIM_ERRORS["not-found"]);
  return {
    ok: true,
    data: {
      code,
      from: offer.referrerName,
      fromPhone: maskPhone(offer.referrerPhone),
    },
  };
}

async function customerView(phone: string): Promise<CustomerView | null> {
  const db = await getDb();
  const customer = await getCustomer(db, phone);
  return (
    customer && {
      phone,
      displayPhone: formatPhone(phone),
      name: customer.name,
      vouchers: await listVouchers(db, phone),
    }
  );
}

/** Adds a voucher for the customer AND the friend; returns the friend's. */
export async function addVouchers(input: {
  code: string;
  phone: string;
  name: string;
  checked: boolean;
}): Promise<Result<CustomerView>> {
  const staff = await getStaff();
  if (!staff) return SIGNED_OUT;
  const code = parseOfferCode(String(input.code));
  if (!code) return fail(CLAIM_ERRORS["not-found"]);
  const friendPhone = parsePhone(String(input.phone));
  if (!friendPhone) return BAD_PHONE;
  const friendName = String(input.name).trim().slice(0, 24);
  if (!friendName) return fail("Enter the friend's first name.");
  if (input.checked !== true) return fail("Check the friend's ID first.");

  const result = await claimOffer(await getDb(), { code, friendPhone, friendName, staff: staff.phone });
  if (!result.ok) return fail(CLAIM_ERRORS[result.reason]);
  const friend = await customerView(friendPhone);
  return friend ? { ok: true, data: friend } : fail("Could not load the friend's voucher.");
}

export async function findCustomer(input: string): Promise<Result<CustomerView>> {
  if (!(await getStaff())) return SIGNED_OUT;
  const phone = parsePhone(String(input));
  if (!phone) return BAD_PHONE;
  const customer = await customerView(phone);
  return customer ? { ok: true, data: customer } : fail("No vouchers under that phone number.");
}

export async function applyVoucher(input: {
  id: string;
  as: string;
  phone: string;
}): Promise<Result<CustomerView>> {
  const staff = await getStaff();
  if (!staff) return SIGNED_OUT;
  const as = String(input.as);
  if (!isDiscountKind(as)) return fail("Choose which discount to use.");
  const used = await redeemVoucher(await getDb(), { id: String(input.id), as, staff: staff.phone });
  if (!used) return fail("That voucher has already been used or has expired.");
  return findCustomer(input.phone);
}
