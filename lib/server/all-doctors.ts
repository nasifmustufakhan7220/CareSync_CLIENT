import {
  allDoctorsResponseSchema,
  type AllDoctorsSearchQuery,
} from "@/lib/validation/all-doctors.schema"

export async function fetchAllDoctors(
  query: AllDoctorsSearchQuery
) {
  const apiBaseUrl =
    process.env.NEXT_PUBLIC_BETTER_AUTH_URL ?? "http://localhost:5000"
  const searchParams = new URLSearchParams()

  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) {
      searchParams.set(key, String(value))
    }
  }

  const response = await fetch(
    `${apiBaseUrl.replace(/\/+$/, "")}/api/v1/all-doctors?${searchParams.toString()}`,
    {
      cache: "no-store",
      headers: { Accept: "application/json" },
    }
  )

  if (!response.ok) {
    throw new Error("Failed to load doctors")
  }

  return allDoctorsResponseSchema.parse(await response.json())
}
