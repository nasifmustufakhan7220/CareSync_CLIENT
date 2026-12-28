"use client";

import { useEffect, useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { motion, useReducedMotion } from "motion/react";
import { Download, Plus, Trash2 } from "lucide-react";

import { Button } from "@/components/ui/button";
import { AuthTokenError } from "@/lib/api/auth-token";
import {
  getPrescription,
  INSTRUCTIONS_MAX_LENGTH,
  MAX_MEDICINES,
  MEDICINE_FIELD_MAX_LENGTH,
  NOTES_MAX_LENGTH,
  PrescriptionApiError,
  savePrescription,
  type Medication,
  type Prescription,
} from "@/lib/api/prescriptions";
import { fadeInVariants, overlayVariants, reducedOverlayVariants } from "@/lib/motion";
import { downloadPrescription } from "@/lib/prescription-file";
import { formatDateTime } from "@/lib/receipt";

type PrescriptionDialogProps = {
  // "write": the operator's form. "view": read-only, for the patient.
  mode: "write" | "view";
  appointmentId: string;
  patientName: string;
  appointmentDate: string;
  // True when a prescription already exists and must be loaded first.
  hasPrescription: boolean;
  sessionUserId: string;
  onSaved?: () => void;
  onClose: () => void;
};

const EMPTY_MEDICINE: Medication = { name: "", dosage: "", frequency: "", duration: "", instructions: "" };
const MEDICINE_FIELDS = [
  { key: "name", label: "Medicine", placeholder: "e.g. Paracetamol" },
  { key: "dosage", label: "Dosage", placeholder: "e.g. 500 mg" },
  { key: "frequency", label: "Frequency", placeholder: "e.g. 3 times a day" },
  { key: "duration", label: "Duration", placeholder: "e.g. 5 days" },
] as const;

const inputClassName =
  "mt-1 h-10 w-full rounded-lg border border-input bg-background px-3 text-sm text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-60";

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof PrescriptionApiError || error instanceof AuthTokenError ? error.message : fallback;
}

