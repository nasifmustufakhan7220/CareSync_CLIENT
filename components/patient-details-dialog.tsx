"use client";

import { useEffect, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { motion, useReducedMotion } from "motion/react";

import { Button } from "@/components/ui/button";
import { AuthTokenError } from "@/lib/api/auth-token";
import {
  getQueuePatientDetails,
  OperatorQueueApiError,
  type QueuePatientDetails,
} from "@/lib/api/operator-queue";
import { fadeInVariants, overlayVariants, reducedOverlayVariants } from "@/lib/motion";

type Props = {
  appointmentId: string;
  patientName: string;
  sessionUserId: string;
  onClose: () => void;
};

// What the patient wrote when booking: symptoms and medical history (D-021).
// Render it only while it is open, so each appointment loads its own data.
export default function PatientDetailsDialog({ appointmentId, patientName, sessionUserId, onClose }: Props) {
  const shouldReduceMotion = useReducedMotion();
  const [details, setDetails] = useState<QueuePatientDetails | null>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let isCurrent = true;
    getQueuePatientDetails(appointmentId, sessionUserId).then(
      (result) => {
        if (isCurrent) setDetails(result);
      },
      (reason: unknown) => {
        if (!isCurrent) return;
        const isKnown = reason instanceof OperatorQueueApiError || reason instanceof AuthTokenError;
        setError(isKnown ? reason.message : "Could not load the patient details. Please try again.");
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [appointmentId, sessionUserId]);

  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open) onClose();
      }}
    >
      <Dialog.Portal>
        <Dialog.Backdrop
          render={<motion.div variants={fadeInVariants} initial="hidden" animate="visible" />}
          className="fixed inset-0 z-50 bg-black/40"
        />
        <Dialog.Popup
          render={
            <motion.div
              variants={shouldReduceMotion ? reducedOverlayVariants : overlayVariants}
              initial="hidden"
              animate="visible"
            />
          }
          className="fixed inset-0 z-50 m-auto h-fit max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-lg overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-lg outline-none"
        >
          <Dialog.Title className="text-base font-semibold text-foreground">
            {patientName || "Patient"}: symptoms and medical history
          </Dialog.Title>
          <Dialog.Description className="mt-2 text-sm leading-6 text-muted-foreground">
            Written by the patient when booking this appointment. Keep it confidential.
          </Dialog.Description>

          {error ? (
            <p role="alert" className="mt-4 text-sm text-destructive">
              {error}
            </p>
          ) : !details ? (
            <p className="mt-4 text-sm text-muted-foreground">Loading…</p>
          ) : (
            <dl className="mt-4 space-y-4 text-sm">
              <Item label="Contact phone" value={details.contactPhone} />
              <Item label="Symptoms" value={details.symptoms} />
              <Item label="Medical history" value={details.medicalHistory} empty="The patient did not add any." />
              <div>
                <dt className="font-medium text-foreground">Earlier completed visits with you</dt>
                <dd className="mt-1 text-muted-foreground">
                  {details.previousVisits.length === 0 ? (
                    "None."
                  ) : (
                    <ul className="list-inside list-disc">
                      {details.previousVisits.map((visit) => (
                        <li key={visit.appointmentId}>
                          {visit.appointmentDate || "Date not available"}
                          {visit.startTime ? `, ${visit.startTime}` : ""}
                        </li>
                      ))}
                    </ul>
                  )}
                </dd>
              </div>
            </dl>
          )}

          <div className="mt-6 flex justify-end">
            <Dialog.Close render={<Button variant="outline" size="lg" />}>Close</Dialog.Close>
          </div>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

function Item({ label, value, empty = "Not provided." }: { label: string; value: string; empty?: string }) {
  return (
    <div>
      <dt className="font-medium text-foreground">{label}</dt>
      {/* Plain text only: line breaks are kept, nothing is treated as HTML. */}
      <dd className="mt-1 break-words whitespace-pre-wrap text-muted-foreground">{value || empty}</dd>
    </div>
  );
}
