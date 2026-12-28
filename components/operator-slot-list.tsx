"use client";

import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Pencil, RotateCw, Trash2 } from "lucide-react";
import { toast } from "sonner";

import OperatorSlotEditDialog from "@/components/operator-slot-edit-dialog";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import { AuthTokenError } from "@/lib/api/auth-token";

import { buttonVariants } from "@/components/ui/button";
import {
  deleteOperatorSlot,
  OperatorSlotApiError,
  type OperatorSlotListItem,
} from "@/lib/api/operator-slots";
import {
  fadeInVariants,
  fadeUpVariants,
  getStaggerDelay,
  MOTION_INTERACTION_HOVER,
  MOTION_INTERACTION_TAP,
  MOTION_REVEAL_TRANSITION,
  MOTION_VIEWPORT_CARD,
  MOTION_VIEWPORT_ONCE,
  staggerContainerVariants,
  staggerItemVariants,
} from "@/lib/motion";

export interface OperatorSlotListProps {
  // Slots exactly as returned by GET /api/v1/operator/slots (already sorted by the server).
  slots: OperatorSlotListItem[];
  loading: boolean;
  // A readable message to show when loading failed, or null when there is no error.
  error: string | null;
  onRetry: () => void;
  sessionUserId: string;
  // Called after a slot was changed or removed, so the page reloads the list.
  onChanged: () => void;
}

// Readable labels for the two documented consultation modes.
const MODE_LABELS: Record<OperatorSlotListItem["consultationMode"], string> = {
  IN_PERSON: "In Person",
  ONLINE: "Online",
};

function formatFee(fee: number) {
  return `BDT ${fee.toLocaleString("en-BD")}`;
}

// Times are shown exactly as stored (24-hour, Asia/Dhaka). No conversion is done.
function formatTimeRange(slot: OperatorSlotListItem) {
  return `${slot.startTime}–${slot.endTime}`;
}

const SUMMARY_CARD_CLASS = "rounded-2xl border border-border bg-card p-5 shadow-sm";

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
      key={title}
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

