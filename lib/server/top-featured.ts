import { featuredSpecialistsResponseSchema } from "@/lib/validation/featured-specialists.schema"

export const getTopFeaturedMedicalSpecialistsHandler = async () => {
  const apiBaseUrl =
    process.env.NEXT_PUBLIC_BETTER_AUTH_URL ?? "http://localhost:5000"
  const response = await fetch(
    `${apiBaseUrl.replace(/\/+$/, "")}/api/v1/doctors/featured`
  )

  if (!response.ok) {
    throw new Error("Failed to load featured specialists")
  }

  const payload = featuredSpecialistsResponseSchema.parse(await response.json())
  return payload.items
}