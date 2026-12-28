"use client"

import { motion, useReducedMotion } from "motion/react"
import { ArrowRight } from "lucide-react"

import { getHowItWorksSteps, HOW_IT_WORKS_STEPS } from "@/lib/how-it-works"
import type { HowItWorksSectionProps, HowItWorksStepCardProps } from "@/lib/types"
import {
  avatarRevealVariants,
  cardRevealVariants,
  fadeInVariants,
  getStaggerDelay,
  MOTION_DURATION,
  MOTION_EASE,
  MOTION_REVEAL_TRANSITION,
  MOTION_VIEWPORT_CARD,
  MOTION_VIEWPORT_ONCE,
  sectionRevealVariants,
} from "@/lib/motion"

function StepCard({ step, index, shouldReduceMotion, isLast }: HowItWorksStepCardProps) {
  const Icon = step.icon

  return (
    <div className="relative">
      <motion.article
        // Per-card viewport reveal + cascade delay (AGENTS.md §11.3.A/A2).
        variants={cardRevealVariants}
        initial="hidden"
        whileInView="visible"
        viewport={MOTION_VIEWPORT_CARD}
        transition={{
          ...MOTION_REVEAL_TRANSITION,
          delay: shouldReduceMotion ? 0 : getStaggerDelay(index, 4),
        }}
        style={{
          transitionDuration: `${MOTION_DURATION.fast}s`,
          transitionTimingFunction: `cubic-bezier(${MOTION_EASE.join(", ")})`,
        }}
        className="relative flex h-full flex-col rounded-2xl border border-care-border bg-care-surface p-6 shadow-sm"
      >
        <div className="flex items-start justify-between gap-4">
          <motion.span
            variants={avatarRevealVariants}
            className="inline-flex size-14 items-center justify-center rounded-2xl bg-care-secondary text-care-primary ring-1 ring-care-border"
          >
            <Icon className="size-7" aria-hidden="true" />
          </motion.span>

          <span className="inline-flex items-center rounded-full border border-care-border bg-care-background px-2.5 py-1 text-xs font-semibold tracking-wide text-care-muted">
            Step {step.stepNumber}
          </span>
        </div>

        <p className="mt-6 text-xs font-semibold tracking-[0.18em] text-care-primary/80">
          {step.stepNumber}
        </p>
        <h3 className="mt-2 text-lg font-semibold tracking-tight text-care-text">{step.title}</h3>
        <p className="mt-2 text-sm leading-relaxed text-care-muted">{step.description}</p>
      </motion.article>

      {/* Desktop connector: shows sequence between steps (hidden on last/mobile). */}
      {!isLast ? (
        <motion.div
          variants={fadeInVariants}
          initial="hidden"
          whileInView="visible"
          viewport={MOTION_VIEWPORT_ONCE}
          aria-hidden="true"
          className="pointer-events-none absolute top-12 left-[calc(100%+0.5rem)] z-10 hidden w-8 -translate-x-1/2 items-center justify-center lg:flex"
        >
          <span className="h-px w-full bg-care-border" />
          <ArrowRight className="absolute size-4 rounded-full bg-care-background text-care-primary" />
        </motion.div>
      ) : null}
    </div>
  )
}

export default function HowItWorks({ steps = HOW_IT_WORKS_STEPS }: HowItWorksSectionProps) {
  const shouldReduceMotion = Boolean(useReducedMotion())
  const items = getHowItWorksSteps(steps)

  return (
    <section
      // The navbar's "How It Works" link scrolls here; the margin keeps the
      // heading clear of the sticky header (h-16).
      id="how-it-works"
      aria-labelledby="how-it-works-heading"
      className="scroll-mt-16 border-b border-care-border bg-care-background py-16 sm:py-20 lg:py-24"
    >
      <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
        <motion.div
          variants={sectionRevealVariants}
          initial="hidden"
          whileInView="visible"
          viewport={MOTION_VIEWPORT_ONCE}
          className="mx-auto max-w-2xl text-center"
        >
          <p className="inline-flex items-center rounded-full border border-care-border bg-care-surface px-3 py-1 text-xs font-semibold tracking-[0.14em] text-care-primary">
            HOW IT WORKS
          </p>
          <h2
            id="how-it-works-heading"
            className="mt-4 text-2xl font-semibold tracking-tight text-care-text sm:text-3xl lg:text-4xl"
          >
            Care made simple, step by step
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-care-muted sm:text-base">
            From finding the right specialist to receiving your consultation, CareSync keeps the process clear and easy to follow.
          </p>
        </motion.div>

        {items.length > 0 ? (
          <div className="relative mt-12">
            {/* Soft horizontal guide behind desktop cards (visual sequence cue). */}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute top-18 right-[12%] left-[12%] hidden h-px bg-care-border lg:block"
            />

            <div className="grid grid-cols-1 gap-6 md:grid-cols-2 lg:grid-cols-4">
              {items.map((step, index) => (
                <StepCard
                  key={step.id}
                  step={step}
                  index={index}
                  shouldReduceMotion={shouldReduceMotion}
                  isLast={index === items.length - 1}
                />
              ))}
            </div>
          </div>
        ) : (
          <motion.p
            variants={fadeInVariants}
            initial="hidden"
            whileInView="visible"
            viewport={MOTION_VIEWPORT_ONCE}
            className="mt-10 rounded-2xl border border-care-border bg-care-surface p-8 text-center text-sm text-care-muted"
          >
            Steps will appear here soon.
          </motion.p>
        )}
      </div>
    </section>
  )
}
