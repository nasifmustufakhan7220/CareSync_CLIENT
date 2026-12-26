import type { ReactNode } from "react";

import DashboardShell from "@/components/dashboard/dashboard-shell";

// One shared layout wraps every role's dashboard page below /dashboard.
export default function DashboardLayout({ children }: { children: ReactNode }) {
  return <DashboardShell>{children}</DashboardShell>;
}
