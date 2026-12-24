import type { Variants, ViewportOptions } from "motion/react"

// Single source of truth for CareSync motion, used by every feature (AGENTS.md §11).
// Keep values calm and consistent: transform + opacity only, ease-out settle, small distances.

export const MOTION_EASE = [0.22, 1, 0.36, 1] as const

export const MOTION_DURATION = {
  fast: 0.16,
  base: 0.28,
  relaxed: 0.42,
} as const

export const MOTION_STAGGER = 0.08

// Slow decorative ambient loops (only for non-essential background/badge float).
// Always gate these with useReducedMotion() in the component.
export const MOTION_AMBIENT_DURATION = {
  slow: 8,
  gentle: 5,
} as const

export const MOTION_AMBIENT_EASE = "easeInOut" as const

// Viewport presets for whileInView. `once: true` prevents replay on scroll up/down.
export const MOTION_VIEWPORT_ONCE: ViewportOptions = { once: true, amount: 0.2 }
export const MOTION_VIEWPORT_TALL: ViewportOptions = { once: true, amount: 0.15 }

export const MOTION_REVEAL_TRANSITION = {
  duration: MOTION_DURATION.base,
  ease: MOTION_EASE,
}

export const MOTION_INTERACTION_TRANSITION = {
  duration: MOTION_DURATION.fast,
  ease: MOTION_EASE,
}

// Fade only: subtle entrance for small text, badges, and feedback states.
export const fadeInVariants: Variants = {
  hidden: { opacity: 0 },
  visible: {
    opacity: 1,
    transition: MOTION_REVEAL_TRANSITION,
  },
}

// Fade + gentle rise: default reveal for headings, content blocks, and cards.
export const fadeUpVariants: Variants = {
  hidden: { opacity: 0, y: 16 },
  visible: {
    opacity: 1,
    y: 0,
    transition: MOTION_REVEAL_TRANSITION,
  },
}

// Fade + subtle scale: suited to images, panels, and emphasized cards.
export const scaleInVariants: Variants = {
  hidden: { opacity: 0, y: 12, scale: 0.98 },
  visible: {
    opacity: 1,
    y: 0,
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
      delayChildren: 0.04,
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
    scale: 1.01,
    transition: MOTION_INTERACTION_TRANSITION,
  },
  tap: {
    scale: 0.97,
    transition: MOTION_INTERACTION_TRANSITION,
  },
}

// Entrance / exit for dropdowns, mobile menus, dialogs, tabs, and toasts.
// Use inside <AnimatePresence initial={false}>.
export const overlayVariants: Variants = {
  hidden: { opacity: 0, y: -8, scale: 0.99 },
  visible: {
    opacity: 1,
    y: 0,
    scale: 1,
    transition: MOTION_REVEAL_TRANSITION,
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
  hidden: { opacity: 0, y: 8 },
  visible: { opacity: 1, y: 0 },
}
