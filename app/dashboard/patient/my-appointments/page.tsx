"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { RotateCw, Star } from "lucide-react";
import { toast } from "sonner";

import PrescriptionDialog from "@/components/prescription-dialog";
import ReviewDialog from "@/components/review-dialog";
import { buttonVariants } from "@/components/ui/button";
import { AuthTokenError } from "@/lib/api/auth-token";
import {
  cancelPatientAppointment,
  getPatientAppointments,
  PatientAppointmentApiError,
  type PatientAppointment,
} from "@/lib/api/patient-appointments";
import { PaymentApiError, startPayment } from "@/lib/api/payments";
import { useSession } from "@/lib/auth-client";
import {
  fadeInVariants,
  fadeUpVariants,
  getStaggerDelay,
  MOTION_INTERACTION_HOVER,
  MOTION_INTERACTION_TAP,
  MOTION_REVEAL_TRANSITION,
  MOTION_VIEWPORT_CARD,
  MOTION_VIEWPORT_ONCE,
} from "@/lib/motion";

const MODE_LABELS: Record<string, string> = {
  IN_PERSON: "In Person",
  ONLINE: "Online",
};

// Badge colour per stored status value (D-009). The text itself is always the stored value.
const STATUS_BADGE_CLASSES: Record<string, string> = {
  Pending: "bg-amber-500/10 text-amber-700 dark:text-amber-300",
  Confirmed: "bg-sky-500/10 text-sky-700 dark:text-sky-300",
  Completed: "bg-emerald-500/10 text-emerald-700 dark:text-emerald-300",
  Cancelled: "bg-muted text-muted-foreground",
};

function getErrorMessage(error: unknown, fallback: string): string {
  if (
    error instanceof PatientAppointmentApiError ||
    error instanceof PaymentApiError ||
    error instanceof AuthTokenError
  ) {
    return error.message;
  }
  return fallback;
}

// "14:35" in Asia/Dhaka, the time zone used across this page.
function formatDhakaTime(isoDate: string): string {
  return new Intl.DateTimeFormat("en-GB", { timeStyle: "short", timeZone: "Asia/Dhaka" }).format(
    new Date(isoDate),
  );
}

