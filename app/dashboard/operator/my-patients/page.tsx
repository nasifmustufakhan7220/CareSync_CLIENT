"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { RotateCw } from "lucide-react";
import { toast } from "sonner";

import { buttonVariants } from "@/components/ui/button";
import PatientDetailsDialog from "@/components/patient-details-dialog";
import PrescriptionDialog from "@/components/prescription-dialog";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import { AuthTokenError } from "@/lib/api/auth-token";
import {
  ATTENDANCE_VALUES,
  CONSULTATION_PROGRESS_VALUES,
  getOperatorQueue,
  OperatorQueueApiError,
  updateAttendance,
  updateConsultationProgress,
  type Attendance,
  type ConsultationProgress,
  type OperatorQueueItem,
} from "@/lib/api/operator-queue";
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

// Readable labels for the consultation modes and progress values.
const MODE_LABELS: Record<string, string> = {
  IN_PERSON: "In Person",
  ONLINE: "Online",
};

const PROGRESS_LABELS: Record<ConsultationProgress, string> = {
  PENDING: "Pending",
  IN_PROGRESS: "In Progress",
  COMPLETED: "Completed",
};

const ATTENDANCE_LABELS: Record<Attendance, string> = {
  ATTENDED: "Attended",
  NOT_ATTENDED: "Did not attend",
};

// Turns any error into a message we can show on the page.
function getErrorMessage(error: unknown, fallback: string): string {
  if (error instanceof OperatorQueueApiError || error instanceof AuthTokenError) {
    return error.message;
  }
  return fallback;
}

