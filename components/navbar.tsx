"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import Image from "next/image"
import { usePathname, useRouter } from "next/navigation"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { AlertTriangle, CalendarCheck, ChevronDown, LayoutDashboard, LogOut, Menu, User, X } from "lucide-react"
import { toast } from "sonner"

import { signOut, useSession } from "@/lib/auth-client"
import DefaultAvatar from "@/components/default-avatar"
import ThemeToggle from "@/components/theme-toggle"
import { buttonVariants } from "@/components/ui/button"
import { overlayVariants, reducedOverlayVariants } from "@/lib/motion"
import { scrollToHomeSection } from "@/lib/scroll-to-section"
import type { NavActionsProps, NavBrandProps, NavLinkProps } from "@/lib/types"
import { cn } from "@/lib/utils"

// Single source of truth for navigation links. Both desktop and mobile menus use this list.
const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Find Specialists", href: "/find-specialists" },
  { label: "Clinics & Departments", href: "/clinics-departments" },
  { label: "How It Works", href: "/#how-it-works" },
  { label: "AI Health Assistant", href: "/ai-health-assistant" },
] as const

const AUTH_LINKS = [
  { label: "Login", href: "/login", variant: "outline" },
  { label: "Register", href: "/register", variant: "default" },
] as const

// Exact friendly wording requested for an exhausted session-check rate limit.
const SESSION_LIMIT_MESSAGE = "too many request and wait for  the 2 or more time"

