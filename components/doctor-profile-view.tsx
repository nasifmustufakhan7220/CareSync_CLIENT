"use client"

import { useEffect, useMemo, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { useRouter } from "next/navigation"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import {
  AlertCircle,
  ArrowLeft,
  BadgeCheck,
  Building2,
  CalendarDays,
  CheckCircle2,
  Clock,
  Loader2,
  MapPin,
  RefreshCw,
  Star,
  Stethoscope,
  Video,
} from "lucide-react"
import { toast } from "sonner"

import { buttonVariants } from "@/components/ui/button"
import {
  BookingApiError,
  createBooking,
  fetchAvailableSlots,
} from "@/lib/api/doctor-profile"
import { useSession } from "@/lib/auth-client"
import {
  avatarRevealVariants,
  cardRevealVariants,
  fadeInVariants,
  fadeUpVariants,
  getStaggerDelay,
  MOTION_AVATAR_HOVER,
  MOTION_INTERACTION_HOVER,
  MOTION_INTERACTION_TAP,
  MOTION_REVEAL_TRANSITION,
  MOTION_VIEWPORT_CARD,
  MOTION_VIEWPORT_ONCE,
  overlayVariants,
  reducedOverlayVariants,
  scaleInVariants,
} from "@/lib/motion"
import type {
  AvailableSlot,
  ConsultationMode,
  DoctorProfile,
} from "@/lib/validation/doctor-profile.schema"
import { cn } from "@/lib/utils"

export type DoctorProfileLoadState = "ready" | "invalid" | "not_found" | "error"

type DoctorProfileViewProps = {
  loadState: DoctorProfileLoadState
  doctor?: DoctorProfile
  doctorId?: string
}

type SlotsState =
  | { status: "loading" }
  | { status: "error" }
  | { status: "ready"; slots: AvailableSlot[] }

type SubmitState = "idle" | "submitting" | "success" | "error"

type ModeFilter = "ALL" | ConsultationMode

const MotionLink = motion.create(Link)
const EMPTY_SLOTS: AvailableSlot[] = []

const actionClassName =
  "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors motion-reduce:transition-none"

function getInitials(name: string): string {
  const parts = name.replace(/^Dr\.\s*/i, "").trim().split(/\s+/)
  const first = parts[0]?.[0] ?? ""
  const last = parts.length > 1 ? parts[parts.length - 1][0] : ""
  return (first + last).toUpperCase()
}

// Backend dates use Asia/Dhaka YYYY-MM-DD strings; parse as UTC so the browser's
// own timezone never shifts the displayed day backward or forward.
function formatDateLabel(date: string): string {
  const parsed = new Date(`${date}T00:00:00Z`)
  if (Number.isNaN(parsed.getTime())) return date
  return new Intl.DateTimeFormat("en-GB", {
    weekday: "short",
    day: "numeric",
    month: "short",
    timeZone: "UTC",
  }).format(parsed)
}

function formatMode(mode: ConsultationMode): string {
  return mode === "IN_PERSON" ? "In-Person" : "Online"
}

function formatFee(feeBdt: number): string {
  return `BDT ${feeBdt.toLocaleString("en-US")}`
}

function StatusPanel({
  kind,
  doctorId,
  shouldReduceMotion,
}: {
  kind: Exclude<DoctorProfileLoadState, "ready">
  doctorId?: string
  shouldReduceMotion: boolean
}) {
  const router = useRouter()

  const content = {
    invalid: {
      title: "Invalid doctor link",
      description:
        "This link does not contain a valid specialist ID. Please browse our specialists and open a profile from there.",
    },
    not_found: {
      title: "Doctor profile unavailable",
      description:
        "We could not find this specialist, or the profile is not currently available for booking.",
    },
    error: {
      title: "Could not load this profile",
      description:
        "Something went wrong while fetching the doctor's details. Please try again in a moment.",
    },
  }[kind]

  return (
    <main className="bg-care-background">
      <section className="mx-auto max-w-2xl px-4 py-16 sm:px-6 sm:py-24 lg:px-8">
        <motion.div
          variants={fadeUpVariants}
          initial="hidden"
          whileInView="visible"
          viewport={MOTION_VIEWPORT_ONCE}
          className="rounded-2xl border border-care-border bg-care-surface p-8 text-center shadow-sm sm:p-10"
        >
          <div className="mx-auto flex size-12 items-center justify-center rounded-2xl bg-care-accent text-care-primary">
            <AlertCircle className="size-6" aria-hidden="true" />
          </div>
          <h1 className="mt-5 text-2xl font-semibold tracking-tight text-care-text">
            {content.title}
          </h1>
          <p className="mt-3 text-sm leading-6 text-care-muted">
            {content.description}
          </p>
          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <MotionLink
              href="/find-specialists"
              whileHover={shouldReduceMotion ? undefined : MOTION_INTERACTION_HOVER}
              whileTap={shouldReduceMotion ? undefined : MOTION_INTERACTION_TAP}
              className={cn(
                actionClassName,
                "bg-care-primary text-care-on-primary hover:bg-care-primary-hover"
              )}
            >
              Browse specialists
            </MotionLink>
            {kind === "error" && doctorId && (
              <motion.button
                type="button"
                onClick={() => router.refresh()}
                whileHover={shouldReduceMotion ? undefined : MOTION_INTERACTION_HOVER}
                whileTap={shouldReduceMotion ? undefined : MOTION_INTERACTION_TAP}
                className={cn(
                  actionClassName,
                  "border border-care-border bg-care-surface text-care-text hover:bg-care-accent"
                )}
              >
                <RefreshCw className="size-4" aria-hidden="true" />
                Try again
              </motion.button>
            )}
          </div>
        </motion.div>
      </section>
    </main>
  )
}

function DoctorInfoCard({
  doctor,
  shouldReduceMotion,
}: {
  doctor: DoctorProfile
  shouldReduceMotion: boolean
}) {
  const specialty = doctor.specialtyTitle ?? doctor.department

  return (
    <motion.article
      variants={cardRevealVariants}
      initial="hidden"
      whileInView="visible"
      viewport={MOTION_VIEWPORT_CARD}
      transition={MOTION_REVEAL_TRANSITION}
      className="h-full overflow-hidden rounded-2xl border border-care-border bg-care-surface shadow-sm"
    >
      <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden bg-linear-to-br from-care-accent to-care-secondary">
        <div
          aria-hidden="true"
          className="absolute -top-8 -right-8 size-28 rounded-full bg-care-surface/50"
        />
        <div
          aria-hidden="true"
          className="absolute -bottom-10 -left-6 size-24 rounded-full bg-care-surface/35"
        />

        {doctor.imageUrl ? (
          <motion.div
            variants={avatarRevealVariants}
            whileHover={shouldReduceMotion ? undefined : MOTION_AVATAR_HOVER}
            className="absolute inset-0"
          >
            <Image
              src={doctor.imageUrl}
              alt={doctor.name}
              fill
              sizes="(max-width: 1024px) 90vw, 36vw"
              className="object-cover"
              priority
            />
          </motion.div>
        ) : (
          <motion.div
            variants={avatarRevealVariants}
            className="relative flex size-16 items-center justify-center rounded-2xl border border-care-border bg-care-surface text-xl font-semibold text-care-primary shadow-sm"
            aria-hidden="true"
          >
            {getInitials(doctor.name)}
          </motion.div>
        )}

        <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-care-surface/90 px-2.5 py-1 text-xs font-medium text-care-primary">
          <Stethoscope className="size-3.5" aria-hidden="true" />
          {specialty ?? "Medical Specialist"}
        </span>
        <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full border border-care-border bg-care-surface px-2.5 py-1 text-xs font-semibold text-care-primary">
          <BadgeCheck className="size-3.5" aria-hidden="true" />
          Verified
        </span>
      </div>

      <div className="p-6">
        <h2 className="text-xl font-semibold tracking-tight text-care-text sm:text-2xl">
          {doctor.name}
        </h2>
        {doctor.department && doctor.specialtyTitle && (
          <p className="mt-1 text-sm text-care-muted">{doctor.department}</p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-care-muted">
          {doctor.rating !== null && doctor.reviewCount > 0 && (
            <span className="inline-flex items-center gap-1.5 font-semibold text-care-text">
              <Star
                className="size-4 fill-amber-500 text-amber-500"
                aria-hidden="true"
              />
              {doctor.rating.toFixed(1)}
              <span className="font-normal text-care-muted">
                ({doctor.reviewCount} reviews)
              </span>
            </span>
          )}
          {doctor.reviewCount === 0 && (
            <span>No patient ratings yet</span>
          )}
          {doctor.experienceYears !== null && (
            <span>{doctor.experienceYears} years of experience</span>
          )}
        </div>

        <dl className="mt-6 space-y-3 border-t border-care-border pt-5 text-sm">
          {doctor.clinicAffiliation && (
            <div className="flex items-start gap-2.5">
              <Building2
                className="mt-0.5 size-4 shrink-0 text-care-primary"
                aria-hidden="true"
              />
              <div>
                <dt className="text-xs text-care-muted">Clinic</dt>
                <dd className="text-care-text">{doctor.clinicAffiliation}</dd>
              </div>
            </div>
          )}
          {doctor.city && (
            <div className="flex items-start gap-2.5">
              <MapPin
                className="mt-0.5 size-4 shrink-0 text-care-primary"
                aria-hidden="true"
              />
              <div>
                <dt className="text-xs text-care-muted">City</dt>
                <dd className="text-care-text">{doctor.city}</dd>
              </div>
            </div>
          )}
          <div className="flex items-start gap-2.5">
            <CalendarDays
              className="mt-0.5 size-4 shrink-0 text-care-primary"
              aria-hidden="true"
            />
            <div>
              <dt className="text-xs text-care-muted">Consultation fee</dt>
              <dd className="font-semibold text-care-text">
                {doctor.consultationFeeBdt === null
                  ? "Not listed"
                  : formatFee(doctor.consultationFeeBdt)}
              </dd>
            </div>
          </div>
        </dl>
      </div>
    </motion.article>
  )
}

function BookingPanel({
  doctor,
  shouldReduceMotion,
}: {
  doctor: DoctorProfile
  shouldReduceMotion: boolean
}) {
  const router = useRouter()
  const {
    data: session,
    isPending: isSessionLoading,
  } = useSession()

  const [reloadKey, setReloadKey] = useState(0)
  const [slotsState, setSlotsState] = useState<SlotsState>({ status: "loading" })
  const [modeFilter, setModeFilter] = useState<ModeFilter>("ALL")
  const [selectedDate, setSelectedDate] = useState<string | null>(null)
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null)
  const [submitState, setSubmitState] = useState<SubmitState>("idle")
  const [bookingError, setBookingError] = useState<string | null>(null)

  useEffect(() => {
    let active = true

    async function load() {
      try {
        const slots = await fetchAvailableSlots(doctor.id)
        if (active) setSlotsState({ status: "ready", slots })
      } catch (error) {
        if (!active) return
        setSlotsState({ status: "error" })
        toast.error(
          error instanceof Error
            ? error.message
            : "Could not load available slots. Please try again."
        )
      }
    }

    void load()
    return () => {
      active = false
    }
  }, [doctor.id, reloadKey])

  function reloadSlots() {
    setSlotsState({ status: "loading" })
    setReloadKey((value) => value + 1)
  }

  const slots = useMemo(
    () => (slotsState.status === "ready" ? slotsState.slots : EMPTY_SLOTS),
    [slotsState]
  )

  const availableModes = useMemo(() => {
    const modes = new Set<ConsultationMode>()
    for (const slot of slots) {
      if (slot.isAvailable) modes.add(slot.mode)
    }
    return Array.from(modes)
  }, [slots])

  // Ignore a filter that no longer has any available slots after a refresh.
  const effectiveMode: ModeFilter =
    modeFilter === "ALL" || availableModes.includes(modeFilter)
      ? modeFilter
      : "ALL"

  const modeFilteredSlots = useMemo(
    () =>
      effectiveMode === "ALL"
        ? slots
        : slots.filter((slot) => slot.mode === effectiveMode),
    [slots, effectiveMode]
  )

  const availableDates = useMemo(
    () =>
      Array.from(
        new Set(
          modeFilteredSlots
            .filter((slot) => slot.isAvailable)
            .map((slot) => slot.date)
        )
      ).sort(),
    [modeFilteredSlots]
  )

  const effectiveDate =
    selectedDate && availableDates.includes(selectedDate)
      ? selectedDate
      : (availableDates[0] ?? null)

  const dateSlots = useMemo(
    () =>
      modeFilteredSlots
        .filter((slot) => slot.date === effectiveDate)
        .sort((a, b) => a.startTime.localeCompare(b.startTime)),
    [modeFilteredSlots, effectiveDate]
  )

  const selectedSlot =
    dateSlots.find((slot) => slot.id === selectedSlotId && slot.isAvailable) ??
    null

  const unavailableCount = dateSlots.filter((slot) => !slot.isAvailable).length

  const modeOptions: ModeFilter[] =
    availableModes.length > 1 ? ["ALL", ...availableModes] : availableModes

  function selectMode(mode: ModeFilter) {
    setModeFilter(mode)
    setSelectedSlotId(null)
    setBookingError(null)
    setSubmitState("idle")
  }

  function selectDate(date: string) {
    setSelectedDate(date)
    setSelectedSlotId(null)
    setBookingError(null)
    setSubmitState("idle")
  }

  function selectSlot(slot: AvailableSlot) {
    setSelectedSlotId(slot.id)
    setBookingError(null)
    setSubmitState("idle")
  }

  async function handleContinueToPayment() {
    if (!selectedSlot) return
    setBookingError(null)

    if (isSessionLoading) {
      toast.info("Checking your sign-in status. Please try again in a moment.")
      return
    }
    if (!session?.user) {
      toast.error("Please sign in to book an appointment.")
      router.push("/login")
      return
    }

    setSubmitState("submitting")
    try {
      const result = await createBooking({
        slotId: selectedSlot.id,
        consultationMode: selectedSlot.mode,
      })
      setSubmitState("success")
      toast.success("Booking created. Redirecting to secure payment...")
      window.location.assign(result.checkoutUrl)
    } catch (error) {
      const message =
        error instanceof Error
          ? error.message
          : "Could not start your booking. Please try again."
      setBookingError(message)
      setSubmitState("error")
      toast.error(message)
      if (
        error instanceof BookingApiError &&
        (error.status === 409 || error.status === 404)
      ) {
        setSelectedSlotId(null)
        reloadSlots()
      }
    }
  }

  const feedbackVariants = shouldReduceMotion
    ? reducedOverlayVariants
    : overlayVariants

  return (
    <motion.section
      variants={cardRevealVariants}
      initial="hidden"
      whileInView="visible"
      viewport={MOTION_VIEWPORT_CARD}
      transition={MOTION_REVEAL_TRANSITION}
      aria-labelledby="booking-section-heading"
      className="h-full rounded-2xl border border-care-border bg-care-surface p-6 shadow-sm sm:p-8"
    >
      <motion.div
        variants={fadeUpVariants}
        initial="hidden"
        whileInView="visible"
        viewport={MOTION_VIEWPORT_ONCE}
      >
        <h2
          id="booking-section-heading"
          className="text-xl font-semibold tracking-tight text-care-text sm:text-2xl"
        >
          Book a consultation
        </h2>
        <p className="mt-1 text-sm text-care-muted">
          Choose a consultation mode, date, and available time slot.
        </p>
      </motion.div>

      <AnimatePresence mode="wait" initial={false}>
        {slotsState.status === "loading" && (
          <motion.div
            key="slots-loading"
            variants={feedbackVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            role="status"
            aria-live="polite"
            className="mt-6 flex items-center gap-3 rounded-xl border border-care-border bg-care-background p-5 text-sm text-care-muted"
          >
            <Loader2
              className="size-4 shrink-0 animate-spin text-care-primary motion-reduce:animate-none"
              aria-hidden="true"
            />
            Loading available slots...
          </motion.div>
        )}

        {slotsState.status === "error" && (
          <motion.div
            key="slots-error"
            variants={feedbackVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="mt-6 rounded-xl border border-care-border bg-care-background p-6 text-center"
          >
            <AlertCircle
              className="mx-auto size-6 text-care-primary"
              aria-hidden="true"
            />
            <p className="mt-3 text-sm font-medium text-care-text">
              Could not load available slots
            </p>
            <p className="mt-1 text-sm text-care-muted">
              Please try again to see the latest schedule.
            </p>
            <motion.button
              type="button"
              onClick={reloadSlots}
              whileHover={shouldReduceMotion ? undefined : MOTION_INTERACTION_HOVER}
              whileTap={shouldReduceMotion ? undefined : MOTION_INTERACTION_TAP}
              className={cn(
                actionClassName,
                "mt-4 border border-care-border bg-care-surface text-care-text hover:bg-care-accent"
              )}
            >
              <RefreshCw className="size-4" aria-hidden="true" />
              Try again
            </motion.button>
          </motion.div>
        )}

        {slotsState.status === "ready" && slots.length === 0 && (
          <motion.div
            key="slots-empty"
            variants={feedbackVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="mt-6 rounded-xl border border-care-border bg-care-background p-6 text-center"
          >
            <CalendarDays
              className="mx-auto size-6 text-care-primary"
              aria-hidden="true"
            />
            <p className="mt-3 text-sm font-medium text-care-text">
              No available slots right now
            </p>
            <p className="mt-1 text-sm text-care-muted">
              This specialist has no open consultation times at the moment.
              Please check back later or browse other specialists.
            </p>
            <MotionLink
              href="/find-specialists"
              whileHover={shouldReduceMotion ? undefined : MOTION_INTERACTION_HOVER}
              whileTap={shouldReduceMotion ? undefined : MOTION_INTERACTION_TAP}
              className={cn(
                actionClassName,
                "mt-4 border border-care-border bg-care-surface text-care-text hover:bg-care-accent"
              )}
            >
              Browse other specialists
            </MotionLink>
          </motion.div>
        )}

        {slotsState.status === "ready" && slots.length > 0 && (
          <motion.div
            key="slots-content"
            variants={feedbackVariants}
            initial="hidden"
            animate="visible"
            exit="exit"
            className="mt-6 space-y-7"
          >
            {modeOptions.length > 0 && (
              <div>
                <p
                  id="consultation-mode-label"
                  className="text-sm font-medium text-care-text"
                >
                  Consultation mode
                </p>
                <div
                  role="group"
                  aria-labelledby="consultation-mode-label"
                  className="mt-3 flex flex-wrap gap-2.5"
                >
                  {modeOptions.map((mode, index) => {
                    const isActive = effectiveMode === mode
                    return (
                      <motion.button
                        key={mode}
                        type="button"
                        initial="hidden"
                        whileInView="visible"
                        viewport={MOTION_VIEWPORT_CARD}
                        transition={{
                          ...MOTION_REVEAL_TRANSITION,
                          delay: shouldReduceMotion
                            ? 0
                            : getStaggerDelay(index),
                        }}
                        whileHover={
                          shouldReduceMotion ? undefined : MOTION_INTERACTION_HOVER
                        }
                        whileTap={
                          shouldReduceMotion ? undefined : MOTION_INTERACTION_TAP
                        }
                        aria-pressed={isActive}
                        onClick={() => selectMode(mode)}
                        className={cn(
                          "inline-flex min-h-10 items-center gap-2 rounded-xl border px-4 py-2 text-sm font-medium transition-[border-color,background-color,color] motion-reduce:transition-none",
                          isActive
                            ? "border-care-primary bg-care-primary text-care-on-primary"
                            : "border-care-border bg-care-background text-care-text hover:border-care-primary/50"
                        )}
                      >
                        {mode === "ONLINE" ? (
                          <Video className="size-4" aria-hidden="true" />
                        ) : mode === "IN_PERSON" ? (
                          <Building2 className="size-4" aria-hidden="true" />
                        ) : null}
                        {mode === "ALL" ? "All modes" : formatMode(mode)}
                      </motion.button>
                    )
                  })}
                </div>
              </div>
            )}

            <div>
              <p
                id="available-date-label"
                className="text-sm font-medium text-care-text"
              >
                Available date
              </p>
              {availableDates.length > 0 ? (
                <div
                  role="group"
                  aria-labelledby="available-date-label"
                  className="mt-3 grid grid-cols-2 gap-2.5 sm:grid-cols-3 lg:grid-cols-4"
                >
                  {availableDates.map((date, index) => {
                    const isActive = date === effectiveDate
                    return (
                      <motion.button
                        key={date}
                        type="button"
                        initial="hidden"
                        whileInView="visible"
                        viewport={MOTION_VIEWPORT_CARD}
                        transition={{
                          ...MOTION_REVEAL_TRANSITION,
                          delay: shouldReduceMotion
                            ? 0
                            : getStaggerDelay(index),
                        }}
                        whileHover={
                          shouldReduceMotion ? undefined : MOTION_INTERACTION_HOVER
                        }
                        whileTap={
                          shouldReduceMotion ? undefined : MOTION_INTERACTION_TAP
                        }
                        aria-pressed={isActive}
                        onClick={() => selectDate(date)}
                        className={cn(
                          "min-h-12 rounded-xl border px-3 py-2 text-sm font-medium transition-[border-color,background-color,color] motion-reduce:transition-none",
                          isActive
                            ? "border-care-primary bg-care-primary text-care-on-primary"
                            : "border-care-border bg-care-background text-care-text hover:border-care-primary/50"
                        )}
                      >
                        {formatDateLabel(date)}
                      </motion.button>
                    )
                  })}
                </div>
              ) : (
                <p className="mt-3 rounded-xl border border-care-border bg-care-background p-4 text-sm text-care-muted">
                  No open slots for this mode. Choose another mode above.
                </p>
              )}
            </div>

            {effectiveDate && (
              <div>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <p
                    id="time-slot-label"
                    className="text-sm font-medium text-care-text"
                  >
                    Time slot
                  </p>
                  {unavailableCount > 0 && (
                    <p className="text-xs text-care-muted">
                      {unavailableCount} booked{" "}
                      {unavailableCount === 1 ? "slot" : "slots"}
                    </p>
                  )}
                </div>
                <div
                  role="group"
                  aria-labelledby="time-slot-label"
                  className="mt-3 grid grid-cols-1 gap-2.5 sm:grid-cols-2"
                >
                  {dateSlots.map((slot, index) => {
                    const isSelected = selectedSlot?.id === slot.id
                    const isUnavailable = !slot.isAvailable
                    return (
                      <motion.button
                        key={slot.id}
                        type="button"
                        disabled={isUnavailable}
                        initial="hidden"
                        whileInView="visible"
                        viewport={MOTION_VIEWPORT_CARD}
                        transition={{
                          ...MOTION_REVEAL_TRANSITION,
                          delay: shouldReduceMotion
                            ? 0
                            : getStaggerDelay(index),
                        }}
                        whileHover={
                          shouldReduceMotion || isUnavailable
                            ? undefined
                            : MOTION_INTERACTION_HOVER
                        }
                        whileTap={
                          shouldReduceMotion || isUnavailable
                            ? undefined
                            : MOTION_INTERACTION_TAP
                        }
                        aria-pressed={!isUnavailable && isSelected}
                        onClick={() => selectSlot(slot)}
                        className={cn(
                          "flex min-h-16 flex-col justify-center rounded-xl border px-4 py-3 text-left transition-[border-color,background-color,color] motion-reduce:transition-none",
                          isUnavailable
                            ? "cursor-not-allowed border-care-border bg-care-background opacity-65"
                            : isSelected
                              ? "border-care-primary bg-care-primary text-care-on-primary"
                              : "border-care-border bg-care-background text-care-text hover:border-care-primary/50"
                        )}
                      >
                        <span className="inline-flex items-center gap-1.5 text-sm font-semibold">
                          <Clock className="size-3.5" aria-hidden="true" />
                          {slot.startTime} – {slot.endTime}
                        </span>
                        <span
                          className={cn(
                            "mt-1 text-xs",
                            isSelected ? "text-care-on-primary/90" : "text-care-muted"
                          )}
                        >
                          {isUnavailable
                            ? "Booked"
                            : `${formatMode(slot.mode)} · ${formatFee(slot.consultationFeeBdt)}`}
                        </span>
                      </motion.button>
                    )
                  })}
                </div>
              </div>
            )}

            <motion.div
              variants={scaleInVariants}
              initial="hidden"
              whileInView="visible"
              viewport={MOTION_VIEWPORT_ONCE}
              className="rounded-xl border border-care-border bg-care-background p-5"
            >
              <h3 className="text-sm font-semibold text-care-text">
                Booking summary
              </h3>
              <dl className="mt-3 space-y-2 text-sm">
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-care-muted">Specialist</dt>
                  <dd className="text-right font-medium text-care-text">
                    {doctor.name}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-care-muted">Consultation mode</dt>
                  <dd className="text-right font-medium text-care-text">
                    {selectedSlot ? formatMode(selectedSlot.mode) : "Select a slot"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-care-muted">Date</dt>
                  <dd className="text-right font-medium text-care-text">
                    {selectedSlot
                      ? formatDateLabel(selectedSlot.date)
                      : "Select a slot"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="text-care-muted">Time</dt>
                  <dd className="text-right font-medium text-care-text">
                    {selectedSlot
                      ? `${selectedSlot.startTime} – ${selectedSlot.endTime}`
                      : "Select a slot"}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3 border-t border-care-border pt-2">
                  <dt className="font-medium text-care-text">Consultation fee</dt>
                  <dd className="font-semibold text-care-text">
                    {selectedSlot
                      ? formatFee(selectedSlot.consultationFeeBdt)
                      : doctor.consultationFeeBdt === null
                        ? "Not listed"
                        : formatFee(doctor.consultationFeeBdt)}
                  </dd>
                </div>
                <div className="flex items-center justify-between gap-3">
                  <dt className="font-medium text-care-text">Total</dt>
                  <dd className="text-base font-semibold text-care-primary">
                    {selectedSlot
                      ? formatFee(selectedSlot.consultationFeeBdt)
                      : "—"}
                  </dd>
                </div>
              </dl>
            </motion.div>

            <AnimatePresence initial={false}>
              {submitState === "success" && (
                <motion.div
                  variants={fadeInVariants}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  role="status"
                  className="flex items-center gap-2 rounded-xl border border-care-primary/40 bg-care-secondary px-4 py-3 text-sm text-care-text"
                >
                  <CheckCircle2
                    className="size-4 shrink-0 text-care-primary"
                    aria-hidden="true"
                  />
                  Booking created. Redirecting to secure payment...
                </motion.div>
              )}
              {submitState === "error" && bookingError && (
                <motion.div
                  variants={fadeInVariants}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                  role="alert"
                  className="flex items-center gap-2 rounded-xl border border-destructive/40 bg-destructive/10 px-4 py-3 text-sm text-care-text"
                >
                  <AlertCircle
                    className="size-4 shrink-0 text-destructive"
                    aria-hidden="true"
                  />
                  {bookingError}
                </motion.div>
              )}
            </AnimatePresence>

            <motion.button
              type="button"
              disabled={!selectedSlot || submitState === "submitting"}
              onClick={handleContinueToPayment}
              whileHover={
                shouldReduceMotion || !selectedSlot || submitState === "submitting"
                  ? undefined
                  : MOTION_INTERACTION_HOVER
              }
              whileTap={
                shouldReduceMotion || !selectedSlot || submitState === "submitting"
                  ? undefined
                  : MOTION_INTERACTION_TAP
              }
              className={cn(
                buttonVariants({ variant: "default", size: "lg" }),
                "h-11 w-full bg-care-primary text-care-on-primary hover:bg-care-primary-hover"
              )}
            >
              {submitState === "submitting" ? (
                <>
                  <Loader2
                    className="size-4 animate-spin motion-reduce:animate-none"
                    aria-hidden="true"
                  />
                  Creating your booking...
                </>
              ) : (
                "Continue to Payment"
              )}
            </motion.button>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.section>
  )
}

export default function DoctorProfileView({
  loadState,
  doctor,
  doctorId,
}: DoctorProfileViewProps) {
  const shouldReduceMotion = Boolean(useReducedMotion())

  if (loadState !== "ready" || !doctor) {
    return (
      <StatusPanel
        kind={loadState === "ready" ? "error" : loadState}
        doctorId={doctorId}
        shouldReduceMotion={shouldReduceMotion}
      />
    )
  }

  return (
    <main className="bg-care-background">
      <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 sm:py-14 lg:px-8">
        <motion.div
          variants={fadeUpVariants}
          initial="hidden"
          animate="visible"
          className="mb-8"
        >
          <MotionLink
            href="/find-specialists"
            whileHover={shouldReduceMotion ? undefined : MOTION_INTERACTION_HOVER}
            whileTap={shouldReduceMotion ? undefined : MOTION_INTERACTION_TAP}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-care-primary hover:underline"
          >
            <ArrowLeft className="size-4" aria-hidden="true" />
            Back to Find Specialists
          </MotionLink>
          <h1 className="mt-4 text-2xl font-semibold tracking-tight text-care-text sm:text-3xl">
            {doctor.name}
          </h1>
        </motion.div>

        <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-5">
          <div className="lg:col-span-2">
            <DoctorInfoCard
              doctor={doctor}
              shouldReduceMotion={shouldReduceMotion}
            />
          </div>
          <div className="lg:col-span-3">
            <BookingPanel
              doctor={doctor}
              shouldReduceMotion={shouldReduceMotion}
            />
          </div>
        </div>
      </div>
    </main>
  )
}