// List of the operator's slots: summary counts plus a table with edit and remove.
// Loading the list lives in the parent page.
export default function OperatorSlotList({
  slots,
  loading,
  error,
  onRetry,
  sessionUserId,
  onChanged,
}: OperatorSlotListProps) {
  // The slot whose edit form is open, and the slot waiting for "Are you sure?".
  const [editing, setEditing] = useState<OperatorSlotListItem | null>(null);
  const [removing, setRemoving] = useState<OperatorSlotListItem | null>(null);
  const [removeBusy, setRemoveBusy] = useState(false);

  async function handleRemove() {
    if (!removing) return;
    setRemoveBusy(true);
    try {
      await deleteOperatorSlot(removing.id, sessionUserId);
      toast.success("Slot removed.");
    } catch (failure) {
      const isKnown = failure instanceof OperatorSlotApiError || failure instanceof AuthTokenError;
      toast.error(isKnown ? failure.message : "Could not remove the slot. Please try again.");
    } finally {
      setRemoveBusy(false);
      setRemoving(null);
      // Show what the server has now, also after an error.
      onChanged();
    }
  }

  // Counts come only from the received data. "Other" is every slot that is not Available.
  const totalCount = slots.length;
  const availableCount = slots.filter((slot) => slot.status === "Available").length;
  const otherCount = totalCount - availableCount;

  const summary = [
    { label: "Total Slots", value: totalCount },
    { label: "Available Slots", value: availableCount },
    { label: "Other Slots", value: otherCount },
  ];

  return (
    <section className="w-full space-y-6" aria-labelledby="operator-slot-list-heading">
      <motion.div
        variants={fadeUpVariants}
        initial="hidden"
        whileInView="visible"
        viewport={MOTION_VIEWPORT_ONCE}
      >
        <h2 id="operator-slot-list-heading" className="text-xl font-semibold text-foreground">
          My consultation slots
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Times are shown in Asia/Dhaka (BST), 24-hour format.
        </p>
      </motion.div>

      <AnimatePresence mode="wait" initial={false}>
        {loading ? (
          <StateMessage
            key="loading"
            title="Loading your slots"
            message="Please wait while your consultation slots are loaded."
          />
        ) : error ? (
          <StateMessage key="error" title="Could not load your slots" message={error}>
            <motion.button
              type="button"
              onClick={onRetry}
              whileHover={MOTION_INTERACTION_HOVER}
              whileTap={MOTION_INTERACTION_TAP}
              className={buttonVariants({ variant: "outline", className: "mt-4" })}
            >
              <RotateCw aria-hidden="true" />
              Retry
            </motion.button>
          </StateMessage>
        ) : (
          <motion.div
            key="content"
            variants={fadeInVariants}
            initial="hidden"
            animate="visible"
            exit="hidden"
            className="space-y-6"
          >
            <motion.dl
              variants={staggerContainerVariants}
              initial="hidden"
              whileInView="visible"
              viewport={MOTION_VIEWPORT_ONCE}
              className="grid gap-4 sm:grid-cols-3"
            >
              {summary.map((item) => (
                <motion.div key={item.label} variants={staggerItemVariants} className={SUMMARY_CARD_CLASS}>
                  <dt className="text-sm text-muted-foreground">{item.label}</dt>
                  <dd className="mt-1 text-2xl font-semibold text-foreground">{item.value}</dd>
                </motion.div>
              ))}
            </motion.dl>

            {slots.length === 0 ? (
              <StateMessage
                title="No slots yet"
                message="You have not created any consultation slots. Use the form to add your first slot."
              />
            ) : (
              // overflow-x-auto keeps the table scrollable on small screens instead of overflowing the page.
              <div className="overflow-x-auto rounded-2xl border border-border bg-card shadow-sm">
                <table className="w-full min-w-[640px] text-left text-sm">
                  <caption className="sr-only">Your consultation slots</caption>
                  <thead className="border-b border-border bg-muted/40 text-muted-foreground">
                    <tr>
                      <th scope="col" className="px-4 py-3 font-medium">Date</th>
                      <th scope="col" className="px-4 py-3 font-medium">Time</th>
                      <th scope="col" className="px-4 py-3 font-medium">Fee</th>
                      <th scope="col" className="px-4 py-3 font-medium">Mode</th>
                      <th scope="col" className="px-4 py-3 font-medium">Status</th>
                      <th scope="col" className="px-4 py-3 text-right font-medium">Actions</th>
                    </tr>
                  </thead>
                  <tbody>
                    {slots.map((slot, index) => (
                      <motion.tr
                        key={slot.id}
                        variants={fadeUpVariants}
                        initial="hidden"
                        whileInView="visible"
                        viewport={MOTION_VIEWPORT_CARD}
                        transition={{ ...MOTION_REVEAL_TRANSITION, delay: getStaggerDelay(index) }}
                        className="border-b border-border last:border-b-0"
                      >
                        <td className="px-4 py-3 whitespace-nowrap text-foreground">{slot.date}</td>
                        <td className="px-4 py-3 whitespace-nowrap text-foreground">
                          {formatTimeRange(slot)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-foreground">
                          {formatFee(slot.consultationFee)}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap text-foreground">
                          {MODE_LABELS[slot.consultationMode]}
                        </td>
                        <td className="px-4 py-3 whitespace-nowrap">
                          {/* Available = green, Booked = amber, so they are easy to tell apart. */}
                          <span
                            className={
                              slot.status === "Booked"
                                ? "rounded-full bg-amber-500/10 px-2.5 py-0.5 text-xs font-medium text-amber-700 dark:text-amber-300"
                                : "rounded-full bg-emerald-500/10 px-2.5 py-0.5 text-xs font-medium text-emerald-700 dark:text-emerald-300"
                            }
                          >
                            {slot.status}
                          </span>
                        </td>
                        <td className="px-4 py-3">
                          {/* A booked slot cannot be changed; the server checks this again. */}
                          <div className="flex justify-end gap-1">
                            <button
                              type="button"
                              disabled={slot.status !== "Available"}
                              onClick={() => setEditing(slot)}
                              aria-label={`Edit slot on ${slot.date} ${formatTimeRange(slot)}`}
                              title={slot.status === "Available" ? "Edit slot" : "A booked slot cannot be changed"}
                              className={buttonVariants({ variant: "ghost", size: "icon-sm" })}
                            >
                              <Pencil aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              disabled={slot.status !== "Available"}
                              onClick={() => setRemoving(slot)}
                              aria-label={`Remove slot on ${slot.date} ${formatTimeRange(slot)}`}
                              title={slot.status === "Available" ? "Remove slot" : "A booked slot cannot be removed"}
                              className={buttonVariants({ variant: "ghost", size: "icon-sm" })}
                            >
                              <Trash2 aria-hidden="true" />
                            </button>
                          </div>
                        </td>
                      </motion.tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>

      {editing && (
        <OperatorSlotEditDialog
          key={editing.id}
          slot={editing}
          sessionUserId={sessionUserId}
          onSaved={() => {
            setEditing(null);
            toast.success("Slot updated.");
            onChanged();
          }}
          onClose={() => setEditing(null)}
        />
      )}

      <ConfirmDialog
        open={removing !== null}
        title="Remove this slot?"
        description={
          removing
            ? `The slot on ${removing.date}, ${formatTimeRange(removing)} will be deleted. Patients will no longer see it.`
            : ""
        }
        confirmLabel="Remove slot"
        destructive
        busy={removeBusy}
        onConfirm={() => void handleRemove()}
        onClose={() => setRemoving(null)}
      />
    </section>
  );
}
