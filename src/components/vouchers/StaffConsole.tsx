"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, ScanLine } from "lucide-react";

import {
  addVouchers,
  applyVoucher,
  findCustomer,
  lookUpOffer,
  type CustomerView,
  type OfferView,
  type Result,
} from "@/app/actions/staff";
import { referrals, type DiscountKind } from "@/data/referrals";
import type { Voucher } from "@/lib/vouchers/service";

import { QrScanner } from "./QrScanner";
import { VoucherCard } from "./VoucherCard";
import { Field, FormError, inputClass } from "./ui";

type Screen =
  | { at: "home" }
  | { at: "scan" }
  | { at: "offer"; offer: OfferView }
  | { at: "customer"; customer: CustomerView; notice?: string };

/** The counter tool: scan an offer, add both vouchers, use a voucher. */
export function StaffConsole({ initialOffer }: { initialOffer: Result<OfferView> | null }) {
  const [screen, setScreen] = useState<Screen>(
    initialOffer?.ok ? { at: "offer", offer: initialOffer.data } : { at: "home" },
  );
  const [error, setError] = useState(initialOffer && !initialOffer.ok ? initialOffer.error : "");
  const [pending, startTransition] = useTransition();

  function go(next: Screen) {
    setError("");
    setScreen(next);
  }

  /** Runs a server action; shows its error, or moves to the next screen. */
  function run<T>(action: () => Promise<Result<T>>, next: (data: T) => Screen, onFail?: Screen) {
    startTransition(async () => {
      let result: Result<T>;
      try {
        result = await action();
      } catch {
        result = { ok: false, error: "Could not reach the server. Check the connection and try again." };
      }
      if (result.ok) {
        go(next(result.data));
      } else {
        if (onFail) setScreen(onFail);
        setError(result.error);
      }
    });
  }

  const openOffer = (text: string) =>
    run(() => lookUpOffer(text), (offer) => ({ at: "offer", offer }), { at: "home" });

  return (
    <div className="space-y-6" aria-busy={pending}>
      <FormError>{error}</FormError>

      {screen.at === "home" && (
        <>
          <button type="button" onClick={() => go({ at: "scan" })} className="btn btn-primary h-16 w-full text-lg">
            <ScanLine className="size-6" aria-hidden />
            Scan an offer
          </button>
          <form
            className="panel space-y-4 p-5"
            action={(data) => openOffer(String(data.get("code")))}
          >
            <Field label="Or type the offer code">
              <input name="code" autoCapitalize="characters" autoComplete="off" required className={`${inputClass} font-mono tracking-widest uppercase`} />
            </Field>
            <button disabled={pending} className="btn btn-secondary h-12 w-full text-base">
              Look up offer
            </button>
          </form>
          <form
            className="panel space-y-4 p-5"
            action={(data) =>
              run(() => findCustomer(String(data.get("phone"))), (customer) => ({ at: "customer", customer }))
            }
          >
            <Field label="Use a voucher" hint="(customer's phone number)">
              <input name="phone" type="tel" autoComplete="off" required className={inputClass} />
            </Field>
            <button disabled={pending} className="btn btn-secondary h-12 w-full text-base">
              Find vouchers
            </button>
          </form>
        </>
      )}

      {screen.at === "scan" && (
        <>
          <QrScanner onScan={openOffer} />
          <p className="text-fog-400 text-center text-sm">Point the camera at the friend&rsquo;s QR code.</p>
        </>
      )}

      {screen.at === "offer" && (
        <ClaimForm
          offer={screen.offer}
          pending={pending}
          onSubmit={(friend) =>
            run(
              () => addVouchers({ code: screen.offer.code, ...friend }),
              (customer) => ({
                at: "customer",
                customer,
                notice: `Both vouchers added: one for ${screen.offer.from}, one for ${friend.name}.`,
              }),
            )
          }
        />
      )}

      {screen.at === "customer" && (
        <>
          {screen.notice && (
            <p role="status" className="flex items-start gap-2 text-sm text-emerald-300">
              <CheckCircle2 className="size-5 shrink-0" aria-hidden />
              {screen.notice}
            </p>
          )}
          <div>
            <h2 className="text-2xl font-semibold">{screen.customer.name ?? "Customer"}</h2>
            <p className="text-fog-400 text-sm">{screen.customer.displayPhone}</p>
          </div>
          {screen.customer.vouchers.length === 0 && <p className="text-fog-400 text-sm">No vouchers yet.</p>}
          <ul className="space-y-4">
            {screen.customer.vouchers.map((voucher) => (
              <VoucherCard key={voucher.id} voucher={voucher}>
                {voucher.status === "active" && (
                  <UseVoucher
                    voucher={voucher}
                    pending={pending}
                    onUse={(as) =>
                      run(
                        () => applyVoucher({ id: voucher.id, as, phone: screen.customer.phone }),
                        (customer) => ({
                          at: "customer",
                          customer,
                          notice: `Voucher used. Take ${referrals.discounts[as].label} this purchase.`,
                        }),
                      )
                    }
                  />
                )}
              </VoucherCard>
            ))}
          </ul>
        </>
      )}

      {screen.at !== "home" && (
        <button type="button" onClick={() => go({ at: "home" })} className="btn btn-ghost h-12 w-full text-sm">
          Back to start
        </button>
      )}
    </div>
  );
}