function isCurrentPath(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`)
}

// Shape of the signed-in user as exposed by Better Auth's session (see lib/auth-client.ts).
type NavbarUser = {
  name: string
  email: string
  image?: string | null
  role?: string
}

// Role is stored server-side ("PATIENT" | "OPERATOR" | "ADMIN", default "PATIENT").
function getDashboardHref(role: string | undefined) {
  if (role === "ADMIN") return "/dashboard/admin"
  if (role === "OPERATOR") return "/dashboard/operator"
  return "/dashboard/patient/my-appointments"
}

// "My Appointments" for patients and "Schedule Queue" for doctors.
// Admins have neither page, so they get no extra menu item.
function getScheduleLink(role: string | undefined) {
  if (role === "ADMIN") return null
  if (role === "OPERATOR") return { label: "Schedule Queue", href: "/dashboard/operator/my-patients" }
  return { label: "My Appointments", href: "/dashboard/patient/my-appointments" }
}

function getRoleLabel(role: string | undefined) {
  if (role === "ADMIN") return "Admin"
  if (role === "OPERATOR") return "Doctor / Operator"
  return "Patient"
}

// First letters of the first two name words; falls back to the email prefix.
// Profile picture when available, otherwise the default picture.
function UserAvatar({ user }: { user: NavbarUser }) {
  // Remember which URL failed so a blocked avatar (e.g. Google hotlink protection)
  // falls back to the default picture instead of showing a broken image. Keyed by src, so a
  // different account/avatar still gets its own attempt.
  const [failedSrc, setFailedSrc] = useState<string | null>(null)

  if (user.image && failedSrc !== user.image) {
    const imageSrc = user.image
    // unoptimized: avatar URLs are Google/ImgBB/user supplied, so do not let the optimizer fetch arbitrary hosts.
    // no-referrer: Google profile photos can be blocked when a referrer is sent.
    return (
      <Image
        src={imageSrc}
        alt=""
        width={36}
        height={36}
        unoptimized
        referrerPolicy="no-referrer"
        onError={() => setFailedSrc(imageSrc)}
        className="size-9 shrink-0 rounded-full object-cover"
      />
    )
  }
  return <DefaultAvatar className="size-9 rounded-full" />
}

const profileMenuItemClassName =
  "flex w-full items-center gap-2.5 rounded-xl px-3 py-2.5 text-left text-sm font-medium text-care-text transition-colors duration-150 motion-reduce:transition-none hover:bg-care-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-care-primary"

// Desktop profile dropdown: trigger + animated menu with dashboard, profile, and logout.
function ProfileDropdown({ user }: { user: NavbarUser }) {
  const scheduleLink = getScheduleLink(user.role)
  const pathname = usePathname()
  const router = useRouter()
  const shouldReduceMotion = useReducedMotion()
  // Store which route opened the menu; a route change closes it automatically.
  const [openPath, setOpenPath] = useState<string | null>(null)
  const isOpen = openPath === pathname
  const containerRef = useRef<HTMLDivElement>(null)
  const triggerRef = useRef<HTMLButtonElement>(null)

  // Close on outside click or Escape while the menu is open.
  useEffect(() => {
    if (!isOpen) return

    const handlePointerDown = (event: MouseEvent) => {
      if (!containerRef.current?.contains(event.target as Node)) {
        setOpenPath(null)
      }
    }
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenPath(null)
        triggerRef.current?.focus()
      }
    }

    document.addEventListener("mousedown", handlePointerDown)
    document.addEventListener("keydown", handleKeyDown)
    return () => {
      document.removeEventListener("mousedown", handlePointerDown)
      document.removeEventListener("keydown", handleKeyDown)
    }
  }, [isOpen])

  async function handleSignOut() {
    setOpenPath(null)
    try {
      const { error } = await signOut()
      if (error) {
        toast.error(error.message ?? "Could not log out right now. Please try again.")
      } else {
        toast.success("Logged out successfully. See you again soon!")
      }
    } catch {
      toast.error("Could not log out right now. Please try again.")
    } finally {
      router.push("/")
      router.refresh()
    }
  }

  return (
    <div ref={containerRef} className="relative">
      <button
        ref={triggerRef}
        type="button"
        aria-haspopup="menu"
        aria-expanded={isOpen}
        aria-controls="profile-menu"
        onClick={() => setOpenPath(isOpen ? null : pathname)}
        className="inline-flex items-center gap-2.5 rounded-full py-1 pr-2 pl-1 transition-colors duration-150 motion-reduce:transition-none hover:bg-care-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-care-primary focus-visible:ring-offset-2 focus-visible:ring-offset-care-surface"
      >
        <UserAvatar user={user} />
        <span className="hidden max-w-32 truncate text-sm font-medium text-care-text xl:block">
          {user.name}
        </span>
        <ChevronDown
          aria-hidden="true"
          className={cn(
            "size-4 shrink-0 text-care-muted transition-transform duration-200 motion-reduce:transition-none",
            isOpen && "rotate-180"
          )}
        />
      </button>

      <AnimatePresence initial={false}>
        {isOpen && (
          <motion.div
            id="profile-menu"
            role="menu"
            aria-label="Profile"
            variants={shouldReduceMotion ? reducedOverlayVariants : overlayVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="absolute top-full right-0 z-50 mt-2 w-64 max-w-[calc(100vw-2rem)] origin-top-right overflow-hidden rounded-2xl border border-care-border bg-care-surface shadow-lg"
          >
            <div className="flex items-center gap-3 border-b border-care-border px-4 py-3">
              <UserAvatar user={user} />
              <div className="min-w-0">
                <p className="truncate text-sm font-semibold text-care-text">{user.name}</p>
                <p className="truncate text-xs text-care-muted">{user.email}</p>
              </div>
              <span className="ml-auto inline-flex shrink-0 rounded-full bg-care-accent px-2 py-0.5 text-xs font-medium text-care-primary">
                {getRoleLabel(user.role)}
              </span>
            </div>

            <div className="p-2">
              <Link
                href={getDashboardHref(user.role)}
                role="menuitem"
                className={profileMenuItemClassName}
              >
                <LayoutDashboard className="size-4 shrink-0" aria-hidden="true" />
                Dashboard
              </Link>
              {scheduleLink && (
                <Link href={scheduleLink.href} role="menuitem" className={profileMenuItemClassName}>
                  <CalendarCheck className="size-4 shrink-0" aria-hidden="true" />
                  {scheduleLink.label}
                </Link>
              )}
              <Link href="/dashboard/profile" role="menuitem" className={profileMenuItemClassName}>
                <User className="size-4 shrink-0" aria-hidden="true" />
                Profile Settings
              </Link>
              <div className="my-2 border-t border-care-border" aria-hidden="true" />
              <button
                type="button"
                role="menuitem"
                onClick={handleSignOut}
                className={cn(profileMenuItemClassName, "text-care-primary")}
              >
                <LogOut className="size-4 shrink-0" aria-hidden="true" />
                Logout
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  )
}

// Mobile authenticated section: user row plus full-width menu actions (no dropdown overflow risk).
function MobileUserActions({ user, onNavigate }: { user: NavbarUser; onNavigate?: () => void }) {
  const scheduleLink = getScheduleLink(user.role)
  const router = useRouter()

  async function handleSignOut() {
    onNavigate?.()
    try {
      const { error } = await signOut()
      if (error) {
        toast.error(error.message ?? "Could not log out right now. Please try again.")
      } else {
        toast.success("Logged out successfully. See you again soon!")
      }
    } catch {
      toast.error("Could not log out right now. Please try again.")
    } finally {
      router.push("/")
      router.refresh()
    }
  }

  const mobileItemClassName =
    "flex w-full items-center gap-2.5 rounded-xl px-3 py-3 text-left text-base font-medium text-care-text transition-colors duration-150 motion-reduce:transition-none hover:bg-care-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-care-primary"

  return (
    <div>
      <div className="flex items-center gap-3 px-3 py-2">
        <UserAvatar user={user} />
        <div className="min-w-0">
          <p className="truncate text-sm font-semibold text-care-text">{user.name}</p>
          <p className="truncate text-xs text-care-muted">{user.email}</p>
        </div>
        <span className="ml-auto inline-flex shrink-0 rounded-full bg-care-accent px-2 py-0.5 text-xs font-medium text-care-primary">
          {getRoleLabel(user.role)}
        </span>
      </div>
      <Link href={getDashboardHref(user.role)} onClick={onNavigate} className={mobileItemClassName}>
        <LayoutDashboard className="size-5 shrink-0" aria-hidden="true" />
        Dashboard
      </Link>
      {scheduleLink && (
        <Link href={scheduleLink.href} onClick={onNavigate} className={mobileItemClassName}>
          <CalendarCheck className="size-5 shrink-0" aria-hidden="true" />
          {scheduleLink.label}
        </Link>
      )}
      <Link href="/dashboard/profile" onClick={onNavigate} className={mobileItemClassName}>
        <User className="size-5 shrink-0" aria-hidden="true" />
        Profile Settings
      </Link>
      <button type="button" onClick={handleSignOut} className={cn(mobileItemClassName, "text-care-primary")}>
        <LogOut className="size-5 shrink-0" aria-hidden="true" />
        Logout
      </button>
    </div>
  )
}

// Original CareSync mark: a calm healthcare pulse inside a rounded teal tile.
function CareSyncMark() {
  return (
    <svg viewBox="0 0 32 32" fill="none" aria-hidden="true" className="size-9 shrink-0">
      <rect width="32" height="32" rx="9" fill="var(--care-primary)" />
      <path
        d="M6.5 16h4.5l2.2-5 3.3 10 2.3-5h6.7"
        stroke="var(--care-on-primary)"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

// Reusable brand link shown in both desktop and mobile headers.
function NavBrand({ onNavigate }: NavBrandProps) {
  return (
    <Link
      href="/"
      onClick={onNavigate}
      aria-label="CareSync home"
      className="inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-care-primary focus-visible:ring-offset-2 focus-visible:ring-offset-care-surface"
    >
      <CareSyncMark />
      <span className="text-lg font-semibold tracking-tight text-care-text">
        Care<span className="text-care-primary">Sync</span>
      </span>
    </Link>
  )
}

// Reusable navigation link shared by desktop and mobile menus.
function NavLink({ label, href, isActive, isMobile = false, onNavigate }: NavLinkProps) {
  return (
    <Link
      href={href}
      onClick={(event) => {
        onNavigate?.()
        scrollToHomeSection(event, href)
      }}
      aria-current={isActive ? "page" : undefined}
      className={cn(
        "inline-flex items-center font-medium transition-colors duration-150 motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-care-primary focus-visible:ring-offset-2 focus-visible:ring-offset-care-surface",
        isMobile ? "w-full rounded-xl px-3 py-3 text-base" : "rounded-lg px-3 py-2 text-sm",
        isActive
          ? "bg-care-accent text-care-primary"
          : "text-care-muted hover:bg-care-secondary hover:text-care-text"
      )}
    >
      {label}
    </Link>
  )
}

// Reusable Login/Register actions shared by desktop and mobile menus.
function NavActions({ isMobile = false, onNavigate }: NavActionsProps) {
  return (
    <div className={cn("flex items-center gap-2", isMobile && "flex-col items-stretch gap-3")}>
      {AUTH_LINKS.map((action) => (
        <Link
          key={action.href}
          href={action.href}
          onClick={onNavigate}
          className={cn(
            buttonVariants({
              variant: action.variant,
              size: "lg",
              className: cn(
                "h-10 px-4 text-sm font-medium",
                action.variant === "outline" && "text-care-text",
                action.variant === "default" && "hover:bg-care-primary-hover",
                isMobile && "w-full"
              ),
            })
          )}
        >
          {action.label}
        </Link>
      ))}
    </div>
  )
}

export default function Navbar() {
  const pathname = usePathname()
  // Store which route opened the menu. If the route changes, the menu closes automatically.
  const [openMenuPath, setOpenMenuPath] = useState<string | null>(null)
  const [isScrolled, setIsScrolled] = useState(false)
  const toggleButtonRef = useRef<HTMLButtonElement>(null)
  const {
    data: session,
    isPending: isSessionLoading,
    error: sessionError,
    refetch: refetchSession,
  } = useSession()
  const currentUser = session?.user ?? null
  // Track the exact error the user dismissed, so a later 429 can show the notice again.
  const [dismissedError, setDismissedError] = useState<unknown>(null)
  const shouldReduceMotion = useReducedMotion()
  const isMenuOpen = openMenuPath === pathname
  const showSessionWarning = sessionError?.status === 429 && dismissedError !== sessionError

  // Add a subtle border and shadow once the page is scrolled.
  useEffect(() => {
    const handleScroll = () => setIsScrolled(window.scrollY > 8)
    handleScroll()
    window.addEventListener("scroll", handleScroll, { passive: true })
    return () => window.removeEventListener("scroll", handleScroll)
  }, [])

  // Allow keyboard users to close the mobile menu with Escape.
  useEffect(() => {
    if (!isMenuOpen) return

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpenMenuPath(null)
        toggleButtonRef.current?.focus()
      }
    }

    window.addEventListener("keydown", handleKeyDown)
    return () => window.removeEventListener("keydown", handleKeyDown)
  }, [isMenuOpen])

  const closeMenu = () => setOpenMenuPath(null)
  const toggleMenu = () =>
    setOpenMenuPath((current) => (current === pathname ? null : pathname))

  return (
    <header
      className={cn(
        "sticky top-0 z-50 w-full overflow-x-clip border-b transition-[background-color,box-shadow,border-color] duration-200",
        isScrolled
          ? "border-care-border bg-care-surface/90 shadow-sm backdrop-blur-md"
          : "border-transparent bg-care-surface"
      )}
    >
      <div className="mx-auto flex h-16 max-w-7xl items-center justify-between gap-4 px-4 sm:px-6 lg:px-8">
        <NavBrand onNavigate={closeMenu} />

        <nav aria-label="Main navigation" className="hidden items-center gap-1 lg:flex">
          {NAV_LINKS.map((link) => (
            <NavLink
              key={link.href}
              {...link}
              isActive={isCurrentPath(pathname, link.href)}
            />
          ))}
        </nav>

        <div className="hidden items-center gap-3 lg:flex">
          <ThemeToggle />
          {isSessionLoading ? (
            <div className="size-11" aria-hidden="true" />
          ) : currentUser ? (
            <ProfileDropdown user={currentUser} />
          ) : (
            <NavActions />
          )}
        </div>

        <div className="flex items-center gap-2 lg:hidden">
          <ThemeToggle />
          <button
          ref={toggleButtonRef}
          type="button"
          aria-label={isMenuOpen ? "Close menu" : "Open menu"}
          aria-expanded={isMenuOpen}
          aria-controls={isMenuOpen ? "mobile-navigation" : undefined}
          onClick={toggleMenu}
          className="inline-flex size-10 items-center justify-center rounded-xl border border-care-border bg-care-surface text-care-text transition-colors duration-150 motion-reduce:transition-none hover:bg-care-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-care-primary focus-visible:ring-offset-2 focus-visible:ring-offset-care-surface"
        >
          {isMenuOpen ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
          </button>
        </div>
      </div>

      {/* Friendly, non-blocking notice when the session-check rate limit is exhausted. */}
      <AnimatePresence initial={false}>
        {showSessionWarning && (
          <motion.div
            key="session-rate-limit"
            role="alert"
            variants={shouldReduceMotion ? reducedOverlayVariants : overlayVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="border-t border-amber-200 bg-amber-50 text-amber-950"
          >
            <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2.5 text-sm sm:px-6 lg:px-8">
              <AlertTriangle className="size-4 shrink-0 text-amber-700" aria-hidden="true" />
              <p className="min-w-0 flex-1 font-medium">{SESSION_LIMIT_MESSAGE}</p>
              <button
                type="button"
                onClick={() => void refetchSession()}
                className="shrink-0 rounded-lg px-2.5 py-1 text-xs font-semibold text-amber-900 underline-offset-2 transition-colors duration-150 motion-reduce:transition-none hover:bg-amber-100 hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-700"
              >
                Try again
              </button>
              <button
                type="button"
                aria-label="Dismiss notice"
                onClick={() => setDismissedError(sessionError)}
                className="inline-flex size-7 shrink-0 items-center justify-center rounded-lg text-amber-800 transition-colors duration-150 motion-reduce:transition-none hover:bg-amber-100 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-700"
              >
                <X className="size-4" aria-hidden="true" />
              </button>
            </div>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence initial={false}>
        {isMenuOpen && (
          <motion.div
            id="mobile-navigation"
            key="mobile-menu"
            variants={shouldReduceMotion ? reducedOverlayVariants : overlayVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            // Laid over the page (not pushing it down), so closing the menu never moves the content.
            className="absolute inset-x-0 top-full max-h-[calc(100dvh-4rem)] overflow-y-auto border-t border-b border-care-border bg-care-surface shadow-lg lg:hidden"
          >
            <nav aria-label="Mobile navigation" className="mx-auto flex max-w-7xl flex-col gap-1 px-4 py-4 sm:px-6">
              {NAV_LINKS.map((link) => (
                <NavLink
                  key={link.href}
                  {...link}
                  isMobile
                  isActive={isCurrentPath(pathname, link.href)}
                  onNavigate={closeMenu}
                />
              ))}
              <div className="mt-3 border-t border-care-border pt-4">
                {isSessionLoading ? null : currentUser ? (
                  <MobileUserActions user={currentUser} onNavigate={closeMenu} />
                ) : (
                  <NavActions isMobile onNavigate={closeMenu} />
                )}
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
