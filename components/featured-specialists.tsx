"use client"

import Image from "next/image"
import Link from "next/link"
import { motion, useReducedMotion } from "motion/react"
import { ArrowRight, BadgeCheck, MapPin, Star, Stethoscope } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import { getTopFeaturedMedicalSpecialistsHandler } from "@/lib/server/top-featured"
import type { FeaturedSpecialistsProps } from "@/lib/types"
import type { FeaturedMedicalSpecialist } from "@/lib/validation/featured-specialists.schema"
import {
  avatarRevealVariants,
  cardRevealVariants,
  fadeInVariants,
  fadeUpVariants,
  getStaggerDelay,
  MOTION_AVATAR_HOVER,
  MOTION_CARD_HOVER,
  MOTION_CARD_TAP,
  MOTION_EASE,
  MOTION_DURATION,
  MOTION_INTERACTION_HOVER,
  MOTION_INTERACTION_TAP,
  MOTION_REVEAL_TRANSITION,
  MOTION_VIEWPORT_CARD,
  MOTION_VIEWPORT_ONCE,
  sectionRevealVariants,
} from "@/lib/motion"
import { cn } from "@/lib/utils"
import { useEffect, useState } from "react"

const MotionLink = motion.create(Link)

type DoctorAvatarProps = {
  doctor: FeaturedMedicalSpecialist
  shouldReduceMotion: boolean
}

type DoctorCardProps = DoctorAvatarProps & {
  index: number
}

// Turn a doctor's name into initials for the fallback avatar.
function getInitials(fullName: string): string {
  const parts = fullName
    .replace(/^Dr\.\s*/i, "")
    .trim()
    .split(/\s+/)
  const first = parts[0]?.[0] ?? ""
  const last = parts.length > 1 ? parts[parts.length - 1][0] : ""
  return (first + last).toUpperCase()
}

function DoctorAvatar({ doctor, shouldReduceMotion }: DoctorAvatarProps) {
  const hoverProps = shouldReduceMotion ? undefined : MOTION_AVATAR_HOVER

  return (
    <div className="relative flex aspect-video w-full items-center justify-center overflow-hidden bg-linear-to-br from-care-accent to-care-secondary">
      <div
        aria-hidden="true"
        className="absolute -top-8 -right-8 size-28 rounded-full bg-care-surface/50"
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-10 -left-6 size-24 rounded-full bg-care-surface/35"
      />

      {/* The visual reveals with the card, then zooms gently on direct hover. */}
      {doctor.imageUrl ? (
        <motion.div
          variants={avatarRevealVariants}
          whileHover={hoverProps}
          className="absolute inset-0"
        >
          <Image
            src={doctor.imageUrl}
            alt={doctor.name}
            fill
            sizes="(max-width: 640px) 90vw, (max-width: 1024px) 45vw, 30vw"
            className="object-cover"
          />
        </motion.div>
      ) : (
        <motion.div
          variants={avatarRevealVariants}
          whileHover={hoverProps}
          className="relative flex size-16 items-center justify-center rounded-2xl border border-care-border bg-care-surface text-xl font-semibold text-care-primary shadow-sm"
        >
          {getInitials(doctor.name)}
        </motion.div>
      )}

      <span className="absolute top-3 left-3 inline-flex items-center gap-1 rounded-full bg-care-surface/90 px-2.5 py-1 text-xs font-medium text-care-primary">
        <Stethoscope className="size-3.5" aria-hidden="true" />
        {doctor.specialtyTitle ?? doctor.department ?? "Medical Specialist"}
      </span>

      <span className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-full border border-care-border bg-care-surface px-2.5 py-1 text-xs font-semibold text-care-primary">
        <BadgeCheck className="size-3.5" aria-hidden="true" />
        Verified
      </span>
    </div>
  )
}

