"use client"

import Image from "next/image"
import Link from "next/link"
import { motion, useReducedMotion } from "motion/react"
import {
  ArrowLeft,
  ArrowRight,
  BadgeCheck,
  MapPin,
  Star,
  Stethoscope,
} from "lucide-react"

import DefaultAvatar from "@/components/default-avatar"
import { buttonVariants } from "@/components/ui/button"
import { useDepartmentNames } from "@/lib/api/departments"
import type {
  AllDoctorItem,
  AllDoctorsResponse,
  AllDoctorsSearchQuery,
} from "@/lib/validation/all-doctors.schema"
import {
  avatarRevealVariants,
  cardRevealVariants,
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

const MotionLink = motion.create(Link)

const fieldClassName =
  "mt-1 h-11 w-full rounded-xl border border-care-border bg-care-surface px-3 text-sm text-care-text outline-none transition-[border-color,box-shadow] placeholder:text-care-muted focus:border-care-primary focus:ring-2 focus:ring-care-primary/20 motion-reduce:transition-none"

type AllDoctorsPageProps = {
  result: AllDoctorsResponse
  query: AllDoctorsSearchQuery
}

type DoctorCardProps = {
  doctor: AllDoctorItem
  index: number
  shouldReduceMotion: boolean
}

function buildPageHref(query: AllDoctorsSearchQuery, page: number): string {
  const params = new URLSearchParams()

  if (query.department) params.set("department", query.department)
  if (query.condition) params.set("condition", query.condition)
  if (query.location) params.set("location", query.location)
  if (query.minFee !== undefined) params.set("minFee", String(query.minFee))
  if (query.maxFee !== undefined) params.set("maxFee", String(query.maxFee))
  params.set("sortBy", query.sortBy)
  params.set("sortOrder", query.sortOrder)
  params.set("page", String(page))
  params.set("limit", String(query.limit))

  return `/find-specialists?${params.toString()}`
}

function DoctorImage({
  doctor,
  shouldReduceMotion,
}: {
  doctor: AllDoctorItem
  shouldReduceMotion: boolean
}) {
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
          className="relative size-24 overflow-hidden rounded-2xl border border-care-border bg-care-surface shadow-sm"
          aria-hidden="true"
        >
          <DefaultAvatar className="size-full" />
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
      <DoctorImage doctor={doctor} shouldReduceMotion={shouldReduceMotion} />

      <div className="flex flex-1 flex-col p-5">
        <h3 className="text-lg font-semibold tracking-tight text-care-text">
          {doctor.name}
        </h3>
        {specialty && (
          <p className="mt-1 inline-flex items-center gap-1.5 text-sm text-care-muted">
            <Stethoscope className="size-3.5 text-care-primary" aria-hidden="true" />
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
          {doctor.rating !== null && (
            <span className="inline-flex items-center gap-1.5 font-semibold text-care-text">
              <Star
                className="size-4 fill-amber-500 text-amber-500"
                aria-hidden="true"
              />
              {doctor.rating.toFixed(1)}
            </span>
          )}
          <span className="text-care-muted">({doctor.reviewCount} {doctor.reviewCount === 1 ? "review" : "reviews"})</span>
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
            whileHover={shouldReduceMotion ? undefined : MOTION_INTERACTION_HOVER}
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

export default function AllDoctorsPage({
  result,
  query,
}: AllDoctorsPageProps) {
  const shouldReduceMotion = Boolean(useReducedMotion())
  const departmentNames = useDepartmentNames()

  return (
    <main className="bg-care-background">
      <section className="border-b border-care-border bg-care-surface py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <motion.div
            variants={sectionRevealVariants}
            initial="hidden"
            whileInView="visible"
            viewport={MOTION_VIEWPORT_ONCE}
          >
            <h1 className="text-3xl font-semibold tracking-tight text-care-text sm:text-4xl">
              Find Specialists
            </h1>
          </motion.div>

          <motion.form
            key={JSON.stringify(query)}
            action="/find-specialists"
            method="get"
            variants={fadeUpVariants}
            initial="hidden"
            whileInView="visible"
            viewport={MOTION_VIEWPORT_ONCE}
            className="mt-8 grid grid-cols-1 gap-4 rounded-2xl border border-care-border bg-care-background p-5 shadow-sm sm:grid-cols-2 lg:grid-cols-4"
          >
            <div>
              <label
                htmlFor="all-doctors-department"
                className="text-sm font-medium text-care-text"
              >
                Department
              </label>
              <motion.select
                id="all-doctors-department"
                name="department"
                defaultValue={query.department ?? ""}
                whileFocus={shouldReduceMotion ? undefined : MOTION_INTERACTION_HOVER}
                whileTap={shouldReduceMotion ? undefined : MOTION_INTERACTION_TAP}
                className={fieldClassName}
              >
                <option value="">All departments</option>
                {/* The department from the URL stays selected even before the list has loaded. */}
                {[...new Set([...departmentNames, query.department ?? ""].filter(Boolean))].map((department) => (
                  <option key={department} value={department}>
                    {department}
                  </option>
                ))}
              </motion.select>
            </div>

            <div>
              <label
                htmlFor="all-doctors-condition"
                className="text-sm font-medium text-care-text"
              >
                Medical condition
              </label>
              <motion.input
                id="all-doctors-condition"
                name="condition"
                type="search"
                defaultValue={query.condition ?? ""}
                whileFocus={shouldReduceMotion ? undefined : MOTION_INTERACTION_HOVER}
                whileTap={shouldReduceMotion ? undefined : MOTION_INTERACTION_TAP}
                className={fieldClassName}
              />
            </div>

            <div>
              <label
                htmlFor="all-doctors-location"
                className="text-sm font-medium text-care-text"
              >
                Location
              </label>
              <motion.input
                id="all-doctors-location"
                name="location"
                type="search"
                defaultValue={query.location ?? ""}
                whileFocus={shouldReduceMotion ? undefined : MOTION_INTERACTION_HOVER}
                whileTap={shouldReduceMotion ? undefined : MOTION_INTERACTION_TAP}
                className={fieldClassName}
              />
            </div>

            <div>
              <label
                htmlFor="all-doctors-min-fee"
                className="text-sm font-medium text-care-text"
              >
                Minimum fee (BDT)
              </label>
              <motion.input
                id="all-doctors-min-fee"
                name="minFee"
                type="number"
                min={0}
                max={100000}
                step={1}
                defaultValue={query.minFee ?? ""}
                whileFocus={shouldReduceMotion ? undefined : MOTION_INTERACTION_HOVER}
                whileTap={shouldReduceMotion ? undefined : MOTION_INTERACTION_TAP}
                className={fieldClassName}
              />
            </div>

            <div>
              <label
                htmlFor="all-doctors-max-fee"
                className="text-sm font-medium text-care-text"
              >
                Maximum fee (BDT)
              </label>
              <motion.input
                id="all-doctors-max-fee"
                name="maxFee"
                type="number"
                min={0}
                max={100000}
                step={1}
                defaultValue={query.maxFee ?? ""}
                whileFocus={shouldReduceMotion ? undefined : MOTION_INTERACTION_HOVER}
                whileTap={shouldReduceMotion ? undefined : MOTION_INTERACTION_TAP}
                className={fieldClassName}
              />
            </div>

            <div>
              <label
                htmlFor="all-doctors-sort-by"
                className="text-sm font-medium text-care-text"
              >
                Sort by
              </label>
              <motion.select
                id="all-doctors-sort-by"
                name="sortBy"
                defaultValue={query.sortBy}
                whileFocus={shouldReduceMotion ? undefined : MOTION_INTERACTION_HOVER}
                whileTap={shouldReduceMotion ? undefined : MOTION_INTERACTION_TAP}
                className={fieldClassName}
              >
                <option value="rating">Rating</option>
                <option value="fee">Consultation fee</option>
                <option value="name">Name</option>
              </motion.select>
            </div>

            <div>
              <label
                htmlFor="all-doctors-sort-order"
                className="text-sm font-medium text-care-text"
              >
                Sort order
              </label>
              <motion.select
                id="all-doctors-sort-order"
                name="sortOrder"
                defaultValue={query.sortOrder}
                whileFocus={shouldReduceMotion ? undefined : MOTION_INTERACTION_HOVER}
                whileTap={shouldReduceMotion ? undefined : MOTION_INTERACTION_TAP}
                className={fieldClassName}
              >
                <option value="asc">Ascending</option>
                <option value="desc">Descending</option>
              </motion.select>
            </div>

            <div className="flex items-end sm:col-span-2 lg:col-span-4">
              <motion.button
                type="submit"
                whileHover={shouldReduceMotion ? undefined : MOTION_INTERACTION_HOVER}
                whileTap={shouldReduceMotion ? undefined : MOTION_INTERACTION_TAP}
                className={cn(
                  buttonVariants({ variant: "default", size: "lg" }),
                  "h-11 w-full hover:bg-care-primary-hover"
                )}
              >
                Search
              </motion.button>
            </div>
          </motion.form>
        </div>
      </section>

      <section
        aria-label="Doctor results"
        className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8"
      >
        <motion.div
          variants={fadeUpVariants}
          initial="hidden"
          whileInView="visible"
          viewport={MOTION_VIEWPORT_ONCE}
          className="mb-6 flex flex-wrap items-center justify-between gap-3"
        >
          <h2 className="text-xl font-semibold tracking-tight text-care-text">
            {result.total} {result.total === 1 ? "specialist" : "specialists"}
          </h2>
          {result.totalPages > 1 && (
            <p className="text-sm text-care-muted">
              Page {result.page} of {result.totalPages}
            </p>
          )}
        </motion.div>

        {result.items.length > 0 ? (
          <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
            {result.items.map((doctor, index) => (
              <DoctorCard
                key={doctor.id}
                doctor={doctor}
                index={index}
                shouldReduceMotion={shouldReduceMotion}
              />
            ))}
          </div>
        ) : (
          <motion.div
            variants={fadeUpVariants}
            initial="hidden"
            whileInView="visible"
            viewport={MOTION_VIEWPORT_ONCE}
            className="rounded-2xl border border-care-border bg-care-surface p-8 text-center"
          >
            <p className="text-sm text-care-muted">
              No specialists match your filters.
            </p>
            <MotionLink
              href="/find-specialists"
              whileHover={shouldReduceMotion ? undefined : MOTION_INTERACTION_HOVER}
              whileTap={shouldReduceMotion ? undefined : MOTION_INTERACTION_TAP}
              className="mt-3 inline-flex rounded-lg px-3 py-2 text-sm font-semibold text-care-primary underline-offset-4 hover:underline"
            >
              Clear filters
            </MotionLink>
          </motion.div>
        )}

        {result.totalPages > 1 && (
          <motion.nav
            aria-label="Doctor result pages"
            variants={fadeUpVariants}
            initial="hidden"
            whileInView="visible"
            viewport={MOTION_VIEWPORT_ONCE}
            className="mt-10 flex items-center justify-center gap-4"
          >
            {result.page > 1 ? (
              <MotionLink
                href={buildPageHref(query, result.page - 1)}
                whileHover={shouldReduceMotion ? undefined : MOTION_INTERACTION_HOVER}
                whileTap={shouldReduceMotion ? undefined : MOTION_INTERACTION_TAP}
                className="inline-flex items-center gap-2 rounded-lg border border-care-border bg-care-surface px-4 py-2 text-sm font-medium text-care-text"
              >
                <ArrowLeft className="size-4" aria-hidden="true" />
                Previous
              </MotionLink>
            ) : (
              <span />
            )}

            <span className="text-sm text-care-muted">
              Page {result.page} of {result.totalPages}
            </span>

            {result.page < result.totalPages ? (
              <MotionLink
                href={buildPageHref(query, result.page + 1)}
                whileHover={shouldReduceMotion ? undefined : MOTION_INTERACTION_HOVER}
                whileTap={shouldReduceMotion ? undefined : MOTION_INTERACTION_TAP}
                className="inline-flex items-center gap-2 rounded-lg border border-care-border bg-care-surface px-4 py-2 text-sm font-medium text-care-text"
              >
                Next
                <ArrowRight className="size-4" aria-hidden="true" />
              </MotionLink>
            ) : (
              <span />
            )}
          </motion.nav>
        )}

      </section>
    </main>
  )
}
