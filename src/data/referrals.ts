/**
 * Bring a Friend program rules. The two discounts match the printed poster
 * (assets/print/bring-a-friend-poster-letter.pdf) — change both together.
 */
export const referrals = {
  programName: "Bring a Friend",
  /** A voucher is good for ONE of these; the choice is made at the register. */
  discounts: {
    percent: {
      label: "20% off",
      terms: "Any purchase",
      /** The two lines on the ticket stub, as on the poster. */
      stub: ["Any purchase", "No minimum spend"],
    },
    amount: {
      label: "$20 off",
      terms: "Qualifying purchase of $50 or more",
      stub: ["$50 or more", "On a qualifying purchase"],
    },
  },
  /** How long a voucher lasts once it is issued. */
  voucherValidDays: 120,
} as const;
