"use client"

import { useEffect, useState } from "react"
import { motion } from "motion/react"
import { Star } from "lucide-react"

import { getDoctorReviews, type DoctorReview } from "@/lib/api/reviews"
import {
  cardRevealVariants,
  fadeUpVariants,
  getStaggerDelay,
  MOTION_REVEAL_TRANSITION,
  MOTION_VIEWPORT_CARD,
  MOTION_VIEWPORT_ONCE,
} from "@/lib/motion"
import { cn } from "@/lib/utils"

const dateFormat = new Intl.DateTimeFormat("en-GB", {
  dateStyle: "medium",
  timeZone: "Asia/Dhaka",
})

// Latest written reviews on the public doctor profile.
export default function DoctorReviews({ doctorId }: { doctorId: string }) {
  const [reviews, setReviews] = useState<DoctorReview[] | null>(null)
  const [failed, setFailed] = useState(false)

  useEffect(() => {
    getDoctorReviews(doctorId).then(setReviews, () => setFailed(true))
  }, [doctorId])

  const message = failed
    ? "Reviews could not be loaded. Please refresh the page."
    : reviews === null
      ? "Loading reviews…"
      : reviews.length === 0
        ? "No written reviews yet."
        : null

  return (
    <section aria-labelledby="doctor-reviews-heading" className="mt-10">
      <motion.div
        variants={fadeUpVariants}
        initial="hidden"
        whileInView="visible"
        viewport={MOTION_VIEWPORT_ONCE}
      >
        <h2 id="doctor-reviews-heading" className="text-xl font-semibold text-care-text">
          Patient reviews
        </h2>
        <p className="mt-1 text-sm text-care-muted">
          {message ?? "Latest comments from patients after completed appointments."}
        </p>
      </motion.div>

      {reviews && reviews.length > 0 && (
        <ul className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
          {reviews.map((review, index) => (
            <motion.li
              key={review.id}
              variants={cardRevealVariants}
              initial="hidden"
              whileInView="visible"
              viewport={MOTION_VIEWPORT_CARD}
              transition={{ ...MOTION_REVEAL_TRANSITION, delay: getStaggerDelay(index) }}
              className="min-w-0 rounded-2xl border border-care-border bg-care-surface p-5 shadow-sm"
            >
              <div className="flex" role="img" aria-label={`${review.stars} out of 5 stars`}>
                {[1, 2, 3, 4, 5].map((value) => (
                  <Star
                    key={value}
                    aria-hidden="true"
                    className={cn(
                      "size-4",
                      value <= review.stars ? "fill-amber-500 text-amber-500" : "text-care-muted"
                    )}
                  />
                ))}
              </div>
              <p className="mt-3 text-sm leading-6 wrap-anywhere whitespace-pre-line text-care-text">
                {review.comment}
              </p>
              <p className="mt-3 text-xs text-care-muted">
                {review.patientName}, {dateFormat.format(new Date(review.createdAt))}
              </p>
            </motion.li>
          ))}
        </ul>
      )}
    </section>
  )
}
