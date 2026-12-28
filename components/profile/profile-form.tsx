"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import { toast } from "sonner";

import { UserBadge } from "@/components/admin/user-display";
import ImagePicker from "@/components/image-picker";
import { Button } from "@/components/ui/button";
import ConfirmDialog from "@/components/ui/confirm-dialog";
import { uploadImage } from "@/lib/api/image-upload";
import {
  getProfileErrorMessage,
  updateProfile,
  type Profile,
  type ProfileUpdate,
} from "@/lib/api/profile";
import { profileSchema } from "@/lib/validation/profile.schema";
import { useDepartmentNames } from "@/lib/api/departments";
import { operatorFieldsSchema } from "@/lib/validation/register.schema";

const inputClassName =
  "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-60";

const BIO_LIMIT = 500;

const STATUS_NOTES = {
  PENDING: "An admin will review your doctor information. You are not visible to patients yet.",
  ACCEPTED:
    "You are visible to patients. Changing your department, specialty title or license number needs a new review.",
  REJECTED: "Your application was rejected. Correct your information and save it to apply again.",
  CANCELLED: "Your application was cancelled. Check your information and save it to apply again.",
} as const;

type FormValues = {
  name: string;
  phone: string;
  bio: string;
  department: string;
  specialtyTitle: string;
  bmdcLicenseNumber: string;
  consultationFeeBdt: string;
  clinicAffiliation: string;
  city: string;
};
type FieldName = keyof FormValues;
type FormErrors = Partial<Record<FieldName, string>>;

function toFormValues(profile: Profile): FormValues {
  return {
    name: profile.name,
    phone: profile.phone,
    bio: profile.bio,
    department: profile.doctor?.department ?? "",
    specialtyTitle: profile.doctor?.specialtyTitle ?? "",
    bmdcLicenseNumber: profile.doctor?.bmdcLicenseNumber ?? "",
    consultationFeeBdt: profile.doctor?.consultationFeeBdt?.toString() ?? "",
    clinicAffiliation: profile.doctor?.clinicAffiliation ?? "",
    city: profile.doctor?.city ?? "",
  };
}

type ProfileFormProps = {
  profile: Profile;
  sessionUserId: string;
  onSaved: (profile: Profile) => void;
};

