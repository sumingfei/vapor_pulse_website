import { referrals } from "@/data/referrals";
import type { Voucher } from "@/lib/vouchers/service";
import { cn } from "@/lib/utils";

import { formatDate } from "./ui";

/** One voucher, as both the customer and the staff see it. */
export function VoucherCard({ voucher, children }: { voucher: Voucher; children?: React.ReactNode }) {
  const { percent, amount } = referrals.discounts;
  const active = voucher.status === "active";
  return (
    <li className={cn("panel p-5", active ? "panel-lit border-pulse-cyan/40" : "opacity-60")}>
      <p className="text-fog-400 text-xs">
        {voucher.role === "referrer" ? "For bringing a friend" : "Welcome voucher"}
      </p>
      {voucher.redeemedAs ? (
        <p className="font-display text-fog-200 mt-1 text-2xl uppercase">
          {referrals.discounts[voucher.redeemedAs].label}
        </p>
      ) : (
        <div className="mt-2 grid grid-cols-[1fr_auto_1fr] items-start gap-3">
          <div>
            <p className="font-display text-neon-cyan text-3xl uppercase leading-none">{percent.label}</p>
            <p className="text-fog-400 mt-1.5 text-xs">{percent.terms}</p>
          </div>
          <span className="text-fog-500 pt-2 text-xs font-semibold uppercase">or</span>
          <div>
            <p className="font-display text-neon-magenta text-3xl uppercase leading-none">{amount.label}</p>
            <p className="text-fog-400 mt-1.5 text-xs">{amount.terms}</p>
          </div>
        </div>
      )}
      <p className={cn("mt-4 text-sm", active ? "text-fog-200" : "text-fog-400")}>
        {voucher.redeemedAt
          ? `Used ${formatDate(voucher.redeemedAt)}`
          : `${active ? "Use by" : "Expired"} ${formatDate(voucher.expiresAt)}`}
      </p>
      {children}
    </li>
  );
}
