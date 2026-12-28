"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { motion } from "motion/react";
import { CircleCheck, CircleX, Clock, Loader2 } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { AuthTokenError } from "@/lib/api/auth-token";
import { getPayment, PaymentApiError, type Payment } from "@/lib/api/payments";
import { useSession } from "@/lib/auth-client";
import { MOTION_INTERACTION_HOVER, MOTION_INTERACTION_TAP, scaleInVariants } from "@/lib/motion";
import { downloadReceipt, formatBdt } from "@/lib/receipt";

function describe(payment: Payment) {
  if (payment.needsRefund) {
    return {
      Icon: Clock,
      title: "Payment received, but the appointment was not kept",
      message: "The slot was no longer free. Please contact support for a refund.",
    };
  }
  if (payment.status === "Paid") {
    return {
      Icon: CircleCheck,
      title: "Payment successful",
      message: "Your appointment is confirmed.",
    };
  }
  if (payment.outcome === "OPEN") {
    return {
      Icon: Clock,
      title: "Payment not confirmed yet",
      message: "Refresh this page in a moment. If you did not pay, you can try again from My Appointments.",
    };
  }
  return {
    Icon: CircleX,
    title: payment.outcome === "CANCELLED" ? "Payment cancelled" : "Payment not completed",
    message: "The appointment was cancelled and the slot is free again. You can book it once more.",
  };
}

export function PaymentResult({ transactionId }: { transactionId: string | null }) {
  const { data: session, isPending } = useSession();
  const sessionUserId = session?.user.id;

  const [payment, setPayment] = useState<Payment | null>(null);
  const [loadError, setLoadError] = useState<string | null>(null);

  useEffect(() => {
    if (!sessionUserId || !transactionId) return;
    getPayment(transactionId, sessionUserId).then(setPayment, (error: unknown) => {
      const isKnown = error instanceof PaymentApiError || error instanceof AuthTokenError;
      setLoadError(isKnown ? error.message : "Could not load the payment. Please refresh the page.");
    });
  }, [sessionUserId, transactionId]);

  const problem = !transactionId
    ? "This payment link is not complete. See Payment History for your payments."
    : !isPending && !session
      ? "Please sign in to see your payment."
      : loadError;

  const view = problem
    ? { Icon: CircleX, title: "Could not show the payment", message: problem }
    : payment
      ? describe(payment)
      : { Icon: Loader2, title: "Checking your payment", message: "Please wait a moment." };
  const isLoading = !problem && !payment;

  return (
    <main className="flex min-h-[70vh] items-center justify-center px-4 py-12">
      <motion.section
        variants={scaleInVariants}
        initial="hidden"
        animate="visible"
        aria-live="polite"
        className="w-full max-w-md rounded-2xl border border-border bg-card p-6 text-center shadow-sm sm:p-8"
      >
        <view.Icon
          aria-hidden="true"
          className={`mx-auto size-12 text-primary ${isLoading ? "motion-safe:animate-spin" : ""}`}
        />
        <h1 className="mt-4 text-xl font-semibold text-foreground">{view.title}</h1>
        <p className="mt-2 text-sm text-muted-foreground">{view.message}</p>

        {payment && (
          <dl className="mt-6 space-y-2 border-t border-border pt-4 text-left text-sm">
            <Row label="Doctor" value={payment.appointment.doctorName || "—"} />
            <Row label="Time" value={`${payment.appointment.date}, ${payment.appointment.startTime}`} />
            <Row label="Amount" value={formatBdt(payment.amountBdt)} />
            <Row label="Transaction" value={payment.transactionId} />
          </dl>
        )}

        {!isLoading && (
          <div className="mt-6 flex flex-col gap-2 sm:flex-row sm:justify-center">
            {session ? (
              <>
                <Link href="/dashboard/patient/my-appointments" className={buttonVariants()}>
                  My Appointments
                </Link>
                {payment?.status === "Paid" ? (
                  <motion.button
                    type="button"
                    onClick={() => downloadReceipt(payment, session.user.name)}
                    whileHover={MOTION_INTERACTION_HOVER}
                    whileTap={MOTION_INTERACTION_TAP}
                    className={buttonVariants({ variant: "outline" })}
                  >
                    Download receipt
                  </motion.button>
                ) : (
                  <Link
                    href="/dashboard/patient/payment-history"
                    className={buttonVariants({ variant: "outline" })}
                  >
                    Payment History
                  </Link>
                )}
              </>
            ) : (
              <Link href="/login" className={buttonVariants()}>
                Sign in
              </Link>
            )}
          </div>
        )}
      </motion.section>
    </main>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex justify-between gap-4">
      <dt className="shrink-0 text-muted-foreground">{label}</dt>
      <dd className="min-w-0 text-right wrap-anywhere text-foreground">{value}</dd>
    </div>
  );
}