export default function ProfileForm({ profile, sessionUserId, onSaved }: ProfileFormProps) {
  const departmentNames = useDepartmentNames();
  const [values, setValues] = useState(() => toFormValues(profile));
  const [errors, setErrors] = useState<FormErrors>({});
  const [imageUrl, setImageUrl] = useState(profile.image);
  const [imageFile, setImageFile] = useState<File | null>(null);
  const [saving, setSaving] = useState(false);
  // A valid update that waits for the doctor to accept a new review.
  const [reviewUpdate, setReviewUpdate] = useState<ProfileUpdate | null>(null);

  const canApplyAgain =
    profile.applicationStatus === "REJECTED" || profile.applicationStatus === "CANCELLED";

  function handleChange(field: FieldName) {
    return (event: ChangeEvent<HTMLInputElement | HTMLSelectElement | HTMLTextAreaElement>) => {
      setValues((previous) => ({ ...previous, [field]: event.target.value }));
      setErrors((previous) => ({ ...previous, [field]: undefined }));
    };
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const { name, phone, bio, ...doctorValues } = values;
    const basic = profileSchema.safeParse({ name, phone, bio });
    const doctor = profile.doctor ? operatorFieldsSchema.safeParse(doctorValues) : null;

    if (!basic.success || (doctor && !doctor.success)) {
      const nextErrors: FormErrors = {};
      for (const issue of [...(basic.error?.issues ?? []), ...(doctor?.error?.issues ?? [])]) {
        const field = issue.path[0] as FieldName;
        nextErrors[field] ??= issue.message;
      }
      setErrors(nextErrors);
      toast.error("Please fix the highlighted fields and try again.");
      return;
    }

    const update: ProfileUpdate = { ...basic.data, image: imageUrl, doctor: doctor?.data };

    // The server applies the same rule; this only warns before it happens.
    const saved = profile.doctor;
    const losesApproval =
      profile.applicationStatus === "ACCEPTED" &&
      saved !== null &&
      update.doctor !== undefined &&
      (update.doctor.department !== saved.department.trim() ||
        update.doctor.specialtyTitle !== saved.specialtyTitle.trim() ||
        update.doctor.bmdcLicenseNumber !== saved.bmdcLicenseNumber.trim());

    if (losesApproval) {
      setReviewUpdate(update);
      return;
    }
    void save(update);
  }

  async function save(update: ProfileUpdate) {
    setSaving(true);
    try {
      let image = update.image;
      if (imageFile) {
        try {
          image = await uploadImage(imageFile);
        } catch {
          toast.error("Could not upload your photo. Try again, or remove the photo to save without it.");
          return;
        }
        // Keep the uploaded photo, so trying again does not upload it twice.
        setImageUrl(image);
        setImageFile(null);
      }

      const saved = await updateProfile(sessionUserId, { ...update, image });
      setValues(toFormValues(saved));
      setImageUrl(saved.image);
      onSaved(saved);
      toast.success(
        saved.applicationStatus === "PENDING"
          ? "Profile saved. Your doctor information is waiting for review."
          : "Profile saved.",
      );
    } catch (error) {
      toast.error(getProfileErrorMessage(error, "Could not save your profile. Please try again."));
    } finally {
      setSaving(false);
      setReviewUpdate(null);
    }
  }

  // Shared props for every input, so labels, errors and values stay connected.
  function fieldProps(field: FieldName) {
    return {
      id: `profile-${field}`,
      value: values[field],
      onChange: handleChange(field),
      disabled: saving,
      "aria-invalid": Boolean(errors[field]),
      "aria-describedby": errors[field] ? `profile-${field}-error` : undefined,
      className: inputClassName,
    };
  }

  return (
    <>
      <form onSubmit={handleSubmit} noValidate className="space-y-6">
        <Card title="Personal information">
          <ImagePicker
            id="profile-image"
            file={imageFile}
            currentUrl={imageUrl}
            disabled={saving}
            onChange={setImageFile}
            onRemoveCurrent={() => setImageUrl(null)}
          />
          <div className="grid gap-4 sm:grid-cols-2">
            <Field name="name" label="Name" error={errors.name}>
              <input type="text" autoComplete="name" {...fieldProps("name")} />
            </Field>
            <Field name="phone" label="Phone number" error={errors.phone}>
              <input type="tel" autoComplete="tel" placeholder="01712345678" {...fieldProps("phone")} />
            </Field>
          </div>
          <Field name="email" label="Email">
            <input
              id="profile-email"
              type="email"
              value={profile.email}
              readOnly
              aria-describedby="profile-email-help"
              className={`${inputClassName} bg-muted text-muted-foreground`}
            />
            <p id="profile-email-help" className="mt-1 text-xs text-muted-foreground">
              Your email cannot be changed.
            </p>
          </Field>
          <Field name="bio" label="Bio (optional)" error={errors.bio}>
            <textarea rows={4} maxLength={BIO_LIMIT} {...fieldProps("bio")} />
            <p className="mt-1 text-xs text-muted-foreground">
              {values.bio.length} of {BIO_LIMIT} characters
            </p>
          </Field>
        </Card>

        {profile.doctor ? (
          <Card title="Doctor information">
            {profile.applicationStatus ? (
              <div className="rounded-xl bg-muted/60 px-4 py-3">
                <p className="flex items-center gap-2 text-sm font-medium text-foreground">
                  Application <UserBadge value={profile.applicationStatus} />
                </p>
                <p className="mt-1.5 text-sm text-muted-foreground">
                  {STATUS_NOTES[profile.applicationStatus]}
                </p>
              </div>
            ) : null}
            <div className="grid gap-4 sm:grid-cols-2">
              <Field name="department" label="Department" error={errors.department}>
                <select {...fieldProps("department")}>
                  <option value="" disabled>
                    Select department
                  </option>
                  {/* The saved department stays selectable even before the list has loaded. */}
                  {[...new Set([...departmentNames, values.department].filter(Boolean))].map((department) => (
                    <option key={department} value={department}>
                      {department}
                    </option>
                  ))}
                </select>
              </Field>
              <Field name="specialtyTitle" label="Specialty title" error={errors.specialtyTitle}>
                <input type="text" placeholder="e.g. Interventional Cardiologist" {...fieldProps("specialtyTitle")} />
              </Field>
              <Field name="bmdcLicenseNumber" label="BMDC/License number" error={errors.bmdcLicenseNumber}>
                <input type="text" placeholder="e.g. BMDC-12345" {...fieldProps("bmdcLicenseNumber")} />
              </Field>
              <Field name="consultationFeeBdt" label="Consultation fee (BDT)" error={errors.consultationFeeBdt}>
                <input type="number" inputMode="numeric" min={1} max={100000} {...fieldProps("consultationFeeBdt")} />
                <p className="mt-1 text-xs text-muted-foreground">Used for new slots. Existing slots keep their fee.</p>
              </Field>
              <Field name="clinicAffiliation" label="Clinic affiliation" error={errors.clinicAffiliation}>
                <input type="text" placeholder="e.g. Square Hospital" {...fieldProps("clinicAffiliation")} />
              </Field>
              <Field name="city" label="City" error={errors.city}>
                <input type="text" placeholder="e.g. Dhaka" {...fieldProps("city")} />
              </Field>
            </div>
          </Card>
        ) : null}

        <Button type="submit" size="lg" disabled={saving}>
          {saving ? "Saving…" : canApplyAgain ? "Save and apply again" : "Save changes"}
        </Button>
      </form>

      <ConfirmDialog
        open={reviewUpdate !== null}
        title="Send your profile for a new review?"
        description="You changed information that an admin approved. Patients cannot find or book you until an admin approves it again. Existing appointments stay."
        confirmLabel="Save and send for review"
        busy={saving}
        onConfirm={() => {
          if (reviewUpdate) void save(reviewUpdate);
        }}
        onClose={() => setReviewUpdate(null)}
      />
    </>
  );
}

function Card({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-5 rounded-2xl border border-border bg-card p-5 shadow-sm sm:p-6">
      <h2 className="text-base font-semibold text-foreground">{title}</h2>
      {children}
    </section>
  );
}

function Field({
  name,
  label,
  error,
  children,
}: {
  name: string;
  label: string;
  error?: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <label htmlFor={`profile-${name}`} className="mb-1.5 block text-sm font-medium text-foreground">
        {label}
      </label>
      {children}
      {error ? (
        <p id={`profile-${name}-error`} className="mt-1 text-sm text-destructive">
          {error}
        </p>
      ) : null}
    </div>
  );
}
