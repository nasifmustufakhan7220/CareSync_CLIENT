"use client"

import { useEffect, useState } from "react"
import { AnimatePresence, motion, useReducedMotion } from "motion/react"
import { ChevronLeft, ChevronRight, Quote, Star } from "lucide-react"

import { buttonVariants } from "@/components/ui/button"
import { getTestimonials, getTrustMetrics, TESTIMONIALS, TRUST_METRICS } from "@/lib/trust-feedback"
import type { MetricCardProps, Testimonial, TestimonialCardProps, TrustMetricsFeedbackProps } from "@/lib/types"
import {
  avatarRevealVariants,
  cardRevealVariants,
  fadeInVariants,
  getStaggerDelay,
  MOTION_CARD_HOVER,
  MOTION_CARD_TAP,
  MOTION_DURATION,
  MOTION_EASE,
  MOTION_REVEAL_TRANSITION,
  MOTION_VIEWPORT_CARD,
  MOTION_VIEWPORT_ONCE,
  sectionRevealVariants,
} from "@/lib/motion"
import { cn } from "@/lib/utils"

function getInitials(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean)
  const first = parts[0]?.[0] ?? ""
  const last = parts.length > 1 ? parts[parts.length - 1]?.[0] ?? "" : ""
  return (first + last).toUpperCase()
}

function StarRating({ rating }: { rating: number }) {
  const safeRating = Math.max(0, Math.min(5, Math.round(rating)))

  return (
    <div className="flex items-center gap-1" aria-label={`Rating: ${safeRating} out of 5`}>
      {Array.from({ length: 5 }, (_, index) => {
        const filled = index < safeRating
        return (
          <Star
            key={index}
            className={cn(
              "size-4",
              filled ? "fill-amber-500 text-amber-500" : "fill-transparent text-care-border"
            )}
            aria-hidden="true"
          />
        )
      })}
    </div>
  )
}

function MetricCard({ metric, index, shouldReduceMotion }: MetricCardProps) {
  const Icon = metric.icon

  return (
    <motion.article
      variants={cardRevealVariants}
      initial="hidden"
      whileInView="visible"
      viewport={MOTION_VIEWPORT_CARD}
      transition={{
        ...MOTION_REVEAL_TRANSITION,
        delay: shouldReduceMotion ? 0 : getStaggerDelay(index, 4),
      }}
      whileHover={shouldReduceMotion ? undefined : MOTION_CARD_HOVER}
      whileTap={shouldReduceMotion ? undefined : MOTION_CARD_TAP}
      style={{
        transitionDuration: `${MOTION_DURATION.fast}s`,
        transitionTimingFunction: `cubic-bezier(${MOTION_EASE.join(", ")})`,
      }}
      className="rounded-2xl border border-care-border bg-care-surface p-6 shadow-sm transition-[box-shadow,border-color] hover:border-care-primary/35 hover:shadow-md motion-reduce:transition-none"
    >
      <motion.span
        variants={avatarRevealVariants}
        className="inline-flex size-12 items-center justify-center rounded-xl bg-care-secondary text-care-primary ring-1 ring-care-border"
      >
        <Icon className="size-6" aria-hidden="true" />
      </motion.span>

      <p className="mt-5 text-3xl font-semibold tracking-tight text-care-text sm:text-4xl">
        {metric.value}
      </p>
      <p className="mt-2 text-sm font-medium text-care-text">{metric.label}</p>
      <p className="mt-2 text-xs leading-relaxed text-care-muted">{metric.note}</p>
    </motion.article>
  )
}

