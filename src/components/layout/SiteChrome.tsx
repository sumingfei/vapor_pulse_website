"use client";

import { usePathname } from "next/navigation";

/**
 * Wraps the header, footer and mobile bar so they stay off the two full-screen
 * pages: a friend's offer (it gets screenshotted) and the staff counter tool.
 */
export function SiteChrome({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  if (pathname.startsWith("/offer/") || pathname === "/staff") return null;
  return children;
}
