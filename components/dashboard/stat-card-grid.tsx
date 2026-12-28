"use client";

import { motion } from "motion/react";

import {
  cardRevealVariants,
  getStaggerDelay,
  MOTION_REVEAL_TRANSITION,
  MOTION_VIEWPORT_CARD,
} from "@/lib/motion";
import { cn } from "@/lib/utils";

export type StatCard = { label: string; value: string; hint: string };

// A row of number cards, shared by the analytics pages.
export function StatCardGrid({ cards, className }: { cards: StatCard[]; className: string }) {
  return (
    <dl className={cn("grid grid-cols-1 gap-4", className)}>
      {cards.map((card, index) => (
        <motion.div
          key={card.label}
          variants={cardRevealVariants}
          initial="hidden"
          whileInView="visible"
          viewport={MOTION_VIEWPORT_CARD}
          transition={{ ...MOTION_REVEAL_TRANSITION, delay: getStaggerDelay(index) }}
          className="min-w-0 rounded-2xl border border-border bg-card p-5 shadow-sm"
        >
          <dt className="text-sm text-muted-foreground">{card.label}</dt>
          <dd className="mt-2 text-2xl font-semibold wrap-anywhere text-foreground">{card.value}</dd>
          <dd className="mt-1 text-xs text-muted-foreground">{card.hint}</dd>
        </motion.div>
      ))}
    </dl>
  );
}
