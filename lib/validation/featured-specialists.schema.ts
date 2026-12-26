import { z } from "zod"

export const featuredMedicalSpecialistItemSchema = z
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
    rating: z.number().finite().min(1).max(5),
    reviewCount: z.number().int().positive(),
    status: z.literal("ACCEPTED"),
    verificationStatus: z.literal("VERIFIED"),
  })
  .strict()

export const featuredSpecialistsResponseSchema = z
  .object({
    items: z.array(featuredMedicalSpecialistItemSchema).max(6),
    total: z.number().int().nonnegative(),
  })
  .strict()

export type FeaturedMedicalSpecialist = z.infer<
  typeof featuredMedicalSpecialistItemSchema
>

export type FeaturedSpecialistsResponse = z.infer<
  typeof featuredSpecialistsResponseSchema
>