// Digital prescription and consultation notes of one appointment (D-015).
// Render it only while it is open, so every appointment starts fresh.
export default function PrescriptionDialog({
  mode,
  appointmentId,
  patientName,
  appointmentDate,
  hasPrescription,
  sessionUserId,
  onSaved,
  onClose,
}: PrescriptionDialogProps) {
  const shouldReduceMotion = useReducedMotion();
  const [saved, setSaved] = useState<Prescription | null>(null);
  const [loading, setLoading] = useState(hasPrescription);
  const [medicines, setMedicines] = useState<Medication[]>([{ ...EMPTY_MEDICINE }]);
  const [notes, setNotes] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Load the existing prescription (if any) when the dialog opens.
  useEffect(() => {
    if (!hasPrescription) return;
    let active = true;
    getPrescription(mode === "write" ? "OPERATOR" : "PATIENT", appointmentId, sessionUserId).then(
      (prescription) => {
        if (!active) return;
        setSaved(prescription);
        setMedicines(prescription.medications.length > 0 ? prescription.medications : []);
        setNotes(prescription.consultationNotes);
        setLoading(false);
      },
      (failure: unknown) => {
        if (!active) return;
        setError(getErrorMessage(failure, "Could not load the prescription. Please try again."));
        setLoading(false);
      },
    );
    return () => {
      active = false;
    };
  }, [hasPrescription, mode, appointmentId, sessionUserId]);

  function changeMedicine(index: number, key: keyof Medication, value: string) {
    setMedicines((current) => current.map((item, i) => (i === index ? { ...item, [key]: value } : item)));
  }

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    // A row left completely empty is ignored, so the doctor can write notes only.
    const filled = medicines
      .map((item) => ({
        name: item.name.trim(),
        dosage: item.dosage.trim(),
        frequency: item.frequency.trim(),
        duration: item.duration.trim(),
        instructions: item.instructions.trim(),
      }))
      .filter((item) => Object.values(item).some(Boolean));

    if (filled.some((item) => !item.name || !item.dosage || !item.frequency || !item.duration)) {
      setError("Each medicine needs a name, dosage, frequency and duration.");
      return;
    }
    if (filled.length === 0 && !notes.trim()) {
      setError("Add at least one medicine or a consultation note.");
      return;
    }

    setSaving(true);
    setError(null);
    try {
      await savePrescription(appointmentId, { medications: filled, consultationNotes: notes.trim() }, sessionUserId);
      onSaved?.();
    } catch (failure) {
      setError(getErrorMessage(failure, "Could not save the prescription. Please try again."));
      setSaving(false);
    }
  }

  const title = mode === "view" ? "Prescription and notes" : saved ? "Edit prescription" : "Write prescription";

  return (
    <Dialog.Root
      open
      onOpenChange={(open) => {
        if (!open && !saving) onClose();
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
          className="fixed inset-0 z-50 m-auto h-fit max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-2xl overflow-y-auto rounded-2xl border border-border bg-card p-5 shadow-lg outline-none sm:p-6"
        >
          <Dialog.Title className="text-base font-semibold text-foreground">{title}</Dialog.Title>
          <Dialog.Description className="mt-1 text-sm leading-6 text-muted-foreground">
            {patientName ? `${patientName}, ` : ""}appointment on {appointmentDate || "—"}.{" "}
            {mode === "write"
              ? "Only you and this patient can see it."
              : "Only you and your doctor can see it."}
          </Dialog.Description>

          {loading ? (
            <p className="mt-6 text-sm text-muted-foreground">Loading…</p>
          ) : mode === "view" ? (
            <div className="mt-4 space-y-4">
              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}
              {saved && <PrescriptionDetails prescription={saved} />}
              <div className="flex flex-wrap justify-end gap-2">
                <Dialog.Close render={<Button variant="outline" size="lg" />}>Close</Dialog.Close>
                {saved && (
                  <Button size="lg" onClick={() => downloadPrescription(saved, { patientName, appointmentDate })}>
                    <Download aria-hidden="true" />
                    Download
                  </Button>
                )}
              </div>
            </div>
          ) : (
            <form onSubmit={handleSubmit} className="mt-4 space-y-4">
              <fieldset disabled={saving} className="space-y-3">
                <legend className="text-sm font-medium text-foreground">Medicines</legend>
                {medicines.map((medicine, index) => (
                  <div key={index} className="rounded-xl border border-border p-3">
                    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                      {MEDICINE_FIELDS.map((field) => (
                        <label key={field.key} className="text-xs font-medium text-muted-foreground">
                          {field.label}
                          <input
                            type="text"
                            value={medicine[field.key]}
                            maxLength={MEDICINE_FIELD_MAX_LENGTH}
                            placeholder={field.placeholder}
                            onChange={(event) => changeMedicine(index, field.key, event.target.value)}
                            className={inputClassName}
                          />
                        </label>
                      ))}
                      <label className="text-xs font-medium text-muted-foreground sm:col-span-2">
                        Instructions (optional)
                        <input
                          type="text"
                          value={medicine.instructions}
                          maxLength={INSTRUCTIONS_MAX_LENGTH}
                          placeholder="e.g. After food"
                          onChange={(event) => changeMedicine(index, "instructions", event.target.value)}
                          className={inputClassName}
                        />
                      </label>
                    </div>
                    <div className="mt-2 flex justify-end">
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => setMedicines((current) => current.filter((_, i) => i !== index))}
                        aria-label={`Remove medicine ${index + 1}`}
                      >
                        <Trash2 aria-hidden="true" />
                        Remove
                      </Button>
                    </div>
                  </div>
                ))}
                {medicines.length < MAX_MEDICINES && (
                  <Button
                    type="button"
                    variant="outline"
                    size="sm"
                    onClick={() => setMedicines((current) => [...current, { ...EMPTY_MEDICINE }])}
                  >
                    <Plus aria-hidden="true" />
                    Add medicine
                  </Button>
                )}
              </fieldset>

              <div>
                <label htmlFor="consultation-notes" className="text-sm font-medium text-foreground">
                  Consultation notes
                </label>
                <textarea
                  id="consultation-notes"
                  rows={5}
                  maxLength={NOTES_MAX_LENGTH}
                  value={notes}
                  disabled={saving}
                  onChange={(event) => setNotes(event.target.value)}
                  placeholder="Findings, advice and follow-up for the patient."
                  className="mt-2 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-60"
                />
                <p className="mt-1 text-right text-xs text-muted-foreground">
                  {notes.length}/{NOTES_MAX_LENGTH}
                </p>
              </div>

              {error && (
                <p role="alert" className="text-sm text-destructive">
                  {error}
                </p>
              )}

              <div className="flex justify-end gap-2">
                <Dialog.Close disabled={saving} render={<Button variant="outline" size="lg" />}>
                  Go back
                </Dialog.Close>
                <Button type="submit" size="lg" disabled={saving}>
                  {saving ? "Saving…" : saved ? "Save changes" : "Issue prescription"}
                </Button>
              </div>
            </form>
          )}
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}

// Read-only view of a saved prescription.
function PrescriptionDetails({ prescription }: { prescription: Prescription }) {
  return (
    <div className="space-y-4 text-sm">
      <dl className="grid grid-cols-1 gap-x-6 gap-y-2 rounded-xl border border-border p-4 sm:grid-cols-2">
        <div>
          <dt className="text-xs text-muted-foreground">Doctor</dt>
          <dd className="font-medium text-foreground">{prescription.doctorName || "—"}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Registration number</dt>
          <dd className="font-medium text-foreground">{prescription.registrationNumber || "—"}</dd>
        </div>
        <div>
          <dt className="text-xs text-muted-foreground">Issued on</dt>
          <dd className="font-medium text-foreground">{formatDateTime(prescription.issuedAt)}</dd>
        </div>
      </dl>

      {prescription.medications.length > 0 && (
        <section aria-label="Medicines">
          <h3 className="font-semibold text-foreground">Medicines</h3>
          <ol className="mt-2 space-y-2">
            {prescription.medications.map((item, index) => (
              <li key={index} className="rounded-xl border border-border p-3">
                <p className="font-medium text-foreground">
                  {index + 1}. {item.name} — {item.dosage}
                </p>
                <p className="mt-1 text-muted-foreground">
                  {item.frequency}, for {item.duration}
                </p>
                {item.instructions && <p className="mt-1 text-muted-foreground">{item.instructions}</p>}
              </li>
            ))}
          </ol>
        </section>
      )}

      {prescription.consultationNotes && (
        <section aria-label="Consultation notes">
          <h3 className="font-semibold text-foreground">Consultation notes</h3>
          <p className="mt-2 rounded-xl border border-border p-3 leading-6 whitespace-pre-wrap text-foreground">
            {prescription.consultationNotes}
          </p>
        </section>
      )}
    </div>
  );
}
