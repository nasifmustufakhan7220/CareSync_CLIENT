"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { AnimatePresence, motion } from "motion/react";
import { toast } from "sonner";

import { buttonVariants } from "@/components/ui/button";
import {
  createOperatorSlot,
  OperatorSlotApiError,
  type CreatedOperatorSlot,
} from "@/lib/api/operator-slots";
import {
  fadeInVariants,
  MOTION_INTERACTION_HOVER,
  MOTION_INTERACTION_TAP,
  MOTION_VIEWPORT_ONCE,
  scaleInVariants,
} from "@/lib/motion";
import {
  createOperatorSlotSchema,
  type CreateOperatorSlotInput,
} from "@/lib/validation/operator-slot.schema";

type FieldName = keyof CreateOperatorSlotInput;
type FormValues = {
  date: string;
  startTime: string;
  endTime: string;
  consultationFee: string;
  consultationMode: "IN_PERSON" | "ONLINE";
};
type FormErrors = Partial<Record<FieldName, string>>;

const EMPTY_VALUES: FormValues = {
  date: "",
  startTime: "",
  endTime: "",
  consultationFee: "",
  consultationMode: "IN_PERSON",
};

const inputClassName =
  "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50";

function formatFee(fee: number) {
  return `BDT ${fee.toLocaleString("en-BD")}`;
}

interface OperatorSlotFormProps {
  sessionUserId: string;
  // Optional: called once with the slot the server just created (never on failure).
  onCreated?: (slot: CreatedOperatorSlot) => void;
}

