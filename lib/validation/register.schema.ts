import { z } from "zod";

// Client-side schemas are for user experience only.
// The server re-validates every request with its own rules (D-025).

// Six departments confirmed by D-013 and the assignment PDF.
export const DEPARTMENTS = [
  "Cardiology",
  "Neurology",
  "Pediatrics",
  "Dermatology",
  "Orthopedics",
  "General Medicine",
] as const;

// Validation for the six extra fields shown only when Operator is selected.
// The fee arrives from an HTML input as a string, so we check its format and
// then convert it to a whole BDT number.
export const operatorFieldsSchema = z.strictObject({
  department: z.enum(DEPARTMENTS, { message: "Select a department" }),
  specialtyTitle: z
    .string()
    .trim()
    .min(2, "Speciality title must be at least 2 characters")
    .max(100, "Speciality title is too long"),
  bmdcLicenseNumber: z
    .string()
    .trim()
    .min(3, "BMDC/License number must be at least 3 characters")
    .max(50, "BMDC/License number is too long"),
  consultationFeeBdt: z
    .string()
    .trim()
    .min(1, "Consultation fee is required")
    .regex(/^\d+$/, "Enter a whole number of BDT")
    .transform(Number)
    .pipe(
      z
        .number()
        .int("Consultation fee must be a whole number of BDT")
        .min(1, "Consultation fee must be at least 1 BDT")
        .max(100000, "Consultation fee must be at most 100000 BDT"),
    ),
  clinicAffiliation: z
    .string()
    .trim()
    .min(2, "Clinic affiliation must be at least 2 characters")
    .max(100, "Clinic affiliation is too long"),
  city: z
    .string()
    .trim()
    .min(2, "City must be at least 2 characters")
    .max(100, "City is too long"),
});

export const registerSchema = z
  .strictObject({
    name: z.string().trim().min(1, "Name is required").max(100, "Name is too long"),
    email: z
      .string()
      .trim()
      .max(254, "Email is too long")
      .min(1, "Email is required")
      .email("Enter a valid email address")
      .transform((value) => value.toLowerCase()),
    password: z
      .string()
      .min(8, "Password must be at least 8 characters")
      .regex(/[A-Z]/, "Password must include at least one uppercase letter")
      .regex(/[a-z]/, "Password must include at least one lowercase letter")
      .regex(/[0-9]/, "Password must include at least one number"),
    role: z.enum(["PATIENT", "OPERATOR"]),
    image: z
      .union([z.literal(""), z.string().trim().url("Enter a valid image URL")])
      .optional(),
    // Optional here because Patients do not fill them; enforced below for Operators.
    department: z.string().optional(),
    specialtyTitle: z.string().optional(),
    bmdcLicenseNumber: z.string().optional(),
    consultationFeeBdt: z.string().optional(),
    clinicAffiliation: z.string().optional(),
    city: z.string().optional(),
  })
  .superRefine((values, ctx) => {
    if (values.role !== "OPERATOR") return;

    const parsed = operatorFieldsSchema.safeParse(values);
    if (parsed.success) return;

    for (const issue of parsed.error.issues) {
      const field = issue.path[0];
      if (typeof field === "string") {
        ctx.addIssue({
          code: "custom",
          path: [field],
          message: issue.message,
        });
      }
    }
  });

export type RegisterInput = z.infer<typeof registerSchema>;
export type OperatorFieldsInput = z.infer<typeof operatorFieldsSchema>;