// The patient's own appointments. DashboardShell already blocks other roles;
// the server is the real security check (it only returns this patient's bookings).
export default function MyAppointmentsPage() {
  const { data: session } = useSession();
  const sessionUserId = session?.user.id;

  const [appointments, setAppointments] = useState<PatientAppointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Which row is asking "Are you sure?", which row is being cancelled, and the last cancel or payment error.
  const [confirmingId, setConfirmingId] = useState<string | null>(null);
  const [cancellingId, setCancellingId] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);
  const [payingId, setPayingId] = useState<string | null>(null);
  // The appointment whose prescription is open.
  const [viewingPrescription, setViewingPrescription] = useState<PatientAppointment | null>(null);
  const [reviewing, setReviewing] = useState<PatientAppointment | null>(null);

  // Fetches the list. State changes only after the server answers.
  const fetchAppointments = useCallback((userId: string) => {
    getPatientAppointments(userId).then(
      (items) => {
        setAppointments(items);
        setLoadError(null);
        setLoading(false);
      },
      (error: unknown) => {
        setLoadError(getErrorMessage(error, "Could not load your appointments. Please try again."));
        setLoading(false);
      },
    );
  }, []);

  useEffect(() => {
    if (sessionUserId) fetchAppointments(sessionUserId);
  }, [sessionUserId, fetchAppointments]);

  // Shows the loading state again and reloads the full list from the server.
  function reloadAppointments() {
    if (!sessionUserId) return;
    setLoading(true);
    setLoadError(null);
    fetchAppointments(sessionUserId);
  }

  async function handleCancel(appointmentId: string) {
    if (!sessionUserId) return;

    setCancellingId(appointmentId);
    setActionError(null);
    try {
      await cancelPatientAppointment(appointmentId, sessionUserId);
      setConfirmingId(null);
      // Reload so the status and canCancel come straight from the server.
      fetchAppointments(sessionUserId);
    } catch (error) {
      setActionError(getErrorMessage(error, "Could not cancel the appointment. Please try again."));
    } finally {
      setCancellingId(null);
    }
  }

  // Opens the SSLCommerz page. The button stays disabled until the browser leaves.
  async function handlePay(appointmentId: string) {
    if (!sessionUserId) return;

    setPayingId(appointmentId);
    setActionError(null);
    try {
      window.location.assign(await startPayment(appointmentId, sessionUserId));
    } catch (error) {
      setActionError(getErrorMessage(error, "Could not start the payment. Please try again."));
      setPayingId(null);
      // The appointment may have expired or been paid meanwhile.
      fetchAppointments(sessionUserId);
    }
  }

  if (!sessionUserId) return null;

  return (
    <section className="w-full space-y-6" aria-labelledby="my-appointments-heading">
      <motion.div variants={fadeUpVariants} initial="hidden" whileInView="visible" viewport={MOTION_VIEWPORT_ONCE}>
        <h2 id="my-appointments-heading" className="text-xl font-semibold text-foreground">
          My Appointments
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Your booked consultations. Times are in Asia/Dhaka, 24-hour format.
        </p>
      </motion.div>

      <AnimatePresence>
        {actionError && (
          <motion.p
            key="action-error"
            role="alert"
            variants={fadeInVariants}
            initial="hidden"
            animate="visible"
            exit="hidden"
            className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            {actionError}
          </motion.p>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait" initial={false}>
        {loading ? (
          <StateMessage key="loading" title="Loading your appointments" message="Please wait a moment." />
        ) : loadError ? (
          <StateMessage key="error" title="Could not load your appointments" message={loadError}>
            <motion.button
              type="button"
              onClick={reloadAppointments}
              whileHover={MOTION_INTERACTION_HOVER}
              whileTap={MOTION_INTERACTION_TAP}
              className={buttonVariants({ variant: "outline", className: "mt-4" })}
            >
              <RotateCw aria-hidden="true" />
              Retry
            </motion.button>
          </StateMessage>
        ) : appointments.length === 0 ? (
          <StateMessage
            key="empty"
            title="No appointments yet"
            message="When you book a consultation, it will appear here."
          />
        ) : (
          <motion.div
            key="table"
            variants={fadeInVariants}
            initial="hidden"
            animate="visible"
            exit="hidden"
            // relative keeps sr-only elements inside; overflow-x-auto lets the table scroll on phones.
            className="relative overflow-x-auto rounded-2xl border border-border bg-card shadow-sm"
          >
            <table className="w-full min-w-180 text-left text-sm">
              <caption className="sr-only">Your appointments</caption>
              <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Doctor</th>
                  <th scope="col" className="px-4 py-3 font-medium">Date</th>
                  <th scope="col" className="px-4 py-3 font-medium">Time</th>
                  <th scope="col" className="px-4 py-3 font-medium">Mode</th>
                  <th scope="col" className="px-4 py-3 font-medium">Status</th>
                  <th scope="col" className="px-4 py-3 text-right font-medium">Actions</th>
                </tr>
              </thead>
              <tbody>
                {appointments.map((item, index) => (
                  <motion.tr
                    key={item.appointmentId}
                    variants={fadeUpVariants}
                    initial="hidden"
                    whileInView="visible"
                    viewport={MOTION_VIEWPORT_CARD}
                    transition={{ ...MOTION_REVEAL_TRANSITION, delay: getStaggerDelay(index) }}
                    className="border-b border-border last:border-b-0"
                  >
                    <td className="px-4 py-3 font-medium text-foreground">{item.doctorName || "—"}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-foreground">{item.appointmentDate}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-foreground">
                      {item.startTime}–{item.endTime}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap text-foreground">
                      {MODE_LABELS[item.consultationMode] ?? item.consultationMode}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <span
                        className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                          STATUS_BADGE_CLASSES[item.appointmentStatus] ?? "bg-muted text-foreground"
                        }`}
                      >
                        {item.appointmentStatus || "—"}
                      </span>
                      {item.canPay && item.paymentDueAt && (
                        <p className="mt-1 text-xs text-muted-foreground">
                          Pay before {formatDhakaTime(item.paymentDueAt)}
                        </p>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <div className="flex items-center justify-end gap-2">
                        {item.canPay && confirmingId !== item.appointmentId && (
                          <motion.button
                            type="button"
                            onClick={() => handlePay(item.appointmentId)}
                            disabled={payingId !== null}
                            whileHover={MOTION_INTERACTION_HOVER}
                            whileTap={MOTION_INTERACTION_TAP}
                            aria-label={`Pay for appointment with ${item.doctorName} on ${item.appointmentDate}`}
                            className={buttonVariants({ size: "sm" })}
                          >
                            {payingId === item.appointmentId ? "Opening…" : "Pay now"}
                          </motion.button>
                        )}
                        {item.hasPrescription && (
                          <motion.button
                            type="button"
                            onClick={() => setViewingPrescription(item)}
                            whileHover={MOTION_INTERACTION_HOVER}
                            whileTap={MOTION_INTERACTION_TAP}
                            aria-label={`View prescription from ${item.doctorName} for ${item.appointmentDate}`}
                            className={buttonVariants({ variant: "outline", size: "sm" })}
                          >
                            Prescription
                          </motion.button>
                        )}
                        {item.canReview ? (
                          <motion.button
                            type="button"
                            onClick={() => setReviewing(item)}
                            whileHover={MOTION_INTERACTION_HOVER}
                            whileTap={MOTION_INTERACTION_TAP}
                            aria-label={`Rate ${item.doctorName} for ${item.appointmentDate}`}
                            className={buttonVariants({ size: "sm" })}
                          >
                            <Star aria-hidden="true" />
                            Rate doctor
                          </motion.button>
                        ) : item.ratedStars !== null ? (
                          <span className="inline-flex items-center gap-1 text-xs text-muted-foreground">
                            <Star aria-hidden="true" className="size-3.5 fill-amber-500 text-amber-500" />
                            You rated {item.ratedStars}/5
                          </span>
                        ) : !item.canCancel ? (
                          <span className="text-xs text-muted-foreground">—</span>
                        ) : confirmingId === item.appointmentId ? (
                          <>
                            <span className="text-xs whitespace-nowrap text-muted-foreground">Cancel this?</span>
                            <motion.button
                              type="button"
                              onClick={() => handleCancel(item.appointmentId)}
                              disabled={cancellingId === item.appointmentId}
                              whileHover={MOTION_INTERACTION_HOVER}
                              whileTap={MOTION_INTERACTION_TAP}
                              className={buttonVariants({ variant: "destructive", size: "sm" })}
                            >
                              {cancellingId === item.appointmentId ? "Cancelling…" : "Yes, cancel"}
                            </motion.button>
                            <motion.button
                              type="button"
                              onClick={() => setConfirmingId(null)}
                              disabled={cancellingId === item.appointmentId}
                              whileHover={MOTION_INTERACTION_HOVER}
                              whileTap={MOTION_INTERACTION_TAP}
                              className={buttonVariants({ variant: "outline", size: "sm" })}
                            >
                              Keep
                            </motion.button>
                          </>
                        ) : (
                          <motion.button
                            type="button"
                            onClick={() => {
                              setActionError(null);
                              setConfirmingId(item.appointmentId);
                            }}
                            whileHover={MOTION_INTERACTION_HOVER}
                            whileTap={MOTION_INTERACTION_TAP}
                            aria-label={`Cancel appointment with ${item.doctorName} on ${item.appointmentDate}`}
                            className={buttonVariants({ variant: "outline", size: "sm" })}
                          >
                            Cancel
                          </motion.button>
                        )}
                      </div>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </motion.div>
        )}
      </AnimatePresence>

      {reviewing && (
        <ReviewDialog
          key={reviewing.appointmentId}
          appointmentId={reviewing.appointmentId}
          doctorName={reviewing.doctorName}
          sessionUserId={sessionUserId}
          onSaved={() => {
            setReviewing(null);
            toast.success("Thank you for your rating.");
            fetchAppointments(sessionUserId);
          }}
          onClose={() => setReviewing(null)}
        />
      )}

      {viewingPrescription && (
        <PrescriptionDialog
          key={viewingPrescription.appointmentId}
          mode="view"
          appointmentId={viewingPrescription.appointmentId}
          patientName={session?.user.name ?? ""}
          appointmentDate={viewingPrescription.appointmentDate}
          hasPrescription
          sessionUserId={sessionUserId}
          onClose={() => setViewingPrescription(null)}
        />
      )}
    </section>
  );
}

// A simple card used for the loading, error, and empty states.
function StateMessage({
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
