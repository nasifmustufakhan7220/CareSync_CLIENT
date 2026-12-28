"use client";

import { useEffect, useRef } from "react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { HeartPulse, LogOut, X } from "lucide-react";
import { toast } from "sonner";

import { clearBearerToken } from "@/lib/api/auth-token";
import { signOut } from "@/lib/auth-client";
import {
  getDashboardNavigation,
  type DashboardNavigationItem,
  type DashboardRole,
} from "@/lib/dashboard/navigation";
import {
  MOTION_INTERACTION_HOVER,
  MOTION_INTERACTION_TAP,
  overlayVariants,
  reducedOverlayVariants,
} from "@/lib/motion";
import { cn } from "@/lib/utils";

type DashboardSidebarProps = {
  role: DashboardRole;
  mobileOpen: boolean;
  onCloseMobile: () => void;
};

function isActivePath(pathname: string, href: string): boolean {
  return pathname === href || pathname.startsWith(`${href}/`);
}

function NavigationLinks({
  items,
  pathname,
  onNavigate,
}: {
  items: DashboardNavigationItem[];
  pathname: string;
  onNavigate?: () => void;
}) {
  // Only ONE item may be active. "/dashboard/operator/my-patients" also starts with
  // "/dashboard/operator", so we pick the most specific (longest) matching href.
  const activeHref = items
    .map((item) => item.href)
    .filter((href): href is string => href !== null && isActivePath(pathname, href))
    .sort((a, b) => b.length - a.length)[0];

  return (
    <nav aria-label="Dashboard navigation" className="space-y-1.5">
      {items.map((item) => {
        const Icon = item.icon;
        const active = item.href !== null && item.href === activeHref;
        const className = cn(
          "flex min-h-11 items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium transition-colors duration-200 motion-reduce:transition-none",
          active
            ? "bg-primary text-primary-foreground shadow-sm"
            : item.href
              ? "text-foreground hover:bg-muted"
              : "cursor-not-allowed text-muted-foreground/70",
        );

        if (!item.href) {
          return (
            <div
              key={item.label}
              aria-disabled="true"
              title="This page is not available yet"
              className={className}
            >
              <Icon className="size-4 shrink-0" aria-hidden="true" />
              <span className="min-w-0 flex-1">{item.label}</span>
              <span className="text-[10px] font-normal">Unavailable</span>
            </div>
          );
        }

        return (
          <motion.div
            key={item.label}
            whileHover={MOTION_INTERACTION_HOVER}
            whileTap={MOTION_INTERACTION_TAP}
          >
            <Link
              href={item.href}
              onClick={onNavigate}
              aria-current={active ? "page" : undefined}
              className={className}
            >
              <Icon className="size-4 shrink-0" aria-hidden="true" />
              <span className="min-w-0 flex-1">{item.label}</span>
            </Link>
          </motion.div>
        );
      })}
    </nav>
  );
}

export default function DashboardSidebar({
  role,
  mobileOpen,
  onCloseMobile,
}: DashboardSidebarProps) {
  const pathname = usePathname();
  const router = useRouter();
  const shouldReduceMotion = useReducedMotion();
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const navigation = getDashboardNavigation(role);
  const items = navigation?.items ?? [];
  const sidebarVariants = shouldReduceMotion ? reducedOverlayVariants : overlayVariants;

  // Focus the close button when the mobile drawer opens and let Escape close it.
  useEffect(() => {
    if (!mobileOpen) return;

    closeButtonRef.current?.focus();
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") onCloseMobile();
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [mobileOpen, onCloseMobile]);

  async function handleLogout() {
    onCloseMobile();
    try {
      const { error } = await signOut();
      if (error) {
        toast.error(error.message ?? "Could not log out right now. Please try again.");
      } else {
        toast.success("Logged out successfully. See you again soon!");
      }
    } catch {
      toast.error("Could not log out right now. Please try again.");
    } finally {
      clearBearerToken();
      router.push("/");
      router.refresh();
    }
  }

  function renderSidebarContents(mobile = false) {
    return (
      <div className="flex h-full min-h-0 flex-col">
        <div className="flex h-16 items-center justify-between border-b border-border px-5">
          <Link
            href="/"
            onClick={mobile ? onCloseMobile : undefined}
            className="inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="CareSync home"
          >
            <span className="inline-flex size-9 items-center justify-center rounded-xl bg-primary text-primary-foreground">
              <HeartPulse className="size-5" aria-hidden="true" />
            </span>
            <span className="text-lg font-semibold tracking-tight text-foreground">
              Care<span className="text-primary">Sync</span>
            </span>
          </Link>

          {mobile ? (
            <button
              ref={closeButtonRef}
              type="button"
              onClick={onCloseMobile}
              aria-label="Close dashboard navigation"
              className="inline-flex size-9 items-center justify-center rounded-lg text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <X className="size-5" aria-hidden="true" />
            </button>
          ) : null}
        </div>

        <div className="border-b border-border px-5 py-4">
          <p className="text-xs font-medium tracking-wide text-muted-foreground uppercase">
            {navigation?.roleLabel ?? "Dashboard"} workspace
          </p>
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto px-3 py-5">
          <NavigationLinks
            items={items}
            pathname={pathname}
            onNavigate={mobile ? onCloseMobile : undefined}
          />
        </div>

        <div className="border-t border-border p-3">
          <motion.button
            type="button"
            onClick={() => void handleLogout()}
            whileHover={MOTION_INTERACTION_HOVER}
            whileTap={MOTION_INTERACTION_TAP}
            className="flex min-h-11 w-full items-center gap-3 rounded-xl px-3 py-2.5 text-sm font-medium text-muted-foreground transition-colors duration-200 motion-reduce:transition-none hover:bg-destructive/10 hover:text-destructive focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
          >
            <LogOut className="size-4" aria-hidden="true" />
            Log out
          </motion.button>
        </div>
      </div>
    );
  }

  return (
    <>
      <aside className="fixed inset-y-0 left-0 z-30 hidden w-72 border-r border-border bg-card lg:block">
        {renderSidebarContents()}
      </aside>

      <AnimatePresence initial={false}>
        {mobileOpen ? (
          <motion.div
            key="mobile-dashboard-sidebar"
            className="fixed inset-0 z-50 lg:hidden"
            initial="hidden"
            animate="visible"
            exit="exit"
            variants={sidebarVariants}
          >
            <button
              type="button"
              aria-label="Close dashboard navigation"
              onClick={onCloseMobile}
              className="absolute inset-0 size-full cursor-default bg-black/40"
            />
            <aside
              role="dialog"
              aria-modal="true"
              aria-label="Dashboard navigation"
              className="relative z-10 h-full w-[min(20rem,calc(100vw-3rem))] border-r border-border bg-card shadow-xl"
            >
              {renderSidebarContents(true)}
            </aside>
          </motion.div>
        ) : null}
      </AnimatePresence>
    </>
  );
}
