"use client";

import { useCallback, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { motion } from "motion/react";

import DashboardHeader, { type DashboardHeaderUser } from "@/components/dashboard/dashboard-header";
import DashboardSidebar from "@/components/dashboard/dashboard-sidebar";
import { buttonVariants } from "@/components/ui/button";
import { useSession } from "@/lib/auth-client";
import {
  getDashboardNavigation,
  type DashboardRole,
} from "@/lib/dashboard/navigation";
import { fadeInVariants } from "@/lib/motion";

type SessionUser = DashboardHeaderUser & {
  id: string;
  role?: string;
};

function getSupportedRole(role: string | undefined): DashboardRole | null {
  if (role === "PATIENT" || role === "OPERATOR" || role === "ADMIN") return role;
  return null;
}

// Dashboard roots are documented in docs/product/user-roles.md. This check is
// only for showing the matching UI; server authorization remains authoritative.
function getRoleForDashboardPath(pathname: string): DashboardRole | null {
  const match = pathname.match(/^\/dashboard\/(patient|operator|admin)(?:\/|$)/);
  if (!match) return null;

  switch (match[1]) {
    case "patient":
      return "PATIENT";
    case "operator":
      return "OPERATOR";
    case "admin":
      return "ADMIN";
    default:
      return null;
  }
}

function DashboardMessage({
  title,
  message,
  showLoginLink = false,
}: {
  title: string;
  message: string;
  showLoginLink?: boolean;
}) {
  return (
    <motion.main
      variants={fadeInVariants}
      initial="hidden"
      animate="visible"
      className="grid min-h-[60vh] place-items-center bg-muted/30 px-4 py-10"
    >
      <section className="w-full max-w-lg rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8">
        <h1 className="text-xl font-semibold text-foreground">{title}</h1>
        <p className="mt-2 text-sm leading-6 text-muted-foreground">{message}</p>
        {showLoginLink ? (
          <Link href="/login" className={buttonVariants({ className: "mt-5" })}>
            Go to login
          </Link>
        ) : null}
      </section>
    </motion.main>
  );
}

export default function DashboardShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const { data: session, isPending } = useSession();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const user = (session?.user ?? null) as SessionUser | null;
  const role = getSupportedRole(user?.role);
  const hasNavigation = role ? getDashboardNavigation(role) !== null : false;
  const routeRole = getRoleForDashboardPath(pathname);
  const isWrongRoleRoute = routeRole !== null && routeRole !== role;

  const closeMobileMenu = useCallback(() => setMobileMenuOpen(false), []);
  const openMobileMenu = useCallback(() => setMobileMenuOpen(true), []);

  if (isPending) {
    return (
      <DashboardMessage
        title="Loading dashboard"
        message="Checking your signed-in account. Your dashboard will appear when the session is ready."
      />
    );
  }

  if (!user) {
    return (
      <DashboardMessage
        title="Sign in to continue"
        message="A signed-in CareSync account is needed to open the dashboard."
        showLoginLink
      />
    );
  }

  if (!role || !hasNavigation) {
    return (
      <DashboardMessage
        title="Dashboard access unavailable"
        message="This account has no supported dashboard role. No role-specific navigation or dashboard content is shown."
        showLoginLink
      />
    );
  }

  return (
    <div className="min-h-screen bg-muted/30">
      <DashboardSidebar
        role={role}
        mobileOpen={mobileMenuOpen}
        onCloseMobile={closeMobileMenu}
      />
      <div className="min-h-screen lg:pl-72">
        <DashboardHeader
          role={role}
          user={user}
          onOpenMobileMenu={openMobileMenu}
        />
        <main id="dashboard-main" className="mx-auto w-full max-w-7xl px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
          {isWrongRoleRoute ? (
            <section
              role="alert"
              className="mx-auto max-w-xl rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8"
            >
              <h2 className="text-xl font-semibold text-foreground">This page is for another role</h2>
              <p className="mt-2 text-sm leading-6 text-muted-foreground">
                Your signed-in account is {getDashboardNavigation(role)?.roleLabel}. This route belongs to{" "}
                {routeRole ? getDashboardNavigation(routeRole)?.roleLabel : "another dashboard role"}. The requested page was not shown.
              </p>
            </section>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  );
}
