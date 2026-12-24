"use client"

import { useEffect, useRef, useState } from "react"
import Link from "next/link"
import { usePathname } from "next/navigation"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { Menu, X } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import { overlayVariants, reducedOverlayVariants } from "@/lib/motion"
import { cn } from "@/lib/utils"

// Single source of truth for navigation links. Both desktop and mobile menus use this list.
const NAV_LINKS = [
  { label: "Home", href: "/" },
  { label: "Find Specialists", href: "/find-specialists" },
  { label: "Clinics & Departments", href: "/clinics-departments" },
  { label: "How It Works", href: "/how-it-works" },
  { label: "AI Health Assistant", href: "/ai-health-assistant" },
] as const

const AUTH_LINKS = [
  { label: "Login", href: "/login", variant: "outline" },
  { label: "Register", href: "/register", variant: "default" },
] as const

type NavLinkProps = {
  label: string
  href: string
  isActive: boolean
  isMobile?: boolean
  onNavigate?: () => void
}

type NavActionsProps = {
  isMobile?: boolean
  onNavigate?: () => void
}

function isCurrentPath(pathname: string, href: string) {
  return href === "/" ? pathname === "/" : pathname === href || pathname.startsWith(`${href}/`)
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
function NavBrand({ onNavigate }: { onNavigate?: () => void }) {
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
      onClick={onNavigate}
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
  const shouldReduceMotion = useReducedMotion()
  const isMenuOpen = openMenuPath === pathname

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

        <div className="hidden lg:flex">
          <NavActions />
        </div>

        <button
          ref={toggleButtonRef}
          type="button"
          aria-label={isMenuOpen ? "Close menu" : "Open menu"}
          aria-expanded={isMenuOpen}
          aria-controls={isMenuOpen ? "mobile-navigation" : undefined}
          onClick={toggleMenu}
          className="inline-flex size-10 items-center justify-center rounded-xl border border-care-border bg-care-surface text-care-text transition-colors duration-150 motion-reduce:transition-none hover:bg-care-secondary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-care-primary focus-visible:ring-offset-2 focus-visible:ring-offset-care-surface lg:hidden"
        >
          {isMenuOpen ? <X className="size-5" aria-hidden="true" /> : <Menu className="size-5" aria-hidden="true" />}
        </button>
      </div>

      <AnimatePresence initial={false}>
        {isMenuOpen && (
          <motion.div
            id="mobile-navigation"
            key="mobile-menu"
            variants={shouldReduceMotion ? reducedOverlayVariants : overlayVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="border-t border-care-border bg-care-surface lg:hidden"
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
                <NavActions isMobile onNavigate={closeMenu} />
              </div>
            </nav>
          </motion.div>
        )}
      </AnimatePresence>
    </header>
  )
}
