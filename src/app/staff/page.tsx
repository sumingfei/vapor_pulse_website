import type { Metadata } from "next";

import { lookUpOffer, staffSignOut } from "@/app/actions/staff";
import { Logo } from "@/components/brand/Logo";
import { StaffConsole } from "@/components/vouchers/StaffConsole";
import { StaffSignIn } from "@/components/vouchers/StaffSignIn";
import { getStaff } from "@/lib/vouchers/staff";

export const metadata: Metadata = {
  title: "Staff",
  robots: { index: false, follow: false },
};

export default async function StaffPage({
  searchParams,
}: {
  searchParams: Promise<{ code?: string | string[] }>;
}) {
  const staff = await getStaff();
  const { code } = await searchParams;

  return (
    <div className="mx-auto w-full max-w-md px-5 py-6">
      <header className="mb-8 flex items-center justify-between gap-4">
        <Logo variant="wordmark" className="h-10 w-auto" priority />
        {staff && (
          <form action={staffSignOut} className="text-fog-400 flex items-center gap-3 text-sm">
            {staff.name}
            <button className="text-pulse-cyan underline underline-offset-4">Sign out</button>
          </form>
        )}
      </header>
      {staff ? (
        <>
          <h1 className="sr-only">Bring a Friend counter</h1>
          <StaffConsole initialOffer={typeof code === "string" ? await lookUpOffer(code) : null} />
        </>
      ) : (
        <StaffSignIn />
      )}
    </div>
  );
}
