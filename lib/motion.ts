import type { TargetAndTransition, Transition, Variants, ViewportOptions } from "motion/react"

// Single source of truth for CareSync motion, used by every feature (AGENTS.md §11).
// Premium, calm healthcare feel: opacity + transform only, refined ease-out settle,
// deliberate entrance timing, and restrained interactive feedback.

export const MOTION_EASE = [0.22, 1, 0.36, 1] as const

export const MOTION_DURATION = {
  fast: 0.2,
  overlay: 0.32,
  base: 0.6,
  relaxed: 0.75,
} as const

export const MOTION_STAGGER = 0.1
export const MOTION_STAGGER_CAP = 0.3

// Slow decorative ambient loops (only for non-essential background/badge float).
// Always gate these with useReducedMotion() in the component.
export const MOTION_AMBIENT_DURATION = {
  slow: 8,
  gentle: 5,
} as const

export const MOTION_AMBIENT_EASE = "easeInOut" as const

// Viewport presets for whileInView. `once: true` prevents replay on scroll up/down;
// the negative bottom margin makes reveals start once content is comfortably in view.
export const MOTION_VIEWPORT_ONCE: ViewportOptions = {
  once: true,
  amount: 0.2,
  margin: "0px 0px -6% 0px",
}
export const MOTION_VIEWPORT_TALL: ViewportOptions = {
  once: true,
  amount: 0.12,
  margin: "0px 0px -6% 0px",
}
export const MOTION_VIEWPORT_CARD: ViewportOptions = {
  once: true,
  amount: 0.25,
  margin: "0px 0px -6% 0px",
}

export const MOTION_REVEAL_TRANSITION: Transition = {
  duration: MOTION_DURATION.base,
  ease: MOTION_EASE,
}

export const MOTION_SECTION_TRANSITION: Transition = {
  duration: MOTION_DURATION.relaxed,
  ease: MOTION_EASE,
}

export const MOTION_INTERACTION_TRANSITION: Transition = {
  duration: MOTION_DURATION.fast,
  ease: MOTION_EASE,
  delay: 0,
}

export const MOTION_OVERLAY_TRANSITION: Transition = {
  duration: MOTION_DURATION.overlay,
  ease: MOTION_EASE,
}

// Short left-to-right cascade for dynamic lists (doctor cards, listings, grids).
// Repeats every `groupSize` items so a long API list never accumulates a long wait.
export function getStaggerDelay(index: number, groupSize = 3): number {
  const safeIndex = Number.isFinite(index) ? Math.max(0, Math.floor(index)) : 0
  const safeGroup = Math.max(1, Math.floor(groupSize))
  return Math.min((safeIndex % safeGroup) * MOTION_STAGGER, MOTION_STAGGER_CAP)
}

// Fade only: subtle entrance for small text, badges, and feedback states.
export const fadeInVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: MOTION_REVEAL_TRANSITION,
  },
}

// Fade + gentle rise: default reveal for headings, content blocks, and groups.
export const fadeUpVariants: Variants = {
  hidden: { opacity: 0, y: 20 },
  visible: {
    opacity: 1,
    y: 0,
    transition: MOTION_REVEAL_TRANSITION,
  },
}

// Larger section reveal with a slightly longer, calmer settle.
export const sectionRevealVariants: Variants = {
  hidden: { opacity: 0, y: 24 },
  visible: {
    opacity: 1,
    y: 0,
    transition: MOTION_SECTION_TRANSITION,
  },
}

// Fade + subtle scale: suited to images, panels, and emphasized cards.
export const scaleInVariants: Variants = {
  hidden: { opacity: 0, y: 16, scale: 0.985 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: MOTION_REVEAL_TRANSITION,
  },
}

// Premium card reveal: gentle lift + slight settle, used with per-card whileInView.
// No transition here on purpose: callers pass MOTION_REVEAL_TRANSITION plus
// getStaggerDelay(index) on the element, because a variant transition overrides it.
export const cardRevealVariants: Variants = {
  hidden: { opacity: 0, y: 22, scale: 0.985 },
  visible: { opacity: 1, y: 0, scale: 1 },
}

// Inner image/avatar entrance; inherits "hidden"/"visible" from its card parent.
export const avatarRevealVariants: Variants = {
  hidden: { opacity: 0, scale: 0.92 },
  visible: {
    opacity: 1,
    scale: 1,
    transition: MOTION_REVEAL_TRANSITION,
  },
}

// Parent wrapper that reveals its direct children one after another.
// Pair with staggerItemVariants (or fadeUpVariants / scaleInVariants).
export const staggerContainerVariants: Variants = {
  hidden: {},
  visible: {
    transition: {
      staggerChildren: MOTION_STAGGER,
      delayChildren: 0.06,
    },
  },
}

// Child of staggerContainerVariants: same gentle rise as fadeUpVariants.
export const staggerItemVariants: Variants = fadeUpVariants

// Hover / press feedback for buttons, links, cards, and clickable rows.
// Use with: initial="rest" whileHover="hover" whileTap="tap"
export const interactiveVariants: Variants = {
  rest: { opacity: 1, y: 0, scale: 1 },
  hover: {
    y: -2,
    scale: 1.02,
    transition: MOTION_INTERACTION_TRANSITION,
  },
  tap: {
    scale: 0.98,
    transition: MOTION_INTERACTION_TRANSITION,
  },
}

// Object-based gesture props: safe on scroll-reveal elements because they do NOT
// disable Motion v15 parent variant inheritance (unlike string labels like "hover").
export const MOTION_INTERACTION_HOVER: TargetAndTransition = {
  y: -2,
  scale: 1.015,
  transition: MOTION_INTERACTION_TRANSITION,
}

export const MOTION_INTERACTION_TAP: TargetAndTransition = {
  scale: 0.98,
  transition: MOTION_INTERACTION_TRANSITION,
}

export const MOTION_CARD_HOVER: TargetAndTransition = {
  y: -6,
  scale: 1.012,
  transition: MOTION_INTERACTION_TRANSITION,
}

export const MOTION_CARD_TAP: TargetAndTransition = {
  scale: 0.99,
  transition: MOTION_INTERACTION_TRANSITION,
}

export const MOTION_AVATAR_HOVER: TargetAndTransition = {
  scale: 1.045,
  transition: MOTION_INTERACTION_TRANSITION,
}

// Entrance / exit for dropdowns, mobile menus, dialogs, tabs, and toasts.
// Use inside <AnimatePresence initial={false}>.
export const overlayVariants: Variants = {
  hidden: { opacity: 0, y: -8, scale: 0.99 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: MOTION_OVERLAY_TRANSITION,
  },
  exit: {
    opacity: 0,
    y: -6,
    scale: 0.99,
    transition: MOTION_INTERACTION_TRANSITION,
  },
}

// Instant, motion-free variant set for overlays when useReducedMotion() is true.
export const reducedOverlayVariants: Variants = {
  hidden: { opacity: 0 },
  visible: { opacity: 1, transition: { duration: 0 } },
  exit: { opacity: 0, transition: { duration: 0 } },
}

// Lightweight route fade-in used by client/app/template.tsx; never blocks navigation.
// Transition is passed by the template so reduced-motion users can disable it cleanly.
export const pageTransitionVariants: Variants = {
  hidden: { opacity: 0, y: 10 },
  visible: { opacity: 1, y: 0 },
}
