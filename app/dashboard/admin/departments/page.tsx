"use client";

import { useCallback, useEffect, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { Pencil, Plus, RotateCw, Trash2 } from "lucide-react";
import { toast } from "sonner";

import { Button } from "@/components/ui/button";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import { AuthTokenError } from "@/lib/api/auth-token";
import {
  createDepartment,
  deleteDepartment,
  DepartmentApiError,
  DESCRIPTION_MAX_LENGTH,
  getAdminDepartments,
  NAME_MAX_LENGTH,
  updateDepartment,
  type Department,
} from "@/lib/api/departments";
import { useSession } from "@/lib/auth-client";
import {
  fadeInVariants,
  fadeUpVariants,
  getStaggerDelay,
  MOTION_REVEAL_TRANSITION,
  MOTION_VIEWPORT_CARD,
  MOTION_VIEWPORT_ONCE,
} from "@/lib/motion";

const inputClassName =
  "mt-1 w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground focus-visible:ring-2 focus-visible:ring-ring focus-visible:outline-none disabled:opacity-60";

// Same rule as the server: letters, spaces, & and - only.
const NAME_PATTERN = /^[A-Za-z][A-Za-z &-]*$/;

function getErrorMessage(error: unknown, fallback: string): string {
  return error instanceof DepartmentApiError || error instanceof AuthTokenError ? error.message : fallback;
}

// The form is used for a new department (editing = null) and for an existing one.
type FormState = { editing: Department | null; name: string; description: string };

// Admin: create, rename and delete departments (D-013). DashboardShell blocks
// other roles on the page; the server checks the ADMIN role on every request.
export default function AdminDepartmentsPage() {
  const { data: session } = useSession();
  const sessionUserId = session?.user.id;

  const [departments, setDepartments] = useState<Department[]>([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  const [form, setForm] = useState<FormState | null>(null);
  const [formError, setFormError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  // The department waiting for "Are you sure?", and where its doctors should go.
  const [deleting, setDeleting] = useState<Department | null>(null);
  const [reassignToId, setReassignToId] = useState("");
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const fetchDepartments = useCallback((userId: string) => {
    getAdminDepartments(userId).then(
      (items) => {
        setDepartments(items);
        setLoadError(null);
        setLoading(false);
      },
      (error: unknown) => {
        setLoadError(getErrorMessage(error, "Could not load the departments. Please try again."));
        setLoading(false);
      },
    );
  }, []);

  useEffect(() => {
    if (sessionUserId) fetchDepartments(sessionUserId);
  }, [sessionUserId, fetchDepartments]);

  function openForm(editing: Department | null) {
    setForm({ editing, name: editing?.name ?? "", description: editing?.description ?? "" });
    setFormError(null);
  }

  async function handleSave(event: React.FormEvent) {
    event.preventDefault();
    if (!sessionUserId || !form) return;

    const input = { name: form.name.trim(), description: form.description.trim() };
    if (input.name.length < 2 || !NAME_PATTERN.test(input.name)) {
      setFormError("Enter a name of at least 2 letters. Use letters, spaces, & and - only.");
      return;
    }

    setSaving(true);
    setFormError(null);
    try {
      if (form.editing) await updateDepartment(sessionUserId, form.editing.id, input);
      else await createDepartment(sessionUserId, input);
      toast.success(form.editing ? "Department updated." : "Department created.");
      setForm(null);
      fetchDepartments(sessionUserId);
    } catch (error) {
      setFormError(getErrorMessage(error, "Could not save the department. Please try again."));
    } finally {
      setSaving(false);
    }
  }

  function askDelete(department: Department) {
    setDeleting(department);
    setReassignToId("");
    setDeleteError(null);
  }

  async function handleDelete() {
    if (!sessionUserId || !deleting) return;
    if (deleting.doctorCount > 0 && !reassignToId) {
      setDeleteError("Choose the department that will receive the doctors.");
      return;
    }

    setSaving(true);
    setDeleteError(null);
    try {
      await deleteDepartment(sessionUserId, deleting.id, reassignToId || null);
      toast.success("Department deleted.");
      setDeleting(null);
      fetchDepartments(sessionUserId);
    } catch (error) {
      setDeleteError(getErrorMessage(error, "Could not delete the department. Please try again."));
    } finally {
      setSaving(false);
    }
  }

  if (!sessionUserId) return null;

  return (
    <section className="w-full space-y-6" aria-labelledby="departments-heading">
      <motion.div
        variants={fadeUpVariants}
        initial="hidden"
        whileInView="visible"
        viewport={MOTION_VIEWPORT_ONCE}
        className="flex flex-wrap items-start justify-between gap-3"
      >
        <div>
          <h2 id="departments-heading" className="text-xl font-semibold text-foreground">
            Categories &amp; Departments
          </h2>
          <p className="mt-1 max-w-2xl text-sm text-muted-foreground">
            Departments are shown on the home page, in doctor search and in registration. Renaming a
            department renames it for its doctors too.
          </p>
        </div>
        <Button size="lg" onClick={() => openForm(null)} disabled={form !== null}>
          <Plus aria-hidden="true" />
          New department
        </Button>
      </motion.div>

      <AnimatePresence>
        {form && (
          <motion.form
            key="department-form"
            onSubmit={handleSave}
            variants={fadeInVariants}
            initial="hidden"
            animate="visible"
            exit="hidden"
            className="space-y-4 rounded-2xl border border-border bg-card p-5 shadow-sm"
          >
            <h3 className="text-base font-semibold text-foreground">
              {form.editing ? `Edit ${form.editing.name}` : "New department"}
            </h3>
            <div>
              <label htmlFor="department-name" className="text-sm font-medium text-foreground">
                Name
              </label>
              <input
                id="department-name"
                type="text"
                autoFocus
                required
                maxLength={NAME_MAX_LENGTH}
                value={form.name}
                disabled={saving}
                onChange={(event) => setForm({ ...form, name: event.target.value })}
                placeholder="e.g. Ophthalmology"
                className={inputClassName}
              />
            </div>
            <div>
              <label htmlFor="department-description" className="text-sm font-medium text-foreground">
                Description (optional)
              </label>
              <textarea
                id="department-description"
                rows={2}
                maxLength={DESCRIPTION_MAX_LENGTH}
                value={form.description}
                disabled={saving}
                onChange={(event) => setForm({ ...form, description: event.target.value })}
                placeholder="One short sentence patients will see on the department card."
                className={inputClassName}
              />
              <p className="mt-1 text-right text-xs text-muted-foreground">
                {form.description.length}/{DESCRIPTION_MAX_LENGTH}
              </p>
            </div>
            {form.editing && form.editing.doctorCount > 0 && form.name.trim() !== form.editing.name && (
              <p className="text-sm text-muted-foreground">
                {form.editing.doctorCount} doctor{form.editing.doctorCount === 1 ? "" : "s"} in this department
                will show the new name.
              </p>
            )}
            {formError && (
              <p role="alert" className="text-sm text-destructive">
                {formError}
              </p>
            )}
            <div className="flex justify-end gap-2">
              <Button type="button" variant="outline" size="lg" disabled={saving} onClick={() => setForm(null)}>
                Cancel
              </Button>
              <Button type="submit" size="lg" disabled={saving}>
                {saving ? "Saving…" : form.editing ? "Save changes" : "Create department"}
              </Button>
            </div>
          </motion.form>
        )}
      </AnimatePresence>

      <AnimatePresence mode="wait" initial={false}>
        {loading ? (
          <StateMessage key="loading" title="Loading departments" message="Please wait a moment." />
        ) : loadError ? (
          <StateMessage key="error" title="Could not load the departments" message={loadError}>
            <Button
              variant="outline"
              className="mt-4"
              onClick={() => {
                setLoading(true);
                fetchDepartments(sessionUserId);
              }}
            >
              <RotateCw aria-hidden="true" />
              Retry
            </Button>
          </StateMessage>
        ) : departments.length === 0 ? (
          <StateMessage key="empty" title="No departments yet" message="Create the first department above." />
        ) : (
          <motion.ul
            key="list"
            variants={fadeInVariants}
            initial="hidden"
            animate="visible"
            exit="hidden"
            className="grid grid-cols-1 gap-4 md:grid-cols-2"
          >
            {departments.map((department, index) => (
              <motion.li
                key={department.id}
                variants={fadeUpVariants}
                initial="hidden"
                whileInView="visible"
                viewport={MOTION_VIEWPORT_CARD}
                transition={{ ...MOTION_REVEAL_TRANSITION, delay: getStaggerDelay(index) }}
                className="flex flex-col rounded-2xl border border-border bg-card p-5 shadow-sm"
              >
                <h3 className="text-base font-semibold break-words text-foreground">{department.name}</h3>
                <p className="mt-1 flex-1 text-sm break-words text-muted-foreground">
                  {department.description || "No description."}
                </p>
                <div className="mt-4 flex flex-wrap items-center justify-between gap-2">
                  <span className="rounded-full bg-muted px-2.5 py-0.5 text-xs font-medium text-foreground">
                    {department.doctorCount} doctor{department.doctorCount === 1 ? "" : "s"}
                  </span>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      onClick={() => openForm(department)}
                      aria-label={`Edit ${department.name}`}
                    >
                      <Pencil aria-hidden="true" />
                      Edit
                    </Button>
                    <Button
                      variant="destructive"
                      size="sm"
                      onClick={() => askDelete(department)}
                      aria-label={`Delete ${department.name}`}
                    >
                      <Trash2 aria-hidden="true" />
                      Delete
                    </Button>
                  </div>
                </div>

                {/* Doctors must be moved first (D-013), so the admin picks where they go. */}
                {deleting?.id === department.id && department.doctorCount > 0 && (
                  <motion.div
                    variants={fadeInVariants}
                    initial="hidden"
                    animate="visible"
                    className="mt-4 space-y-3 rounded-xl border border-destructive/30 bg-destructive/5 p-4"
                  >
                    <label htmlFor={`reassign-${department.id}`} className="text-sm font-medium text-foreground">
                      Move its {department.doctorCount} doctor{department.doctorCount === 1 ? "" : "s"} to
                    </label>
                    <select
                      id={`reassign-${department.id}`}
                      value={reassignToId}
                      disabled={saving}
                      onChange={(event) => setReassignToId(event.target.value)}
                      className={inputClassName}
                    >
                      <option value="">Select department</option>
                      {departments
                        .filter((item) => item.id !== department.id)
                        .map((item) => (
                          <option key={item.id} value={item.id}>
                            {item.name}
                          </option>
                        ))}
                    </select>
                    {deleteError && (
                      <p role="alert" className="text-sm text-destructive">
                        {deleteError}
                      </p>
                    )}
                    <div className="flex justify-end gap-2">
                      <Button variant="outline" size="sm" disabled={saving} onClick={() => setDeleting(null)}>
                        Cancel
                      </Button>
                      <Button variant="destructive" size="sm" disabled={saving} onClick={() => void handleDelete()}>
                        {saving ? "Deleting…" : "Move doctors and delete"}
                      </Button>
                    </div>
                  </motion.div>
                )}
              </motion.li>
            ))}
          </motion.ul>
        )}
      </AnimatePresence>

      {/* A department without doctors only needs a confirmation. */}
      <ConfirmDialog
        open={deleting !== null && deleting.doctorCount === 0}
        title={`Delete ${deleting?.name ?? "this department"}?`}
        description={deleteError ?? "It will be removed from the home page, doctor search and registration."}
        confirmLabel="Delete"
        destructive
        busy={saving}
        onConfirm={() => void handleDelete()}
        onClose={() => setDeleting(null)}
      />
    </section>
  );
}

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
