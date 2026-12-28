"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "motion/react";
import { RotateCw } from "lucide-react";

import { StateMessage } from "@/components/admin/user-display";
import { buttonVariants } from "@/components/ui/button";
import { AuthTokenError } from "@/lib/api/auth-token";
import {
  getOperatorAnalytics,
  OperatorAnalyticsApiError,
  type OperatorAnalytics,
  type OperatorPayment,
} from "@/lib/api/operator-analytics";
import { useSession } from "@/lib/auth-client";
import {
  cardRevealVariants,
  fadeUpVariants,
  getStaggerDelay,
  MOTION_INTERACTION_HOVER,
  MOTION_INTERACTION_TAP,
  MOTION_REVEAL_TRANSITION,
  MOTION_VIEWPORT_CARD,
  MOTION_VIEWPORT_ONCE,
} from "@/lib/motion";
import { formatBdt, formatDateTime } from "@/lib/receipt";
import { cn } from "@/lib/utils";

const FILTERS = ["All", "Paid", "Failed", "Cancelled", "Not completed"] as const;
type PaymentFilter = (typeof FILTERS)[number];

const BADGE_CLASSES: Record<Exclude<PaymentFilter, "All">, string> = {
  Paid: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  Failed: "bg-destructive/10 text-destructive",
  Cancelled: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
  "Not completed": "bg-muted text-muted-foreground",
};

// Puts each payment in exactly one group.
function getGroup(payment: OperatorPayment): Exclude<PaymentFilter, "All"> {
  if (payment.status === "Paid") return "Paid";
  if (payment.outcome === "FAILED") return "Failed";
  if (payment.outcome === "CANCELLED") return "Cancelled";
  return "Not completed";
}

function getNote(payment: OperatorPayment): string | null {
  if (payment.needsRefund) return "Appointment not kept, refund needed";
  if (payment.outcome === "EXPIRED") return "Not paid in time";
  if (payment.outcome === "OPEN" && payment.appointmentStatus === "Pending") return "Waiting for payment";
  return null;
}

// "2026-12" becomes "December 2026".
function formatMonth(month: string): string {
  return new Intl.DateTimeFormat("en-GB", { month: "long", year: "numeric", timeZone: "UTC" }).format(
    new Date(`${month}-01T00:00:00Z`),
  );
}

// The operator's own numbers. DashboardShell already blocks other roles; the server is
// the real security check and only returns this operator's data.
export default function OperatorAnalyticsPage() {
  const { data: session } = useSession();
  const sessionUserId = session?.user.id;

  const [analytics, setAnalytics] = useState<OperatorAnalytics | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const fetchAnalytics = useCallback((userId: string) => {
    getOperatorAnalytics(userId).then(setAnalytics, (error: unknown) => {
      const isKnown = error instanceof OperatorAnalyticsApiError || error instanceof AuthTokenError;
      setLoadError(isKnown ? error.message : "Could not load your analytics. Please try again.");
    });
  }, []);

  useEffect(() => {
    if (sessionUserId) fetchAnalytics(sessionUserId);
  }, [sessionUserId, fetchAnalytics]);

  if (!sessionUserId) return null;

  return (
    <section className="w-full space-y-6" aria-labelledby="analytics-heading">
      <motion.div variants={fadeUpVariants} initial="hidden" whileInView="visible" viewport={MOTION_VIEWPORT_ONCE}>
        <h2 id="analytics-heading" className="text-xl font-semibold text-foreground">
          Analytics & Earnings
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Only appointments and payments for your own slots. Times are in Asia/Dhaka.
        </p>
      </motion.div>

      {loadError ? (
        <StateMessage title="Could not load your analytics" message={loadError}>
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
        <StateMessage title="Loading your analytics" message="Please wait a moment." />
      ) : (
        <>
          <StatCards analytics={analytics} />
          <Payments payments={analytics.payments} />
          <MonthlyAppointments months={analytics.monthlyAppointments} />
        </>
      )}
    </section>
  );
}

function StatCards({ analytics }: { analytics: OperatorAnalytics }) {
  // The three main numbers of the page come first.
  const mainCards = [
    {
      label: "Total appointments",
      value: String(analytics.totalAppointments),
      hint: "Every status included",
    },
    {
      label: "Revenue generated",
      value: formatBdt(analytics.totalRevenueBdt),
      hint: "Paid and completed consultations",
    },
    {
      label: "Patient feedback score",
      value: analytics.averageRating === null ? "—" : `${analytics.averageRating.toFixed(1)} / 5`,
      hint:
        analytics.reviewCount === 0
          ? "No reviews yet"
          : `Average of ${analytics.reviewCount} ${analytics.reviewCount === 1 ? "review" : "reviews"}`,
    },
  ];
  const paymentCards = [
    {
      label: "Paid, not completed yet",
      value: formatBdt(analytics.awaitingCompletionBdt),
      hint: "Becomes revenue when you complete them",
    },
    {
      label: "Patients who paid",
      value: String(analytics.paidPatients),
      hint: "Each patient is counted once",
    },
  ];

  return (
    <div className="space-y-4">
      <CardGrid cards={mainCards} className="md:grid-cols-3" />
      <CardGrid cards={paymentCards} className="md:grid-cols-2" />
    </div>
  );
}

