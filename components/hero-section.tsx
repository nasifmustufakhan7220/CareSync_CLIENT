"use client"

import { useState, type FormEvent } from "react"
import Image from "next/image"
import { useRouter } from "next/navigation"
import { motion, useReducedMotion } from "motion/react"
import { CalendarCheck, HeartPulse, MapPin, Search, Stethoscope } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import {
  MOTION_AMBIENT_DURATION,
  MOTION_AMBIENT_EASE,
  scaleInVariants,
  staggerContainerVariants,
  staggerItemVariants,
} from "@/lib/motion"
import { cn } from "@/lib/utils"
import { heroSearchSchema } from "@/lib/validation/search.schema"

// Six departments confirmed in D-013. No specialty or city data is invented here.
const DEPARTMENTS = [
  "Cardiology",
  "Neurology",
  "Pediatrics",
  "Dermatology",
  "Orthopedics",
  "General Medicine",
] as const

// Provided local image in client/public/hero.png.
const HERO_IMAGE_SRC = "/hero.png"

// Temporary original illustration shown until the provided doctor image is available.
function HeroVisualPlaceholder() {
  return (
    <svg
      viewBox="0 0 360 400"
      role="img"
      aria-label="Illustration of a CareSync doctor"
      className="size-full"
    >
      <defs>
        <linearGradient id="care-hero-bg" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="var(--care-accent)" />
          <stop offset="100%" stopColor="var(--care-secondary)" />
        </linearGradient>
      </defs>

      <rect width="360" height="400" rx="28" fill="url(#care-hero-bg)" />
      <circle cx="286" cy="86" r="58" fill="var(--care-surface)" opacity="0.55" />
      <circle cx="70" cy="320" r="74" fill="var(--care-surface)" opacity="0.4" />

      {/* Doctor: shoulders, coat, head, and stethoscope */}
      <path
        d="M68 400c0-72 50-118 112-118s112 46 112 118z"
        fill="var(--care-surface)"
      />
      <path d="M152 286l28 52 28-52-14-10h-28z" fill="var(--care-accent)" />
      <path d="M172 282l8 30 8-30" fill="none" stroke="var(--care-primary)" strokeWidth="3" />
      <rect x="156" y="212" width="48" height="58" rx="20" fill="#E8C4A8" />
      <circle cx="180" cy="188" r="46" fill="#E8C4A8" />
      <path
        d="M134 186c0-34 20-56 46-56s46 22 46 56c0-12-10-20-20-22-12 14-42 14-56 0-10 2-16 10-16 22z"
        fill="var(--care-text)"
      />
      <circle cx="164" cy="190" r="3" fill="var(--care-text)" />
      <circle cx="196" cy="190" r="3" fill="var(--care-text)" />
      <path d="M170 210q10 8 20 0" fill="none" stroke="var(--care-text)" strokeWidth="2.5" strokeLinecap="round" />
      <path
        d="M148 292c0 34 14 56 32 56s32-22 32-56"
        fill="none"
        stroke="var(--care-primary)"
        strokeWidth="4"
        strokeLinecap="round"
      />
      <circle cx="212" cy="348" r="9" fill="var(--care-primary)" />
      <circle cx="212" cy="348" r="4" fill="var(--care-surface)" />

      {/* Calm pulse line across the lower card */}
      <path
        d="M32 360h46l12-22 16 40 14-18h44"
        fill="none"
        stroke="var(--care-primary)"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        opacity="0.7"
      />
    </svg>
  )
}

