"use client"

import Link from "next/link"
import { motion, useReducedMotion } from "motion/react"
import { ArrowRight, Building2 } from "lucide-react"

import { SpecialtyCard } from "@/components/browse-by-specialty"
import { buttonVariants } from "@/components/ui/button"
import { useDepartments } from "@/lib/api/departments"
import { fadeInVariants, fadeUpVariants, MOTION_VIEWPORT_ONCE, sectionRevealVariants } from "@/lib/motion"
import { toSpecialty } from "@/lib/specialties"

// Clinics & Departments (D-013): every department, each opening the doctor list
// filtered by that department. There is no separate clinic directory; a doctor's
// clinic is shown on the doctor's card and profile.
export default function ClinicsDepartments() {
  const shouldReduceMotion = Boolean(useReducedMotion())
  const { departments, failed } = useDepartments()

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
            Clinics &amp; Departments
          </span>
          <h1 className="mt-4 text-3xl font-semibold tracking-tight text-care-text sm:text-4xl">
            Find care by department
          </h1>
          <p className="mt-3 text-sm leading-relaxed text-care-muted sm:text-base">
            Choose a department to see its verified specialists, their consultation fees and
            their available time slots.
          </p>
        </motion.div>
      </section>

      <section aria-label="Departments" className="py-12 sm:py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          {failed ? (
            <StateCard
              title="Could not load the departments"
              message="Please check your connection and reload the page."
            />
          ) : !departments ? (
            <StateCard title="Loading departments" message="Please wait a moment." />
          ) : departments.length === 0 ? (
            <StateCard title="No departments yet" message="Departments will appear here soon." />
          ) : (
            <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-3">
              {departments.map((department, index) => (
                <SpecialtyCard
                  key={department.id}
                  specialty={toSpecialty(department)}
                  index={index}
                  shouldReduceMotion={shouldReduceMotion}
                />
              ))}
            </div>
          )}
        </div>
      </section>

      <section aria-labelledby="clinics-heading" className="border-t border-care-border bg-care-surface py-12 sm:py-16">
        <motion.div
          variants={fadeUpVariants}
          initial="hidden"
          whileInView="visible"
          viewport={MOTION_VIEWPORT_ONCE}
          className="mx-auto flex max-w-3xl flex-col items-center px-4 text-center sm:px-6 lg:px-8"
        >
          <span className="inline-flex size-14 items-center justify-center rounded-2xl bg-care-secondary text-care-primary ring-1 ring-care-border">
            <Building2 className="size-7" aria-hidden="true" />
          </span>
          <h2 id="clinics-heading" className="mt-5 text-2xl font-semibold tracking-tight text-care-text">
            Clinics and hospitals
          </h2>
          <p className="mt-3 text-sm leading-relaxed text-care-muted sm:text-base">
            Every doctor on CareSync lists the clinic or hospital where they see patients. You can
            find it on the doctor&apos;s card and profile, and search doctors by city.
          </p>
          <Link href="/find-specialists" className={buttonVariants({ size: "lg", className: "mt-6" })}>
            Browse all specialists
            <ArrowRight aria-hidden="true" />
          </Link>
        </motion.div>
      </section>
    </main>
  )
}

function StateCard({ title, message }: { title: string; message: string }) {
  return (
    <motion.div
      variants={fadeInVariants}
      initial="hidden"
      animate="visible"
      className="rounded-2xl border border-care-border bg-care-surface p-8 text-center"
    >
      <h2 className="text-base font-semibold text-care-text">{title}</h2>
      <p className="mt-1 text-sm text-care-muted">{message}</p>
    </motion.div>
  )
}