function CardGrid({
  cards,
  className,
}: {
  cards: { label: string; value: string; hint: string }[];
  className: string;
}) {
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
          className="rounded-2xl border border-border bg-card p-5 shadow-sm"
        >
          <dt className="text-sm text-muted-foreground">{card.label}</dt>
          <dd className="mt-2 text-2xl font-semibold text-foreground">{card.value}</dd>
          <dd className="mt-1 text-xs text-muted-foreground">{card.hint}</dd>
        </motion.div>
      ))}
    </dl>
  );
}

function Payments({ payments }: { payments: OperatorPayment[] }) {
  const [filter, setFilter] = useState<PaymentFilter>("All");
  const visible = filter === "All" ? payments : payments.filter((item) => getGroup(item) === filter);

  return (
    <section className="space-y-4" aria-labelledby="payments-heading">
      <motion.div
        variants={fadeUpVariants}
        initial="hidden"
        whileInView="visible"
        viewport={MOTION_VIEWPORT_ONCE}
        className="space-y-3"
      >
        <h3 id="payments-heading" className="text-base font-semibold text-foreground">
          Patient payments
        </h3>
        <div role="group" aria-label="Filter payments" className="flex flex-wrap gap-2">
          {FILTERS.map((name) => {
            const count =
              name === "All" ? payments.length : payments.filter((item) => getGroup(item) === name).length;
            return (
              <motion.button
                key={name}
                type="button"
                aria-pressed={filter === name}
                onClick={() => setFilter(name)}
                whileHover={MOTION_INTERACTION_HOVER}
                whileTap={MOTION_INTERACTION_TAP}
                className={buttonVariants({ variant: filter === name ? "default" : "outline", size: "sm" })}
              >
                {name} ({count})
              </motion.button>
            );
          })}
        </div>
      </motion.div>

      {visible.length === 0 ? (
        <StateMessage
          title={payments.length === 0 ? "No payments yet" : "No payments in this group"}
          message={
            payments.length === 0
              ? "When patients pay for your slots, their payments will appear here."
              : "Choose another filter to see more payments."
          }
        />
      ) : (
        <div className="relative overflow-x-auto rounded-2xl border border-border bg-card shadow-sm">
          <table className="w-full min-w-200 text-left text-sm">
            <caption className="sr-only">Patient payments</caption>
            <thead className="border-b border-border bg-muted/40 text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Patient</th>
                <th scope="col" className="px-4 py-3 font-medium">Appointment</th>
                <th scope="col" className="px-4 py-3 font-medium">Amount</th>
                <th scope="col" className="px-4 py-3 font-medium">Payment</th>
                <th scope="col" className="px-4 py-3 font-medium">Date</th>
              </tr>
            </thead>
            <tbody>
              {visible.map((payment, index) => (
                <motion.tr
                  key={payment.transactionId}
                  variants={fadeUpVariants}
                  initial="hidden"
                  whileInView="visible"
                  viewport={MOTION_VIEWPORT_CARD}
                  transition={{ ...MOTION_REVEAL_TRANSITION, delay: getStaggerDelay(index) }}
                  className="border-b border-border last:border-b-0"
                >
                  <td className="px-4 py-3 font-medium text-foreground">{payment.patientName}</td>
                  <td className="px-4 py-3 whitespace-nowrap text-foreground">
                    {payment.appointmentDate} {payment.startTime}
                    <p className="mt-1 text-xs text-muted-foreground">{payment.appointmentStatus}</p>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-foreground">{formatBdt(payment.amountBdt)}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${
                        BADGE_CLASSES[getGroup(payment)]
                      }`}
                    >
                      {getGroup(payment)}
                    </span>
                    {getNote(payment) && (
                      <p className="mt-1 text-xs text-muted-foreground">{getNote(payment)}</p>
                    )}
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-muted-foreground">
                    {formatDateTime(payment.date)}
                  </td>
                </motion.tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </section>
  );
}

function MonthlyAppointments({ months }: { months: OperatorAnalytics["monthlyAppointments"] }) {
  if (months.length === 0) return null;

  return (
    <motion.section
      variants={fadeUpVariants}
      initial="hidden"
      whileInView="visible"
      viewport={MOTION_VIEWPORT_ONCE}
      aria-labelledby="monthly-heading"
      className="rounded-2xl border border-border bg-card p-5 shadow-sm"
    >
      <h3 id="monthly-heading" className="text-base font-semibold text-foreground">
        Appointments per month
      </h3>
      <p className="mt-1 text-sm text-muted-foreground">
        Counted by booking date, every status included. Shows the latest 12 months with bookings.
      </p>
      <dl className="mt-4 divide-y divide-border text-sm">
        {months.map((item) => (
          <div key={item.month} className="flex justify-between py-2">
            <dt className="text-muted-foreground">{formatMonth(item.month)}</dt>
            <dd className="font-medium text-foreground">{item.appointments}</dd>
          </div>
        ))}
      </dl>
    </motion.section>
  );
}