function TestimonialCard({ testimonial }: TestimonialCardProps) {
  return (
    <article className="rounded-2xl border border-care-border bg-care-surface p-6 shadow-sm sm:p-8">
      <div className="flex items-start justify-between gap-4">
        <div className="flex items-center gap-4">
          {testimonial.avatarUrl ? (
            // Reserved for future real/demo image URLs; initials are shown when null.
            <div className="size-12 overflow-hidden rounded-full border border-care-border bg-care-secondary" />
          ) : (
            <div className="flex size-12 items-center justify-center rounded-full border border-care-border bg-care-secondary text-sm font-semibold text-care-primary">
              {getInitials(testimonial.patientName)}
            </div>
          )}

          <div>
            <p className="text-base font-semibold text-care-text">{testimonial.patientName}</p>
            <p className="mt-1 text-xs text-care-muted">
              Feedback about {testimonial.doctorName} · {testimonial.specialty}
            </p>
          </div>
        </div>

        <span className="hidden rounded-full bg-care-secondary p-2 text-care-primary sm:inline-flex">
          <Quote className="size-4" aria-hidden="true" />
        </span>
      </div>

      <div className="mt-5">
        <StarRating rating={testimonial.rating} />
      </div>

      <blockquote className="mt-4 text-sm leading-relaxed text-care-muted sm:text-base">
        “{testimonial.feedback}”
      </blockquote>

      <p className="mt-5 text-xs text-care-muted">
        Demo testimonial for preview purposes only.
      </p>
    </article>
  )
}

function getSlideVariants(shouldReduceMotion: boolean) {
  if (shouldReduceMotion) {
    return {
      initial: { opacity: 0 },
      animate: { opacity: 1 },
      exit: { opacity: 0 },
    }
  }

  return {
    initial: { opacity: 0, x: 24 },
    animate: { opacity: 1, x: 0 },
    exit: { opacity: 0, x: -24 },
  }
}

