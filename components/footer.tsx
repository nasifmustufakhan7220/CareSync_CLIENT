"use client"

import Link from "next/link"
import { motion, useReducedMotion, type Variants } from "motion/react"
import { Info } from "lucide-react"

// Only pathnames already used by the navbar's public navigation.
const QUICK_LINKS = [
  { label: "Home", href: "/" },
  { label: "Find Specialists", href: "/find-specialists" },
  { label: "Clinics & Departments", href: "/clinics-departments" },
  { label: "How It Works", href: "/how-it-works" },
  { label: "AI Health Assistant", href: "/ai-health-assistant" },
] as const

// Inline SVGs keep the bundle dependency-free: lucide-react v1 has no brand icons.
function XIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="size-4">
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  )
}

function FacebookIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="size-4">
      <path d="M13.5 21v-8h2.7l.4-3.1h-3.1V7.9c0-.9.25-1.5 1.55-1.5h1.65V3.6c-.3-.04-1.3-.13-2.45-.13-2.42 0-4.08 1.48-4.08 4.2v2.23H7.4V13h2.77v8z" />
    </svg>
  )
}

function LinkedinIcon() {
  return (
    <svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true" className="size-4">
      <path d="M19 3H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2V5a2 2 0 0 0-2-2zM8.34 18.34H5.67V9.92h2.67zm-1.34-9.6a1.55 1.55 0 1 1 0-3.1 1.55 1.55 0 0 1 0 3.1zm11.34 9.6h-2.67v-4.1c0-.98-.02-2.24-1.37-2.24-1.37 0-1.58 1.07-1.58 2.17v4.17H10.4V9.92h2.56v1.15h.04c.36-.68 1.23-1.39 2.53-1.39 2.7 0 3.2 1.78 3.2 4.09z" />
    </svg>
  )
}

function InstagramIcon() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.8"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="size-4"
    >
      <rect x="3" y="3" width="18" height="18" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="1" fill="currentColor" stroke="none" />
    </svg>
  )
}

// D-013 approved placeholders: replace "#" with real profile URLs when accounts exist.
const SOCIAL_LINKS = [
  { label: "X", href: "#", Icon: XIcon },
  { label: "Facebook", href: "#", Icon: FacebookIcon },
  { label: "LinkedIn", href: "#", Icon: LinkedinIcon },
  { label: "Instagram", href: "#", Icon: InstagramIcon },
] as const

// Matches the CareSync mark in the navbar so both ends of the page share one identity.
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

export default function Footer() {
  const shouldReduceMotion = Boolean(useReducedMotion())

  // One shared viewport entrance: sections fade in one after another, only once.
  const containerVariants: Variants = {
    hidden: { opacity: 0, y: shouldReduceMotion ? 0 : 10 },
    visible: {
      opacity: 1,
      y: 0,
      transition: {
        duration: shouldReduceMotion ? 0 : 0.35,
        ease: "easeOut",
        staggerChildren: shouldReduceMotion ? 0 : 0.08,
      },
    },
  }

  const columnVariants: Variants = {
    hidden: { opacity: 0, y: shouldReduceMotion ? 0 : 8 },
    visible: {
      opacity: 1,
      y: 0,
      transition: { duration: shouldReduceMotion ? 0 : 0.3, ease: "easeOut" },
    },
  }

  return (
    <footer className="overflow-x-clip border-t border-care-border bg-care-secondary/60">
      <motion.div
        variants={containerVariants}
        initial="hidden"
        whileInView="visible"
        viewport={{ once: true, amount: 0.15 }}
        className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8 lg:py-16"
      >
        <div className="grid gap-10 md:grid-cols-12 md:gap-8">
          {/* Brand + fixed health disclaimer */}
          <motion.div variants={columnVariants} className="md:col-span-5 lg:col-span-5">
            <Link
              href="/"
              aria-label="CareSync home"
              className="inline-flex items-center gap-2.5 rounded-lg focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-care-primary focus-visible:ring-offset-2 focus-visible:ring-offset-care-background"
            >
              <CareSyncMark />
              <span className="text-lg font-semibold tracking-tight text-care-text">
                Care<span className="text-care-primary">Sync</span>
              </span>
            </Link>

            <p className="mt-4 max-w-sm text-sm leading-relaxed text-care-muted">
              CareSync helps patients discover trusted specialists, explore clinics and departments, and book consultations with clarity and confidence.
            </p>

            <div className="mt-5 max-w-md rounded-xl border border-care-border bg-care-surface/85 p-4">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-care-primary">
                <Info className="size-4 shrink-0" aria-hidden="true" />
                <span>Health Disclaimer</span>
              </div>
              <p className="mt-2 text-sm leading-relaxed text-care-text">
                CareSync provides healthcare information and booking services and does not replace professional medical advice.
              </p>
            </div>
          </motion.div>

          {/* Quick navigation */}
          <motion.div variants={columnVariants} className="md:col-span-3 lg:col-span-3">
            <h2 className="text-sm font-semibold text-care-text">Quick Navigation</h2>
            <ul className="mt-4 flex flex-col gap-1">
              {QUICK_LINKS.map((link) => (
                <motion.li
                  key={link.href}
                  whileHover={shouldReduceMotion ? undefined : { x: 3 }}
                  transition={{ duration: 0.15, ease: "easeOut" }}
                >
                  <Link
                    href={link.href}
                    className="inline-block rounded-md py-1.5 text-sm font-medium text-care-muted transition-colors duration-150 hover:text-care-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-care-primary focus-visible:ring-offset-2 focus-visible:ring-offset-care-background"
                  >
                    {link.label}
                  </Link>
                </motion.li>
              ))}
            </ul>
          </motion.div>

          {/* Social links */}
          <motion.div variants={columnVariants} className="md:col-span-4 lg:col-span-4">
            <h2 className="text-sm font-semibold text-care-text">Stay Connected</h2>
            <p className="mt-4 max-w-xs text-sm leading-relaxed text-care-muted">
              Follow CareSync for healthcare updates, specialist guidance, and platform news.
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              {SOCIAL_LINKS.map(({ label, href, Icon }) => (
                <motion.a
                  key={label}
                  href={href}
                  aria-label={`CareSync on ${label}`}
                  whileHover={shouldReduceMotion ? undefined : { y: -2, scale: 1.06 }}
                  whileTap={shouldReduceMotion ? undefined : { scale: 0.96 }}
                  transition={{ duration: 0.15, ease: "easeOut" }}
                  className="inline-flex size-10 items-center justify-center rounded-xl border border-care-border bg-care-surface text-care-muted transition-colors duration-150 hover:border-care-primary hover:bg-care-accent hover:text-care-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-care-primary focus-visible:ring-offset-2 focus-visible:ring-offset-care-background"
                >
                  <Icon />
                </motion.a>
              ))}
            </div>
          </motion.div>
        </div>
      </motion.div>

      <div className="border-t border-care-border">
        <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-2 px-4 py-5 text-xs text-care-muted sm:flex-row sm:px-6 lg:px-8">
          <p>&copy; {new Date().getFullYear()} CareSync. All rights reserved.</p>
          <p>CareSync &mdash; Healthcare Information &amp; Booking</p>
        </div>
      </div>
    </footer>
  )
}
