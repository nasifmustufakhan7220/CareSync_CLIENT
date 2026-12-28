"use client";

import { useCallback, useEffect, useState } from "react";
import { motion } from "motion/react";
import { Download, RotateCw } from "lucide-react";

import { StateMessage } from "@/components/admin/user-display";
import { buttonVariants } from "@/components/ui/button";
import { AuthTokenError } from "@/lib/api/auth-token";
import { getPayments, PaymentApiError, type Payment } from "@/lib/api/payments";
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
import { downloadReceipt, formatBdt, formatDateTime } from "@/lib/receipt";

// Why a payment is (still) unpaid, or what happens with money that must go back.
function getNote(payment: Payment): string | null {
  if (payment.needsRefund) return "Appointment not kept. Contact support for a refund.";
  switch (payment.outcome) {
    case "OPEN":
      // After another try was paid, this one is no longer waiting.
      return payment.appointment.status === "Pending" ? "Waiting for payment" : "Not completed";
    case "FAILED":
      return "Payment failed";
    case "CANCELLED":
      return "Payment cancelled";
    case "EXPIRED":
      return "Not paid in time";
    default:
      return null;
  }
}

// The patient's own payments. The server only returns payments of the signed-in patient.
export default function PaymentHistoryPage() {
  const { data: session } = useSession();
  const sessionUserId = session?.user.id;

  const [payments, setPayments] = useState<Payment[] | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  const fetchPayments = useCallback((userId: string) => {
    getPayments(userId).then(setPayments, (error: unknown) => {
      const isKnown = error instanceof PaymentApiError || error instanceof AuthTokenError;
      setLoadError(isKnown ? error.message : "Could not load your payments. Please try again.");
    });
  }, []);

  useEffect(() => {
    if (sessionUserId) fetchPayments(sessionUserId);
  }, [sessionUserId, fetchPayments]);

  if (!session || !sessionUserId) return null;

  return (
    <section className="w-full space-y-6" aria-labelledby="payment-history-heading">
      <motion.div variants={fadeUpVariants} initial="hidden" whileInView="visible" viewport={MOTION_VIEWPORT_ONCE}>
        <h2 id="payment-history-heading" className="text-xl font-semibold text-foreground">
          Payment History
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Your payments in BDT. Times are in Asia/Dhaka. Receipts are available for paid appointments.
        </p>
      </motion.div>

      {loadError ? (
        <StateMessage title="Could not load your payments" message={loadError}>
          <motion.button
            type="button"
            onClick={() => {
              setLoadError(null);
              fetchPayments(sessionUserId);
            }}
            whileHover={MOTION_INTERACTION_HOVER}
            whileTap={MOTION_INTERACTION_TAP}
            className={buttonVariants({ variant: "outline", className: "mt-4" })}
          >
            <RotateCw aria-hidden="true" />
            Retry
          </motion.button>
        </StateMessage>
      ) : !payments ? (
        <StateMessage title="Loading your payments" message="Please wait a moment." />
      ) : payments.length === 0 ? (
        <StateMessage title="No payments yet" message="When you pay for a consultation, it will appear here." />
      ) : (
        <div className="relative overflow-x-auto rounded-2xl border border-border bg-card shadow-sm">
          <table className="w-full min-w-200 text-left text-sm">
            <caption className="sr-only">Your payments</caption>
            <thead className="border-b border-border bg-muted/40 text-muted-foreground">
              <tr>
                <th scope="col" className="px-4 py-3 font-medium">Transaction</th>
                <th scope="col" className="px-4 py-3 font-medium">Appointment</th>
                <th scope="col" className="px-4 py-3 font-medium">Amount</th>
                <th scope="col" className="px-4 py-3 font-medium">Status</th>
                <th scope="col" className="px-4 py-3 text-right font-medium">Receipt</th>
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
                  className="border-b border-border last:border-b-0"
                >
                  <td className="px-4 py-3">
                    <p className="font-mono text-xs text-foreground">{payment.transactionId}</p>
                    <p className="mt-1 text-xs text-muted-foreground">
                      {formatDateTime(payment.paidAt ?? payment.createdAt)}
                    </p>
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-medium text-foreground">{payment.appointment.doctorName || "—"}</p>
                    <p className="mt-1 text-xs whitespace-nowrap text-muted-foreground">
                      {payment.appointment.date} {payment.appointment.startTime}
                    </p>
                  </td>
                  <td className="px-4 py-3 whitespace-nowrap text-foreground">{formatBdt(payment.amountBdt)}</td>
                  <td className="px-4 py-3">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        payment.status === "Paid"
                          ? "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300"
                          : "bg-muted text-muted-foreground"
                      }`}
                    >
                      {payment.status}
                    </span>
                    {getNote(payment) && (
                      <p className="mt-1 text-xs text-muted-foreground">{getNote(payment)}</p>
                    )}
                  </td>
                  <td className="px-4 py-3 text-right">
                    {payment.status === "Paid" ? (
                      <motion.button
                        type="button"
                        onClick={() => downloadReceipt(payment, session.user.name)}
                        whileHover={MOTION_INTERACTION_HOVER}
                        whileTap={MOTION_INTERACTION_TAP}
                        aria-label={`Download receipt for ${payment.transactionId}`}
                        className={buttonVariants({ variant: "outline", size: "sm" })}
                      >
                        <Download aria-hidden="true" />
                        Download
                      </motion.button>
                    ) : (
                      <span className="text-xs text-muted-foreground">—</span>
                    )}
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
