export type NavLink = {
  href: string;
  label: string;
};

/** Primary navigation, shared by the header, mobile drawer and footer. */
export const mainNav: NavLink[] = [
  { href: "/", label: "Home" },
  { href: "/products", label: "Products" },
  { href: "/rewards", label: "Rewards" },
  { href: "/about", label: "About" },
  { href: "/careers", label: "Careers" },
  { href: "/contact", label: "Contact" },
];

export const footerNav: NavLink[] = [
  { href: "/products", label: "Products" },
  { href: "/rewards", label: "Rewards" },
  { href: "/bring-a-friend", label: "Bring a Friend" },
  { href: "/about", label: "About" },
  { href: "/faq", label: "FAQ" },
  { href: "/suggest", label: "Suggestion Box" },
  { href: "/careers", label: "Careers" },
  { href: "/contact", label: "Contact" },
];

export const legalNav: NavLink[] = [
  { href: "/age-policy", label: "Age Policy" },
  { href: "/privacy", label: "Privacy" },
  { href: "/terms", label: "Terms" },
];