function ClaimForm({
  offer,
  pending,
  onSubmit,
}: {
  offer: OfferView;
  pending: boolean;
  onSubmit: (friend: { name: string; phone: string; checked: boolean }) => void;
}) {
  // Controlled, so a rejected phone number does not wipe what was typed.
  const [name, setName] = useState("");
  const [phone, setPhone] = useState("");
  const [checked, setChecked] = useState(false);

  return (
    <form
      className="panel panel-lit space-y-5 p-5"
      onSubmit={(event) => {
        event.preventDefault();
        onSubmit({ name: name.trim(), phone, checked });
      }}
    >
      <div>
        <h2 className="text-2xl font-semibold">Valid offer</h2>
        <p className="text-fog-400 mt-1 text-sm">
          From {offer.from} ({offer.fromPhone})
        </p>
      </div>
      <Field label="Friend's first name">
        <input value={name} onChange={(e) => setName(e.target.value)} maxLength={24} autoComplete="off" required className={inputClass} />
      </Field>
      <Field label="Friend's phone number">
        <input value={phone} onChange={(e) => setPhone(e.target.value)} type="tel" autoComplete="off" required className={inputClass} />
      </Field>
      <label className="text-fog-200 flex items-start gap-3 text-sm">
        <input
          type="checkbox"
          checked={checked}
          onChange={(e) => setChecked(e.target.checked)}
          required
          className="accent-pulse-cyan mt-0.5 size-5 shrink-0"
        />
        I checked their ID. They are 21 or older and new to the shop.
      </label>
      <button disabled={pending} className="btn btn-primary h-12 w-full text-base disabled:opacity-60">
        {pending ? "Adding…" : "Add both vouchers"}
      </button>
    </form>
  );
}

/** Two taps on purpose: using a voucher cannot be undone. */
function UseVoucher({
  voucher,
  pending,
  onUse,
}: {
  voucher: Voucher;
  pending: boolean;
  onUse: (as: DiscountKind) => void;
}) {
  const [choice, setChoice] = useState<DiscountKind>();
  const kinds = Object.keys(referrals.discounts) as DiscountKind[];

  if (choice) {
    const { label, terms } = referrals.discounts[choice];
    return (
      <div className="mt-4 space-y-3">
        <p className="text-fog-50 text-sm">
          Use {label} now? {terms}. This cannot be undone.
        </p>
        <div className="grid grid-cols-2 gap-3">
          <button type="button" onClick={() => setChoice(undefined)} className="btn btn-secondary h-12 text-sm">
            Cancel
          </button>
          <button type="button" disabled={pending} onClick={() => onUse(choice)} className="btn btn-primary h-12 text-sm disabled:opacity-60">
            Use {label}
          </button>
        </div>
      </div>
    );
  }
  return (
    <div className="mt-4 grid grid-cols-2 gap-3">
      {kinds.map((kind) => (
        <button key={`${voucher.id}-${kind}`} type="button" onClick={() => setChoice(kind)} className="btn btn-secondary h-12 text-sm">
          Use {referrals.discounts[kind].label}
        </button>
      ))}
    </div>
  );
}