export default function OperatorSlotForm({ sessionUserId, onCreated }: OperatorSlotFormProps) {
  const [values, setValues] = useState<FormValues>(EMPTY_VALUES);
  const [errors, setErrors] = useState<FormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [createdSlot, setCreatedSlot] = useState<CreatedOperatorSlot | null>(null);
  const [loading, setLoading] = useState(false);

  // Updates one field and clears that field's old error as the user types.
  function handleChange(field: keyof FormValues) {
    return (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      setValues((previous) => ({ ...previous, [field]: event.target.value }));
      setErrors((previous) => ({ ...previous, [field]: undefined }));
      setFormError(null);
    };
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);
    setCreatedSlot(null);

    // Step 1: quick client-side check for immediate feedback (UX only).
    const parsed = createOperatorSlotSchema.safeParse({
      ...values,
      // An empty fee input becomes NaN so the schema reports its fee message.
      consultationFee: values.consultationFee === "" ? Number.NaN : Number(values.consultationFee),
    });

    if (!parsed.success) {
      const fieldErrors: FormErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (
          typeof field === "string" &&
          field !== "consultationFee" &&
          !(field in fieldErrors)
        ) {
          fieldErrors[field as Exclude<FieldName, "consultationFee">] = issue.message;
        }
      }
      setErrors(fieldErrors);
      setFormError(
        parsed.error.issues.find((issue) => issue.path[0] === "consultationFee")?.message ??
          "Please fix the highlighted fields and try again.",
      );
      toast.error("Please fix the highlighted fields and try again.");
      return;
    }

    // Step 2: send only the five allowed fields with the session's Bearer JWT.
    setLoading(true);
    let newSlot: CreatedOperatorSlot | null = null;
    try {
      const slot = await createOperatorSlot(parsed.data, sessionUserId);
      newSlot = slot;
      setCreatedSlot(slot);
      setValues(EMPTY_VALUES);
      setErrors({});
      toast.success("Consultation slot created successfully.");
    } catch (error) {
      const message =
        error instanceof OperatorSlotApiError
          ? error.message
          : "Could not create the slot. Please try again.";
      setFormError(message);
      toast.error(message);
    } finally {
      setLoading(false);
    }

    // Step 3: tell the parent only after a successful POST. This runs outside the
    // try/catch so a problem in the parent's callback is never shown as a failed creation.
    if (newSlot) onCreated?.(newSlot);
  }

  return (
    <motion.section
      variants={scaleInVariants}
      initial="hidden"
      whileInView="visible"
      viewport={MOTION_VIEWPORT_ONCE}
      className="w-full max-w-xl rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8"
      aria-labelledby="operator-slot-form-heading"
    >
      <h2 id="operator-slot-form-heading" className="text-xl font-semibold text-foreground">
        Create a consultation slot
      </h2>
      <p className="mt-1 text-sm text-muted-foreground">
        Times are in Asia/Dhaka (BST). Your doctor name and clinic are added automatically.
      </p>

      <form onSubmit={handleSubmit} noValidate className="mt-6 space-y-4">
        <div>
          <label htmlFor="slot-date" className="mb-1.5 block text-sm font-medium text-foreground">
            Date
          </label>
          <input
            id="slot-date"
            type="date"
            required
            value={values.date}
            onChange={handleChange("date")}
            aria-invalid={!!errors.date}
            className={inputClassName}
          />
          {errors.date ? <p className="mt-1 text-sm text-destructive">{errors.date}</p> : null}
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label
              htmlFor="slot-start"
              className="mb-1.5 block text-sm font-medium text-foreground"
            >
              Start time
            </label>
            <input
              id="slot-start"
              type="time"
              required
              value={values.startTime}
              onChange={handleChange("startTime")}
              aria-invalid={!!errors.startTime}
              className={inputClassName}
            />
            {errors.startTime ? (
              <p className="mt-1 text-sm text-destructive">{errors.startTime}</p>
            ) : null}
          </div>

          <div>
            <label htmlFor="slot-end" className="mb-1.5 block text-sm font-medium text-foreground">
              End time
            </label>
            <input
              id="slot-end"
              type="time"
              required
              value={values.endTime}
              onChange={handleChange("endTime")}
              aria-invalid={!!errors.endTime}
              className={inputClassName}
            />
            {errors.endTime ? (
              <p className="mt-1 text-sm text-destructive">{errors.endTime}</p>
            ) : null}
          </div>
        </div>

        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label htmlFor="slot-fee" className="mb-1.5 block text-sm font-medium text-foreground">
              Consultation fee (BDT)
            </label>
            <input
              id="slot-fee"
              type="number"
              inputMode="numeric"
              min={1}
              max={100000}
              step={1}
              placeholder="1500"
              value={values.consultationFee}
              onChange={handleChange("consultationFee")}
              className={inputClassName}
            />
          </div>

          <div>
            <label htmlFor="slot-mode" className="mb-1.5 block text-sm font-medium text-foreground">
              Consultation mode
            </label>
            <select
              id="slot-mode"
              value={values.consultationMode}
              onChange={handleChange("consultationMode")}
              className={inputClassName}
            >
              <option value="IN_PERSON">In-Person</option>
              <option value="ONLINE">Online</option>
            </select>
          </div>
        </div>

        <AnimatePresence initial={false}>
          {formError ? (
            <motion.p
              key="form-error"
              variants={fadeInVariants}
              initial="hidden"
              animate="visible"
              exit="hidden"
              role="alert"
              className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive"
            >
              {formError}
            </motion.p>
          ) : null}

          {createdSlot ? (
            <motion.div
              key="created-slot"
              variants={fadeInVariants}
              initial="hidden"
              animate="visible"
              exit="hidden"
              role="status"
              className="rounded-lg border border-emerald-600/30 bg-emerald-500/10 px-3 py-2 text-sm text-foreground"
            >
              <p className="font-medium text-emerald-700 dark:text-emerald-300">
                Slot created — {createdSlot.status}
              </p>
              <p className="mt-1 text-muted-foreground">
                {createdSlot.doctorName} · {createdSlot.clinicAffiliation} · {createdSlot.date},{" "}
                {createdSlot.startTime}–{createdSlot.endTime} · {formatFee(createdSlot.consultationFee)}{" "}
                · {createdSlot.consultationMode === "IN_PERSON" ? "In-Person" : "Online"}
              </p>
            </motion.div>
          ) : null}
        </AnimatePresence>

        <motion.button
          type="submit"
          disabled={loading}
          whileHover={MOTION_INTERACTION_HOVER}
          whileTap={MOTION_INTERACTION_TAP}
          className={buttonVariants({ className: "w-full" })}
        >
          {loading ? "Creating slot..." : "Create slot"}
        </motion.button>
      </form>
    </motion.section>
  );
}
