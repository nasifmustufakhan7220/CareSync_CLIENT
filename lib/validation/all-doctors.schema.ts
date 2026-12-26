import { z } from "zod"

const optionalSearchTextSchema = z
  .string()
  .trim()
  .max(100, "Search text must be at most 100 characters")
  .optional()
  .transform((value) => value || undefined)

const optionalFeeQuerySchema = z
  .union([
    z.literal(""),
    z
      .string()
      .regex(/^\d+$/, "Fee must be a whole number of BDT")
      .transform(Number)
      .pipe(z.number().int().min(0).max(100000)),
  ])
  .optional()
  .transform((value) => (value === "" ? undefined : value))

const optionalPositiveIntegerQuerySchema = z
  .union([
    z.literal(""),
    z
      .string()
      .regex(/^\d+$/, "Value must be a positive whole number")
      .transform(Number)
      .pipe(z.number().int().min(1).max(Number.MAX_SAFE_INTEGER)),
  ])
  .optional()
  .transform((value) => (value === "" ? undefined : value))

export const allDoctorsSearchQuerySchema = z
  .object({
    department: optionalSearchTextSchema,
    condition: optionalSearchTextSchema,
    location: optionalSearchTextSchema,
    minFee: optionalFeeQuerySchema,
    maxFee: optionalFeeQuerySchema,
    sortBy: z.enum(["rating", "fee", "name"]).optional(),
    sortOrder: z.enum(["asc", "desc"]).optional(),
    page: optionalPositiveIntegerQuerySchema,
    limit: optionalPositiveIntegerQuerySchema,
  })
  .strict()
  .transform((query) => {
    const sortBy = query.sortBy ?? "rating"
    const sortOrder = query.sortOrder ?? (sortBy === "rating" ? "desc" : "asc")

    return {
      ...query,
      sortBy,
      sortOrder,
      page: query.page ?? 1,
      limit: Math.min(query.limit ?? 12, 50),
    }
  })

export const allDoctorItemSchema = z
  .object({
    id: z.string().min(1),
    name: z.string().min(1),
    imageUrl: z.string().nullable(),
    department: z.string().nullable(),
    specialtyTitle: z.string().nullable(),
    clinicAffiliation: z.string().nullable(),
    city: z.string().nullable(),
    consultationFeeBdt: z.number().finite().nonnegative().nullable(),
    experienceYears: z.number().int().nonnegative().nullable(),
    rating: z.number().finite().min(1).max(5).nullable(),
    reviewCount: z.number().int().nonnegative(),
  })
  .strict()
  .refine((doctor) => doctor.reviewCount > 0 || doctor.rating === null, {
    path: ["rating"],
    message: "Unrated doctors must not expose the default placeholder rating",
  })

export const allDoctorsResponseSchema = z
  .object({
    items: z.array(allDoctorItemSchema).max(50),
    total: z.number().int().nonnegative(),
    page: z.number().int().positive(),
    limit: z.number().int().min(1).max(50),
    totalPages: z.number().int().nonnegative(),
  })
  .strict()

export type AllDoctorsSearchInput = z.input<typeof allDoctorsSearchQuerySchema>
export type AllDoctorsSearchQuery = z.infer<typeof allDoctorsSearchQuerySchema>
export type AllDoctorItem = z.infer<typeof allDoctorItemSchema>
export type AllDoctorsResponse = z.infer<typeof allDoctorsResponseSchema>
