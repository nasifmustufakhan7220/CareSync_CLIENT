"use client"

import { motion } from "motion/react"

import { fadeInVariants } from "@/lib/motion"

export default function DoctorProfileLoading() {
  return (
    <main className="bg-care-background">
      <div
        role="status"
        aria-live="polite"
        className="mx-auto max-w-7xl px-4 py-12 sm:px-6 sm:py-16 lg:px-8"
      >
        <motion.div
          variants={fadeInVariants}
          initial="hidden"
          animate="visible"
          className="space-y-8"
        >
          <div className="space-y-3">
            <div className="h-4 w-28 rounded-full bg-care-accent" />
            <div className="h-9 w-64 max-w-full rounded-xl bg-care-accent" />
            <p className="text-sm text-care-muted">Loading doctor profile...</p>
          </div>

          <div className="grid grid-cols-1 gap-8 lg:grid-cols-5">
            <div className="rounded-2xl border border-care-border bg-care-surface p-6 lg:col-span-2">
              <div className="mb-5 h-48 w-full rounded-xl bg-care-accent" />
              <div className="h-6 w-3/4 rounded-lg bg-care-accent" />
              <div className="mt-3 h-4 w-1/2 rounded-lg bg-care-accent" />
              <div className="mt-6 space-y-3">
                <div className="h-4 w-full rounded-lg bg-care-secondary" />
                <div className="h-4 w-5/6 rounded-lg bg-care-secondary" />
                <div className="h-4 w-2/3 rounded-lg bg-care-secondary" />
              </div>
            </div>

            <div className="rounded-2xl border border-care-border bg-care-surface p-6 lg:col-span-3">
              <div className="h-6 w-48 rounded-lg bg-care-accent" />
              <div className="mt-6 flex gap-3">
                <div className="h-10 w-28 rounded-xl bg-care-accent" />
                <div className="h-10 w-28 rounded-xl bg-care-secondary" />
              </div>
              <div className="mt-6 grid grid-cols-2 gap-3 sm:grid-cols-4">
                {[0, 1, 2, 3].map((item) => (
                  <div
                    key={item}
                    className="h-12 rounded-xl bg-care-secondary"
                  />
                ))}
              </div>
              <div className="mt-8 h-24 rounded-xl bg-care-secondary" />
              <div className="mt-6 h-11 w-full rounded-xl bg-care-accent" />
            </div>
          </div>
        </motion.div>
      </div>
    </main>
  )
}
