"use client";

import { useActionState } from "react";

import { staffSignIn, type StaffSignInState } from "@/app/actions/staff";

import { Field, FormError, inputClass } from "./ui";

const INITIAL: StaffSignInState = { phone: "" };

export function StaffSignIn() {
  const [state, action, pending] = useActionState(staffSignIn, INITIAL);
  return (
    <form action={action} className="space-y-5">
      <h1 className="text-2xl font-semibold">Staff sign-in</h1>
      <Field label="Your phone number">
        <input
          name="phone"
          type="tel"
          autoComplete="username"
          placeholder="(469) 555-0123"
          defaultValue={state.phone}
          required
          className={inputClass}
        />
      </Field>
      <Field label="Passcode">
        <input name="passcode" type="password" inputMode="numeric" autoComplete="current-password" required className={inputClass} />
      </Field>
      <FormError>{state.error}</FormError>
      <button disabled={pending} className="btn btn-primary h-12 w-full text-base disabled:opacity-60">
        Sign in
      </button>
    </form>
  );
}
