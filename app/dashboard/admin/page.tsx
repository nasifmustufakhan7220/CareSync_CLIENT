"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "motion/react";
import { RotateCw, Star } from "lucide-react";

import { StateMessage } from "@/components/admin/user-display";
import { StatCardGrid } from "@/components/dashboard/stat-card-grid";
import { buttonVariants } from "@/components/ui/button";
import {
  AdminAnalyticsApiError,
  getAdminAnalytics,
  type AdminAnalytics,
} from "@/lib/api/admin-analytics";
import { AuthTokenError } from "@/lib/api/auth-token";
import { useSession } from "@/lib/auth-client";
import {
  fadeUpVariants,
  getStaggerDelay,
  MOTION_INTERACTION_HOVER,
  MOTION_INTERACTION_TAP,
  MOTION_REVEAL_TRANSITION,
  MOTION_VIEWPORT_CARD,
  MOTION_VIEWPORT_ONCE,
} from "@/lib/motion";
import { formatBdt } from "@/lib/receipt";

const plural = (count: number, word: string) => `${count} ${word}${count === 1 ? "" : "s"}`;

// Platform totals for the admin. DashboardShell already blocks other roles; the server
// is the real security check and answers admins only.
export default function AdminOverviewPage() {
  const { data: session } = useSession();
  const sessionUserId = session?.user.id;

  const [analytics, setAnalytics] = useState<AdminAnalytics | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const fetchAnalytics = useCallback((userId: string) => {
    getAdminAnalytics(userId).then(setAnalytics, (error: unknown) => {
      const isKnown = error instanceof AdminAnalyticsApiError || error instanceof AuthTokenError;
      setLoadError(isKnown ? error.message : "Could not load the analytics. Please try again.");
    });
  }, []);

  useEffect(() => {
    if (sessionUserId) fetchAnalytics(sessionUserId);
  }, [sessionUserId, fetchAnalytics]);

  if (!sessionUserId) return null;

  return (
    <section className="w-full space-y-6" aria-labelledby="overview-heading">
      <motion.div variants={fadeUpVariants} initial="hidden" whileInView="visible" viewport={MOTION_VIEWPORT_ONCE}>
        <h2 id="overview-heading" className="text-xl font-semibold text-foreground">
          Global Overview Analytics
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Live totals for the whole platform. Open the page again to refresh them.
        </p>
      </motion.div>

      {loadError ? (
        <StateMessage title="Could not load the analytics" message={loadError}>
          <motion.button
            type="button"
            onClick={() => {
              setLoadError(null);
              fetchAnalytics(sessionUserId);
            }}
            whileHover={MOTION_INTERACTION_HOVER}
            whileTap={MOTION_INTERACTION_TAP}
            className={buttonVariants({ variant: "outline", className: "mt-4" })}
          >
            <RotateCw aria-hidden="true" />
            Retry
          </motion.button>
        </StateMessage>
      ) : !analytics ? (
        <StateMessage title="Loading the analytics" message="Please wait a moment." />
      ) : (
        <>
          <StatCardGrid
            className="md:grid-cols-3"
            cards={[
              {
                label: "Total platform revenue",
                value: formatBdt(analytics.totalRevenueBdt),
                hint: "Paid and completed consultations",
              },
              {
                label: "Total users",
                value: String(analytics.totalUsers),
                hint: `${plural(analytics.patients, "patient")}, ${plural(analytics.operators, "doctor")}, ${plural(analytics.admins, "admin")}`,
              },
              {
                label: "Active appointments",
                value: String(analytics.activeAppointments),
                hint: "Paid and confirmed, not completed yet",
              },
            ]}
          />
          <TopSpecialties specialties={analytics.topSpecialties} />
        </>
      )}
    </section>
  );
}

function TopSpecialties({ specialties }: { specialties: AdminAnalytics["topSpecialties"] }) {
  return (
    <section className="space-y-4" aria-labelledby="specialties-heading">
      <motion.div variants={fadeUpVariants} initial="hidden" whileInView="visible" viewport={MOTION_VIEWPORT_ONCE}>
        <h3 id="specialties-heading" className="text-base font-semibold text-foreground">
          Top specialties
        </h3>
        <p className="mt-1 text-sm text-muted-foreground">
          Ranked by the average patient rating of each specialty&apos;s verified doctors.
        </p>
      </motion.div>

      {specialties.length === 0 ? (
        <StateMessage
          title="No rated specialties yet"
          message="Specialties appear here after patients rate verified doctors."
        />
      ) : (
        <ol className="space-y-3">
          {specialties.map((specialty, index) => (
            <motion.li
              key={specialty.name}
              variants={fadeUpVariants}
              initial="hidden"
              whileInView="visible"
              viewport={MOTION_VIEWPORT_CARD}
              transition={{ ...MOTION_REVEAL_TRANSITION, delay: getStaggerDelay(index) }}
              className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 rounded-2xl border border-border bg-card p-4 shadow-sm"
            >
              <div className="flex min-w-0 items-center gap-3">
                <span className="flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-sm font-semibold text-foreground">
                  {index + 1}
                </span>
                <div className="min-w-0">
                  <p className="font-medium wrap-anywhere text-foreground">{specialty.name}</p>
                  <p className="text-xs text-muted-foreground">
                    {plural(specialty.doctors, "rated doctor")}, {plural(specialty.reviewCount, "review")}
                  </p>
                </div>
              </div>
              <p className="flex items-center gap-1 text-sm font-semibold text-foreground">
                <Star aria-hidden="true" className="size-4 fill-amber-500 text-amber-500" />
                {specialty.averageRating.toFixed(1)} / 5
              </p>
            </motion.li>
          ))}
        </ol>
      )}
    </section>
  );
}
