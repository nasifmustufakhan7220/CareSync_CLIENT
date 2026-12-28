"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { ArrowLeft, RotateCw } from "lucide-react";
import { toast } from "sonner";

import { ROLE_LABELS, StateMessage, UserAvatar, UserBadge } from "@/components/admin/user-display";
import { Button, buttonVariants } from "@/components/ui/button";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import {
  changeUserRole,
  getAdminErrorMessage,
  getAdminUser,
  reviewOperator,
  setAccountStatus,
  USER_ROLES,
  type AdminUserDetails,
  type UserRole,
  type VerificationAction,
} from "@/lib/api/admin-users";
import { AuthTokenError } from "@/lib/api/auth-token";
import {
  describeLicenseDocument,
  LicenseDocumentApiError,
  openLicenseDocument,
} from "@/lib/api/license-document";
import { useSession } from "@/lib/auth-client";
import { fadeInVariants, fadeUpVariants, MOTION_VIEWPORT_ONCE } from "@/lib/motion";

const FIELD_LABELS: Record<string, string> = {
  department: "Department",
  specialtyTitle: "Specialty title",
  bmdcLicenseNumber: "BMDC/License number",
  consultationFeeBdt: "Consultation fee",
  clinicAffiliation: "Clinic affiliation",
  city: "City",
};

// One action waiting for the admin's confirmation.
type PendingAction = {
  title: string;
  description: string;
  confirmLabel: string;
  successMessage: string;
  destructive?: boolean;
  run: (sessionUserId: string) => Promise<AdminUserDetails>;
};

function formatDate(value: string | null): string {
  if (!value) return "Not available";
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "Asia/Dhaka" }).format(
    new Date(value),
  );
}

function getReviewAction(user: AdminUserDetails, action: VerificationAction): PendingAction {
  const run = (sessionUserId: string) => reviewOperator(sessionUserId, user.id, action, user.updatedAt);
  switch (action) {
    case "APPROVE":
      return {
        title: `Approve ${user.name}?`,
        description:
          "Verification becomes Verified and the application becomes Accepted. The doctor will appear in public listings and can be booked.",
        confirmLabel: "Approve",
        successMessage: "Doctor approved.",
        run,
      };
    case "REJECT":
      return {
        title: `Reject ${user.name}?`,
        description: "Verification and application both become Rejected. The doctor can correct the profile and apply again.",
        confirmLabel: "Reject",
        successMessage: "Application rejected.",
        destructive: true,
        run,
      };
    case "CANCEL":
      return {
        title: `Cancel the application of ${user.name}?`,
        description: "Verification and application both become Cancelled. The doctor can correct the profile and apply again.",
        confirmLabel: "Cancel application",
        successMessage: "Application cancelled.",
        destructive: true,
        run,
      };
    case "REVOKE":
      return {
        title: `Remove the verified badge of ${user.name}?`,
        description:
          "Verification and application both go back to Pending. The doctor disappears from public listings and cannot be booked until you approve again. Existing appointments stay as they are.",
        confirmLabel: "Remove badge",
        successMessage: "Verified badge removed.",
        destructive: true,
        run,
      };
  }
}

function getAccountAction(user: AdminUserDetails): PendingAction {
  if (user.accountStatus === "INACTIVE") {
    return {
      title: `Activate ${user.name}?`,
      description: "The user can use CareSync again. The verification status does not change.",
      confirmLabel: "Activate",
      successMessage: "Account activated.",
      run: (sessionUserId) => setAccountStatus(sessionUserId, user.id, "ACTIVE"),
    };
  }
  return {
    title: `Deactivate ${user.name}?`,
    description:
      "The doctor loses dashboard access and is hidden from public listings and booking. The verification status does not change.",
    confirmLabel: "Deactivate",
    successMessage: "Account deactivated.",
    destructive: true,
    run: (sessionUserId) => setAccountStatus(sessionUserId, user.id, "INACTIVE"),
  };
}

function getRoleAction(user: AdminUserDetails, role: UserRole): PendingAction {
  const notes: Record<UserRole, string> = {
    PATIENT: "They will use the patient dashboard.",
    OPERATOR:
      "The doctor application starts as Pending. They stay hidden from the public until the doctor information is complete and you approve it.",
    ADMIN: "They will be able to manage all users, including roles.",
  };
  return {
    title: `Change ${user.name} to ${ROLE_LABELS[role]}?`,
    description: `The current role is ${ROLE_LABELS[user.role]}. ${notes[role]}`,
    confirmLabel: "Change role",
    successMessage: `Role changed to ${ROLE_LABELS[role]}.`,
    destructive: role === "ADMIN" || user.role === "ADMIN",
    run: (sessionUserId) => changeUserRole(sessionUserId, user.id, role),
  };
}

