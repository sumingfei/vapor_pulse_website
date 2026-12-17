"use client";

import { useActionState, useState } from "react";
import { QrCode, Share2 } from "lucide-react";

import { makeOffer, type FormState } from "@/app/actions/vouchers";

import { Field, FormError, inputClass } from "./ui";

const INITIAL: FormState = {};

export function MakeOfferForm({ name }: { name: string | null }) {
  const [state, action, pending] = useActionState(makeOffer, INITIAL);
  return (
    <form action={action} className="space-y-4">
      <Field label="Your first name" hint="(your friends see it on the offer)">
        <input
          name="name"
          autoComplete="given-name"
          maxLength={24}
          defaultValue={name ?? ""}
          required
          className={inputClass}
        />
      </Field>
      <FormError>{state.error}</FormError>
      <button disabled={pending} className="btn btn-primary h-12 w-full text-base disabled:opacity-60">
        <QrCode className="size-5" aria-hidden />
        {pending ? "Generating…" : "Generate my offer"}
      </button>
    </form>
  );
}

/** Opens the phone's share sheet; copies the link where there is none. */
export function ShareButton({ path }: { path: string }) {
  const [copied, setCopied] = useState(false);

  async function share() {
    const url = new URL(path, window.location.origin).href;
    try {
      if (navigator.share) {
        await navigator.share({ title: "Bring a Friend at Vapor Pulse", url });
      } else {
        await navigator.clipboard.writeText(url);
        setCopied(true);
      }
    } catch {
      // The share sheet was closed, or the browser blocked the copy.
    }
  }

  return (
    <button type="button" onClick={share} className="btn btn-secondary h-12 px-5 text-base">
      <Share2 className="size-4" aria-hidden />
      {copied ? "Link copied" : "Send link"}
    </button>
  );
}
