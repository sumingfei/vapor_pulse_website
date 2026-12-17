import { business } from "@/data/business";
import { cn } from "@/lib/utils";

export const inputClass =
  "bg-ink-950/60 text-fog-50 placeholder:text-fog-500 border-fog-400/20 focus:border-pulse-cyan/60 h-12 w-full rounded-xl border px-4 text-base transition-colors focus:outline-none";

export function Field({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <label className="block">
      <span className="text-fog-200 mb-1.5 block text-sm font-medium">
        {label}
        {hint && <span className="text-fog-500 font-normal"> {hint}</span>}
      </span>
      {children}
    </label>
  );
}

export function FormError({ children }: { children?: React.ReactNode }) {
  return (
    <p role="alert" className={cn("text-sm text-amber-300", !children && "hidden")}>
      {children}
    </p>
  );
}

/** Dates are always shown in the store's timezone. */
export function formatDate(unixSeconds: number): string {
  return new Intl.DateTimeFormat("en-US", {
    month: "short",
    day: "numeric",
    year: "numeric",
    timeZone: business.timezone,
  }).format(unixSeconds * 1000);
}
