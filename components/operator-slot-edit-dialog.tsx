"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { motion, useReducedMotion } from "motion/react";

import { Button } from "@/components/ui/button";
import { AuthTokenError } from "@/lib/api/auth-token";
import {
  OperatorSlotApiError,
  updateOperatorSlot,
  type OperatorSlotListItem,
} from "@/lib/api/operator-slots";
import { fadeInVariants, overlayVariants, reducedOverlayVariants } from "@/lib/motion";
import {
  createOperatorSlotSchema,
  type CreateOperatorSlotInput,
} from "@/lib/validation/operator-slot.schema";

type Props = {
  slot: OperatorSlotListItem;
  sessionUserId: string;
  onSaved: () => void;
  onClose: () => void;
};

type FieldName = keyof CreateOperatorSlotInput;

const inputClassName =
  "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50";

// Changes the date, time or mode of one unbooked slot. Render it only while it
// is open, so the form always starts with that slot's saved values.
export default function OperatorSlotEditDialog({ slot, sessionUserId, onSaved, onClose }: Props) {
  const shouldReduceMotion = useReducedMotion();
  const [values, setValues] = useState<CreateOperatorSlotInput>({
    date: slot.date,
    startTime: slot.startTime,
    endTime: slot.endTime,
    consultationMode: slot.consultationMode,
  });
  const [errors, setErrors] = useState<Partial<Record<FieldName, string>>>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  function handleChange(field: FieldName) {
    return (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      setValues((previous) => ({ ...previous, [field]: event.target.value }));
      setErrors((previous) => ({ ...previous, [field]: undefined }));
      setFormError(null);
    };
  }

  async function handleSubmit(event: FormEvent) {
    event.preventDefault();
    const parsed = createOperatorSlotSchema.safeParse(values);
    if (!parsed.success) {
      const fieldErrors: Partial<Record<FieldName, string>> = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0] as FieldName;
        fieldErrors[field] ??= issue.message;
      }
      setErrors(fieldErrors);
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      await updateOperatorSlot(slot.id, parsed.data, sessionUserId);
      onSaved();
    } catch (error) {
      const isKnown = error instanceof OperatorSlotApiError || error instanceof AuthTokenError;
      setFormError(isKnown ? error.message : "Could not save the slot. Please try again.");
      setSaving(false);
    }
  }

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
          className="fixed inset-0 z-50 m-auto h-fit max-h-[calc(100dvh-2rem)] w-[calc(100%-2rem)] max-w-md overflow-y-auto rounded-2xl border border-border bg-card p-6 shadow-lg outline-none"
        >
          <Dialog.Title className="text-base font-semibold text-foreground">Edit consultation slot</Dialog.Title>
          <Dialog.Description className="mt-2 text-sm leading-6 text-muted-foreground">
            Times are in Asia/Dhaka. The fee stays as it was when the slot was created.
          </Dialog.Description>

          <form onSubmit={handleSubmit} noValidate className="mt-4 space-y-4">
            <div>
              <label htmlFor="edit-slot-date" className="mb-1.5 block text-sm font-medium text-foreground">
                Date
              </label>
              <input
                id="edit-slot-date"
                type="date"
                value={values.date}
                disabled={saving}
                onChange={handleChange("date")}
                aria-invalid={!!errors.date}
                className={inputClassName}
              />
              {errors.date ? <p className="mt-1 text-sm text-destructive">{errors.date}</p> : null}
            </div>

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="edit-slot-start" className="mb-1.5 block text-sm font-medium text-foreground">
                  Start time
                </label>
                <input
                  id="edit-slot-start"
                  type="time"
                  value={values.startTime}
                  disabled={saving}
                  onChange={handleChange("startTime")}
                  aria-invalid={!!errors.startTime}
                  className={inputClassName}
                />
                {errors.startTime ? <p className="mt-1 text-sm text-destructive">{errors.startTime}</p> : null}
              </div>
              <div>
                <label htmlFor="edit-slot-end" className="mb-1.5 block text-sm font-medium text-foreground">
                  End time
                </label>
                <input
                  id="edit-slot-end"
                  type="time"
                  value={values.endTime}
                  disabled={saving}
                  onChange={handleChange("endTime")}
                  aria-invalid={!!errors.endTime}
                  className={inputClassName}
                />
                {errors.endTime ? <p className="mt-1 text-sm text-destructive">{errors.endTime}</p> : null}
              </div>
            </div>

            <div>
              <label htmlFor="edit-slot-mode" className="mb-1.5 block text-sm font-medium text-foreground">
                Consultation mode
              </label>
              <select
                id="edit-slot-mode"
                value={values.consultationMode}
                disabled={saving}
                onChange={handleChange("consultationMode")}
                className={inputClassName}
              >
                <option value="IN_PERSON">In-Person</option>
                <option value="ONLINE">Online</option>
              </select>
            </div>

            {formError ? (
              <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
                {formError}
              </p>
            ) : null}

            <div className="flex justify-end gap-2">
              <Dialog.Close disabled={saving} render={<Button variant="outline" size="lg" />}>
                Go back
              </Dialog.Close>
              <Button type="submit" size="lg" disabled={saving}>
                {saving ? "Saving…" : "Save changes"}
              </Button>
            </div>
          </form>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
