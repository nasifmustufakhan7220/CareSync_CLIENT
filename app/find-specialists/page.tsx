import AllDoctorsPage from "@/components/all-doctors-page"
import { fetchAllDoctors } from "@/lib/server/all-doctors"
import {
  allDoctorsSearchQuerySchema,
  type AllDoctorsResponse,
} from "@/lib/validation/all-doctors.schema"

type FindSpecialistsPageProps = {
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

const EMPTY_RESULT: AllDoctorsResponse = {
  items: [],
  total: 0,
  page: 1,
  limit: 12,
  totalPages: 0,
}

export default async function FindSpecialistsRoute({
  searchParams,
}: FindSpecialistsPageProps) {
  const rawSearchParams = await searchParams
  const parsedQuery = allDoctorsSearchQuerySchema.safeParse(rawSearchParams)

  if (!parsedQuery.success) {
    const defaultQuery = allDoctorsSearchQuerySchema.parse({})
    return <AllDoctorsPage result={EMPTY_RESULT} query={defaultQuery} />
  }

  const result = await fetchAllDoctors(parsedQuery.data)

  return <AllDoctorsPage result={result} query={parsedQuery.data} />
}