export default function TrustMetricsFeedback({
  metrics = TRUST_METRICS,
  testimonials = TESTIMONIALS,
}: TrustMetricsFeedbackProps) {
  const shouldReduceMotion = Boolean(useReducedMotion())
  const metricItems = getTrustMetrics(metrics)
  const testimonialItems = getTestimonials(testimonials)
  const [activeIndex, setActiveIndex] = useState(0)
  const [isCarouselPaused, setIsCarouselPaused] = useState(false)

  const total = testimonialItems.length
  const safeIndex = total === 0 ? 0 : Math.min(activeIndex, total - 1)
  const activeTestimonial: Testimonial | undefined = testimonialItems[safeIndex]
  const slideVariants = getSlideVariants(shouldReduceMotion)

  function goToPrevious() {
    if (total === 0) return
    setActiveIndex((current) => (current - 1 + total) % total)
  }

  function goToNext() {
    if (total === 0) return
    setActiveIndex((current) => (current + 1) % total)
  }

  useEffect(() => {
    // Auto-slide is paused on hover/focus and disabled for reduced motion or single item.
    if (shouldReduceMotion || isCarouselPaused || total <= 1) return

    const intervalId = window.setInterval(() => {
      setActiveIndex((current) => (current + 1) % total)
    }, 5000)

    return () => window.clearInterval(intervalId)
  }, [isCarouselPaused, shouldReduceMotion, total])

  return (
    <section
      aria-labelledby="trust-feedback-heading"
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
          <p className="inline-flex items-center rounded-full border border-care-border bg-care-secondary px-3 py-1 text-xs font-semibold tracking-[0.14em] text-care-primary">
            TRUST & FEEDBACK
          </p>
          <h2
            id="trust-feedback-heading"
            className="mt-4 text-2xl font-semibold tracking-tight text-care-text sm:text-3xl lg:text-4xl"
          >
            Care you can feel confident about
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-care-muted sm:text-base">
            A quick look at CareSync&apos;s service highlights and patient feedback examples to help you understand the experience.
          </p>
        </motion.div>

        {metricItems.length > 0 ? (
          <div className="mt-10 grid grid-cols-1 gap-6 sm:grid-cols-2 xl:grid-cols-4">
            {metricItems.map((metric, index) => (
              <MetricCard
                key={metric.id}
                metric={metric}
                index={index}
                shouldReduceMotion={shouldReduceMotion}
              />
            ))}
          </div>
        ) : (
          <p className="mt-10 rounded-2xl border border-care-border bg-care-background p-8 text-center text-sm text-care-muted">
            Trust metrics will appear here soon.
          </p>
        )}

        <div className="mt-14 grid grid-cols-1 gap-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)] lg:items-start">
          <motion.div
            variants={fadeInVariants}
            initial="hidden"
            whileInView="visible"
            viewport={MOTION_VIEWPORT_ONCE}
            className="rounded-2xl border border-care-border bg-care-background p-6 sm:p-8"
          >
            <p className="text-sm font-semibold text-care-primary">Patient Feedback</p>
            <h3 className="mt-3 text-xl font-semibold tracking-tight text-care-text sm:text-2xl">
              What patients value in the CareSync experience
            </h3>
            <p className="mt-3 text-sm leading-relaxed text-care-muted">
              These are fictional demo testimonials for preview purposes. They show the kind of feedback patients may share after a consultation.
            </p>
            <p className="mt-4 text-xs leading-relaxed text-care-muted">
              Metrics shown above are demo preview values and should not be read as verified real-world statistics.
            </p>
          </motion.div>

          <motion.div
            variants={fadeInVariants}
            initial="hidden"
            whileInView="visible"
            viewport={MOTION_VIEWPORT_ONCE}
            className="min-w-0"
            onMouseEnter={() => setIsCarouselPaused(true)}
            onMouseLeave={() => setIsCarouselPaused(false)}
            onFocusCapture={() => setIsCarouselPaused(true)}
            onBlurCapture={(event) => {
              const nextFocused = event.relatedTarget
              if (!(nextFocused instanceof Node) || !event.currentTarget.contains(nextFocused)) {
                setIsCarouselPaused(false)
              }
            }}
          >
            {activeTestimonial ? (
              <>
                <div aria-live="polite" aria-atomic="true">
                  <AnimatePresence mode="wait" initial={false}>
                    <motion.div
                      key={activeTestimonial.id}
                      variants={slideVariants}
                      initial="initial"
                      animate="animate"
                      exit="exit"
                      transition={{
                        duration: shouldReduceMotion ? 0.01 : MOTION_DURATION.overlay,
                        ease: MOTION_EASE,
                      }}
                    >
                      <TestimonialCard testimonial={activeTestimonial} />
                    </motion.div>
                  </AnimatePresence>
                </div>

                {total > 1 ? (
                  <div className="mt-5 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={goToPrevious}
                        aria-label="Show previous testimonial"
                        className={cn(
                          buttonVariants({ variant: "outline", size: "icon" }),
                          "border-care-border bg-care-surface text-care-text hover:bg-care-accent hover:text-care-primary"
                        )}
                      >
                        <ChevronLeft className="size-4" aria-hidden="true" />
                      </button>
                      <button
                        type="button"
                        onClick={goToNext}
                        aria-label="Show next testimonial"
                        className={cn(
                          buttonVariants({ variant: "outline", size: "icon" }),
                          "border-care-border bg-care-surface text-care-text hover:bg-care-accent hover:text-care-primary"
                        )}
                      >
                        <ChevronRight className="size-4" aria-hidden="true" />
                      </button>
                    </div>

                    <div className="flex items-center gap-2" aria-label="Testimonial position">
                      {testimonialItems.map((item, index) => {
                        const isActive = index === safeIndex
                        return (
                          <button
                            key={item.id}
                            type="button"
                            onClick={() => setActiveIndex(index)}
                            aria-label={`Show testimonial ${index + 1}`}
                            aria-pressed={isActive}
                            className={cn(
                              "h-2.5 rounded-full transition-all duration-200 motion-reduce:transition-none",
                              isActive ? "w-7 bg-care-primary" : "w-2.5 bg-care-border hover:bg-care-primary/40"
                            )}
                          />
                        )
                      })}
                    </div>
                  </div>
                ) : null}
              </>
            ) : (
              <p className="rounded-2xl border border-care-border bg-care-background p-8 text-center text-sm text-care-muted">
                Patient feedback will appear here soon.
              </p>
            )}
          </motion.div>
        </div>
      </div>
    </section>
  )
}