export default function UserDetails({ userId }: { userId: string }) {
  const { data: session } = useSession();
  const sessionUserId = session?.user.id;

  const [user, setUser] = useState<AdminUserDetails | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [reloadCount, setReloadCount] = useState(0);
  const [pending, setPending] = useState<PendingAction | null>(null);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!sessionUserId) return;

    let isCurrent = true;
    getAdminUser(sessionUserId, userId).then(
      (result) => {
        if (isCurrent) setUser(result);
      },
      (reason: unknown) => {
        if (isCurrent) {
          setError(getAdminErrorMessage(reason, "Could not load this user. Please try again."));
        }
      },
    );
    return () => {
      isCurrent = false;
    };
  }, [sessionUserId, userId, reloadCount]);

  function reload() {
    setUser(null);
    setError(null);
    setReloadCount((count) => count + 1);
  }

  async function confirmPending() {
    if (!pending || !sessionUserId) return;

    setSaving(true);
    try {
      // The server answers with the saved user, so the page shows real data.
      setUser(await pending.run(sessionUserId));
      toast.success(pending.successMessage);
    } catch (reason) {
      toast.error(getAdminErrorMessage(reason, "Could not save the change. Please try again."));
      // The user may have changed in the meantime, so load the latest version.
      setReloadCount((count) => count + 1);
    } finally {
      setSaving(false);
      setPending(null);
    }
  }

  return (
    <section className="w-full space-y-6" aria-label="User details">
      <Link href="/dashboard/admin/users" className={buttonVariants({ variant: "ghost", size: "lg" })}>
        <ArrowLeft aria-hidden="true" />
        All users
      </Link>

      <AnimatePresence mode="wait" initial={false}>
        {user ? (
          <motion.div
            key="details"
            variants={fadeInVariants}
            initial="hidden"
            animate="visible"
            exit="hidden"
            className="space-y-6"
          >
            <Summary user={user} />
            {user.operatorProfile ? (
              <DoctorPanels
                user={user}
                profile={user.operatorProfile}
                onAction={setPending}
                sessionUserId={sessionUserId ?? ""}
              />
            ) : null}
            {user.operatorProfile || user.permissions.canActivate ? (
              <AccountPanel user={user} onAction={setPending} />
            ) : null}
            {/* The key resets the select after a saved role change. */}
            <RolePanel key={user.role} user={user} onAction={setPending} />
          </motion.div>
        ) : error ? (
          <StateMessage key="error" title="Could not load this user" message={error}>
            <Button variant="outline" size="lg" className="mt-4" onClick={reload}>
              <RotateCw aria-hidden="true" />
              Retry
            </Button>
          </StateMessage>
        ) : (
          <StateMessage key="loading" title="Loading user" message="Please wait a moment." />
        )}
      </AnimatePresence>

      <ConfirmDialog
        open={pending !== null}
        title={pending?.title ?? ""}
        description={pending?.description ?? ""}
        confirmLabel={pending?.confirmLabel ?? ""}
        destructive={pending?.destructive}
        busy={saving}
        onConfirm={() => void confirmPending()}
        onClose={() => setPending(null)}
      />
    </section>
  );
}

function Panel({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <motion.section
      variants={fadeUpVariants}
      initial="hidden"
      whileInView="visible"
      viewport={MOTION_VIEWPORT_ONCE}
      className="rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6"
    >
      <h3 className="text-base font-semibold text-foreground">{title}</h3>
      {children}
    </motion.section>
  );
}

function Field({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="min-w-0">
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className="mt-0.5 text-sm font-medium break-words text-foreground">{value || "Not provided"}</dd>
    </div>
  );
}

function StatusRow({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="flex items-center gap-2">
      <dt className="text-sm text-muted-foreground">{label}</dt>
      <dd>
        <UserBadge value={value} />
      </dd>
    </div>
  );
}

function Summary({ user }: { user: AdminUserDetails }) {
  return (
    <div className="flex items-start gap-4 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <UserAvatar user={user} />
      <div className="min-w-0 flex-1">
        <div className="flex flex-wrap items-center gap-2">
          <h2 className="text-lg font-semibold break-words text-foreground">{user.name}</h2>
          <UserBadge value={user.role} />
        </div>
        <p className="mt-1 text-sm break-all text-muted-foreground">{user.email}</p>
        <p className="mt-1 text-sm text-muted-foreground">Joined {formatDate(user.createdAt)}</p>
      </div>
    </div>
  );
}

type PanelProps = { user: AdminUserDetails; onAction: (action: PendingAction) => void };