function DoctorCard({ doctor, index, shouldReduceMotion }: DoctorCardProps) {
  const specialty = doctor.specialtyTitle ?? doctor.department

  return (
    <motion.article
      // Explicit initial/whileInView on the card itself: string gesture labels on a
      // parent would otherwise block Motion v15 variant inheritance (AGENTS.md §11.3.A2).
      variants={cardRevealVariants}
      initial="hidden"
      whileInView="visible"
      viewport={MOTION_VIEWPORT_CARD}
      transition={{
        ...MOTION_REVEAL_TRANSITION,
        delay: shouldReduceMotion ? 0 : getStaggerDelay(index),
      }}
      whileHover={shouldReduceMotion ? undefined : MOTION_CARD_HOVER}
      whileTap={shouldReduceMotion ? undefined : MOTION_CARD_TAP}
      style={{
        transitionDuration: `${MOTION_DURATION.fast}s`,
        transitionTimingFunction: `cubic-bezier(${MOTION_EASE.join(", ")})`,
      }}
      className="flex h-full flex-col overflow-hidden rounded-2xl border border-care-border bg-care-surface shadow-sm transition-[box-shadow,border-color] hover:border-care-primary/40 hover:shadow-lg motion-reduce:transition-none"
    >
      <DoctorAvatar doctor={doctor} shouldReduceMotion={shouldReduceMotion} />

      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-semibold tracking-tight text-care-text">
          {doctor.name}
        </h3>
        {specialty && (
          <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-care-muted">
            <Stethoscope
              className="size-3.5 text-care-primary"
              aria-hidden="true"
            />
            {specialty}
          </p>
        )}
        {doctor.department && doctor.specialtyTitle && (
          <p className="mt-1 text-xs text-care-muted">{doctor.department}</p>
        )}
        {doctor.clinicAffiliation && (
          <p className="mt-2 text-sm text-care-muted">
            {doctor.clinicAffiliation}
          </p>
        )}

        {doctor.experienceYears !== null && (
          <p className="mt-2 text-xs text-care-muted">
            {doctor.experienceYears} years of experience
          </p>
        )}

        <div className="mt-4 flex flex-wrap items-center gap-x-2 gap-y-1 text-sm">
          <span className="inline-flex items-center gap-1.5 font-semibold text-care-text">
            <Star
              className="size-4 fill-amber-500 text-amber-500"
              aria-hidden="true"
            />
            {doctor.rating.toFixed(1)}
          </span>
          <span className="text-care-muted">({doctor.reviewCount} reviews)</span>
        </div>

        {doctor.city && (
          <div className="mt-3 flex items-center gap-1.5 text-xs text-care-muted">
            <MapPin
              className="size-3.5 shrink-0 text-care-primary"
              aria-hidden="true"
            />
            <span>{doctor.city}</span>
          </div>
        )}

        <div className="mt-auto border-t border-care-border pt-4">
          <div className="flex items-baseline justify-between gap-2">
            <span className="text-sm text-care-muted">Consultation fee</span>
            <span className="font-semibold text-care-text">
              {doctor.consultationFeeBdt === null
                ? "Not listed"
                : `BDT ${doctor.consultationFeeBdt.toLocaleString("en-US")}`}
            </span>
          </div>

          <MotionLink
            href={`/all-doctors/${doctor.id}`}
            whileHover={
              shouldReduceMotion ? undefined : MOTION_INTERACTION_HOVER
            }
            whileTap={shouldReduceMotion ? undefined : MOTION_INTERACTION_TAP}
            className={cn(
              buttonVariants({ variant: "outline", size: "sm" }),
              "mt-4 w-full border-care-border bg-care-background text-care-text hover:bg-care-accent hover:text-care-primary"
            )}
          >
            View Profile
          </MotionLink>
        </div>
      </div>
    </motion.article>
  )
}

