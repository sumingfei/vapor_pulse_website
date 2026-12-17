"use client";

import { useActionState } from "react";

import { signIn } from "@/app/actions/vouchers";

import { Field, FormError, inputClass } from "./ui";

export function SignInForm() {
  const [state, action, pending] = useActionState(signIn, { phone: "" });

  return (
    <form action={action} className="space-y-5">
      <h2 className="text-2xl font-semibold">Sign in with your phone</h2>
      <Field label="Phone number">
        <input
          name="phone"
          type="tel"
          autoComplete="tel-national"
          placeholder="(469) 555-0123"
          defaultValue={state.phone}
          required
          className={inputClass}
        />
      </Field>
      <FormError>{state.error}</FormError>
      <button disabled={pending} className="btn btn-primary h-12 w-full text-base disabled:opacity-60">
        {pending ? "Signing in…" : "Sign in"}
      </button>
    </form>
  );
}
