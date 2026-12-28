"use client";

import { useRef, useState, type ChangeEvent } from "react";
import { FileCheck2, FileWarning } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import { AuthTokenError } from "@/lib/api/auth-token";
import {
  checkLicenseFile,
  describeLicenseDocument,
  LICENSE_FILE_TYPES,
  LicenseDocumentApiError,
  openLicenseDocument,
  removeLicenseDocument,
  uploadLicenseDocument,
} from "@/lib/api/license-document";
import type { Profile } from "@/lib/api/profile";

type Props = {
  profile: Profile;
  sessionUserId: string;
  // Called after an upload or removal, so the page can load the new status.
  onChanged: () => void;
};

function getMessage(error: unknown, fallback: string): string {
  return error instanceof LicenseDocumentApiError || error instanceof AuthTokenError ? error.message : fallback;
}

// The doctor's medical license file. Only the doctor and admins can open it.
export default function LicenseDocumentCard({ profile, sessionUserId, onChanged }: Props) {
  const fileInput = useRef<HTMLInputElement>(null);
  const [busy, setBusy] = useState(false);
  // A change that waits for "Are you sure?" because it sends an approved doctor to review.
  const [pending, setPending] = useState<{ kind: "upload"; file: File } | { kind: "remove" } | null>(null);

  const current = profile.licenseDocument;
  const isApproved = profile.applicationStatus === "ACCEPTED";
  const appliesAgain = profile.applicationStatus === "REJECTED" || profile.applicationStatus === "CANCELLED";

  async function upload(file: File) {
    setBusy(true);
    try {
      await uploadLicenseDocument(sessionUserId, file);
      toast.success(
        isApproved || appliesAgain
          ? "Document uploaded. An admin will review your profile."
          : "Document uploaded.",
      );
      onChanged();
    } catch (error) {
      toast.error(getMessage(error, "Could not upload the file. Please try again."));
    } finally {
      setBusy(false);
      setPending(null);
    }
  }

  async function remove() {
    setBusy(true);
    try {
      await removeLicenseDocument(sessionUserId);
      toast.success("Document removed.");
      onChanged();
    } catch (error) {
      toast.error(getMessage(error, "Could not remove the file. Please try again."));
    } finally {
      setBusy(false);
      setPending(null);
    }
  }

  function handleFileChosen(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    // Clear the input so choosing the same file again still triggers this handler.
    event.target.value = "";
    if (!file) return;

    const problem = checkLicenseFile(file);
    if (problem) {
      toast.error(problem);
      return;
    }
    if (isApproved) setPending({ kind: "upload", file });
    else void upload(file);
  }

  async function view() {
    try {
      await openLicenseDocument(sessionUserId);
    } catch (error) {
      toast.error(getMessage(error, "Could not open the file. Please try again."));
    }
  }

  return (
    <section
      aria-labelledby="license-document-heading"
      className="mt-6 space-y-4 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6"
    >
      <div>
        <h2 id="license-document-heading" className="text-base font-semibold text-foreground">
          Medical license document
        </h2>
        <p className="mt-1 text-sm text-muted-foreground">
          Upload a clear copy of your medical license. PDF, JPG or PNG, up to 4 MB. Only you and
          the CareSync admins can see it.
        </p>
      </div>

      <div className="flex items-start gap-3 rounded-xl bg-muted/60 px-4 py-3">
        {current ? (
          <FileCheck2 className="mt-0.5 size-5 shrink-0 text-emerald-600" aria-hidden="true" />
        ) : (
          <FileWarning className="mt-0.5 size-5 shrink-0 text-amber-600" aria-hidden="true" />
        )}
        <p className="text-sm text-foreground" aria-live="polite">
          {current ? describeLicenseDocument(current) : "No document uploaded yet."}
        </p>
      </div>

      <input
        ref={fileInput}
        type="file"
        accept={LICENSE_FILE_TYPES.join(",")}
        onChange={handleFileChosen}
        className="sr-only"
        aria-label="Choose license document file"
        tabIndex={-1}
      />

      <div className="flex flex-wrap gap-2">
        <Button type="button" size="lg" disabled={busy} onClick={() => fileInput.current?.click()}>
          {busy ? "Please wait…" : current ? "Replace document" : "Upload document"}
        </Button>
        {current ? (
          <>
            <Button type="button" size="lg" variant="outline" disabled={busy} onClick={() => void view()}>
              View
            </Button>
            <Button
              type="button"
              size="lg"
              variant="outline"
              disabled={busy}
              onClick={() => setPending({ kind: "remove" })}
            >
              Remove
            </Button>
          </>
        ) : null}
      </div>

      <ConfirmDialog
        open={pending !== null}
        title={pending?.kind === "remove" ? "Remove your license document?" : "Replace your license document?"}
        description={
          isApproved
            ? "An admin approved your current document. After this change patients cannot find or book you until an admin approves your profile again. Existing appointments stay."
            : "The file will be deleted. You can upload a new one at any time."
        }
        confirmLabel={pending?.kind === "remove" ? "Remove" : "Replace and send for review"}
        destructive={pending?.kind === "remove"}
        busy={busy}
        onConfirm={() => {
          if (pending?.kind === "upload") void upload(pending.file);
          else if (pending?.kind === "remove") void remove();
        }}
        onClose={() => setPending(null)}
      />
    </section>
  );
}