export default function HeroSection() {
  const router = useRouter()
  const shouldReduceMotion = Boolean(useReducedMotion())
  const [department, setDepartment] = useState("")
  const [location, setLocation] = useState("")

  // D-020: hero search navigates to the All Doctors catalog with descriptive query params.
  function handleSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()

    // UX-only validation (length/trim); the server re-validates on the API.
    const parsed = heroSearchSchema.safeParse({ department, location })
    if (!parsed.success) return

    const params = new URLSearchParams()
    if (parsed.data.department) params.set("department", parsed.data.department)
    if (parsed.data.location) params.set("location", parsed.data.location)

    const query = params.toString()
    router.push(query ? `/find-specialists?${query}` : "/find-specialists")
  }

  return (
    <section className="relative overflow-x-clip border-b border-care-border bg-linear-to-b from-care-secondary/70 via-care-background to-care-background">
      {/* Soft decorative shapes behind the content */}
      <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
        <motion.div
          animate={shouldReduceMotion ? undefined : { y: [0, -10, 0] }}
          transition={{
            duration: MOTION_AMBIENT_DURATION.slow,
            repeat: Infinity,
            ease: MOTION_AMBIENT_EASE,
          }}
          className="absolute -top-24 -right-20 size-72 rounded-full bg-care-accent/50 blur-3xl"
        />
        <div className="absolute -bottom-28 -left-20 size-64 rounded-full bg-care-accent/40 blur-3xl" />
      </div>

      <motion.div
        variants={staggerContainerVariants}
        initial="hidden"
        animate="visible"
        className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 py-12 sm:px-6 lg:grid-cols-12 lg:gap-12 lg:px-8 lg:py-20"
      >
        <div className="lg:col-span-7">
          <motion.div variants={staggerItemVariants}>
            <span className="inline-flex items-center gap-2 rounded-full border border-care-border bg-care-surface px-3 py-1.5 text-xs font-semibold text-care-primary">
              <HeartPulse className="size-4" aria-hidden="true" />
              Specialist care, simplified
            </span>
          </motion.div>

          <motion.h1
            variants={staggerItemVariants}
            className="mt-6 text-3xl font-semibold tracking-tight text-care-text sm:text-4xl lg:text-5xl lg:leading-tight"
          >
            Find the right specialist.{" "}
            <span className="text-care-primary">Book care with confidence.</span>
          </motion.h1>

          <motion.p
            variants={staggerItemVariants}
            className="mt-5 max-w-xl text-base leading-relaxed text-care-muted sm:text-lg"
          >
            Search by medical specialty or city, compare doctor profiles, and choose a consultation slot that fits your schedule.
          </motion.p>

          <motion.form
            variants={staggerItemVariants}
            onSubmit={handleSearch}
            aria-label="Find a specialist"
            className="mt-8 rounded-2xl border border-care-border bg-care-surface p-4 shadow-sm sm:p-5"
          >
            <div className="grid gap-4 sm:grid-cols-2">
              <div className="flex flex-col gap-2">
                <label htmlFor="hero-specialty" className="text-xs font-semibold text-care-text">
                  Medical Specialty
                </label>
                <div className="relative">
                  <Stethoscope
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-care-muted"
                    aria-hidden="true"
                  />
                  <select
                    id="hero-specialty"
                    value={department}
                    onChange={(event) => setDepartment(event.target.value)}
                    className="h-11 w-full rounded-xl border border-care-border bg-care-background py-2 pr-3 pl-9 text-sm text-care-text transition-colors duration-150 hover:border-care-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-care-primary"
                  >
                    <option value="">All Specialties</option>
                    {DEPARTMENTS.map((name) => (
                      <option key={name} value={name}>
                        {name}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div className="flex flex-col gap-2">
                <label htmlFor="hero-location" className="text-xs font-semibold text-care-text">
                  City / Location
                </label>
                <div className="relative">
                  <MapPin
                    className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-care-muted"
                    aria-hidden="true"
                  />
                  <input
                    id="hero-location"
                    type="text"
                    maxLength={100}
                    value={location}
                    onChange={(event) => setLocation(event.target.value)}
                    placeholder="Enter city or area"
                    className="h-11 w-full rounded-xl border border-care-border bg-care-background py-2 pr-3 pl-9 text-sm text-care-text placeholder:text-care-muted/80 transition-colors duration-150 hover:border-care-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-care-primary"
                  />
                </div>
              </div>
            </div>

            <button
              type="submit"
              className={cn(
                buttonVariants({ variant: "default", size: "lg" }),
                "mt-4 h-11 w-full gap-2 text-sm font-medium hover:bg-care-primary-hover sm:w-auto"
              )}
            >
              <Search className="size-4" aria-hidden="true" />
              Search Specialists
            </button>
          </motion.form>

          <motion.p variants={staggerItemVariants} className="mt-4 text-xs text-care-muted">
            Search opens the All Doctors catalog with your filters applied.
          </motion.p>
        </div>

        <motion.div
          variants={scaleInVariants}
          className="relative mx-auto w-full max-w-sm lg:col-span-5 lg:max-w-none"
        >
          <div className="relative aspect-3/2 w-full overflow-hidden rounded-3xl border border-care-border bg-care-secondary shadow-sm">
            {HERO_IMAGE_SRC ? (
              <Image
                src={HERO_IMAGE_SRC}
                alt="CareSync doctor ready to help"
                fill
                priority
                sizes="(max-width: 1024px) 90vw, 40vw"
                className="object-cover"
              />
            ) : (
              <HeroVisualPlaceholder />
            )}
          </div>

          <motion.div
            animate={shouldReduceMotion ? undefined : { y: [0, -6, 0] }}
            transition={{
              duration: MOTION_AMBIENT_DURATION.gentle,
              repeat: Infinity,
              ease: MOTION_AMBIENT_EASE,
            }}
            className="absolute -bottom-4 left-4 flex items-center gap-3 rounded-2xl border border-care-border bg-care-surface px-4 py-3 shadow-sm sm:left-6"
          >
            <span className="inline-flex size-9 items-center justify-center rounded-xl bg-care-accent text-care-primary">
              <CalendarCheck className="size-5" aria-hidden="true" />
            </span>
            <div>
              <p className="text-sm font-semibold text-care-text">Consultation booking</p>
              <p className="text-xs text-care-muted">Choose a convenient slot</p>
            </div>
          </motion.div>
        </motion.div>
      </motion.div>
    </section>
  )
}
