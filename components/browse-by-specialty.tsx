"use client"

import Link from "next/link"
import { motion, useReducedMotion } from "motion/react"
import { ArrowRight } from "lucide-react"

import { useDepartments } from "@/lib/api/departments"
import { getSpecialties, MOCK_SPECIALTIES, toSpecialty } from "@/lib/specialties"
import type { BrowseBySpecialtyProps, SpecialtyCardProps } from "@/lib/types"
import {
  avatarRevealVariants,
  cardRevealVariants,
  fadeInVariants,
  getStaggerDelay,
  MOTION_AVATAR_HOVER,
  MOTION_CARD_HOVER,
  MOTION_CARD_TAP,
  MOTION_DURATION,
  MOTION_EASE,
  MOTION_REVEAL_TRANSITION,
  MOTION_VIEWPORT_CARD,
  MOTION_VIEWPORT_ONCE,
  sectionRevealVariants,
} from "@/lib/motion"

export function SpecialtyCard({ specialty, index, shouldReduceMotion }: SpecialtyCardProps) {
  const Icon = specialty.icon
  // Uses the same department query pattern as the Hero search (no invented route).
  const href = `/find-specialists?department=${encodeURIComponent(specialty.name)}`

  return (
    <motion.div
      // Per-card viewport trigger + cascade delay (AGENTS.md §11.3.A): works for any
      // number of items and avoids a tall parent hiding lower-card reveals on mobile.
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
      className="h-full rounded-2xl border border-care-border bg-care-surface shadow-sm transition-[box-shadow,border-color] hover:border-care-primary/40 hover:shadow-lg motion-reduce:transition-none"
    >
      <Link
        href={href}
        aria-label={`Browse ${specialty.name} specialists`}
        className="group flex h-full flex-col rounded-2xl p-6 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-care-primary focus-visible:ring-offset-2 focus-visible:ring-offset-care-surface"
      >
        <motion.span
          variants={avatarRevealVariants}
          whileHover={shouldReduceMotion ? undefined : MOTION_AVATAR_HOVER}
          className="inline-flex size-14 items-center justify-center rounded-2xl bg-care-secondary text-care-primary ring-1 ring-care-border"
        >
          <Icon className="size-7" aria-hidden="true" />
        </motion.span>

        <h3 className="mt-5 text-lg font-semibold tracking-tight text-care-text">
          {specialty.name}
        </h3>
        <p className="mt-2 text-sm leading-relaxed text-care-muted">{specialty.description}</p>
        {specialty.doctorCount !== undefined && (
          <p className="mt-3 text-xs font-medium text-care-muted">
            {specialty.doctorCount === 1
              ? "1 verified specialist"
              : `${specialty.doctorCount} verified specialists`}
          </p>
        )}

        <span className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-care-primary">
          Explore doctors
          <ArrowRight
            className="size-4 transition-transform duration-200 group-hover:translate-x-1 motion-reduce:transition-none"
            aria-hidden="true"
          />
        </span>
      </Link>
    </motion.div>
  )
}

export default function BrowseBySpecialty({
  specialties = MOCK_SPECIALTIES,
}: BrowseBySpecialtyProps) {
  const shouldReduceMotion = Boolean(useReducedMotion())
  // The admin manages departments, so the real list comes from the server.
  // Until it arrives (or if it fails) the default six are shown.
  const { departments } = useDepartments()
  const items = departments
    ? departments.map((item) => ({ ...toSpecialty(item), doctorCount: undefined }))
    : getSpecialties(specialties)

  return (
    <section
      aria-labelledby="browse-specialty-heading"
      className="border-b border-care-border bg-care-surface py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          variants={sectionRevealVariants}
          initial="hidden"
          whileInView="visible"
          viewport={MOTION_VIEWPORT_ONCE}
          className="mx-auto max-w-2xl text-center"
        >
          <span className="inline-flex items-center rounded-full border border-care-border bg-care-secondary px-3 py-1 text-xs font-semibold text-care-primary">
            Medical Departments
          </span>
          <h2
            id="browse-specialty-heading"
            className="mt-4 text-2xl font-semibold tracking-tight text-care-text sm:text-3xl lg:text-4xl"
          >
            Browse by Specialty
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-care-muted sm:text-base">
            Choose a department to find trusted specialists and book the care that fits your needs.
          </p>
        </motion.div>

        {items.length > 0 ? (
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {items.map((specialty, index) => (
              <SpecialtyCard
                key={specialty.id}
                specialty={specialty}
                index={index}
                shouldReduceMotion={shouldReduceMotion}
              />
            ))}
          </div>
        ) : (
          <motion.p
            variants={fadeInVariants}
            initial="hidden"
            whileInView="visible"
            viewport={MOTION_VIEWPORT_ONCE}
            className="mt-10 rounded-2xl border border-care-border bg-care-background p-8 text-center text-sm text-care-muted"
          >
            No specialties to display right now.
          </motion.p>
        )}

        <motion.div
          variants={fadeInVariants}
          initial="hidden"
          whileInView="visible"
          viewport={MOTION_VIEWPORT_ONCE}
          className="mt-8 flex justify-center"
        >
          <Link
            href="/find-specialists"
            className="inline-flex items-center gap-2 text-sm font-semibold text-care-primary underline-offset-4 transition-colors duration-200 hover:text-care-primary-hover hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-care-primary focus-visible:ring-offset-2 motion-reduce:transition-none"
          >
            View all specialists
            <ArrowRight className="size-4" aria-hidden="true" />
          </Link>
        </motion.div>
      </div>
    </section>
  )
}
