import DoctorProfileView from "@/components/doctor-profile-view"
import {
  fetchDoctorProfile,
  isValidDoctorId,
} from "@/lib/api/doctor-profile"

type DoctorProfilePageProps = {
  params: Promise<{ id: string }>
}

export const metadata = {
  title: "Doctor Profile | CareSync",
}

export default async function DoctorProfilePage({
  params,
}: DoctorProfilePageProps) {
  const { id } = await params

  if (!isValidDoctorId(id)) {
    return <DoctorProfileView loadState="invalid" />
  }

  const result = await fetchDoctorProfile(id)

  if (result.status === "not_found") {
    return <DoctorProfileView loadState="not_found" />
  }
  if (result.status === "error") {
    return <DoctorProfileView loadState="error" doctorId={id} />
  }

  return <DoctorProfileView loadState="ready" doctor={result.doctor} />
}
