"use client"

import { MotionConfig } from "motion/react"

// Global motion policy for CareSync (AGENTS.md §11.4).
// reducedMotion="user" automatically disables transform and layout animations
// when the visitor has "Reduce Motion" enabled, while keeping calm opacity fades.
// Features with infinite loops or parallax should additionally use useReducedMotion().
export function MotionProvider({ children }: { children: React.ReactNode }) {
  return <MotionConfig reducedMotion="user">{children}</MotionConfig>
}
