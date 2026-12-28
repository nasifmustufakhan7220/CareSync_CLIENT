"use client";

import { useEffect, useState } from "react";
import { motion } from "motion/react";
import { RotateCw } from "lucide-react";

import { StateMessage } from "@/components/admin/user-display";
import { StatCardGrid } from "@/components/dashboard/stat-card-grid";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  AdminPaymentsApiError,
  getAdminPayments,
  type AdminPayment,
  type AdminPaymentList,
  type PaymentStatusFilter,
} from "@/lib/api/admin-payments";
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
import { formatBdt, formatDateTime } from "@/lib/receipt";

const FILTERS: { label: string; status: PaymentStatusFilter }[] = [
  { label: "All", status: null },
  { label: "Paid", status: "Paid" },
  { label: "Unpaid", status: "Unpaid" },
];

// What happened to an unpaid try, in plain words.
const RESULT_LABELS: Record<AdminPayment["outcome"], string> = {
  OPEN: "Waiting for payment",
  SUCCESS: "Payment received",
  FAILED: "Payment failed",
  CANCELLED: "Cancelled by patient",
  EXPIRED: "Not paid in time",
};

// Every SSLCommerz payment record. DashboardShell already blocks other roles; the
// server is the real security check and answers admins only.
export default function TransactionAuditPage() {
  const { data: session } = useSession();
  const sessionUserId = session?.user.id;

  const [status, setStatus] = useState<PaymentStatusFilter>(null);
  const [page, setPage] = useState(1);
  const [reloadCount, setReloadCount] = useState(0);
  const [data, setData] = useState<AdminPaymentList | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!sessionUserId) return;
    // Ignore a slow answer if the filter or page changed in the meantime.
    let ignore = false;
    getAdminPayments(sessionUserId, status, page).then(
      (list) => {
        if (ignore) return;
        setData(list);
        setLoadError(null);
      },
      (error: unknown) => {
        if (ignore) return;
        const isKnown = error instanceof AdminPaymentsApiError || error instanceof AuthTokenError;
        setLoadError(isKnown ? error.message : "Could not load the payment records. Please try again.");
      },
    );
    return () => {
      ignore = true;
    };
  }, [sessionUserId, status, page, reloadCount]);

  if (!sessionUserId) return null;

  function chooseFilter(next: PaymentStatusFilter) {
    setStatus(next);
    setPage(1);
  }

  return (
    <section className="w-full space-y-6" aria-labelledby="audit-heading">
      <motion.div variants={fadeUpVariants} initial="hidden" whileInView="visible" viewport={MOTION_VIEWPORT_ONCE}>
        <h2 id="audit-heading" className="text-xl font-semibold text-foreground">
          Transaction Audit
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Every payment record processed through SSLCommerz, newest first. Times are in Asia/Dhaka.
        </p>
      </motion.div>

      {loadError ? (
        <StateMessage title="Could not load the payment records" message={loadError}>
          <motion.button
            type="button"
            onClick={() => {
              setLoadError(null);
              setReloadCount((count) => count + 1);
            }}
            whileHover={MOTION_INTERACTION_HOVER}
            whileTap={MOTION_INTERACTION_TAP}
            className={buttonVariants({ variant: "outline", className: "mt-4" })}
          >
            <RotateCw aria-hidden="true" />
            Retry
          </motion.button>
        </StateMessage>
      ) : !data ? (
        <StateMessage title="Loading the payment records" message="Please wait a moment." />
      ) : (
        <>
          <StatCardGrid
            className="sm:grid-cols-2 xl:grid-cols-4"
            cards={[
              {
                label: "Payment records",
                value: String(data.summary.totalRecords),
                hint: "Every payment try, paid or not",
              },
              {
                label: "Paid",
                value: String(data.summary.paidRecords),
                hint: `${formatBdt(data.summary.paidAmountBdt)} received`,
              },
              {
                label: "Unpaid",
                value: String(data.summary.unpaidRecords),
                hint: "Failed, cancelled, expired or waiting",
              },
              {
                label: "Refunds needed",
                value: String(data.summary.refundsNeeded),
                hint: "Paid, but the appointment was not kept",
              },
            ]}
          />

          <div role="group" aria-label="Filter payment records" className="flex flex-wrap gap-2">
            {FILTERS.map((filter) => (
              <motion.button
                key={filter.label}
                type="button"
                aria-pressed={status === filter.status}
                onClick={() => chooseFilter(filter.status)}
                whileHover={MOTION_INTERACTION_HOVER}
                whileTap={MOTION_INTERACTION_TAP}
                className={buttonVariants({
                  variant: status === filter.status ? "default" : "outline",
                  size: "sm",
                })}
              >
                {filter.label}
              </motion.button>
            ))}
          </div>

          {data.payments.length === 0 ? (
            <StateMessage
              title="No payment records"
              message={
                data.summary.totalRecords === 0
                  ? "Payments appear here when patients pay for appointments."
                  : "There are no records for this filter."
              }
            />
          ) : (
            <PaymentTable payments={data.payments} />
          )}

          <div className="flex flex-wrap items-center justify-between gap-3">
            <p className="text-sm text-muted-foreground" aria-live="polite">
              {data.total} {data.total === 1 ? "record" : "records"}, page {data.page} of {data.totalPages}
            </p>
            <div className="flex gap-2">
              <Button variant="outline" size="lg" disabled={data.page <= 1} onClick={() => setPage(data.page - 1)}>
                Previous
              </Button>
              <Button
                variant="outline"
                size="lg"
                disabled={data.page >= data.totalPages}
                onClick={() => setPage(data.page + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </>
      )}
    </section>
  );
}

function PaymentTable({ payments }: { payments: AdminPayment[] }) {
  return (
    <div className="relative overflow-x-auto rounded-2xl border border-border bg-card shadow-sm">
      <table className="w-full min-w-200 text-left text-sm">
        <caption className="sr-only">Payment records</caption>
        <thead className="border-b border-border bg-muted/40 text-muted-foreground">
          <tr>
            <th scope="col" className="px-4 py-3 font-medium">Transaction</th>
            <th scope="col" className="px-4 py-3 font-medium">Patient and doctor</th>
            <th scope="col" className="px-4 py-3 font-medium">Amount</th>
            <th scope="col" className="px-4 py-3 font-medium">Payment</th>
            <th scope="col" className="px-4 py-3 font-medium">Appointment</th>
            <th scope="col" className="px-4 py-3 font-medium">Date</th>
          </tr>
        </thead>
        <tbody>
          {payments.map((payment, index) => (
            <motion.tr
              key={payment.transactionId}
              variants={fadeUpVariants}
              initial="hidden"
              whileInView="visible"
              viewport={MOTION_VIEWPORT_CARD}
              transition={{ ...MOTION_REVEAL_TRANSITION, delay: getStaggerDelay(index) }}
              className="border-b border-border align-top last:border-b-0"
            >
              <td className="px-4 py-3">
                <p className="font-mono text-xs break-all text-foreground">{payment.transactionId}</p>
                <p className="mt-1 text-xs text-muted-foreground">
                  Booking <span className="font-mono break-all">{payment.bookingId}</span>
                </p>
              </td>
              <td className="px-4 py-3">
                <p className="font-medium text-foreground">{payment.patientName}</p>
                <p className="mt-1 text-xs text-muted-foreground">{payment.doctorName}</p>
              </td>
              <td className="px-4 py-3 whitespace-nowrap text-foreground">
                {formatBdt(payment.amountBdt)}
                {payment.method && <p className="mt-1 text-xs text-muted-foreground">{payment.method}</p>}
              </td>
              <td className="px-4 py-3">
                <span
                  className={`rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap ${
                    payment.status === "Paid"
                      ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                      : "bg-muted text-muted-foreground"
                  }`}
                >
                  {payment.status}
                </span>
                <p className="mt-1 text-xs text-muted-foreground">{RESULT_LABELS[payment.outcome]}</p>
                {payment.needsRefund && (
                  <p className="mt-1 text-xs font-medium text-destructive">Refund needed</p>
                )}
              </td>
              <td className="px-4 py-3 whitespace-nowrap text-foreground">
                {payment.appointmentStatus ?? "Deleted"}
              </td>
              <td className="px-4 py-3 text-muted-foreground">
                {formatDateTime(payment.paidAt ?? payment.createdAt)}
                <p className="mt-1 text-xs">{payment.paidAt ? "Paid" : "Started"}</p>
              </td>
            </motion.tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
