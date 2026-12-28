"use client";

import { useState } from "react";
import { Dialog } from "@base-ui/react/dialog";
import { motion, useReducedMotion } from "motion/react";
import { Star } from "lucide-react";

import { Button } from "@/components/ui/button";
import { AuthTokenError } from "@/lib/api/auth-token";
import { COMMENT_MAX_LENGTH, ReviewApiError, submitReview } from "@/lib/api/reviews";
import { fadeInVariants, overlayVariants, reducedOverlayVariants } from "@/lib/motion";
import { cn } from "@/lib/utils";

type ReviewDialogProps = {
  appointmentId: string;
  doctorName: string;
  sessionUserId: string;
  onSaved: () => void;
  onClose: () => void;
};

// Asks for 1 to 5 stars and an optional comment. Render it only while it is needed,
// so every appointment starts with an empty form.
export default function ReviewDialog({
  appointmentId,
  doctorName,
  sessionUserId,
  onSaved,
  onClose,
}: ReviewDialogProps) {
  const shouldReduceMotion = useReducedMotion();
  const [stars, setStars] = useState(0);
  const [comment, setComment] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    if (stars === 0) {
      setError("Please choose 1 to 5 stars.");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await submitReview(appointmentId, { stars, comment }, sessionUserId);
      onSaved();
    } catch (failure) {
      const isKnown = failure instanceof ReviewApiError || failure instanceof AuthTokenError;
      setError(isKnown ? failure.message : "Could not save your rating. Please try again.");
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
          <Dialog.Title className="text-base font-semibold text-foreground">
            Rate {doctorName || "your doctor"}
          </Dialog.Title>
          <Dialog.Description className="mt-2 text-sm leading-6 text-muted-foreground">
            A rating cannot be changed later. A comment is shown with your name on the doctor&apos;s
            public profile.
          </Dialog.Description>

          <form onSubmit={handleSubmit} className="mt-4 space-y-4">
            <fieldset disabled={saving}>
              <legend className="text-sm font-medium text-foreground">Your rating</legend>
              <div className="mt-2 flex gap-1">
                {[1, 2, 3, 4, 5].map((value) => (
                  <label
                    key={value}
                    className="cursor-pointer rounded-lg p-1 has-focus-visible:ring-2 has-focus-visible:ring-ring"
                  >
                    <input
                      type="radio"
                      name="stars"
                      value={value}
                      checked={stars === value}
                      onChange={() => {
                        setStars(value);
                        setError(null);
                      }}
                      className="sr-only"
                    />
                    <span className="sr-only">{value === 1 ? "1 star" : `${value} stars`}</span>
                    <Star
                      aria-hidden="true"
                      className={cn(
                        "size-8 transition-colors",
                        value <= stars ? "fill-amber-500 text-amber-500" : "text-muted-foreground",
                      )}
                    />
                  </label>
                ))}
              </div>
            </fieldset>

            <div>
              <label htmlFor="review-comment" className="text-sm font-medium text-foreground">
                Comment (optional)
              </label>
              <textarea
                id="review-comment"
                rows={4}
                maxLength={COMMENT_MAX_LENGTH}
                value={comment}
                disabled={saving}
                onChange={(event) => setComment(event.target.value)}
                className="mt-2 w-full rounded-xl border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-60"
              />
              <p className="mt-1 text-right text-xs text-muted-foreground">
                {comment.length}/{COMMENT_MAX_LENGTH}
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
                {saving ? "Saving…" : "Submit rating"}
              </Button>
            </div>
          </form>
        </Dialog.Popup>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
