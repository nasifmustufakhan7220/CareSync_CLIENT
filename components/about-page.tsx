"use client"

import Link from "next/link"
import { motion } from "motion/react"
import { ArrowRight } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import {
  ABOUT_INTRO,
  ADVISORY_TEAM,
  CLINICAL_STANDARDS,
  PARTNER_CENTERS,
  VISION_MISSION,
  type AboutItem,
} from "@/lib/about"
import {
  cardRevealVariants,
  fadeUpVariants,
  getStaggerDelay,
  MOTION_REVEAL_TRANSITION,
  MOTION_VIEWPORT_CARD,
  MOTION_VIEWPORT_ONCE,
  sectionRevealVariants,
} from "@/lib/motion"
import { cn } from "@/lib/utils"

// About Us (FR-009): vision, mission, advisory team, partner medical centers
// and clinical standards. All text lives in lib/about.ts.
export default function AboutPage() {
  return (
    <main className="bg-care-background">
      <section className="border-b border-care-border bg-care-surface py-12 sm:py-16">
        <motion.div
          variants={sectionRevealVariants}
          initial="hidden"
          animate="visible"
          className="mx-auto max-w-3xl px-4 text-center sm:px-6 lg:px-8"
        >
          <span className="inline-flex items-center rounded-full border border-care-border bg-care-secondary px-3 py-1 text-xs font-semibold text-care-primary">
            About Us
          </span>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-care-text sm:text-4xl">
            Trusted care, booked with clarity
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-care-muted sm:text-base">{ABOUT_INTRO}</p>
        </motion.div>
      </section>

      <AboutSection id="vision-mission" title="Vision and mission" items={VISION_MISSION} columns="two" />
      <AboutSection
        id="advisory-team"
        title="Healthcare advisory team"
        intro="Our content and safety wording are guided by healthcare professionals in three groups."
        items={ADVISORY_TEAM}
        tinted
      />
      <AboutSection
        id="partner-centers"
        title="Partner medical centers"
        intro="Doctors on CareSync see patients at these kinds of medical centers."
        items={PARTNER_CENTERS}
      />
      <AboutSection
        id="clinical-standards"
        title="Core clinical standards"
        intro="Four rules we keep on every part of the platform."
        items={CLINICAL_STANDARDS}
        columns="two"
        tinted
      />

      <section className="py-12 sm:py-16">
        <motion.div
          variants={fadeUpVariants}
          initial="hidden"
          whileInView="visible"
          viewport={MOTION_VIEWPORT_ONCE}
          className="mx-auto flex max-w-3xl flex-col items-center px-4 text-center sm:px-6 lg:px-8"
        >
          <h2 className="text-2xl font-semibold tracking-tight text-care-text">Ready to find a doctor?</h2>
          <p className="mt-3 text-sm leading-relaxed text-care-muted sm:text-base">
            Browse verified specialists and book a time that suits you.
          </p>
          <Link href="/find-specialists" className={buttonVariants({ size: "lg", className: "mt-6" })}>
            Find specialists
            <ArrowRight aria-hidden="true" />
          </Link>
        </motion.div>
      </section>
    </main>
  )
}

function AboutSection({
  id,
  title,
  intro,
  items,
  columns = "three",
  tinted = false,
}: {
  id: string
  title: string
  intro?: string
  items: readonly AboutItem[]
  columns?: "two" | "three"
  tinted?: boolean
}) {
  return (
    <section
      aria-labelledby={`${id}-heading`}
      className={cn("border-b border-care-border py-12 sm:py-16", tinted && "bg-care-surface")}
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          variants={fadeUpVariants}
          initial="hidden"
          whileInView="visible"
          viewport={MOTION_VIEWPORT_ONCE}
          className="mx-auto max-w-2xl text-center"
        >
          <h2 id={`${id}-heading`} className="text-2xl font-semibold tracking-tight text-care-text sm:text-3xl">
            {title}
          </h2>
          {intro && <p className="mt-3 text-sm leading-relaxed text-care-muted sm:text-base">{intro}</p>}
        </motion.div>

        <div
          className={cn(
            "mt-8 grid grid-cols-1 gap-6",
            columns === "two" ? "md:grid-cols-2" : "sm:grid-cols-2 lg:grid-cols-3",
          )}
        >
          {items.map((item, index) => (
            <motion.article
              key={item.title}
              variants={cardRevealVariants}
              initial="hidden"
              whileInView="visible"
              viewport={MOTION_VIEWPORT_CARD}
              transition={{ ...MOTION_REVEAL_TRANSITION, delay: getStaggerDelay(index) }}
              className={cn(
                "rounded-2xl border border-care-border p-6 shadow-sm",
                tinted ? "bg-care-background" : "bg-care-surface",
              )}
            >
              <span className="inline-flex size-12 items-center justify-center rounded-2xl bg-care-secondary text-care-primary ring-1 ring-care-border">
                <item.icon className="size-6" aria-hidden="true" />
              </span>
              <h3 className="mt-4 text-lg font-semibold tracking-tight text-care-text">{item.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-care-muted">{item.text}</p>
            </motion.article>
          ))}
        </div>
      </div>
    </section>
  )
}
