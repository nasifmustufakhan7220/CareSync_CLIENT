import type { Metadata } from "next"

import ClinicsDepartments from "@/components/clinics-departments"

export const metadata: Metadata = {
  title: "Clinics & Departments | CareSync",
  description: "Browse CareSync medical departments and find verified specialists in each one.",
}

export default function ClinicsDepartmentsPage() {
  return <ClinicsDepartments />
}
