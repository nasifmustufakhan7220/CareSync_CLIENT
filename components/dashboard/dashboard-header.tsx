"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import {
  BookOpen,
  Building2,
  ChevronDown,
  HeartPulse,
  Home,
  Menu,
  Search,
  Settings,
  UserRound,
} from "lucide-react";

import {
  getDashboardNavigation,
  type DashboardRole,
} from "@/lib/dashboard/navigation";
import { MOTION_INTERACTION_HOVER, MOTION_INTERACTION_TAP, overlayVariants, reducedOverlayVariants } from "@/lib/motion";
import { cn } from "@/lib/utils";

export interface DashboardHeaderUser {
  name?: string | null;
  email?: string | null;
  image?: string | null;
  imageUrl?: string | null;
}

type DashboardHeaderProps = {
  role: DashboardRole;
  user: DashboardHeaderUser;
  onOpenMobileMenu: () => void;
};

const PUBLIC_QUICK_LINKS = [
  { label: "Home", href: "/", icon: Home },
  { label: "Find Specialists", href: "/find-specialists", icon: Search },
  { label: "Clinics & Departments", href: "/clinics-departments", icon: Building2 },
  { label: "How It Works", href: "/how-it-works", icon: BookOpen },
  { label: "AI Health Assistant", href: "/ai-health-assistant", icon: HeartPulse },
] as const;

function getInitials(user: DashboardHeaderUser): string {
  const source = user.name?.trim() || user.email?.trim() || "CareSync User";
  const words = source.split(/\s+/).filter(Boolean);
  return words
    .slice(0, 2)
    .map((word) => word.charAt(0).toUpperCase())
    .join("");
}

function getPageTitle(pathname: string, role: DashboardRole): string {
  const navigation = getDashboardNavigation(role);
  // Pick the most specific (longest) matching href, same rule as the sidebar,
  // so "/dashboard/operator/my-patients" is not titled "Manage Schedule & Slots".
  const activeItem = navigation?.items
    .filter((item) => item.href && (pathname === item.href || pathname.startsWith(`${item.href}/`)))
    .sort((a, b) => (b.href?.length ?? 0) - (a.href?.length ?? 0))[0];
  if (activeItem) return activeItem.label;

  // This route exists today but is intentionally not a sidebar destination.
  if (pathname === "/dashboard/patient/cancel-appointment") return "Cancel Appointment";
  return "Dashboard";
}