export default function FeaturedSpecialists({
  limit = 6,
}: FeaturedSpecialistsProps) {
  const [featuredDoctors, setFeaturedDoctors] = useState<
    FeaturedMedicalSpecialist[]
  >([]);
  const [isLoading, setIsLoading] = useState(true)
  const [hasError, setHasError] = useState(false)

  useEffect(() => {
    let isActive = true

    const loadFeaturedDoctors = async () => {
      try {
        const doctors = await getTopFeaturedMedicalSpecialistsHandler()
        if (isActive) setFeaturedDoctors(doctors)
      } catch {
        if (isActive) setHasError(true)
      } finally {
        if (isActive) setIsLoading(false)
      }
    }

    void loadFeaturedDoctors()

    return () => {
      isActive = false
    }
  }, [])

  const shouldReduceMotion = Boolean(useReducedMotion())
  const visibleFeaturedDoctors = featuredDoctors.slice(
    0,
    Math.max(0, Math.min(limit, 6))
  )

  return (
    <section
      aria-labelledby="featured-specialists-heading"
      className="border-b border-care-border bg-care-background py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          variants={sectionRevealVariants}
          initial="hidden"
          whileInView="visible"
          viewport={MOTION_VIEWPORT_ONCE}
          className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between"
        >
          <div>
            <span className="inline-flex items-center rounded-full border border-care-border bg-care-secondary px-3 py-1 text-xs font-semibold text-care-primary">
              Featured Medical Specialists
            </span>
            <h2
              id="featured-specialists-heading"
              className="mt-4 text-2xl font-semibold tracking-tight text-care-text sm:text-3xl lg:text-4xl"
            >
              Trusted care from top-rated specialists
            </h2>
            <p className="mt-3 max-w-2xl text-sm leading-relaxed text-care-muted sm:text-base">
              Meet verified doctors with the highest patient ratings, ready to
              help you book the right consultation.
            </p>
          </div>

          <MotionLink
            href="/find-specialists"
            variants={fadeInVariants}
            whileHover={
              shouldReduceMotion ? undefined : MOTION_INTERACTION_HOVER
            }
            whileTap={shouldReduceMotion ? undefined : MOTION_INTERACTION_TAP}
            className={cn(
              buttonVariants({ variant: "default" }),
              "w-fit gap-2 hover:bg-care-primary-hover"
            )}
          >
            View All Doctors
            <ArrowRight className="size-4" aria-hidden="true" />
          </MotionLink>
        </motion.div>

        {isLoading ? (
          <motion.p
            role="status"
            variants={fadeUpVariants}
            initial="hidden"
            whileInView="visible"
            viewport={MOTION_VIEWPORT_ONCE}
            className="mt-10 rounded-2xl border border-care-border bg-care-surface p-8 text-center text-sm text-care-muted"
          >
            Loading featured specialists...
          </motion.p>
        ) : hasError ? (
          <motion.p
            role="alert"
            variants={fadeUpVariants}
            initial="hidden"
            whileInView="visible"
            viewport={MOTION_VIEWPORT_ONCE}
            className="mt-10 rounded-2xl border border-care-border bg-care-surface p-8 text-center text-sm text-care-muted"
          >
            Featured specialists could not be loaded right now. Please try again
            later.
          </motion.p>
        ) : visibleFeaturedDoctors.length > 0 ? (
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {visibleFeaturedDoctors.map((doctor, index) => (
              <DoctorCard
                key={doctor.id}
                doctor={doctor}
                index={index}
                shouldReduceMotion={shouldReduceMotion}
              />
            ))}
          </div>
        ) : (
          <motion.p
            role="status"
            variants={fadeUpVariants}
            initial="hidden"
            whileInView="visible"
            viewport={MOTION_VIEWPORT_ONCE}
            className="mt-10 rounded-2xl border border-care-border bg-care-surface p-8 text-center text-sm text-care-muted"
          >
            No featured specialists to display right now.
          </motion.p>
        )}

        <motion.p
          variants={fadeUpVariants}
          initial="hidden"
          whileInView="visible"
          viewport={MOTION_VIEWPORT_ONCE}
          className="mt-6 text-xs text-care-muted"
        >
          Ratings are based on feedback from completed appointments.
        </motion.p>
      </div>
    </section>
  )
}
