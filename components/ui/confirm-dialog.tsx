"use client";

import { AlertDialog } from "@base-ui/react/alert-dialog";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";

import { Button } from "@/components/ui/button";
import { fadeInVariants, overlayVariants, reducedOverlayVariants } from "@/lib/motion";

type ConfirmDialogProps = {
  open: boolean;
  title: string;
  description: string;
  confirmLabel: string;
  destructive?: boolean;
  busy: boolean;
  onConfirm: () => void;
  onClose: () => void;
};

// Asks before a sensitive action. Base UI handles focus trapping, Escape and
// screen reader roles. It cannot be closed while the request is running.
export default function ConfirmDialog({
  open,
  title,
  description,
  confirmLabel,
  destructive = false,
  busy,
  onConfirm,
  onClose,
}: ConfirmDialogProps) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <AlertDialog.Root
      open={open}
      onOpenChange={(nextOpen) => {
        if (!nextOpen && !busy) onClose();
      }}
    >
      <AnimatePresence>
        {open ? (
          <AlertDialog.Portal key="confirm-dialog" keepMounted>
            <AlertDialog.Backdrop
              render={
                <motion.div variants={fadeInVariants} initial="hidden" animate="visible" exit="hidden" />
              }
              className="fixed inset-0 z-50 bg-black/40"
            />
            <AlertDialog.Popup
              render={
                <motion.div
                  variants={shouldReduceMotion ? reducedOverlayVariants : overlayVariants}
                  initial="hidden"
                  animate="visible"
                  exit="exit"
                />
              }
              className="fixed inset-0 z-50 m-auto h-fit w-[calc(100%-2rem)] max-w-md rounded-2xl border border-border bg-card p-6 shadow-lg outline-none"
            >
              <AlertDialog.Title className="text-base font-semibold text-foreground">
                {title}
              </AlertDialog.Title>
              <AlertDialog.Description className="mt-2 text-sm leading-6 text-muted-foreground">
                {description}
              </AlertDialog.Description>
              <div className="mt-6 flex justify-end gap-2">
                <AlertDialog.Close disabled={busy} render={<Button variant="outline" size="lg" />}>
                  Go back
                </AlertDialog.Close>
                <Button
                  size="lg"
                  variant={destructive ? "destructive" : "default"}
                  disabled={busy}
                  onClick={onConfirm}
                >
                  {busy ? "Saving…" : confirmLabel}
                </Button>
              </div>
            </AlertDialog.Popup>
          </AlertDialog.Portal>
        ) : null}
      </AnimatePresence>
    </AlertDialog.Root>
  );
}
