"use client"

import { motion, useReducedMotion } from "motion/react"

import { MOTION_REVEAL_TRANSITION, pageTransitionVariants } from "@/lib/motion"

// Next.js App Router remounts templates on route changes, so each page gets a
// calm fade-in without any blocking exit animation (AGENTS.md §11.3).
export default function Template({ children }: { children: React.ReactNode }) {
  const shouldReduceMotion = Boolean(useReducedMotion())

  return (
    <motion.div
      variants={pageTransitionVariants}
      initial="hidden"
      animate="visible"
      transition={shouldReduceMotion ? { duration: 0 } : MOTION_REVEAL_TRANSITION}
    >
      {children}
    </motion.div>
  )
}