function DashboardAvatar({ user }: { user: DashboardHeaderUser }) {
  const [imageFailed, setImageFailed] = useState(false);
  const imageSource = user.image || user.imageUrl;

  if (imageSource && !imageFailed) {
    return (
      <Image
        src={imageSource}
        alt=""
        width={40}
        height={40}
        unoptimized
        referrerPolicy="no-referrer"
        onError={() => setImageFailed(true)}
        className="size-10 rounded-full border border-border object-cover"
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className="inline-flex size-10 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary"
    >
      {getInitials(user)}
    </span>
  );
}

export default function DashboardHeader({
  role,
  user,
  onOpenMobileMenu,
}: DashboardHeaderProps) {
  const pathname = usePathname();
  const shouldReduceMotion = useReducedMotion();
  const [profileOpen, setProfileOpen] = useState(false);
  const profileRef = useRef<HTMLDivElement>(null);
  const profileButtonRef = useRef<HTMLButtonElement>(null);
  const navigation = getDashboardNavigation(role);
  const pageTitle = getPageTitle(pathname, role);
  const roleLabel = navigation?.roleLabel ?? "Account";
  const menuVariants = shouldReduceMotion ? reducedOverlayVariants : overlayVariants;

  // Close the dropdown on outside click or Escape, returning focus to its trigger.
  useEffect(() => {
    if (!profileOpen) return;

    const handlePointerDown = (event: MouseEvent) => {
      if (!profileRef.current?.contains(event.target as Node)) {
        setProfileOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setProfileOpen(false);
        profileButtonRef.current?.focus();
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [profileOpen]);

  return (
    <header className="sticky top-0 z-20 flex min-h-16 items-center justify-between gap-3 border-b border-border bg-background/95 px-4 backdrop-blur sm:px-6 lg:px-8">
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={onOpenMobileMenu}
          aria-label="Open dashboard navigation"
          className="inline-flex size-10 shrink-0 items-center justify-center rounded-xl border border-border bg-card text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring lg:hidden"
        >
          <Menu className="size-5" aria-hidden="true" />
        </button>
        <div className="min-w-0">
          <p className="hidden text-xs font-medium text-muted-foreground sm:block">
            {roleLabel} workspace
          </p>
          <h1 className="truncate text-base font-semibold text-foreground sm:text-lg">{pageTitle}</h1>
        </div>
      </div>

      <div ref={profileRef} className="relative shrink-0">
        <motion.button
          ref={profileButtonRef}
          type="button"
          aria-label={
            profileOpen
              ? "Close profile menu"
              : `Open profile menu for ${user.name?.trim() || roleLabel}`
          }
          aria-haspopup="menu"
          aria-expanded={profileOpen}
          aria-controls={profileOpen ? "dashboard-profile-menu" : undefined}
          onClick={() => setProfileOpen((open) => !open)}
          whileHover={MOTION_INTERACTION_HOVER}
          whileTap={MOTION_INTERACTION_TAP}
          className="inline-flex max-w-[min(18rem,55vw)] items-center gap-2 rounded-full py-1 pr-1.5 pl-1 transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring sm:gap-2.5 sm:pr-2"
        >
          <DashboardAvatar user={user} />
          <span className="hidden min-w-0 text-left sm:block">
            <span className="block max-w-32 truncate text-sm font-medium text-foreground">
              {user.name?.trim() || "CareSync user"}
            </span>
            <span className="block max-w-32 truncate text-xs text-muted-foreground">{roleLabel}</span>
          </span>
          <ChevronDown
            aria-hidden="true"
            className={cn(
              "hidden size-4 shrink-0 text-muted-foreground transition-transform duration-200 motion-reduce:transition-none sm:block",
              profileOpen && "rotate-180",
            )}
          />
        </motion.button>

        <AnimatePresence initial={false}>
          {profileOpen ? (
            <motion.div
              id="dashboard-profile-menu"
              key="dashboard-profile-menu"
              role="menu"
              aria-label="Profile menu"
              variants={menuVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="absolute top-full right-0 z-50 mt-2 w-72 max-w-[calc(100vw-2rem)] overflow-hidden rounded-2xl border border-border bg-card shadow-lg"
            >
              <div className="flex items-center gap-3 border-b border-border px-4 py-4">
                <DashboardAvatar user={user} />
                <div className="min-w-0">
                  <p className="truncate text-sm font-semibold text-foreground">
                    {user.name?.trim() || "CareSync user"}
                  </p>
                  <p className="truncate text-xs text-muted-foreground">{user.email || ""}</p>
                </div>
              </div>
              <div className="flex items-center justify-between px-4 py-3">
                <span className="text-xs text-muted-foreground">Signed in as</span>
                <span className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-2.5 py-1 text-xs font-medium text-primary">
                  <UserRound className="size-3.5" aria-hidden="true" />
                  {roleLabel}
                </span>
              </div>
              <div className="border-t border-border px-2 pt-3 pb-2">
                <p className="px-3 pb-1.5 text-[11px] font-semibold tracking-wide text-muted-foreground uppercase">
                  Explore CareSync
                </p>
                <nav aria-label="CareSync pages" className="space-y-0.5">
                  {PUBLIC_QUICK_LINKS.map((item) => {
                    const Icon = item.icon;
                    return (
                      <motion.div
                        key={item.href}
                        whileHover={MOTION_INTERACTION_HOVER}
                        whileTap={MOTION_INTERACTION_TAP}
                      >
                        <Link
                          href={item.href}
                          role="menuitem"
                          onClick={() => setProfileOpen(false)}
                          className="flex min-h-10 items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-foreground transition-colors hover:bg-muted focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <Icon className="size-4 text-muted-foreground" aria-hidden="true" />
                          <span>{item.label}</span>
                        </Link>
                      </motion.div>
                    );
                  })}
                </nav>
              </div>
              <div className="border-t border-border p-2">
                <div
                  role="menuitem"
                  aria-disabled="true"
                  title="Profile settings are not available yet"
                  className="flex min-h-10 cursor-not-allowed items-center gap-2.5 rounded-xl px-3 py-2 text-sm text-muted-foreground/70"
                >
                  <Settings className="size-4" aria-hidden="true" />
                  <span>Profile Settings</span>
                  <span className="ml-auto text-[10px]">Unavailable</span>
                </div>
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>
      </div>
    </header>
  );
}
