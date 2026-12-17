import { referrals } from "@/data/referrals";
import { cn } from "@/lib/utils";

/**
 * The two discounts as neon tickets, drawn like the printed Bring a Friend
 * poster. Type is sized in cqw so a ticket keeps its proportions at any width.
 */
export function OfferTickets({ className }: { className?: string }) {
  const { percent, amount } = referrals.discounts;
  return (
    <div className={className}>
      <Ticket {...percent} tone="cyan" />
      <p className="font-display my-3 flex text-white items-center gap-4 text-2xl uppercase leading-none">
        <span aria-hidden className="bg-fog-400/30 h-px flex-1" />
        or
        <span aria-hidden className="bg-fog-400/30 h-px flex-1" />
      </p>
      <Ticket {...amount} tone="magenta" />
    </div>
  );
}

function Ticket({
  label,
  stub: [heading, detail],
  tone,
}: {
  label: string;
  stub: readonly [string, string];
  tone: "cyan" | "magenta";
}) {
  return (
    <div
      className={cn(
        "@container relative aspect-[180/54]",
        tone === "cyan" ? "text-pulse-cyan" : "text-pulse-magenta",
      )}
    >
      <svg
        aria-hidden
        viewBox="0 0 180 54"
        className="absolute inset-0 h-full w-full overflow-visible drop-shadow-[0_0_8px_currentColor]"
      >
        <path
          d="M5 .5H116a4 4 0 0 0 8 0H175a4.5 4.5 0 0 1 4.5 4.5V49a4.5 4.5 0 0 1-4.5 4.5H124a4 4 0 0 0-8 0H5a4.5 4.5 0 0 1-4.5-4.5V5A4.5 4.5 0 0 1 5 .5Z"
          className="fill-ink-950/75 stroke-current"
          strokeWidth=".7"
        />
        <path d="M120 7V47" className="stroke-current opacity-70" strokeWidth=".6" strokeDasharray="1.8 1.8" />
      </svg>
      <div className="relative flex h-full items-center text-center">
        <p className="font-display w-2/3 whitespace-nowrap text-[16cqw] uppercase leading-none">
          <span className="text-white [text-shadow:0_0_0.12em_var(--ticket-glow),0_0_0.35em_var(--ticket-glow)]"
            style={{ "--ticket-glow": tone === "cyan" ? "rgba(98,210,249,.7)" : "rgba(224,55,246,.7)" } as React.CSSProperties}
          >
            {label}
          </span>
        </p>
        <p className="text-fog-200 w-1/3 px-[2cqw] text-[max(0.6875rem,2.1cqw)] font-semibold leading-tight">
          <span className="font-display mb-1 block whitespace-nowrap text-[4.7cqw] font-normal uppercase text-white">
            {heading}
          </span>
          {detail}
        </p>
      </div>
    </div>
  );
}
