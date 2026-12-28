"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { AnimatePresence, motion, useReducedMotion } from "motion/react";
import { Eye, EyeOff } from "lucide-react";
import { toast } from "sonner";

import ImagePicker from "@/components/image-picker";
import { Button } from "@/components/ui/button";
import { uploadImage } from "@/lib/api/image-upload";
import { signIn, signUp } from "@/lib/auth-client";
import { fadeUpVariants, overlayVariants, reducedOverlayVariants } from "@/lib/motion";
import { useDepartmentNames } from "@/lib/api/departments";
import {
  operatorFieldsSchema,
  registerSchema,
  type RegisterInput,
} from "@/lib/validation/register.schema";

type FormErrors = Partial<Record<keyof RegisterInput, string>>;

const inputClassName =
  "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50";

export default function RegisterForm() {
  const router = useRouter();
  const prefersReducedMotion = useReducedMotion();
  const [values, setValues] = useState<RegisterInput>({
    name: "",
    email: "",
    password: "",
    role: "PATIENT",
    department: "",
    specialtyTitle: "",
    bmdcLicenseNumber: "",
    consultationFeeBdt: "",
    clinicAffiliation: "",
    city: "",
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const departmentNames = useDepartmentNames();
  const [loading, setLoading] = useState(false);
  const [imageFile, setImageFile] = useState<File | null>(null);
  // Kept so that trying again (for example after a used email) does not upload twice.
  const [uploadedImageUrl, setUploadedImageUrl] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  function handleChange(field: keyof RegisterInput) {
    return (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      setValues((previous) => ({ ...previous, [field]: event.target.value }));
      setErrors((previous) => ({ ...previous, [field]: undefined }));
      // Changing role should not keep stale operator-field errors visible.
      if (field === "role") {
        setErrors((previous) => ({
          ...previous,
          department: undefined,
          specialtyTitle: undefined,
          bmdcLicenseNumber: undefined,
          consultationFeeBdt: undefined,
          clinicAffiliation: undefined,
          city: undefined,
        }));
      }
    };
  }

  function handleImageChange(file: File | null) {
    setImageFile(file);
    setUploadedImageUrl(null);
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setFormError(null);

    const parsed = registerSchema.safeParse(values);
    if (!parsed.success) {
      const fieldErrors: FormErrors = {};
      for (const issue of parsed.error.issues) {
        const field = issue.path[0];
        if (typeof field === "string" && !(field in fieldErrors)) {
          fieldErrors[field as keyof RegisterInput] = issue.message;
        }
      }
      setErrors(fieldErrors);
      toast.error("Please fix the highlighted fields and try again.");
      return;
    }

    // For an Operator, parse the six extra fields separately so the fee becomes a
    // number and text values are trimmed before they are sent to the server.
    const operatorData =
      parsed.data.role === "OPERATOR"
        ? operatorFieldsSchema.safeParse({
            department: values.department,
            specialtyTitle: values.specialtyTitle,
            bmdcLicenseNumber: values.bmdcLicenseNumber,
            consultationFeeBdt: values.consultationFeeBdt,
            clinicAffiliation: values.clinicAffiliation,
            city: values.city,
          })
        : null;

    if (operatorData && !operatorData.success) {
      const fieldErrors: FormErrors = {};
      for (const issue of operatorData.error.issues) {
        const field = issue.path[0];
        if (typeof field === "string" && !(field in fieldErrors)) {
          fieldErrors[field as keyof RegisterInput] = issue.message;
        }
      }
      setErrors(fieldErrors);
      toast.error("Please complete all Doctor/Operator details correctly.");
      return;
    }

    setLoading(true);

    // The photo is uploaded only after every field is valid.
    let imageUrl = uploadedImageUrl;
    if (imageFile && !imageUrl) {
      try {
        imageUrl = await uploadImage(imageFile);
        setUploadedImageUrl(imageUrl);
      } catch {
        const message = "Could not upload your photo. Try again, or remove the photo to continue without it.";
        setFormError(message);
        toast.error(message);
        setLoading(false);
        return;
      }
    }

    const { error } = await signUp.email({
      name: parsed.data.name,
      email: parsed.data.email,
      password: parsed.data.password,
      image: imageUrl ?? undefined,
      role: parsed.data.role,
      ...(operatorData?.success ? operatorData.data : {}),
    });
    setLoading(false);

    if (error) {
      const message = error.message ?? "Could not create your account. Please try again.";
      setFormError(message);
      toast.error(message);
      return;
    }

    toast.success(
      parsed.data.role === "OPERATOR"
        ? "Account created successfully. Welcome, Doctor/Operator! Your profile is pending admin approval."
        : "Account created successfully. Welcome to CareSync!",
    );
    router.push("/");
    router.refresh();
  }

  async function handleGoogle() {
    setFormError(null);
    const { error } = await signIn.social({
      provider: "google",
      callbackURL: `${window.location.origin}/`,
    });
    if (error) {
      const message = "Google sign-up is not available right now. Please use the form below.";
      setFormError(message);
      toast.error(message);
    }
  }

  return (
    <motion.div
      variants={fadeUpVariants}
      initial="hidden"
      animate="visible"
      className="w-full max-w-md rounded-2xl border border-border bg-card p-6 shadow-sm sm:p-8"
    >
      <h1 className="text-2xl font-semibold text-foreground">Create your account</h1>
      <p className="mt-1 text-sm text-muted-foreground">
        Join CareSync as a patient, or register as a doctor/clinic operator.
      </p>

      <Button type="button" variant="outline" className="mt-6 w-full" onClick={handleGoogle}>
        Continue with Google
      </Button>

      <div className="my-5 flex items-center gap-3" aria-hidden="true">
        <span className="h-px flex-1 bg-border" />
        <span className="text-xs font-medium tracking-wide text-muted-foreground uppercase">or</span>
        <span className="h-px flex-1 bg-border" />
      </div>

      <form onSubmit={handleSubmit} noValidate className="space-y-4">
        <div>
          <label htmlFor="register-name" className="mb-1.5 block text-sm font-medium text-foreground">
            Name
          </label>
          <input
            id="register-name"
            type="text"
            autoComplete="name"
            placeholder="Your full name"
            value={values.name}
            onChange={handleChange("name")}
            aria-invalid={!!errors.name}
            className={inputClassName}
          />
          {errors.name ? <p className="mt-1 text-sm text-destructive">{errors.name}</p> : null}
        </div>

        <div>
          <label htmlFor="register-email" className="mb-1.5 block text-sm font-medium text-foreground">
            Email
          </label>
          <input
            id="register-email"
            type="email"
            autoComplete="email"
            placeholder="you@example.com"
            value={values.email}
            onChange={handleChange("email")}
            aria-invalid={!!errors.email}
            className={inputClassName}
          />
          {errors.email ? <p className="mt-1 text-sm text-destructive">{errors.email}</p> : null}
        </div>

        <div>
          <label htmlFor="register-password" className="mb-1.5 block text-sm font-medium text-foreground">
            Password
          </label>
          <div className="relative">
            <input
              id="register-password"
              type={showPassword ? "text" : "password"}
              autoComplete="new-password"
              placeholder="Create a password"
              value={values.password}
              onChange={handleChange("password")}
              aria-invalid={!!errors.password}
              className={`${inputClassName} pr-10`}
            />
            <button
              type="button"
              onClick={() => setShowPassword((previous) => !previous)}
              aria-label={showPassword ? "Hide password" : "Show password"}
              aria-pressed={showPassword}
              className="absolute top-1/2 right-2 -translate-y-1/2 rounded-md p-1 text-muted-foreground transition-colors hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              {showPassword ? (
                <EyeOff className="size-5" aria-hidden="true" />
              ) : (
                <Eye className="size-5" aria-hidden="true" />
              )}
            </button>
          </div>
          <p className="mt-1 text-xs text-muted-foreground">
            At least 8 characters, with uppercase, lowercase and a number.
          </p>
          {errors.password ? <p className="mt-1 text-sm text-destructive">{errors.password}</p> : null}
        </div>

        <div>
          <label htmlFor="register-role" className="mb-1.5 block text-sm font-medium text-foreground">
            Role
          </label>
          <select
            id="register-role"
            value={values.role}
            onChange={handleChange("role")}
            aria-invalid={!!errors.role}
            className={inputClassName}
          >
            <option value="PATIENT">Patient</option>
            <option value="OPERATOR">Doctor / Operator</option>
          </select>
          <p className="mt-1 text-xs text-muted-foreground">
            New Doctor/Operator accounts are reviewed by an admin before they appear publicly.
          </p>
          {errors.role ? <p className="mt-1 text-sm text-destructive">{errors.role}</p> : null}
        </div>

        <AnimatePresence initial={false}>
          {values.role === "OPERATOR" ? (
            <motion.div
              key="operator-fields"
              variants={prefersReducedMotion ? reducedOverlayVariants : overlayVariants}
              initial="hidden"
              animate="visible"
              exit="exit"
              className="space-y-4 rounded-xl border border-border bg-muted/40 p-4"
            >
              <div>
                <p className="text-sm font-medium text-foreground">Doctor / Operator details</p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  These details are required for Doctor/Operator accounts.
                </p>
              </div>

              <div>
                <label htmlFor="register-department" className="mb-1.5 block text-sm font-medium text-foreground">
                  Department
                </label>
                <select
                  id="register-department"
                  value={values.department ?? ""}
                  onChange={handleChange("department")}
                  aria-invalid={!!errors.department}
                  className={inputClassName}
                >
                  <option value="" disabled>
                    Select department
                  </option>
                  {departmentNames.map((department) => (
                    <option key={department} value={department}>
                      {department}
                    </option>
                  ))}
                </select>
                {errors.department ? (
                  <p className="mt-1 text-sm text-destructive">{errors.department}</p>
                ) : null}
              </div>

              <div>
                <label htmlFor="register-specialty-title" className="mb-1.5 block text-sm font-medium text-foreground">
                  Speciality Title
                </label>
                <input
                  id="register-specialty-title"
                  type="text"
                  autoComplete="off"
                  placeholder="e.g. Interventional Cardiologist"
                  value={values.specialtyTitle ?? ""}
                  onChange={handleChange("specialtyTitle")}
                  aria-invalid={!!errors.specialtyTitle}
                  className={inputClassName}
                />
                {errors.specialtyTitle ? (
                  <p className="mt-1 text-sm text-destructive">{errors.specialtyTitle}</p>
                ) : null}
              </div>

              <div>
                <label htmlFor="register-bmdc" className="mb-1.5 block text-sm font-medium text-foreground">
                  BMDC/License Number
                </label>
                <input
                  id="register-bmdc"
                  type="text"
                  autoComplete="off"
                  placeholder="e.g. BMDC-12345"
                  value={values.bmdcLicenseNumber ?? ""}
                  onChange={handleChange("bmdcLicenseNumber")}
                  aria-invalid={!!errors.bmdcLicenseNumber}
                  className={inputClassName}
                />
                {errors.bmdcLicenseNumber ? (
                  <p className="mt-1 text-sm text-destructive">{errors.bmdcLicenseNumber}</p>
                ) : null}
              </div>

              <div>
                <label htmlFor="register-fee" className="mb-1.5 block text-sm font-medium text-foreground">
                  Consultation Fee (BDT)
                </label>
                <input
                  id="register-fee"
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={100000}
                  step={1}
                  autoComplete="off"
                  placeholder="e.g. 1500"
                  value={values.consultationFeeBdt ?? ""}
                  onChange={handleChange("consultationFeeBdt")}
                  aria-invalid={!!errors.consultationFeeBdt}
                  className={inputClassName}
                />
                {errors.consultationFeeBdt ? (
                  <p className="mt-1 text-sm text-destructive">{errors.consultationFeeBdt}</p>
                ) : null}
              </div>

              <div>
                <label htmlFor="register-clinic" className="mb-1.5 block text-sm font-medium text-foreground">
                  Clinic Affiliation
                </label>
                <input
                  id="register-clinic"
                  type="text"
                  autoComplete="off"
                  placeholder="e.g. Square Hospital"
                  value={values.clinicAffiliation ?? ""}
                  onChange={handleChange("clinicAffiliation")}
                  aria-invalid={!!errors.clinicAffiliation}
                  className={inputClassName}
                />
                {errors.clinicAffiliation ? (
                  <p className="mt-1 text-sm text-destructive">{errors.clinicAffiliation}</p>
                ) : null}
              </div>

              <div>
                <label htmlFor="register-city" className="mb-1.5 block text-sm font-medium text-foreground">
                  City
                </label>
                <input
                  id="register-city"
                  type="text"
                  autoComplete="address-level2"
                  placeholder="e.g. Dhaka"
                  value={values.city ?? ""}
                  onChange={handleChange("city")}
                  aria-invalid={!!errors.city}
                  className={inputClassName}
                />
                {errors.city ? <p className="mt-1 text-sm text-destructive">{errors.city}</p> : null}
              </div>
            </motion.div>
          ) : null}
        </AnimatePresence>

        <ImagePicker id="register-image" file={imageFile} disabled={loading} onChange={handleImageChange} />

        {formError ? (
          <p role="alert" className="rounded-lg bg-destructive/10 px-3 py-2 text-sm text-destructive">
            {formError}
          </p>
        ) : null}

        <Button type="submit" className="w-full" disabled={loading}>
          {loading ? "Creating account..." : "Create account"}
        </Button>
      </form>

      <p className="mt-5 text-center text-sm text-muted-foreground">
        Already have an account?{" "}
        <Link href="/login" className="font-medium text-foreground underline underline-offset-4">
          Log in
        </Link>
      </p>
    </motion.div>
  );
}
