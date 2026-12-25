"use client";

import { useState, type ChangeEvent, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { motion } from "motion/react";
import { Eye, EyeOff } from "lucide-react";

import { Button } from "@/components/ui/button";
import { signIn, signUp } from "@/lib/auth-client";
import { fadeUpVariants } from "@/lib/motion";
import { registerSchema, type RegisterInput } from "@/lib/validation/register.schema";

type FormErrors = Partial<Record<keyof RegisterInput, string>>;

const inputClassName =
  "w-full rounded-lg border border-input bg-background px-3 py-2 text-sm text-foreground placeholder:text-muted-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring disabled:opacity-50";

export default function RegisterForm() {
  const router = useRouter();
  const [values, setValues] = useState<RegisterInput>({
    name: "",
    email: "",
    password: "",
    role: "PATIENT",
    image: "",
  });
  const [errors, setErrors] = useState<FormErrors>({});
  const [formError, setFormError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  function handleChange(field: keyof RegisterInput) {
    return (event: ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
      setValues((previous) => ({ ...previous, [field]: event.target.value }));
      setErrors((previous) => ({ ...previous, [field]: undefined }));
    };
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
      return;
    }

    setLoading(true);
    const { error } = await signUp.email({
      name: parsed.data.name,
      email: parsed.data.email,
      password: parsed.data.password,
      image: parsed.data.image || undefined,
      role: parsed.data.role,
    });
    setLoading(false);

    if (error) {
      setFormError(error.message ?? "Could not create your account. Please try again.");
      return;
    }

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
      setFormError("Google sign-up is not available right now. Please use the form below.");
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

        <div>
          <label htmlFor="register-image" className="mb-1.5 block text-sm font-medium text-foreground">
            Profile Image URL <span className="font-normal text-muted-foreground">(optional)</span>
          </label>
          <input
            id="register-image"
            type="url"
            autoComplete="off"
            placeholder="https://example.com/photo.jpg"
            value={values.image ?? ""}
            onChange={handleChange("image")}
            aria-invalid={!!errors.image}
            className={inputClassName}
          />
          {errors.image ? <p className="mt-1 text-sm text-destructive">{errors.image}</p> : null}
        </div>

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
