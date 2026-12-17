import Link from "next/link";
import { QrCode } from "lucide-react";

import { signOut } from "@/app/actions/vouchers";
import { MakeOfferForm, ShareButton } from "@/components/vouchers/CustomerForms";
import { OfferTickets } from "@/components/vouchers/OfferTickets";
import { SignInForm } from "@/components/vouchers/SignInForm";
import { VoucherCard } from "@/components/vouchers/VoucherCard";
import { Breadcrumbs } from "@/components/ui/Breadcrumbs";
import { PageHeader } from "@/components/ui/PageHeader";
import { business } from "@/data/business";
import { referrals } from "@/data/referrals";
import { pageMetadata } from "@/lib/seo";
import { cn } from "@/lib/utils";
import { getDb } from "@/lib/vouchers/db";
import { formatPhone } from "@/lib/vouchers/phone";
import { getCustomer, listVouchers } from "@/lib/vouchers/service";
import { getSession } from "@/lib/vouchers/session";

export const metadata = pageMetadata({
  title: "Bring a Friend Vouchers",
  description:
    "Sign in with your phone to see the vouchers you have earned at Vapor Pulse in Irving, and generate an offer to send to a friend.",
  path: "/bring-a-friend",
  index: false,
});

const crumbs = [
  { name: "Home", path: "/" },
  { name: "Bring a Friend", path: "/bring-a-friend" },
];

export default async function VouchersPage() {
  const phone = await getSession("customer");
  if (!phone) return <SignedOut />;

  const db = await getDb();
  const [customer, vouchers] = await Promise.all([
    getCustomer(db, phone),
    listVouchers(db, phone),
  ]);
  const ready = vouchers.filter((v) => v.status === "active").length;

  return (
    <>
      <PageHeader
        eyebrow={referrals.programName}
        title={customer?.name ? `Hi, ${customer.name}` : "Welcome"}
        description={
          ready > 0
            ? `You have ${ready} ${ready === 1 ? "voucher" : "vouchers"} ready to use. Give your phone number at the counter.`
            : "Send a friend an offer. When they redeem it in store, you both get a voucher."
        }
        breadcrumbs={crumbs}
      >
        <form action={signOut} className="text-fog-400 flex items-center gap-3 text-sm">
          {formatPhone(phone)}
          <button className="text-pulse-cyan underline underline-offset-4">Sign out</button>
        </form>
      </PageHeader>

      <section className="container-vp grid items-start gap-10 pb-20 lg:grid-cols-2">
        <div className="panel panel-lit p-6">
          <h2 className="text-2xl font-semibold">{customer?.code ? "My offer" : "Generate my offer"}</h2>
          <p className="text-fog-400 mt-2 mb-5 text-sm leading-relaxed">
            {customer?.code
              ? "This QR code is yours for good. Screenshot it once and send it to as many new friends as you like."
              : "Get a page with your own permanent QR code, tied to your phone number. Screenshot it and send it to your friends."}
          </p>
          {customer?.code ? (
            <div className="flex flex-wrap gap-3">
              <Link href={`/offer/${customer.code}`} className="btn btn-primary h-12 flex-1 px-5 text-base">
                <QrCode className="size-5" aria-hidden />
                Open my offer
              </Link>
              <ShareButton path={`/offer/${customer.code}`} />
            </div>
          ) : (
            <MakeOfferForm name={customer?.name ?? null} />
          )}
        </div>

        <div>
          <h2 className="text-2xl font-semibold">Your vouchers</h2>
          {vouchers.length === 0 ? (
            <p className="text-fog-400 mt-3 text-sm leading-relaxed">
              None yet. One shows up here as soon as a friend uses your offer in store.
            </p>
          ) : (
            <ul className="mt-4 space-y-4">
              {vouchers.map((voucher) => (
                <VoucherCard key={voucher.id} voucher={voucher} />
              ))}
            </ul>
          )}
        </div>
      </section>
    </>
  );
}

/** Signed out: the printed Bring a Friend poster as a hero, beside the sign-in. */
function SignedOut() {
  const themed =
    "bg-[linear-gradient(95deg,#9AE8FF_0%,#62D2F9_35%,#E037F6_100%)] bg-clip-text text-transparent";
  return (
    <section className="relative overflow-hidden">
      <div aria-hidden className="pointer-events-none absolute inset-0 [mask-image:linear-gradient(#000_70%,transparent)]">
        <div className="bg-pulse-cyan/20 absolute -top-40 -left-40 h-96 w-[34rem] rounded-full blur-[100px]" />
        <div className="bg-pulse-magenta/20 absolute top-1/2 -right-48 h-96 w-[30rem] rounded-full blur-[100px]" />
      </div>

      <div className="container-vp relative pt-10 pb-20">
        <Breadcrumbs items={crumbs} className="mb-8" />
        <div className="grid items-center gap-12 lg:grid-cols-[1.3fr_1fr] lg:gap-16">
          <div className="mx-auto w-full max-w-2xl text-center">
            <p className="text-pulse-cyan-bright text-xs font-bold uppercase tracking-[0.4em]">Share the pulse</p>
            <h1 className="font-display mt-3 whitespace-nowrap text-[clamp(2.75rem,14.5vw,6rem)] uppercase leading-none lg:text-[clamp(4.5rem,7.4vw,6rem)]">
              <span className="[text-shadow:0_0_20px_rgba(98,210,249,.5),0_0_48px_rgba(224,55,246,.35)]">Bring a</span>{" "}
              <span className={cn(themed, "drop-shadow-[0_0_12px_rgba(128,91,241,.7)]")}>Friend</span>
            </h1>
            <p className="text-fog-200 mt-5 leading-relaxed">
              <strong className="block text-lg font-extrabold text-white sm:text-xl">
                You <span className={themed}>BOTH</span> get a discount voucher.
              </strong>
              One for you, one for your friend.
            </p>
            <OfferTickets className="mt-6" />
          </div>

          <div className="mx-auto w-full max-w-md">
            <div className="panel panel-lit p-6 sm:p-8">
              <SignInForm />
            </div>
            <p className="text-fog-400 mt-5 text-xs leading-relaxed">
              Sign in to send your friend an offer. You each get a voucher when they redeem it in store. You
              must both be {business.ageRequirement}+, and your friend must be new to {referrals.programName}.
            </p>
          </div>
        </div>
      </div>
    </section>
  );
}
