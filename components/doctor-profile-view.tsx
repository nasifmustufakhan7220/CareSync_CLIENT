"use client"

import { useEffect, useMemo, useRef, useState } from "react"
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

import DefaultAvatar from "@/components/default-avatar"
import DoctorReviews from "@/components/doctor-reviews"
import { buttonVariants } from "@/components/ui/button"
import {
  BookingApiError,
  createBooking,
  fetchAvailableSlots,
} from "@/lib/api/doctor-profile"
import { startPayment } from "@/lib/api/payments"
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

const MotionLink = motion.create(Link)

// Matches the care-* input styling used in this panel.
const fieldClassName =
  "w-full rounded-xl border border-care-border bg-care-background px-4 py-3 text-sm text-care-text placeholder:text-care-muted transition-[border-color,box-shadow] motion-reduce:transition-none focus-visible:border-care-primary focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-care-primary/30 disabled:opacity-60"
const EMPTY_SLOTS: AvailableSlot[] = []

const actionClassName =
  "inline-flex items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-sm font-semibold transition-colors motion-reduce:transition-none"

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
            className="relative size-24 overflow-hidden rounded-2xl border border-care-border bg-care-surface shadow-sm"
            aria-hidden="true"
          >
            <DefaultAvatar className="size-full" />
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
                ({doctor.reviewCount} {doctor.reviewCount === 1 ? "review" : "reviews"})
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
  const [selectedSlotId, setSelectedSlotId] = useState<string | null>(null)
  // Booking details shown in the form (UI only for now: the booking API does not
  // accept these fields yet, so they are not sent anywhere).
  const [contactPhone, setContactPhone] = useState("")
  const [symptoms, setSymptoms] = useState("")
  const [medicalHistory, setMedicalHistory] = useState("")
  const [submitState, setSubmitState] = useState<SubmitState>("idle")
  // Updates instantly (unlike state), so a fast double-click cannot send two bookings.
  const isSubmittingRef = useRef(false)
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

  // Every returned slot, in date then start-time order (the API already sorts;
  // sorting again keeps the list stable if that ever changes).
  const slots = useMemo(
    () =>
      slotsState.status === "ready"
        ? [...slotsState.slots].sort(
            (a, b) =>
              a.date.localeCompare(b.date) || a.startTime.localeCompare(b.startTime)
          )
        : EMPTY_SLOTS,
    [slotsState]
  )

  // Only an available slot can stay selected (for example after a refresh).
  const selectedSlot =
    slots.find((slot) => slot.id === selectedSlotId && slot.isAvailable) ?? null

  // The button is enabled as soon as a slot is selected. Contact Phone and
  // Primary Symptoms / Reason for Visit are checked when it is clicked.
  const hasPhone = contactPhone.trim().length > 0
  const hasSymptoms = symptoms.trim().length > 0
  const canContinue =
    Boolean(selectedSlot) && submitState !== "submitting" && submitState !== "success"

  const headerFee = selectedSlot
    ? selectedSlot.consultationFeeBdt
    : doctor.consultationFeeBdt

  function selectSlot(slot: AvailableSlot) {
    if (!slot.isAvailable) return
    setSelectedSlotId(slot.id)
    setBookingError(null)
    setSubmitState("idle")
  }

  async function handleContinueToPayment() {
    if (!selectedSlot || isSubmittingRef.current) return
    setBookingError(null)

    if (!hasPhone || !hasSymptoms) {
      const message = "Please enter your contact phone and primary symptoms to continue."
      setBookingError(message)
      setSubmitState("error")
      toast.error(message)
      return
    }

    if (isSessionLoading) {
      toast.info("Checking your sign-in status. Please try again in a moment.")
      return
    }
    if (!session?.user) {
      toast.error("Please sign in to book an appointment.")
      router.push("/login")
      return
    }

    isSubmittingRef.current = true
    setSubmitState("submitting")
    try {
      const booking = await createBooking(session.user.id, {
        slotId: selectedSlot.id,
        consultationMode: selectedSlot.mode,
        contactPhone,
        symptoms,
        medicalHistory,
      })
      setSubmitState("success")
      setReloadKey((value) => value + 1)
      try {
        const checkoutUrl = await startPayment(booking.appointmentId, session.user.id)
        toast.success("Booking created. Redirecting to secure payment...")
        window.location.assign(checkoutUrl)
      } catch (error) {
        // The booking is saved, so only the payment has to be tried again.
        const reason = error instanceof Error ? error.message : "Could not start the payment."
        toast.warning(`Booking created, but payment did not start. ${reason}`)
        router.push("/dashboard/patient/my-appointments")
      }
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
    } finally {
      // Request finished (success or error): allow the next attempt.
      isSubmittingRef.current = false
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
        <div className="flex items-start justify-between gap-4 border-b border-care-border pb-5">
          <div>
            <h2
              id="booking-section-heading"
              className="text-xl font-semibold tracking-tight text-care-text sm:text-2xl"
            >
              Book Consultation Slot
            </h2>
            <p className="mt-1 text-sm text-care-muted">
              Choose an available date and time.
            </p>
          </div>
          {headerFee !== null && (
            <p className="shrink-0 text-lg font-semibold text-care-primary sm:text-xl">
              {formatFee(headerFee)}
            </p>
          )}
        </div>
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
            <div>
              <p
                id="slot-list-label"
                className="text-sm font-medium text-care-text"
              >
                Select Available Date &amp; Time
              </p>
              <div
                role="group"
                aria-labelledby="slot-list-label"
                className="mt-3 max-h-88 space-y-2.5 overflow-y-auto overscroll-contain p-1"
              >
                {slots.map((slot, index) => {
                  const isSelected = selectedSlot?.id === slot.id
                  const isUnavailable = !slot.isAvailable
                  return (
                    <motion.button
                      key={slot.id}
                      type="button"
                      disabled={isUnavailable}
                      initial="hidden"
                      animate="visible"
                      variants={fadeUpVariants}
                      transition={{
                        ...MOTION_REVEAL_TRANSITION,
                        delay: shouldReduceMotion
                          ? 0
                          : getStaggerDelay(Math.min(index, 6)),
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
                      aria-label={`${formatDateLabel(slot.date)}, ${slot.startTime} to ${slot.endTime}, ${formatMode(slot.mode)}, ${formatFee(slot.consultationFeeBdt)}, ${isUnavailable ? "booked" : "available"}`}
                      onClick={() => selectSlot(slot)}
                      className={cn(
                        "flex w-full items-center justify-between gap-3 rounded-xl border px-4 py-3 text-left transition-[border-color,background-color,box-shadow] motion-reduce:transition-none focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-care-primary/50",
                        isUnavailable
                          ? "cursor-not-allowed border-care-border bg-care-background opacity-60"
                          : isSelected
                            ? "border-care-primary bg-care-secondary shadow-sm ring-1 ring-care-primary"
                            : "border-care-border bg-care-surface hover:border-care-primary/50"
                      )}
                    >
                      <span className="min-w-0">
                        <span className="flex flex-wrap items-center gap-x-3 gap-y-1 text-sm">
                          <span className="inline-flex items-center gap-1.5 font-semibold text-care-text">
                            <CalendarDays
                              className="size-3.5 text-care-primary"
                              aria-hidden="true"
                            />
                            {formatDateLabel(slot.date)}
                          </span>
                          <span className="inline-flex items-center gap-1.5 text-care-muted">
                            <Clock className="size-3.5" aria-hidden="true" />
                            {slot.startTime} – {slot.endTime}
                          </span>
                        </span>
                        <span className="mt-2 flex flex-wrap items-center gap-2 text-xs">
                          <span
                            className={cn(
                              "inline-flex items-center gap-1 rounded-md px-2 py-0.5 font-medium",
                              isUnavailable
                                ? "bg-care-background text-care-muted"
                                : "bg-care-accent text-care-primary"
                            )}
                          >
                            {slot.mode === "ONLINE" ? (
                              <Video className="size-3.5" aria-hidden="true" />
                            ) : (
                              <Building2 className="size-3.5" aria-hidden="true" />
                            )}
                            {formatMode(slot.mode)}
                          </span>
                          <span
                            className={cn(
                              "font-semibold",
                              isUnavailable ? "text-care-muted" : "text-care-primary"
                            )}
                          >
                            {formatFee(slot.consultationFeeBdt)}
                          </span>
                        </span>
                      </span>
                      <span
                        className={cn(
                          "shrink-0 rounded-full border px-2.5 py-0.5 text-xs font-medium",
                          isUnavailable
                            ? "border-destructive/30 bg-destructive/10 text-destructive"
                            : "border-care-primary/30 bg-care-secondary text-care-primary"
                        )}
                      >
                        {isUnavailable ? "Booked" : "Available"}
                      </span>
                    </motion.button>
                  )
                })}
              </div>
            </div>

            <div className="space-y-5">
              <div>
                <label
                  htmlFor="booking-contact-phone"
                  className="text-sm font-medium text-care-text"
                >
                  Contact Phone
                </label>
                <input
                  id="booking-contact-phone"
                  type="tel"
                  inputMode="tel"
                  autoComplete="tel"
                  placeholder="+88017..."
                  value={contactPhone}
                  onChange={(event) => setContactPhone(event.target.value)}
                  disabled={submitState === "submitting"}
                  className={cn(fieldClassName, "mt-2")}
                />
              </div>

              <div>
                <label
                  htmlFor="booking-symptoms"
                  className="text-sm font-medium text-care-text"
                >
                  Primary Symptoms / Reason for Visit{" "}
                  <span className="text-destructive" aria-hidden="true">
                    *
                  </span>
                </label>
                <textarea
                  id="booking-symptoms"
                  rows={4}
                  required
                  aria-required="true"
                  placeholder="Describe your symptoms, duration, and key concerns..."
                  value={symptoms}
                  onChange={(event) => setSymptoms(event.target.value)}
                  disabled={submitState === "submitting"}
                  className={cn(fieldClassName, "mt-2 resize-y")}
                />
              </div>

              <div>
                <label
                  htmlFor="booking-medical-history"
                  className="text-sm font-medium text-care-text"
                >
                  Relevant Medical History (Optional)
                </label>
                <input
                  id="booking-medical-history"
                  type="text"
                  placeholder="Allergies, current medications, chronic conditions..."
                  value={medicalHistory}
                  onChange={(event) => setMedicalHistory(event.target.value)}
                  disabled={submitState === "submitting"}
                  className={cn(fieldClassName, "mt-2")}
                />
              </div>
            </div>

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
              disabled={!canContinue}
              onClick={handleContinueToPayment}
              whileHover={
                shouldReduceMotion || !canContinue
                  ? undefined
                  : MOTION_INTERACTION_HOVER
              }
              whileTap={
                shouldReduceMotion || !canContinue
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

        <DoctorReviews doctorId={doctor.id} />
      </div>
    </main>
  )
}