// The operator's own patient queue. DashboardShell already blocks other roles;
// the server is the real security check (it only returns this operator's patients).
export default function MyPatientsQueuePage() {
  const { data: session } = useSession();
  const sessionUserId = session?.user.id;

  const [queue, setQueue] = useState<OperatorQueueItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Which appointment is being saved right now, and the last update error.
  const [savingId, setSavingId] = useState<string | null>(null);
  const [updateError, setUpdateError] = useState<string | null>(null);
  // The appointment waiting for "Are you sure?" before it is completed.
  const [completing, setCompleting] = useState<OperatorQueueItem | null>(null);
  // The appointment whose prescription form is open.
  const [prescribing, setPrescribing] = useState<OperatorQueueItem | null>(null);
  // The appointment whose patient details (symptoms, medical history) are open.
  const [viewing, setViewing] = useState<OperatorQueueItem | null>(null);

  // Fetches the queue. State changes only after the server answers.
  const fetchQueue = useCallback((userId: string) => {
    getOperatorQueue(userId).then(
      (items) => {
        setQueue(items);
        setLoadError(null);
        setLoading(false);
      },
      (error: unknown) => {
        setLoadError(getErrorMessage(error, "Could not load your patients. Please try again."));
        setLoading(false);
      },
    );
  }, []);

  // Load the queue once the signed-in user is known.
  useEffect(() => {
    if (sessionUserId) fetchQueue(sessionUserId);
  }, [sessionUserId, fetchQueue]);

  // Retry button: show the loading state again, then fetch.
  function retryLoad() {
    if (!sessionUserId) return;
    setLoading(true);
    setLoadError(null);
    fetchQueue(sessionUserId);
  }

  // Saves the new progress, then updates only that row on the page.
  async function handleProgressChange(appointmentId: string, newProgress: ConsultationProgress) {
    if (!sessionUserId) return;

    setSavingId(appointmentId);
    setUpdateError(null);
    try {
      const saved = await updateConsultationProgress(appointmentId, newProgress, sessionUserId);
      setQueue((currentQueue) =>
        currentQueue.map((item) =>
          item.appointmentId === appointmentId ? { ...item, ...saved } : item,
        ),
      );
    } catch (error) {
      setUpdateError(getErrorMessage(error, "Could not update progress. Please try again."));
    } finally {
      setSavingId(null);
      setCompleting(null);
    }
  }

  // Saves whether the patient attended, then updates only that row on the page.
  async function handleAttendanceChange(appointmentId: string, attendance: Attendance) {
    if (!sessionUserId) return;

    setSavingId(appointmentId);
    setUpdateError(null);
    try {
      const saved = await updateAttendance(appointmentId, attendance, sessionUserId);
      setQueue((currentQueue) =>
        currentQueue.map((item) =>
          item.appointmentId === appointmentId ? { ...item, attendance: saved } : item,
        ),
      );
      toast.success("Attendance saved.");
    } catch (error) {
      setUpdateError(getErrorMessage(error, "Could not save attendance. Please try again."));
    } finally {
      setSavingId(null);
    }
  }

  if (!sessionUserId) return null;

  return (
    <section className="w-full space-y-6" aria-labelledby="my-patients-heading">
      <motion.div variants={fadeUpVariants} initial="hidden" whileInView="visible" viewport={MOTION_VIEWPORT_ONCE}>
        <h2 id="my-patients-heading" className="text-xl font-semibold text-foreground">
          My Patients Queue
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Patients who booked your consultation slots. Progress can be changed once an appointment is
          confirmed. Times are in Asia/Dhaka, 24-hour format.
        </p>
      </motion.div>

      {/* Update errors appear above the list so the operator can see them. */}
      <AnimatePresence>
        {updateError && (
          <motion.p
            key="update-error"
            role="alert"
            variants={fadeInVariants}
            initial="hidden"
            animate="visible"
            exit="hidden"
            className="rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive"
          >
            {updateError}
          </motion.p>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait" initial={false}>
        {loading ? (
          <StateMessage key="loading" title="Loading your patients" message="Please wait a moment." />
        ) : loadError ? (
          <StateMessage key="error" title="Could not load your patients" message={loadError}>
            <motion.button
              type="button"
              onClick={retryLoad}
              whileHover={MOTION_INTERACTION_HOVER}
              whileTap={MOTION_INTERACTION_TAP}
              className={buttonVariants({ variant: "outline", className: "mt-4" })}
            >
              <RotateCw aria-hidden="true" />
              Retry
            </motion.button>
          </StateMessage>
        ) : queue.length === 0 ? (
          <StateMessage
            key="empty"
            title="No patients yet"
            message="When patients book your consultation slots, they will appear here."
          />
        ) : (
          <motion.div
            key="table"
            variants={fadeInVariants}
            initial="hidden"
            animate="visible"
            exit="hidden"
            // overflow-x-auto lets the table scroll on small screens instead of breaking the layout.
            // relative keeps the hidden (sr-only, absolutely positioned) labels inside this box.
            className="relative overflow-x-auto rounded-2xl border border-border bg-card shadow-sm"
          >
            <table className="w-full min-w-330 text-left text-sm">
              <caption className="sr-only">Your patient queue</caption>
              <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                <tr>
                  <th scope="col" className="px-4 py-3 font-medium">Patient Name</th>
                  <th scope="col" className="px-4 py-3 font-medium">Doctor Name</th>
                  <th scope="col" className="px-4 py-3 font-medium">Date</th>
                  <th scope="col" className="px-4 py-3 font-medium">Start Time</th>
                  <th scope="col" className="px-4 py-3 font-medium">Mode</th>
                  <th scope="col" className="px-4 py-3 font-medium">Booking Status</th>
                  <th scope="col" className="px-4 py-3 font-medium">Payment Status</th>
                  <th scope="col" className="px-4 py-3 font-medium">Attendance</th>
                  <th scope="col" className="px-4 py-3 font-medium">Consultation Progress</th>
                  <th scope="col" className="px-4 py-3 font-medium">Patient Details</th>
                  <th scope="col" className="px-4 py-3 font-medium">Prescription</th>
                </tr>
              </thead>
              <tbody>
                {queue.map((item, index) => (
                  <motion.tr
                    key={item.appointmentId}
                    variants={fadeUpVariants}
                    initial="hidden"
                    whileInView="visible"
                    viewport={MOTION_VIEWPORT_CARD}
                    transition={{ ...MOTION_REVEAL_TRANSITION, delay: getStaggerDelay(index) }}
                    className="border-b border-border last:border-b-0"
                  >
                    <td className="px-4 py-3 font-medium text-foreground">{item.patientName}</td>
                    <td className="px-4 py-3 text-foreground">{item.doctorName}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-foreground">{item.appointmentDate}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-foreground">{item.startTime}</td>
                    <td className="px-4 py-3 whitespace-nowrap text-foreground">
                      {MODE_LABELS[item.consultationMode] ?? item.consultationMode}
                    </td>
                    {/* Both statuses are shown exactly as the server sends them. */}
                    <td className="px-4 py-3 whitespace-nowrap">
                      <StatusBadge value={item.bookingStatus} />
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      <StatusBadge value={item.paymentStatus} />
                    </td>
                    <td className="px-4 py-3">
                      {/* Same rule as the server: only paid (Confirmed) or Completed appointments. */}
                      {item.bookingStatus === "Confirmed" || item.bookingStatus === "Completed" ? (
                        <>
                          <label className="sr-only" htmlFor={`attendance-${item.appointmentId}`}>
                            Attendance of {item.patientName}
                          </label>
                          <select
                            id={`attendance-${item.appointmentId}`}
                            value={item.attendance ?? ""}
                            disabled={savingId === item.appointmentId}
                            onChange={(event) =>
                              void handleAttendanceChange(item.appointmentId, event.target.value as Attendance)
                            }
                            className="h-9 rounded-lg border border-input bg-background px-3 text-sm text-foreground transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-60"
                          >
                            {/* Shown only until the doctor picks a value; it cannot be picked again. */}
                            <option value="" disabled>
                              Not marked
                            </option>
                            {ATTENDANCE_VALUES.map((value) => (
                              <option key={value} value={value}>
                                {ATTENDANCE_LABELS[value]}
                              </option>
                            ))}
                          </select>
                        </>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3">
                      <label className="sr-only" htmlFor={`progress-${item.appointmentId}`}>
                        Consultation progress for {item.patientName}
                      </label>
                      <select
                        id={`progress-${item.appointmentId}`}
                        value={item.consultationProgress}
                        disabled={item.bookingStatus !== "Confirmed" || savingId === item.appointmentId}
                        onChange={(event) => {
                          const newProgress = event.target.value as ConsultationProgress;
                          if (newProgress === "COMPLETED") setCompleting(item);
                          else void handleProgressChange(item.appointmentId, newProgress);
                        }}
                        className="h-9 rounded-lg border border-input bg-background px-3 text-sm text-foreground transition-colors focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-60"
                      >
                        {CONSULTATION_PROGRESS_VALUES.map((value) => (
                          <option key={value} value={value}>
                            {PROGRESS_LABELS[value]}
                          </option>
                        ))}
                      </select>
                      {savingId === item.appointmentId && (
                        <span className="ml-2 text-xs text-muted-foreground">Saving…</span>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {/* Symptoms and medical history: only for paid (Confirmed) or Completed appointments. */}
                      {item.bookingStatus === "Confirmed" || item.bookingStatus === "Completed" ? (
                        <motion.button
                          type="button"
                          onClick={() => setViewing(item)}
                          whileHover={MOTION_INTERACTION_HOVER}
                          whileTap={MOTION_INTERACTION_TAP}
                          aria-label={`View symptoms and medical history of ${item.patientName} on ${item.appointmentDate}`}
                          className={buttonVariants({ variant: "outline", size: "sm" })}
                        >
                          View
                        </motion.button>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 whitespace-nowrap">
                      {/* Same rule as the server: only paid (Confirmed) or Completed appointments. */}
                      {item.bookingStatus === "Confirmed" || item.bookingStatus === "Completed" ? (
                        <motion.button
                          type="button"
                          onClick={() => setPrescribing(item)}
                          whileHover={MOTION_INTERACTION_HOVER}
                          whileTap={MOTION_INTERACTION_TAP}
                          aria-label={`${item.hasPrescription ? "Edit" : "Write"} prescription for ${item.patientName} on ${item.appointmentDate}`}
                          className={buttonVariants({ variant: item.hasPrescription ? "outline" : "default", size: "sm" })}
                        >
                          {item.hasPrescription ? "Edit" : "Write"}
                        </motion.button>
                      ) : (
                        <span className="text-muted-foreground">—</span>
                      )}
                    </td>
                  </motion.tr>
                ))}
              </tbody>
            </table>
          </motion.div>
        )}
      </AnimatePresence>

      <ConfirmDialog
        open={completing !== null}
        title="Complete this appointment?"
        description={`The appointment with ${completing?.patientName ?? "this patient"} will be marked Completed. This cannot be changed later.`}
        confirmLabel="Complete"
        busy={savingId !== null}
        onConfirm={() => {
          if (completing) void handleProgressChange(completing.appointmentId, "COMPLETED");
        }}
        onClose={() => setCompleting(null)}
      />

      {viewing && (
        <PatientDetailsDialog
          key={viewing.appointmentId}
          appointmentId={viewing.appointmentId}
          patientName={viewing.patientName}
          sessionUserId={sessionUserId}
          onClose={() => setViewing(null)}
        />
      )}

      {prescribing && (
        <PrescriptionDialog
          key={prescribing.appointmentId}
          mode="write"
          appointmentId={prescribing.appointmentId}
          patientName={prescribing.patientName}
          appointmentDate={prescribing.appointmentDate}
          hasPrescription={prescribing.hasPrescription}
          sessionUserId={sessionUserId}
          onSaved={() => {
            const id = prescribing.appointmentId;
            setQueue((current) =>
              current.map((item) => (item.appointmentId === id ? { ...item, hasPrescription: true } : item)),
            );
            setPrescribing(null);
            toast.success("Prescription saved. The patient can see it now.");
          }}
          onClose={() => setPrescribing(null)}
        />
      )}
    </section>
  );
}

// Small pill for a status value. A missing value shows a dash instead of a guess.
function StatusBadge({ value }: { value: string }) {
  if (!value) return <span className="text-muted-foreground">—</span>;
  return (
    <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-foreground">
      {value}
    </span>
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
