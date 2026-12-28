"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { RotateCw } from "lucide-react";

import { buttonVariants } from "@/components/ui/button";
import { AuthTokenError } from "@/lib/api/auth-token";
import {
  getPatientCancelledAppointments,
  PatientAppointmentApiError,
  type PatientAppointment,
} from "@/lib/api/patient-appointments";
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

function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof PatientAppointmentApiError || error instanceof AuthTokenError) {
    return error.message;
  }
  return fallback;
}

// The patient's own Cancelled appointments (read-only). DashboardShell already
// blocks other roles; the server is the real check (owner + Cancelled status).
export default function CancelAppointmentPage() {
  const { data: session } = useSession();
  const sessionUserId = session?.user.id;

  const [appointments, setAppointments] = useState<PatientAppointment[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Fetches the latest list from the server. State changes only after it answers.
  const fetchCancelled = useCallback((userId: string) => {
    getPatientCancelledAppointments(userId).then(
      (items) => {
        setAppointments(items);
        setLoadError(null);
        setLoading(false);
      },
      (error: unknown) => {
        setLoadError(
          getErrorMessage(error, "Could not load your cancelled appointments. Please try again."),
        );
        setLoading(false);
      },
    );
  }, []);

  // Runs every time the page opens, so a just-cancelled appointment is always included.
  useEffect(() => {
    if (sessionUserId) fetchCancelled(sessionUserId);
  }, [sessionUserId, fetchCancelled]);

  function reloadCancelled() {
    if (!sessionUserId) return;
    setLoading(true);
    setLoadError(null);
    fetchCancelled(sessionUserId);
  }

  if (!sessionUserId) return null;

  return (
    <section className="w-full space-y-6" aria-labelledby="cancelled-appointments-heading">
      <motion.div variants={fadeUpVariants} initial="hidden" whileInView="visible" viewport={MOTION_VIEWPORT_ONCE}>
        <h2 id="cancelled-appointments-heading" className="text-xl font-semibold text-foreground">
          Cancelled Appointments
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Appointments you cancelled. Times are in Asia/Dhaka, 24-hour format.
        </p>
      </motion.div>

      <AnimatePresence mode="wait" initial={false}>
        {loading ? (
          <StateMessage key="loading" title="Loading cancelled appointments" message="Please wait a moment." />
        ) : loadError ? (
          <StateMessage key="error" title="Could not load cancelled appointments" message={loadError}>
            <motion.button
              type="button"
              onClick={reloadCancelled}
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
            title="No cancelled appointments"
            message="Appointments you cancel from My Appointments will appear here."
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
            <table className="w-full min-w-160 text-left text-sm">
              <caption className="sr-only">Your cancelled appointments</caption>
              <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Doctor</th>
                  <th scope="col" className="px-4 py-3 font-medium">Date</th>
                  <th scope="col" className="px-4 py-3 font-medium">Time</th>
                  <th scope="col" className="px-4 py-3 font-medium">Mode</th>
                  <th scope="col" className="px-4 py-3 font-medium">Status</th>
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
                      {/* Same badge style My Appointments uses for the stored "Cancelled" value. */}
                      <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-muted-foreground">
                        {item.appointmentStatus || "—"}
                      </span>
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </motion.div>
        )}
      </AnimatePresence>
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