function DoctorPanels({
  user,
  profile,
  onAction,
  sessionUserId,
}: PanelProps & { profile: NonNullable<AdminUserDetails["operatorProfile"]>; sessionUserId: string }) {
  const { canApprove, canRejectOrCancel, canRemoveBadge } = user.permissions;
  const review = (action: VerificationAction) => onAction(getReviewAction(user, action));

  async function viewDocument() {
    try {
      await openLicenseDocument(sessionUserId, user.id);
    } catch (error) {
      toast.error(
        error instanceof LicenseDocumentApiError || error instanceof AuthTokenError
          ? error.message
          : "Could not open the document. Please try again.",
      );
    }
  }

  return (
    <>
      <Panel title="Doctor information">
        <dl className="mt-4 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Field label="Department" value={user.department} />
          <Field label="Specialty title" value={user.specialtyTitle} />
          <Field label="BMDC/License number" value={profile.bmdcLicenseNumber} />
          <Field
            label="Consultation fee"
            value={profile.consultationFeeBdt ? `BDT ${profile.consultationFeeBdt.toLocaleString("en-US")}` : null}
          />
          <Field label="Clinic affiliation" value={profile.clinicAffiliation} />
          <Field label="City" value={profile.city} />
          <Field
            label="Experience"
            value={profile.experienceYears === null ? null : `${profile.experienceYears} years`}
          />
          <Field label="Available days" value={profile.availability.join(", ")} />
        </dl>

        {/* The file is private: it is fetched with the admin's token, never from a public link. */}
        <div className="mt-5 rounded-xl bg-muted/60 px-4 py-3">
          <p className="text-sm font-medium text-foreground">Medical license document</p>
          {profile.licenseDocument ? (
            <div className="mt-2 flex flex-wrap items-center gap-3">
              <p className="text-sm text-muted-foreground">{describeLicenseDocument(profile.licenseDocument)}</p>
              <Button size="sm" variant="outline" onClick={() => void viewDocument()}>
                View document
              </Button>
            </div>
          ) : (
            <p className="mt-1 text-sm text-amber-700 dark:text-amber-300">
              This doctor has not uploaded a license document.
            </p>
          )}
        </div>
      </Panel>

      <Panel title="Verification">
        <dl className="mt-3 flex flex-wrap gap-x-6 gap-y-2">
          <StatusRow label="Verification status" value={user.verificationStatus} />
          <StatusRow label="Application status" value={user.status} />
        </dl>

        {canRejectOrCancel ? (
          <>
            {profile.missingFields.length > 0 ? (
              <p className="mt-4 rounded-xl bg-amber-500/10 px-4 py-3 text-sm text-amber-700 dark:text-amber-300">
                You can approve this doctor after the missing information is added:{" "}
                {profile.missingFields.map((field) => FIELD_LABELS[field] ?? field).join(", ")}.
              </p>
            ) : null}
            <div className="mt-4 flex flex-wrap gap-2">
              <Button size="lg" disabled={!canApprove} onClick={() => review("APPROVE")}>
                Approve
              </Button>
              <Button size="lg" variant="destructive" onClick={() => review("REJECT")}>
                Reject
              </Button>
              <Button size="lg" variant="outline" onClick={() => review("CANCEL")}>
                Cancel application
              </Button>
            </div>
          </>
        ) : canRemoveBadge ? (
          <>
            <p className="mt-3 text-sm text-muted-foreground">
              This doctor has the verified badge. Removing it sends the application back to pending review,
              where you can approve it again.
            </p>
            <Button size="lg" variant="destructive" className="mt-4" onClick={() => review("REVOKE")}>
              Remove verified badge
            </Button>
          </>
        ) : (
          <p className="mt-3 text-sm text-muted-foreground">This application has already been reviewed.</p>
        )}
      </Panel>
    </>
  );
}

function AccountPanel({ user, onAction }: PanelProps) {
  const { canActivate, canDeactivate } = user.permissions;

  return (
    <Panel title="Account access">
      <dl className="mt-3">
        <StatusRow label="Account status" value={user.accountStatus} />
      </dl>
      {canActivate || canDeactivate ? (
        <Button
          size="lg"
          variant={canActivate ? "default" : "destructive"}
          className="mt-4"
          onClick={() => onAction(getAccountAction(user))}
        >
          {canActivate ? "Activate account" : "Deactivate account"}
        </Button>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">
          You can deactivate this account after the doctor is approved.
        </p>
      )}
    </Panel>
  );
}

function RolePanel({ user, onAction }: PanelProps) {
  const [role, setRole] = useState<UserRole>(user.role);

  return (
    <Panel title="User role">
      {user.permissions.canChangeRole ? (
        <div className="mt-4 flex flex-wrap items-end gap-3">
          <div>
            <label htmlFor="user-role" className="text-sm font-medium text-foreground">
              Role
            </label>
            <select
              id="user-role"
              value={role}
              onChange={(event) => setRole(event.target.value as UserRole)}
              className="mt-1.5 block h-9 min-w-52 rounded-lg border border-input bg-background px-3 text-sm text-foreground outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50"
            >
              {USER_ROLES.map((value) => (
                <option key={value} value={value}>
                  {ROLE_LABELS[value]}
                </option>
              ))}
            </select>
          </div>
          <Button size="lg" disabled={role === user.role} onClick={() => onAction(getRoleAction(user, role))}>
            Change role
          </Button>
        </div>
      ) : (
        <p className="mt-3 text-sm text-muted-foreground">You cannot change your own role.</p>
      )}
    </Panel>
  );
}
