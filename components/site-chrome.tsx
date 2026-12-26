"use client";

import { usePathname } from "next/navigation";

import Footer from "@/components/footer";
import Navbar from "@/components/navbar";

type SiteChromeProps = {
  placement?: "top" | "bottom";
};

// Render the public Navbar before page content and the Footer after it.
// Dashboard routes use their own sidebar/header, so both public pieces are hidden there.
export default function SiteChrome({ placement = "top" }: SiteChromeProps) {
  const pathname = usePathname();
  const isDashboardRoute = pathname === "/dashboard" || pathname.startsWith("/dashboard/");

  if (isDashboardRoute) return null;

  return placement === "top" ? <Navbar /> : <Footer />;
}
