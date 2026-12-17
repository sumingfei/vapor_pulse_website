import type { Metadata } from "next";
import { headers } from "next/headers";
import Link from "next/link";
import { notFound } from "next/navigation";

import { Logo } from "@/components/brand/Logo";
import { OfferQr } from "@/components/vouchers/OfferQr";
import { business } from "@/data/business";
import { referrals } from "@/data/referrals";
import { formatOfferCode, parseOfferCode } from "@/lib/vouchers/code";
import { getDb } from "@/lib/vouchers/db";
import { getOffer } from "@/lib/vouchers/service";
import { getSession } from "@/lib/vouchers/session";
import { getStaff } from "@/lib/vouchers/staff";

export const metadata: Metadata = {
  title: "You have an offer",
  description: "A friend sent you a discount voucher for Vapor Pulse in Irving, TX.",
  robots: { index: false, follow: false },
};

/** The site's own address, whichever domain this request came in on. */
async function origin() {
  const host = (await headers()).get("host") ?? new URL(business.site.url).host;
  return `${/^(localhost|127\.0\.0\.1)/.test(host) ? "http" : "https"}://${host}`;
}

/**
 * A customer's permanent offer, laid out to fill exactly one phone screen so a single
 * screenshot carries everything the store needs. Anything that is not part of
 * the offer goes below that first screen.
 */
export default async function OfferPage({ params }: { params: Promise<{ code: string }> }) {
  const code = parseOfferCode((await params).code);
  const offer = code && (await getOffer(await getDb(), code));
  if (!offer) notFound();

  const [customer, staff] = await Promise.all([getSession("customer"), getStaff()]);
  const isOwner = customer === offer.referrerPhone;
  const { percent, amount } = referrals.discounts;

  return (
    // Cancels the space <main> reserves for the mobile bar, which is hidden here.
    <div className="-mb-24 lg:mb-0">
      <section className="relative mx-auto flex h-svh max-h-[58rem] min-h-[33rem] w-full max-w-md flex-col items-center justify-between overflow-hidden px-5 py-[clamp(0.75rem,2.5svh,2rem)] text-center">
        <div aria-hidden className="glow-field bg-pulse-cyan -top-24 -left-24 size-64 opacity-25" />
        <div aria-hidden className="glow-field bg-pulse-magenta top-1/3 -right-32 size-64 opacity-25" />

        <Logo variant="wordmark" className="relative h-[clamp(2.25rem,6svh,3.5rem)] w-auto" priority />

        <div className="relative">
          <p className="text-fog-200 text-[clamp(0.95rem,2.3svh,1.15rem)] font-medium">
            <span className="text-fog-50 font-semibold">{offer.referrerName}</span> sent you a voucher
          </p>
          <div className="mt-[1.5svh] grid grid-cols-[1fr_auto_1fr] items-start gap-3">
            <div>
              <h1 className="font-display text-neon-cyan text-[min(6.4svh,9.4vw,2.6rem)] uppercase leading-none whitespace-nowrap">
                {percent.label}
              </h1>
              <p className="text-fog-200 mt-1.5 text-xs">{percent.terms}</p>
            </div>
            <span className="text-fog-400 pt-[2svh] text-sm font-semibold uppercase">or</span>
            <div>
              <p className="font-display text-neon-magenta text-[min(6.4svh,9.4vw,2.6rem)] uppercase leading-none whitespace-nowrap">
                {amount.label}
              </p>
              <p className="text-fog-200 mt-1.5 text-xs">{amount.terms}</p>
            </div>
          </div>
        </div>

        <div className="relative">
          <div className="rounded-2xl bg-white p-2">
            <OfferQr
              value={`${await origin()}/offer/${offer.code}`}
              className="size-[min(38svh,62vw,19rem)]"
            />
          </div>
          <p className="text-fog-50 mt-2 font-mono text-base tracking-widest">
            {formatOfferCode(offer.code)}
          </p>
        </div>

        <div className="relative">
          <p className="text-fog-50 font-semibold">Show this at the counter</p>
          <p className="text-fog-200 mt-1 text-sm">
            {business.address.street}, {business.address.city}
          </p>
          <p className="text-fog-400 mt-1 text-xs">
            {business.ageRequirement}+ with ID. New friends only.
          </p>
        </div>
      </section>

      {(isOwner || staff) && (
        <nav className="flex justify-center gap-3 px-5 py-8">
          {isOwner && (
            <Link href="/bring-a-friend" className="btn btn-secondary h-11 px-5 text-sm">
              Back to my vouchers
            </Link>
          )}
          {staff && (
            <Link href={`/staff?code=${offer.code}`} className="btn btn-primary h-11 px-5 text-sm">
              Staff: add vouchers
            </Link>
          )}
        </nav>
      )}
    </div>
  );
}
