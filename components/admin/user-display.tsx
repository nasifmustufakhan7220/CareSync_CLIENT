"use client";

import { useState } from "react";
import Image from "next/image";
import { motion } from "motion/react";

import type { AdminUserItem, UserRole } from "@/lib/api/admin-users";
import { fadeInVariants } from "@/lib/motion";
import { cn } from "@/lib/utils";

export const ROLE_LABELS: Record<UserRole, string> = {
  PATIENT: "Patient",
  OPERATOR: "Doctor / Operator",
  ADMIN: "Admin",
};

const AMBER = "bg-amber-500/10 text-amber-700 dark:text-amber-300";
const GREEN = "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300";
const SKY = "bg-sky-500/10 text-sky-700 dark:text-sky-300";
const VIOLET = "bg-violet-500/10 text-violet-700 dark:text-violet-300";
const RED = "bg-destructive/10 text-destructive";
const GREY = "bg-muted text-muted-foreground";

const BADGES: Record<string, { label: string; className: string }> = {
  PATIENT: { label: ROLE_LABELS.PATIENT, className: SKY },
  OPERATOR: { label: ROLE_LABELS.OPERATOR, className: "bg-primary/10 text-primary" },
  ADMIN: { label: ROLE_LABELS.ADMIN, className: VIOLET },
  PENDING: { label: "Pending", className: AMBER },
  VERIFIED: { label: "Verified", className: GREEN },
  ACCEPTED: { label: "Accepted", className: GREEN },
  REJECTED: { label: "Rejected", className: RED },
  CANCELLED: { label: "Cancelled", className: GREY },
  ACTIVE: { label: "Active", className: GREEN },
  INACTIVE: { label: "Inactive", className: RED },
};

// One badge for every role and status value.
export function UserBadge({ value }: { value: string | null }) {
  const badge = value ? BADGES[value] : undefined;
  return (
    <span
      className={cn(
        "inline-flex shrink-0 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap",
        badge?.className ?? GREY,
      )}
    >
      {badge?.label ?? "Not set"}
    </span>
  );
}

export function UserAvatar({ user }: { user: Pick<AdminUserItem, "name" | "imageUrl"> }) {
  const [imageFailed, setImageFailed] = useState(false);

  if (user.imageUrl && !imageFailed) {
    return (
      <Image
        src={user.imageUrl}
        alt=""
        width={48}
        height={48}
        unoptimized
        referrerPolicy="no-referrer"
        onError={() => setImageFailed(true)}
        className="size-12 shrink-0 rounded-full border border-border object-cover"
      />
    );
  }

  return (
    <span
      aria-hidden="true"
      className="inline-flex size-12 shrink-0 items-center justify-center rounded-full bg-primary/10 text-sm font-semibold text-primary"
    >
      {user.name
        .split(/\s+/)
        .slice(0, 2)
        .map((word) => word.charAt(0).toUpperCase())
        .join("")}
    </span>
  );
}

// Card for the loading, error and empty states.
export function StateMessage({
  title,
  message,
  children,
}: {
  title: string;
  message: string;
  children?: React.ReactNode;
}) {
  return (
    <motion.div
      variants={fadeInVariants}
      initial="hidden"
      animate="visible"
      exit="hidden"
      className="rounded-2xl border border-border bg-card p-6 text-center shadow-sm sm:p-8"
    >
      <h3 className="text-base font-semibold text-foreground">{title}</h3>
      <p className="mt-1 text-sm text-muted-foreground">{message}</p>
      {children}
    </motion.div>
  );
}
